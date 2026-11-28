# YouTube and Academy

Documents in-site playback using the curated ICT catalog.

[Documentation index](README.md)

## Player, curation and fallback

The existing [Academy builder](../../scripts/build_academy.py) validates IDs, channels, lesson mapping, segment start/end, language, permissions and fallback. Preserve those records and stable lesson IDs. Load the [official YouTube iframe](https://developers.google.com/youtube/iframe_api_reference) on click, with accessible play/pause, seek, volume, video and playlist navigation. Use responsive layout and keyboard controls. Keep topics, titles, playlists and search scoped to the vetted catalog. Creator-disabled, region-restricted or unavailable clips have an official watch fallback without discarding lesson context.

Use [official channel Atom discovery](https://developers.google.com/youtube/data/guides/push_notifications) to stage recent uploads for curator review. Basic playback requires no Data API key. Preserve branding, creator embedding policies, privacy controls and permission checks; do not extract or rehost media. [Embedding help](https://support.google.com/youtube/answer/171780)

## Implementation from curated record to playback

1. Extend scripts/build_academy.py and the existing assets/academy-learning.js; align the ICT Lab path with its existing builder when the same approved catalog is present. Use validated videoId (11 URL-safe characters), title, channel, lesson/category, verified embedding status, language, and optional start/end. Keep lesson IDs and timestamps.
2. Render a responsive, focusable player placeholder in the lesson. Load the official iframe after the Watch action using https://www.youtube.com/embed/VIDEO_ID with enablejsapi=1, exact origin and the approved start offset if using the JS controls. Use the approved privacy mode and CSP frame/script hosts in target hosting configuration, with no broad wildcard. Preserve player branding and a compatible referrer policy.
3. Implement in-page playlist/lesson selection, play/pause, seek, volume and visible keyboard focus. Keep an accessible status for loading/error and check server/build escaping. Use local catalog search. Atom discovery is opt-in and results need curation before playback.
4. Test 320px and desktop, exact chapter offsets, keyboard navigation, player resize, blocked embeds (101/150) and missing client identity/referrer (153). On blocked playback explain the status and offer the official watch link as fallback. Normal playback, search and navigation remain inside /academy/ or the matching /ict-lab/ lesson.

## Limitations and verification status

Runtime embed support is video- and region-specific. Research baseline is 28 November 2026 (IST).

## Related documents

[Non-API data sources](07-non-api-data-sources.md) · [Website integration map](17-website-integration-map.md) · [Security, licensing and compliance](19-security-licensing-compliance.md)
