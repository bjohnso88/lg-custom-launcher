#!/bin/sh
# lg-custom-launcher auto-updater. Runs on the TV (rooted, Homebrew Channel).
#
# Homebrew Channel runs every executable file in /var/lib/webosbrew/init.d/ at
# boot; scripts/install-updater.sh copies this there. At boot it starts a
# background loop that checks the repo's latest GitHub Release (shortly after
# boot, then every 6 hours) and installs its .ipk when it's newer than the
# installed app. The download is checked against the release's SHA256SUMS.
#
#   lg-custom-launcher-updater          start the background loop (what boot does)
#   lg-custom-launcher-updater --once   check and update once, in the foreground
#
# While the GitHub repo is private, put a read-only token in
# /home/root/.lg-custom-launcher/github-token (see docs/auto-update.md).
# Log: /tmp/lg-custom-launcher-updater.log

APP_ID="io.github.bjohnso88.lgcustomlauncher"
REPO="${LGCL_REPO:-bjohnso88/lg-custom-launcher}"
API="${LGCL_API:-https://api.github.com}"
CONF_DIR="${LGCL_CONF_DIR:-/home/root/.lg-custom-launcher}"
TMP="${LGCL_TMP:-/tmp/lg-custom-launcher-update}"
LOG="${LGCL_LOG:-/tmp/lg-custom-launcher-updater.log}"
INTERVAL="${LGCL_INTERVAL:-21600}"   # 6 hours between checks
RETRY="${LGCL_RETRY:-600}"           # 10 minutes after a failed check
BOOT_DELAY="${LGCL_BOOT_DELAY:-90}"  # let the TV finish booting first

log() { echo "$(date '+%Y-%m-%d %H:%M:%S') $*"; }

luna() { luna-send -n 1 -w 10000 "$@" 2>/dev/null; }

# curl that adds the GitHub token when one is configured.
gh_curl() {
  if [ -s "$CONF_DIR/github-token" ]; then
    curl -fsSL --max-time 300 -H "Authorization: Bearer $(tr -d ' \r\n' <"$CONF_DIR/github-token")" "$@"
  else
    curl -fsSL --max-time 300 "$@"
  fi
}

# Print the value of the first "key": "value" pair in flattened JSON on stdin.
json_str() {
  sed -n "s/^[[:space:]]*\"$1\"[[:space:]]*:[[:space:]]*\"\([^\"]*\)\".*/\1/p" | head -n 1
}

# One JSON member per line, good enough for sed/awk on GitHub and luna replies.
flatten() { tr ',{}[]' '\n\n\n\n\n'; }

# Installed version, "none" if the app isn't installed; fails if luna doesn't answer.
installed_version() {
  info=$(luna luna://com.webos.applicationManager/getAppInfo "{\"id\":\"$APP_ID\"}")
  case "$info" in
    *'"returnValue":true'* | *'"returnValue": true'*)
      v=$(printf '%s\n' "$info" | flatten | json_str version)
      echo "${v:-none}" ;;
    *returnValue*) echo none ;;
    *) return 1 ;;
  esac
}

foreground_app() {
  luna luna://com.webos.applicationManager/getForegroundAppInfo '{}' | flatten | json_str appId
}

is_version() {
  case "$1" in
    '' | *[!0-9.]* | .* | *. | *..*) return 1 ;;
    *) return 0 ;;
  esac
}

# newer A B: succeeds when version A is higher than version B (x.y.z, numeric).
newer() {
  for i in 1 2 3; do
    x=$(echo "$1" | cut -d. -f"$i"); y=$(echo "$2" | cut -d. -f"$i")
    [ "${x:-0}" -gt "${y:-0}" ] && return 0
    [ "${x:-0}" -lt "${y:-0}" ] && return 1
  done
  return 1
}

# API URL of the release asset whose name ends with $1 (flattened release JSON on stdin).
asset_url() {
  awk -v suf="$1" '
    /"url"[ \t]*:[ \t]*"[^"]*\/releases\/assets\/[0-9]+"/ {
      u = $0; sub(/^[^:]*:[ \t]*"/, "", u); sub(/".*$/, "", u)
    }
    /"name"[ \t]*:/ {
      n = $0; sub(/^[^:]*:[ \t]*"/, "", n); sub(/".*$/, "", n)
      if (u != "" && length(n) >= length(suf) && substr(n, length(n) - length(suf) + 1) == suf) { print u; exit }
    }'
}

