"""Compare generated Academy and Account surfaces between cutover modes."""
import argparse
from collections import Counter, defaultdict
import json
from pathlib import Path
import sys
from urllib.parse import urlsplit

from build_route_manifest import RouteHtml
from build_site import public_navigation_groups
from check_release_parity import compare


class EmittedPage(RouteHtml):
    def __init__(self):
        super().__init__()
        self.canonicals = []
        self.links = []
        self.ids = Counter()

    def handle_starttag(self, tag, attrs):
        super().handle_starttag(tag, attrs)
        values = dict(attrs)
        if values.get("id"):
            self.ids[values["id"]] += 1
        if tag == "link" and "canonical" in (values.get("rel") or "").lower().split():
            self.canonicals.append(values.get("href"))
        if tag == "a" and values.get("href"):
            self.links.append(values["href"])


def read_json(directory, path):
    return json.loads((directory / path).read_text(encoding="utf-8"))


def emitted_page(directory, route):
    path = directory / route.lstrip("/")
    parser = EmittedPage()
    parser.feed((path / "index.html" if route.endswith("/") else path).read_text(encoding="utf-8"))
    parser.close()
    return parser


def educational_ids(directory, manifest):
    academy = read_json(directory, "ict-futures/data/ict-academy.json")
    index = read_json(directory, "academy/search-index.json")
    groups = {
        "Academy concepts": Counter(row["id"] for row in index["lessons"]),
        "Academy tracks": Counter(row["id"] for row in academy["tracks"]),
        "Academy tutorials": Counter(row["id"] for row in academy["learningProgram"]["tutorials"]),
        "Academy video pages": Counter(
            route.split("/")[-2] for route in manifest["routes"]
            if route.startswith("/academy/videos/") and route.count("/") == 4
        ),
    }
    for view, targets in manifest["labQuery"]["details"].items():
        groups[f"ICT Lab {view}"] = Counter(targets.keys())
    return groups


def content_ids_by_route(directory, manifest):
    by_route = defaultdict(list)
    for view, targets in manifest["labQuery"]["details"].items():
        for content_id, route in targets.items():
            for path in (route, route.replace("/ict-lab/", "/academy/", 1)):
                by_route[path].append(f"ICT Lab {view}/{content_id}")
    for lesson in read_json(directory, "academy/search-index.json")["lessons"]:
        by_route[urlsplit(lesson["url"]).path].append(f"Academy concept/{lesson['id']}")
    academy = read_json(directory, "ict-futures/data/ict-academy.json")
    for tutorial in academy["learningProgram"]["tutorials"]:
        content_id = tutorial["id"]
        by_route[f"/ict-futures/academy/tutorials/{content_id}.html"].append(f"Academy tutorial/{content_id}")
    for route in manifest["routes"]:
        if route.startswith("/academy/videos/") and route.count("/") == 4:
            by_route[route].append(f"Academy video/{route.split('/')[-2]}")
    return by_route


def route_family(route):
    if route.startswith("/ict-futures/academy/"):
        return "Canonical lessons and tutorials", "scripts/build_academy.py"
    if route.startswith(("/academy/", "/ict-lab/")) and route != "/academy/crosswalk/":
        return "Academy and ICT Lab", "scripts/build_ict_lab.py"
    if route == "/account/":
        return "Account", "scripts/build_site.py"
    return "Shared navigation and compatibility", "scripts/build_site.py"


def audit(standard_dir, cutover_dir, *, include_inventory=False):
    standard = read_json(standard_dir, "route-manifest.json")
    cutover = read_json(cutover_dir, "route-manifest.json")
    result = compare(standard, cutover)
    start, end = educational_ids(standard_dir, standard), educational_ids(cutover_dir, cutover)
    result["educationalIds"] = {
        name: {
            "standardCount": len(start.get(name, {})),
            "cutoverCount": len(end.get(name, {})),
            "removed": sorted(start.get(name, {}).keys() - end.get(name, {}).keys()),
            "added": sorted(end.get(name, {}).keys() - start.get(name, {}).keys()),
            "duplicates": sorted({
                key for group in (start, end) for key, count in group.get(name, {}).items() if count > 1
            }),
        }
        for name in sorted(start.keys() | end.keys())
    }
    public_destinations = {path for _, links in public_navigation_groups() for _, path in links}
    surface_routes = {
        route for route in standard["routes"]
        if route.startswith(("/academy/", "/ict-lab/", "/ict-futures/academy/"))
    } | public_destinations | {"/account/", "/search/", "/ict-futures/", "/ict-futures/bookmarks/"}
    result["surfaceRoutesCompared"] = len(surface_routes)
    result["publicNavigationDestinations"] = len(public_destinations)
    result["canonicalChanges"] = {}
    result["emittedLinkChanges"] = {}
    result["duplicateAnchorRoutes"] = {}
    result["canonicalAliases"] = 0
    if include_inventory:
        content_ids = content_ids_by_route(standard_dir, standard)
        result["routeInventory"] = {}
    for route in sorted(surface_routes):
        before = emitted_page(standard_dir, route)
        after = emitted_page(cutover_dir, route)
        if before.canonicals != after.canonicals:
            result["canonicalChanges"][route] = [before.canonicals, after.canonicals]
        if set(before.links) != set(after.links):
            result["emittedLinkChanges"][route] = {
                "removed": sorted(set(before.links) - set(after.links)),
                "added": sorted(set(after.links) - set(before.links)),
            }
        duplicates = sorted({key for page in (before, after) for key, count in page.ids.items() if count > 1})
        if duplicates:
            result["duplicateAnchorRoutes"][route] = duplicates
        if any(urlsplit(url).path != route for url in before.canonicals if url):
            result["canonicalAliases"] += 1
        if include_inventory:
            family, generator = route_family(route)
            result["routeInventory"][route] = {
                "family": family,
                "generator": generator,
                "access": "Public shell, authenticated records" if route == "/account/" else "Public",
                "contentIds": sorted(content_ids[route]),
                "standard": {"canonicals": before.canonicals, **standard["routes"][route]},
                "cutover": {"canonicals": after.canonicals, **cutover["routes"][route]},
            }
    return result


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("standard", type=Path)
    parser.add_argument("cutover", type=Path)
    parser.add_argument("--inventory", action="store_true", help="include route-level inventory")
    arguments = parser.parse_args()
    try:
        print(json.dumps(audit(arguments.standard, arguments.cutover, include_inventory=arguments.inventory), indent=2))
    except (OSError, KeyError, ValueError) as exc:
        sys.exit(f"Academy and Account audit failed: {exc}")
