#!/bin/sh
# Build, package, install and launch on a TV registered with ares-setup-device.
#   npm run deploy            # uses device "tv"
#   TV_DEVICE=cx npm run deploy
set -eu
DEVICE="${TV_DEVICE:-tv}"
APP_ID=$(node -p "require('./appinfo.json').id")

npm run package
IPK=$(ls -t out/*.ipk | head -n 1)
echo "Installing $IPK on '$DEVICE'..."
npx ares-install -d "$DEVICE" "$IPK"
npx ares-launch -d "$DEVICE" "$APP_ID"
