"""Render the Academy playbook and Entry Models study panels."""
from html import escape
from urllib.parse import urlsplit

from build_academy import verified_lesson_videos
from ict_crosswalk import PLAYBOOK_LESSONS, PUBLIC_MODELS, academy_url, link
from ict_lesson_figures import figure

MODEL_ASSETS = ('<link rel="stylesheet" href="/assets/academy-model-study.css">'
                '<script type="module" src="/assets/academy-model-study.mjs"></script>')
REPLAY_TUTORIAL = link("Replay an Entry Model Without Hindsight", "/ict-futures/academy/tutorials/entry-model-replay.html")
RISK = ("Record the invalidation and cost assumptions before the exercise. Include commissions, "
        "slippage and contract tick value. These educational examples do not establish a profitable edge.")
CHARTS = {
    "P01": ("Synthetic NQ · bullish raid, close above a swing, first return", [20017, 20010, 20021, 20005, 20032, 20024, 20040],
            [(3, "Sell-side raid"), (4, "Displacement and swing break"), (5, "First return"), (6, "Liquidity objective")]),
    "P07": ("Synthetic NQ · bearish inversion sequence", [20026, 20018, 20032, 20015, 20007, 20018, 19998],
            [(2, "Prior rally from the gap area"), (4, "Close beyond the original gap"), (5, "Retest from below")]),
    "P09": ("Synthetic NQ · Market Maker Sell Model", [20020, 20036, 20028, 20042, 20018, 20029, 19996],
            [(3, "Buy-side run"), (4, "Downside break"), (5, "Retest candidate"), (6, "Downside objective")]),
}
# A shared mechanism does not make two setup definitions interchangeable.
ENTRY_CHARTS = {"ict-2022-model": "P01", "market-maker-sell-model": "P09"}
DIRECTIONAL_STUDIES = {
    "unicorn": (
        "After a bullish shift, mark the overlap of the bullish breaker and FVG. A return outside the overlap fails the test.",
        "After a bearish shift, mark the overlap of the bearish breaker and FVG. A return outside the overlap fails the test."),
    "market-maker-buy-model": (
        "After sell-side delivery, look for an upside break and a separate long trigger toward available buy-side liquidity.",
        "Compare the Market Maker Sell Model for the bearish sequence."),
    "market-maker-sell-model": (
        "Compare the Market Maker Buy Model for the bullish sequence.",
        "After buy-side delivery, look for a downside break and a separate short trigger toward available sell-side liquidity."),
    "ict-2022-model": (
        "After a sell-side raid and bullish displacement through the reference swing, test the return to the displacement FVG.",
        "After a buy-side raid and bearish displacement through the reference swing, test the return to the displacement FVG."),
    "liquidity-sweep-mss-model": (
        "After price trades below a premarked low and closes back inside, wait for bullish displacement through the selected swing.",
        "After price trades above a premarked high and closes back inside, wait for bearish displacement through the selected swing."),
    "fvg-continuation-model": (
        "An upward impulse aligned with the higher-timeframe objective leaves a bullish FVG. Test the declared pullback rule.",
        "A downward impulse aligned with the higher-timeframe objective leaves a bearish FVG. Test the declared pullback rule."),
    "ifvg-reversal-model": (
        "A close above the far edge of a bearish FVG can qualify it as an inversion. Check the written retest rule from above.",
        "A close below the far edge of a bullish FVG can qualify it as an inversion. Check the written retest rule from below."),
    "fvg-ote-confluence-model": (
        "On an upward impulse, compare the bullish FVG with the premarked 62–79% retracement band. A gap without overlap fails.",
        "On a downward impulse, compare the bearish FVG with the same band anchored to that impulse. A gap without overlap fails."),
}


def list_items(rows, tag="ul"):
    return f"<{tag}>" + "".join(f"<li>{row}</li>" for row in rows) + f"</{tag}>"


def text_list(rows, tag="ul"):
    return list_items(map(escape, rows), tag)


def https_link(label, value):
    url = urlsplit(value)
    return link(label, value) if url.scheme == "https" and url.hostname and not url.username and not url.password else ""


