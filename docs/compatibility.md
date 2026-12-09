---
title: webOS and browser compatibility
type: reference
created: 2026-12-07
updated: 2026-12-07
sources:
  - code: vite.config.ts
  - code: src/polyfills.ts
verified_at: 280ad58
---

# Compatibility

| webOS | Model | Firmware | Root method | Status | Reported by |
| --- | --- | --- | --- | --- | --- |
| 5.x | OLED CX | _pending_ | _pending_ | 🟡 In development | @bjohnso88 |

**Status key:** ✅ works · 🟡 partly works (see notes) · ❌ doesn't work · 🔬 untested

Got it running on another TV? [Open a compatibility report](../../../issues/new?template=compatibility.yml) and include the output of:

```sh
ssh root@<tv-ip> "luna-send -n 1 luna://com.webos.service.tv.systemproperty/getSystemInfo '{\"keys\":[\"modelName\",\"firmwareVersion\",\"sdkVersion\"]}'"
```

The launcher is built for the web engine in webOS 5 (Chromium 68), so it should also run on newer webOS versions. Older ones (webOS 3/4) aren't targeted yet.
