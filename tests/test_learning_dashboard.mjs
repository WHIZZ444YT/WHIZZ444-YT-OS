import test from 'node:test';
import assert from 'node:assert/strict';
import {dashboardActivity, dashboardState} from '../assets/academy-dashboard.mjs';

test('dashboard counts saved device records and chooses the latest graded evidence', () => {
  const row = (value, updatedAt) => ({ value, updatedAt });
  const activity = dashboardActivity([{ score: 90, at: '2026-12-01T10:00:00Z' }], {
    notes: [row({ body: 'A study note' }), row({ body: ' ' }), row({ body: 'Deleted', deletedAt: '2026-12-02' })],
    drafts: [row({ assignmentId: 'started', body: 'Work' }), row({ assignmentId: 'done', body: 'Submitted' })],
    submissions: [row({ assignmentId: 'done' })],
    goals: [row({ metric: 'learning-activities', daily: 2, weekly: 8 })],
    bookmarks: [row({ key: 'saved', saved: true }, '2026-12-02T10:00:00Z'), row({ key: 'not-saved', saved: false })],
    assessments: [row({ score: 72, questionCount: 10, submittedAt: '2026-12-02T10:00:00Z' }),
      row({ score: null, questionCount: 0, submittedAt: '2026-12-03T10:00:00Z' })],
  });
  assert.equal(activity.latestQuiz.score,72);
  assert.equal(activity.notes,1);
  assert.equal(activity.drafts,1);
  assert.equal(activity.bookmarks,1);
  assert.equal(activity.recentBookmark,'2026-12-02T10:00:00Z');
  assert.deepEqual(activity.goals,['Daily · 2 activities','Weekly · 8 activities']);
});

const lessons = [{id:'first',title:'First',version:2},{id:'second',title:'Second',version:3}];
const tracks = [{name:'Track',sequence:['first','second']}];
const complete = (id,version) => ({id,version,status:'completed',at:'2026-12-02T00:00:00Z'});

test('fresh, resume, stale catalog and all-complete paths',()=>{
  assert.equal(dashboardState(lessons,tracks,[],null).label,'Start learning');
  assert.equal(dashboardState(lessons,tracks,[],'second').choice.id,'second');
  assert.equal(dashboardState(lessons,tracks,[complete('first',2),complete('unknown',2)],'missing').choice.id,'second');
  assert.equal(dashboardState(lessons,tracks,[complete('first',1)],null).done,0);
  const all = dashboardState(lessons,tracks,[complete('first',2),complete('second',3)],'second');
  assert.equal(all.label,'Review the curriculum');
  assert.equal(all.choice,undefined);
  assert.equal(all.modulesDone,1);
});
