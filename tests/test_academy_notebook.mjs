import assert from 'node:assert/strict';
import test from 'node:test';
import { noteLink, renderNoteMarkdown } from '../assets/academy-notebook-markdown.mjs';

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

test('notebook preview keeps ordinary angle-bracket text literal', t => {
  const created = [];
  const makeNode = tag => ({
    tag,
    parts: [],
    append(...parts) { this.parts.push(...parts); },
    replaceChildren(...parts) { this.parts = parts; },
  });
  const original = Object.getOwnPropertyDescriptor(globalThis, 'document');
  Object.defineProperty(globalThis, 'document', {
    configurable: true,
    value: {
      createDocumentFragment: () => makeNode('fragment'),
      createElement(tag) {
        created.push(tag);
        return makeNode(tag);
      },
    },
  });
  t.after(() => {
    if (original) Object.defineProperty(globalThis, 'document', original);
    else delete globalThis.document;
  });

  const target = makeNode('target');
  const label = '<strong>Ordinary angle-bracket text</strong>';
  renderNoteMarkdown(target, label + ' **Review** [Reference](/academy/learn/)');
  const [paragraph] = target.parts[0].parts;
  const [literal, bold, separator, link] = paragraph.parts;
  assert.equal(literal, label + ' ');
  assert.equal(bold.textContent, 'Review');
  assert.equal(separator, ' ');
  assert.equal(link.href, '/academy/learn/');
  assert.equal(link.textContent, 'Reference');
  assert.deepEqual(created, ['p', 'strong', 'a']);
});
