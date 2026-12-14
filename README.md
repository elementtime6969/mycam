# MYCAM

Official downloads and support for MYCAM on Android, Windows PC Studio, Mac and supported jailbroken iPhones.

**[Get more information](mailto:willizbruce@outlook.com)** about MyCam, setup, or support.

**[Buy MYCAM keys now](https://elementtime6969.github.io/mycam/store.html#keys)** · **[MYCAM Gold](https://elementtime6969.github.io/mycam/store.html#gold)** · **[My account](https://elementtime6969.github.io/mycam/store.html#account)**

Sign in to purchase activation keys with crypto or Paystack where available. Prices match the app. Android keys provide one calendar month from activation, and iPhone / iPad keys provide 30 days. Verified purchases are saved in your account.

**MYCAM Gold is a separate custom app or website development service, from start to finish within an agreed scope. The £3,000 one-time project fee is not the price of a MYCAM activation key or subscription.** Submit your email, Telegram username and project brief, then chat with the admin. Payment is through NOWPayments only and stays locked until the project scope is approved. Requests may be declined; Gold is not unlimited development.

By downloading or using MYCAM, you agree to the [MYCAM Terms of Use](TERMS.md).

## Download

**Mac public preview:** [Download MYCAM Mac 0.4.0](https://github.com/elementtime6969/mycam/releases/download/mac-v0.4.0/MYCAM-Mac-0.4.0-universal.dmg) · [Mac setup](https://elementtime6969.github.io/mycam/mac-setup.html). About 28.5 MB. Uses **iOS activation keys**. Neural Photo is not included.


[Download MYCAM v2.29.91](https://github.com/elementtime6969/mycam/releases/download/v2.29.91/Mycam-v2.29.91.apk)

Fixed a clone engine bug. Added a new theme, device information, and a free engine that requires no payment.

[3D model download ZIP](https://wallpaper-5b02e.web.app/mycam/live3d/neural-v1.zip) (482 MB). In MyCam, open **Live 3D Studio → MyCam Photo → Import model pack** and select the downloaded ZIP.

Non-root engine users must also install the third-party helper that powers the non-root setup:

[Download MOCHI helper](https://raw.githubusercontent.com/elementtime6969/mycam/main/downloads/MOCHI.apk)

## Windows PC Studio

**[Download MYCAM PC Studio v1.0.10 for Windows · Setup R3](https://github.com/elementtime6969/mycam/releases/download/pc-v1.0.10-r3/MYCAM-PC-Setup-1.0.10-x64-r3.exe)**

Run the 87 MB installer. A new installation downloads about 8.9 GB more. Setup verifies each package, installs the cameras and creates shortcuts. You can **Pause** or choose **Save & close**, then reopen the same R3 installer on this PC to resume.

If PC Studio reports a missing file such as `torch_cuda.dll`, close Studio and run Setup R3 in the existing installation folder. Choose **Repair** to download only the packages needed to restore missing or damaged files.

- Windows 11 x64, including Home and Pro. Administrator access and internet are required. Allow 25 GB free during installation. If Setup rejects the Windows version, check **System type** and **OS build** in **Settings → System → About**. Setup requires build 22000 or later and an x64-compatible PC. If both match, open setup from File Explorer with Windows compatibility mode off.
- MyCam Photo prepares images locally and plays the animation on the GPU. The separate Neural photo option requires supported NVIDIA CUDA hardware.
- Activate with a valid MYCAM key or purchase access inside the app. Feature and voice-account limits still apply.
- This release is not Authenticode publisher-signed; Windows may show an unknown-publisher warning. Verify the official release and checksums before installing.

[Windows tutorial](https://youtu.be/7yKQAaP4SZ0?si=lLMXI89LKjY_VblE) · [Windows release and SHA-256 checksums](https://github.com/elementtime6969/mycam/releases/tag/pc-v1.0.10-r3)

Version **1.0.10** adds Live RTMP from OBS, HyperCard with remote controls, and Motion Sync with depth controls. Live RTMP includes FFmpeg under LGPL 3.0 or later. [Download the FFmpeg source](https://github.com/elementtime6969/mycam/releases/download/pc-v1.0.10/MYCAM-PC-1.0.10-FFmpeg-source.zip). The Windows remote includes Free resize and Media in 3D. In VMOS Cloud, select the plain **Camera** entry with a 9:16 MYCAM canvas for portrait output. Imported images still fill the canvas by default. PC Studio offers 1080p and 4K virtual-camera output, a custom virtual-camera name, and an in-app Decart guide. Decart requires feature access and credits. MyCam Photo still offers 49 prepared head views. Neural photo supports compatible NVIDIA CUDA hardware, including RTX 50-series GPUs. Close MYCAM, run the new setup over your existing installation, and reopen it. On Windows 11 N editions, including Pro N, install the [Media Feature Pack](https://support.microsoft.com/en-us/windows/experience/platform-variants/media-feature-pack-for-windows-n) if missing, then restart.

The application source code and signing keys are not included. Use only authorized media; never use MYCAM to bypass age, identity or liveness verification.

## A1 assistant

A1 assistant is the companion app for MYCAM users. An active MYCAM subscription on the same phone also unlocks A1 assistant. Install and open MYCAM, then refresh access in A1. If you do not have active access, check the payment options in A1 for shared MYCAM + A1 access.

[Download A1 assistant v1.7.8](https://raw.githubusercontent.com/elementtime6969/mycam/main/downloads/A1-assistant-v1.7.8.apk)

Scroll down to learn more about MYCAM modes and OBS setup.

## MYCAM iOS for Sileo

Jailbroken iPhone users can install MYCAM iOS and receive future package updates through the official Sileo repository:

**[Add the MYCAM iOS repository to Sileo](https://shareswhatyoucan.com/mycam/)**

Sileo source: `https://shareswhatyoucan.com/mycam/`

## Ready Rooted Phone From Us

**Buy a full rooted phone from us if you want MYCAM ready without doing the device setup yourself.** Open MYCAM and submit a rooted phone request with your model, country, shipping details and phone photo. We review availability, pricing and shipping, then reply in your private MYCAM order thread.

![Ready rooted phone for MYCAM setup](docs/assets/rooted-phone-ad.png)

## What MYCAM Does

MYCAM replaces the normal Android camera feed inside supported apps. It hooks into Android Camera1 and Camera2 flows, including preview, capture session, and ImageReader paths, so a selected target app can receive controlled virtual camera video instead of the physical camera feed.

MYCAM can swap the live camera during calls or camera sessions with:

- Pre-recorded video from the phone.
- Local media selected inside MYCAM.
- OBS livestream video through Live RTMP.
- A local MediaMTX server running on the same private Wi-Fi network.

Supported workflows include:

- **Standalone engine** for MYCAM setup directly on rooted Android phones.
- **MYCAM Legacy LSPosed mode** for users who enable MYCAM through LSPosed.
- **Non-root engine** with the required MOCHI helper APK for supported non-root setups.
- **Video mode** for selected clips.
- **Photo mode** for selected images.
- **Live RTMP** for OBS-to-phone streaming.
- **Watch mode** to keep MYCAM ready when the target app opens the camera.
- **Remote controls** for swap, play/pause, reload, freeze/unfreeze, speed, mute, previous, and next.
- **Clone mode** for creating separated supported social app profiles for accounts you own.
- **Android ID changer** for testing, app-profile isolation, and supported cloned app environments.

MYCAM is designed for supported camera apps and social media apps that use Android camera APIs, including Instagram, WhatsApp, WhatsApp Business, Messenger, TikTok, Telegram, Snapchat, Facebook, and other supported apps that open the Android camera.

Use MYCAM only with your own accounts, devices, and content, and follow the rules of the apps and platforms you use.

## Use Cases

### Control MYCAM While A Target App Is Active

Use MYCAM Remote to swap media, pause or play, reload, freeze or unfreeze, change speed, mute, and move between clips while the selected target app is using the virtual camera.

![MYCAM remote controls with Live RTMP and WhatsApp selected](docs/assets/mycam-app-remote.jpg)

### Replace A Live Call Camera With Pre-recorded Video

MYCAM can hook the target app camera during a live call or camera session and swap the physical camera feed with selected pre-recorded video, local media, or OBS RTMP output.

![WhatsApp live call using MYCAM virtual camera video and remote controls](docs/assets/mycam-whatsapp-call.jpg)

## Current Version

| Field | Value |
| --- | --- |
| App | MYCAM |
| Package | `com.destiny.mycam` |
| Version | `2.29.91` |
| Version code | `156` |
| APK file | `Mycam-v2.29.91.apk` release asset |
| APK size | `458,807,181` bytes |
| Published | `2026-12-11` |

## Requirements

- A rooted Android phone for standalone and MYCAM Legacy LSPosed modes, or a supported non-root Android setup with the MOCHI helper.
- Install the current MYCAM APK.
- Use the standalone engine, or use MYCAM Legacy LSPosed mode for LSPosed setups.
- Select and prepare the target app inside MYCAM.
- Live RTMP requires the MYCAM Windows tools package when streaming from OBS.

## Install

1. Download the APK from the link above.
2. Open the APK on your Android device.
3. If Android asks, allow installs from the browser or file manager you used.
4. For non-root engine setup, install the [MOCHI helper](https://raw.githubusercontent.com/elementtime6969/mycam/main/downloads/MOCHI.apk).
5. Follow the [MYCAM standalone setup tutorial](https://youtu.be/57yzC7uYvX0?is=32Vgl2QqTEK6dMv6), the [MYCAM Legacy LSPosed tutorial](https://youtu.be/dzsUGq8qy1Y?si=q0GkRN_WRSyMR5h4), or the [non-rooted Android tutorial](https://youtu.be/N-sgR6y6h9s?is=lj3b_pDY7KCkOEXu).
6. Open MYCAM after installation.

MYCAM uses a server-side update and integrity gate. First launch requires internet so the app can verify the official build.

## Live RTMP Tools

Live RTMP support uses a companion Windows tools package with the local media server files and OBS setup needed for optional livestreaming from OBS to MYCAM.

- Tools download: [Download MYCAM Live RTMP tools](https://github.com/elementtime6969/mycam/releases/download/v2.25.7/tools.rar)
- OBS tutorial: [For OBS LIVE STREAMING TUTORIAL WATCH IT](https://youtu.be/4k45NKvzP4k?is=LY8h0Eux9Xc-1cVY)
- Setup guide: [MYCAM Live RTMP setup](docs/live-rtmp-setup.md)

## Support And Comments

Use [GitHub Issues](https://github.com/elementtime6969/mycam/issues) for comments, bug reports, and download problems.

## Repository Policy

This repository is for official MYCAM downloads, Live RTMP setup documentation, and user comments only. The MYCAM source code is not published here, and code contributions are not accepted.
