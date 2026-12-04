import { test } from 'node:test';
import assert from 'node:assert/strict';
import report, { safeFailure } from '../scripts/qa_test_evidence.mjs';

test('Node diagnostic artifacts discard fixture messages, raw stack and caller path', async () => {
  const raw = 'private-fixture-token';
  const error = new Error(raw);
  error.name = 'AssertionError';
  const expected = {kind:'AssertionError', source:'test_fixture.mjs', line:5};
  assert.deepEqual(safeFailure(error, '/private/test_fixture.mjs', 5), expected);
  const events = [
    {type:'test:fail', data:{file:'/private/test_fixture.mjs',line:5,details:{error:{cause:error}}}},
    {type:'test:summary', data:{counts:{tests:2,passed:1,failed:1,skipped:0,cancelled:0,todo:0}}},
  ];
  const buffer = [];
  for await (const output of report(events)) buffer.push(output);
  const text = buffer.join('');
  assert.ok(!text.includes(raw));
  assert.ok(!text.includes('/private/'));
  assert.deepEqual(JSON.parse(text).failures, [expected]);
  assert.equal(JSON.parse(text).counts.failed, 1);
});
