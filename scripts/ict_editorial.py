"""Editorial paths and predecessor video placements for the public ICT Lab."""
from html import escape


TERMINAL_PLACEMENTS = {
    "nQfHZ2DEJ8c": {"C14": "Identify internal liquidity inside the stated dealing range.",
                    "C08": "Compare the structure shift with the liquidity that preceded it."},
    "Bkt8B3kLATQ": {"C16": "Study the imbalance left by a displacement leg.",
                    "C08": "Compare a shift in structure with a simple break of a prior swing.",
                    "C09": "Identify the displacement leg before marking the gap.",
                    "P01": "Follow the sequence from the liquidity raid to the retracement."},
    "NUdu1n-ML98": {"P01": "Compare the chart application with the named 2022 playbook.",
                    "liquidity-sweep-mss-model": "Compare sweep and shift mechanics with the entry model's distinct criteria."},
    "QKc_i90chVg": {"C21": "Compare the candidate order block with the move that follows it.",
                    "C08": "Mark the relevant structure level before evaluating the application.",
                    "C09": "Separate displacement evidence from an ordinary range expansion."},
}


def learning_paths(link, lesson, practice, concepts):

    paths = (
        ("First ICT workflow", (
            lesson("C01", "Liquidity"), lesson("C08", "Market structure shift"),
            lesson("C16", "Fair value gaps"), lesson("P01", "ICT 2022 playbook"),
            link("Blind replay", practice(13)), link("Journal", practice(16)))),
        ("Active NQ/ES learner", (
            lesson("C37", "Daily bias"), lesson("C41", "Bullish SMT"), lesson("C42", "Bearish SMT"),
            lesson("C45", "Lower-timeframe confirmation"), link("Futures risk", practice(15)))),
        ("Contract foundations", (
            link("Listed futures", "/markets/"),
            link("Expiry and roll", "/contract-specs/"),
            link("Continuous charts", "/charts/"),
            link("Tick math", practice(15)),
            link("Sessions and holiday schedules", "/sessions/"),
            link("Session planner", practice(12)), link("Position sizing", practice(15)))),
        ("Practice review", (
            lesson("C04", concepts["C04"]["title"]), lesson("P01", "Compare invalid and no-trade examples"),
            link("Commit a replay decision", practice(13)), link("Review decision, adherence and outcome", practice(16)))),
    )
    def path_card(title, steps):
        return (f'<article class="ict-card"><h3>{escape(title)}</h3><ol>'
                + "".join(f'<li>{step}</li>' for step in steps) + '</ol></article>')
    return ('<section class="ict-group" aria-labelledby="learning-paths"><h2 id="learning-paths">Learning paths</h2>'
            '<p>Suggested starting path</p>' + path_card(*paths[0])
            + '<details><summary>Explore more learning paths</summary><div class="ict-grid">'
            + "".join(path_card(title, steps) for title, steps in paths[1:]) + '</div></details></section>')



def featured_for(key, catalog, existing):
    featured = {ref["id"]: ref for ref in catalog["featured"]}
    supplemental = {video: note[key] for video, note in TERMINAL_PLACEMENTS.items() if key in note}
    by_id = {ref["id"] for ref in existing}
    return [
        {**ref, **({"explanation": supplemental[ref["id"]]} if ref["id"] in supplemental else {})}
        for ref in existing
    ] + [
        {**featured[video], "explanation": explanation}
        for video, explanation in supplemental.items() if video not in by_id
    ]


# The roadmap references existing tracks and Lab modules. The order of each
# source sequence is editorial; learning evidence is keyed by content ID.
ROADMAP = (
    ("foundations", "ICT Foundations", "Beginner", (),
     "Start with contract mechanics, liquidity and the reference points that anchor chart review.",
     ("foundations-futures-mechanics",), (1,), (), (), (), 3),
    ("structure-liquidity", "Market Structure and Liquidity", "Beginner to intermediate", ("foundations",),
     "Distinguish swing structure, displacement, acceptance and liquidity sweeps.",
     ("market-structure-dealing-ranges", "liquidity-draw-on-liquidity"), (2, 3), (), (),
     ("structure-map", "liquidity-ledger", "sweep-vs-acceptance"), 4),
    ("gaps-arrays", "Fair Value Gaps and PD Arrays", "Intermediate", ("structure-liquidity",),
     "Map gaps and arrays in context and compare valid structures with failed examples.",
     ("displacement-imbalances", "pd-arrays"), (4, 5), (), (),
     ("imbalance-lab", "range-and-arrays"), 4),
    ("sessions-bias", "Sessions, Kill Zones and Market Bias", "Intermediate", ("foundations",),
     "Build a time-aware session plan and compare the prior session's levels with the current bias.",
     ("time-sessions-narratives",), (6, 8), (), (12,), ("time-and-session",), 4),
    ("entry-models", "Entry Models and Playbooks", "Intermediate to advanced", ("gaps-arrays", "sessions-bias"),
     "Compare entry criteria, invalidation and no-trade cases before practicing an execution model.",
     ("entry-models-execution",), (), tuple(f"P{i:02}" for i in range(1, 11)), (), (), 4),
    ("chart-practice", "Chart Practice and Replay", "Intermediate to advanced", ("entry-models",),
     "Annotate a chart, commit decisions in blind replay and review a bounded practice sample.",
     ("replay-journaling-evaluation",), (), (), (11, 13, 14), ("entry-model-replay",), 4),
    ("risk-psychology", "Risk Management and Trading Psychology", "Intermediate", ("foundations",),
     "Practice sizing and review process adherence separately from trade outcomes.",
     ("futures-contract-roll-risk",), (), (), (15, 16), (), 3),
    ("advanced", "Advanced ICT Concepts", "Advanced", ("entry-models", "chart-practice"),
     "Study timeframe alignment, SMT, projections and market maker models alongside source evidence.",
     ("cross-market-futures-smt",), (7, 9, 10), (), (),
     ("cross-market-smt", "supplemental-source-audit"), 4),
)


def validate_roadmap(paths, content):
    """Reject unknown references and report the full offending prerequisite chain."""
    by_id = {path["id"]: path for path in paths}
    if len(by_id) != len(paths):
        raise ValueError("Duplicate roadmap path IDs")
    visiting, visited, chain = set(), set(), []

    def visit(key):
        if key in visiting:
            raise ValueError("Roadmap prerequisite cycle: " + " -> ".join(chain[chain.index(key):] + [key]))
        if key in visited:
            return
        visiting.add(key)
        chain.append(key)
        for prerequisite in by_id[key]["prerequisites"]:
            if prerequisite not in by_id:
                raise ValueError(f"Roadmap path {key}: missing prerequisite {prerequisite}")
            visit(prerequisite)
        chain.pop()
        visiting.remove(key)
        visited.add(key)

    for path in paths:
        key = path["id"]
        ids = [item["id"] for item in path["items"]]
        if not ids or len(ids) != len(set(ids)):
            raise ValueError(f"Roadmap path {key}: empty or duplicate content references")
        for item in ids:
            if item not in content:
                raise ValueError(f"Roadmap path {key}: missing content {item}")
        visit(key)
