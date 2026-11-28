# Risks and open questions

Records unresolved issues and the evidence needed to close them.

[Documentation index](README.md)

## Gaps and resolution evidence

This file provides the 20-part handoff. Existing production readiness is the first decision. Repository source was inspected through individual files because shell Git networking failed. Read-only direct probes confirmed the New York Fed JSON endpoint and were inconclusive for the alpha manifest, Data Health, World Bank, CFTC PRE and sampled exchange time endpoints. Full checkout/build/tests, a pinned exhaustive route/call-site audit, exact provider signup/card checks, exchange geography and redistribution approvals, actual deployment quotas and current DB/Worker parity still require confirming evidence. No application files, infrastructure, accounts or deployments were modified.



| Open issue | Evidence needed |
|---|---|
| Frontend canonical vs alpha | Live manifest and required response headers at exact release SHA |
| Worker and DB | Candidate SHA/version, status/CORS and linked migration/RLS proof |
| Provider rollout | Confirm actual retrieval, publisher dates, limits and degraded behavior |
| CME and crypto | Verify exact distribution scope, terms and geography per field/interface |
| COT cadence | Confirm actual release schedule and transition week results |
| Free hosting | Actual usage, plan eligibility, no-card confirmations and rollback |
| Owner approvals | Plan gating, activation, secrets and precise public usage grants |

Review the [repository production acceptance record](../free-api-integration/delivery/27-FINAL-ACCEPTANCE-CHECKLIST.md).

## Behavior while a gate is open

Show reference or unavailable state for CME raw data; opt out of a crypto venue until allowed; retain official news even when GDELT is degraded; preserve unlabeled calendar forecast/impact as empty; show not-configured for optional provider keys; use permitted in-site playback with official fallback for blocked clips. Track affected page, exact grant or technical evidence required, responsible reviewer and how to disable the slice. Re-evaluate provider terms, rate limits and verified date in the release PR.

## Limitations and verification status

Unresolved items remain open until the listed evidence is recorded. Research baseline is 28 November 2026 (IST).

## Related documents

[Repository audit](02-repository-audit.md) · [Security, licensing and compliance](19-security-licensing-compliance.md) · [Testing and acceptance](22-testing-and-acceptance.md)
