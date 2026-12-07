#!/bin/sh
# Copy a config.json to the TV over SSH (root, via Homebrew Channel's SSH server).
#   sh scripts/install-config.sh <tv-ip> [path/to/config.json]
set -eu
TV="${1:?usage: install-config.sh <tv-ip> [config.json]}"
CFG="${2:-config.json}"
DEST=/home/root/.lg-custom-launcher

ssh "root@$TV" "mkdir -p $DEST"
scp "$CFG" "root@$TV:$DEST/config.json"
echo "Copied. On the TV, choose 'Reload config' (or restart the launcher)."
