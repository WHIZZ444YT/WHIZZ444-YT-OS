import json
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))
from build_academy_assignments import assignment_catalog, assignments_page


class AssignmentCatalogTests(unittest.TestCase):
    def test_loads_existing_deliverables_and_separates_worked_material(self):
        read = lambda path: json.loads((ROOT / path).read_text(encoding="utf8"))
        academy = read("ict-futures/data/ict-academy.json")
        lab = read("ict-lab/catalog.json")
        rows, examples = assignment_catalog(academy, lab)
        self.assertEqual(len(rows), 111)
        titles = {row["id"]: row for row in rows}
        for tutorial in academy["learningProgram"]["tutorials"]:
            row = titles["tutorial:" + tutorial["id"]]
            self.assertEqual(row["steps"], tutorial["steps"])
            self.assertEqual(row["deliverable"], tutorial["deliverable"])
        ifvg = titles["lesson:ifvg"]
        self.assertTrue(ifvg["hasExample"])
        self.assertIn(ifvg["version"], examples)
        self.assertNotIn(examples[ifvg["version"]], assignments_page(rows, json.dumps))
