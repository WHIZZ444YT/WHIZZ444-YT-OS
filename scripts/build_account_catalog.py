"""Publish the public destinations that the authenticated workspace can link to."""
from urllib.parse import urlencode


def account_catalog(lessons, lab, resources, assignments, assessments):
    result = {}

    def add(kind, key, title, href):
        identity = f"{kind}:{key}"
        if identity in result or not title or not href.startswith("/") or href.startswith("//"):
            raise ValueError(f"Invalid workspace destination: {identity}")
        result[identity] = {"title": title, "href": href}

    def query(path, key, value):
        return f"{path}?{urlencode({key: value})}"

    for item in lessons:
        key = item["id"]
        add("lesson", key, item["name"], f"/ict-futures/academy/{key}.html")
    for collection, kind, section in (("playbooks", "playbook", "playbooks"), ("concepts", "concept", "learn"),
                                      ("practice", "practice", "practice")):
        for item in lab[collection]:
            key = str(item["id"]).lower()
            add(kind, key, item["title"], f"/academy/{section}/{key}/")
    for item in resources:
        if item["url"] and item["kind"] not in {"discovery", "docs", "mentor"}:
            add("video", item["key"], item["title"], query("/academy/videos/", "resource", item["key"]))
    for item in assignments:
        add("assignment", item["id"], item["title"], query("/academy/assignments/", "assignment", item["id"]))
    for item in assessments:
        add("assessment", item["id"], item["title"], query("/academy/assessments/", "set", item["id"]))
    return result
