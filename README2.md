# AADAconnect

A suite of interconnected smart-home web apps — landing page, login, dashboard,
device controller, and WiFi provisioning — built with vanilla HTML/CSS/JS and
MQTT over WSS.

## Structure

```
.
├── index.html                Landing / welcome screen
├── login.html                 Login + implicit account creation
├── dashboard.html             Device dashboard, rooms, settings
├── control.html               Single-device control screen
├── wifi_setup.html            WiFi provisioning flow
├── manifest.json              PWA manifest
├── service-worker.js          Offline app-shell caching (network unaffected)
│
├── css/
│   ├── base/
│   │   └── reset.css          Shared box-sizing/tap-highlight reset — the
│   │                          one rule that was byte-identical across
│   │                          control/dashboard/login/wifi_setup
│   ├── index/     index.css
│   ├── login/     tokens.css, login-card.css, modals.css, feedback.css
│   ├── dashboard/ tokens.css, shell.css, device-grid.css, states.css,
│   │              layouts.css, nav-overlay.css, detail.css, rooms.css
│   ├── control/   tokens.css, layout.css, device-panel.css, timer.css,
│   │              scheduling.css, sheets.css, overlays.css
│   └── wifi_setup/ tokens.css, shell.css, cards.css, controls.css, dialog.css
│
├── js/
│   ├── common/
│   │   └── pwa-register.js    Shared service-worker registration
│   ├── index/     index.js (particle/logo animation), index-router.js (CTA routing)
│   ├── login/     init.js, ui-feedback.js, auth.js
│   ├── dashboard/ haptics.js, state.js, init.js, sheets.js, settings.js,
│   │              rooms.js, room-device-assignment.js, device-menu.js,
│   │              device-removal.js, device-grid.js, device-detail.js,
│   │              mqtt.js, network.js
│   ├── control/   state.js, theme.js, ui.js, rooms.js, haptics.js, init.js,
│   │              mqtt.js, timer.js, scheduling.js, timer-capsule.js,
│   │              media-protection.js
│   └── wifi_setup/ init.js, provisioning.js
│
└── assets/                    Not populated here — see "Assets" below.
    ├── dashboard_alert.png
    ├── device_pics/1/controller/device101.png
    ├── device_pics/1/dashboard/   (device_101.png, device_101_1.svg)
    ├── docs/manual.html
    ├── logos/                 AADAconnect_logo.png,
    │                          AADAconnect_logo_(192X192).png,
    │                          AADAconnect_logo_(512X512).png
    └── roomsBG_pics/          per-room light/dark background images
```

## Assets

This repo only creates the **folder structure** under `assets/` — every
leaf directory has a `.gitkeep` so it survives a `git clone`, but no image
files are included; drop your existing `assets/` content in as-is and every
path will line up, since these are exactly the paths the app already
hardcodes (`assets/roomsBG_pics/kitchen_dark.png`,
`assets/device_pics/1/controller/device101.png`,
`assets/logos/AADAconnect_logo_(512X512).png`, etc. — none of these changed
during this refactor).

## Why this split (CSS/JS module boundaries)

Each page's original single `<style>`/`<script>` block is now split into
several files, one concern per file, loaded via multiple `<link>`/`<script>`
tags **in the same relative order as the original code** — nothing was
reordered, only cut apart at the section boundaries the code already had
(most were already marked with `── Section ──`-style comments).

This mattered more than it might sound: browsers parse each `<link>`
stylesheet as an independent document, so a badly-chosen CSS split point
can change which rules a browser's error-recovery logic keeps or drops —
even for a page that has no bugs, and *especially* for one that does. So
every split here was checked, not just written by eye:

- Every CSS and JS chunk was diffed against the matching slice of the
  original file, byte for byte.
- Every CSS split was also re-parsed with a spec-compliant CSS parser
  (`tinycss2`) and compared rule-by-rule against parsing the *original,
  unsplit* file — confirming the exact same rules succeed or fail in both,
  in the same order.
- Every JS chunk was checked with `node --check` for independent syntax
  validity, on top of the byte-diff.

That parser-level check caught something worth knowing about regardless of
this refactor: `control.html`'s CSS has a pre-existing bug — a `.hero-glow`
selector is missing (only its declarations survived), which corrupts CSS
parsing enough that the browser silently drops the `@keyframes pulseGlow`
rule right after it. Net effect: the glow behind the device image on the
control screen likely doesn't render or pulse as intended today. This isn't
something this refactor caused or changed — it reproduces the exact same
(broken) behavior — but since it surfaced during verification, it's flagged
here rather than silently carried forward unmentioned. Worth a look in
`css/control/layout.css` around the `.status-top-fade.fade-offline` /
`.hero-glow` rules whenever you have time; not fixed here since that would
be a behavior change, not a refactor.

`index.html`'s particle-animation script (`js/index/index.js`) was **not**
split further — unlike the other pages, its top-level code runs immediately
(not deferred to an event), so further slicing would need the exact same
rule-by-rule verification treatment for comparatively little benefit on a
540-line file that's already a single cohesive concern.

## Running locally

```bash
npx serve .
# or
python3 -m http.server 8080
```

## Deploying (GitHub Pages)

1. Push this repo to GitHub.
2. Settings → Pages → Deploy from branch → `main`, `/ (root)`.
3. Add your real `assets/` files (see above) before or after deploying —
   nothing else needs to change either way.

## Known caveats (pre-existing, not introduced by this refactor)

- **Login "auth" is device-level convenience, not real security.** Emails/
  passwords are SHA-256 hashed and stored in `localStorage` with no
  server-side check — first login on a device effectively creates the
  account.
- See the `.hero-glow` / `pulseGlow` note above.
