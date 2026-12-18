<p align="center"><img src="docs/readme-assets/banners/project-hero.webp" alt="Finance Intelligence OS — futures research and ICT education, with illustrative teal candlesticks" width="1200"></p>

<h1 align="center">Finance Intelligence OS</h1>

<p align="center"><strong>Exchange-listed futures research, ICT education, strategy testing, and risk analysis</strong></p>

<p align="center">
  <a href="https://finance-intelligence-os-alpha.vercel.app/">Live research workspace</a> ·
  <a href="https://finance-intelligence-os-alpha.vercel.app/charts/">Charts</a> ·
  <a href="https://finance-intelligence-os-alpha.vercel.app/academy/">ICT Academy</a> ·
  <a href="docs/IMPLEMENTATION.md">Documentation</a> ·
  <a href="https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/issues">Issues</a>
</p>

<p align="center">
  <a href="package.json"><img src="https://img.shields.io/badge/version-1.1.0-22D3EE?style=flat-square" alt="Package version 1.1.0"></a>
  <a href="https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/actions/workflows/quality.yml?query=branch%3Amain"><img src="https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/actions/workflows/quality.yml/badge.svg?branch=main" alt="Quality checks on main"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/code%20license-MIT-10B981?style=flat-square" alt="MIT code license"></a>
  <a href="https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/stargazers"><img src="https://img.shields.io/github/stars/WHIZZ444YT/WHIZZ444-YT-OS?style=flat-square" alt="Repository stars"></a>
  <a href="https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/forks"><img src="https://img.shields.io/github/forks/WHIZZ444YT/WHIZZ444-YT-OS?style=flat-square" alt="Repository forks"></a>
</p>

Finance Intelligence OS brings contract reference data, macroeconomic releases, CFTC positioning, ICT lessons, and reproducible strategy tests into one browser workspace. Use it to study a contract, check what the source actually reports, and record the assumptions behind a research idea. The optional signed-in workspace offers a journal, watchlists, notes, and alerts.