def lab_links(keys, crosswalk):
    return [
        link(f'{key} · {crosswalk.lab[key]["title"]}',
             f'/academy/{"playbooks" if key.startswith("P") else "learn"}/{key.lower()}/')
        for key in keys
    ]


def example(chart_key, title, body, annotations):
    chart = figure(*CHARTS[chart_key]) if chart_key in CHARTS else (
        '<p data-model-chart-unavailable>A worked price chart is unavailable for this exact model. '
        'Use the annotated text and attributed sources below.</p>')
    return (f'<div data-model-example><h3>Worked chart and annotated example</h3>{chart}'
            f'<p><strong>{escape(title)}</strong> {escape(body)}</p>'
            f'{text_list(annotations, "ol")}</div>')


def setup_form(key, checks):
    options = "".join(
        f'<label><input type="checkbox" name="check-{i}"> <span>{escape(step)}</span></label>'
        for i, step in enumerate(checks, 1))
    return (f'<details name="model-records" class="model-study-record" data-model-record="{escape(key)}">'
            '<summary>Personal notes, bookmark and revision history</summary>'
            '<p role="status" data-model-status>Device records require JavaScript.</p>'
            '<button type="button" data-model-retry hidden>Retry loading study record</button>'
            '<form method="post" hidden><fieldset><legend>Setup checklist</legend>'
            '<span data-model-count aria-live="polite" aria-atomic="true"></span>'
            f'<progress aria-label="Setup checklist" data-model-progress value="0" max="{len(checks)}"></progress>'
            f'{options}</fieldset>'
            '<label>Record purpose <select name="purpose"><option value="education">Education</option>'
            '<option value="research">Research</option></select></label>'
            '<label>Personal notes <textarea name="notes" rows="4" maxlength="4000"></textarea></label>'
            '<label><input name="bookmark" type="checkbox"> Bookmark this model</label>'
            '<button type="submit">Save study record</button></form>'
            '<section data-model-conflict hidden><h4>Resolve a saved revision conflict</h4>'
            '<p>Your edited checklist, bookmark and notes are in the form. Review the saved version before choosing.</p>'
            '<div data-model-saved></div><button type="button" data-model-use-saved>Use saved revision</button>'
            '<button type="button" data-model-keep>Keep my draft</button></section>'
            '<section data-model-revisions hidden><h4>Revision history</h4><p data-model-empty>No saved revisions.</p>'
            '<ol></ol><button type="button" data-model-more hidden>Show older revisions</button></section></details>')


def panel(key, overview, prereqs, contexts, sequence, invalidation, mistakes, directions, worked,
          sources, related, practice, risk=RISK):
    context = "".join(f'<dt>{escape(label)}</dt><dd>{escape(value)}</dd>' for label, value in contexts)
    direction = "".join(f'<dt>{escape(label)}</dt><dd>{escape(value)}</dd>' for label, value in directions)
    return (f'<div class="model-study" data-model="{escape(key)}">'
            f'<p class="model-study-id">Model ID <code>{escape(key)}</code></p><p>{escape(overview)}</p>'
            '<div data-model-preconditions><h3>Prerequisite knowledge</h3>'
            f'{list_items(prereqs)}<h3>Market, timeframe and session conditions</h3><dl>{context}</dl>'
            f'<h3>Required sequence and confirmation checklist</h3>{text_list(sequence, "ol")}</div>'
            f'<div data-model-invalidation><h3>Invalidation and common mistakes</h3>{text_list(invalidation)}'
            f'<p>{escape(mistakes)}</p><h3>Risk considerations</h3><p>{escape(risk)}</p></div>'
            f'<h3>Directional examples</h3><dl>{direction}</dl>{worked}'
            f'<h3>Relevant tutorial and attributed sources</h3>{sources}'
            f'<h3>Related concepts and model variants</h3>{list_items(related)}'
            f'<div data-model-practice><h3>Practice challenge</h3>{practice}{setup_form(key, sequence)}</div></div>')


