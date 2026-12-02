import assert from 'node:assert/strict';
import test from 'node:test';
import { pathPosition } from '../assets/academy-roadmap.mjs';

test('required completion follows stable IDs across reorder and version changes', () => {
  const first = { id: 'lesson-a', progress: { id: 'a', version: 2 } };
  const second = { id: 'lesson-b', progress: { id: 'b', version: 3 } };
  const optional = { id: 'learn-c01' };
  const progress = [
    { id: 'a', version: 2, status: 'completed' },
    { id: 'b', version: 2, status: 'completed' },
    { id: 'missing', version: 1, status: 'completed' },
  ];
  for (const sequence of [[first, optional, second], [second, first, optional]]) {
    const result = pathPosition(sequence, progress, 'missing');
    assert.equal(result.completed, 1);
    assert.equal(result.required, 2);
    assert.equal(result.current.id, 'lesson-b');
    assert.equal(result.states.get('lesson-a'), 'Complete');
    assert.equal(result.states.get('lesson-b'), 'Earlier version');
    assert.equal(result.states.has('learn-c01'), false);
    const complete = pathPosition(sequence, [...progress, { id: 'b', version: 3, status: 'completed' }]);
    assert.equal(complete.completed, 2);
    assert.equal(complete.current, undefined);
  }
});
