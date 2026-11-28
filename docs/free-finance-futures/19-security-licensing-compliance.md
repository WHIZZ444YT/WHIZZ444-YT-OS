# Security, licensing and compliance

Documents protection, access rights and privacy controls.

[Documentation index](README.md)

## Access and distribution controls

- No external signup is needed for the baseline anonymous datasets. Automate bounded fixture/smoke requests and register proven source metadata in the existing registry first.
- Begin with optional BLS, BEA and EIA official registration if the user approves the rollout. Complete only steps permitted by the provider. Human actions include account consent, CAPTCHA, verification or OTP, and any legal acceptance. Require confirmed ₹0, no payment instrument and no auto-billing before activation. FRED requires a separate series approval.
- Build/client: SITE_URL, PUBLIC_SUPABASE_URL, PUBLIC_SUPABASE_ANON_KEY (the current override expects the publishable key), PUBLIC_FINANCE_OS_API_BASE. Worker public config: SUPABASE_URL and ALLOWED_ORIGINS. Preserve current Worker SNAPSHOTS binding.
- Worker-only secrets: BLS_API_KEY, BEA_API_KEY, EIA_API_KEY, FRED_API_KEY and INGEST_TOKEN. Keep SUPABASE_SECRET_KEY current and legacy SUPABASE_SERVICE_ROLE_KEY only where already relied on. Continue optional BUILDER_PUBLIC_API_KEY and BUILDER_PAT according to code. Never create crypto trade credentials. A proposed CFTC_APP_TOKEN is optional and needs a corresponding code change.
- Test with sanitized errors, no credentials in URLs printed to telemetry, no credential values in static builds, per-environment credentials, explicit rotation/disable path and status booleans in Data Health. [Repository env example](https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/blob/main/.env.example)

Review each dataset and deployment by geography, venue, audience, fetch/display/cache/persist/export rights, retention and expiry. Fail closed even for cached market data when entitlement ends. Use existing RLS and authenticate writes; CORS guards browser origins and never replaces authorization. Keep exact allowlisted origins, scoped frame CSP, request limits, schema checks, retry/backoff and sanitization. Store approved public records separately from user data. Require human review for uncertain redistribution, press imagery, article text, YouTube privacy/branding and signup/consent. [Existing delivery security record](../free-api-integration/delivery/23-SECURITY-AND-DATA-COMPLIANCE.md) · [CME licensing](https://www.cmegroup.com/market-data/files/information-license-agreement.pdf)

## Publication gates

Before exposing a field record its permission for public audience and geography, preservation period, exact source, cache/export rules and expiry. Enforce the decision before publishing JSON, widget fields, persisted history and downloads. Simulate absence, expiry and withdrawal against warm caches. Require scoped CORS, correct CSP, response/request limits, upstream host allowlists and redacted errors. Test anonymous unauthenticated writes and user A versus user B records in a disposable environment. Use no crypto venue login for public data; use exact provider geography decisions, not workarounds. Capture source approval and owner decision separately from technical reachability.

## Limitations and verification status

Human review is required when permissions are uncertain. Research baseline is 28 November 2026 (IST).

## Related documents

[Free API key providers](06-free-api-key-providers.md) · [Traditional futures data](08-traditional-futures-data.md) · [Crypto futures data](09-crypto-futures-data.md)
