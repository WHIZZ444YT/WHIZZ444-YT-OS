import json
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))
from build_academy_assessments import assessment_catalog, assessment_question


class AcademyAssessmentCatalogTests(unittest.TestCase):
    def test_published_sets_reuse_all_lesson_questions(self):
        academy = json.loads((ROOT / "ict-futures/data/ict-academy.json").read_text(encoding="utf8"))
        catalog = assessment_catalog(academy)
        questions = catalog["questions"]
        existing = {q["id"] for lesson in academy["concepts"] for q in lesson["curriculum"]["knowledgeChecks"]}
        self.assertEqual(len(existing), 246)
        self.assertLessEqual(existing, questions.keys())
        self.assertEqual(len([row for row in catalog["sets"] if row["group"] == "Concept checks"]), 82)
        self.assertEqual(len([row for row in catalog["sets"] if row["group"] == "Module assessments"]), 10)
        self.assertEqual(len([row for row in catalog["sets"] if row["group"] == "Weekly reviews"]), 4)
        self.assertEqual({q["type"] for q in questions.values()}, {"single", "boolean", "scenario", "multiple", "chart", "open"})

    def test_option_ids_follow_identity_through_reordering(self):
        lesson = {"id": "fixture", "name": "Fixture", "curriculum": {"contentVersion": 2}}
        before = assessment_question("fixture-q", lesson, "Question", ["First", "Second"], [0], "Explanation")
        after = assessment_question("fixture-q", lesson, "Question", ["Second", "First"], [1], "Explanation")
        self.assertEqual(before["correct"], after["correct"])
        self.assertEqual(before["options"], list(reversed(after["options"])))
