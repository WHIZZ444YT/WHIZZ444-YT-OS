"""Compare generated learning identities and exact media placements across builds."""
from collections import Counter
import argparse
from hashlib import sha256
from html.parser import HTMLParser
import json
from pathlib import Path
from urllib.parse import urlsplit


def read_json(path):
    return json.loads(path.read_text(encoding="utf-8"))


class MediaLinks(HTMLParser):
    def __init__(self):
        super().__init__()
        self.links = []

    def handle_starttag(self, tag, attrs):
        if tag != "a":
            return
        href = dict(attrs).get("href") or ""
        if urlsplit(href).hostname in {"youtube.com", "www.youtube.com", "m.youtube.com", "youtu.be"}:
            self.links.append(href)


def snapshot(root):
    manifest = read_json(root / "route-manifest.json")
    academy = read_json(root / "ict-futures/data/ict-academy.json")
    lesson_index = read_json(root / "academy/search-index.json")
    groups = {
        "lesson-ids": [entry["id"] for entry in lesson_index["lessons"]],
        "tutorial-ids": [entry["id"] for entry in academy["learningProgram"]["tutorials"]],
    }
    for name, entries in manifest["labQuery"]["details"].items():
        groups[f"lab-{name}-ids-and-links"] = list(entries.items())
    education = ("/academy/", "/ict-lab/", "/ict-futures/academy/", "/entry-models/")
    anchors, matches = [], []
    for route, metadata in manifest["routes"].items():
        if not route.startswith(education):
            continue
        file = root / route.lstrip("/")
        if route.endswith("/"):
            file /= "index.html"
        anchors.extend((route, anchor) for anchor in metadata["anchors"])
        parser = MediaLinks()
        parser.feed(file.read_text(encoding="utf-8"))
        parser.close()
        matches.extend((route, link) for link in parser.links)
    groups["education-routes"] = [route for route in manifest["routes"] if route.startswith(education)]
    groups["education-anchors"] = anchors
    groups["youtube-route-placements"] = matches
    return {name: Counter(json.dumps(item, ensure_ascii=False, separators=(",", ":")) for item in values)
            for name, values in groups.items()}


def compare(expected, actual):
    rows = []
    for family in sorted(expected.keys() | actual.keys()):
        before, after = expected.get(family, Counter()), actual.get(family, Counter())
        removed, added = before - after, after - before
        rows.append({
            "routeFamily": family, "role": "public", "viewport": "not-applicable",
            "outcome": "failed" if removed or added else "passed",
            "expected": before.total(), "observed": after.total(),
            "removed": removed.total(), "added": added.total(),
            "removedFingerprints": fingerprints(removed), "addedFingerprints": fingerprints(added),
        })
    return rows


def fingerprints(values):
    return sorted(sha256(value.encode("utf-8")).hexdigest() for value in values)[:20]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("baseline", type=Path)
    parser.add_argument("candidate", type=Path)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    try:
        manifest = read_json(args.candidate / "route-manifest.json")
        baseline = read_json(args.baseline / "route-manifest.json")
        data = {"commit": manifest["sourceCommit"], "baselineCommit": baseline["sourceCommit"],
                "cutover": manifest["terminalCutover"], "checks": compare(snapshot(args.baseline), snapshot(args.candidate))}
    except (KeyError, OSError, ValueError) as error:
        data = {"checks": [{"routeFamily": "build-artifact", "role": "public", "viewport": "not-applicable",
                            "outcome": "failed", "errorKind": type(error).__name__}]}
    args.output.write_text(json.dumps(data, indent=2) + "\n", encoding="utf-8")
    failures = [row["routeFamily"] for row in data["checks"] if row["outcome"] == "failed"]
    if failures:
        print("Content identity failed: " + ", ".join(failures))
        return 1
    print(f'Content identity passed: {len(data["checks"])} groups')
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
