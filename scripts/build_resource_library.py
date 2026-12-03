"""Compile searchable Academy source cards from existing placements."""
from hashlib import sha256
import re
from html import escape
from urllib.parse import parse_qs, urlsplit

from ict_gap_register import verification
from ict_official_sources import OFFICIAL_SERIES

LIBRARY = "/academy/videos/#resource-library"
ASSETS = ('<link rel="stylesheet" href="/assets/academy-resource-library.css">'
          '<script type="module" src="/assets/academy-resource-library.mjs"></script>')
TYPES = {
    "official": "Official ICT lessons", "concept": "Concept tutorials", "playbook": "Playbook tutorials",
    "model": "Entry Model tutorials", "chart": "Practical chart examples", "podcast": "Podcasts",
    "mentor": "Mentors", "docs": "Educational documentation", "discovery": "Discovery searches",
}


def source_url(value, *, discovery=False):
    if not isinstance(value, str) or any(c.isspace() for c in value):
        return ""
    try:
        parts = urlsplit(value)
        if not parts.scheme and re.match(r"^/(?:[a-z0-9][a-z0-9/_.-]*)(?:#[a-z0-9-]+)?$", value):
            return "" if discovery else value
        if parts.scheme != "https" or not parts.hostname or parts.username or parts.password or parts.port:
            return ""
        search = parts.hostname in {"youtube.com", "www.youtube.com", "m.youtube.com"} and parts.path == "/results"
        if discovery:
            return value if search and parse_qs(parts.query).get("search_query") else ""
        return "" if search else value
    except ValueError:
        return ""


def time_label(seconds):
    if not isinstance(seconds, int) or isinstance(seconds, bool) or seconds < 0:
        return ""
    hours, rest = divmod(seconds, 3600)
    minutes, seconds = divmod(rest, 60)
    return f"{hours}:{minutes:02}:{seconds:02}" if hours else f"{minutes}:{seconds:02}"


