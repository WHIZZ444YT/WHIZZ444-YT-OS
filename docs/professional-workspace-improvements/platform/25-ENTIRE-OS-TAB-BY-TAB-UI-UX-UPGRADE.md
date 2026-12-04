# 25 · Entire OS tab-by-tab UI/UX upgrade

## 1. Document metadata

| Field | Value |
|---|---|
| Repository and baseline | WHIZZ444YT/WHIZZ444-YT-OS · main · `3d21118dd3fa95e82b99d7d40d8d812443813a80` |
| Phase / version / priority | 7 / 1.0 / planned feature |
| Direct prerequisites | 05, 16, 20, 22, 24 |
| Product surface | / + all emitted route families |
| Deliverable | Map every emitted URL to one template, then test every distinct branch including nested tabs; record component, evidence and expected action by route. |

## 2. Autonomous agent role

Own entire os tab-by-tab ui/ux upgrade as the product and integration engineer for Finance Intelligence OS.

## 3. Task objective

Map every emitted URL to one template, then test every distinct branch including nested tabs; record component, evidence and expected action by route. Deliver the observable result through / + all emitted route families.

## 4. Existing repository analysis

Build generators and page-specific controllers jointly own the public workspace. account.js owns nested private controls. Primary source: `scripts/build_site.py`. The website uses Python generation, static HTML and progressive JavaScript. Review the current default branch before editing generated surfaces.

## 5. Reference HTML extraction

pageHead() and dashboard() supply a reusable page hierarchy. Apply it across OS families while preserving the identity of market and learning data. Reference symbols: `pageHead()`, `go()`. These interaction requirements stand independently of the original reference file.

## 6. Exact feature requirements

This document must cover the entire website, not only ICT Academy.

Discover every current public and private product area.

At minimum, inspect:

| Product area | Primary improvement |
|---|---|
| Overview | Professional dashboard and widget hierarchy |
| Futures Desk | Contract-focused research workspace |
| Markets | Consistent instrument cards and comparison layout |
| Charts | Clean, focused chart workspace |
| Contract Specs | Readable and verified contract tables |
| ICT Academy | Interactive learning experience |
| Learn | Organized concept navigation |
| Playbooks | Structured model cards |
| Entry Models | Professional strategy education layout |
| Practice | Interactive exercise workspace |
| Podcasts | Consistent media cards |
| Mentors | Clear resource attribution |
| Sessions | Timezone-aware session visualization |
| Calendar | Event filtering and readable schedule |
| Futures News | Source-labelled news layout |
| Reports | Organized report and publisher library |
| Macro | Historical data visualization |
| Energy | Energy research presentation |
| Global Macro | Global data dashboards |
| COT | Positioning tables and chart readability |
| Volume & OI | Clear units, source and availability |
| Strategy Lab | Professional parameter and results workspace |
| Risk | Clear calculations and input validation |
| Prop Firms | Transparent rules and verification dates |
| Account | Integrated personal workspace |
| Data Health | Provider status and freshness |
| Integration Setup | Clear configuration guidance |
| Sources | Searchable source directory |
| Platform Status | Honest operational status |
| Documentation | Structured technical help |

Include every additional active route discovered during the audit.

For each product area provide:

- Existing route.
- Existing source files.
- Current problems.
- Target layout.
- Target components.
- Required interactions.
- Desktop behavior.
- Mobile behavior.
- Data source requirements.
- Loading, error and empty states.
- Implementation steps.
- Acceptance criteria.
- Regression tests.

Maintain one unified visual language across all website sections.


### Page-family implementation and test matrix

