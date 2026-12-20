"""Static shell and public catalog for the device learning analytics page."""

from build_academy_assessments import assessment_catalog

PROGRESS_ROUTE = "/academy/progress/"
PROGRESS_ASSETS = ('<link rel="stylesheet" href="/assets/academy-progress.css">'
                   '<script type="module" src="/assets/academy-progress.mjs"></script>')


def progress_page(academy, playbooks, assignments, json_script):
    lessons = {
        item["id"]: {
            "id": item["id"], "title": item["name"],
            "version": item["curriculum"]["contentVersion"],
            "prerequisites": item["curriculum"]["prerequisiteIds"],
            "href": f'/ict-futures/academy/{item["id"]}.html',
            "practice": f'/ict-futures/academy/{item["id"]}.html#study-section-17',
        }
        for item in academy["concepts"]
    }
    tracks = [{"name": track["name"], "sequence": list(dict.fromkeys(
        key for key in track["sequence"] if key in lessons
    ))} for track in academy["tracks"]]
    catalog = {
        "lessons": list(lessons.values()),
        "tracks": tracks,
        "playbooks": [item["id"] for item in playbooks],
        "assessments": [{key: item[key] for key in ("id", "version", "title")}
                        for item in assessment_catalog(academy)["sets"]],
        "assignments": [{"id": item["id"], "lessonIds": [key for key in item["lessonIds"] if key in lessons]}
                        for item in assignments],
        "threshold": 60,
    }
    return '''<section class="content-section academy-analytics" data-academy-analytics aria-label="Learning evidence">
<p><a href="/academy/">Back to ICT Academy</a></p>
<p>Review your study evidence and choose a concept to practice. These metrics describe learning activity.</p>
<form data-analytics-range aria-label="Filter evidence">
  <label>From <input type="date" name="from"></label>
  <label>Through <input type="date" name="to"></label>
  <button type="submit">Apply date range</button>
  <button type="button" data-analytics-all-dates>All dates</button>
</form>
<p>Dates use <span data-analytics-zone>your device time zone</span>. Leave dates blank for all available evidence.</p>
<p role="status" data-analytics-status>Enable JavaScript to view your private learning evidence.</p>
<button type="button" data-analytics-retry hidden>Retry loading learning evidence</button>
<div data-analytics-data hidden>
  <section aria-labelledby="analytics-summary"><h2 id="analytics-summary">Learning summary</h2>
    <dl class="analytics-metrics" data-analytics-metrics></dl>
  </section>
  <section aria-labelledby="analytics-revision"><h2 id="analytics-revision">Concepts to revisit</h2>
    <ol data-analytics-review></ol>
  </section>
  <div class="analytics-grid">
    <section><h2>Module completion</h2><p data-analytics-breakdown></p>
      <ul class="analytics-bars" data-analytics-modules></ul></section>
    <section><h2>Assessment score trend</h2><p>Graded current attempts, newest first.</p>
      <ol class="analytics-bars" data-analytics-scores></ol>
      <button type="button" data-analytics-more-scores hidden>Show older scores</button></section>
    <section><h2 id="activity-calendar">Learning activity calendar</h2><p>Saved activities per active date. Each timer counts once on its last active date in the selected range.</p>
      <ul class="analytics-calendar" data-analytics-calendar></ul></section>
    <section><h2>Weekly study activity</h2><p>Saved activities grouped into weeks starting Monday.</p>
      <ul class="analytics-bars" data-analytics-weeks></ul></section>
    <section><h2>Learning goals</h2><p>Current day and week, independent of the date filter.</p>
      <ul class="analytics-bars" data-analytics-goals></ul><a href="/academy/roadmap/">Open learning roadmap</a></section>
    <section><h2>Practice history</h2><p>Submitted studio attempts, dated replay decisions and committed scenario decisions appear here. Older undated replays remain in the practice lab.</p>
      <ol data-analytics-practice></ol>
      <button type="button" data-analytics-more-practice hidden>Show older attempts</button></section>
  </div>
  <section><h2>Topic evidence</h2><p>Study, practice and assessment are independent observations. Completion follows the current lesson requirements.</p>
    <ol data-analytics-topics></ol>
    <button type="button" data-analytics-more-topics hidden>Show more topics</button></section>
</div>
<script type="application/json" data-analytics-catalog>''' + json_script(catalog) + "</script></section>"
