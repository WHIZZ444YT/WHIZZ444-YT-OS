"""Build the learning reflection shell from public lesson IDs."""

JOURNAL_ROUTE = "/academy/journal/"
JOURNAL_ASSETS = ('<link rel="stylesheet" href="/assets/academy-journal.css">'
                  '<script type="module" src="/assets/academy-journal.mjs"></script>')

REFLECTION_FIELDS = (
    ("objective", "Learning objective"), ("learned", "What I learned"),
    ("observation", "Important market observations"), ("mistake", "Mistakes or misunderstandings"),
    ("difficulty", "Difficult concepts"), ("questions", "Questions"),
    ("application", "Practical application"), ("nextAction", "Next study goal"),
)


def journal_page(academy, json_script):
    lessons = [{"id": lesson["id"], "title": lesson["name"]} for lesson in academy]
    reflection = "".join(
        f'<label>{label}<textarea name="{key}" rows="3" maxlength="4000"></textarea></label>'
        for key, label in REFLECTION_FIELDS if key != "nextAction"
    )
    return (
        '<div class="academy-journal" data-journal><p><a href="/academy/">Back to Academy</a></p>'
        '<p role="status" data-journal-status>Enable JavaScript to open your learning journal.</p>'
        '<button type="button" data-journal-retry hidden>Retry loading entries</button>'
        '<div class="journal-layout" data-journal-ui hidden>'
        '<section class="content-section"><h2>Reflection timeline</h2>'
        '<label>Search reflections <input type="search" maxlength="120" data-journal-search></label>'
        '<label>Concept filter <select data-journal-concept><option value="">All concepts</option></select></label>'
        '<div class="journal-pair"><label>From date <input type="date" data-journal-from></label>'
        '<label>To date <input type="date" data-journal-to></label></div>'
        '<label>Archive filter <select data-journal-archive><option value="active">Active entries</option>'
        '<option value="archived">Archived entries</option><option value="all">All entries</option></select></label>'
        '<button type="button" class="primary-button" data-journal-new>New reflection</button> '
        '<button type="button" data-journal-export>Export journal</button>'
        '<details><summary>Calendar and reviews</summary><div class="journal-tools">'
        '<button type="button" data-journal-prev>Previous month</button>'
        '<button type="button" data-journal-next>Next month</button>'
        '<button type="button" data-journal-clear>Clear dates</button></div>'
        '<div data-journal-calendar></div><p data-journal-summary role="status"></p></details>'
        '<p data-journal-count role="status"></p><ol class="journal-list" data-journal-list></ol>'
        '<button type="button" data-journal-more hidden>Show more reflections</button></section>'
        '<section class="content-section"><h2>Reflection editor</h2><p data-journal-empty>Select or start a reflection.</p>'
        '<form data-journal-form hidden>'
        '<div class="journal-pair"><label>Study date <input type="date" name="studyDate" required></label>'
        '<label>Time zone <input name="timeZone" list="journal-time-zones" required maxlength="80" spellcheck="false"></label>'
        '<datalist id="journal-time-zones"></datalist></div>'
        '<label>Reflection type <select name="period"><option value="daily">Daily journal</option>'
        '<option value="weekly">Weekly reflection</option><option value="monthly">Monthly learning review</option></select></label>'
        '<label>Learning session <input name="session" maxlength="120"></label>'
        '<label>Concept studied <select name="concept"><option value="">Choose a concept</option></select></label>'
        + reflection +
        '<label>Confidence (optional) <select name="confidence"><option value="">No rating</option>'
        '<option>1</option><option>2</option><option>3</option><option>4</option><option>5</option></select></label>'
        '<label>Related lesson <select name="lesson"><option value="">No related lesson</option></select></label>'
        '<p><a data-journal-lesson hidden>Open related lesson</a></p>'
        '<label>Related practice attempt ID (optional) <input name="attempt" maxlength="100"></label>'
        '<p data-journal-attempt></p><p><a href="/academy/practice/13/">Open replay practice</a></p>'
        '<label>Tags, separated by commas <input name="tags" maxlength="419"></label>'
        '<h3>Next session</h3><label>Next study goal <textarea name="nextAction" rows="3" maxlength="4000"></textarea></label>'
        '<label><input type="checkbox" name="archived"> Archive reflection</label>'
        '<button class="primary-button" type="submit">Save reflection</button></form>'
        '<p role="status" data-journal-save></p><p data-journal-edited></p>'
        '<div data-journal-recovery hidden><p>Your draft is still available in the editor.</p>'
        '<button type="button" data-journal-copy>Copy reflection draft</button></div>'
        '<div data-journal-conflict hidden><h3>Saved version changed</h3><pre data-journal-other></pre>'
        '<div class="journal-tools"><button type="button" data-journal-use-saved>Use saved reflection</button>'
        '<button type="button" data-journal-use-mine>Save my reflection</button></div></div>'
        '</section></div><script type="application/json" data-journal-lessons>' + json_script(lessons) + '</script></div>'
    )
