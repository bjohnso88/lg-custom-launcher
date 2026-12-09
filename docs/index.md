# lg-custom-launcher -- documentation

A config-driven home screen for a rooted LG webOS TV: tiles that launch apps, switch
HDMI inputs or open a web page, plus clock, weather and live-score widgets.

This directory is a wiki maintained by an LLM: linked markdown pages, nothing outside the
repository. The rules are in [`CLAUDE.md`](CLAUDE.md).

## Start here

The wiki is in **grow mode** — it covers the areas worked in so far, not the whole
codebase. For the home screen, read in this order:

1. [[home-screen]] -- how sections, focus and the vertical budget work
2. [[tile-actions]] -- what a tile does when selected
3. [[recent-row-focus]] -- why startup focus is resolved rather than built

To get it running on a TV: [[install]] -> [[config]] -> [[auto-update]].

---

## concepts

<!-- grow mode: no page here yet -->

## architecture

<!-- grow mode: no page here yet -->

## subsystems

- [[home-screen]] -- section order, Favorites/Recent, startup focus, the 530px tile budget
- [[tile-actions]] -- the luna calls behind `launchApp`, `switchInput` and `openUrl`

## decisions

- [[recent-row-focus]] -- startup focus must be resolved against section rules, never built from a tile id

## reference

- [[config]] -- every `config.json` field, checked against the JSON schema
- [[compatibility]] -- which webOS versions work, and the Chromium 68 limits that shape the build

## operations

- [[install]] -- rooting the TV, Homebrew Channel, first install, ares-cli on macOS
- [[auto-update]] -- how a TV pulls each new release on its own
- [[autostart]] -- launching the launcher at boot

## history

<!-- grow mode: no page here yet -->

---

## Using this wiki

```
/docs-sync     right after a deploy or release -- reads only what changed since verified_at
/docs-lint     integrity check (orphans, broken links, broken sources, stale, unverified)
/docs-query    ask the docs. If it is not there, the answer says so
/docs-status   commits not yet reflected, stale pages, recent work
```

Every page carries `verified_at`, the commit it was checked against. Change code, run
`/docs-sync`.
