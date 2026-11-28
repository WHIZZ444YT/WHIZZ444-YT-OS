# YouTube and Academy

Documents in-site playback using the curated ICT catalog.

[Documentation index](README.md)

## Player, curation and fallback

The existing [Academy builder](../../scripts/build_academy.py) validates IDs, channels, lesson mapping, segment start/end, language, permissions and fallback. Preserve those records and stable lesson IDs. Load the [official YouTube iframe](https://developers.google.com/youtube/iframe_api_reference) on click, with accessible play/pause, seek, volume, video and playlist navigation. Use responsive layout and keyboard controls. Keep topics, titles, playlists and search scoped to the vetted catalog. Creator-disabled, region-restricted or unavailable clips have an official watch fallback without discarding lesson context.

Use [official channel Atom discovery](https://developers.google.com/youtube/data/guides/push_notifications) to stage recent uploads for curator review. Basic playback requires no Data API key. Preserve branding, creator embedding policies, privacy controls and permission checks; do not extract or rehost media. [Embedding help](https://support.google.com/youtube/answer/171780)

## Limitations and verification status

Runtime embed support is video- and region-specific. Research baseline is 28 November 2026 (IST).

## Related documents

[Non-API data sources](07-non-api-data-sources.md) · [Website integration map](17-website-integration-map.md) · [Security, licensing and compliance](19-security-licensing-compliance.md)
