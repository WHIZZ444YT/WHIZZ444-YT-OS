"""Publish learning controls only for exact, verified lesson placements."""

from html import escape
from urllib.parse import parse_qs, urlsplit
import re


VIDEO_ASSET = ('<link rel="stylesheet" href="/assets/academy-video-checkpoints.css">'
               '<script type="module" src="/assets/academy-video-checkpoints.mjs"></script>')


def editorial_segment(video, lesson):
    segment = (video.get("segments") or {}).get(lesson) or {}
    start, end = segment.get("startSeconds"), segment.get("endSeconds")
    if type(start) is not int or start < 0:
        query = parse_qs(urlsplit(video["url"]).query, keep_blank_values=True)
        stamp = query.get("t", query.get("start", []))
        start = int(stamp[0].removesuffix("s")) if len(stamp) == 1 and re.fullmatch(r"\d{1,7}s?", stamp[0]) else None
    return start, end if type(end) is int and start is not None and end > start else None


def lesson_video_checkpoint(concept, video):
    """The caller must supply a record accepted by verified_lesson_videos."""
    lesson = concept["id"]
    learning = concept.get("learning") or {}
    curriculum = concept.get("curriculum") or {}
    start, end = editorial_segment(video, lesson)
    stamp = f"Editorial start · {start} seconds" if start is not None else "Milestone · after the first worked example"
    if end is not None:
        stamp += f" · segment ends at {end} seconds"
    objectives = learning.get("learningObjectives") or [concept.get("definition") or concept["name"]]
    instructions = (curriculum.get("practice") or {}).get("task")
    practice = f'<p><strong>Practice</strong> {escape(instructions)}</p>' if instructions else ""
    prompts = (
        ("concept-evidence", "Identify the concept", "Pause and identify the chart concept. What observable evidence supports the label?"),
        ("practice-observation", "Record your practice", "Write what you marked, what would invalidate it, and what you would check next."),
    )
    editors = "".join(
        f'<section data-video-record="{key}"><h4>{title}</h4><p>{prompt}</p>'
        '<div data-video-editor hidden>'
        '<label>Checkpoint response <textarea name="response" rows="3" maxlength="8000"></textarea></label>'
        '<label>Note at position in seconds (optional) <input name="seconds" type="number" min="0" max="35999999"></label>'
        '<button type="button" data-video-save>Save response</button> '
        '<a data-video-resume hidden>Open note timestamp on YouTube</a></div>'
        + status_markup() + '</section>' for key, title, prompt in prompts
    )
    return (
        f'<details class="academy-video-study" data-video-study data-video-id="{escape(video["videoId"], quote=True)}" '
        f'data-video-lesson="{escape(lesson, quote=True)}" data-lesson-version="{int(curriculum.get("contentVersion") or learning.get("contentVersion") or 1)}"><summary>Study with this video · {escape(concept["name"])}</summary>'
        f'<p><strong>{escape(video["title"])}</strong> · {escape(video["channelName"])}</p>'
        f'<p><strong>Lesson objective</strong> {escape(objectives[0])}</p><p>{stamp}</p>{practice}'
        f'<a class="primary-button" data-video-watch href="{escape(video["url"], quote=True)}" '
        'target="_blank" rel="noopener noreferrer">Watch verified video on YouTube ↗</a>'
        '<p>Use full screen in the provider player. Save your own position and progress here.</p>'
        f'{editors}<section data-video-record="watch-progress"><h4>Watch progress and bookmark</h4>'
        '<div data-video-editor hidden><label>Watch progress <select name="progress" aria-label="Watch progress">'
        '<option value="not-started">Not started</option><option value="in-progress">In progress</option>'
        '<option value="complete">Complete</option></select></label>'
        '<label><input name="bookmark" type="checkbox"> Bookmark for this lesson</label>'
        '<label>Resume position in seconds (optional) <input name="seconds" type="number" min="0" max="35999999"></label>'
        '<button type="button" data-video-save>Save watch progress</button> '
        '<a data-video-resume hidden>Resume on YouTube at saved position</a></div>'
        + status_markup() + '</section>'
        f'<p><a href="/ict-futures/academy/{escape(lesson, quote=True)}.html#study-section-17">Continue to lesson practice</a></p>'
        '</details>'
    )


def status_markup():
    return (
        '<p data-video-status role="status">Enable JavaScript to save responses on this device.</p>'
        '<button type="button" data-video-retry hidden>Retry loading</button>'
        '<div data-video-conflict hidden><p>The saved record changed in another tab. Your edits are still here.</p>'
        '<pre data-video-other></pre><button type="button" data-video-use-saved>Use saved version</button> '
        '<button type="button" data-video-use-mine>Save my version</button></div>'
    )
