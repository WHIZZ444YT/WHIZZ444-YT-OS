import test from 'node:test';
import assert from 'node:assert/strict';
import {dashboardActivity, dashboardState} from '../assets/academy-dashboard.mjs';

test('dashboard counts saved device records and chooses the latest graded evidence', () => {
  const row = (value, updatedAt) => ({ value, updatedAt });
  const activity = dashboardActivity([{ score: 90, at: '2026-12-01T10:00:00Z' }], {
    notes: [
      row({ title: '', body: 'A study note' }),
      row({ title: 'Title only', body: '' }),
      row({ title: '', body: '', tags: ['liquidity'] }),
      row({ body: 'Deleted', deletedAt: '2026-12-02' }),
      { ...row({ title: 'Removed', body: '' }), tombstone: true },
    ],
    drafts: [row({ assignmentId: 'started', body: 'Work' }), row({ assignmentId: 'done', body: 'Submitted' })],
    submissions: [row({ assignmentId: 'done' })],
    goals: [row({ metric: 'learning-activities', daily: 2, weekly: 8 })],
    bookmarks: [row({ key: 'saved', saved: true }, '2026-12-02T10:00:00Z'), row({ key: 'not-saved', saved: false })],
    assessments: [row({ score: 72, questionCount: 10, submittedAt: '2026-12-02T10:00:00Z' }),
      row({ score: null, questionCount: 0, submittedAt: '2026-12-03T10:00:00Z' })],
  });
  assert.equal(activity.latestQuiz.score,72);
  assert.equal(activity.notes,3);
  assert.equal(activity.drafts,1);
  assert.equal(activity.bookmarks,1);
  assert.equal(activity.recentBookmark,'2026-12-02T10:00:00Z');
  assert.deepEqual(activity.goals,['Daily · 2 activities','Weekly · 8 activities']);
});

test('lesson controller subscribes on published clean URLs and rejects unrelated paths', async t => {
  const routes = [
    ['market-structure', '/ict-futures/academy/market-structure.html', true],
    ['market-structure', '/ict-futures/academy/market-structure', true],
    ['market-structure', '/ict-futures/academy/market-structure/', true],
    ['tutorial-entry-model-replay', '/ict-futures/academy/tutorials/entry-model-replay.html', true],
    ['tutorial-entry-model-replay', '/ict-futures/academy/tutorials/entry-model-replay/', true],
    ['market-structure', '/ict-futures/academy/liquidity/', false],
  ];
  for (const [index, [id, pathname, eligible]] of routes.entries()) {
    await t.test(pathname, async () => {
      let subscriptions = 0;
      const lesson = { dataset: { academyLesson: id }, querySelector: () => null };
      const context = {
        document: { querySelector: selector => selector === 'main[data-academy-lesson]' ? lesson : null },
        location: { pathname },
        window: { addEventListener(name) { if (name === 'academy:progress-updated') subscriptions++; } },
      };
      const descriptors = Object.fromEntries(Object.keys(context).map(key =>
        [key, Object.getOwnPropertyDescriptor(globalThis, key)]));
      try {
        for (const [key, value] of Object.entries(context)) {
          Object.defineProperty(globalThis, key, { configurable: true, value });
        }
        await import('../assets/academy-dashboard.mjs?lesson-route=' + index);
        assert.equal(subscriptions, eligible ? 1 : 0);
      } finally {
        for (const [key, descriptor] of Object.entries(descriptors)) {
          if (descriptor) Object.defineProperty(globalThis, key, descriptor);
          else delete globalThis[key];
        }
      }
    });
  }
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

test('dashboard counts unique first drafts with evidence or partial chart marks', () => {
  const draft = (assignmentId, fields) => ({ value: { assignmentId, body: '', ...fields } });
  const records = {
    assessments: [], goals: [], bookmarks: [], notes: [],
    drafts: [
      draft('reference', { evidence: 'Chart capture' }),
      draft('reference', { body: 'Another copy' }),
      draft('time', { anchors: [{ at: '2026-11-27T14:30' }] }),
      draft('price', { anchors: [{ price: '0' }] }),
      draft('label', { anchors: [{ label: 'Sweep' }] }),
      draft('blank', { body: ' ', evidence: ' ', anchors: [{ at: '', price: '', label: ' ' }] }),
      draft('invalid', { anchors: [null, { price: false }] }),
      draft('', { body: 'Missing ID' }),
    ],
    submissions: [],
  };
  assert.equal(dashboardActivity([], records).drafts, 4);
  records.submissions.push({ value: { assignmentId: 'reference' } });
  assert.equal(dashboardActivity([], records).drafts, 3);
  records.submissions.length = 0;
  records.drafts.splice(1, 1);
  assert.equal(dashboardActivity([], records).drafts, 4);
});
