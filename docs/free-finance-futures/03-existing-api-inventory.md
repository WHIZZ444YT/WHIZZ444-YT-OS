# Existing API inventory

Maps existing connectors to routes, auth, storage and runtime checks.

[Documentation index](README.md)

## Contents

- [Connector inventory](#connector-inventory)
- [Action and evidence labels](#action-and-evidence-labels)
- [Worker route literals](#worker-route-literals)

## Connector inventory

Routes below have prefix /api/v1 unless noted. “Source” means implemented at inspected source, with production outcome unverified unless specified. Data Health should expose dataset-level state separate from the connector’s presence. No secret values are needed for this inventory.

| Provider or service | Source and route | Auth and data | Cache / display / operational evidence |
|---|---|---|---|
| CFTC PRE / Socrata | cloudflare/src/index.js, cot-contracts.mjs; /cot, /volume-open-interest | Anonymous JSON; COT report variants, positioning and total OI, position date and normalized rows | Bounded COT queries and snapshots; Desk, Positioning, Volume & OI. Source; live unverified. |
| BLS | index.js; /macro | Anonymous v1 or BLS_API_KEY v2; CPI, core CPI, PPI, employment and wages by series | Macro cards; budget against daily BLS quota. Source. |
| BLS ICS | economic-calendar.mjs; /events | Anonymous scheduled releases | KV publisher schedule; Sessions & Calendar. Source. |
| EIA WPSR | economic-calendar.mjs; /events/eia | Anonymous official release schedule | KV; Sessions & Calendar. Separate from EIA observations. |
| CFTC, Fed FOMC, ECB, BoE, BoC, RBA and BEA calendars | economic-calendar-extended.mjs; /events/cftc, /events/fomc, /events/ecb, /events/boe, /events/boc, /events/rba, /events/bea | Anonymous publisher HTML/JSON; dates/times, official sources and schedule state | Individual KV snapshots; Sessions & Calendar. Source. |
| BEA, EIA, FRED | economic-providers.js; /economic/bea, /economic/eia, /economic/fred | Server keys; national accounts, energy observations, approved FRED series respectively | KV, eligible history; Macro, Energy, Data Health. BEA/EIA previously unconfigured; FRED reference-only without approved series. |
| Treasury XML and Treasury Fiscal Data | treasury-yields.mjs, economic-providers.js; /economic/treasury-yield and /economic/us_treasury | Anonymous XML par curves and JSON monthly rates | KV; rates and macro. Daily yield status previously absent. Monthly averages are a different dataset. |
| ECB and World Bank | economic-providers.js, world-bank.mjs; /economic/ecb, /economic/world-bank | Anonymous SDMX and Indicators API; approved reference FX and long-run macro indicators | KV, Global Macro; source with use restrictions as applicable. |
| New York Fed | index.js; /macro/funding | Anonymous Markets API reference rates including SOFR and EFFR | Rates snapshot; direct upstream JSON was retrievable, Worker output unverified. |
| Fed press releases | official-news.mjs; /news/official | Anonymous monetary RSS; title, source link, published time, permitted description only | Redisplay rules per feed; KV key news:official:fed-monetary:v1; News. |
| GDELT | index.js, news-contracts.mjs; /news, /news/sources | Anonymous DOC discovery, normalized article metadata; indexing time can differ from publication | KV snapshot; News/Overview. Prior status unavailable. |
| Polymarket and Kalshi | index.js; /prediction/polymarket and /prediction/kalshi | Read-only event/market metadata, quotes and activity fields; validate current Kalshi domain and price units | Source; production and public route mapping unverified. Keep gated pending rights and regional review. |
| Builder.io | index.js; /cms/<model>, /builder/models | BUILDER_PUBLIC_API_KEY for allowlisted content; optional BUILDER_PAT for admin model metadata | Optional existing content integration; static fallback. Live credential/tier state unverified. |
| Supabase | index.js, runtime configuration, seed and migrations; /economic/history, /futures-observations and both protected ingest routes | Worker server credential for eligible reads/writes; public publishable key and user identity for workspace; ingest token for write entry points | Durable observations and private account data. Audit rollout parity and RLS. No public caching of private data. |
| Internal capabilities and status | index.js, provider-registry.mjs; /health, /providers, /economic/providers, /market-data/status | Public capability/status, configuration booleans and freshness, no secrets | Data Health, Sources and Integration Setup. Source. |
| TradingView and YouTube | scripts/build_public_futures.py, scripts/build_academy.py | Official client widgets/embeds; NQ, ES, GC, CL chart pilot; curated Academy videos | Render inside site under provider controls. Embeddability live per venue/symbol/video remains conditional. |

Complete observed Worker route literals are appended below. The catalog in ict-futures/data/source-directory.json includes 50 references at generation time. Catalog presence is separate from a runtime connector. [Worker routes](https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/blob/main/cloudflare/src/index.js) · [Registry](https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/blob/main/cloudflare/src/provider-registry.mjs) · [Source directory](https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/blob/main/ict-futures/data/source-directory.json)

## Action and evidence labels

Use KEEP for eligible existing integrations, FIX for degraded or inconsistent behavior, ACTIVATE for implemented but unconfigured optional adapters, OPTIONAL for non-baseline capabilities, DISABLED for features that must remain gated, UNVERIFIED for unconfirmed runtime state and EXCLUDE for unsuitable services. An action and a runtime state can coexist.

| Action | Providers or functionality |
|---|---|
| KEEP | CFTC PRE, BLS anonymous, official calendars, Fed RSS, ECB, World Bank, NY Fed, permitted embeds |
| FIX | Treasury XML status, GDELT degraded handling, runtime deployment parity |
| ACTIVATE | BEA/EIA only following account, rights and live smoke gates |
| OPTIONAL | Builder.io, BLS v2, approved FRED series |
| DISABLED | Unapproved futures observations and crypto redistribution |
| UNVERIFIED | Current production state where only source or prior evidence exists |
| EXCLUDE | Unlicensed exchange redistribution and paid quote services |

[Source register and licensing](../free-api-integration/foundation/01-PROVIDER-REGISTRY-AND-LICENSING.md)

## Worker route literals

- `/api/v1/ingest`
- `/api/v1/ingest/futures-market-data`
- `/api/v1/health`
- `/api/v1/providers`
- `/api/v1/builder/models`
- `/api/v1/news/official`
- `/api/v1/news/sources`
- `/api/v1/events`
- `/api/v1/events/eia`
- `/api/v1/events/cftc`
- `/api/v1/events/fomc`
- `/api/v1/events/ecb`
- `/api/v1/events/boe`
- `/api/v1/events/boc`
- `/api/v1/events/rba`
- `/api/v1/events/bea`
- `/api/v1/market-data/status`
- `/api/v1/futures-observations`
- `/api/v1/news`
- `/api/v1/volume-open-interest`
- `/api/v1/cot`
- `/api/v1/macro`
- `/api/v1/macro/funding`
- `/api/v1/economic/history`
- `/api/v1/economic/providers`
- `/api/v1/economic/` (dynamic prefix)
- `/api/v1/prediction/` (dynamic prefix)
- `/api/v1/cms/` (dynamic prefix)
- `/api/v1/prediction/polymarket`
- `/api/v1/prediction/kalshi`

## Decision rules for the agent

Use the existing /api/v1/ routes listed above as the source of truth. Read their implementation and frontend consumers before adding a route. In an implementation PR include an endpoint-to-panel matrix with exact query, representative response fields, successful status, fallback status and fixture path. Baseline identity is:

| Source | Existing / proposed | First acceptance request | Visible proof |
|---|---|---|---|
| CFTC | Existing | GET /api/v1/cot with the report, variant and market accepted by cot-contracts.mjs | Active report, position date, total OI, source attribution |
| BLS and NY Fed | Existing | GET /api/v1/macro; GET /api/v1/macro/funding | Period, unit, rates and source date |
| Official schedules | Existing | GET /api/v1/events and required publisher subroutes | Upcoming event in original timezone and IST |
| BEA, EIA, FRED, ECB, World Bank, Treasury | Existing | GET /api/v1/economic/<provider>; GET /api/v1/economic/providers | Data or truthful configuration/rights state |
| Fed RSS and GDELT | Existing | GET /api/v1/news/official; GET /api/v1/news | In-site editorial cards, indexed vs published time |
| SEC EDGAR submissions | Apple-only pilot in source; deployment activation requires verification | `GET /api/v1/sec/filings?cik=0000320193` | Reports can render five public filing fields from KV. Official SEC search remains the fallback. Company Facts and XBRL are outside pilot scope. |
| Crypto | Proposed | GET /api/v1/crypto/markets with venue and symbol on allowlists | Separate venue/perpetual UI; held until approved |

The [EDGAR adapter](../../cloudflare/src/sec-edgar.mjs) contacts [SEC EDGAR](https://www.sec.gov/search-filings/edgar-search-assistance/accessing-edgar-data) through the existing scheduled dispatcher. A successful snapshot is reusable for six hours, upstream failure backs off for at least one hour and honors a longer retry instruction, and browser requests read KV only. Activation requires `SEC_EDGAR_ENABLED`, `SNAPSHOTS` and the server-side `SEC_EDGAR_CONTACT`. Verify the deployment independently before describing filings as available.

Do not create a second page just to expose an upstream API. Add the dataset to provider health, then its normalized adapter, then the visible page with independent loading/error behavior. Public browser code uses the existing runtime API base. Constrain any upstream retries and keep privileged writes server-side.

## Limitations and verification status

Source inspection and deployed behavior have separate evidence. Research baseline is 28 November 2026 (IST). Consult the [dated production acceptance record](../free-api-integration/delivery/27-FINAL-ACCEPTANCE-CHECKLIST.md) before interpreting this inventory as a deployment checklist. A route in source is not proof of live observations. Preserve the publisher's observation date, publication time (when supplied), retrieval time and access/rights state independently.

## Related documents

[Repository audit](02-repository-audit.md) · [No-key public APIs](05-no-key-public-apis.md) · [API provider selection matrix](16-api-provider-selection-matrix.md)