def compile_resources(source, crosswalk, mentor_topics):
    rows = {}

    def add(kind, identity, placement, title, creator, url="", *, summary="", related=(), seconds=None,
            checked="", duration=None, level="", evidence="", state="", format_name=""):
        url = source_url(url, discovery=kind == "discovery")
        key = sha256(repr((kind, identity, placement, url, seconds)).encode()).hexdigest()[:32]
        rows[key] = {
            "key": key, "kind": kind, "title": title, "creator": creator or "Creator unconfirmed", "url": url,
            "summary": summary, "related": tuple(dict.fromkeys(related)), "offset": time_label(seconds),
            "checked": checked, "duration": time_label(duration) if duration else "", "level": level,
            "evidence": evidence, "state": state if url else "Unavailable · source URL missing",
            "format": format_name,
        }

    def lessons(ids):
        return tuple(
            (crosswalk.lab[key]["title"], f'/academy/{"playbooks" if key.startswith("P") else "learn"}/{key.lower()}/')
            for key in ids
        )

    def lab_video(kind, placement, ref, related, summary="", format_name="", title=""):
        record = source["videos"][ref["id"]]
        checked = record.get("linkCheckedAt") or ""
        add(kind, ref["id"], placement, title or record.get("publishedTitle") or ref["label"],
            record.get("uploader"), ref.get("url"), summary=ref.get("explanation") or summary,
            related=related, seconds=ref.get("seconds"), checked=checked, duration=record.get("durationSeconds"),
            evidence=" · ".join(filter(None, (record.get("role"), record.get("language"), verification(record),
                                                record.get("chapterStatus") if ref.get("seconds") is not None else ""))),
            state=record.get("availability") or ("Watch link recorded" if checked else "Link supplied · verification pending"),
            format_name=format_name)

    for episode in source["podcasts"]:
        key = episode["id"]
        related = ((episode["title"], f"/academy/podcasts/{key}/"), *lessons(episode["related"]))
        for ref in episode["sources"]:
            lab_video("podcast", key, ref, related, episode["summary"], episode["type"], episode["title"])
    for mentor in source["mentors"]:
        key = mentor["id"]
        related = ((f'{mentor["name"]} profile', f"/academy/mentors/{key.lower()}/"), *lessons(mentor_topics[key]))
        add("mentor", key, key, mentor["name"], mentor["name"], mentor.get("channel"), summary=mentor["summary"],
            related=related, state="Catalogued creator channel", evidence="Creator profile in the ICT Lab catalogue")
    for group, kind in (("concepts", "concept"), ("playbooks", "playbook"), ("practice", "chart"), ("charter", "official")):
        for item in source[group]:
            key = item["id"]
            if group in {"concepts", "playbooks"}:
                related = lessons((key, *item.get("concepts", [])))
            elif group == "practice":
                related = ((item["title"], f"/academy/practice/{key}/"),)
            else:
                related = (("Original Charter lectures", "/academy/playbooks/#charter-lectures"),)
            for ref in item["sources"]:
                lab_video(kind, key, ref, related, item.get("summary") or item.get("definition") or item.get("description", ""))
    for group in source["academySources"]:
        for slug in group["lessons"]:
            item = crosswalk.academy[slug]
            kind = "model" if item["category"] == "Entry Models" else "concept"
            for ref in group["sources"]:
                lab_video(kind, slug, ref, ((item["name"], f"/ict-futures/academy/{slug}.html"),),
                          item["definition"])
    for slug, item in crosswalk.academy.items():
        curriculum = item.get("curriculum", {})
        kind = "model" if item["category"] == "Entry Models" else "concept"
        related = ((item["name"], f"/ict-futures/academy/{slug}.html"),)
        checked_records = crosswalk.verified[slug]
        for ref in checked_records:
            href = ref["url"]
            timestamp = parse_qs(urlsplit(href).query).get("t", [""])[0]
            timestamp = timestamp.removesuffix("s")
            add(kind, ref["videoId"], slug, ref["title"], ref.get("channelName"), href,
                summary=ref.get("sourceNote") or item["definition"], related=related,
                seconds=int(timestamp) if timestamp.isascii() and timestamp.isdecimal() else None,
                checked=ref.get("verifiedAt"), duration=ref.get("durationSeconds"), level=item.get("level"),
                evidence=ref.get("sourceClass", "").replace("_", " "), state="Verified Academy mapping")
        fallback = curriculum.get("topicDiscoveryUrl")
        if not checked_records and fallback:
            add("discovery", slug, slug, f'Discover sources for {item["name"]}', "YouTube topic search", fallback,
                summary="Search for candidates to review before use.", related=related, level=item.get("level"),
                evidence="Search results can change", state="Discovery search · verification pending")
    for title, summary, href in OFFICIAL_SERIES:
        add("official", title, "series", title, "The Inner Circle Trader", href, summary=summary,
            evidence="Original ICT series link", state="Catalogued source",
            related=(("Academy playbooks", "/academy/playbooks/"),))
    for key, title, href, summary in (
        ("roadmap", "ICT learning roadmap", "/academy/roadmap/", "Follow the Academy curriculum by topic."),
        ("crosswalk", "Academy and Lab crosswalk", "/academy/crosswalk/", "Compare catalog relationships and sources."),
        ("tutorial", "Replay an Entry Model Without Hindsight", "/ict-futures/academy/tutorials/entry-model-replay.html",
         "Use an annotated chart workflow to record conditions before replay."),
    ):
        add("docs", key, key, title, "Finance Intelligence OS", href, summary=summary,
            evidence="Academy educational documentation", state="Available")
    return list(rows.values())