[Live site](https://finance-intelligence-os-alpha.vercel.app/) · [Futures improvement roadmap](docs/futures-market-improvements/README.md) · [Release checklist](docs/RELEASE-CHECKLIST.md)

## Start here

| Goal | Where to start | What to verify |
|---|---|---|
| Research a futures contract | [Futures Desk](https://finance-intelligence-os-alpha.vercel.app/futures-intelligence/) → [Contract Specs](https://finance-intelligence-os-alpha.vercel.app/contract-specs/) | Exchange, contract month, tick value, and lifecycle status |
| Understand a market move | [Calendar](https://finance-intelligence-os-alpha.vercel.app/sessions/) → [Macro](https://finance-intelligence-os-alpha.vercel.app/macro/) → [Positioning](https://finance-intelligence-os-alpha.vercel.app/research/positioning/) | Observation date, publisher, and report frequency |
| Practice a concept | [Academy](https://finance-intelligence-os-alpha.vercel.app/academy/) → [Practice](https://finance-intelligence-os-alpha.vercel.app/academy/practice/) | Concept, example, invalidation, and lesson source |
| Test a research idea | [Strategy Lab](https://finance-intelligence-os-alpha.vercel.app/strategy-lab/) → [Risk tools](https://finance-intelligence-os-alpha.vercel.app/risk/) | CSV provenance, costs, held-out data, and position limits |

## Collective UI and source-monitoring workflow

The shared Finance OS shell uses Collective Design System v1.0 with light/dark themes. [Design System v1.0 — mandatory UI/UX standard](DESIGN.md) · [Agent instructions](AGENTS.md) · [Design adaptation](docs/automation/COLLECTIVE-DESIGN.md) · [Read-only research automation and n8n setup](docs/automation/RESEARCH-AUTOMATION.md). The default report is deterministic; AI drafting requires explicit owner activation and credentials.

## Contents

[Product](#product-directory) · [Markets](#markets) · [ICT curriculum](#ict-curriculum) · [Architecture](#architecture) · [Technology](#technology-inventory) · [Data](#financial-data) · [Development](#build-and-verify) · [Deployment](#deployment-and-security) · [Roadmap](#documentation-and-roadmap) · [Disclaimer](#financial-disclaimer)

## Product directory

Source inventory reviewed against [main at `2eaada8`](https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/commit/2eaada857cedaca0e9d2969197d9265d9c2a0ea5), 1 December 2026. These are source-defined destinations, not a claim that every route or provider was independently checked in production during this documentation update.

| Area | Research capability |
|---|---|
| [Overview](https://finance-intelligence-os-alpha.vercel.app/) | Research dashboard; independent widget status |
| [Search](https://finance-intelligence-os-alpha.vercel.app/search/) | Public route and lesson discovery |
| [Futures Desk](https://finance-intelligence-os-alpha.vercel.app/futures-intelligence/) | Contract-family context, sessions, source-backed research |
| [Markets](https://finance-intelligence-os-alpha.vercel.app/markets/) | 15 listed-futures family profiles |
| [Charts](https://finance-intelligence-os-alpha.vercel.app/charts/) | TradingView hosted displays and chart tools; availability varies |
| [Contract Specs & Expiry](https://finance-intelligence-os-alpha.vercel.app/contract-specs/) | Reference tick and lifecycle facts; verification status |
| [ICT Academy](https://finance-intelligence-os-alpha.vercel.app/academy/) | Canonical learning hub |
| [Learn](https://finance-intelligence-os-alpha.vercel.app/academy/learn/) | Concept modules and tutorials |
| [Playbooks](https://finance-intelligence-os-alpha.vercel.app/academy/playbooks/) | Ten ICT research playbooks |
| [Practice](https://finance-intelligence-os-alpha.vercel.app/academy/practice/) | Six applied learning modules |
| [Podcasts](https://finance-intelligence-os-alpha.vercel.app/academy/podcasts/) | Curated educational discussions |
| [Mentors](https://finance-intelligence-os-alpha.vercel.app/academy/mentors/) | Attributed learning resources |
| [Entry Models](https://finance-intelligence-os-alpha.vercel.app/entry-models/) | Eight preserved entry-model concepts |
| [Sessions & Calendar](https://finance-intelligence-os-alpha.vercel.app/sessions/) | Timezone-aware reference windows and publisher schedules |
| [Futures News](https://finance-intelligence-os-alpha.vercel.app/news/) | Source-labelled headline discovery |
| [Reports & Publications](https://finance-intelligence-os-alpha.vercel.app/research/reports/) | Official publisher research links |
| [Macro](https://finance-intelligence-os-alpha.vercel.app/macro/) | Historical economic observations |
| [Energy Intelligence](https://finance-intelligence-os-alpha.vercel.app/macro/energy/) | Energy research and EIA coverage |
| [Global Macro & Liquidity](https://finance-intelligence-os-alpha.vercel.app/macro/global/) | Global indicators and funding context |
| [COT & Positioning](https://finance-intelligence-os-alpha.vercel.app/research/positioning/) | CFTC report families, variants and category history |
| [Volume & Open Interest](https://finance-intelligence-os-alpha.vercel.app/volume-open-interest/) | Reported OI; exchange volume entitlement-dependent |
| [Strategy Lab](https://finance-intelligence-os-alpha.vercel.app/strategy-lab/) | Deterministic CSV-based research and chronological evaluation |
| [Risk & Prop Firms](https://finance-intelligence-os-alpha.vercel.app/risk/) | Conditional position sizing and rule verification |
| [Journal practice](https://finance-intelligence-os-alpha.vercel.app/ict-lab/practice/16/) | Educational journaling exercise |
| [Account](https://finance-intelligence-os-alpha.vercel.app/account/) | Optional private journal, watchlists, notes, alerts and analytics |
| [Data Health](https://finance-intelligence-os-alpha.vercel.app/data-health/) | Gateway and provider provenance/freshness |
| [Integration Setup](https://finance-intelligence-os-alpha.vercel.app/data-health/integrations/) | Configuration guidance and boolean status |
| [Sources](https://finance-intelligence-os-alpha.vercel.app/sources/) | Provider directory and attribution |
| [Platform Status](https://finance-intelligence-os-alpha.vercel.app/status/) | Setup status; dated evidence |
| [Documentation](https://finance-intelligence-os-alpha.vercel.app/docs/) | Help and documentation |

The [legacy ICT Lab](https://finance-intelligence-os-alpha.vercel.app/ict-lab/) remains a compatibility destination. The [Academy crosswalk](https://finance-intelligence-os-alpha.vercel.app/academy/crosswalk/) relates existing lesson IDs to learning content. Agriculture is a feature-flagged reference; the crypto-perpetual pilot is a separate availability/review surface, not an exchange-listed futures feed. Retired prediction-market handlers are not active product features.

## Markets

**Primary research instruments: NQ · ES · GC · CL**

| Family | Contract roots in the research catalog |
|---|---|
| Equity indices | NQ / MNQ, ES / MES, YM / MYM, RTY / M2K |
| Metals | GC / MGC, SI / SIL |
| Energy | CL / MCL |
| Currency | 6E / M6E, 6B / M6B, 6J, 6A, 6C |
| Rates & dollar | ZN, DX |
| Exchange-listed crypto | CME BTC / MBT |

The [15-family registry](ict-futures/data/market-universe.json) contains source references and partial specification verification. Exact contract month, expiry, first notice, effective dates, exchange hours and roll treatment must be checked separately. A continuous chart symbol is not an executable contract.

## ICT curriculum

Counts from [the structured catalog](ict-lab/catalog.json), not marketing estimates:

| Catalog records | Count |
|---|---:|
| Concept modules | 10 |
| Concepts C01–C56 | 56 |
| Playbooks P01–P10 | 10 |
| Practice modules 11–16 | 6 |
| Mentors | 10 |
| Full podcasts / clips | 9 / 2 |
| Numbered Charter lessons | 13 |
| Library resource records (including timestamp variants) | 100 |

The ten modules cover liquidity; market structure; dealing ranges and OTE; gaps and imbalances; blocks and PD arrays; sessions and opening prices; reference levels and projections; bias and daily profiles; SMT and timeframe alignment; Market Maker Models. Added topics include Seek and Destroy, next-day bias, propulsion blocks, Central Bank Dealers Range, standard-deviation projections and the 8:30 New York opening price.

Playbooks: ICT 2022 Mentorship, Silver Bullet, Judas Swing, Turtle Soup-style failed breakout, OTE, Unicorn, inversion FVG, Market Maker Buy Model, Market Maker Sell Model and One Shot One Kill.

Practice: chart annotation, session and bias planning, blind replay, backtest and statistics, futures risk, journal and psychology. Source videos, timestamps and attribution remain in the existing catalogs. The legacy Academy extensions and new structured catalog overlap; their counts must not be added as if all were distinct.

![Educational candlesticks: market structure, liquidity sweep and fair value gap](docs/readme-assets/charts/ict-illustrations.svg)

**How to read the graph.** Each body spans its open and close, and its wick reaches the high and low. The first panel shows advancing swing levels, the second marks a wick below a previous low, and the third highlights the interval between the first and third candle. The graphic uses synthetic values with no price scale. The catalog credits the educational sources.

## Architecture

### Build and delivery

```mermaid
flowchart LR
    G["GitHub source"] --> P["Python builder"] --> D["dist"] --> V["Vercel"] --> U["Browser"]
```

### Research and account data

```mermaid
flowchart LR
    U["Browser"] -->|Public research| W["Cloudflare Worker"]
    W --> P["Official providers"]
    W --> K["KV snapshots"]
    U <-->|Session and JWT| A["Supabase Auth"]
    U -->|User JWT| D["Supabase Data API / PostgreSQL RLS"]
```

The browser-native shell is generated by Python, with static HTML, CSS and JavaScript controllers. Public provider requests go through the Worker; the browser obtains a session through Supabase Auth and sends its user JWT to the Data API. PostgreSQL row-level security limits workspace records by ownership. Deployments, migrations, credentials and provider rights are independent. See [architecture](docs/ARCHITECTURE.md) and [implementation](docs/IMPLEMENTATION.md).

![Three research steps: source, test and review](docs/readme-assets/diagrams/research-workflow.svg)

Start by recording the instrument and dataset rights. Then document the signal, invalidation, costs, and held-out period. Save the parameters and review expectancy and drawdown together so the result can be reproduced.

## Technology inventory

| Layer | Verified source technology and role |
|---|---|
| Web | HTML5, CSS3, JavaScript / ES modules, responsive UI, service worker, web app manifest |
| Charts | TradingView hosted widgets; vendored Lightweight Charts 5.0.9 with notices |
| Build | Python 3 route/catalog generation; Node.js tooling; npm lockfile |
| Edge | Cloudflare Workers JavaScript REST gateway, Wrangler 4.164.0, KV snapshots, 30-minute Cron configuration |
| Database | Supabase PostgreSQL, SQL migrations, Auth, row-level security; storage/workspace policies subject to deployment |
| Edge function | TypeScript in Supabase account-deletion function; not a TypeScript frontend migration |
| Hosting | Vercel static output, route headers, environment configuration |
| QA | Python unittest, Node test runner, Playwright 1.56.1 / Chromium in CI, link and artifact audits, Worker dry run |
| Source control | Git, GitHub, GitHub Actions |
| Config & docs | Markdown, JSON, CSV, YAML, TOML, SVG, Web App Manifest, CITATION.cff |
| Optional CMS | Builder.io allow-listed integration; configuration required |

See [package.json](package.json), [package-lock.json](package-lock.json), [Worker configuration](cloudflare/wrangler.toml), [migrations](supabase/migrations/), [account deletion function](supabase/functions/delete-account/index.ts) and [quality workflow](.github/workflows/quality.yml). No unsupported frontend framework is implied.

### Repository structure

```text
.github/              CI, release, database and link checks
assets/               Shared UI, browser controllers, vendored chart library
cloudflare/           Worker, provider code and Wrangler configuration
data/                 Static source snapshots and reference registries
dist/                 Generated public output (do not hand-edit)
docs/                 Architecture, roadmaps, releases and README graphics
futures-intelligence/ Standalone Futures Desk source
ict-futures/          Terminal, historical lessons and market registry
ict-lab/              Structured ICT learning catalog and source
integrations/         Optional Builder integration
legacy/               Historical source archives
scripts/              Build, verification and QA tooling
supabase/             SQL migrations, setup, seed files and edge function
tests/                Regression and contract tests
index.html            Maintained overview page
package.json          Version, scripts and development dependency
vercel.json           Deployment and security headers
sw.js                 Service worker
manifest.webmanifest  Installable web app metadata
```

## Financial data

Provider → collection → validation / normalization → cache or authorized storage → gateway → presentation / attribution.

The following describes **source capabilities**, not current live connectivity. Runtime configuration and successful retrieval must be confirmed in [Data Health](https://finance-intelligence-os-alpha.vercel.app/data-health/) and [Integration Setup](https://finance-intelligence-os-alpha.vercel.app/data-health/integrations/).

| Provider | Coverage / access | Maturity and limitations |
|---|---|---|
| CFTC PRE | Public report API, positioning / weekly reported OI | Implemented snapshot fetch and normalized category history; optional authorized persistence; report dates differ from publication |
| BLS | Public API v1; registered v2 key optional; ICS calendar | Macro and calendar paths in source; historical series and partial schedule |
| BEA | Registered UserID, NIPA observations | Connector in source; key and successful retrieval required |
| EIA | Registered API, petroleum observations; public WPSR schedule | Connector in source; observations need key |
| FRED | Registered API | Source connector; terms and display entitlement review required |
| Treasury Fiscal Data / Treasury yields | Public JSON / XML, rates and yield curves | Source connectors; scheduled/historical observations |
| ECB | Public SDMX | Source connector and publisher calendar; historical data |
| New York Fed | Public Markets API | Reference funding rates; not futures quotes |
| World Bank | Public indicator API | Source connector; historical macro context |
| Federal Reserve Board, BoE, BoC, RBA | Official schedule sources | Publisher-listed dates and coverage only |
| GDELT | DOC headline discovery | Scheduled snapshot design; incomplete discovery, not real-time news or trade signals |
| SEC EDGAR | Apple submissions metadata pilot | Source includes the issuer-scoped Worker route and official-search fallback. Check live activation separately. |
| BIS, IMF, USDA NASS/FAS, OPEC, Cboe | Official references / candidates | Registry entries do not prove active data collection or reuse rights |
| TradingView | Hosted chart widgets | Provider-hosted display only; no extract/republication permission implied |
| CME / ICE | Official specs and exchange market-data references | Licensed quotes, volume, depth and history need approved entitlements |
| Binance, Bybit, OKX | Separate perpetual-market candidates | Hold for public-display/region/terms review; not listed-futures coverage |
| Databento | Licensed provider | Excluded from free-only registry selection |

See [provider registry](cloudflare/src/provider-registry.mjs), [economic adapters](cloudflare/src/economic-providers.js), [environment reference](docs/ENVIRONMENT.md) and [free API roadmap](docs/free-api-integration/README.md). A configured key is not evidence of freshness or permission. Public ingestion of futures observations is separately gated by reviewed, unexpired display entitlement. Never derive unavailable market values or replace missing observations with zero.

### Strategy research and risk

Strategy Lab evaluates declared CSV signals, not automatic ICT pattern detection. Record contract, expiry, source, timeframe, execution assumptions, commissions and slippage; inspect expectancy, drawdown and out-of-sample performance. Simulations do not establish an executable or profitable edge. Risk tools are conditional calculators, not brokerage margin or personalized trade recommendations.

![Hypothetical long position with a target at plus 2R, an entry at 0R and a stop at minus 1R](docs/readme-assets/charts/risk-reward.svg)

**How to read the graph.** One R is the distance from entry to the initial stop. The target in this hypothetical long setup is twice that distance above entry. A 5-point stop would place the target 10 points above entry for this example. Commission, slippage, and gaps can change the realized result.

## Build and verify

Run from the repository root with Python 3 and Node.js.

```sh
git clone https://github.com/WHIZZ444YT/WHIZZ444-YT-OS.git
cd WHIZZ444-YT-OS
python3 scripts/build_site.py
python3 -m http.server 8000 --directory dist
```

`SITE_URL` sets the canonical origin, for example `https://example.com`. With no origin configured, the build blocks indexing. `ICT_TERMINAL_CUTOVER=1` selects the public bookmark dispatcher. Its default is `0`.

```sh
python3 -m unittest discover -s tests -v
node --test tests/*.mjs
python3 scripts/validate.py
python3 scripts/audit_internal_links.py
python3 scripts/check_clean_artifact.py
python3 scripts/check_ict_watch_urls.py
npm ci --no-audit --no-fund
npm run worker:dry-run
```

CI builds and validates both cutover modes and compares their route manifests. The standard mode runs the desktop and mobile Chromium checks and uploads screenshots. Both modes record QA evidence and verify package and service-worker version consistency. Follow [.github/workflows/quality.yml](.github/workflows/quality.yml) for the exact browser and parity invocation. Separate [database contracts](.github/workflows/database-contracts.yml), [link audit](.github/workflows/link-audit.yml), [release](.github/workflows/release.yml) and [Worker live smoke](.github/workflows/worker-live-smoke.yml) workflows cover their respective scopes.

Baseline main [quality run](https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/actions/runs/46630527713) and [database contract run](https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/actions/runs/46630527681) both reported success for `2eaada8`. This is baseline evidence, not a claim that the documentation branch has passed fresh checks.

## Deployment and security

Vercel uses the configured command `CONTRACT_LIFECYCLE_STATIC_HOST=1 python3 scripts/build_site.py` and serves `dist`. Cloudflare uses the separate Worker deployment, KV and Cron configuration. Supabase migrations and authentication have a separate release lifecycle. See [environment reference](docs/ENVIRONMENT.md), [release checklist](docs/RELEASE-CHECKLIST.md) and [security policy](SECURITY.md).

Only publishable browser configuration belongs in client assets. Keep ingestion tokens, provider credentials and elevated database credentials server-side. Respect exact-origin CORS, authorization, RLS ownership checks, data retention and licensing. Source migration presence does not prove a production migration is applied. Vercel CSP includes report-only rules and an enforced chart frame policy; do not treat report-only rules as enforcement.

Free-tier resource limits, request quotas, cache/storage capacity and acceptable-use terms are provider-specific and can change. No paid dependency or deployment change is required for this documentation. Check provider terms before collecting, caching, displaying or redistributing data; free API access does not grant market-data licensing.

## Product showcase

[Open the dashboard](https://finance-intelligence-os-alpha.vercel.app/) · [Open Futures Desk](https://finance-intelligence-os-alpha.vercel.app/futures-intelligence/) · [Open charts](https://finance-intelligence-os-alpha.vercel.app/charts/) · [Open Academy](https://finance-intelligence-os-alpha.vercel.app/academy/) · [Open Strategy Lab](https://finance-intelligence-os-alpha.vercel.app/strategy-lab/)

Open the linked product pages for their interactive controls and current data status. The README illustrations explain how to read chart examples and how the research workflow is organized.

## Documentation and roadmap

| Resource | Purpose |
|---|---|
| [Architecture](docs/ARCHITECTURE.md) · [Implementation](docs/IMPLEMENTATION.md) | System responsibilities and build |
| [Environment](docs/ENVIRONMENT.md) · [Release checklist](docs/RELEASE-CHECKLIST.md) | Setup and production readiness |
| [Futures market improvements](docs/futures-market-improvements/README.md) · [Futures-only roadmap](docs/futures-only-roadmap/README.md) | Research, curriculum and implementation sequence |
| [Free API integration](docs/free-api-integration/README.md) · [Free futures data](docs/free-finance-futures/README.md) | Provider evaluation, security and integration planning |
| [UI/UX improvements](docs/ui-ux-feature-improvements/README.md) | Product experience and acceptance |
| [Changelog](CHANGELOG.md) · [Contribution guide](CONTRIBUTING.md) | Changes and contribution process |
| [Security](SECURITY.md) · [Citation](CITATION.cff) · [License](LICENSE) | Reporting, attribution and code license |

Ongoing priorities include provider reliability, entitlement reviews, verified lifecycle coverage, Academy quality, reproducible strategy evaluation and private-workspace validation. Track verified defects and progress in [Issues](https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/issues) and [Pull requests](https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/pulls).

## Financial disclaimer

Finance Intelligence OS is a financial research and education tool, not a broker or execution platform. Content is not personalized investment advice. Futures trading involves substantial risk. Data can be delayed, incomplete, unavailable or subject to licensing restrictions. Historical results, synthetic examples and backtests do not guarantee future results. The MIT license applies to project code, not third-party market data, content, trademarks or datasets.
