---
title: webOS and browser compatibility
type: reference
created: 2026-12-07
updated: 2026-12-09
sources:
  - code: vite.config.ts
  - code: src/polyfills.ts
verified_at: 128adbc
---

# Compatibility

| webOS | Model | Firmware | Root method | Status | Reported by |
| --- | --- | --- | --- | --- | --- |
| 5.6.2 | OLED CX | 04.64.00 | SlopBro + Homebrew Channel | ✅ Works | @bjohnso88 |

**Status key:** ✅ works · 🟡 partly works (see notes) · ❌ doesn't work · 🔬 untested

Got it running on another TV? [Open a compatibility report](../../../issues/new?template=compatibility.yml) and include the output of:

```sh
ssh root@<tv-ip> "luna-send -n 1 luna://com.webos.service.tv.systemproperty/getSystemInfo '{\"keys\":[\"modelName\",\"firmwareVersion\",\"sdkVersion\"]}'"
```

The launcher is built for the web engine in webOS 5 (Chromium 68) — `vite.config.ts:32`
sets `target: 'chrome68'` — so it should also run on newer webOS versions. Older ones
(webOS 3/4) aren't targeted yet.

> ⚠️ Chromium 68 predates several things that are reflexes now: no optional chaining or
> nullish coalescing in output, no `gap` on flexbox, no `aspect-ratio`, and no
> `Array.prototype.flat`/`flatMap`. The build target catches the *syntax* at build time,
> but a missing runtime method like `flatMap` compiles happily and only fails on the TV.
> Reach for `reduce`/`concat` instead.

## What differs between firmwares

The browser's app id is the one that has actually bitten: webOS 5 ships
`com.webos.app.enactbrowser` while older firmware used `com.webos.app.browser`. The
launcher detects it at runtime rather than assuming — see [[tile-actions]].
