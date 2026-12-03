"""Static controls for canonical Academy lessons."""
from html import escape

LESSON_OUTLINE = (
    (1, "Overview"), (2, "Instruments and sessions"), (3, "Prerequisites"),
    (4, "Identification rules"), (5, "Worked examples"), (6, "Chart illustration"),
    (7, "Preconditions"), (8, "Study workflow"), (9, "Execution assumptions"),
    (10, "Risk and sizing"), (11, "Targets"), (12, "Invalidation"),
    (13, "Common mistakes"), (14, "Terminology"), (15, "Related concepts"),
    (16, "Video and references"), (17, "Practice and assignment"),
    (18, "Quiz and completion"), (19, "Provenance"), ("drafts", "Notes and drafts"),
)


def lesson_outline():
    links = "".join(
        f'<li><a href="#{"lesson-drafts" if key == "drafts" else f"study-section-{key}"}">{label}</a></li>'
        for key, label in LESSON_OUTLINE
    )
    return (f'<nav class="academy-lesson-outline" data-lesson-outline aria-label="Lesson contents">'
            f'<h2>Lesson sections</h2><ul>{links}</ul></nav>')


def lesson_drafts(lesson_id):
    return (
        '<section class="lesson-section lesson-drafts" id="lesson-drafts" tabindex="-1" data-lesson-drafts>'
        '<h2>Personal notes and assignment draft</h2>'
        f'<p><a href="/academy/notes/?lesson={escape(lesson_id, quote=True)}">Open notebook for this lesson</a></p>'
        '<p>Drafts are saved on this device for the active learner. '
        '<a href="#study-section-17">Read the assignment</a> and its review criteria.</p>'
        '<div data-draft-editor hidden>'
        '<label>Personal notes <textarea data-draft-note rows="5" maxlength="12000"></textarea></label>'
        '<label>Assignment draft <textarea data-draft-assignment rows="6" maxlength="12000"></textarea></label>'
        '<button class="primary-button" type="button" data-draft-save>Save drafts</button>'
        '<div data-draft-conflict hidden><h3>Draft saved in another tab</h3>'
        '<p>Your edits remain in the fields. Review the saved draft before choosing which version to use.</p>'
        '<p>Saved notes</p><pre data-draft-other-note></pre>'
        '<p>Saved assignment</p><pre data-draft-other-assignment></pre>'
        '<button type="button" data-draft-use-saved>Use saved drafts</button> '
        '<button type="button" data-draft-use-mine>Save my drafts</button></div></div>'
        '<p role="status" data-draft-status>Draft editor unavailable. Lesson content and instructions remain available.</p>'
        '<button type="button" data-draft-retry hidden>Retry loading drafts</button></section>'
    )