check() {
  if ! command -v curl >/dev/null 2>&1; then
    log "curl not found on this TV; can't check for updates"; return 1
  fi
  if ! have=$(installed_version); then
    log "system bus not answering yet"; return 1
  fi

  if ! rel=$(gh_curl -H 'Accept: application/vnd.github+json' "$API/repos/$REPO/releases/latest"); then
    if [ -s "$CONF_DIR/github-token" ]; then
      log "couldn't get the latest release (no network, or the token is wrong or expired)"
    else
      log "couldn't get the latest release (no network, or the repo is private and needs $CONF_DIR/github-token)"
    fi
    return 1
  fi
  flat=$(printf '%s' "$rel" | flatten)
  want=$(printf '%s\n' "$flat" | json_str tag_name | sed 's/^v//')
  if ! is_version "$want"; then
    log "latest release has an unexpected tag '$want'; skipping"; return 1
  fi

  if [ "$have" != none ] && ! newer "$want" "$have"; then
    log "up to date ($have)"; return 0
  fi
  log "updating ${have} -> ${want}"

  ipk_url=$(printf '%s\n' "$flat" | asset_url .ipk)
  sums_url=$(printf '%s\n' "$flat" | asset_url SHA256SUMS)
  if [ -z "$ipk_url" ] || [ -z "$sums_url" ]; then
    log "release v$want is missing its .ipk or SHA256SUMS"; return 1
  fi

  rm -rf "$TMP" && mkdir -p "$TMP" || return 1
  if ! gh_curl -H 'Accept: application/octet-stream' -o "$TMP/app.ipk" "$ipk_url" ||
     ! gh_curl -H 'Accept: application/octet-stream' -o "$TMP/SHA256SUMS" "$sums_url"; then
    log "download failed"; return 1
  fi
  expected=$(grep '\.ipk$' "$TMP/SHA256SUMS" | head -n 1 | cut -d' ' -f1)
  actual=$(sha256sum "$TMP/app.ipk" | cut -d' ' -f1)
  if [ -z "$expected" ] || [ "$expected" != "$actual" ]; then
    log "checksum mismatch; not installing"; rm -rf "$TMP"; return 1
  fi

  # Only bring the launcher back to the front if it was there before the update,
  # so an update never interrupts something you're watching.
  was_front=no
  [ "$(foreground_app)" = "$APP_ID" ] && was_front=yes

  luna luna://com.webos.appInstallService/dev/install \
    "{\"id\":\"$APP_ID\",\"ipkUrl\":\"$TMP/app.ipk\",\"subscribe\":false}" >/dev/null

  i=0
  while [ "$i" -lt 60 ]; do
    if [ "$(installed_version)" = "$want" ]; then
      rm -rf "$TMP"
      log "installed $want"
      [ "$was_front" = yes ] && luna luna://com.webos.applicationManager/launch "{\"id\":\"$APP_ID\"}" >/dev/null
      return 0
    fi
    sleep 2
    i=$((i + 1))
  done
  log "install of $want didn't finish within 2 minutes"
  return 1
}

loop() {
  lock="$TMP.pid"
  if [ -f "$lock" ] && kill -0 "$(cat "$lock")" 2>/dev/null; then
    exit 0 # already running
  fi
  echo $$ >"$lock"
  sleep "$BOOT_DELAY"
  while :; do
    # keep the log small
    [ -f "$LOG" ] && [ "$(wc -c <"$LOG")" -gt 100000 ] && tail -n 200 "$LOG" >"$LOG.tmp" && mv "$LOG.tmp" "$LOG"
    if check >>"$LOG" 2>&1; then sleep "$INTERVAL"; else sleep "$RETRY"; fi
  done
}

case "${1:-}" in
  --once) check ;;
  --loop) loop ;;
  *) nohup "$0" --loop >/dev/null 2>&1 & ;;
esac
