# Collective Design System v1.0

> **Portable UI/UX specification + master implementation prompt**<br>
> **Owner:** Bhavesh Soni · **Established:** 18 December 2026<br>
> **Status:** Default design standard for Collective products<br>
> **Use:** Attach this one Markdown file to any AI coding session, or put it in a new/existing repository as `DESIGN.md`. This file is self-contained; external links, screenshots and another CSS file are not prerequisites.

---

## 1. Start here — mandatory instruction to the AI builder

You are the implementation agent for Bhavesh Soni's software product. Apply **Collective Design System v1.0** to the product described in the user's current feature brief. Do not merely describe a design: implement the actual frontend, reusable shared components, functional navigation, light/dark modes, responsive behavior, and tests. Use the exact design contract and copyable implementation foundation below. Integrate them with the project's existing stack, data, workflow and authentication. Do not invent a generic alternative theme.

**Preserve the design for future sessions.** A new feature, another browser, another coding tool or a new AI agent does not authorize redesigning the product. Keep the global palette, typography, shell, interactions and theme behavior stable. Allow scoped responsive/accessibility fixes without changing the identity. Obtain explicit owner approval before changing the core visual standard, and record the change as a new design-system version.

- If the project is new, use the shared light theme as the default and provide a fully supported dark theme. Construct the relevant working pages from the product requirements.
- If the project already exists, inspect the current repository before touching code. Retain its stack, product name, data models, URLs, business logic, auth, role permissions and a user's saved theme preference. Adapt the design without removing functioning features or replacing a working navigation architecture.
- If there is no product brief, create a reusable shell and component system only, with honest empty states. Ask for the missing business workflow; do not invent production data.
- Use the user's authorized repository, branch and infrastructure only. If a build or deployment is requested, use the correct project, verify the result, and report the actual status. Never assume an API key, server, paid service or customer-account connection already exists.

### 1.1 One-line instruction for future chats

```text
Read the attached Collective Design System v1.0 Markdown in full and implement my requested product using that exact UI/UX, reusable components, color tokens, responsive shell, light/dark themes and quality checklist. Build functional workflows, preserve the design across future edits, test both themes, and report verified results. Do not redesign or change production infrastructure without my explicit approval.
```

## 2. Reference and scope

This standard is based on the eight Collective product demos, not an unrelated dashboard template.

| ID | Product | Reference workflow and UI emphasis |
|---:|---|---|
| 01 | Payment Follow-up | Outstanding balance, aging and collection progress; invoices, customers, reminder queue, disputes, rules and reports |
| 02 | Quotation Follow-up | Quotation pipeline, accepted/expired deals, catalogue, quote editor, customer portal, follow-up and conversion |
| 03 | Lead Response | Unified lead inbox, hot/warm/cold states, CRM, qualification, assignments, booking and human transfer |
| 04 | Appointment Assistant | Calendar, bookable slots, staff and branches, service catalogue, public booking, rescheduling and reminders |
| 05 | Invoice Processor | Upload, OCR extraction, validation, duplicates, confidence, review/approval and accounting exports |
| 06 | Customer Support | Unified conversations, knowledge base, tickets, sentiment, priority, transfer, SLA and feedback |
| 07 | Business Operating System | Owner overview, people, attendance, shifts, tasks, approvals, operations, AI summaries and audit |
| 08 | Business SOP System | SOP library, versioning, AI drafts, manager approvals, employee training, quizzes, knowledge assistant |

