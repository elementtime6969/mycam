import { mountReferrals } from './referrals.js';
import { platform, platformName, hasConfirmedPlatform, clearPlatform, confirmOrderPlatform } from './key-platform.js?v=1';
import { initializeApp } from 'https://www.gstatic.com/firebasejs/11.7.0/firebase-app.js';
import { getAuth, onAuthStateChanged, createUserWithEmailAndPassword, signInWithEmailAndPassword,
  sendEmailVerification, sendPasswordResetEmail, signOut, reload } from 'https://www.gstatic.com/firebasejs/11.7.0/firebase-auth.js';

const IOS_ENDPOINT = 'https://europe-west2-wallpaper-5b02e.cloudfunctions.net/mycamIosWebStoreV1';
const ENDPOINT = 'https://europe-west2-wallpaper-5b02e.cloudfunctions.net/myCamWebStore';
const BITCOIN_ENDPOINT = 'https://europe-west2-wallpaper-5b02e.cloudfunctions.net/myCamDirectBitcoin';
const BITCOIN_PROVIDER = 'btcpay';
const mainnetAddress = /^(?:bc1[qpzry9x8gf2tvdw0s3jn54khce6mua7l]{25,87}|[13][1-9A-HJ-NP-Za-km-z]{25,34})$/;
const bitcoinStatusNames = {
  creating: 'Preparing invoice', awaiting_payment: 'Awaiting payment', underpaid: 'Partial payment',
  confirming: 'Confirming payment', review: 'Needs review', issued: 'Keys ready', expired: 'Expired',
};
function satoshis(value) {
  if (typeof value !== 'string' || !/^\d{1,16}$/.test(value)) return null;
  const amount = BigInt(value);
  return amount <= 2100000000000000n ? amount : null;
}
function bitcoinAmount(sats) {
  return `${sats / 100000000n}.${String(sats % 100000000n).padStart(8, '0')}`;
}
async function startStore() {
const response = await fetch(`${ENDPOINT}?config=web`, { cache: 'no-store', signal: AbortSignal.timeout(15000) });
if (!response.ok) throw new Error('Store connection unavailable');
const config = await response.json();
if (config.projectId !== 'wallpaper-5b02e' || !config.apiKey || !config.authDomain || !config.appId) throw new Error('Store configuration unavailable');
const auth = getAuth(initializeApp(config));
const referrals = mountReferrals(auth, onAuthStateChanged);
const $ = id => document.getElementById(id);
const show = (id, visible) => { $(id).hidden = !visible; };
const money = (value, currency = 'GBP') => new Intl.NumberFormat('en-GB', { style: 'currency', currency }).format(value);
const date = value => value ? new Date(value).toLocaleString() : '';
const icons = () => window.lucide?.createIcons();
let iosCatalog, iosAccount;
let catalog, account, project, keyCursor, chatCursor, authMode = 'signin', pendingView = 'wallet', working = false, loading = false;
let projectRequestId, messageRequestId, accountEpoch = 0;
let keyCheckoutRequest;
let bitcoinConfig, activeBitcoinOrderId, bitcoinOrdersVersion = 0;
const bitcoinOrders = new Map();
const statusNames = { waiting: 'Awaiting payment', creating: 'Preparing checkout', create_failed: 'Checkout needs review',
  partially_paid: 'Partial payment', confirmed: 'Confirming payment', confirming: 'Confirming payment', sending: 'Processing payment',
  finished: 'Paid', refunded: 'Refunded', expired: 'Expired', failed: 'Failed', unused: 'Ready to activate',
  activated: 'Activated', scheduled: 'Scheduled', revoked: 'Revoked', pending: 'Awaiting admin', approved: 'Approved', declined: 'Declined' };
function node(tag, text, className) { const el = document.createElement(tag); if (text != null) el.textContent = text; if (className) el.className = className; return el; }
function notice(text, error = false) { $('store-status').textContent = text; $('store-status').dataset.error = String(error); show('store-status', true); }
function errorMessage(error) {
  const messages = { 'auth/invalid-credential': 'Email or password is incorrect.', 'auth/email-already-in-use': 'That email already has an account. Sign in or reset your password.',
    'auth/weak-password': 'Choose a stronger password with at least eight characters.', 'auth/invalid-email': 'Enter a valid email address.',
    'auth/too-many-requests': 'Too many attempts. Please wait and try again.', 'auth/network-request-failed': 'Connection failed. Check your network and retry.' };
  return messages[error.code] || error.message || 'Something went wrong. Please retry.';
}
async function api(action, data = {}, endpoint = ENDPOINT) {
  if (!auth.currentUser) throw new Error('Sign in to continue.');
  const uid = auth.currentUser.uid;
  const token = await auth.currentUser.getIdToken();
  if(auth.currentUser?.uid !== uid) throw new Error("Your account changed. Sign in again.");
  const response = await fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ ...data, action }), signal: AbortSignal.timeout(115000), cache: 'no-store' });
  const value = await response.json();
  if(auth.currentUser?.uid !== uid) throw new Error("Your account changed. Reopen your purchases.");
  if (!response.ok || value.ok === false) throw new Error(value.error || 'Request failed. Please retry.');
  return value;
}
function view(name, scroll = false) {
  pendingView = name;
  if (name === 'referrals') referrals.refresh();
  document.querySelectorAll('[data-view]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.view === name)));
  for (const item of ['wallet', 'orders', 'project', 'referrals']) show(`view-${item}`, item === name);
  if (scroll) $('account').scrollIntoView({ behavior: 'smooth', block: 'start' });
}
function openAuth(target = 'wallet') { pendingView = target; $('auth-error').textContent = ''; $('auth-dialog').showModal(); }
async function work(button, action) {
  if (working) return;
  working = true;$('key-platforms').disabled=true;$('key-methods').disabled=true;$('key-consent').disabled=true; const wasDisabled = button?.disabled;
  if (button) { button.disabled = true; button.setAttribute('aria-busy', 'true'); }
  try { await action(); } catch (error) { notice(errorMessage(error), true); }
  finally { working = false;$('key-platforms').disabled=false; if (button) { button.disabled = wasDisabled; button.removeAttribute('aria-busy'); } quote(); }
}
const providerName = value => ({paypal:'PayPal',paystack:'Paystack',flutterwave:'Flutterwave',nowpayments:'crypto',btcpay:'Bitcoin direct'}[value] || value);
const checkoutProviders = new Set(['nowpayments', 'paystack']);
const checkoutCurrency = provider => provider === 'paystack' ? 'NGN' : 'GBP';
function keyApi(value,action,data={}) {
  return value === 'ios' ? api({'keys.checkout':'checkout','keys.check':'check',account:'account'}[action] || action,{...data,platform:'ios'},IOS_ENDPOINT)
    : api(action,{...data,platform:'android'});
}
function selectedProvider() { return document.querySelector('[name=provider]:checked')?.value; }
function currentPrices() {
  if(platform === 'ios') return iosCatalog ? {...iosCatalog.prices,enabled:iosCatalog.enabled,maxQuantity:1,
    providers:(iosCatalog.providers || []).filter(provider => checkoutProviders.has(provider))} : null;
  if (platform !== 'android' || !catalog?.keys) return null;
  const prices = {...catalog.keys,providers:[...checkoutProviders]};
  if (prices.enabled && bitcoinConfig?.available) {
    prices[BITCOIN_PROVIDER] = bitcoinConfig.unitPriceGbp;
    prices.providers.push(BITCOIN_PROVIDER);
  }
  return prices;
}
function quote() {
  const prices = currentPrices();
  const locked = working || !platform || !prices?.enabled;
  $('key-methods').disabled = $('key-consent').disabled = locked;
  show('paystack-option',Boolean(prices?.providers.includes('paystack')));
  show('bitcoin-option',Boolean(prices?.providers.includes(BITCOIN_PROVIDER)));
  show('ios-quantity-note',platform === 'ios');
  $('quantity').max = prices?.maxQuantity || 50;$('quantity').disabled = locked || platform === 'ios';
  if(platform === 'ios') $('quantity').value = '1';
  document.querySelectorAll('[name=provider]').forEach(input => { input.disabled = !prices?.providers.includes(input.value); });
  if(prices && !prices.providers.includes(selectedProvider())) {
    const available = document.querySelector(`[name=provider][value="${prices.providers[0]}"]`);if(available) available.checked=true;
  }
  const provider=selectedProvider(),unit=prices?.[provider],quantity=Number($('quantity').value);
  const currency=checkoutCurrency(provider);
  $('key-currency').textContent = `${currency} / ${platform ? platformName(platform)+' key' : 'key'}`;
  $('key-price').textContent = Number.isFinite(unit)?money(unit,currency):'—';
  $('key-total').textContent = Number.isFinite(unit)?money(unit*(Number.isInteger(quantity)&&quantity>=1?quantity:1),currency):'—';
  $('key-duration').textContent = platform === 'ios' ? '30 days per key, starting at first activation.' : platform === 'android' ? 'One calendar month per key, starting at first activation.' : 'Choose the device you want to activate. Your purchased keys stay in your account.';
  $('platform-consent').textContent = platform ? `I am buying the ${platformName(platform)} key.` : '';
  show('crypto-note',Boolean(platform)&&provider === 'nowpayments');
  show('paystack-note',prices?.providers.includes(provider) && provider === 'paystack');
  show('bitcoin-note',prices?.providers.includes(provider) && provider === BITCOIN_PROVIDER);
  const enabled=Boolean(prices?.enabled && prices.providers.includes(provider));
  $('buy-keys').disabled = locked || !enabled || !$('key-consent').checked;
  $('buy-keys').textContent = !platform?'Choose your device first':enabled?`Buy ${platformName(platform)} ${quantity === 1 ? 'key' : 'keys'} with ${providerName(provider)}`:'Key sales currently unavailable';
}
async function loadCatalog() {
  const fetchCatalog=async endpoint=>{const response=await fetch(endpoint,{cache:'no-store',signal:AbortSignal.timeout(30000)});if(!response.ok) throw new Error('Prices are unavailable. Refresh prices before buying.');return response.json();};
  const [android,ios]=await Promise.allSettled([fetchCatalog(ENDPOINT),fetchCatalog(IOS_ENDPOINT)]);
  if(android.status==='fulfilled') catalog=android.value;
  if(ios.status==='fulfilled' && ios.value.platform==='ios') iosCatalog=ios.value;
  quote();
  if(android.status==='rejected' || ios.status==='rejected') notice('Some platform prices could not load. Refresh prices before buying.',true);
}
async function loadBitcoinConfig() {
  try {
    const response = await fetch(`${BITCOIN_ENDPOINT}?config=web`, { cache: 'no-store', signal: AbortSignal.timeout(6000) });
    if (!response.ok) throw new Error('Bitcoin checkout is unavailable.');
    const config = await response.json();
    if (typeof config.available !== 'boolean') throw new Error('Invalid Bitcoin checkout configuration.');
    bitcoinConfig = { available: config.available && Number.isSafeInteger(config.unitPriceGbp) && config.unitPriceGbp > 0, unitPriceGbp: config.unitPriceGbp };
  } catch {
    bitcoinConfig = null;
  }
  quote();
  if (bitcoinConfig) void loadBitcoinOrders();
}
function safeCheckout(url) {
  try {
    const u = new URL(url);
    if (u.protocol !== 'https:' || u.username || u.password || u.port) return false;
    return u.hostname === 'nowpayments.io' && /^\/payment\/?$/.test(u.pathname) ||
      u.hostname === 'checkout.paystack.com' && !u.search && !u.hash && /^\/[A-Za-z0-9_-]{3,200}$/.test(u.pathname);
  } catch { return false; }
}
function checkoutWindow() {
  const win = window.open('about:blank', '_blank');
  if (win) { win.opener = null; win.document.title = 'Preparing secure checkout'; win.document.body.textContent = 'Preparing your secure checkout...'; }
  return win;
}
function resumePayment(label, value, url, className) {
  const button = node('button', label, className);
  button.type = 'button';
  button.onclick = () => confirmOrderPlatform(value, () => window.open(url, '_blank', 'noopener,noreferrer'));
  return button;
}
function launchCheckout(result, win, keyPlatform) {
  if (!safeCheckout(result.invoiceUrl)) { win?.close(); throw new Error('Unexpected payment link. Contact support.'); }
  if (win) win.location.replace(result.invoiceUrl);
  notice('Checkout is ready. Your purchase will appear here after payment is verified.');
  const link = keyPlatform ? resumePayment('Open secure checkout', keyPlatform, result.invoiceUrl, 'plain-link') : node('a', 'Open secure checkout', 'text-link');
  if (!keyPlatform) { link.href = result.invoiceUrl; link.target = '_blank'; link.rel = 'noopener noreferrer'; }
  $('store-status').append(document.createElement('br'), link);
}
function renderKeys(keys, append = false) {
  if (!append) $('wallet-list').replaceChildren();
  if (!append && !keys.length) $('wallet-list').append(node('p', 'No keys yet. Completed purchases will appear here.', 'empty-state'));
  keys.forEach(key => {
    const row = node('article', null, 'wallet-item'), details = node('div');
    details.append(node('strong', `${platformName(key.platform)} key`, 'key-platform-label'),node('span', statusNames[key.status] || key.status, 'status-badge'));
    if (key.code) details.append(node('code', key.code));
    details.append(node('p', key.accessUntilMillis ? `Access ends ${date(key.accessUntilMillis)}` : (key.platform === 'ios' ? '30 days from first activation. Use on iPhone, iPad or Mac.' : 'One calendar month from activation. Use on Android or Windows.')));
    row.append(details);
    if (key.code) {
      const copy = node('button', 'Copy', 'button small outline'); copy.type = 'button';
      copy.onclick = () => work(copy, async () => { try { await navigator.clipboard.writeText(key.code); notice('Key copied.'); } catch { notice('Select the key text to copy it.'); } }); row.append(copy);
    }
    $('wallet-list').append(row);
  });
}
function bitcoinOrder(value, prior = {}) {
  const order = {...prior, ...value};
  if (typeof order.orderId !== 'string' || !/^[A-Za-z0-9_-]{16,128}$/.test(order.orderId) ||
      !Object.hasOwn(bitcoinStatusNames, order.status) || !Number.isSafeInteger(order.quantity) ||
      order.quantity < 1 || !Number.isSafeInteger(order.priceAmount) || order.priceAmount < 1) {
    throw new Error('Could not read the Bitcoin invoice. Check Orders before retrying.');
  }
  return {...order, provider: BITCOIN_PROVIDER, platform: 'android', priceCurrency: 'GBP', paymentStatus: order.status};
}
function renderAccountOrders() {
  const android = new Map((account?.orders || []).map(order => [order.orderId, {...order, platform: 'android'}]));
  for (const order of bitcoinOrders.values()) android.set(order.orderId, order);
  const ios = (iosAccount?.orders || []).map(order => ({...order, platform: 'ios'}));
  renderOrders([...android.values(), ...ios].sort((a,b) => b.createdAtMillis-a.createdAtMillis));
}
function renderBitcoinInvoice() {
  const invoice = bitcoinOrders.get(activeBitcoinOrderId);
  show('bitcoin-invoice', Boolean(invoice));
  if (!invoice) {
    for (const id of ['bitcoin-status', 'bitcoin-help', 'bitcoin-address', 'bitcoin-amount', 'bitcoin-expiry']) $(id).textContent = '';
    $('bitcoin-wallet-link').removeAttribute('href');
    $('bitcoin-copy-address').onclick = $('bitcoin-copy-amount').onclick = null;
    show('bitcoin-payment', false);
    return;
  }
  const amount = satoshis(invoice.amountSats);
  const received = satoshis(invoice.receivedSats);
  const remaining = amount !== null && received !== null ? amount - received : null;
  const hasPayableStatus = ['awaiting_payment', 'underpaid'].includes(invoice.status);
  const onTime = Number.isSafeInteger(invoice.expiresAtMs) && invoice.expiresAtMs > Date.now();
  const canPay = hasPayableStatus && onTime && remaining !== null && remaining > 0n && typeof invoice.address === 'string' && mainnetAddress.test(invoice.address);
  const expired = hasPayableStatus && !onTime;
  const paymentHelp = {
    creating: 'Your Bitcoin invoice is being prepared. Check payment to refresh.',
    awaiting_payment: 'Use the Bitcoin network and pay the network fee separately. Your keys appear after two confirmations.',
    underpaid: 'Bitcoin received so far: ' + (received !== null ? bitcoinAmount(received) + ' BTC. Send only the remaining amount before the deadline.' : 'check payment for the remaining amount.'),
    confirming: 'Payment received. Your Android / Windows keys will appear in My keys after two confirmations.',
    review: 'This payment needs review. Email willizbruce@outlook.com with the order reference before sending more Bitcoin.',
    issued: 'Your Android / Windows keys are ready in My keys.',
    expired: 'This payment window has closed. If you sent Bitcoin, check payment or contact support with the order reference.',
  };
  $('bitcoin-status').textContent = expired ? 'Payment window closed' : bitcoinStatusNames[invoice.status];
  $('bitcoin-help').textContent = expired ? paymentHelp.expired : paymentHelp[invoice.status];
  show('bitcoin-payment', canPay);
  show('bitcoin-refresh', invoice.status !== 'issued');
  show('bitcoin-show-keys', invoice.status === 'issued');
  const address = canPay ? invoice.address : '';
  const amountText = canPay ? bitcoinAmount(remaining) : '';
  $('bitcoin-address').textContent = address;
  $('bitcoin-amount').textContent = canPay ? `${amountText} BTC` : '';
  $('bitcoin-expiry').textContent = canPay ? `Send by ${date(invoice.expiresAtMs)}.` : '';
  $('bitcoin-wallet-link').removeAttribute('href');
  $('bitcoin-wallet-link').onclick = null;
  $('bitcoin-copy-address').onclick = $('bitcoin-copy-amount').onclick = null;
  if (canPay) {
    const paymentStillOpen = () => {
      if (Date.now() < invoice.expiresAtMs) return true;
      renderBitcoinInvoice();
      return false;
    };
    $('bitcoin-wallet-link').href = `bitcoin:${address}?amount=${amountText}`;
    $('bitcoin-wallet-link').onclick = event => { if (!paymentStillOpen()) event.preventDefault(); };
    $('bitcoin-copy-address').onclick = () => { if (paymentStillOpen()) void copyBitcoinDetail(address, 'Address'); };
    $('bitcoin-copy-amount').onclick = () => { if (paymentStillOpen()) void copyBitcoinDetail(amountText, 'Amount'); };
  }
}
async function copyBitcoinDetail(value, label) {
  try { await navigator.clipboard.writeText(value); notice(`${label} copied.`); }
  catch { notice(`Select the ${label.toLowerCase()} to copy it.`); }
}
function rememberBitcoinInvoice(value, prior = {}) {
  const order = bitcoinOrder(value, bitcoinOrders.get(value.orderId) || prior);
  bitcoinOrders.set(order.orderId, order);
  bitcoinOrdersVersion++;
  if (keyCheckoutRequest?.orderId === order.orderId && ['issued', 'expired', 'review'].includes(order.status)) keyCheckoutRequest = null;
  renderAccountOrders();
  renderBitcoinInvoice();
  return order;
}
async function loadBitcoinOrders() {
  if (!bitcoinConfig || !auth.currentUser?.emailVerified) return;
  const epoch = accountEpoch, version = bitcoinOrdersVersion;
  try {
    const result = await api('list', {}, BITCOIN_ENDPOINT);
    if (epoch !== accountEpoch || version !== bitcoinOrdersVersion || !Array.isArray(result.orders)) return;
    for (const order of result.orders.map(value => bitcoinOrder(value))) bitcoinOrders.set(order.orderId, order);
    bitcoinOrdersVersion++;
    renderAccountOrders();
    renderBitcoinInvoice();
  } catch { /* Bitcoin orders are fetched independently of existing payments. */ }
}
async function refreshBitcoinInvoice() {
  if (!activeBitcoinOrderId) return;
  const orderId = activeBitcoinOrderId;
  const previous = bitcoinOrders.get(orderId);
  const result = await api('status', { orderId }, BITCOIN_ENDPOINT);
  const order = rememberBitcoinInvoice(result, previous);
  if (order.status === 'issued' && previous?.status !== 'issued') await loadAccount();
}
function renderOrders(orders) {
  $('order-list').replaceChildren();
  if (!orders.length) $('order-list').append(node('p', 'No orders yet.', 'empty-state'));
  orders.forEach(order => {
    if (keyCheckoutRequest?.orderId === order.orderId && ['finished', 'refunded', 'expired', 'failed'].includes(order.paymentStatus)) keyCheckoutRequest = null;
    const row = node('article', null, 'order-item'), info = node('div'), actions = node('div', null, 'order-actions');
    const currency = order.priceCurrency?.toUpperCase() || (order.provider === 'flutterwave' ? 'NGN' : checkoutCurrency(order.provider));
    info.append(node('strong', `${platformName(order.platform)} · ${order.quantity} key${order.quantity === 1 ? '' : 's'} / ${money(order.priceAmount, currency)}`),
      node('p', `${providerName(order.provider)} · ${date(order.createdAtMillis)}`), node('p', order.orderId));
    const statusLabel = order.provider === BITCOIN_PROVIDER ? bitcoinStatusNames[order.paymentStatus] : statusNames[order.paymentStatus];
    actions.append(node('span', statusLabel || order.paymentStatus, 'status-badge'));
    if (order.provider === BITCOIN_PROVIDER) {
      const open = node('button', 'Open Bitcoin invoice', 'button small outline'); open.type = 'button';
      const openInvoice = () => work(open, async () => {
        const result = await api('status', { orderId: order.orderId }, BITCOIN_ENDPOINT);
        activeBitcoinOrderId = order.orderId;
        rememberBitcoinInvoice(result, order);
        $('bitcoin-invoice-title').focus();
        if (result.status === 'issued') await loadAccount();
      });
      open.onclick = () => ['creating', 'awaiting_payment', 'underpaid'].includes(order.status)
        ? confirmOrderPlatform('android', openInvoice) : openInvoice();
      actions.append(open);
    } else if (!['finished', 'refunded', 'expired', 'failed'].includes(order.paymentStatus)) {
      if (checkoutProviders.has(order.provider) && safeCheckout(order.invoiceUrl)) {
        actions.append(resumePayment('Continue payment', order.platform, order.invoiceUrl, 'plain-link'));
      }
      const check = node('button', 'Check payment', 'button small outline'); check.type = 'button';
      check.onclick = () => work(check, async () => { const result = await keyApi(order.platform,'keys.check', { orderId: order.orderId }); await loadAccount();
        notice(result.issued ? 'Payment verified. Your keys are ready in My keys.' : result.verification === 'unavailable' ? 'Provider verification is unavailable. Do not pay again; retry shortly.' : 'Payment checked. Keys appear once the full payment is verified.'); }); actions.append(check);
    }
    row.append(info, actions); $('order-list').append(row);
  });
}
function renderProject(value) {
  const oldScope = project?.scope;
  project = value;
  show('gold-form', !value); show('gold-thread', Boolean(value));
  if (!value) {
    for (const id of ['project-state', 'project-contact', 'project-brief', 'project-reference', 'decision-text', 'gold-payment-message']) $(id).textContent = '';
    $('gold-pay-consent').checked = false;
    return;
  }
  if (oldScope !== value.scope) $('gold-pay-consent').checked = false;
  $('project-state').textContent = value.refundedAtMillis ? 'Refunded' : value.paidAtMillis ? 'Gold paid' : statusNames[value.approvalStatus] || value.approvalStatus;
  $('project-contact').textContent = `${value.email} · ${value.telegram}`; $('project-brief').textContent = value.brief;
  $('project-reference').textContent = value.orderId;
  show('project-decision', Boolean(value.scope || value.decisionReason));
  $('decision-title').textContent = value.approvalStatus === 'declined' ? 'Request declined' : 'Agreed scope & terms';
  $('decision-text').textContent = value.scope || value.decisionReason || '';
  show('gold-pay-form', value.approvalStatus === 'approved' && !value.paidAtMillis && !value.refundedAtMillis);
  $('gold-payment-message').textContent = value.paidAtMillis ? (value.refundedAtMillis ? 'This payment was refunded.' : 'Payment verified. Your Gold project is active.') :
    value.approvalStatus === 'pending' ? 'Payment stays locked while you discuss the project with admin.' :
    value.approvalStatus === 'declined' ? 'No payment was requested for this project.' : `Payment: ${statusNames[value.paymentStatus] || 'Not opened'}. Gold uses NOWPayments only.`;
  show('message-form', value.approvalStatus !== 'declined'); show('new-project', value.approvalStatus === 'declined');
}
async function loadThread(older = false) {
  if (!project) return;
  const epoch = accountEpoch, id = project.orderId;
  const result = await api('gold.thread', { orderId: id, ...(older ? { before: chatCursor } : {}) });
  if (epoch !== accountEpoch || project?.orderId !== id) return;
  if (!older) renderProject(result.project);
  chatCursor = result.nextCursor; show('older-messages', Boolean(chatCursor));
  const log = $('messages'), atBottom = log.scrollHeight - log.clientHeight - log.scrollTop < 60;
  const existing = older ? Array.from(log.children) : [];
  const content = result.messages.map(message => {
    const el = node('article', null, `chat-message ${message.sender}`);
    el.append(node('small', `${message.sender === 'admin' ? 'MYCAM team' : 'You'} · ${date(message.createdAtMillis)}`), node('p', message.text)); return el;
  });
  log.replaceChildren(...content, ...existing);
  if (!log.children.length) log.append(node('p', 'Your request is with the MYCAM team. You can add more details here.', 'empty-state'));
  if (atBottom && !older) log.scrollTop = log.scrollHeight;
}
async function loadAccount() {
  if (!auth.currentUser || loading) return;
  loading = true; const epoch = accountEpoch;
  void loadBitcoinOrders();
  try {
    const [android,ios]=await Promise.allSettled([api('account'),keyApi('ios','account')]);
    if(epoch !== accountEpoch) return;
    if(android.status==='fulfilled') account=android.value;
    if(ios.status==='fulfilled') iosAccount=ios.value;
    keyCursor=account?.nextCursor;
    renderKeys([...(account?.keys||[]).map(key=>({...key,platform:'android'})),...(iosAccount?.keys||[]).map(key=>({...key,platform:'ios'}))]);
    renderAccountOrders();
    if(android.status==='fulfilled') renderProject(account.project);
    show('more-keys',Boolean(keyCursor));show('verification',!auth.currentUser?.emailVerified);
    $('account-email').textContent=auth.currentUser?.email||'';$('gold-email').textContent=`Contact email: ${auth.currentUser?.email||''}`;
    if(android.status==='rejected'||ios.status==='rejected') notice('Some purchases could not refresh. Your existing keys are safe; refresh your account to retry.',true);
    await loadThread();
  } finally {
    loading = false;
    if (epoch !== accountEpoch && auth.currentUser) loadAccount().catch(error => notice(errorMessage(error), true));
  }
}
document.querySelectorAll('[data-view]').forEach(button => button.onclick = () => view(button.dataset.view));
document.querySelectorAll('[data-auth]').forEach(button => button.onclick = () => {
  authMode = button.dataset.auth;
  document.querySelectorAll('[data-auth]').forEach(item => item.setAttribute('aria-pressed', String(item === button)));
  $('auth-title').textContent = authMode === 'signin' ? 'Welcome back' : 'Your MYCAM account';
  $('auth-submit').textContent = authMode === 'signin' ? 'Sign in' : 'Create account';
  $('auth-password').autocomplete = authMode === 'signin' ? 'current-password' : 'new-password';
  $('auth-password').minLength = authMode === 'signin' ? 1 : 8;
  $('auth-error').textContent = '';
});
$('login-button').onclick = () => auth.currentUser ? view('wallet', true) : openAuth();
$('account-signin').onclick = () => openAuth(pendingView);
$('referral-nav').onclick = event => { event.preventDefault(); if (auth.currentUser) view('referrals', true); else openAuth('referrals'); };
$('close-auth').onclick = () => $('auth-dialog').close();
$('auth-form').onsubmit = async event => {
  event.preventDefault(); const button = $('auth-submit'); if (button.disabled) return; button.disabled = true; $('auth-error').textContent = '';
  try {
    const email = $('auth-email').value.trim(), password = $('auth-password').value;
    if (authMode === 'register') { const result = await createUserWithEmailAndPassword(auth, email, password);
      try { await sendEmailVerification(result.user); notice('Account created. Check your inbox to verify your email.'); }
      catch { notice('Account created. Use Send verification email in My account.', true); }
    } else await signInWithEmailAndPassword(auth, email, password);
    $('auth-password').value = ''; $('auth-dialog').close(); view(pendingView, true);
  } catch (error) { $('auth-error').textContent = errorMessage(error); } finally { button.disabled = false; }
};
$('reset-password').onclick = async () => {
  if (!$('auth-email').reportValidity()) return;
  const button = $('reset-password'); button.disabled = true;
  try { await sendPasswordResetEmail(auth, $('auth-email').value.trim()); $('auth-error').textContent = 'If this email has an account, a reset link will arrive shortly.'; }
  catch (error) { $('auth-error').textContent = errorMessage(error); } finally { button.disabled = false; }
};
$('send-verification').onclick = () => work($('send-verification'), async () => { await sendEmailVerification(auth.currentUser); notice('Verification email sent. Check your inbox and spam folder.'); });
$('check-verification').onclick = () => work($('check-verification'), async () => { await reload(auth.currentUser); await auth.currentUser.getIdToken(true); await loadAccount(); notice(auth.currentUser.emailVerified ? 'Email verified.' : 'Your email is not verified yet.'); });
$('logout').onclick = () => work($('logout'), () => signOut(auth));
$('refresh-account').onclick = () => work($('refresh-account'), loadAccount);
$('reload-prices').onclick = () => work($('reload-prices'), async () => {
  void loadBitcoinConfig();
  await loadCatalog();
});
$('bitcoin-close').onclick = () => { activeBitcoinOrderId = null; renderBitcoinInvoice(); };
$('bitcoin-refresh').onclick = () => work($('bitcoin-refresh'), refreshBitcoinInvoice);
$('bitcoin-show-keys').onclick = () => work($('bitcoin-show-keys'), async () => { view('wallet', true); await loadAccount(); });
$('key-form').addEventListener('platformchange', quote);
$('key-consent').onchange = quote;
document.querySelectorAll('[name=provider]').forEach(el => el.onchange = () => {$('key-consent').checked=false;quote();}); $('quantity').oninput = quote;
$('key-form').onsubmit = event => {
  event.preventDefault();
  if (working || !hasConfirmedPlatform() || !$('key-consent').checked) return;
  if (!auth.currentUser) return openAuth('orders');
  if (!auth.currentUser.emailVerified) { notice('Verify your email in My account first.', true); return view('orders', true); }
  const selectedPlatform=platform, prices=currentPrices(), provider=selectedProvider();
  if (working || !selectedPlatform || !prices?.enabled || !prices.providers.includes(provider)) return;
  const win = provider === BITCOIN_PROVIDER ? null : checkoutWindow();
  work($('buy-keys'), async () => { try {
    const quantity = Number($('quantity').value);
    const signature = `${auth.currentUser.uid}:${selectedPlatform}:${provider}:${quantity}:${prices[provider]}`;
    if (keyCheckoutRequest?.signature !== signature) keyCheckoutRequest = { signature, id: crypto.randomUUID() };
    const checkoutData = { quantity, requestId: keyCheckoutRequest.id, expectedAmount: prices[provider] * quantity, expectedCurrency:checkoutCurrency(provider), acceptTerms: $('key-consent').checked };
    if (provider === BITCOIN_PROVIDER) {
      const result = await api('checkout', checkoutData, BITCOIN_ENDPOINT);
      const order = bitcoinOrder(result, {quantity, priceAmount: checkoutData.expectedAmount, createdAtMillis: Date.now()});
      keyCheckoutRequest.orderId = order.orderId;
      activeBitcoinOrderId = order.orderId;
      rememberBitcoinInvoice(order);
      view('orders', true);
      $('bitcoin-invoice-title').focus({preventScroll:true});
      return;
    }
    const result = await keyApi(selectedPlatform,'keys.checkout', { provider, ...checkoutData });
    keyCheckoutRequest.orderId = result.orderId;
    launchCheckout(result, win, selectedPlatform);
  } catch (error) { win?.close(); throw error; }
    view('orders', true); await loadAccount();
  });
};
$('request-gold').onclick = () => { if (!auth.currentUser) openAuth('project'); else { view('project', true); } };
$('gold-form').onsubmit = event => { event.preventDefault(); const button = event.submitter;
  work(button, async () => { projectRequestId ||= crypto.randomUUID();
    const result = await api('gold.request', { telegram: $('telegram').value, brief: $('brief').value, acceptTerms: $('gold-consent').checked, requestId: projectRequestId });
    projectRequestId = null; renderProject(result.project); await loadThread(); notice('Request sent. Chat with the team here before any payment.'); });
};
$('gold-pay-form').onsubmit = event => { event.preventDefault(); if (working || !project) return; const win = checkoutWindow();
  work(event.submitter, async () => { try { const result = await api('gold.checkout', { orderId: project.orderId, expectedAmount: 3000,
    acceptTerms: $('gold-pay-consent').checked, acceptedScope: project.scope }); launchCheckout(result, win); await loadAccount(); }
  catch (error) { win?.close(); throw error; } });
};
$('message-form').onsubmit = event => { event.preventDefault(); if (!project) return;
  work(event.submitter, async () => { messageRequestId ||= crypto.randomUUID(); await api('gold.message', { orderId: project.orderId, text: $('message').value, requestId: messageRequestId });
    messageRequestId = null; $('message').value = ''; await loadThread(); $('messages').scrollTop = $('messages').scrollHeight; });
};
$('new-project').onclick = () => { projectRequestId = null; $('gold-form').reset(); renderProject(null); };
$('older-messages').onclick = () => work($('older-messages'), () => loadThread(true));
$('more-keys').onclick = () => work($('more-keys'), async () => { const epoch = accountEpoch, next = await api('account', { cursor: keyCursor });
  if (epoch !== accountEpoch) return; renderKeys((next.keys || []).map(key=>({...key,platform:'android'})), true); keyCursor = next.nextCursor; show('more-keys', Boolean(keyCursor)); });
let previousUser;
onAuthStateChanged(auth, user => {
  if (previousUser && previousUser !== user?.uid) clearPlatform();
  previousUser = user?.uid;
  accountEpoch++; account = null; iosAccount = null; keyCheckoutRequest = null; project = null; keyCursor = null; chatCursor = null; projectRequestId = null; messageRequestId = null;
  activeBitcoinOrderId = null; bitcoinOrders.clear(); bitcoinOrdersVersion++; renderBitcoinInvoice();
  $('wallet-list').replaceChildren(); $('order-list').replaceChildren(); $('messages').replaceChildren(); $('brief').value = ''; $('message').value = ''; $('telegram').value = '';
  renderProject(null); $('gold-email').textContent = ''; $('gold-consent').checked = false;
  show('account-content', Boolean(user)); show('signed-out', !user); show('logout', Boolean(user)); show('refresh-account', Boolean(user)); show('verification', Boolean(user && !user.emailVerified));
  $('login-button').textContent = user ? 'My account' : 'Sign in';
  $('account-email').textContent = user?.email || 'Sign in to view your keys, payments and project chat.';
  if (user) { view(pendingView); loadAccount().catch(error => notice(errorMessage(error), true)); }
});
let polling = false;
setInterval(async () => {
  if (!auth.currentUser || document.hidden || working || polling) return;
  polling = true;
  try {
    if (pendingView === 'project' && project) await loadThread();
    if (pendingView === 'orders' && ['creating', 'awaiting_payment', 'underpaid', 'confirming'].includes(bitcoinOrders.get(activeBitcoinOrderId)?.status)) await refreshBitcoinInvoice();
  } catch { /* Explicit refresh reports connection failures. */ }
  finally { polling = false; }
}, 15000);
window.addEventListener('focus', () => { if (auth.currentUser && !working) loadAccount().catch(error => notice(errorMessage(error), true)); });
if (location.hash === '#gold') pendingView = 'project';
if (location.hash === '#referrals' || new URL(location.href).searchParams.has('ref')) pendingView = 'referrals';
quote();
void loadBitcoinConfig();
loadCatalog().catch(error => { $('buy-keys').textContent = 'Prices unavailable'; notice(errorMessage(error), true); });
icons();

}
startStore().catch(() => {
  const status = document.getElementById('store-status');
  status.textContent = 'The store could not connect. Please reload the page to sign in or buy keys.';
  status.dataset.error = 'true'; status.hidden = false;
  for (const id of ['buy-keys', 'login-button', 'account-signin', 'request-gold']) document.getElementById(id).disabled = true;
});
