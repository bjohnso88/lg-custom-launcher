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

- `subsystems/home-screen.md` <- `src/launcher/{Launcher.tsx,sections.ts,recent.ts}`,
  `src/nav/FocusProvider.tsx`, `src/theme/default.css`
- `subsystems/tile-actions.md` <- `src/actions.ts`, `src/launcher/icons.ts`
- `decisions/recent-row-focus.md` <- the startup-focus bug fixed in `de441ac`

The five pre-existing guides (`install`, `config`, `auto-update`, `autostart`,
`compatibility`) were **left as they are** and linked from `index.md`. They are flat
documents, not wiki pages, and carry no frontmatter; `docs-lint` is run with
`--exclude` for them and for `screenshots/`.

Not covered yet: build and packaging, the widgets (`src/widgets/`), the focus engine's
spatial navigation, `scripts/`, and the config schema itself. Run
`/project-docs-setup --complete` to fill those in.
