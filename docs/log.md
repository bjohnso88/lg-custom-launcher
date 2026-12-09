# Work log

Append-only. Newest entries at the bottom.

---

## [2026-12-09] setup | docs/ wiki scaffolded

- Categories: concepts - architecture - subsystems - decisions - reference - operations - history
- Baseline commit: `de441ac`
- Created: `docs/{CLAUDE,index,log}.md`, `raw/`, 4 `.claude/commands/docs-*`,
  and `.claude/scripts/docs-lint.py`

Started in **grow mode**: a skeleton plus pages for the area being worked in, rather
than a survey of the whole codebase.

Written from the code, covering only the home screen work of this session:

- `subsystems/home-screen.md` <- `src/launcher/Launcher.tsx`, `src/launcher/sections.ts`, `src/launcher/recent.ts`,
  `src/nav/FocusProvider.tsx`, `src/theme/default.css`
- `subsystems/tile-actions.md` <- `src/actions.ts`, `src/launcher/icons.ts`
- `decisions/recent-row-focus.md` <- the startup-focus bug fixed in `de441ac`

The five pre-existing guides (`install`, `config`, `auto-update`, `autostart`,
`compatibility`) were **adopted in place**: they keep their paths, because README,
CONTRIBUTING, CHANGELOG and two scripts link to them, and gained frontmatter so the
linter can track their drift. That immediately showed `config.md` was four commits
behind — it documented none of `favorites`, `recent` or `group`.

Not covered yet: build and packaging, the widgets (`src/widgets/`), the focus engine's
spatial navigation, and the config schema itself. Run `/project-docs-setup --complete`
to fill those in.

## 2026-12-09 - number keys, unavailable tiles, TV screenshots

Three features, all documented as they were built rather than afterwards:

- `subsystems/home-screen.md` gained **Number-key shortcuts** and **Tiles that can't do
  anything** <- `src/launcher/availability.ts`, `src/platform/keys.ts`
- `install.md` gained **Screenshotting the TV** <- `scripts/screenshot.sh`, plus a note
  that the dev server cannot show the greying-out at all, since it never answers
  `listApps`
- `compatibility.md`: the CX row was filled in from this TV (webOS 5.6.2, firmware
  04.64.00, SlopBro + Homebrew Channel, working), and the Chromium 68 trap now calls out
  `flatMap` specifically — the build target catches missing *syntax* but not a missing
  runtime method, which compiles fine and fails only on the TV.

The pre-edit hook earned its keep here: it surfaced the Recent-row focus traps while
`Launcher.tsx` was open, which is why the number keys skip the Recent row by design
rather than by a later bug report.