| Entry | Maintained source | Desktop hierarchy and primary interaction | Regression through the entry point |
|---|---|---|---|
| `/` | `assets/overview-dashboard.js` | Prioritize continue actions, then timestamped summaries | Open the leading card; an empty recommendation must have a valid destination. |
| `/futures-intelligence/` | `assets/futures-intelligence.js` | Contract context above brief and research panels | Switch contract during load; preserve selected instrument and distinguish pending from empty (#201). |
| `/markets/` | `assets/market-profiles.js` | Filterable instrument cards with exchange and contract identity | Apply two filters, open detail, return to the same selection. |
| `/charts/` | `assets/public-charts.js` | Chart with symbol controls, accessible summary and fallback | Change instrument and deny widget network; show the correct summary. |
| `/contract-specs/` | `scripts/build_site.py` | Verified fields in a scoped table with tier badge and as-of time | Read the selected contract and badge on dark surface (#202). |
| `/sessions/` | `assets/sessions-page.js` | Session timeline and calendar events with timezone selector | Switch timezone across a date boundary; preserve event identity and label missing releases. |
| `/news/` | `assets/news-page.js` | Timestamp, publisher and attribution ahead of headline list | Empty snapshot and failed fetch display different states. |
| `/research/reports/` | `assets/reports-page.js` | Publisher index plus clearly scoped Apple filing action | Test unavailable snapshot and official fallback, reconcile #206 and #172. |
| `/macro/` | `assets/macro-page.js` | Observation, unit, vintage and source together | Change series; absent observations never become zero. |
| `/macro/energy/` | `assets/energy-page.js` | Commodity-specific series, period and stale state | Compare two dates and verify displayed units. |
| `/macro/global/` | `assets/global-macro.js` | Country and metric filters above historical data | Switch country with missing observations and check attribution. |
| `/research/positioning/` | `assets/cot-page.js` | Market labels, report date and position columns | Read CFTC names on dark tables including the Desk embedding (#199). |
| `/volume-open-interest/` | `assets/volume-open-interest.js` | Separate volume and OI columns with source and freshness | Unavailable OI never appears as a real zero. |
| `/strategy-lab/` | `assets/strategy-lab.js` | Parameters followed by run status, results and reproducibility | Repeat same inputs and compare run details. |
| `/risk/` | `assets/risk-calculator.js` | Sizing form, units, then dated prop-firm rules | Invalid tick inputs block results; historical rule date stays visible. |
| `/account/` | `assets/account.js` | Overview, journal, watchlists, research, alerts and settings with scoped editors | Exercise signed-out, empty owner and populated owner tabs on phone. |
| `/data-health/` | `assets/data-health.js` | Provider state, last observation and provenance | Expired source conflicts with no fresh badge. |
| `/data-health/integrations/` | `assets/integration-setup.js` | Configuration prerequisites and test results | Public instructions contain no secret values. |
| `/academy/` | `scripts/build_ict_lab.py` | Dashboard, path and resume controls | Open a previously studied module and verify the destination. |
| `/academy/learn/` | `scripts/build_ict_lab.py` | Concept filters followed by grouped cards | Search concept and open same stable ID from canonical and compatibility routes. |
| `/academy/playbooks/` | `scripts/build_ict_lab.py` | Model context, prerequisites and invalidation | Open model then follow its mapped practice link. |
| `/entry-models/` | `scripts/ict_crosswalk.py` | Crosswalk and model detail | Validate all model destinations against manifest anchors. |
| `/academy/practice/` | `ict-lab/practice.js` | Exercise selection, active attempt and review | Resume last committed decision or show empty state. |
| `/academy/podcasts/` | `scripts/build_ict_lab.py` | Episode title, creator and topic | Check exact provider URL and return to series. |
| `/academy/mentors/` | `scripts/ict_official_sources.py` | Creator profile and attributed references | Open a verified source with keyboard. |
| `/academy/videos/` | `scripts/build_ict_lab.py` | Media placement, source and coverage | Preserve timestamp and distinguish discovery from verified videos. |
| `/search/` | `assets/public-search.js` | Search, filters and result groups | No matches shows recovery action. |
| `/status/` | `scripts/build_site.py` | Operational status with timestamp and unknown state | An unreachable service never displays healthy. |
| `/docs/` | `scripts/build_site.py` | Grouped help and valid links | Each index entry resolves without auth. |
| `/sources/` | `scripts/build_site.py` | Source directory or existing forwarding destination | Resolve old URL; preserve related attribution. |
| `/prediction-markets/` | `assets/prediction-markets.js` | Provenance and contract context | Keep source-specific restrictions and empty states. |
| `/legacy/` | `scripts/build_site.py` | Compatibility entry with clear onward navigation | Check fragment navigation, keyboard contrast and focus (#200). |

On mobile, keep the context and primary action above the fold, put secondary filters in a labeled disclosure and scroll large data tables inside a named region. For every row record its real data origin, timestamp, allowed usage, loading indicator, successful empty result and failed-request recovery. Static pages load directly and do not need network skeletons. Apply conditional agriculture coverage whenever its build flag emits that route. For aliases test the onward action, incoming query and fragment. Baseline issues are leads for reproduction, not findings on an untested viewport.

### Full manifest coverage

Each group below inherits the family test above. Exercise lessons by content ID, tutorials by track, market detail by instrument, and compatibility pages by their resolved target. Use `scripts/build_route_manifest.py` and the build output to identify newly emitted or retired routes at implementation time. For account tabs, include overview, journal, watchlists, research, alerts and settings separately even though they share a URL.

**Home** (1)

`/`

**academy** (228)

`/academy/`, `/academy/crosswalk/`, `/academy/learn/`, `/academy/learn/c01/`, `/academy/learn/c02/`, `/academy/learn/c03/`, `/academy/learn/c04/`, `/academy/learn/c05/`, `/academy/learn/c06/`, `/academy/learn/c07/`, `/academy/learn/c08/`, `/academy/learn/c09/`, `/academy/learn/c10/`, `/academy/learn/c11/`, `/academy/learn/c12/`, `/academy/learn/c13/`, `/academy/learn/c14/`, `/academy/learn/c15/`, `/academy/learn/c16/`, `/academy/learn/c17/`, `/academy/learn/c18/`, `/academy/learn/c19/`, `/academy/learn/c20/`, `/academy/learn/c21/`, `/academy/learn/c22/`, `/academy/learn/c23/`, `/academy/learn/c24/`, `/academy/learn/c25/`, `/academy/learn/c26/`, `/academy/learn/c27/`, `/academy/learn/c28/`, `/academy/learn/c29/`, `/academy/learn/c30/`, `/academy/learn/c31/`, `/academy/learn/c32/`, `/academy/learn/c33/`, `/academy/learn/c34/`, `/academy/learn/c35/`, `/academy/learn/c36/`, `/academy/learn/c37/`, `/academy/learn/c38/`, `/academy/learn/c39/`, `/academy/learn/c40/`, `/academy/learn/c41/`, `/academy/learn/c42/`, `/academy/learn/c43/`, `/academy/learn/c44/`, `/academy/learn/c45/`, `/academy/learn/c46/`, `/academy/learn/c47/`, `/academy/learn/c48/`, `/academy/learn/c49/`, `/academy/learn/c50/`, `/academy/learn/c51/`, `/academy/learn/c52/`, `/academy/learn/c53/`, `/academy/learn/c54/`, `/academy/learn/c55/`, `/academy/learn/c56/`, `/academy/mentors/`, `/academy/mentors/m01/`, `/academy/mentors/m02/`, `/academy/mentors/m03/`, `/academy/mentors/m04/`, `/academy/mentors/m05/`, `/academy/mentors/m06/`, `/academy/mentors/m07/`, `/academy/mentors/m08/`, `/academy/mentors/m09/`, `/academy/mentors/m10/`, `/academy/playbooks/`, `/academy/playbooks/p01/`, `/academy/playbooks/p02/`, `/academy/playbooks/p03/`, `/academy/playbooks/p04/`, `/academy/playbooks/p05/`, `/academy/playbooks/p06/`, `/academy/playbooks/p07/`, `/academy/playbooks/p08/`, `/academy/playbooks/p09/`, `/academy/playbooks/p10/`, `/academy/podcasts/`, `/academy/podcasts/-kGVL93XfyE/`, `/academy/podcasts/8OX-mcSHWhg/`, `/academy/podcasts/9j1jttkm4s8/`, `/academy/podcasts/IB-fyWI5j8w/`, `/academy/podcasts/LF1VTFohH0U/`, `/academy/podcasts/PZDWQgtqt2I/`, `/academy/podcasts/UIGZtoGGPH4/`, `/academy/podcasts/dQuHz6Vadow/`, `/academy/podcasts/nY1NaXsFDQM/`, `/academy/podcasts/rxPPBj29kFg/`, `/academy/podcasts/w42kzZb9oYY/`, `/academy/practice/`, `/academy/practice/11/`, `/academy/practice/12/`, `/academy/practice/13/`, `/academy/practice/14/`, `/academy/practice/15/`, `/academy/practice/16/`, `/academy/videos/`, `/academy/videos/-M-RAtxB-bE/`, `/academy/videos/-kGVL93XfyE/`, `/academy/videos/043OW8trIJE/`, `/academy/videos/0OjlQ91TZiU/`, `/academy/videos/0R61Y6Pn74Q/`, `/academy/videos/0rZ8Vfq-xgk/`, `/academy/videos/0s8pp5YaRHk/`, `/academy/videos/1YRs4Z1lMws/`, `/academy/videos/1oco9lesido/`, `/academy/videos/1vsIPazjfGQ/`, `/academy/videos/22XkhpJR5eA/`, `/academy/videos/27S9gjgcSlI/`, `/academy/videos/2CWIbdP1kZw/`, `/academy/videos/2IhNk9wwAM4/`, `/academy/videos/3xgtrXok-xs/`, `/academy/videos/4Uz9WuMh4kQ/`, `/academy/videos/4WCiIyCiBrQ/`, `/academy/videos/4XOHXoputX0/`, `/academy/videos/5aRB_ZY3474/`, `/academy/videos/5rbFskdmEmU/`, `/academy/videos/6SGzWB8X7dI/`, `/academy/videos/75S4vwD4P1U/`, `/academy/videos/79AFFRbQkG0/`, `/academy/videos/8EkwGnZz-Lk/`, `/academy/videos/8OX-mcSHWhg/`, `/academy/videos/9AL41xON3hA/`, `/academy/videos/9OiCH9vhCIA/`, `/academy/videos/9PKJ0U1gl4g/`, `/academy/videos/9j1jttkm4s8/`, `/academy/videos/BMYrtYMisnA/`, `/academy/videos/BYIzvNBH59c/`, `/academy/videos/Bi6D75jHnZM/`, `/academy/videos/Bkt8B3kLATQ/`, `/academy/videos/CAuN4tvLInQ/`, `/academy/videos/CHIK5oBRKiw/`, `/academy/videos/CTS27DsveNs/`, `/academy/videos/C_0Jh7HwCUI/`, `/academy/videos/Cg0-CFJOJvg/`, `/academy/videos/DMUiDBnTYc8/`, `/academy/videos/E0sA_SWIxKM/`, `/academy/videos/FKTBkTzsmUA/`, `/academy/videos/FvOUvQ7odiw/`, `/academy/videos/G8OEsUAoIWE/`, `/academy/videos/Gu7FjYYcKhI/`, `/academy/videos/HTQgH11W37o/`, `/academy/videos/IB-fyWI5j8w/`, `/academy/videos/IPZjNI1B5a0/`, `/academy/videos/Ibw4saRtYMk/`, `/academy/videos/JA0mLNJeytY/`, `/academy/videos/JN_uaDDZ0rc/`, `/academy/videos/KHxQjsITOLo/`, `/academy/videos/KOUJApLiWhY/`, `/academy/videos/LF1VTFohH0U/`, `/academy/videos/LRKtiysz4nA/`, `/academy/videos/LZZAaILYNyI/`, `/academy/videos/MPR0twSaRp4/`, `/academy/videos/MPeeE55rNOw/`, `/academy/videos/MmvC4rsmmcM/`, `/academy/videos/MvD7fQQ0szE/`, `/academy/videos/NUdu1n-ML98/`, `/academy/videos/Njs-eRpeP9Q/`, `/academy/videos/NqSbvqDKML0/`, `/academy/videos/OIS41B24HGM/`, `/academy/videos/PFUe6OKmKuk/`, `/academy/videos/PZDWQgtqt2I/`, `/academy/videos/PePk1V0Q4QQ/`, `/academy/videos/QKc_i90chVg/`, `/academy/videos/QMNL9SMYUR4/`, `/academy/videos/QmGJFxfSHxM/`, `/academy/videos/Sh-bDHWNpsk/`, `/academy/videos/ShlccbF9jUA/`, `/academy/videos/TCFvsZeYvV8/`, `/academy/videos/U8xH2dEgH5A/`, `/academy/videos/UIGZtoGGPH4/`, `/academy/videos/UtdXo9HJHKU/`, `/academy/videos/WKKnlIIkBTk/`, `/academy/videos/Y8DkNYhq0X0/`, `/academy/videos/YESqIoA7Wyg/`, `/academy/videos/YYsfAvz0c3o/`, `/academy/videos/ZVUDpCyvxfQ/`, `/academy/videos/Zm9Q0NDRxoY/`, `/academy/videos/_7oZZ2bhEGU/`, `/academy/videos/_94CPMjWi9E/`, `/academy/videos/_j_youagfes/`, `/academy/videos/bWAKrdIbyoQ/`, `/academy/videos/bbWPoajy2MY/`, `/academy/videos/caaS6_Q7O78/`, `/academy/videos/dQuHz6Vadow/`, `/academy/videos/fHp3JkxFFjU/`, `/academy/videos/g3oDYq4P9ZE/`, `/academy/videos/g8bhZReDK-Q/`, `/academy/videos/iEaMbuFZb24/`, `/academy/videos/iKsIbUblSWM/`, `/academy/videos/iZLXnNiZm_s/`, `/academy/videos/kMtW9YDj3TU/`, `/academy/videos/kNlySn81dmo/`, `/academy/videos/k_CwnW9VnVg/`, `/academy/videos/kmVXVJE08eQ/`, `/academy/videos/lI8QH0zAPYc/`, `/academy/videos/ley5HZs4bUM/`, `/academy/videos/mwmWNCTEYtY/`, `/academy/videos/nI1AMOC1pro/`, `/academy/videos/nQfHZ2DEJ8c/`, `/academy/videos/nY1NaXsFDQM/`, `/academy/videos/oALYX0HCSYw/`, `/academy/videos/oRDC-JMMJns/`, `/academy/videos/pDuYfau3qmI/`, `/academy/videos/plNN9n7nrxc/`, `/academy/videos/q1NmxUTm4n4/`, `/academy/videos/qYdj6ncWNxc/`, `/academy/videos/r3E1WQcx2-c/`, `/academy/videos/rXMVPUZPw4A/`, `/academy/videos/rxPPBj29kFg/`, `/academy/videos/s1gCDuzcukU/`, `/academy/videos/sfRO5LrTgTA/`, `/academy/videos/sgAnVR6RSDg/`, `/academy/videos/tRq1hyGGtl4/`, `/academy/videos/twIPoG2TZ1o/`, `/academy/videos/uDJI2AbyyCs/`, `/academy/videos/vCvRrINpknI/`, `/academy/videos/w42kzZb9oYY/`, `/academy/videos/wrIZ7CAuFCc/`, `/academy/videos/xJMbva8SjzE/`, `/academy/videos/yOPESX2aWkI/`, `/academy/videos/yb3Te7tiGRk/`, `/academy/videos/zq4hz_XiTRE/`, `/academy/videos/zqzf874CJA0/`

**account** (1)

`/account/`

**charts** (1)

`/charts/`

**contract-specs** (1)

`/contract-specs/`

**data-health** (2)

`/data-health/`, `/data-health/integrations/`

**docs** (1)

`/docs/`

**entry-models** (1)

`/entry-models/`

**futures-intelligence** (1)

`/futures-intelligence/`

**ict-futures** (109)

`/ict-futures/`, `/ict-futures/academy/amd-po3.html`, `/ict-futures/academy/asian-range.html`, `/ict-futures/academy/bos.html`, `/ict-futures/academy/bpr.html`, `/ict-futures/academy/breakaway-gap.html`, `/ict-futures/academy/breaker-block.html`, `/ict-futures/academy/bsl.html`, `/ict-futures/academy/cbdr.html`, `/ict-futures/academy/ce.html`, `/ict-futures/academy/choch.html`, `/ict-futures/academy/cisd.html`, `/ict-futures/academy/continuous-contract-mapping.html`, `/ict-futures/academy/contract-specs-and-tick-math.html`, `/ict-futures/academy/dealing-range.html`, `/ict-futures/academy/displacement.html`, `/ict-futures/academy/eqh.html`, `/ict-futures/academy/eql.html`, `/ict-futures/academy/equilibrium.html`, `/ict-futures/academy/event-horizon.html`, `/ict-futures/academy/fib-extensions.html`, `/ict-futures/academy/flout.html`, `/ict-futures/academy/fpfvg.html`, `/ict-futures/academy/futures-expiry-first-notice-and-roll.html`, `/ict-futures/academy/futures-margin-and-position-risk.html`, `/ict-futures/academy/futures-volume-open-interest.html`, `/ict-futures/academy/fvg-continuation-model.html`, `/ict-futures/academy/fvg-ote-confluence-model.html`, `/ict-futures/academy/fvg.html`, `/ict-futures/academy/htf-fvg.html`, `/ict-futures/academy/ict-2022-model.html`, `/ict-futures/academy/ict-macros.html`, `/ict-futures/academy/ifvg-reversal-model.html`, `/ict-futures/academy/ifvg.html`, `/ict-futures/academy/ipda.html`, `/ict-futures/academy/irl-erl.html`, `/ict-futures/academy/judas-swing.html`, `/ict-futures/academy/killzones.html`, `/ict-futures/academy/liquidity-run.html`, `/ict-futures/academy/liquidity-sweep-mss-model.html`, `/ict-futures/academy/liquidity-sweep.html`, `/ict-futures/academy/liquidity-void.html`, `/ict-futures/academy/liquidity.html`, `/ict-futures/academy/listed-futures-market-basics.html`, `/ict-futures/academy/market-maker-buy-model.html`, `/ict-futures/academy/market-maker-sell-model.html`, `/ict-futures/academy/market-structure.html`, `/ict-futures/academy/mean-threshold.html`, `/ict-futures/academy/midnight-open-vs-day-open.html`, `/ict-futures/academy/midnight-open.html`, `/ict-futures/academy/mitigation-block.html`, `/ict-futures/academy/mmxm.html`, `/ict-futures/academy/mss.html`, `/ict-futures/academy/ndog.html`, `/ict-futures/academy/nwog.html`, `/ict-futures/academy/ny-lunch-reversal.html`, `/ict-futures/academy/opening-range-gap.html`, `/ict-futures/academy/opposing-liquidity.html`, `/ict-futures/academy/order-block.html`, `/ict-futures/academy/ote.html`, `/ict-futures/academy/pd-arrays.html`, `/ict-futures/academy/pdh-pdl.html`, `/ict-futures/academy/premium-discount.html`, `/ict-futures/academy/propulsion-block.html`, `/ict-futures/academy/pwh-pwl.html`, `/ict-futures/academy/reclaimed-order-block.html`, `/ict-futures/academy/rejection-block.html`, `/ict-futures/academy/sd-projections.html`, `/ict-futures/academy/session-high-low.html`, `/ict-futures/academy/silver-bullet.html`, `/ict-futures/academy/smt-fx-metals.html`, `/ict-futures/academy/smt-index.html`, `/ict-futures/academy/smt.html`, `/ict-futures/academy/ssl.html`, `/ict-futures/academy/suspension-block.html`, `/ict-futures/academy/swing-high-low.html`, `/ict-futures/academy/time-anchors.html`, `/ict-futures/academy/turtle-soup.html`, `/ict-futures/academy/tutorials/`, `/ict-futures/academy/tutorials/cross-market-smt.html`, `/ict-futures/academy/tutorials/entry-model-replay.html`, `/ict-futures/academy/tutorials/imbalance-lab.html`, `/ict-futures/academy/tutorials/liquidity-ledger.html`, `/ict-futures/academy/tutorials/range-and-arrays.html`, `/ict-futures/academy/tutorials/structure-map.html`, `/ict-futures/academy/tutorials/supplemental-source-audit.html`, `/ict-futures/academy/tutorials/sweep-vs-acceptance.html`, `/ict-futures/academy/tutorials/time-and-session.html`, `/ict-futures/academy/unicorn.html`, `/ict-futures/academy/vacuum-block.html`, `/ict-futures/academy/volume-imbalance.html`, `/ict-futures/academy/weekly-open.html`, `/ict-futures/academy/weekly-profiles.html`, `/ict-futures/bookmarks/`, `/ict-futures/markets/6a.html`, `/ict-futures/markets/6b.html`, `/ict-futures/markets/6c.html`, `/ict-futures/markets/6e.html`, `/ict-futures/markets/6j.html`, `/ict-futures/markets/btc.html`, `/ict-futures/markets/cl.html`, `/ict-futures/markets/dx.html`, `/ict-futures/markets/es.html`, `/ict-futures/markets/gc.html`, `/ict-futures/markets/nq.html`, `/ict-futures/markets/rty.html`, `/ict-futures/markets/si.html`, `/ict-futures/markets/ym.html`, `/ict-futures/markets/zn.html`

**ict-lab** (101)

`/ict-lab/`, `/ict-lab/learn/`, `/ict-lab/learn/c01/`, `/ict-lab/learn/c02/`, `/ict-lab/learn/c03/`, `/ict-lab/learn/c04/`, `/ict-lab/learn/c05/`, `/ict-lab/learn/c06/`, `/ict-lab/learn/c07/`, `/ict-lab/learn/c08/`, `/ict-lab/learn/c09/`, `/ict-lab/learn/c10/`, `/ict-lab/learn/c11/`, `/ict-lab/learn/c12/`, `/ict-lab/learn/c13/`, `/ict-lab/learn/c14/`, `/ict-lab/learn/c15/`, `/ict-lab/learn/c16/`, `/ict-lab/learn/c17/`, `/ict-lab/learn/c18/`, `/ict-lab/learn/c19/`, `/ict-lab/learn/c20/`, `/ict-lab/learn/c21/`, `/ict-lab/learn/c22/`, `/ict-lab/learn/c23/`, `/ict-lab/learn/c24/`, `/ict-lab/learn/c25/`, `/ict-lab/learn/c26/`, `/ict-lab/learn/c27/`, `/ict-lab/learn/c28/`, `/ict-lab/learn/c29/`, `/ict-lab/learn/c30/`, `/ict-lab/learn/c31/`, `/ict-lab/learn/c32/`, `/ict-lab/learn/c33/`, `/ict-lab/learn/c34/`, `/ict-lab/learn/c35/`, `/ict-lab/learn/c36/`, `/ict-lab/learn/c37/`, `/ict-lab/learn/c38/`, `/ict-lab/learn/c39/`, `/ict-lab/learn/c40/`, `/ict-lab/learn/c41/`, `/ict-lab/learn/c42/`, `/ict-lab/learn/c43/`, `/ict-lab/learn/c44/`, `/ict-lab/learn/c45/`, `/ict-lab/learn/c46/`, `/ict-lab/learn/c47/`, `/ict-lab/learn/c48/`, `/ict-lab/learn/c49/`, `/ict-lab/learn/c50/`, `/ict-lab/learn/c51/`, `/ict-lab/learn/c52/`, `/ict-lab/learn/c53/`, `/ict-lab/learn/c54/`, `/ict-lab/learn/c55/`, `/ict-lab/learn/c56/`, `/ict-lab/mentors/`, `/ict-lab/mentors/m01/`, `/ict-lab/mentors/m02/`, `/ict-lab/mentors/m03/`, `/ict-lab/mentors/m04/`, `/ict-lab/mentors/m05/`, `/ict-lab/mentors/m06/`, `/ict-lab/mentors/m07/`, `/ict-lab/mentors/m08/`, `/ict-lab/mentors/m09/`, `/ict-lab/mentors/m10/`, `/ict-lab/playbooks/`, `/ict-lab/playbooks/p01/`, `/ict-lab/playbooks/p02/`, `/ict-lab/playbooks/p03/`, `/ict-lab/playbooks/p04/`, `/ict-lab/playbooks/p05/`, `/ict-lab/playbooks/p06/`, `/ict-lab/playbooks/p07/`, `/ict-lab/playbooks/p08/`, `/ict-lab/playbooks/p09/`, `/ict-lab/playbooks/p10/`, `/ict-lab/podcasts/`, `/ict-lab/podcasts/-kGVL93XfyE/`, `/ict-lab/podcasts/8OX-mcSHWhg/`, `/ict-lab/podcasts/9j1jttkm4s8/`, `/ict-lab/podcasts/IB-fyWI5j8w/`, `/ict-lab/podcasts/LF1VTFohH0U/`, `/ict-lab/podcasts/PZDWQgtqt2I/`, `/ict-lab/podcasts/UIGZtoGGPH4/`, `/ict-lab/podcasts/dQuHz6Vadow/`, `/ict-lab/podcasts/nY1NaXsFDQM/`, `/ict-lab/podcasts/rxPPBj29kFg/`, `/ict-lab/podcasts/w42kzZb9oYY/`, `/ict-lab/practice/`, `/ict-lab/practice/11/`, `/ict-lab/practice/12/`, `/ict-lab/practice/13/`, `/ict-lab/practice/14/`, `/ict-lab/practice/15/`, `/ict-lab/practice/16/`, `/ict-lab/resources/`, `/ict-lab/video-evidence/`

**legacy** (1)

`/legacy/`

**macro** (3)

`/macro/`, `/macro/energy/`, `/macro/global/`

**markets** (2)

`/markets/`, `/markets/crypto/`

**news** (1)

`/news/`

**prediction-markets** (1)

`/prediction-markets/`

**research** (3)

`/research/`, `/research/positioning/`, `/research/reports/`

**risk** (1)

`/risk/`

**search** (1)

`/search/`

**sessions** (1)

`/sessions/`

**sources** (1)

`/sources/`

**status** (1)

`/status/`

**strategy-lab** (1)

`/strategy-lab/`

**tools** (1)

`/tools/`

**volume-open-interest** (1)

`/volume-open-interest/`

## 7. Target UI/UX

| Context | Reading and interaction order |
|---|---|
| Desktop | Page context → primary control → content → provenance. Keep the selected detail adjacent to its controlling list when space permits. |
| Mobile | Stack the same sequence in document order. Put the back action and context before the detail. Reflow controls at 320px and preserve selection across rotation. |

Render one primary action for the current task. Use labeled icons beside compact controls, 16px body text, 16–24px card padding and 8px control spacing. Reuse --os-bg, --os-text, --os-muted and --os-focus; express errors and progress with text plus color. Maintain visible keyboard focus, reduced-motion behavior and a recoverable error state.

## 8. Route mapping

Entry and destination: **/ + all emitted route families**. An arrow marked proposed identifies a new destination. Existing aliases, fragments, query dispatch and canonical tags follow the current manifest. Resolve catalog placeholders to existing IDs before linking. Add navigation at the closest owning section. For private information, guard reads with the active session even when the HTML shell is public.

## 9. Source file mapping

- `scripts/build_site.py` — primary inspection and integration point.
- `scripts/build_public_futures.py` — related implementation or contract to preserve.
- `scripts/build_reports.py` — related implementation or contract to preserve.
- `assets/site-shell.css` — related implementation or contract to preserve.


## 10. Frontend implementation specification

Map every emitted URL to one template, then test every distinct branch including nested tabs; record component, evidence and expected action by route. Derive displayed state from the underlying record or request. Announce asynchronous completion in a status region. Render user input as text. Keep descriptive anchors usable when enhancement fails. For data or verification phases, implement only the status and recovery surfaces required by this contract.

## 11. Backend implementation specification

Use established static build, gateway and account endpoints as applicable. This task introduces no new backend service.

## 12. Database specification

No new database migration belongs to this task. Preserve historical migrations and owner controls. Check dependent schemas read-only wherever this journey displays private data.

## 13. Data and state contracts

Use route manifest, access state, data status, canonical target and navigation group as the review key.

Represent absent, loading, restricted, empty and failed observations distinctly. Retain route and content identity across refresh. Unknown input must leave existing state intact.

## 14. Integration instructions

Start from / + all emitted route families. Build generators and page-specific controllers jointly own the public workspace. account.js owns nested private controls. Verify prerequisites 05, 16, 20, 22, 24 from merged behavior on the base branch. Use the verified source owners above and leave unrelated feature contracts to their assigned phase.

## 15. Step-by-step implementation

1. Check out the latest default branch, record its SHA and reproduce the current journey at the entry point. Capture IDs, URLs, visible actions and existing saved state.
2. Inspect `scripts/build_site.py`, `scripts/build_public_futures.py`, `scripts/build_reports.py`, `assets/site-shell.css`. Confirm applicable dependencies and branch from the verified base.
3. Establish the contract in section 13 and write a focused regression for this condition: Each emitted page has a recorded family, owner and test. Each tab opens populated content or a truthful empty, restricted or error state.
4. Map every emitted URL to one template, then test every distinct branch including nested tabs; record component, evidence and expected action by route.
5. Integrate the actual data path, navigation, responsive layout and failure recovery. Exercise keyboard, narrow viewport and reload.
6. Run section 18 and compare preservation baselines. Repair regressions, update the relevant documentation and submit one focused PR.

## 16. Security and privacy

Escape generated labels and validate external URLs. Preserve CSP, public/private separation, gateway entitlement controls and existing authentication. Use disposable fixtures for testing.

## 17. Performance

Reuse the shared static shell and existing assets; collect before/after timings on the same route and device profile. Avoid duplicate fetches and remove listeners or timers when leaving a view. Disclose field-measurement gaps separately from laboratory evidence.

## 18. Testing commands

From the repository root on the CI Linux runtime:

```sh
npm ci
python3 scripts/build_site.py
python3 -m unittest discover -s tests -v
node --test tests/*.mjs
python3 scripts/validate.py
python3 scripts/audit_internal_links.py
```



Run `python3 scripts/check_clean_artifact.py` and `npm run worker:dry-run` for artifact and bundling verification.


## 19. Acceptance criteria

See the [route inventory and verification evidence](../../TASK-25-UI-COVERAGE.md) for the executable coverage check and known verification limits.

- Each emitted page has a recorded family, owner and test. Each tab opens populated content or a truthful empty, restricted or error state.
- From / + all emitted route families, exercise every requirement in section 6. Record one expected and observed result per requirement, including missing input or unavailable data.
- Verify a 320px phone viewport and a desktop viewport, keyboard-only interaction, reload and back navigation. Capture the applicable evidence with route and commit.
- The phase passes when its specific checks and applicable CI jobs pass and the preservation comparison has no unexplained differences.

## 20. Preservation requirements

Preserve stable concept, playbook, exercise and tutorial IDs; exact video URLs, timestamps, source attribution and deep links; versioned progress, journal, notes and watchlists; existing trade/risk calculations and public provider behavior. Compare both cutover modes where a route is affected. Build generators and page-specific controllers jointly own the public workspace. account.js owns nested private controls.

## 21. Rollback and recovery

Revert the scoped application commit or restore its previous static artifact. Preserve persisted records and legacy readers; retain backups and pending writes. Disable any incompatible new writer, restore access through the prior reader and test the entry point before re-enabling writes. For database changes, retain owner protections and use additive forward repair.

## 22. Completion report

Return base and head SHA, changed paths, entry point, before/after behavior, test commands and exit codes, evidence, preservation differences, unresolved limitations, rollback action and PR URL. Mark untested environments explicitly.

## 23. Embedded autonomous execution prompt

> Work as the implementation owner for WHIZZ444YT/WHIZZ444-YT-OS, task 25, Entire OS tab-by-tab UI/UX upgrade. Read this supplied document in full. Check the latest default branch and dependencies 05, 16, 20, 22, 24. Inspect scripts/build_site.py scripts/build_public_futures.py scripts/build_reports.py assets/site-shell.css, reuse existing behavior and create a dedicated branch. Map every emitted URL to one template, then test every distinct branch including nested tabs; record component, evidence and expected action by route. Implement sections 6–17, including accessible layouts, persistence, offline and error behavior where specified. Verify from / + all emitted route families. Required regression: Each emitted page has a recorded family, owner and test. Each tab opens populated content or a truthful empty, restricted or error state. Preserve educational material, routes, financial calculations and private records. Run the specified tests, resolve defects, audit the diff, update documentation and report evidence. Commit, push and open one focused PR against the default branch for manual merge. Use a closing keyword only for a matching issue fully resolved. If a prerequisite blocks verified behavior, record the specific gap. Deliver working behavior and truthful status for every action.
