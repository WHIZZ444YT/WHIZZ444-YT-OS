"""Validate a one-template-per-route UI inventory and emit review evidence."""
import argparse
from collections import Counter
from html.parser import HTMLParser
import json
from pathlib import Path
import re
from urllib.parse import urlsplit


# Match the emitted path exactly. Explicit rows sit beside parameterized detail templates.
RULES = """
/|Overview|assets/overview-dashboard.js|Gateway snapshots|Open the leading destination and read timestamps and unavailable provider states
/futures-intelligence/|Futures Desk|assets/futures-intelligence.js|Contract catalog and gateway|Switch contract, exercise the Daily Brief and read selected context
/markets/|Markets|assets/market-profiles.js|Contract catalog|Filter instruments and follow the selected profile
/markets/crypto/|Crypto research|scripts/build_site.py|Public provider links and gateway|Read source and availability before opening an instrument
/charts/|Charts|assets/public-charts.js|Chart provider and local data|Switch symbol and verify the fallback when the widget is blocked
/contract-specs/|Contract specifications|scripts/build_site.py|Reviewed exchange catalog|Read verified fields and open official contract support
/sessions/|Sessions and Calendar|assets/sessions-page.js|Publisher calendars and exchange session rules|Switch timezone and inspect dated events and unavailable feeds
/news/|News|assets/news-page.js|Gateway and packaged news snapshot|Filter and distinguish unavailable from a successful empty list
/research/|Research|scripts/build_site.py|Repository links and source notes|Open the named research destination
/research/reports/|Reports|scripts/build_reports.py|Official publisher directory and scoped Apple metadata|Filter publishers and check Apple availability and EDGAR fallback
/research/positioning/|Positioning|assets/cot-page.js|CFTC reports|Switch report variants and read source-labelled market rows
/macro/|Macro|assets/macro-page.js|Official economic observations|Switch metric and read unit, source and unavailable values
/macro/energy/|Energy|assets/energy-page.js|EIA observations|Switch series and inspect dates and units
/macro/global/|Global Macro|assets/global-macro.js|Official national and international releases|Switch country and read source and missing data
/macro/agriculture/|Agriculture|scripts/build_site.py|Official agricultural references|Open the named reference with the agriculture build flag
/volume-open-interest/|Volume and open interest|assets/volume-open-interest.js|Exchange and CFTC data|Compare volume and open interest without converting missing values to zero
/strategy-lab/|Strategy Lab|assets/strategy-lab.js|Local inputs and versioned backtest|Run fixed input and inspect results or validation feedback
/risk/|Risk and prop firms|assets/risk-calculator.js|Contract catalog and reviewed firm rules|Exercise invalid sizing input and inspect dated rules
/account/|Private Account|assets/account.js|Verified owner records and device data|Exercise sign-in and the owner-scoped workspace tabs
/data-health/|Data Health|assets/data-health.js|Gateway provider registry|Read source status, freshness and unavailability
/data-health/integrations/|Integration Setup|assets/integration-setup.js|Published configuration guidance|Read setup prerequisites and documented failure recovery
/academy/|Academy overview|scripts/build_ict_lab.py|Reviewed catalog and owner progress|Resume a tracked lesson or open the curriculum
/academy/(?:learn|playbooks|practice|podcasts|mentors|videos)/|Academy collection|scripts/build_ict_lab.py|Reviewed educational catalog|Filter or select an item and retain its content ID
/academy/learn/c[0-9]{2}/|Concept detail|scripts/build_ict_lab.py|Reviewed lesson crosswalk|Open the related lesson and preserve the content ID
/academy/playbooks/p[0-9]{2}/|Playbook detail|scripts/build_ict_lab.py|Reviewed model catalog|Follow practice and read invalidation guidance
/academy/practice/[0-9]{2}/|Practice detail|scripts/build_ict_lab.py|Synthetic fixture and owner attempts|Open practice and inspect the current attempt or empty state
/academy/(?:podcasts|mentors|videos)/[^/]+/|Media detail|scripts/build_ict_lab.py|Reviewed attribution and exact placement|Check author and exact provider destination
/academy/practice/scenarios/|Scenario practice|assets/academy-scenarios.mjs|Synthetic scenario and owner decisions|Save a decision before revealing later data
/academy/(?:crosswalk|roadmap)/|Curriculum guidance|scripts/build_ict_lab.py|Published catalog and owner learning goals|Follow a crosswalk path or update a goal
/academy/notes/|Notebook|assets/academy-notebook.mjs|Owner-scoped device records|Create or restore a note draft
/academy/journal/|Learning Journal|assets/academy-journal.mjs|Owner-scoped device records|Filter reflections and reopen a selected entry
/academy/assignments/|Assignments|assets/academy-assignments.mjs|Reviewed briefs and owner submissions|Resume a draft or open a submitted self-review
/academy/assessments/|Assessments|assets/academy-assessments.mjs|Reviewed rubrics and owner attempts|Run an assessment and inspect versioned results
/academy/progress/|Progress|assets/academy-progress.mjs|Owner learning evidence|Inspect activity, calendar and empty cohort
/academy/settings/|Device recovery|assets/learning-backup.mjs|Owner-scoped backup records|Validate a preview before restoring
/entry-models/|Entry Models|scripts/ict_crosswalk.py|Reviewed model crosswalk|Open the mapped practice and model ID
/search/|Search|assets/public-search.js|Generated public index|Search and recover from no matches
/sources/|Sources|scripts/build_site.py|Reviewed official sources|Open attribution and related provider documentation
/status/|Platform Status|scripts/build_site.py|Provider and deployment status|Distinguish operational evidence from unknown status
/docs/|Help|scripts/build_site.py|Repository documentation|Follow the help topic to its owning source
/tools/|Tools|scripts/build_site.py|Generated tool links|Open the labelled tool
/prediction-markets/|Prediction Markets|assets/prediction-markets.js|Approved provider summaries|Read provider restrictions and unavailable state
/legacy/|Archive forwarding|scripts/build_site.py|Repository archive|Follow the visible documentation link
/ict-futures/|Terminal entry|ict-futures/index.html|Contract catalog and dispatcher|Exercise legacy panes or the current Desk forwarding path
/ict-futures/bookmarks/|Bookmark forwarding|scripts/build_public_futures.py|Published destination map|Follow a saved terminal fragment
/ict-futures/academy/[^/]+[.]html|Lesson detail|scripts/build_academy.py|Reviewed lesson and owner progress|Open stable study anchors and exact media links
/ict-futures/academy/tutorials/|Tutorial index|scripts/build_academy.py|Reviewed tutorial catalog|Open a named tutorial
/ict-futures/academy/tutorials/[^/]+[.]html|Tutorial detail|scripts/build_academy.py|Reviewed tutorial catalog|Follow the mapped practice links
/ict-futures/markets/[^/]+[.]html|Market detail|scripts/build_site.py|Reviewed instrument catalog|Read contract identity and linked market context
/ict-lab/(?:[^/]+/){0,2}|Lab compatibility|scripts/build_ict_lab.py|Published aliases and catalog|Verify onward navigation with query and fragment retained
"""

