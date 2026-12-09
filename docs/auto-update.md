---
title: Auto-update from GitHub Releases
type: operation
created: 2026-12-07
updated: 2026-12-07
sources:
  - code: scripts/updater.sh
  - code: scripts/install-updater.sh
  - code: .github/workflows/release.yml
verified_at: 674aff4
---

# Automatic updates

Once the auto-updater is on your TV, you never need a computer to update the launcher. Every merge to `main` publishes a new release (see [`.github/workflows/release.yml`](../.github/workflows/release.yml)), and the TV installs it on its own.

## How it works

- Homebrew Channel runs every executable file in `/var/lib/webosbrew/init.d/` at boot. The updater lives there as `lg-custom-launcher-updater`.
- About 90 seconds after boot, and then every 6 hours while the TV is on, it asks GitHub for the latest release. If that's newer than the installed app, it downloads the `.ipk`, checks it against the release's `SHA256SUMS`, and installs it.
- If the launcher was on screen, it reopens it after the update. If you were watching something else, it leaves you alone and the new version shows up next time you open the launcher.
- If the launcher isn't installed at all, the updater installs it, so this also works for a first install.
- A failed check (no network, GitHub down) is retried after 10 minutes.

Release versions are `MAJOR.MINOR` from `package.json` plus the release workflow's run number (for example `0.0.7`), so every release is higher than the one before.

## Install

From a computer that can SSH into the TV as root:

```sh
sh scripts/install-updater.sh <tv-ip>
```

That copies [`scripts/updater.sh`](../scripts/updater.sh) to the TV, checks for an update right away, and starts the background loop.

### While the repo is private

GitHub only serves releases of a private repo to someone with a token. Make a **fine-grained personal access token** at GitHub → Settings → Developer settings → Fine-grained tokens:

- **Repository access:** only `lg-custom-launcher`
- **Permissions:** Contents → **Read-only** (nothing else)
- **Expiration:** your choice; when it expires, updates stop until you install a new one

Save it in a file (just the token, nothing else) and install with:

```sh
LGCL_TOKEN_FILE=token.txt sh scripts/install-updater.sh <tv-ip>
```

It's stored at `/home/root/.lg-custom-launcher/github-token` (readable by root only). Once the repo is public, the token isn't needed: delete that file.

## Check on it

```sh
ssh root@<tv-ip> cat /tmp/lg-custom-launcher-updater.log            # what it did
ssh root@<tv-ip> /var/lib/webosbrew/init.d/lg-custom-launcher-updater --once   # check now
```

## Remove

```sh
sh scripts/install-updater.sh <tv-ip> remove
```

## Notes

- Uses the TV's own `curl`, `sha256sum` and `luna-send`; nothing extra to install.
- Drafts and pre-releases are never installed, only the release GitHub marks as latest.
- Installing from your computer (`npm run deploy`) still works. The updater only replaces it when a release has a higher version.
