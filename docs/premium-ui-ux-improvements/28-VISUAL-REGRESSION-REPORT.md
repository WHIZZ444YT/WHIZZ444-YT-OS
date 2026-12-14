# Vercel preview verification

The preview for PR #352 at 2e4cc4c returned the Nasdaq-100 E-mini link after entering NQ and pressing Enter. The unavailable news panel displayed Refresh snapshot guidance and a Data Health link. The preview gateway was unavailable. No provider recovery was verified.

## Search position in CSS pixels

Both themes produced the same measured offsets at 800px height. Document width stayed within the viewport on all 36 checks.

| Width | Production top | Preview top |
| --- | --- | --- |
| 320 | 1053 | 457 |
| 360, 375 | 973 | 405 |
| 390 | 925 | 357 |
| 430 | 900 | 332 |
| 599, 600 | Unmeasured | 307 |
| 601 | Unmeasured | 390 |
| 768 | 643 | 261 |
| 849, 850 | 618 | 236 |
| 851 | 723 | 397 |
| 1024 | 652 | 270 |
| 1280, 1366, 1440 | 508 | 246 |
| 1920, 2560 | 483 | 221 |

## Follow-up

The build contract requires the original news prefix including punctuation. The follow-up restores it without returning raw diagnostics. Recheck the unavailable message and run the full Quality workflow before release. Mobile emulation does not establish physical-device or screen-reader acceptance.
