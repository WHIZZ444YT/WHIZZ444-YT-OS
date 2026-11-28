# Free API key providers

Explains how to evaluate and configure optional publisher keys.

[Documentation index](README.md)

## Optional publisher credentials

| Provider | When required | Setup and budget |
|---|---|---|
| BLS v2 | Longer history or more series than the v1 request budget supports | Official registration. The FAQ documents v1/v2 quotas of 25/500 queries per day, 25/50 series and 10/20 years per request. Send the registration key only from the Worker. |
| BEA | Stable scheduled GDP/PCE observations | Official API registration. Guide specifies 100 requests/minute plus volume/error limits. Make one bounded release-aligned request per needed dataset. |
| EIA | Energy API v2 with explicit series, dates and pagination | Official free registration form. Prefer bulk/public files when adequate. Current applicable throttle, form and effective limits should be confirmed in the registration and smoke steps. |
| FRED | An approved series or vintage requirement with no suitable publisher alternative | Official account and API key. Reuse rights are series-specific. Generic FRED CSV convenience does not change series terms. |
| Socrata token | Optional for a shared or throttled anonymous CFTC budget | First verify account terms, server header and the specific dataset. Keep anonymous fallback if available for the same dataset. |
| CoinGecko Demo | Optional breadth/reference spot view | Verify current account form, credit card, quotas, attribution and website-use terms before approval. Crypto aggregates do not substitute for venue perpetuals. |

Official forms and documentation support the listed free-access routes. Billing/card and account verification should be logged from the actual signup flow before creating any new account. Secrets belong in the Worker; use tagged test requests with sanitized output. [BLS FAQ](https://www.bls.gov/developers/api_FAQs.htm) · [BEA registration](https://apps.bea.gov/API/signup/) · [EIA registration](https://www.eia.gov/opendata/register.php) · [FRED terms](https://fred.stlouisfed.org/docs/api/terms_of_use.html) · [CoinGecko API pricing](https://www.coingecko.com/en/api/pricing)

## Secure setup and smoke

Map BLS v2 to BLS_API_KEY, BEA to BEA_API_KEY, EIA to EIA_API_KEY and FRED to FRED_API_KEY according to the [environment example](../../.env.example). Use official registration and generate keys in an authenticated session after owner consent. Confirm card and auto-billing state in the live form. Configure optional keys through Cloudflare Worker secrets in the intended environment. Smoke-test one bounded series, confirm timestamps and allowed display, and record success or typed failure in Data Health. Treat a proposed CFTC_APP_TOKEN as a future configuration change. Supabase server credentials and INGEST_TOKEN are existing application credentials outside this provider-key shortlist.

## Activation runbook

| Key | Official workflow | Bounded activation fixture / output |
|---|---|---|
| BLS_API_KEY | Complete BLS registration, obtain registration key, use v2 registrationkey in POST body | One CPI series and bounded year range. Validate Results.series[].data before Macro can show it. Anonymous v1 remains an independent baseline. |
| BEA_API_KEY | Register through BEA, obtain API user ID, apply in server-side BEA requests | One NIPA GDP/PCE series using settings already in economic-providers.js. Confirm unit, frequency and revision fields. |
| EIA_API_KEY | Register through EIA Open Data and obtain key; apply to the existing v2 connector | One approved EIA inventory or WTI reference series. EIA release calendar works independently of credentials. |
| FRED_API_KEY | Create approved FRED account and API key; authorize each series | One allowlisted series; verify display grant and unit/vintage policy. Missing approval remains reference-only. |

For each key, verify the live signup form’s cost, card and billing terms and record the decision without secrets. In an authorized target Worker, use interactive `npx wrangler secret put <NAME> --config cloudflare/wrangler.toml`. Use disposable test secrets for preview. Run the existing read-only health checks before any protected ingestion. Never pass secrets to browser configuration or include them in command output, screenshots, logs or a PR. Verify missing key, invalid key, 429, good sample, secret rotation and disabled fallback. Ship approval checks with the implementation.

## Limitations and verification status

Signup, card and automatic billing conditions must be verified before activation. Research baseline is 28 November 2026 (IST).

## Related documents

[No-key public APIs](05-no-key-public-apis.md) · [Security, licensing and compliance](19-security-licensing-compliance.md) · [Testing and acceptance](22-testing-and-acceptance.md)
