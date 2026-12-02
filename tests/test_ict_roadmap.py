import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))

from ict_editorial import validate_roadmap


def path(id, prerequisites=(), item="lesson-first"):
    return {"id": id, "prerequisites": prerequisites, "items": [{"id": item}]}


class RoadmapValidation(unittest.TestCase):
    def test_dangling_prerequisite_identifies_owner_and_target(self):
        with self.assertRaisesRegex(ValueError, "foundations: missing prerequisite missing-path"):
            validate_roadmap([path("foundations", ("missing-path",))], {"lesson-first": {}})

    def test_cycle_lists_the_full_prerequisite_chain(self):
        values = [path("first", ("second",)), path("second", ("third",)), path("third", ("first",))]
        with self.assertRaisesRegex(ValueError, "first -> second -> third -> first"):
            validate_roadmap(values, {"lesson-first": {}})

    def test_missing_content_has_path_and_content_id(self):
        with self.assertRaisesRegex(ValueError, "foundations: missing content removed-lesson"):
            validate_roadmap([path("foundations", item="removed-lesson")], {"lesson-first": {}})

    def test_valid_forward_reference(self):
        validate_roadmap([path("practice", ("first",)), path("first")], {"lesson-first": {}})
