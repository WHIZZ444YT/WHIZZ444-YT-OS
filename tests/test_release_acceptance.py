from copy import deepcopy
import json
from pathlib import Path
import subprocess
import sys
from tempfile import TemporaryDirectory
import unittest

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
from check_release_acceptance import GATES, evaluate


class ReleaseAcceptanceTest(unittest.TestCase):
    def setUp(self):
        sha = "a" * 40
        self.record = {"schemaVersion": 1, "sourceCommit": sha, "environments": {}}
        for environment, gates in GATES.items():
            self.record["environments"][environment] = {
                gate: {"status": "passed", "result": "Observed the expected result",
                       "sourceCommit": sha, "reviewer": "Test reviewer", "observedAt": "2026-12-04T09:00:00Z",
                       "evidence": f"https://example.com/{environment}/{gate}"}
                for gate in gates
            }
        for name in ("staging", "production"):
            self.record["environments"][name]["artifact"].update(
                frontendOrigin=f"https://{name}.example.com", manifestSha256="f" * 64,
                buildFlags={"ICT_TERMINAL_CUTOVER": 0},
            )
        self.record["environments"]["production"]["migration_parity"]["migrationRevision"] = "20261204120000"

    def test_complete_revision_bound_record_passes(self):
        self.assertEqual(set(evaluate(self.record).values()), {"passed"})

    def test_strict_cli_requires_evidence_for_the_built_revision(self):
        checker = Path(__file__).resolve().parents[1] / "scripts" / "check_release_acceptance.py"
        with TemporaryDirectory() as directory:
            root = Path(directory)
            (root / "dist").mkdir()
            record = root / "acceptance.json"
            manifest = root / "dist" / "route-manifest.json"
            record.write_text(json.dumps(self.record), encoding="utf-8")

            def run(*flags):
                return subprocess.run([sys.executable, str(checker), str(record), *flags],
                                      cwd=root, capture_output=True, text=True)

            self.assertEqual(run().returncode, 0)
            manifest.write_text(json.dumps({"sourceCommit": "b" * 40}), encoding="utf-8")
            stale = run("--require-ready")
            self.assertEqual(stale.returncode, 2, stale.stdout)
            self.assertIn("candidate artifact revision", stale.stderr)
            self.assertEqual(run().returncode, 0)

            manifest.unlink()
            self.assertEqual(run("--require-ready").returncode, 2)
            manifest.write_text(json.dumps({"sourceCommit": self.record["sourceCommit"]}), encoding="utf-8")
            matching = run("--require-ready")
            self.assertEqual(matching.returncode, 0, matching.stderr)
            self.assertTrue(json.loads(matching.stdout)["ready"])

    def test_checked_in_record_has_all_mandatory_gates(self):
        path = Path(__file__).resolve().parents[1] / "docs" / "release-acceptance.json"
        statuses = evaluate(json.loads(path.read_text(encoding="utf-8")))
        self.assertEqual(len(statuses), sum(map(len, GATES.values())))

    def test_missing_prerequisites_block_affected_journeys(self):
        for environment, gate, affected in (
            ("candidate", "release_parity", "staging.artifact"),
            ("staging", "isolation", "staging.public_journeys"),
            ("staging", "owner_sessions", "staging.private_journeys"),
            ("production", "authorization", "production.artifact"),
            ("production", "migration_parity", "production.private_journeys"),
        ):
            with self.subTest(gate=gate):
                record = deepcopy(self.record)
                record["environments"][environment][gate] = {"status": "blocked", "result": "Missing evidence"}
                self.assertEqual(evaluate(record)[affected], "blocked")

    def test_missing_link_mismatched_revision_and_missing_gate_are_invalid(self):
        for field, value, message in (("evidence", "", "evidence link"),
                                      ("sourceCommit", "b" * 40, "SHA mismatch")):
            with self.subTest(field=field):
                record = deepcopy(self.record)
                record["environments"]["staging"]["artifact"][field] = value
                with self.assertRaisesRegex(ValueError, message):
                    evaluate(record)
        del self.record["environments"]["production"]["public_journeys"]
        with self.assertRaisesRegex(ValueError, "mandatory gates"):
            evaluate(self.record)

    def test_reused_staging_artifact_cannot_sign_off_production(self):
        environments = self.record["environments"]
        environments["production"]["artifact"] = deepcopy(environments["staging"]["artifact"])
        with self.assertRaisesRegex(ValueError, "distinct frontend hosts"):
            evaluate(self.record)
