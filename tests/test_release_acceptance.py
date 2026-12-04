from copy import deepcopy
import json
from pathlib import Path
import sys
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
