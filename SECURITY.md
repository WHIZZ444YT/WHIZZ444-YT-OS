# Security policy

## Supported scope

The maintained default branch is the primary source for security fixes. Check the [release checklist](docs/RELEASE-CHECKLIST.md) and deployed revision before assuming a fix is live. No separate long-term support or response-time guarantee is published.

## Reporting a vulnerability

Contact the repository owner privately through an existing verified channel. If GitHub offers private vulnerability reporting on this repository, use that option. Do not publish exploitable details, credentials, private records or unredacted screenshots in public issues.

Include the affected component, route or commit, impact, minimal reproduction with synthetic data, and suggested remediation. Do not test against other users' accounts or production data. Coordinate disclosure after remediation; no fixed response SLA is promised.

## Security requirements

- Never commit API keys, Supabase `service_role`, Builder private keys/PATs, Cloudflare API tokens, Vercel tokens or user exports.
- Keep the Cloudflare Worker CMS proxy allow-listed to known Builder models; validate output and cap result size.
- Keep private user records in Supabase tables with RLS ownership predicates using `auth.uid()`.
- Do not place Supabase elevated keys or private user data in public Builder content or browser code.
- Validate external URLs and use `rel="noopener noreferrer"` on external links.
- Report security issues privately to the repository owner; do not disclose live tokens in issues.

- Keep journal attachments private and enforce ownership in both database and storage policies. Test cross-account denial.
- Restrict credentialed CORS to reviewed origins; authenticate protected ingestion server-side. Provider configuration does not grant public market-data display rights.
- Keep provider credentials in the relevant server-side secret store; rotate exposed credentials promptly and review access logs. Do not place secrets in URLs, browser bundles, screenshots or CI logs.
- Review dependencies, pinned Actions and Worker changes; run applicable [quality checks](.github/workflows/quality.yml) without deploying production services.

See [environment configuration](docs/ENVIRONMENT.md), [architecture](docs/ARCHITECTURE.md) and [contribution rules](CONTRIBUTING.md).

Financial data accuracy issues without a security impact may be reported through ordinary issues with public source evidence.