Source verification: local `style.css` files of all eight products were inspected on 18 December 2026. Quotation Follow-up, Lead Response, Appointment Assistant, Invoice Processor, Customer Support, Business Operating System and Business SOP System shared identical root light/dark token blocks. The earlier Payment Follow-up source uses a closely related predecessor palette (#F4F6F2, #182522, #175946, #C5F68E, #172A24). Use the newer common palette for new projects. If preserving an existing approved product-specific adaptation (such as Finance Intelligence OS), retain its documented accessibility adjustments rather than silently resetting it.

### 2.1 Visual identity

- Premium, calm, dense but readable B2B SaaS; never a flashy promotional landing page inside business operations.
- Persistent forest-green sidebar, lime brand mark and active-state accents, neutral green-tinted workspace, white/light panels or deep-green dark panels.
- A dark-green summary hero where it provides operational value, high-contrast metrics, one focused action in lime, and a small supporting chart or progress measurement only if the data supports it.
- Consistent card geometry, soft borders, simple outline icons, short labels, predictable tables, accessible forms and meaningful status feedback.
- No generic gradient-heavy purple/blue theme, glassmorphism, unnecessary neon, oversized decorative headings, redundant number badges, fake activity, fake metrics or AI imagery inside operational screens.
- The product name does not need the prefix "AI". Explain AI-backed capabilities in functionality and settings when relevant. Maintain each product's identity; visual consistency does not mean copying another business workflow.

## 3. Canonical design tokens

### 3.1 Colors — exact shared baseline

| Role | Token | Light | Dark |
|---|---|---|---|
| Workspace background | `--bg` | #F4F6F3 | #10221B |
| Surface / card | `--surface` | #FFFFFF | #193129 |
| Secondary surface | `--surface2` | #F0F4F0 | #223C31 |
| Body text | `--text` | #172923 | #E5F0E6 |
| Original muted text | `--muted` | #677870 | #9DB7A8 |
| Border | `--line` | #DBE5DD | #304C40 |
| Semantic green | `--green` | #17624F | #A5EBAD |
| Soft green fill | `--green-soft` | #E6F1E9 | #244536 |
| Lime | `--lime` | #CEF493 | #CDF394 |
| Sidebar | `--side` | #172D26 | #10251E |
| Sidebar text | `--side-text` | #DAE8DC | #D8E8DC |
| Hero | `--hero` | #193D32 | #234637 |
| Warning text | `--warn` | #8A5A15 | #EED18A |
| Warning surface | `--warning` | #FFF4D9 | #483B20 |
| Error text | `--bad` | #A33E3E | #F1A3A0 |
| Error surface | `--bad-bg` | #FBECEC | #502D2A |
| Info text | `--blue` | #35679A | #B5D6FF |
| Info surface | `--blue-bg` | #E9F1FF | #253F52 |

Additional shared component colors:
- Primary button: #17604E with #FFFFFF text in both themes.
- Lime button foreground: #15382A; background is `--lime`.
- Sidebar active item: #354E41 with white text; hover #2D473A; active icon #D2FB9E.
- Hero text: #F5FFF6; supporting copy #C0D7C7; divider #FFFFFF38; progress track #DBE9DF and fill #A4DF78.
- Light shadow: `0 2px 10px #25433308`; dark shadow: none.

The common source palette is fixed as a design reference. For readable standard-size supporting text on light surfaces use the stronger same-family variant #53675D (`--muted-readable`); for visible input/control edges on light use #718C7E, dark #739888. Test actual foreground/background contrast, especially over secondary surfaces. Use #17624F for light focus and #7FC487 for dark focus; preserve the lime focus indicator within the dark sidebar. These are approved accessibility variants in the starter, not a replacement of the canonical palette. Never rely on color alone; include a label/icon.

### 3.2 Typography

| Element | Standard |
|---|---|
| Font | Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif |
| Body | 14px, regular 400–450, line-height 1.5 |
| Page title | 31px / line-height 1.13, 700–750, letter spacing -1.2px; mobile 26px |
| Hero primary metric | 39px / compact 33px / narrow 29px, bold |
| Hero secondary metric | 32px / mobile 27px |
| KPI value | 23px / tablet 19px / narrow 17px, bold, tabular numerals |
| Panel title | 17px, 650–700 |
| Labels, button text | 12–14px, 600–650 as appropriate |
| Secondary text | 12–13px; 11px only for supplemental metadata |
| Section eyebrow | 10px, 750, uppercase and letter spacing 1.7px; use only when helpful |

Ensure numbers, dates, currencies and localized strings remain legible. Do not hard-wire INR for other markets; prefer locale-aware formatting such as `Intl.NumberFormat` with the correct currency, `Intl.DateTimeFormat` with a business timezone, and explicit units. Use reliable system fallback if Inter is unavailable. Do not require remote fonts for the app to be usable.

### 3.3 Geometry and spacing

| Element | Standard |
|---|---|
| Desktop sidebar | 246px (>1100px); 220px at 801–1100px |
| Sidebar mobile | Hidden/off-canvas <=800px; drawer width up to 246px, scrim and close button |
| Topbar | 66px desktop; 58px compact; sticky where helpful |
| Main workspace max width | 1500px, centered |
| Main padding | 30px 32px 50px; compact 24px; mobile 20px 15px |
| Spacing scale | 4, 8, 12, 16, 20, 24, 32, 40, 48, 64px |
| Hero | 17px radius; padding 25px 28px; desktop 1.2:1 grid, one column mobile |
| Standard card | 15px radius, one-pixel semantic border; metric padding 17px |
| Panel | 15px radius, 20px padding (15px narrow) |
| Button | 9px radius; 39px minimum desktop; aim for 44px mobile |
| Inputs | 8px radius, readable label and control edge; 40px+ |
| Dialog | 18px radius, bounded width/viewport height, focus trap |
| KPI grid | Four columns desktop; two where readable; one column if crowded; 13px gaps |
| Analytics row | 1.2fr / 1fr desktop, 16px gap; single column mobile |
| Status pill | Fully rounded, short semantic label |
| Motion | 150–200ms hover/focus/drawer transitions; reduced-motion override |

These are defaults, not a demand to squeeze complex tables or long labels into inadequate columns. Preserve layout reflow and use the smallest scoped exception needed for content.

## 4. Self-contained CSS foundation

Copy the following into the central theme or shared stylesheet. For React/Vue/Svelte/Next use the same variables and shared classes or map them into your framework tokens; for Tailwind use semantic variable-driven utilities rather than independent default colors. On an existing project map to its corresponding semantic variables; do not load a competing reset over a functioning application. The starting code is a reusable foundation, not all feature-specific UI.

```css
/* Collective Design System v1.0 — shared colors and starter components */
:root {
  color-scheme: light;
  --bg: #f4f6f3; --surface: #fff; --surface2: #f0f4f0;
  --text: #172923; --muted: #677870; --line: #dbe5dd;
  --green: #17624f; --green-soft: #e6f1e9; --lime: #cef493;
  --side: #172d26; --side-text: #dae8dc; --shadow: 0 2px 10px #25433308;
  --hero: #193d32; --warn: #8a5a15; --warning: #fff4d9;
  --bad: #a33e3e; --bad-bg: #fbecec; --blue: #35679a; --blue-bg: #e9f1ff;
  --r: 15px;
  --muted-readable: #53675d; --control-line: #718c7e; --focus: #17624f;
  --primary-fill: #17604e; --primary-ink: #fff; --lime-ink: #15382a;
  --side-active: #354e41; --side-hover: #2d473a; --side-icon: #a7c7b4;
  --hero-ink: #f5fff6; --hero-muted: #c0d7c7;
  --font: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
  --sidebar-width: 246px; --topbar-height: 66px;
  --card-radius: 15px; --hero-radius: 17px; --dialog-radius: 18px;
  --button-radius: 9px; --input-radius: 8px; --motion: 180ms;
}
:root[data-theme="dark"] {
  color-scheme: dark;
  --bg: #10221b; --surface: #193129; --surface2: #223c31;
  --text: #e5f0e6; --muted: #9db7a8; --line: #304c40;
  --green: #a5ebad; --green-soft: #244536; --lime: #cdf394;
  --side: #10251e; --side-text: #d8e8dc; --shadow: none;
  --hero: #234637; --warn: #eed18a; --warning: #483b20;
  --bad: #f1a3a0; --bad-bg: #502d2a; --blue: #b5d6ff; --blue-bg: #253f52;
  --muted-readable: #9db7a8; --control-line: #739888; --focus: #7fc487;
}
*, *::before, *::after { box-sizing: border-box; }
html, body { margin: 0; min-height: 100%; }
body { font: 400 14px/1.5 var(--font); color: var(--text); background: var(--bg); }
:where(button, input, select, textarea) { font: inherit; color: inherit; }
:where(button, a, input, select, textarea):focus-visible {
  outline: 3px solid var(--focus); outline-offset: 2px;
}
button { cursor: pointer; }
button:disabled { cursor: not-allowed; opacity: .55; }
a { color: var(--green); }
[hidden] { display: none !important; }
.skip-link { position: fixed; top: 8px; left: 8px; z-index: 100; padding: 10px 14px;
  background: var(--surface); border-radius: 8px; transform: translateY(-150%); }
.skip-link:focus { transform: none; }
.sidebar {
  position: fixed; inset: 0 auto 0 0; z-index: 40; width: var(--sidebar-width);
  background: var(--side); color: var(--side-text); padding: 24px 12px 16px;
  display: flex; flex-direction: column; gap: 20px; overflow: auto;
}
.sidebar :focus-visible { outline-color: var(--lime); }
.brand { display: flex; align-items: center; gap: 11px; padding: 0 8px; color: #fff; }
.brand-mark { width: 40px; height: 40px; flex: none; display: grid; place-items: center;
  border-radius: 12px; font-size: 25px; font-weight: 850; background: var(--lime); color: var(--lime-ink); }
.brand-title { font-size: 21px; font-weight: 750; line-height: 1.2; overflow-wrap: anywhere; }
.brand-subtitle { font-size: 11px; letter-spacing: .12em; color: #a8c1b1; }
.workspace-card { padding: 12px; border-radius: 11px; background: #243b32; border: 1px solid #355046; }
.nav-group { margin: 0 0 12px; display: grid; gap: 4px; }
.nav-label { padding: 7px 10px; color: #a8c1b1; font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: .12em; }
.nav-link { display: flex; align-items: center; gap: 12px; min-height: 42px; padding: 10px 12px;
  text-decoration: none; color: var(--side-text); font-weight: 600; border: 0; background: transparent;
  border-radius: 8px; text-align: left; width: 100%; overflow-wrap: anywhere; transition: background var(--motion); }
.nav-link:hover { color: #fff; background: var(--side-hover); }
.nav-link[aria-current="page"], .nav-link.active { color: #fff; background: var(--side-active); box-shadow: inset 3px 0 var(--lime); }
.nav-icon { width: 20px; height: 20px; flex: 0 0 20px; color: var(--side-icon); }
.nav-link[aria-current="page"] .nav-icon, .nav-link.active .nav-icon { color: #d2fb9e; }
.sidebar-foot { margin-top: auto; padding-top: 16px; border-top: 1px solid #3b5446; font-size: 12px; }
.shell { margin-left: var(--sidebar-width); min-width: 0; }
.topbar { position: sticky; top: 0; z-index: 20; min-height: var(--topbar-height);
  background: var(--surface); border-bottom: 1px solid var(--line); display: flex;
  align-items: center; justify-content: space-between; padding: 8px 32px; gap: 14px; }
.breadcrumbs { color: var(--muted-readable); min-width: 0; overflow-wrap: anywhere; }
.breadcrumbs strong { color: var(--text); }
.header-actions, .actions { display: flex; gap: 9px; flex-wrap: wrap; align-items: center; }
main { max-width: 1500px; margin: auto; padding: 30px 32px 50px; min-width: 0; }
.heading { display: flex; justify-content: space-between; align-items: center; gap: 20px; margin-bottom: 23px; flex-wrap: wrap; }
.heading h1 { margin: 4px 0 7px; font-size: 31px; letter-spacing: -1.2px; line-height: 1.13; font-weight: 750; }
.heading p { margin: 0; color: var(--muted-readable); }
.eyebrow { color: var(--green); font-size: 10px; letter-spacing: 1.7px; font-weight: 750; text-transform: uppercase; }
.btn { display: inline-flex; align-items: center; justify-content: center; gap: 6px; min-height: 39px;
  padding: 9px 14px; color: var(--text); background: var(--surface); font-weight: 650;
  font-size: 13px; border: 1px solid var(--control-line); border-radius: var(--button-radius);
  text-decoration: none; transition: background var(--motion), border-color var(--motion); }
.btn:hover { background: var(--surface2); }
.btn.primary { background: var(--primary-fill); border-color: var(--primary-fill); color: var(--primary-ink); }
.btn.primary:hover { background: #12513f; }
.btn.lime { background: var(--lime); border-color: var(--lime); color: var(--lime-ink); }
.btn.lime:hover { background: #b9df7f; }
.btn.danger { color: var(--bad); background: var(--bad-bg); border-color: var(--bad); }
.btn.icon-only { min-width: 39px; padding: 8px; }
.hero { background: var(--hero); color: var(--hero-ink); border-radius: var(--hero-radius);
  padding: 25px 28px; display: grid; grid-template-columns: minmax(0, 1.2fr) minmax(0, 1fr);
  gap: 28px; margin-bottom: 17px; }
.hero :focus-visible { outline-color: var(--lime); }
.hero .eyebrow { color: var(--lime); }
.hero h2 { font-size: 39px; line-height: 1.12; letter-spacing: -1.2px; margin: 8px 0; overflow-wrap: anywhere; font-variant-numeric: tabular-nums; }
.hero p { color: var(--hero-muted); margin: 7px 0 16px; font-size: 13px; }
.hero-side { border-left: 1px solid #ffffff38; padding-left: 27px; min-width: 0; align-self: stretch; }
.hero-side strong { font-size: 32px; font-variant-numeric: tabular-nums; overflow-wrap: anywhere; }
.progress-track { height: 11px; border-radius: 99px; overflow: hidden; background: #dbe9df; }
.progress-fill { height: 100%; background: #a4df78; border-radius: 99px; }
.kpi-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 13px; margin: 17px 0; }
.card, .panel { background: var(--surface); color: var(--text); border: 1px solid var(--line);
  border-radius: var(--card-radius); box-shadow: var(--shadow); min-width: 0; }
.metric { padding: 17px; min-height: 115px; }
.metric-top { display: flex; align-items: center; justify-content: space-between; gap: 7px; color: var(--muted-readable); font-size: 12px; font-weight: 600; }
.metric-icon { display: grid; place-items: center; width: 30px; height: 30px; min-width: 30px; border-radius: 8px; color: var(--green); background: var(--green-soft); }
.metric strong { display: block; margin: 12px 0 5px; font-size: 23px; letter-spacing: -.7px; font-variant-numeric: tabular-nums; overflow-wrap: anywhere; }
.metric small, .muted { color: var(--muted-readable); }
.two-column { display: grid; grid-template-columns: minmax(0, 1.2fr) minmax(0, 1fr); gap: 16px; margin: 16px 0; }
.panel { padding: 20px; margin: 16px 0; }
.two-column > .panel { margin: 0; }
.panel h2 { font-size: 17px; letter-spacing: -.25px; margin: 0 0 15px; }
.panel-heading { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; margin-bottom: 13px; }
.panel-heading h2 { margin: 0; }
.table-wrap { width: 100%; max-width: 100%; overflow: auto; border-radius: 9px; }
table { width: 100%; border-collapse: collapse; font-size: 13px; }
th, td { text-align: left; border-bottom: 1px solid var(--line); padding: 12px; vertical-align: middle; }
th { color: var(--muted-readable); background: var(--surface2); font-size: 12px; font-weight: 650; }
td.numeric, th.numeric { text-align: right; font-variant-numeric: tabular-nums; }
tbody tr:hover { background: var(--surface2); }
.form-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px; }
.field { min-width: 0; display: grid; gap: 6px; }
.field label { font-size: 13px; font-weight: 650; }
.field :where(input:not([type="checkbox"], [type="radio"]), select, textarea) {
  width: 100%; min-width: 0; min-height: 40px; padding: 9px 11px; background: var(--surface);
  color: var(--text); border: 1px solid var(--control-line); border-radius: var(--input-radius);
}
textarea { min-height: 100px; resize: vertical; }
.field [aria-invalid="true"] { border-color: var(--bad); }
.field-error { color: var(--bad); font-size: 12px; }
.status { display: inline-flex; align-items: center; gap: 5px; border-radius: 99px;
  padding: 4px 9px; font-size: 12px; line-height: 1.4; font-weight: 650; background: var(--surface2); color: var(--muted-readable); }
.status.success { color: var(--green); background: var(--green-soft); }
.status.warning { color: var(--warn); background: var(--warning); }
.status.error { color: var(--bad); background: var(--bad-bg); }
.status.info { color: var(--blue); background: var(--blue-bg); }
.notice { padding: 12px 16px; border: 1px solid var(--line); border-radius: 10px; background: var(--surface2); }
.notice.error { background: var(--bad-bg); color: var(--bad); border-color: var(--bad); }
.empty-state { padding: 28px 16px; text-align: center; color: var(--muted-readable); overflow-wrap: anywhere; }
dialog { width: min(680px, calc(100vw - 32px)); max-height: calc(100dvh - 32px); overflow: auto;
  border-radius: var(--dialog-radius); border: 1px solid var(--line); background: var(--surface); color: var(--text); padding: 24px; box-shadow: 0 16px 50px #0004; }
dialog::backdrop { background: #10291d80; }
.mobile-only, .scrim { display: none; }
@media (max-width: 1100px) {
  :root { --sidebar-width: 220px; }
  main { padding: 24px; }
  .topbar { padding-inline: 24px; }
  .kpi-grid { gap: 10px; }
  .metric strong { font-size: 19px; }
}
@media (max-width: 800px) {
  :root { --topbar-height: 58px; }
  .sidebar { width: min(246px, calc(100vw - 40px)); transform: translateX(-100%); visibility: hidden; transition: transform var(--motion), visibility var(--motion); }
  .sidebar.open { transform: none; visibility: visible; }
  .shell { margin-left: 0; }
  .scrim:not([hidden]) { display: block; position: fixed; inset: 0; z-index: 35; border: 0; background: #10291d80; cursor: pointer; }
  .mobile-only { display: inline-flex; }
  .topbar { padding-inline: 15px; }
  .heading h1 { font-size: 26px; }
  main { padding: 20px 15px; }
  .heading { align-items: flex-start; gap: 12px; }
  .hero { grid-template-columns: 1fr; gap: 15px; padding: 20px; }
  .hero h2 { font-size: 33px; }
  .hero-side { border-left: 0; border-top: 1px solid #ffffff38; padding: 15px 0 0; }
  .hero-side strong { font-size: 27px; }
  .kpi-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .two-column, .form-grid { grid-template-columns: minmax(0, 1fr); }
  .btn { min-height: 44px; }
}
@media (max-width: 430px) {
  .metric { padding: 12px; }
  .metric strong { font-size: 17px; }
  .panel { padding: 15px; }
  .hero h2 { font-size: 29px; }
  .header-actions { gap: 7px; }
  dialog { padding: 16px; }
}
@media (max-width: 360px) { .kpi-grid { grid-template-columns: minmax(0, 1fr); } }
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { scroll-behavior: auto !important; transition: none !important; animation: none !important; }
}
@media print {
  .sidebar, .topbar, .scrim, .skip-link, .actions, .no-print { display: none !important; }
  :root, :root[data-theme="dark"] { color-scheme: light; --bg: #fff; --surface: #fff; --surface2: #f0f4f0; --text: #172923; --muted-readable: #53675d; --line: #dbe5dd; }
  .shell { margin: 0; } main { padding: 0; max-width: none; }
  body, .card, .panel { box-shadow: none; }
}
```

## 5. Page and component architecture

### 5.1 Canonical page anatomy

A normal business workspace follows this reading order. Choose only the sections that serve the actual page.

```text
┌──────────────────────┬──────────────────────────────────────────────────┐
│ Collective mark      │ Workspace / Current Page       Theme · Account │
│ PRODUCT NAME         ├──────────────────────────────────────────────────┤
│ Workspace / company  │ Page title                     Primary action   │
│                      │ Necessary context / filters                    │
│ WORKSPACE            ├──────────────────────────────────────────────────┤
│ ▣ Overview           │ Dark-green operational summary       Progress   │
│ ▤ Primary records    │ Actual metric / lime action         Actual KPI   │
│ ○ Customers / staff  ├──────────────────────────────────────────────────┤
│ ✉ Queue / inbox      │ KPI 1   │ KPI 2   │ KPI 3   │ KPI 4              │
│                      ├──────────────────────────────────────────────────┤
│ TOOLS                │ Chart / aging / queue      │ Recent activity     │
│ Reports              ├──────────────────────────────────────────────────┤
│ Integrations         │ Real records table     Filters / search          │
│ Automation           │ Rows with actual statuses and relevant actions  │
│ Settings             │                                              │
│ Actual system status │                                              │
└──────────────────────┴──────────────────────────────────────────────────┘
```

The dashboard can use the hero/KPI/report layout. A settings page, ticket inbox, focused form or calendar should not be forced to contain a hero or four meaningless cards. Keep the shell, tokens, behavior and relevant hierarchy; adapt page composition to its functional purpose. Navigation labels must correspond to implemented destinations.

### 5.2 Shared components to implement

| Component | Required behavior and visual structure |
|---|---|
| App shell / sidebar | Forest-green frame; compact lime brand mark; product name; workspace/company switch when relevant; grouped navigation, current route indicator, genuine counts and status; keyboard/mobile drawer |
| Header | Breadcrumb/current view, theme toggle, necessary refresh/search and account controls; avoid filler badges |
| Dashboard hero | Context label only when useful, real high-priority number or operational state, focused CTA, relevant secondary KPI/progress with real values; no invented percentages |
| Metrics | Meaningful label, icon tile, formatted number, unit and period, concise context; genuine trends only |
| Panels | Consistent borders, headings, spacing; content such as real charts, timeline, activity, reports, approvals, or workflows |
| Navigation tabs | Accessible active state; tab panel renders actual content; deep links/history if routed; never replace a tab with a list of broken links |
| Lists / tables | Real records, meaningful headers, compact filters, sort/pagination if warranted, reliable row actions; contained horizontal scroll and empty state |
| Search / filters | Search actual data, combine filters predictably, show matching result count when useful, offer a reset; preserve focus when typing |
| Forms | Persistent visible labels, validation with described error, meaningful defaults, keyboard support; typing must not trigger navigation or shortcuts; prevent double submit |
| Dialogs / drawers | Focus initial relevant control, escape/close, focus return, no background interactions; confirm destructive actions; never hide validation |
| Chat / inbox | Thread list, unread state, chronological messages, source/channel, assignment, composer, AI-generated draft marked where applicable, handoff and failure state |
| Calendars | Distinguish date, time zone, actual availability, blocked/held slots and no-show; mobile list/day alternative; calendar scroll remains in container |
| Document / upload | File names, progress, size/format validation, secure access, explicit extraction/review status; preview may be omitted when unavailable |
| Status chips | Success, warning, error, info and neutral semantic colors; textual meaning; distinguish simulated, live, blocked, pending, disconnected |
| Alerts & feedback | Useful inline message or live region, reason and next action; avoid repeating routine success toasts |
| Empty / loading / failed | Empty explains what to do next, spinner or skeleton during actual work, retry path for failures; never disguise error with a zero or fake success |
| Public portal / login | Shared tokens but minimal chrome, accessible forms, mobile-ready, privacy-friendly; no dashboard access without authorization |
| Reports | Period, filter, actual unit and source, chart/table alternatives and export of authorized data only |

### 5.3 Icon and image rules

Use one consistent outline icon set (e.g. Lucide if already available) with approximately 1.5–2px stroke, 16–20px navigation icons, 18–22px action icons, and 30px green-soft KPI tiles. All icon-only buttons require an accessible name. Do not use unrelated emoji or mixed icon weights instead of a coherent set. A real photograph or contextual illustration may be appropriate for a marketing page or a useful product workflow; the operational dashboard should remain data-first and not contain gratuitous visuals. Use actual client-provided logos where authorized, not another brand's mark.

## 6. Theme, layout and interaction implementation

### 6.1 Theme behavior (self-contained reference JS)

Set the root theme before rendering the stylesheet where the framework permits; use a CSP-compatible external bootstrap or framework hydration mechanism if inline scripts are restricted. Light is the new-project default. Keep a product-specific key so separate products do not overwrite each other's preference. Theme preference is safe to store in localStorage; business data and API credentials are not.

```js
// Replace only with the actual unique product slug.
const THEME_STORAGE_KEY = "collective:your-product-slug:theme:v1";
function getTheme() {
  try {
    return localStorage.getItem(THEME_STORAGE_KEY) === "dark" ? "dark" : "light";
  } catch {
    return "light";
  }
}
function applyTheme(theme, persist = false) {
  const next = theme === "dark" ? "dark" : "light";
  document.documentElement.dataset.theme = next;
  if (persist) {
    try { localStorage.setItem(THEME_STORAGE_KEY, next); } catch { /* theme still works */ }
  }
  const toggle = document.querySelector("[data-theme-toggle]");
  if (toggle) {
    const isDark = next === "dark";
    toggle.setAttribute("aria-pressed", String(isDark));
    toggle.setAttribute("aria-label", isDark ? "Switch to light mode" : "Switch to dark mode");
    toggle.title = isDark ? "Switch to light mode" : "Switch to dark mode";
  }
}
applyTheme(getTheme());
function bindThemeToggle() {
  applyTheme(getTheme());
  document.querySelector("[data-theme-toggle]")?.addEventListener("click", () => {
    applyTheme(document.documentElement.dataset.theme === "dark" ? "light" : "dark", true);
  });
}
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", bindThemeToggle, { once: true });
} else {
  bindThemeToggle();
}
```

Implement an appropriate sun/moon icon in the visible control. Extend theming to dialogs, forms, dropdowns, native controls, data tables, charts, public portals and feedback states. Use the theme's `color-scheme` property. Avoid a flash of the wrong theme and never invert the entire display using CSS filters. Do not rewrite an existing product's theme key or default unless explicitly approved.

### 6.2 Mobile drawer reference

Use your framework's accessible dialog/drawer primitive where available. Keep a single sidebar navigation DOM, rather than duplicating active links. For the CSS above, wire an open control with `aria-controls` and `aria-expanded`, the sidebar's close button, a scrim and Escape. When the mobile drawer is open, prevent focus/background interactions (e.g. inert shell), trap focus, lock page scroll and restore focus to opener on close. For the desktop sidebar, normal nav links remain focusable and no modal focus trap is applied. When a route is selected or viewport passes 800px, reset the mobile drawer and relevant scroll/focus state. The scrim must not cover the drawer or remain interactive when closed.

### 6.3 Shell markup reference (static or framework template)

The markup below illustrates the structural class API for the starter CSS; render the actual product name, route labels, icons and validated data. Wire the theme/drawer and navigation as described, not as inert mock controls.

```html
<a class="skip-link" href="#main-content">Skip to main content</a>
<aside class="sidebar" id="app-sidebar">
  <div class="brand">
    <span class="brand-mark" aria-hidden="true">C</span>
    <div>
      <div class="brand-title">Collective</div>
      <div class="brand-subtitle">PRODUCT NAME</div>
    </div>
  </div>
  <button type="button" class="btn mobile-only" data-drawer-close>Close navigation</button>
  <!-- Render the real workspace identity when applicable. -->
  <nav aria-label="Main navigation">
    <div class="nav-group">
      <div class="nav-label">Workspace</div>
      <!-- Use proper router links for real destinations. -->
      <a href="/" class="nav-link" aria-current="page">Overview</a>
    </div>
  </nav>
  <div class="sidebar-foot"><!-- Real connection status only --></div>
</aside>
<button class="scrim" type="button" data-drawer-close aria-label="Close navigation" hidden></button>
<div class="shell" id="app-shell">
  <header class="topbar">
    <div class="breadcrumbs">
      <button class="btn mobile-only" type="button" aria-controls="app-sidebar"
              aria-expanded="false" data-drawer-open>Menu</button>
      Workspace / <strong>Overview</strong>
    </div>
    <div class="header-actions">
      <button class="btn icon-only" type="button" data-theme-toggle
              aria-label="Switch to dark mode" aria-pressed="false">Theme</button>
    </div>
  </header>
  <main id="main-content" tabindex="-1">
    <div class="heading">
      <div><h1>Overview</h1><p>Manage your daily business operations.</p></div>
    </div>
    <!-- Insert product-specific hero/metrics/panels only when relevant. -->
    <section class="panel" aria-labelledby="records-heading">
      <h2 id="records-heading">Records</h2>
      <div class="empty-state">No records yet.</div>
    </section>
  </main>
</div>
```

### 6.4 Interaction contract

1. All implemented actions change actual application state or navigate to a functional route. Indicate precisely when a provider is not configured; demo mode is labeled.
2. Text inputs, search, email fields and booking forms must not trigger global shortcuts/navigation while editing. Check modifier keys, focus and event targets. Never intercept normal browser typing or tab movement.
3. Use appropriate native controls/ARIA patterns. Accessible tabbed panels use correct selected state and keyboard controls. Data grids, menus, comboboxes and dialogs require their expected behavior.
4. Use bounded loaders, cancel/timeout and retry when appropriate; tidy concurrent operations and disable duplicate submissions. Preserve user-entered values when validation fails.
5. Destructive operations need clear confirmation and actual permissions. Honor browser history, refresh and deep linking. Provide rollback/undo when appropriate.
6. Keep transitions short. No animation necessary for static cards. Respect reduced motion. Avoid layout shift, overflow, jumpy navigation, hidden focus, scroll trapping outside a genuine modal.

## 7. Integrated automation and settings UX

The Collective products are standalone business systems. The design system must make third-party integrations and automation visible and usable within the relevant product where feasible; do not force owners to manually switch among unrelated workflow tools for normal operation.

| Section | Required content when the product needs it |
|---|---|
| Connections | Provider name, genuine current state, scope, connect/configure, verify, reconnect/disconnect; explain provider prerequisites or approval |
| Automation rules | Enable/disable, conditions, timing/time zone, channels, quiet hours, approved templates, human review and escalation policies |
| Run history | Request/job ID, timestamp, target, result, retry/error status, duplicate prevention, last successful run |
| AI settings | Configured model/provider, allowed tasks, review mode, usage/cost visibility where available, limitations |
| Business configuration | Company identity, locale/currency/time zone, team roles, policies and permitted client-level branding |
| Reports | Actual counts and measures, delivery status, exceptions, export, review actions and timestamps |

Use honest capability labels: **Connected / Verified / Configuration required / Awaiting provider approval / Disabled / Demo only / Failed / Unavailable**. Do not mark a provider connected until authenticated verification succeeds. Never put secret keys in public JavaScript, repositories, public files, logs or browser storage. If in-app credential configuration is supported, use secure server-side secret storage scoped to the authenticated tenant, mask values, verify permissions and allow revocation. OAuth/Meta approvals and external provider accounts can still require the customer to authorize outside the app; do not promise that a UI eliminates provider consent.

Reuse job/queue/idempotency/retry patterns where the chosen backend supports them. Test automatic execution with fake/test recipients and sandbox accounts before real delivery. Keep approvals for sensitive actions. Do not send real client messages, charge payments or provision paid services merely to test a demo.

## 8. Responsive, accessibility and internationalization rules

| Viewport | Expected behavior |
|---|---|
| 360 / 390px | Drawer navigation; compact heading; one/two-column KPIs only if they fit; stacked hero; usable forms and tap targets; no page-wide horizontal overflow |
| 768px | Drawer navigation, clear controls and stacked major panels |
| 1024px | 220px sidebar; compact topbar and cards; contained scrolling for wide data |
| 1280 / 1440px | 246px sidebar, desktop layouts, balanced 13–16px grid gaps |
| Larger screens | Center content at max 1500px; keep line lengths readable |

- Check normal text contrast against actual backgrounds (WCAG AA target: 4.5:1 normal text and 3:1 large text). Ensure meaningful non-text boundaries/focus (3:1 target) where required. Use semantic variants when necessary; do not claim formal certification without full audit.
- Visible keyboard focus, skip link, logical headings, named landmarks, properly labeled controls, accessible errors and live feedback, table header associations, keyboard-operable menus and dialogs.
- Aim for comfortable touch targets (44px practical baseline); avoid tightly grouped tiny actions. Allow zoom to 200% and testing reflow at narrow widths; retain labels and action access.
- Do not use color alone for invoice status, negative values, hot leads, warning or required action; pair it with text, symbols or context.
- Test long Hindi/Gujarati/English labels, customer names, currencies, large values, multi-line messages and empty records. Allow word-wrap; handle right-to-left layout if requested for the target language.
- Use locale-specific currency/number/date formatting and reliable time-zone conversion. Do not confuse time zone, local wall time or UTC timestamps in appointments/reminder schedules.
- Print and PDF output must be accessible on white paper regardless of the selected app theme; hide shell controls and preserve useful totals, headings and legal/business fields.

## 9. Product-specific patterns

Keep systems independent: choose the actual workflow requested, reuse common components, and do not copy another product's database or credentials. The following table is a pattern library, not a requirement to implement all eight products in every application.

| Product | Primary dashboard KPI examples (use real data only) | Primary action / specialized surface |
|---|---|---|
| Payment Follow-up | Amount outstanding, overdue, due today, collected, review queue | Prepare or run permitted follow-ups; aging bars, invoice table, queue, payment promises |
| Quotation Follow-up | Open quotations, pipeline value, conversion, expired quotations | New quotation; catalogue/editor, branded PDF, acceptance portal, revisions |
| Lead Response | New leads, hot leads, response time, booked meetings | Review inbox; conversation split pane, qualification, assignment and pipeline |
| Appointment Assistant | Today’s bookings, confirmed, upcoming, no-shows | New appointment; schedule/calendar, staff availability, booking portal, reschedule |
| Invoice Processor | Received, extracted, awaiting review, rejected/duplicates | Upload invoices; original file + editable extracted fields + confidence flags |
| Customer Support | Open tickets, priority, SLA risk, resolution rates | Review ticket/inbox; approved knowledge, response review, handover and feedback |
| Business Operating System | Pending/completed tasks, staff availability, critical blockers | Assign work; mobile employee tasks, proof, approvals, owner report |
| Business SOP System | Approved SOPs, training assigned/completed, expiring documents | Create or draft SOP; version history, manager approval, training/quiz, verification |

Use distinct setup, navigation and purpose appropriate to the product. AI output must be labeled and based on authorized inputs, not hallucinated status or numbers.

## 10. Maintainable implementation and protection

### 10.1 Recommended repo structure

Adapt paths/framework to the existing project, not the other way around. For a new product a simple arrangement is:

```text
project/
  DESIGN.md                   # This master standard, kept under version control
  AGENTS.md                   # Repository-level AI contributor instructions
  .github/
    copilot-instructions.md   # Optional compatible-agent instructions
    PULL_REQUEST_TEMPLATE.md  # Design QA evidence
  src/ or assets/
    theme.css                 # Single canonical tokens and component styles
    theme.js                  # Theme preference and controller (or framework equivalent)
    components/               # Shell, panel, table, form, dialog, status, etc.
    pages/                    # Product-specific workflows
  tests/                      # Token contract, functional and UI tests
  README.md                   # Link to design standard and real setup instructions
```

Use the existing app's component conventions. Avoid unnecessary migrations or dependencies. Centralize shared layout and tokens to make changes consistent. Put integrations behind appropriately authenticated backend boundaries. Separate products have separate repositories, deployments and databases when requested; never mix data or environments merely because the styles match. Use isolated test fixtures, not production data in screenshots.

### 10.2 Recommended root AGENTS.md content

If you are implementing this system in a repository, add or extend the existing root agent instructions with this block (do not overwrite unrelated project rules):

```md
# Collective Design System v1.0 — UI/UX contributor instructions

Read DESIGN.md before changing any frontend code. Follow the approved Collective design throughout the product. Reuse shared semantic tokens, sidebar/topbar, card geometry, typography, forms, status styles and responsive layout. Preserve all light/dark behavior and existing theme preferences. Do not invent a competing theme or replace working product flows when adding a feature.

Changes to global palette, typography, shell, brand or theme default/persistence require explicit owner approval. Keep accessibility and responsive fixes focused and documented. Do not weaken tests to make an unapproved design pass.

Verify the affected routes in both themes and multiple viewport widths, run the build and regression checks, and capture before/after screenshots for UI changes. Record what was tested, what failed and what cannot be verified. Use a focused branch and a pull request when the owner asks for GitHub work; leave manual merge to the owner unless explicitly instructed otherwise. Do not automatically deploy production, change account permissions, connect paid providers or disclose secrets.
```

Link DESIGN.md from README and CONTRIBUTING. Where compatible, point Copilot/other agent instruction files to DESIGN.md and AGENTS.md. Configure a regression test protecting canonical token values and theme behavior; include it in existing CI. For an approved redesign update the standard, source implementation, test contract, screenshots and version history together. Never silently rewrite the design policy because the agent prefers a different style.

Markdown instructions and regression tests guide and detect regressions, not enforce an unbreakable permission lock. If the owner wants enforced review, recommend protected branches and required CI/PR review; change repository settings only with authorization.

## 11. Mandatory QA and acceptance criteria

The work is complete only when the relevant requirements actually work and evidence is provided. If infrastructure/credentials are unavailable, report a blocked or adapter-ready feature honestly.

### Design consistency
- [ ] Exact canonical theme tokens or documented approved product-specific adaptation; no conflicting global theme or hard-coded per-page colors.
- [ ] New tabs and modals visually match existing shared components; header, navigation, spacing, typography, card borders, semantic statuses, icons and action hierarchy are consistent.
- [ ] No decorative copy, unnecessary badges, unrelated imagery, fake KPI, fake trend, fake provider success or confusing status.
- [ ] Light/dark themes both readable; theme choice persists through refresh and route navigation using a product-local preference, with no credential storage.
- [ ] Mobile, tablet and desktop responsive checks at approximately 360, 390, 768, 1024, 1280 and 1440px; no horizontal page overflow, hidden controls, clipping or accidental text overlaps.
- [ ] Long translated labels, keyboard focus, modal/ drawer behavior, reduced motion, text contrast and zoom checked.
- [ ] Charts, tables, loading, empty, error, disabled, review, permissions and print/portal states checked where applicable.

### Functionality and automation
- [ ] Normal user entry point works; navigation is real, nested tabs render their actual content, browser history and text field input work.
- [ ] Real workflow tested from start to outcome using synthetic/demo data or authorized test account; do not contact real customers or charge payments during QA.
- [ ] Validation/retry/duplicate prevention and clear error paths; sensitive actions require appropriate confirmation/approval.
- [ ] Backend isolation, role permissions, secure connectors and actual status flags validated where relevant; no cross-product or client-data leakage.
- [ ] Relevant integration limitations and required customer authorization clearly indicated.
- [ ] Existing features and routes remain intact.

### Build, comparison and release
- [ ] Inspect repository instructions and current UI before modifying; retain existing version and infrastructure unless user asks for change.
- [ ] Run formatter/lint where available, build, relevant unit/integration suites and browser checks.
- [ ] Add regression check for shared palette (exact token values), responsive/layout/theme behavior and affected user flow. Test both themes, screenshots and accessibility at representative widths.
- [ ] Capture actual before/after desktop and mobile screenshots if modifying an existing UI; inspect visually and fix regressions.
- [ ] Inspect resulting git diff; only scoped source files and necessary docs/tests generated, no credentials or private data.
- [ ] If GitHub/deployment was requested, push appropriate branch and PR, verify actual preview/build status and relevant CI; do not claim unrun checks or active integrations.
- [ ] Report what was implemented, evidence links and remaining limitations. Owner approves and merges unless explicitly directed otherwise.

## 12. AI builder output requirements

When given a product brief with this file:

1. Inspect existing source or choose a straightforward maintainable starter for a new app. Identify exact features, states, intended users and routes.
2. Implement theme and shared components in actual code; construct real page hierarchy and product-specific workflows.
3. Support both theme modes and responsive UI; implement secure backend/provider adapters when requested and achievable.
4. Test the app through normal entry points; fix issues found.
5. Embed this document as the repository design standard when appropriate and add small durable agent/CI instructions.
6. Provide concrete result, build/verification summary and preview/PR link if requested and available. Disclose all unverified or credential-dependent pieces.

**Do not stop at a design description or screenshot. Do not say a workflow is complete when its backend or provider is simulated. Build and verify the requested scope while preserving this design system.**

## 13. Version history

| Version | Date | Change |
|---|---|---|
| v1.0 | 2026-12-18 | Consolidates the shared seven-product palette and first-product heritage into the eight-product Collective standard. Adds embedded reusable CSS, theme reference, component/layout rules, automation UX, agent prompts, quality and design-change controls. |

The included CSS and theme code are portable starter/reference implementations; they are not a complete deployed app. Each project's own business requirements, provider accounts, frameworks, security model, and actual browser testing determine the finished implementation.
