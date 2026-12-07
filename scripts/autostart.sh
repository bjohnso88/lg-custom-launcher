#!/bin/sh
# Homebrew Channel runs every executable file in /var/lib/webosbrew/init.d/
# at boot. Copy this there (without the .sh) to open the launcher on startup:
#   see docs/autostart.md
APP_ID="io.github.bjohnso88.lgcustomlauncher"

(
  # Wait (up to ~60 s) until the application manager answers on the bus.
  i=0
  while [ "$i" -lt 60 ]; do
    if luna-send -n 1 -w 2000 luna://com.webos.applicationManager/getForegroundAppInfo '{}' 2>/dev/null | grep -q returnValue; then
      break
    fi
    sleep 1
    i=$((i + 1))
  done
  # Let LG's own startup apps settle so ours ends up in front.
  sleep 5
  luna-send -n 1 luna://com.webos.applicationManager/launch "{\"id\":\"$APP_ID\"}"
) >/tmp/lg-custom-launcher-autostart.log 2>&1 &
