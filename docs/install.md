---
title: Install and developer setup
type: operation
created: 2026-12-07
updated: 2026-12-09
sources:
  - code: scripts/deploy.sh
  - code: scripts/install-autostart.sh
  - code: package.json
  - code: scripts/screenshot.sh
verified_at: b214a8a
---

# Install & developer setup

## 1. Root the TV and install Homebrew Channel

Use the current rooting method for your model and firmware (see [rootmy.tv](https://rootmy.tv) and the [webosbrew](https://www.webosbrew.org) docs). Homebrew Channel must end up installed and **root**.

In **Homebrew Channel → Settings**, turn on the **SSH server**. Check you can log in:

```sh
ssh root@<tv-ip>
```

Set a root password or, better, add your SSH key (`ssh-copy-id root@<tv-ip>`) so tools can connect without prompting. Give the TV a fixed IP in your router so the address never changes.

## 2. Install the prebuilt app

See the [README](../README.md#install).

## 3. Developer setup (macOS)

```sh
brew install node            # Node 22+
git clone https://github.com/bjohnso88/lg-custom-launcher.git
cd lg-custom-launcher
npm install                  # also installs ares-cli (@webos-tools/cli) locally; run it with npx
```

If you'd rather have ares-cli on your PATH: `npm install -g @webos-tools/cli`.

Register the TV with ares-cli, using root over Homebrew Channel's SSH server:

```sh
npx ares-setup-device --add tv \
  -i "host=<tv-ip>" -i "port=22" -i "username=root" \
  -i "privatekey=$HOME/.ssh/id_ed25519"
npx ares-device-info -d tv      # should print the webOS version and model
```

Build, install and launch in one step:

```sh
npm run deploy                  # TV_DEVICE=<name> npm run deploy for another device name
```

To have the TV install every future release on its own, add the auto-updater once: `sh scripts/install-updater.sh <tv-ip>` ([docs/auto-update.md](auto-update.md)).

If `ares-install` fails on your firmware, install over SSH instead (see the README), then `npx ares-launch -d tv io.github.bjohnso88.lgcustomlauncher`.

Remote debugging (Chrome DevTools): `npx ares-inspect -d tv --app io.github.bjohnso88.lgcustomlauncher --open`.

## 4. Developing without the TV

```sh
npm run dev
```

Open the printed URL in Chrome and set the window to 1920×1080. Luna calls go to a mock (`src/platform/luna.mock.ts`) and are logged to the console. Arrow keys and Enter act as the remote's D-pad and OK.

Number keys 1-9 and 0 work in the browser too, firing the first ten tiles.

What the browser **cannot** show you is anything that depends on the TV answering a luna
call. With no app list, every tile looks available — the greying out described in
[[home-screen]] only ever appears on real hardware. Check that part with a screenshot.

## 5. Screenshotting the TV

```sh
npm run screenshot                  # -> out/screenshot-<timestamp>.png
npm run screenshot shots/home.png
TV_HOST=192.168.4.30 npm run screenshot
```

`scripts/screenshot.sh` asks webOS's own capture service for a PNG of the current screen
over SSH and copies it back, so it captures whatever the TV is showing — the launcher,
an app, or the input you just switched to. It needs root SSH (step 3) and an awake TV;
`out/` is gitignored, so captures do not end up in commits.

This is the only way to check a change against real hardware without standing in front
of the TV, which makes it worth reaching for whenever a change touches something the dev
server fakes: icons that come off the TV's filesystem, input status, or the app list.

> ⚠️ The TV drops off the network in standby — SSH stops answering and its ARP entry
> eventually goes `(incomplete)`. A connection timeout here usually means the TV is
> asleep, not that the script or the network is broken. Wake it before blaming anything.
> It also takes a **new DHCP lease** when it comes back unless the address is reserved
> on the router, so check the IP before concluding anything is wrong.

> ⚠️ **`luna-send` needs a TTY.** Over a plain `ssh host "luna-send ..."` it prints
> nothing, does nothing, and still exits `0` — so a script built that way reports
> success while silently performing no action. Always use `ssh -tt`. This cost a
> debugging round on both the capture call and an app launch that quietly never
> happened.
