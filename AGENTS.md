# Repository instructions — Finance Intelligence OS

Apply these instructions throughout this repository. Follow the owner's explicitly requested scope and any applicable nested instructions; do not treat a new browser, coding agent or feature as permission to redesign the application.

## Mandatory design baseline

- Read [DESIGN.md](DESIGN.md) and [Collective adaptation notes](docs/automation/COLLECTIVE-DESIGN.md) before changing UI, CSS, HTML, templates or browser interactions. Collective Design System v1.0 is the owner's chosen visual standard.
- Use the existing source tokens in `assets/site-shell.css` and controller in `assets/site-shell.js`. Preserve the forest-green/lime palette, shared typography/spacing, sidebar/topbar, cards, light/dark behavior and existing financial chart semantics. Use shared styles for new tabs, forms, dialogs and automation panels.
- **No unrequested redesign.** Do not change the approved palette, global geometry, theme persistence/default, branding or navigation concept without explicit owner approval. Do not bypass or weaken `tests/test_design_contract.py` or browser quality gates to make a redesign pass. Targeted accessibility/responsive fixes that preserve the design are encouraged and must be documented.
- Maintain responsive layouts, real working actions, truthful data/integration statuses and accessibility. Preserve routes, deep links, lesson IDs, source attribution, authentication and RLS. Do not manually edit generated `dist/`.

## Work workflow

1. Read [README.md](README.md), [CONTRIBUTING.md](CONTRIBUTING.md) and the relevant [implementation docs](docs/IMPLEMENTATION.md). Inspect the current base SHA, existing branches, any overlapping PRs and the requested feature.
2. Implement only the requested change. Keep secrets, private account data and credentials out of commits. Do not change production infrastructure or activate paid providers without separate approval.
3. Run the build, Python/Node suites and relevant validation checks. For UI changes, follow DESIGN.md review steps, verify both themes, desktop and mobile, and preserve screenshots/test evidence. Report skipped or blocked checks honestly.
4. Push a focused branch and open a PR for the owner to review and merge manually. Do not auto-merge or deploy production; do not weaken existing checks.

For an approved design revision, update DESIGN.md, the implementation notes, CSS and regression tests together, record the owner's approval and before/after evidence in a focused design PR.

For UI changes, also read the [portable Collective v1.0 reference](docs/automation/Collective-Design-System-v1.0.md). Apply the documented Finance OS adaptations in DESIGN.md. Include keyboard, reduced-motion, print and long-label checks when changing shared controls.
