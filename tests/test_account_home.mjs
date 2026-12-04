import test from 'node:test';
import assert from 'node:assert/strict';
import { homeSettings, internalTarget, moveItem, pinDestination, validCatalog, widgets, workspaceEntries } from '../assets/account-home-model.mjs';

const uid = '036a2c1e-cbcc-4caf-b647-3106dbd9fe19';
const time = '2026-12-03T12:00:00Z';
const catalog = validCatalog({
  'lesson:liquidity': {href:'/ict-futures/academy/liquidity.html',title:'Liquidity'},
  'concept:c01': {href:'/academy/learn/c01/',title:'Liquidity foundations'},
  'playbook:p01': {href:'/academy/playbooks/p01/',title:'Playbook one'},
  'video:test': {href:'/academy/videos/?resource=test',title:'Example video'},
  'assignment:lesson:liquidity': {href:'/academy/assignments/?assignment=lesson%3Aliquidity',title:'Liquidity assignment'},
  'assessment:liquidity': {href:'/academy/assessments/?set=liquidity',title:'Liquidity assessment'},
  'practice:11': {href:'/academy/practice/11/',title:'Chart annotations'},
});

test('pins deduplicate canonical targets and ordered widgets recover known defaults', () => {
  const start = homeSettings({order:['notes','notes','obsolete'],hidden:['trades','obsolete']});
  assert.equal(start.order[0],'notes');
  assert.equal(start.order.length,Object.keys(widgets).length);
  assert.deepEqual(start.hidden,['trades']);
  const target = {id:'video:test',href:'/academy/videos/?resource=test&kind=official'};
  const pinned = pinDestination(start,target);
  assert.strictEqual(pinDestination(pinned,{...target,href:'/academy/videos/?kind=official&resource=test'}),pinned);
  assert.equal(pinned.pins.length,1);
  assert.deepEqual(moveItem(['one','two','three'],1,-1),['two','one','three']);
  assert.strictEqual(pinDestination(pinned,{id:'destination:x',href:'//example.org/'}),pinned);
  assert.equal(internalTarget('/\\example.org/'),null);
  assert.equal(internalTarget('https://example.org/'),null);
});

test('private records drive summaries and unavailable pins never reuse old private labels', () => {
  const records = {
    notes:[{id:uid,value:{title:'Private note'},updatedAt:time}],
    journal:[{id:uid,value:{studyDate:'2026-12-03',session:'Replay review'},updatedAt:time}],
    videos:[{value:{key:'test',saved:true},updatedAt:time}],
    playbooks:[{value:{key:'P01',revisions:[{snapshot:{bookmark:true}}]},updatedAt:time}],
    drafts:[{value:{assignmentId:'lesson:liquidity',body:'My draft'},updatedAt:time}],
    assessments:[{value:{setId:'liquidity',score:86,submittedAt:time}}],
    practice:[{value:{exerciseId:'lab-11',status:'submitted'},updatedAt:time}],
    goals:[{value:{metric:'learning-activities',daily:2,weekly:5}}],
  };
  const cloud = { trades:[{id:uid,market_id:'MNQZ6',updated_at:time}],
    lists:[{id:uid,name:'My watchlist'}],notes:[{id:uid,market:'Rates notes'}],theme:'dark',timezone:'Asia/Kolkata' };
  const progress = [{id:'liquidity',at:time}];
  const settings = pinDestination(homeSettings(),{id:'trade:'+uid,href:'/account/#journal/trade/'+uid});
  const result = workspaceEntries(catalog,settings,records,progress,{id:'liquidity'},cloud);
  assert.deepEqual(Object.values(result.sections).map(rows=>rows[0]?.title),[
    'Liquidity','Liquidity','Private note','Replay review · 2026-12-03','MNQZ6','Playbook one',undefined,'Example video',
    'My watchlist','Liquidity assignment','Liquidity assessment','Chart annotations','Rates notes','Daily · 2 activities','Timezone · Asia/Kolkata',
  ]);
  assert.equal(result.pinned[0].title,'MNQZ6');
  const removed = workspaceEntries(catalog,homeSettings(),records,progress,null,cloud);
  assert.equal(removed.sections.trades[0].title,'MNQZ6');
  const anotherOwner = workspaceEntries(catalog,settings,{},[],null,{});
  assert.equal(anotherOwner.pinned[0].title,'Unavailable destination');
  assert.equal(anotherOwner.sections.trades.length,0);
  assert.equal(anotherOwner.sections.notes.length,0);
  const submitted = workspaceEntries(catalog,homeSettings(),{...records,submissions:[{value:{assignmentId:'lesson:liquidity'}}]},[],null,{});
  assert.equal(submitted.sections.assignments.length,0);
});
