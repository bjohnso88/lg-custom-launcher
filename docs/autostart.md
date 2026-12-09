---
title: Launching at boot
type: operation
created: 2026-12-07
updated: 2026-12-07
sources:
  - code: scripts/autostart.sh
  - code: scripts/install-autostart.sh
verified_at: 280ad58
---

# Start the launcher on boot

Homebrew Channel runs every executable file in **`/var/lib/webosbrew/init.d/`** when the TV boots. We put a small script there that waits for the system to come up, then launches the app.

## Install

```sh
sh scripts/install-autostart.sh <tv-ip>
```

That copies [`scripts/autostart.sh`](../scripts/autostart.sh) to `/var/lib/webosbrew/init.d/lg-custom-launcher` and makes it executable.

To test, do a **cold boot**: unplug the TV for about 30 seconds. Turning it off with the remote only puts most LG TVs into standby, so init scripts don't run again.

Log of the last run: `ssh root@<tv-ip> cat /tmp/lg-custom-launcher-autostart.log`

## Remove

```sh
sh scripts/install-autostart.sh <tv-ip> remove
```

## Notes and limits

- If Homebrew Channel's **Block system updates** or **Failsafe mode** settings change, check init.d scripts still run on your firmware.
- Waking from standby doesn't run init scripts. Keeping the launcher in front after wake-up is on the roadmap.
- The **Home** button still opens LG's home bar.
