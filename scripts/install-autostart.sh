#!/bin/sh
# Install the boot autostart hook on the TV over SSH.
#   sh scripts/install-autostart.sh <tv-ip>        # install
#   sh scripts/install-autostart.sh <tv-ip> remove # uninstall
set -eu
TV="${1:?usage: install-autostart.sh <tv-ip> [remove]}"
HOOK=/var/lib/webosbrew/init.d/lg-custom-launcher

if [ "${2:-}" = "remove" ]; then
  ssh "root@$TV" "rm -f $HOOK" && echo "Autostart removed."
  exit 0
fi
ssh "root@$TV" "mkdir -p /var/lib/webosbrew/init.d"
scp "$(dirname "$0")/autostart.sh" "root@$TV:$HOOK"
ssh "root@$TV" "chmod +x $HOOK"
echo "Autostart installed at $HOOK. Reboot the TV (unplug ~30 s for a true cold boot) to test."
