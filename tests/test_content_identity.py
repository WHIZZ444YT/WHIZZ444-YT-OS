import json
from pathlib import Path
import subprocess
import sys
from tempfile import TemporaryDirectory
import unittest


SCRIPT = Path(__file__).resolve().parents[1] / "scripts/check_content_identity.py"


class ContentIdentityTest(unittest.TestCase):
    def test_changed_lesson_identity_and_watch_offset_fail_and_restore_passes(self):
        with TemporaryDirectory() as directory:
            root = Path(directory)
            def fixture(name, slug, offset):
                target = root / name
                files = {
                    "route-manifest.json": {"sourceCommit": None, "terminalCutover": False,
                                            "labQuery": {"details": {"learn": {"C01": "/ict-lab/learn/c01/"}}},
                                            "routes": {"/academy/learn/c01/": {"anchors": ["practice"]}}},
                    "ict-futures/data/ict-academy.json": {"learningProgram": {"tutorials": [{"id": "existing"}]}},
                    "academy/search-index.json": {"lessons": [{"id": slug}]},
                }
                for path, value in files.items():
                    file = target / path
                    file.parent.mkdir(parents=True, exist_ok=True)
                    file.write_text(json.dumps(value), encoding="utf-8")
                page = target / "academy/learn/c01/index.html"
                page.parent.mkdir(parents=True, exist_ok=True)
                page.write_text(f'<a href="https://www.youtube.com/watch?v=fixture&amp;t={offset}s">Watch</a>',
                                encoding="utf-8")
                return target
            original = fixture("base", "existing", 120)
            evidence = root / "evidence.json"

            def check(candidate):
                result = subprocess.run([sys.executable, str(SCRIPT), str(original), str(candidate), str(evidence)],
                                        capture_output=True, check=False)
                rows = json.loads(evidence.read_text(encoding="utf-8"))["checks"]
                return result.returncode, {row["routeFamily"] for row in rows if row["outcome"] == "failed"}

            code, failures = check(fixture("candidate", "changed-private-fixture-value", 121))
            self.assertEqual((code, failures), (1, {"lesson-ids", "youtube-route-placements"}))
            self.assertNotIn("changed-private-fixture-value", evidence.read_text(encoding="utf-8"))
            self.assertEqual(check(fixture("candidate", "existing", 120)), (0, set()))
