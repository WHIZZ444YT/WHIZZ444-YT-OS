"""Protect exact resource placements and unavailable action handling."""
from html import unescape
from pathlib import Path
import sys
import unittest

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))

from build_resource_library import card, source_url


class ResourceLibraryTests(unittest.TestCase):
    def test_direct_discovery_and_unavailable_types(self):
        direct = "https://www.youtube.com/watch?v=PePk1V0Q4QQ&t=21s"
        search = "https://www.youtube.com/results?search_query=ICT+market+structure"
        self.assertEqual(source_url(direct), direct)
        self.assertEqual(source_url(search, discovery=True), search)
        self.assertFalse(source_url(search))
        self.assertFalse(source_url(direct, discovery=True))
        for bad in ("", None, "javascript:alert(1)", "//example.com", "https://name@www.youtube.com/watch?v=x"):
            self.assertFalse(source_url(bad))
        html = card({
            "key": "fixture", "kind": "podcast", "creator": "Publisher", "title": "<Study>",
            "summary": "Source review", "url": "", "state": "Unavailable · source URL missing",
            "level": None, "checked": None, "duration": None, "offset": None, "format": "Clip",
            "evidence": "Catalog fixture", "related": (),
        })
        self.assertIn("&lt;Study&gt;", html)
        self.assertIn("Unavailable · source URL missing", html)
        self.assertNotIn("data-resource-open", html)
        self.assertNotIn('href=""', html)

    def test_exact_catalog_placement_and_redirect(self):
        root = ROOT / "dist"
        catalog = unescape((root / "academy/videos/index.html").read_text(encoding="utf-8"))
        library = catalog.split('id="resource-library"', 1)[1].split('<nav aria-label="Resource sections"', 1)[0]
        exact = "https://www.youtube.com/watch?v=PePk1V0Q4QQ&t=21s"
        self.assertIn(f'href="{exact}"', library)
        self.assertIn("<dd>0:21</dd>", library)
        self.assertIn('data-resource-kind="discovery"', library)
        self.assertIn("/ict-futures/academy/market-structure.html", library)
        alias = (root / "ict-lab/resources/index.html").read_text(encoding="utf-8")
        self.assertIn('rel="canonical" href="/academy/videos/"', alias)
        self.assertIn("location.search + location.hash", alias)
        for group in ("podcasts", "mentors"):
            entry = (root / f"academy/{group}/index.html").read_text(encoding="utf-8")
            self.assertIn('id="resource-library"', entry)
            self.assertIn('href="/academy/videos/#resource-library"', entry)
