"""Practice studio navigation for existing labs and versioned assignments."""

from html import escape
from urllib.parse import urlencode

STUDIO_CSS = '<link rel="stylesheet" href="/assets/academy-practice-studio.css">'
LABS = {
    11: ("Mark the low, sweep, displacement and confirmed gap on closed bars.", "Foundation", "NQ or ES",
         "Six synthetic five-minute candles", "Explain each mark using only bars available at the decision.",
         "liquidity-sweep"),
    12: ("Prepare a session plan with a bias and an invalidation condition.", "Intermediate", "NQ or ES",
         "Exchange-local clocks and optional publisher snapshots", "Check the date, objective and skip condition.",
         "killzones"),
    13: ("Declare a decision before revealing the next bar.", "Advanced", "NQ or ES",
         "Synthetic replay with a closed-bar boundary", "Check that the reasoning only uses confirmed information.",
         "market-structure"),
    14: ("Compare a sample breakout across evaluation windows.", "Advanced", "NQ or ES",
         "Synthetic OHLC with a fixed breakout rule", "Review costs, next-open fills and the out-of-sample result.",
         "displacement"),
    15: ("Calculate whole contracts with a declared stop and cost assumptions.", "Intermediate", "NQ, MNQ, ES or MES",
         "Conditional contract references and learner-entered inputs", "Reconcile tick distance, costs and the loss budget.",
         "contract-specs-and-tick-math"),
    16: ("Review a decision, its rule adherence and your emotional response.", "Intermediate", "NQ or ES",
         "Learner-entered case with optional permitted chart images", "Compare planned and actual actions and choose a review point.",
         "market-structure"),
}

CATEGORIES = (
    ("Liquidity identification", 11), ("Market structure", 13), ("Fair value gaps", "fvg"),
    ("Order blocks", "order-block"), ("Breaker blocks", "breaker-block"),
    ("Premium and discount", "premium-discount"), ("OTE", "ote"), ("Session planning", 12),
    ("Higher-timeframe bias", "dealing-range"), ("SMT", "smt"),
    ("Entry Models", "liquidity-sweep-mss-model"), ("Risk calculations", 15),
    ("Trade review and psychology", 16), ("Backtest evidence", 14),
)


def studio_url(lab, *, legacy=False):
    base = "/ict-lab/" if legacy else "/academy/"
    return f"{base}practice/{lab}/" + ("?chart=1#practice-workspace" if lab == 13 else "?studio=1#practice-workspace")


def studio_browser(lessons):
    by_id = {row["id"]: row for row in lessons}
    cards = []
    for label, target in CATEGORIES:
        if isinstance(target, int):
            objective, difficulty, instrument, dataset, _, lesson = LABS[target]
            href = studio_url(target, legacy=target == 16)
            action = "Open replay exercise" if target == 13 else "Open exercise"
        else:
            lesson = target
            row = by_id[lesson]
            objective = row["learning"]["learningObjectives"][0]
            difficulty = row["level"]
            instrument = ", ".join(row["curriculum"]["instrumentFamilies"])
            dataset = "Use the lesson chart exercise or a permitted historical chart."
            href = "/academy/assignments/?" + urlencode({"assignment": f"lesson:{lesson}"})
            action = "Open assignment"
        if lesson not in by_id:
            raise ValueError(f"Practice Studio lesson does not exist: {lesson}")
        chart_link = ('<p><a href="/academy/practice/11/?chart=1#practice-workspace">Open chart annotation</a></p>'
                      if target == 11 else "")
        cards.append(
            f'<article data-ict-item data-search="{escape(str(target) + " " + label, quote=True)}">'
            f'<h2>{escape(label)}</h2><p>{escape(objective)}</p>'
            f'<p>{escape(difficulty)} · {escape(instrument)}</p><p>{escape(dataset)}</p>'
            f'<a href="{escape(href, quote=True)}">{action}<span class="studio-sr"> for {escape(label)}</span></a>'
            f'{chart_link}'
            f'<p><a href="/ict-futures/academy/{lesson}.html#study-section-17">Related lesson practice'
            f'<span class="studio-sr"> for {escape(label)}</span></a></p></article>'
        )
    return '<div class="practice-studio-grid">' + "".join(cards) + "</div>"


def studio_brief(lab):
    objective, difficulty, instrument, dataset, criteria, lesson = LABS[lab]
    return (f'<section class="practice-studio-brief" id="practice-workspace"><h2>Exercise brief</h2>'
            f'<p>{escape(objective)}</p><dl><dt>Difficulty</dt><dd>{escape(difficulty)}</dd>'
            f'<dt>Instrument</dt><dd>{escape(instrument)}</dd><dt>Dataset</dt><dd>{escape(dataset)}</dd>'
            f'<dt>Review criteria</dt><dd>{escape(criteria)}</dd></dl>'
            f'<p><a href="/ict-futures/academy/{lesson}.html#study-section-17">Review the related lesson</a></p>'
            + (f'<p><a href="?studio=1#practice-workspace">Open the saved-attempt workspace</a></p>' if lab != 13 else "")
            + ('<p><a href="?chart=1#practice-workspace">Open the chart workspace</a> · '
               '<a href="?chart=0#practice-workspace">Use the original exercise</a></p>' if lab in (11, 13) else "")
            + "</section>")
