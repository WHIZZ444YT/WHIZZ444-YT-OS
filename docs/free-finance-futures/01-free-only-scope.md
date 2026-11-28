# Free-only scope

Defines the constraints for choosing providers and infrastructure.

[Documentation index](README.md)

## Admission rules

The target is ₹0 additional subscription cost. Use free public data and open-source software within applicable licenses, and keep existing platform plans where eligible. Exclude mandatory paid APIs, exchange subscriptions, trials that convert to paid plans, cards and automatic billing. Confirm a free plan before enabling it.

| Access class | Project treatment |
|---|---|
| Anonymous API | Prefer bounded publisher endpoints for eligible data. |
| Free account | Accept an official signup only with owner authorization and documented zero cost. |
| Free key | Keep optional keys server-side; confirm limits and applicable reuse terms. |
| Public file | Prefer official bulk archives and documented publisher downloads. |
| Hosted embed | Use the official player or widget with source branding and applicable privacy controls. |
| Restricted service | Gate exact allowed rights; mark paid-only or unapproved datasets as EXCLUDED FROM FREE STACK. |

Vercel Hobby is personal and non-commercial. Evaluate Cloudflare Pages Free for commercial static hosting, with Cloudflare Workers/KV, Supabase and GitHub remaining within free-plan allowances. See the [existing integration blueprint](../free-api-integration/README.md) and [Vercel Hobby](https://vercel.com/docs/plans/hobby).

## Approval outcome and visible fallback

Approve each dataset for a specific audience, geography and use. Anonymous sources may be technically ready while public redistribution remains unapproved. Optional key sources need verified no-card and no-billing access before activation. If an input fails a gate, build the corresponding in-site fallback or reference-only state and verify it in preview. Preserve publisher attribution for all visible data. The product has no requirement to subscribe, buy credentials or redirect visitors away for ordinary viewing.

## Limitations and verification status

Each access class needs separate reuse and billing verification. Research baseline is 28 November 2026 (IST).

## Related documents

[Executive summary](00-executive-summary.md) · [Security, licensing and compliance](19-security-licensing-compliance.md) · [Free-tier limits and capacity](20-free-tier-limits-and-capacity.md)
