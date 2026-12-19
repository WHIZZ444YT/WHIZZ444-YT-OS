import test from 'node:test';
import assert from 'node:assert/strict';
import { exportBackup, planRestore, csvCell, exportMarkdown, validateBackup } from '../assets/learning-backup-format.mjs';
import { syncBackoff } from '../assets/learning-cloud.mjs';

const owner = 'guest';
const note = {
  owner, id:'c7000000-0000-4000-8000-000000000001',
  opId:'c7000000-0000-4000-8000-000000000002', schemaVersion:1, revision:1,
  kind:'learning-note', updatedAt:'2026-12-04T12:00:00Z',
  value:{ title:'=test', body:'[open](https://example.invalid)', tags:[], context:'',related:'',video:'',lessonId:null,seconds:null,screenshot:null,pinned:false,favorite:false,archived:false,deletedAt:null },
};

test('device backup preserves IDs and content, identifies conflicts, and rejects unsafe inputs', () => {
  const backup = exportBackup(owner,[note]);
  assert.deepEqual(planRestore(JSON.parse(JSON.stringify(backup)),owner,[]).additions,[note]);
  const screenshot = {...note,value:{...note.value,screenshot:{name:'fixture.png',data:'data:image/png;base64,'+'A'.repeat(400000)}}};
  assert.deepEqual(planRestore(exportBackup(owner,[screenshot]),owner,[]).additions,[screenshot]);
  const identical = planRestore(backup,owner,[note]);
  assert.equal(identical.counts.identical,1);
  const changed = {...note,value:{...note.value,title:'New on device'}};
  const conflict = planRestore(backup,owner,[changed]);
  assert.deepEqual(conflict.conflicts,[{local:changed,incoming:note}]);
  assert.throws(() => validateBackup({...backup,version:2},owner),/Unsupported/);
  assert.throws(() => validateBackup(backup,'c7000000-0000-4000-8000-000000000050'),/different/);
  assert.throws(() => validateBackup({...backup,counts:{}},owner),/counts/);
  assert.equal(planRestore({...backup,records:[note,note]},owner,[]).counts.rejected,1);
  assert.equal(planRestore({...backup,records:[{...note,value:{...note.value,refreshToken:'test'}}]},owner,[]).counts.rejected,1);
  const review = {...note,kind:'assignment-self-review',value:{assignmentId:'C01',
    submissionId:'c7000000-0000-4000-8000-000000000040',selfRatings:{}}};
  assert.equal(planRestore(exportBackup(owner,[review]),owner,[]).counts.rejected,1);
});

test('CSV protects formula controls and Markdown renders user links as text', () => {
  for (const value of ['=1',' +1','\ttext','@cmd','-1','\u200b=1']) assert.ok(csvCell(value).startsWith("\"'"));
  assert.equal(csvCell('a,"b"'),'"a,""b"""');
  assert.match(exportMarkdown([note]),/^    .*"\[open\]\(https:\/\/example.invalid\)"/m);
});

test('transient retry grows exponentially with capped jitter', () => {
  assert.equal(syncBackoff(0,0),500);
  assert.equal(syncBackoff(2,1),4000);
  assert.equal(syncBackoff(30,1),60000);
  assert.equal(syncBackoff(30,0),30000);
});

test('restore rejects coerced record types and impossible calendar dates', () => {
  const backup = exportBackup(owner, [note]);
  const invalid = '2026-02-29T12:00:00Z';
  for (const row of [
    { ...note, kind: [note.kind] },
    { ...note, updatedAt: invalid },
    { ...note, kind: 'learning-reflection', value: { studyDate: '2026-04-31', timeZone: 'UTC' } },
    { ...note, kind: 'learning-reflection', value: { studyDate: ['2024-02-29'], timeZone: 'UTC' } },
  ]) {
    const plan = planRestore({ ...backup, records: [row], counts: { [row.kind]: 1 } }, owner, []);
    assert.equal(plan.counts.rejected, 1);
    assert.deepEqual(plan.additions, []);
  }
  assert.throws(() => validateBackup({ ...backup, exportedAt: invalid }, owner), /corrupt/);
  const leap = { ...note, updatedAt: '2024-02-29T23:59:59.123456+00:00',
    kind: 'learning-reflection', value: { studyDate: '2024-02-29', timeZone: 'UTC' } };
  assert.deepEqual(planRestore(exportBackup(owner, [leap]), owner, []).additions, [leap]);
});
