#!/bin/sh
# Install the auto-updater on the TV over SSH (root, via Homebrew Channel).
#   sh scripts/install-updater.sh <tv-ip>                 # install and check now
#   LGCL_TOKEN_FILE=token.txt sh scripts/install-updater.sh <tv-ip>
#                                                         # also copy a GitHub token (private repo)
#   sh scripts/install-updater.sh <tv-ip> remove          # uninstall
set -eu
TV="${1:?usage: install-updater.sh <tv-ip> [remove]}"
HOOK=/var/lib/webosbrew/init.d/lg-custom-launcher-updater
CONF=/home/root/.lg-custom-launcher

if [ "${2:-}" = "remove" ]; then
  ssh "root@$TV" "kill \$(cat /tmp/lg-custom-launcher-update.pid 2>/dev/null) 2>/dev/null; rm -f $HOOK $CONF/github-token"
  echo "Auto-updater removed."
  exit 0
fi

ssh "root@$TV" "mkdir -p /var/lib/webosbrew/init.d $CONF"
scp "$(dirname "$0")/updater.sh" "root@$TV:$HOOK"
ssh "root@$TV" "chmod +x $HOOK"
if [ -n "${LGCL_TOKEN_FILE:-}" ]; then
  scp "$LGCL_TOKEN_FILE" "root@$TV:$CONF/github-token"
  ssh "root@$TV" "chmod 600 $CONF/github-token"
fi

echo "Installed at $HOOK. Checking for an update now..."
ssh "root@$TV" "$HOOK --once" || true
# Start the background loop now too, so it doesn't wait for the next reboot.
ssh "root@$TV" "$HOOK"
echo "Done. It checks again every 6 hours and at every boot."
