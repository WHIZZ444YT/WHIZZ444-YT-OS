"""Preserve public model routes and render study context before practice."""
import json
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DIST = ROOT / "dist"


class ModelStudyTests(unittest.TestCase):
    def test_legacy_routes_and_chart_fallback(self):
        routes = json.loads((DIST / "route-manifest.json").read_text(encoding="utf-8"))["routes"]
        catalog = json.loads((ROOT / "ict-lab/catalog.json").read_text(encoding="utf-8"))
        academy = json.loads((ROOT / "ict-futures/data/ict-academy.json").read_text(encoding="utf-8"))
        index = (DIST / "entry-models/index.html").read_text(encoding="utf-8")
        for item in catalog["playbooks"]:
            key = item["id"].lower()
            for family in ("academy", "ict-lab"):
                with self.subTest(key=key, family=family):
                    path = f"{family}/playbooks/{key}/"
                    self.assertIn("/" + path, routes)
                    self.assertTrue((DIST / path / "index.html").is_file())
            page = (DIST / f"academy/playbooks/{key}/index.html").read_text(encoding="utf-8")
            for marker in ("preconditions", "invalidation", "example"):
                self.assertLess(page.index(f"data-model-{marker}"), page.index("data-model-practice"))
            self.assertIn(f'data-model-record="{item["id"]}"', page)
            for source in item["sources"]:
                self.assertIn(source["url"].replace("&", "&amp;"), page)
        for item in academy["concepts"]:
            if item["category"] != "Entry Models":
                continue
            key = item["id"]
            path = f"ict-futures/academy/{key}.html"
            with self.subTest(key=key):
                self.assertIn("/" + path, routes)
                self.assertTrue((DIST / path).is_file())
                self.assertIn(f'href="/{path}"', index)
                self.assertIn(f'id="model-{key}"', index)
        fallback = index.split('id="model-fvg-continuation-model"', 1)[1].split('data-model-practice', 1)[0]
        self.assertIn("data-model-chart-unavailable", fallback)
        for value in ("continuation idea in which an impulsive move",
                      "The Inner Circle Trader · official source portal",
                      "/ict-futures/academy/fvg-continuation-model.html"):
            self.assertIn(value, fallback)
        self.assertLess(fallback.index("data-model-preconditions"), fallback.index("data-model-example"))
        self.assertLess(fallback.index("data-model-invalidation"), fallback.index("data-model-example"))
