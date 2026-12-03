import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
from build_academy import verified_lesson_videos
from academy_video_checkpoints import editorial_segment


class AcademyVideoVerificationTests(unittest.TestCase):
    def test_checkpoint_uses_editorial_offsets_and_leaves_missing_offset_empty(self):
        self.assertEqual(editorial_segment({"url": "https://youtu.be/abcdefghijk"}, "fixture"), (None, None))
        self.assertEqual(editorial_segment({"url": "https://youtu.be/abcdefghijk?t=25s"}, "fixture"), (25, None))
        self.assertEqual(editorial_segment({
            "url": "https://youtu.be/abcdefghijk?t=25s",
            "segments": {"fixture": {"startSeconds": 25, "endSeconds": 75}},
        }, "fixture"), (25, 75))

    def test_checkpoint_handles_null_optional_segment_metadata(self):
        for segments in (None, {"fixture": None}):
            with self.subTest(segments=segments):
                self.assertEqual(editorial_segment({
                    "url": "https://youtu.be/abcdefghijk?t=25s",
                    "segments": segments,
                }, "fixture"), (25, None))
                self.assertEqual(editorial_segment({
                    "url": "https://youtu.be/abcdefghijk",
                    "segments": segments,
                }, "fixture"), (None, None))

    def test_verified_watch_link_requires_exact_video_identity(self):
        video = {
            "resourceId": "fixture", "videoId": "abcdefghijk", "title": "Fixture",
            "channelId": "fixture-channel", "channelName": "Fixture channel",
            "sourceClass": "official_ict", "conceptIds": ["lesson"], "language": "en",
            "verificationStatus": "verified", "verifiedAt": "2026-11-01",
            "lastLinkCheck": "2026-11-02", "verifiedBy": "fixture",
            "linkStatus": "embed_disabled", "embedStatus": "disabled",
            "embedPermission": "not_allowed", "fallbackLinkStatus": "available",
        }
        cases = {
            "https://www.youtube.com/watch?v=abcdefghijk&t=25s": True,
            "https://youtu.be/abcdefghijk?t=25": True,
            "http://www.youtube.com/watch?v=abcdefghijk": False,
            "https://www.youtube.com/watch?v=abcdefghijk&v=zzzzzzzzzzz": False,
            "https://www.youtube.com/results?next=youtube.com/watch?v=abcdefghijk": False,
            "https://youtu.be/abcdefghijk/extra": False,
        }
        for url, expected in cases.items():
            with self.subTest(url=url):
                lesson = {"id": "lesson", "curriculum": {"videoResources": [{**video, "url": url}]}}
                self.assertEqual(bool(verified_lesson_videos(lesson)), expected)
