#!/bin/sh
# Capture what the TV is showing and copy the PNG here, over SSH.
#   sh scripts/screenshot.sh                  # -> out/screenshot-<timestamp>.png
#   sh scripts/screenshot.sh shots/home.png   # -> that path
#   TV_HOST=root@192.168.4.30 sh scripts/screenshot.sh
#
# Needs root SSH to the TV (see docs/install.md). The capture service is part of
# webOS itself, not of this app, so the TV does not need the launcher installed
# or running - whatever is on screen is what you get.
set -eu

HOST="${TV_HOST:-lgtv}"
OUT="${1:-out/screenshot-$(date +%Y%m%d-%H%M%S).png}"
REMOTE="/tmp/lg-launcher-shot-$$.png"

echo "Capturing from $HOST..."

# luna-send writes nothing and returns 0 when stdout is not a tty, so this needs
# -tt. Without it the capture silently does nothing and the reply is unreadable.
ssh -tt -o ConnectTimeout=10 "$HOST" \
  "luna-send -n 1 -f 'luna://com.webos.service.capture/executeOneShot' \
    '{\"path\":\"$REMOTE\",\"method\":\"DISPLAY\",\"format\":\"PNG\"}' >/dev/null 2>&1; exit" \
  >/dev/null 2>&1 || true

if ! ssh -o ConnectTimeout=10 "$HOST" "[ -s '$REMOTE' ]" 2>/dev/null; then
  echo "Capture produced no file on $HOST." >&2
  echo "Check the TV is awake and 'ssh $HOST' works, then run by hand with -tt:" >&2
  echo "  ssh -tt $HOST \"luna-send -n 1 -f luna://com.webos.service.capture/executeOneShot '{\\\"path\\\":\\\"/tmp/s.png\\\",\\\"method\\\":\\\"DISPLAY\\\",\\\"format\\\":\\\"PNG\\\"}'\"" >&2
  exit 1
fi

mkdir -p "$(dirname "$OUT")"
scp -q "$HOST:$REMOTE" "$OUT"
ssh -o ConnectTimeout=10 "$HOST" "rm -f '$REMOTE'" 2>/dev/null || true

echo "Wrote $OUT"
