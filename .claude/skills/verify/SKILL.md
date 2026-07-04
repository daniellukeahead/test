---
name: verify
description: Build/launch/drive recipe for verifying the Stride static web app in this repo.
---

# Verifying Stride

Static site — no build, no deps. Surface is the browser.

## Launch

Serve the repo root over HTTP (ES module script requires it):

```js
// or: npx serve /home/user/test
require("http").createServer(/* static file handler rooted at repo */).listen(4173);
```

## Drive (Playwright)

- Chromium executable: `/opt/pw-browsers/chromium-1194/chrome-linux/chrome`
  (pass as `executablePath`; do NOT run `playwright install`).
- Install `playwright` npm package in a scratch dir, not the repo.

Gotchas learned the hard way:

- The focus-picker radios are visually hidden; `page.check()` times out.
  Click the styled label instead: `page.click('#ob-focus label:has(input[value="muscle"])')`.
- App state is `localStorage["stride-state-v1"]`. Seed it directly and
  reload to skip onboarding. Corrupt JSON must fall back to onboarding.
- Onboarding → dashboard: wait for `#app:not(.hidden)`.

Flows worth driving: onboarding submit; each tracker's controls
(`[data-action]` buttons inside `[data-tracker="…"]` cards); workout &
settings `<dialog>`s; chat form (`#chat-form`) including chat-logging
intents ("I drank two glasses of water") and an off-topic question
(should hit the fallback); reload for persistence; focus switch in
Settings should reorder cards and change `.tracker-card.priority`.

Regression checks: page `scrollWidth` == viewport width at 1440px and
390px; zero console errors; `.entry-list` escapes HTML in food names.
