"""Render the Academy roadmap without copying curriculum records."""
from html import escape

from ict_editorial import ROADMAP, validate_roadmap

ROADMAP_URL = "/academy/roadmap/"


def build_roadmap(dist, source, academy, tracks, tutorials, link, json_script):
    catalog = {}

    def record(key, title, href, *, progress=None, duration=None, level=None):
        if key in catalog:
            raise ValueError(f"Duplicate roadmap content ID {key}")
        catalog[key] = dict(id=key, title=title, href=href, progress=progress, duration=duration, level=level)

    for item in academy:
        key = item["id"]
        record(f"lesson-{key}", item["name"], f"/ict-futures/academy/{key}.html",
               progress={"id": key, "version": item.get("curriculum", {}).get("contentVersion", 2)})
    for item in tutorials:
        key = item["id"]
        record(f"tutorial-{key}", item["title"], f"/ict-futures/academy/tutorials/{key}.html",
               progress={"id": f"tutorial-{key}", "version": item.get("contentVersion", 2)},
               duration=item.get("duration"), level=item.get("level"))
    for group, section in (("concepts", "learn"), ("playbooks", "playbooks"), ("practice", "practice")):
        for item in source[group]:
            key = str(item["id"]).lower()
            record(f"{section}-{key}", item["title"], f"/academy/{section}/{key}/")

    track_index = {row["id"]: row for row in tracks}
    module_index = {row["id"]: row for row in source["modules"]}
    paths = []
    for key, title, level, prerequisites, summary, track_ids, modules, plays, labs, guides, days in ROADMAP:
        items = []
        for track in track_ids:
            if track not in track_index:
                raise ValueError(f"Roadmap path {key}: missing track {track}")
            items.extend(f"lesson-{slug}" for slug in track_index[track]["sequence"])
        items.extend(f"tutorial-{slug}" for slug in guides)
        for module in modules:
            if module not in module_index:
                raise ValueError(f"Roadmap path {key}: missing Lab module {module}")
            items.extend(f"learn-{slug.lower()}" for slug in module_index[module]["concepts"])
        items.extend(f"playbooks-{slug.lower()}" for slug in plays)
        items.extend(f"practice-{lab}" for lab in labs)
        paths.append(dict(id=key, title=title, level=level, prerequisites=prerequisites, summary=summary,
                          items=[{"id": item} for item in items], days=days))
    validate_roadmap(paths, catalog)
    titles = {path["id"]: path["title"] for path in paths}
    menu = "".join(f'<li>{link(path["title"], "#" + path["id"])}</li>' for path in paths)
    sections, plan = [], []
    start_day = 1
    for path in paths:
        key = path["id"]
        entries = [catalog[item["id"]] for item in path["items"]]
        for entry in entries:
            target = dist / entry["href"].lstrip("/")
            if entry["href"].endswith("/"):
                target /= "index.html"
            if not target.is_file():
                raise ValueError(f'Roadmap path {key}: missing route {entry["id"]} {entry["href"]}')
        prerequisites = ", ".join(link(titles[id], "#" + id) for id in path["prerequisites"])
        if not prerequisites:
            prerequisites = "Start here at your own pace."
        rows = []
        for i, entry in enumerate(entries):
            tracked = entry["progress"]
            label = "Progress unavailable" if tracked else "Optional resource"
            data = f' data-roadmap-item="{escape(entry["id"], quote=True)}"'
            level = escape(entry["level"] or path["level"])
            duration = f' · {escape(entry["duration"])} (catalog estimate)' if entry["duration"] else ""
            neighbors = []
            if i:
                neighbors.append(link("Previous lesson", entries[i - 1]["href"]))
            if i + 1 < len(entries):
                neighbors.append(link("Next lesson", entries[i + 1]["href"]))
            rows.append(f'<li{data}><div>{link(entry["title"], entry["href"])}'
                        f'<p>{level}{duration} · <span data-roadmap-evidence>{label}</span></p></div>'
                        f'<div class="roadmap-neighbors">{" ".join(neighbors)}</div></li>')
        sections.append(
            f'<section class="content-section os-component-card roadmap-path" id="{key}" tabindex="-1" data-roadmap-path>'
            f'<h2>{escape(path["title"])}</h2><p>{escape(path["summary"])}</p>'
            f'<p><strong>Recommended prerequisites</strong> {prerequisites}</p>'
            f'<a class="primary-button" data-roadmap-current href="{entries[0]["href"]}">Open first lesson</a>'
            '<p data-roadmap-position>Progress unavailable</p>'
            f'<ol class="roadmap-sequence">{"".join(rows)}</ol>'
            '<p><a href="#roadmap-paths">Back to paths</a></p></section>'
        )
        end_day = start_day + path["days"] - 1
        plan.append(f'<li>Days {start_day}–{end_day} · {link(path["title"], "#" + key)}</li>')
        start_day = end_day + 1
    if start_day != 31:
        raise ValueError("Optional roadmap study plan must span 30 days")
    payload = {entry["id"]: entry["progress"] for entry in catalog.values() if entry["progress"]}
    return (
        '<div class="academy-roadmap" data-roadmap>'
        '<nav class="content-section os-component-card" id="roadmap-paths" tabindex="-1" aria-label="Roadmap paths">'
        '<p><a href="/academy/">Back to Academy</a></p><h2>Choose a path</h2>'
        f'<ol class="roadmap-paths">{menu}</ol><p><a href="#study-plan">Study plan and goals</a></p></nav>'
        '<div class="roadmap-detail">'
        '<p data-roadmap-status role="status">Progress unavailable. You can browse every path.</p>'
        + "".join(sections) +
        '<section class="content-section os-component-card" id="study-plan" tabindex="-1"><h2>Study plan and revision</h2>'
        '<p>Study at your own pace or use the optional 30-day plan. Treat each block as a focus area and carry unfinished work forward.</p>'
        f'<details><summary>Open the 30-day study plan</summary><ol>{"".join(plan)}</ol></details>'
        '<h3>Revision schedule</h3><ul><li>Review missed checks the next day.</li>'
        '<li>Revisit the same idea from a new chart after one week.</li>'
        '<li>At the end of the month, retry any checks that still need work.</li></ul>'
        '<h3>Daily and weekly goals</h3><p>Suggested starting goals are one learning activity per study day and three per week.</p>'
        '<form data-roadmap-goals hidden><label>Activities per study day <input name="daily" type="number" min="1" max="20" required></label>'
        '<label>Activities per week <input name="weekly" type="number" min="1" max="140" required></label>'
        '<button type="submit">Save study goals</button><p data-roadmap-goal-status role="status"></p></form></section>'
        '<script type="application/json" data-roadmap-catalog>' + json_script(payload) + '</script></div></div>'
    )