ACCOUNT = {
    "overview": "Resume and manage owner bookmarks and device preferences",
    "journal": "Open the selected trade, verify empty state and reject stale saves",
    "watchlists": "Open owner lists and keyboard-reorder a private pin",
    "research": "Open the research editor with the active owner's records",
    "alerts": "Read alert rules and explicit provider availability",
    "account": "Open account settings, cloud sync and recovery guidance",
}


class Page(HTMLParser):
    canonical = None
    refresh = None

    def handle_starttag(self, tag, attrs):
        values = dict(attrs)
        if tag == "link" and values.get("rel") == "canonical":
            self.canonical = values.get("href")
        if tag == "meta" and values.get("http-equiv", "").lower() == "refresh":
            _, _, target = values.get("content", "").partition("url=")
            self.refresh = target.strip()


def inventory(dist, root):
    manifest = json.loads((dist / "route-manifest.json").read_text(encoding="utf-8"))
    rules = [line.rsplit("|", 4) for line in RULES.strip().splitlines()]
    for _, _, owner, _, _ in rules:
        if not (root / owner).is_file():
            raise ValueError(f"Unknown source owner: {owner}")
    entries = []
    for route, route_info in sorted(manifest["routes"].items()):
        matches = [rule for rule in rules if re.fullmatch(rule[0], route)]
        if len(matches) != 1:
            raise ValueError(f"{route} matches {len(matches)} review templates")
        _, family, owner, origin, action = matches[0]
        if route == "/ict-futures/" and manifest["terminalCutover"]:
            family, owner = "Terminal dispatcher", "scripts/build_public_futures.py"
            origin, action = "Published terminal fragments", "Forward a saved terminal fragment to its current route"
        page = Page()
        file = dist / route.lstrip("/")
        page.feed((file / "index.html" if route.endswith("/") else file).read_text(encoding="utf-8"))
        page.close()
        target = page.refresh or page.canonical
        if target:
            path = urlsplit(target).path
            if path not in manifest["routes"]:
                raise ValueError(f"{route} points at missing page {target}")
        entries.append(dict(route=route, template=family, owner=owner, origin=origin, expectedAction=action,
                            navigationGroup=route.strip("/").split("/")[0] or "home",
                            indexable=route_info["indexable"], canonical=page.canonical,
                            forwarding=page.refresh, access="owner-verified controls" if route == "/account/" else "public shell",
                            test="check_public_ui.mjs: generated HTML delivery"))
    account = (root / "assets/account.js").read_text(encoding="utf-8")
    tabs = set(re.findall(r"data-tab='([a-z]+)'", account))
    if tabs != ACCOUNT.keys():
        raise ValueError(f"Account tab inventory drift: {sorted(tabs ^ ACCOUNT.keys())}")
    return dict(sourceCommit=manifest.get("sourceCommit"), cutover=manifest["terminalCutover"],
                routes=entries, templates=dict(Counter(row["template"] for row in entries)), accountTabs=ACCOUNT)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("dist", type=Path)
    parser.add_argument("evidence", type=Path)
    args = parser.parse_args()
    result = inventory(args.dist, Path(__file__).resolve().parents[1])
    args.evidence.write_text(json.dumps(result, indent=2) + "\n", encoding="utf-8")
    print(f'{len(result["routes"])} routes, {len(result["templates"])} templates, {len(result["accountTabs"])} Account tabs')
