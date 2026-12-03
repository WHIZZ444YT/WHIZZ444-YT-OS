import assert from 'node:assert/strict';
import test from 'node:test';
import { noteLink } from '../assets/academy-notebook-markdown.mjs';

test('notebook Markdown links admit HTTPS and rooted internal references', () => {
  assert.equal(noteLink('/academy/learn/#learning-paths'), '/academy/learn/#learning-paths');
  assert.equal(noteLink('https://www.youtube.com/watch?v=abcdefghijk&t=20s'),
    'https://www.youtube.com/watch?v=abcdefghijk&t=20s');
  for (const raw of ['javascript:alert(1)', 'data:text/html,code', 'http://example.org',
    '//example.org', '/\\example.org', 'https://user:pass@example.org', '/academy/\n',
    '/\texample.org', 'https://example.org/a b']) {
    assert.equal(noteLink(raw), null, raw);
  }
});
