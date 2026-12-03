"""Build the public shell and catalog references for the private device notebook."""
NOTEBOOK_ROUTE = "/academy/notes/"
NOTEBOOK_ASSETS = ('<link rel="stylesheet" href="/assets/academy-notebook.css">'
                   '<script type="module" src="/assets/academy-notebook.mjs"></script>')


def notebook_page(academy, lab, json_script):
    contexts = []

    def add(kind, key, title, href, **extra):
        contexts.append(dict(id=f"{kind}:{key}", kind=kind, title=title, href=href, **extra))

    for lesson in academy["concepts"]:
        slug, title = lesson["id"], lesson["name"]
        href = f"/ict-futures/academy/{slug}.html"
        add("Entry models" if lesson["category"] == "Entry Models" else "Concepts", slug, title, href, lessonId=slug)
        add("Assessments", slug, f"{title} knowledge check", href + "#study-section-18", lessonId=slug)
    for title, group, section in (("Playbooks", "playbooks", "playbooks"), ("Practice", "practice", "practice")):
        for row in lab[group]:
            add(title, row["id"], row["title"], f'/academy/{section}/{str(row["id"]).lower()}/')
    for tutorial in academy["learningProgram"]["tutorials"]:
        add("Practice", tutorial["id"], tutorial["title"], f'/ict-futures/academy/tutorials/{tutorial["id"]}.html')
    for key, video in lab["videos"].items():
        add("Videos", key, video.get("publishedTitle") or video["title"], f"/academy/videos/{key}/", watch=video["url"])
    add("Market research", "account", "Account workspace · Research tab", "/account/")

    return (
        '<div class="academy-notebook" data-notebook><p><a href="/academy/">Back to Academy</a></p>'
        '<p role="status" data-notebook-status>Enable JavaScript to open the device notebook.</p>'
        '<button type="button" data-notebook-retry hidden>Retry loading notes</button>'
        '<div class="notebook-layout" data-notebook-ui hidden>'
        '<section class="content-section"><h2>Your notes</h2>'
        '<label>Search notes <input data-note-search type="search" maxlength="120"></label>'
        '<label>Topic <select data-note-filter><option value="">All topics</option></select></label>'
        '<label>Archive <select data-note-archive><option value="active">Active notes</option>'
        '<option value="all">All notes</option><option value="archived">Archived notes</option></select></label>'
        '<label><input data-note-favorites type="checkbox"> Favorites only</label>'
        '<label data-note-scope-label hidden><input data-note-scope type="checkbox"> This lesson only</label>'
        '<div class="notebook-actions"><button class="primary-button" type="button" data-note-new>New note</button>'
        '<button type="button" data-note-export-all>Export notebook</button></div>'
        '<p data-note-count role="status"></p><ul class="notebook-list" data-note-list></ul>'
        '<button type="button" data-note-more hidden>Show more notes</button></section>'
        '<section class="content-section"><h2>Note editor</h2>'
        '<p data-note-empty>Select a note or create a new one.</p><div data-note-editor hidden>'
        '<p><a data-note-back>Back to linked lesson</a></p>'
        '<form data-note-form><label>Title <input name="title" maxlength="120" autocomplete="off"></label>'
        '<label>Topic or lesson <select name="context"><option value="">Choose a topic</option></select></label>'
        '<label>Note body (Markdown) <textarea name="body" maxlength="24000" rows="12"></textarea></label>'
        '<p>Use # for headings, - for bullets, 1. for numbered lists, and - [ ] for checklists.</p>'
        '<button type="button" data-note-template>Append study template</button>'
        '<button type="button" data-note-legacy hidden>Append earlier lesson draft</button>'
        '<label>Tags, separated by commas <input name="tags" maxlength="419"></label>'
        '<label>Related concept <select name="related"><option value="">No concept link</option></select></label>'
        '<div class="notebook-options"><label>Video reference <select name="video"><option value="">No video</option></select></label>'
        '<label>Timestamp in seconds (optional) <input name="seconds" type="number" min="0" step="1"></label></div>'
        '<label>Chart screenshot (PNG, JPEG or WebP, up to 384 KB) <input name="screenshot" type="file" accept="image/png,image/jpeg,image/webp"></label>'
        '<div data-note-image hidden><img alt="Chart screenshot for this note"><p data-note-image-name></p>'
        '<button type="button" data-note-remove-image>Remove screenshot</button></div>'
        '<div class="notebook-options"><label><input name="pinned" type="checkbox"> Pin</label>'
        '<label><input name="favorite" type="checkbox"> Favorite</label>'
        '<label><input name="archived" type="checkbox"> Archive</label></div>'
        '<div class="notebook-actions"><button class="primary-button" type="submit">Save note</button>'
        '<button type="button" data-note-export>Export note</button><button type="button" data-note-delete>Delete note</button></div>'
        '</form><p role="status" data-note-save-status></p><p data-note-updated></p>'
        '<div data-note-recovery hidden><p>Keep a copy if saving fails. You can retry or copy the draft without closing the editor.</p>'
        '<button type="button" data-note-copy>Copy draft</button></div>'
        '<div data-note-conflict hidden><h3>Review a saved version</h3><pre data-note-other></pre>'
        '<div class="notebook-actions"><button type="button" data-note-use-saved>Use saved version</button>'
        '<button type="button" data-note-use-mine>Save my version</button></div></div>'
        '<h3>Markdown preview</h3><div data-note-preview></div>'
        '<h3>References</h3><ul data-note-references></ul>'
        '</div></section></div>'
        '<script type="application/json" data-notebook-catalog>' + json_script(contexts) + '</script></div>'
    )
