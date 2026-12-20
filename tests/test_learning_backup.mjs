import test from 'node:test';
import assert from 'node:assert/strict';
import { exportBackup, planRestore, csvCell, exportCsv, exportMarkdown, validateBackup } from '../assets/learning-backup-format.mjs';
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

test('restore rejects calendar rollover without losing valid leap-day timestamps', () => {
  const backup = exportBackup(owner, [note]);
  const rowsAt = updatedAt => ({ ...backup, records: [{ ...note, updatedAt }] });
  for (const date of ['2025-02-29T10:30:00Z', '2024-02-30T12:00:00.000Z', '2026-04-31T00:00:00+00:00']) {
    assert.throws(() => validateBackup({ ...backup, exportedAt: date }, owner), /corrupt/);
    const plan = planRestore(rowsAt(date), owner, [note]);
    assert.equal(plan.counts.rejected, 1);
    assert.deepEqual(plan.conflicts, []);
    assert.deepEqual(planRestore(rowsAt(date), owner, []).additions, []);
  }
  const reflection = { ...note, kind: 'learning-reflection', value: { studyDate: '2024-02-29', timeZone: 'UTC' } };
  const journal = exportBackup(owner, [reflection]);
  assert.deepEqual(planRestore(journal, owner, []).additions, [reflection]);
  journal.records[0].value.studyDate = '2025-02-29';
  assert.equal(planRestore(journal, owner, []).counts.rejected, 1);
  const valid = rowsAt('2024-02-29T23:59:59.123456+00:00');
  assert.deepEqual(planRestore(valid, owner, []).additions, valid.records);
  assert.equal(planRestore(valid, owner, [note]).counts.conflicting, 1);
});

test('restore requires a string record type even when an array matches a known name', () => {
  const backup = exportBackup(owner, [note]);
  const malformed = { ...backup, records: [{ ...note, kind: [note.kind] }] };
  for (const local of [[], [note]]) {
    const plan = planRestore(malformed, owner, local);
    assert.equal(plan.counts.rejected, 1);
    assert.deepEqual(plan.additions, []);
    assert.deepEqual(plan.conflicts, []);
  }
});

test('readable exports distinguish deletion markers and preserve revision and UTC metadata', () => {
  const removed = { ...note, tombstone: true, value: null, revision: 2 };
  const csv = exportCsv([note, removed]).split('\r\n');
  assert.equal(csv[0], '"ID","Type","Revision","Updated UTC","Content","Status"');
  assert.ok(csv[1].endsWith(',"Saved"'));
  assert.equal(csv[2], '"' + note.id + '","learning-note","2","' + note.updatedAt + '","null","Deleted"');
  const markdown = exportMarkdown([removed]);
  assert.ok(markdown.includes('Deleted · Revision 2 · Updated UTC ' + note.updatedAt));
  assert.doesNotMatch(markdown, /null|example.invalid/);
  assert.ok(exportMarkdown([note]).includes('Saved · Revision 1'));
  assert.equal(exportBackup(owner, [removed]).records[0].tombstone, true);
});

test('only recovery JSON retains pending revisions for a removed account note', () => {
  const account = 'b9000000-0000-4000-8000-000000000001';
  const previous = { ...note, owner: account };
  const removed = { ...previous, tombstone: true, value: null, revision: 2,
    opId: 'c7000000-0000-4000-8000-000000000003' };
  const backup = exportBackup(account, [removed, note], [previous, removed]);
  assert.deepEqual(backup.records, [removed]);
  assert.deepEqual(validateBackup(backup, account).pending, [previous, removed]);
  assert.doesNotMatch(exportMarkdown(backup.records), /example.invalid/);
  assert.doesNotMatch(exportCsv(backup.records), /example.invalid/);
});