def card(row):
    q = lambda key: escape(str(row[key] or ""), quote=True)
    kind = row["kind"]
    action = ""
    if row["url"]:
        label = "Search YouTube" if kind == "discovery" else ("Open source" if kind in {"docs", "mentor"} else "Watch or open source")
        action = (f'<a data-resource-open href="{q("url")}" target="_blank" rel="noopener noreferrer">'
                  f'{label}<span class="sr-only"> · {q("title")}</span></a>')
    fields = (
        ("Difficulty", row["level"] or "Not recorded"), ("Source check date", row["checked"] or "Not recorded"),
        ("Duration", row["duration"] or "Not recorded"), ("Chapter offset", row["offset"]),
        ("Format", row["format"]),
    )
    detail = "".join(f"<dt>{name}</dt><dd>{escape(value)}</dd>" for name, value in fields if value)
    related = "".join(f'<li><a href="{escape(href, quote=True)}">{escape(title)}</a></li>'
                      for title, href in row["related"])
    bookmark = ('<button type="button" data-resource-bookmark hidden aria-pressed="false">Bookmark</button>'
                if kind != "discovery" else "")
    return (f'<article data-resource-card="{q("key")}" data-resource-kind="{q("kind")}" '
            f'data-resource-creator="{q("creator")}" data-resource-format="{q("format")}">'
            f'<h3>{q("title")}</h3><p>{q("creator")} · {TYPES[kind]}</p><p>{q("summary")}</p>'
            f'<p data-resource-availability>{q("state")}</p><dl>{detail}</dl>'
            f'<p>{q("evidence")}</p><div class="resource-actions">{action}{bookmark}</div>'
            + (f'<p>Related lessons and guides</p><ul>{related}</ul>' if related else "") + '</article>')


def resource_library(rows, group=""):
    selected = [row for row in rows if not group or row["kind"] == group]
    kind_options = "".join(f'<option value="{key}">{label}</option>' for key, label in TYPES.items()
                           if any(row["kind"] == key for row in selected))
    creator_options = "".join(f'<option>{escape(name)}</option>'
                              for name in sorted({row["creator"] for row in selected}, key=str.casefold))
    formats = sorted({row["format"] for row in selected if row["format"]})
    format_control = ('<div><label for="resource-format">Format</label><select id="resource-format" name="format"><option value="">All formats</option>'
                      + "".join(f'<option>{escape(name)}</option>' for name in formats) + '</select></div>') if formats else ""
    direct = "".join(card(row) for row in selected if row["kind"] != "discovery")
    discovery = "".join(card(row) for row in selected if row["kind"] == "discovery")
    return ('<section id="resource-library" class="resource-library" data-resource-library>'
            '<h2>Resource library</h2><p>Filter catalogued sources by type or creator.</p>'
            + (f'<p><a href="{LIBRARY}">Browse the complete resource library</a></p>' if group else
               '<p><a href="/academy/podcasts/">Podcasts</a> · <a href="/academy/mentors/">Mentors</a></p>')
            + '<form hidden><div><label for="resource-term">Search resources</label><input id="resource-term" name="term" type="search"></div>'
            f'<div><label for="resource-creator">Creator</label><select id="resource-creator" name="creator"><option value="">All creators</option>{creator_options}</select></div>'
            f'<div><label for="resource-kind">Resource type</label><select id="resource-kind" name="kind"><option value="">All types</option>{kind_options}</select></div>'
            f'{format_control}<div><label for="resource-collection">Collection</label><select id="resource-collection" name="collection"><option value="">All resources</option>'
            '<option value="saved">Saved resources</option><option value="recent">Recently opened</option>'
            '</select></div><button type="reset">Clear filters</button></form>'
            '<p data-resource-results role="status"></p><p data-resource-status role="status"></p>'
            '<button type="button" data-resource-retry hidden>Retry device storage</button>'
            '<div data-resource-conflict hidden><p data-resource-comparison></p>'
            '<button type="button" data-resource-current>Use saved state</button>'
            '<button type="button" data-resource-mine>Keep my change</button></div>'
            f'<div data-resource-direct class="resource-grid">{direct}</div>'
            + (f'<section data-resource-discovery><h3>Discovery searches</h3>'
               f'<div class="resource-grid">{discovery}</div></section>' if discovery else "")
            + '<button type="button" data-resource-more hidden>Show more resources</button></section>')
