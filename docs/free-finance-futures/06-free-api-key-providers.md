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

## Limitations and verification status

Signup, card and automatic billing conditions must be verified before activation. Research baseline is 28 November 2026 (IST).

## Related documents

[No-key public APIs](05-no-key-public-apis.md) · [Security, licensing and compliance](19-security-licensing-compliance.md) · [Testing and acceptance](22-testing-and-acceptance.md)