def playbook_study(item, crosswalk, session, eligible, bullish, bearish):
    key = item["id"]
    sequence = [item["rules"][0], item["rules"][1], item["rules"][3]]
    annotations = (item["rules"][0], item["rules"][1], item["rules"][2])
    related = lab_links(item["concepts"], crosswalk)
    related.extend(link(f'Compare {crosswalk.academy[slug]["name"]} in Entry Models', f"/entry-models/#model-{slug}")
                   for slug, (keys, _, _) in PUBLIC_MODELS.items() if key in keys.split())
    related.extend(link(crosswalk.academy[slug]["name"], academy_url(slug))
                   for slug in PLAYBOOK_LESSONS.get(key, ()) if slug not in PUBLIC_MODELS)
    related.append(link("Browse the Entry Models catalogue", "/entry-models/#model-catalogue"))
    related.append(link("Backtest a documented playbook rule in Strategy Lab", "/strategy-lab/#strategy-input"))
    sources = f"<p>{REPLAY_TUTORIAL}</p>" + text_list([item["attribution"]])
    sources += list_items(https_link(source["label"], source["url"]) for source in item["sources"])
    sources += crosswalk.media(key, item["sources"])
    practice = (f'<p>{escape(item["examples"][1])} Record the missing condition, then classify the case before viewing the outcome.</p>'
                f'<p>{link("Open the structure replay exercise", "/academy/practice/13/")}</p>')
    return panel(key, item["summary"], lab_links(item["concepts"], crosswalk), [
        ("Market and eligible state", item["market"] + " · " + eligible),
        ("Higher-timeframe context", item["timeframe"]),
        ("Liquidity context", item["rules"][3]), ("Session context", session),
    ], sequence, [item["rules"][2], item["rules"][4], item["rules"][5]], item["examples"][1],
        [("Bullish study", bullish), ("Bearish study", bearish)],
        example(key, "Catalog scenario", item["examples"][0], annotations), sources, related, practice)


def entry_model_study(model, crosswalk):
    key = model["id"]
    curriculum = model["curriculum"]
    related_keys, relation, note = PUBLIC_MODELS[key]
    sequence = model["howToUse"]
    learning_example = model["learning"]["workedExample"]
    bullish, bearish = DIRECTIONAL_STUDIES[key]
    practice = curriculum["practice"]
    def lessons(ids):
        return [link(crosswalk.academy[slug]["name"], academy_url(slug)) for slug in ids]

    videos = [
        https_link(f'{record["title"]} · {record["channelName"]}', record["url"])
        for record in verified_lesson_videos(model)
    ]
    sources = list_items(videos) if videos else (
        '<p>An exact model video is unavailable. The lesson includes the source notes and reference links.</p>')
    sources += f'<p>{link("Open the full Academy tutorial and references", academy_url(key))}</p><p>{REPLAY_TUTORIAL}</p>'
    sources += f'<p>{escape(model["sourceNote"])}</p>'
    official = model["learning"]["references"]["officialChannel"]
    sources += f'<p>{https_link("The Inner Circle Trader · official source portal", official)}</p>'
    sources += crosswalk.media(ENTRY_CHARTS.get(key, ""), [])
    return panel(key, model["definition"], lessons(curriculum["prerequisiteIds"]), [
        ("Market conditions", "Declare the instrument and contract. " + note),
        ("Higher-timeframe context", ", ".join(curriculum["timeframes"]) + ". " + curriculum["timeframeRoleNote"]),
        ("Liquidity context", "Mark the available opposing liquidity and its timeframe before review."),
        ("Session context", "Declare the study window before replay. Catalog contexts include "
         + ", ".join(curriculum["sessions"]) + "."),
    ], sequence, [sequence[-1], *curriculum["invalidation"]], model["commonMistakes"],
        [("Hypothetical bullish study", bullish), ("Hypothetical bearish study", bearish)],
        example(ENTRY_CHARTS.get(key), learning_example["title"], learning_example["body"], sequence),
        sources, [*lab_links(related_keys.split(), crosswalk), *lessons(curriculum["relatedIds"])],
        f'<p>{escape(practice["task"])}</p><p>{escape(practice["deliverable"])}</p>'
        f'<p>{link("Open the structure replay exercise", "/academy/practice/13/")}</p>',
        RISK + " " + curriculum["stopLogic"]["costs"])
