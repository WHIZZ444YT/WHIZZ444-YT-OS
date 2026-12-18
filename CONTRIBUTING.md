# Contributing

Thanks for improving Finance Intelligence OS.

## Source additions
- Prefer official exchange, regulator, issuer, central-bank and statistical-agency links for primary facts.
- Include a concise description of what the source covers; do not imply that a link provides real-time data unless the provider documents that.
- Identify free/public, freemium, paid, API-key or license requirements where known.
- Mark legal/jurisdiction status conservatively and link the primary rule or provider's eligibility policy.
- Do not add stolen credential dumps, hacked databases, doxxing materials or instructions for bypassing legal/platform restrictions.

## Design consistency

Read the [mandatory Collective Design System v1.0](DESIGN.md) and [repository agent instructions](AGENTS.md) before frontend work. Preserve the visual baseline, require explicit maintainer approval for redesigns, run the design contract test and both-theme responsive checks, and record screenshots and any approved exceptions in the PR.

## Code changes
- Keep the core page dependency-light and resilient when external providers fail.
- Use textContent or safe DOM construction for external/untrusted article titles; do not inject feed HTML.
- Make network operations user-triggered where practical, use timeouts, label cache/freshness, and never fabricate quotes/headlines.
- Never commit API secrets, private notes, exported workspace backups or personal data.
- Run the applicable quality gates below before submitting.

## Forecasting and signals
Avoid guaranteed direction claims. Any scenario or signal must distinguish original source facts, inference, uncertainty, horizon and invalidation conditions.

## Development and review workflow

1. Start from the latest default branch and create a focused branch such as `docs/topic` or `fix/topic`.
2. Inspect existing issues and pull requests to avoid overlapping work.
3. Edit canonical sources, not generated `dist/` files. Preserve lesson IDs, exact video timestamps and compatibility routes.
4. Use small descriptive commits, for example `docs(api): clarify provider availability`.
5. Open a pull request with the problem, changes, evidence, tests actually run and remaining limitations. Leave merge and deployment to the maintainer.

## Local quality gates

From the repository root with Python 3 and Node.js:

```sh
python3 scripts/build_site.py
python3 -m unittest discover -s tests -v
node --test tests/*.mjs
python3 scripts/validate.py
python3 scripts/audit_internal_links.py
python3 scripts/check_clean_artifact.py
python3 scripts/check_ict_watch_urls.py
```

For shell or routing changes, verify both cutover modes and relevant browser checks described in the [quality workflow](.github/workflows/quality.yml). For Worker changes use `npm ci` followed by `npm run worker:dry-run` in an appropriate environment; do not deploy during review. Report skipped or blocked tests explicitly.

## Documentation and licensing

Distinguish source implementation, configuration, verified production behavior and planned work. Use official source references, record relevant dates and data entitlements, and keep historical reports identifiable. Label illustrative charts and avoid implying endorsement from third-party educators.

The [MIT license](LICENSE) covers project code; external datasets, widgets, video resources and trademarks remain subject to their own terms. See [security reporting](SECURITY.md) for private disclosure.
