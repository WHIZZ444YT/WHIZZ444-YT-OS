"""Compile public Academy assessments with versioned deterministic rubrics."""
import json
from collections import defaultdict
from hashlib import sha256
from html import escape

ASSESSMENTS_ROUTE = "/academy/assessments/"
ASSESSMENTS_ASSETS = ('<link rel="stylesheet" href="/assets/academy-assessments.css">'
                      '<script type="module" src="/assets/academy-assessments.mjs"></script>')


def version_of(record):
    return sha256(json.dumps(record, ensure_ascii=False, sort_keys=True, separators=(",", ":")).encode()).hexdigest()[:16]


def assessment_question(key, lesson, text, choices, correct, explanation, *, kind="single", difficulty="Intermediate", chart=None):
    options = [{"id": "option-" + version_of([key, option]), "text": option} for option in choices]
    if (len({option["id"] for option in options}) != len(options) or
            any(type(index) is not int or index < 0 or index >= len(options) for index in correct)
            or len(set(correct)) != len(correct)):
        raise ValueError(f"Invalid assessment options or rubric for {key}")
    row = dict(id=key, concept=lesson["id"], conceptTitle=lesson["name"], type=kind, text=text, options=options,
               correct=[options[index]["id"] for index in correct], explanation=explanation,
               difficulty=difficulty, contentVersion=lesson["curriculum"]["contentVersion"],
               source=f'/ict-futures/academy/{lesson["id"]}.html#study-section-16')
    if chart:
        row["chart"] = chart
        row["source"] = "/academy/learn/c17/#lesson-examples"
    return row


def assessment_catalog(academy):
    lessons = {item["id"]: item for item in academy["concepts"]}
    questions, sets, by_concept = {}, [], defaultdict(list)

    def add(row):
        if row["id"] in questions:
            raise ValueError(f'Duplicate assessment question {row["id"]}')
        questions[row["id"]] = row
        by_concept[row["concept"]].append(row["id"])
        return row["id"]

    def publish(key, label, group, ids, lesson=None):
        if not ids or len(set(ids)) != len(ids) or any(item not in questions for item in ids):
            raise ValueError(f"Invalid assessment set {key}")
        record = dict(id=key, title=label, group=group, items=ids, lesson=lesson, threshold=80)
        record["version"] = version_of([record, [questions[item] for item in ids]])
        sets.append(record)

    for slug, lesson in lessons.items():
        for check in lesson["curriculum"]["knowledgeChecks"]:
            add(assessment_question(check["id"], lesson, check["question"], check["options"],
                                    [check["correctIndex"]], check["explanation"], difficulty=lesson["level"]))

    foundations = lessons["listed-futures-market-basics"]
    multi = add(assessment_question("assessment-contract-evidence-multiple", foundations,
        "Which checks identify the listed contract before you compare two charts? Select all that apply.",
        ["Verify the exchange, root and expiry.", "Record how the data series is mapped.",
         "Assume identical platform symbols have the same expiry."], [0, 1],
        "The exchange, expiry and series mapping identify the actual instrument. Platform labels alone are ambiguous.", kind="multiple"))
    truth = add(assessment_question("assessment-contract-series-true-false", foundations,
        "A continuous futures series identifies one listed expiry by itself.",
        ["True", "False"], [1],
        "A continuous series can roll across contracts. Confirm the actual listed expiry independently.", kind="boolean"))
    scenario = add(assessment_question("assessment-ifvg-scenario", lessons["ifvg"],
        "The bullish zone spans 20010–20012. A completed bar closes at 20005. What must happen before you assess a short inversion retest?",
        ["Price must return to the zone from below.", "Treat the first close below as a guaranteed entry.",
         "Change the zone after seeing the next bar."], [0],
        "The close below provides the breach. A return from below is a separate condition. Neither condition promises an outcome.", kind="scenario"))
    chart = add(assessment_question("assessment-ifvg-chart-region", lessons["ifvg"],
        "Select the labeled region that spans the original 20010–20012 zone.",
        ["Region A", "Region B", "Region C"], [1],
        "The middle band is the original zone. The lower band contains the breach; the upper band is above the zone.",
        kind="chart", chart={"version": "ict-c17-zones-v1", "caption": "ICT Lab C17 schematic price regions",
            "bands": ["A · 20013–20014", "B · 20010–20012", "C · 20005–20009"]}))
    reflection = add(assessment_question("assessment-ifvg-reflection", lessons["ifvg"],
        "Describe the observable evidence you would document before reviewing the retest.",
        [], [], "Compare your answer manually with the lesson rule and document the date and assumptions.", kind="open"))
    for slug, lesson in lessons.items():
        publish("lesson:" + slug, lesson["name"], "Concept checks", by_concept[slug], slug)

    modules = []
    for track in academy["tracks"]:
        ids = [by_concept[slug][0] for slug in track["sequence"]]
        if track["id"] == "foundations-futures-mechanics":
            ids.extend([multi, truth])
        if "ifvg" in track["sequence"]:
            ids.extend([scenario, chart])
        if not ids:
            ids = [scenario, chart, reflection]
        publish("module:" + track["id"], track["name"], "Module assessments", ids)
        modules.append(ids)
    for index in range(0, len(modules), 3):
        ids = list(dict.fromkeys(key for items in modules[index:index + 3] for key in items[:2]))
        publish(f"weekly:{index // 3 + 1}", f"Weekly review {index // 3 + 1}", "Weekly reviews", ids)
    final = list(dict.fromkeys([key for items in modules for key in items[:2]] + [multi, truth, scenario, chart, reflection]))
    publish("final:curriculum", "Final curriculum assessment", "Curriculum review", final)
    return {"sets": sets, "questions": questions}


