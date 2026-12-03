"""Compile practical assignments from Academy and Lab learning material."""
from collections import defaultdict
from html import escape

from build_academy_assessments import version_of

ASSIGNMENTS_ROUTE = "/academy/assignments/"
ASSIGNMENTS_ASSETS = ('<link rel="stylesheet" href="/assets/academy-assignments.css">'
                      '<script type="module" src="/assets/academy-assignments.mjs"></script>')


def assignment_catalog(academy, lab):
    assignments, worked = [], {}
    lessons = {item["id"]: item for item in academy["concepts"]}

    def publish(key, title, group, objective, scenario, steps, deliverable, review, lesson_ids, source, *, example=None):
        if not all((steps, deliverable, review)) or set(lesson_ids) - lessons.keys() or any(a["id"] == key for a in assignments):
            raise ValueError(f"Invalid assignment {key}")
        record = dict(id=key, title=title, group=group, objective=objective, scenario=scenario,
                      steps=steps, deliverable=deliverable, criteria=[
                          {"id": "criterion-" + version_of([key, text]), "text": text} for text in review
                      ], lessonIds=list(dict.fromkeys(lesson_ids)), source=source, hasExample=example is not None)
        if len({criterion["id"] for criterion in record["criteria"]}) != len(review):
            raise ValueError(f"Duplicate assignment criteria for {key}")
        record["version"] = version_of([record, example])
        assignments.append(record)
        if example:
            worked[record["version"]] = example

    for slug, lesson in lessons.items():
        practice = lesson["curriculum"]["practice"]
        sequence = practice["checklist"]
        scenario = practice["task"]
        example = None
        if slug == "ifvg":
            scenario = "Synthetic Lab C17 setup. The bullish gap spans 20010–20012 and a completed bar closes at 20005. " + practice["task"]
            sequence = ["Before reviewing the next bar, record what must happen before you evaluate the first retest."] + sequence
            example = ("The 20005 close satisfies the breach condition. Wait for the first return from below into 20010–20012. "
                       "For the C17 short example, a move to or above 20012 invalidates the idea. A breach alone does not establish a retest.")
        publish("lesson:" + slug, lesson["name"], "Concept assignments",
                lesson["learning"]["learningObjectives"][0], scenario, sequence, practice["deliverable"],
                practice["reviewCriteria"], [slug], f"/ict-futures/academy/{slug}.html#study-section-17", example=example)

    for track in academy["tracks"]:
        ids = track["sequence"]
        criteria = track["completionCriteria"]
        publish("module:" + track["id"], track["name"], "Module assignments", track["description"],
                "Use a completed chart or a published Academy practice fixture with recorded provenance.",
                ["Choose a fixed chart and time window. Record the instrument, timeframe, source and timezone."] + criteria,
                "Submit a dated chart analysis with the evidence, a rejected alternative and the rule for reviewing it.",
                criteria, ids, "/academy/roadmap/")

    for tutorial in academy["learningProgram"]["tutorials"]:
        slug = tutorial["id"]
        publish("tutorial:" + slug, tutorial["title"], "Guided tutorials", tutorial["objective"],
                "Materials: " + "; ".join(tutorial["materials"]), tutorial["steps"], tutorial["deliverable"],
                tutorial["review"], tutorial["conceptIds"], f"/ict-futures/academy/tutorials/{slug}.html")

    lab_lessons = {row["id"]: row["academy"] for row in lab["concepts"]}
    for playbook in lab["playbooks"]:
        key = playbook["id"]
        ids = [slug for concept in playbook["concepts"] for slug in lab_lessons[concept]]
        publish("playbook:" + key, playbook["title"], "Playbook assignments", playbook["summary"],
                playbook["market"] + " · " + playbook["timeframe"] + ". Use a completed chart or a synthetic case.",
                playbook["rules"], "Submit a dated analysis with the rule, marked evidence, invalidation and a disqualified case.",
                ["The chart marks follow the stated sequence.", "Invalidation and a disqualified case are documented."],
                ids, "/academy/playbooks/" + key.lower() + "/")
    return assignments, worked


def assignments_page(items, json_script):
    groups = defaultdict(list)
    for item in items:
        groups[item["group"]].append(f'<option value="{escape(item["id"], quote=True)}">{escape(item["title"])}</option>')
    picker = "".join(f'<optgroup label="{group}">{"".join(options)}</optgroup>' for group, options in groups.items())
    return (
        '<div class="academy-assignments" data-assignment><p><a href="/academy/learn/">Back to Academy lessons</a></p>'
        '<p data-assignment-status role="status">Enable JavaScript to edit assignments.</p>'
        '<button type="button" data-assignment-retry hidden>Retry</button><div data-assignment-ui hidden>'
        '<section class="content-section"><label>Assignment '
        f'<select data-assignment-picker>{picker}</select></label></section>'
        '<div class="assignment-layout"><section class="content-section" aria-label="Assignment brief">'
        '<h2 data-assignment-title></h2><h3>Learning objective</h3><p data-assignment-objective></p>'
        '<h3>Chart or scenario</h3><p data-assignment-scenario></p><h3>Instructions</h3><ol data-assignment-steps></ol>'
        '<h3>Expected deliverable</h3><p data-assignment-deliverable></p>'
        '<h3>Evaluation rubric</h3><ol data-assignment-rubric></ol><h3>Related lessons and source</h3>'
        '<ul data-assignment-links></ul><button type="button" data-assignment-example hidden>Open worked example</button>'
        '<p data-assignment-worked role="status"></p></section>'
        '<div><section class="content-section"><h2>Assignment draft</h2>'
        '<form data-assignment-form novalidate><label>Answer <textarea name="body" rows="6" maxlength="16000"></textarea></label>'
        '<label>Evidence reference <textarea name="evidence" rows="3" maxlength="4000"></textarea></label>'
        '<fieldset><legend>Chart marks</legend><p>Use the chart’s evidence date and enter time in UTC.</p>'
        '<div data-assignment-marks></div><button type="button" data-assignment-add>Add chart mark</button></fieldset>'
        '<div class="assignment-actions"><button type="submit" class="primary-button">Submit assignment</button>'
        '<button type="button" data-assignment-save>Save draft</button></div></form>'
        '<p data-assignment-draft-status role="status"></p><div data-assignment-conflict hidden>'
        '<h3>Saved draft changed</h3><pre data-assignment-other></pre>'
        '<button type="button" data-assignment-use-saved>Use saved draft</button> '
        '<button type="button" data-assignment-use-mine>Keep my draft</button></div></section>'
        '<section class="content-section"><h2>Submission and review history</h2><ol data-assignment-history></ol>'
        '<button type="button" data-assignment-more hidden>Show more submissions</button>'
        '<div data-assignment-detail hidden><h3 data-assignment-revision></h3><p data-assignment-verification></p>'
        '<pre data-assignment-answer></pre><p data-assignment-evidence></p><ul data-assignment-anchors></ul>'
        '<button type="button" data-assignment-revise>Draft a revision from this submission</button>'
        '<form data-assignment-self><fieldset><legend>Self-review checklist</legend>'
        '<p>Mark the criteria you met. This is your own review.</p><div data-assignment-checks></div></fieldset>'
        '<button type="submit">Save self-review</button></form><p data-assignment-review-status role="status"></p>'
        '</div></section></div></div></div>'
        '<script type="application/json" data-assignment-catalog>' + json_script(items) + '</script></div>'
    )
