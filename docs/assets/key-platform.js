// A URL or a checked radio is a request to choose a key. Only the Agree button
// commits a choice, and that choice lasts for this page only.
const groups = {
  android: {
    name: 'Android / Windows',
    devices: 'Android devices or Windows PCs',
    excluded: 'iPhone, iPad or Mac (including MacBook)',
  },
  ios: {
    name: 'iPhone / iPad / Mac',
    devices: 'iPhone, iPad or Mac (including MacBook)',
    excluded: 'Android devices or Windows PCs',
  },
};
const byId = id => document.getElementById(id);
const form = byId('key-form');
const options = byId('key-platforms');
const dialog = byId('platform-dialog');
const radios = [...options.querySelectorAll('input[name=platform]')];
let pending = null;
export let platform = null;
export const platformName = value => groups[value]?.name || 'MYCAM';
const platformSummary = () => platform
  ? `Your ${groups[platform].name} key will not work on ${groups[platform].excluded}.`
  : 'Select a key and confirm it works on your device before paying.';
export const hasConfirmedPlatform = () => Boolean(platform && !dialog.open && form.elements.platform.value === platform);

function setPlatform(value, requested = value) {
  platform = value;
  radios.forEach(input => { input.checked = input.value === value; });
  byId('key-consent').checked = false;
  if (!value) {
    byId('key-methods').disabled = true;
    byId('quantity').disabled = byId('key-consent').disabled = byId('buy-keys').disabled = true;
  }
  byId('platform-summary').textContent = platformSummary();
  const url = new URL(location.href);
  if (requested) url.searchParams.set('platform', requested);
  else url.searchParams.delete('platform');
  if (url.href !== location.href) history.replaceState(history.state, '', url);
  form.dispatchEvent(new Event('platformchange'));
}

function ask(value, onAgree, origin) {
  if (!Object.hasOwn(groups, value) || dialog.open) return;
  const group = groups[value];
  pending = { onAgree, origin };
  byId('platform-title').textContent = `${group.name} key`;
  byId('platform-supported').textContent = group.devices;
  byId('platform-unsupported').textContent = group.excluded;
  dialog.showModal();
  dialog.scrollTop = 0;
}

function choose(input) {
  if (options.disabled || dialog.open) return;
  setPlatform(null, input.value);
  input.checked = true;
  ask(input.value, () => setPlatform(input.value), input);
}

function finish(agreed) {
  if (!pending) return;
  const { onAgree, origin } = pending;
  pending = null;
  dialog.close();
  if (origin) {
    if (!agreed) setPlatform(null);
    origin.focus({ preventScroll: true });
    origin.closest('label').scrollIntoView({ block: 'nearest', behavior: 'instant' });
  }
  if (agreed) onAgree();
}

// A previous order may belong to a different group from the current form.
export function confirmOrderPlatform(value, onAgree) {
  ask(value, onAgree);
}

export function clearPlatform() {
  finish(false);
  setPlatform(null);
}

byId('platform-agree').onclick = () => finish(true);
byId('platform-decline').onclick = byId('platform-close').onclick = () => finish(false);
dialog.oncancel = event => { event.preventDefault(); finish(false); };
dialog.onclose = () => { if (!dialog.open) finish(false); };
dialog.onclick = event => {
  if (event.target !== dialog) return;
  const box = dialog.getBoundingClientRect();
  if (event.clientX < box.left || event.clientX > box.right ||
      event.clientY < box.top || event.clientY > box.bottom) finish(false);
};
for (const input of radios) {
  input.onclick = input.onchange = () => choose(input);
}
const requested = new URL(location.href).searchParams.get('platform');
const initial = radios.find(input => input.value === requested);
options.disabled = false;
if (initial) {
  choose(initial);
  // Following the #keys fragment on load can move focus out of the dialog.
  window.addEventListener('pageshow', () => {
    if (dialog.open && !dialog.contains(document.activeElement)) byId('platform-title').focus();
  }, { once: true });
} else setPlatform(null);
