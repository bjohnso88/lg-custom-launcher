#!/bin/sh
# Capture what the TV is showing and copy the PNG here, over SSH.
#   sh scripts/screenshot.sh                  # -> out/screenshot-<timestamp>.png
#   sh scripts/screenshot.sh shots/home.png   # -> that path
#   TV_HOST=192.168.4.30 sh scripts/screenshot.sh
#
# Needs root SSH to the TV (see docs/install.md). The capture service is part of
# webOS itself, not of this app, so the TV does not need the launcher installed
# or running - whatever is on screen is what you get.
set -eu

HOST="${TV_HOST:-lgtv}"
OUT="${1:-out/screenshot-$(date +%Y%m%d-%H%M%S).png}"
REMOTE="/tmp/lg-launcher-shot-$$.png"

# webOS 5 answers on com.webos.service.capture; older firmware used
# com.webos.service.tv.capture. Try both before giving up.
SERVICES="com.webos.service.capture com.webos.service.tv.capture"

echo "Capturing from $HOST..."
captured=""
for svc in $SERVICES; do
  if ssh -o ConnectTimeout=10 "$HOST" \
      "luna-send -n 1 -f 'luna://$svc/executeOneShot' \
        '{\"path\":\"$REMOTE\",\"method\":\"DISPLAY\",\"format\":\"PNG\"}' \
        >/dev/null 2>&1 && [ -s '$REMOTE' ]"; then
    captured="$svc"
    break
  fi
done

if [ -z "$captured" ]; then
  echo "No capture service answered on $HOST." >&2
  echo "Tried: $SERVICES" >&2
  echo "Check the TV is awake and 'ssh $HOST' works, then run the luna-send by hand to see the error." >&2
  exit 1
fi

mkdir -p "$(dirname "$OUT")"
scp -q "$HOST:$REMOTE" "$OUT"
ssh "$HOST" "rm -f '$REMOTE'" || true

echo "Wrote $OUT  (via $captured)"