def assessments_page(academy, json_script, *, catalog=None):
    if catalog is None:
        catalog = assessment_catalog(academy)
    groups = defaultdict(list)
    for row in catalog["sets"]:
        groups[row["group"]].append(f'<option value="{escape(row["id"], quote=True)}">{escape(row["title"])}</option>')
    selector = "".join(f'<optgroup label="{escape(group, quote=True)}">{"".join(options)}</optgroup>'
                       for group, options in groups.items())
    return (
        '<div class="academy-assessments" data-assessment><p><a href="/academy/learn/">Back to Academy lessons</a></p>'
        '<p role="status" data-assessment-status>Enable JavaScript to open the assessment workspace.</p>'
        '<button type="button" data-assessment-retry hidden>Retry loading assessments</button>'
        '<div data-assessment-ui hidden><section class="content-section">'
        f'<label>Assessment <select data-assessment-picker>{selector}</select></label>'
        '<p><a data-assessment-lesson hidden>Back to this lesson</a></p></section>'
        '<div class="assessment-layout"><section class="content-section">'
        '<h2 data-assessment-title>Questions</h2><p>Choose a learning target. The score reflects this assessment only.</p>'
        '<form data-assessment-form novalidate><label>Learning target (%) '
        '<input name="threshold" type="number" min="0" max="100" step="1" required></label>'
        '<div data-assessment-items></div><button type="submit" class="primary-button">Submit assessment</button></form>'
        '<div data-assessment-result hidden><h2>Attempt review</h2><p data-assessment-score role="status"></p>'
        '<div data-assessment-review></div><button type="button" class="primary-button" data-assessment-retake>Start retake</button></div>'
        '</section><aside class="content-section" aria-label="Assessment history"><h2>Attempt history</h2>'
        '<dl><dt>Best score</dt><dd data-assessment-best>—</dd><dt>Latest score</dt><dd data-assessment-latest>—</dd>'
        '<dt>Average score</dt><dd data-assessment-average>—</dd></dl><h3>Topics to revisit</h3>'
        '<ul data-assessment-weak></ul><ol data-assessment-history></ol>'
        '<button type="button" data-assessment-more hidden>Show more attempts</button>'
        '<button type="button" data-assessment-return hidden>Return to active attempt</button></aside></div></div>'
        '<script type="application/json" data-assessment-catalog>' + json_script(catalog) + '</script></div>'
    )
