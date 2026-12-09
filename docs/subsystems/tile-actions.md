---
title: Tile actions
type: subsystem
created: 2026-12-09
updated: 2026-12-09
sources:
  - code: src/actions.ts
  - code: src/launcher/icons.ts
  - code: src/App.tsx
verified_at: de441ac
---

# Tile actions

Every tile does one of three things, and all three are the same luna call —
`luna://com.webos.applicationManager/launch` with a different `id`.

| Action | Launches |
|---|---|
| `launchApp` | the given `appId`, plus optional `params` |
| `switchInput` | the built-in input app, e.g. `HDMI_2` → `com.webos.app.hdmi2` (`src/actions.ts:24`) |
| `openUrl` | the TV's browser, with the page as `params.target` |

`actionCall` (`src/actions.ts:31`) only *builds* the call and `runTileAction`
(`src/actions.ts:44`) makes it. They are split so the mapping can be tested with no TV
attached — see `src/actions.test.ts`.

Selection is handled in `src/App.tsx`: it records the launch for the Recent row and shows a
toast. See [[home-screen]] for where tiles are drawn.

## Which browser

There is no single browser app id across webOS versions. `BROWSER_APP_IDS`
(`src/actions.ts:12`) lists them preferred-first and `pickBrowserAppId` (`src/actions.ts:18`)
chooses whichever one the TV reports as installed, falling back to the preferred id.

> ⚠️ Do not hardcode a browser id. webOS 5 (CX, firmware 04.64.00) ships
> **`com.webos.app.enactbrowser`** and has no `com.webos.app.browser` at all, while
> older firmware is the other way round. Guessing one makes every `openUrl` tile fail
> silently on the other.

The resolved id is threaded from the `Launcher` (which already holds the installed-app
list for tile logos) through `onSelectTile` into `runTileAction`, rather than looked up
again. `tileAppId` (`src/launcher/icons.ts`) takes the same list so a web tile can find the browser's
own icon.

## Tiles that cannot work

An HDMI tile whose input reports nothing connected is greyed out rather than hidden, and
still switches if selected — see [[home-screen]].

> ⚠️ A `launchApp` tile naming an app that is **not** installed gets no such treatment:
> it looks normal and only fails, with an error toast, once selected. Changing that means
> checking the tile's `appId` against the installed-app list the Launcher already holds.
