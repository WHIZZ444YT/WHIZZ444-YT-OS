import test from 'node:test';
import assert from 'node:assert/strict';
import {dashboardState} from '../assets/academy-dashboard.mjs';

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
