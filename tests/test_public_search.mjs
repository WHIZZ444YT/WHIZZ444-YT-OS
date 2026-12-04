import {test} from 'node:test';
import assert from 'node:assert/strict';
import {prepareIndex, search} from '../assets/public-search-core.mjs';

const record = (type, href, title, keywords = '') => ({
  id:type + ':' + href, type, title, href, keywords, scope:'public',
});

test('public search ranks titles, honors aliases and constrains result types', () => {
  const concept = record('concept','/academy/learn/c17/','Inversion Fair Value Gap','IFVG C17');
  const lesson = record('lesson','/ict-futures/academy/ifvg.html','An IFVG example','Inversion C17');
  const index = prepareIndex([lesson,concept,concept]);
  assert.deepEqual(search(index,'inversion').map(row=>row.id),[concept.id,lesson.id]);
  assert.deepEqual(search(index,'IFVG','concept').map(row=>row.id),[concept.id]);
  assert.deepEqual(search(index,'','lesson').map(row=>row.id),[lesson.id]);
  assert.deepEqual(search(index,'unavailable'),[]);
  const library = {...record('page','/academy/videos/','ICT Academy video library'),label:'Academy videos'};
  assert.equal(search(prepareIndex([library]),'videos')[0].href,library.href);
});

test('unknown types, off-site destinations and private records never enter the index', () => {
  const base = record('page','/status/','Platform status');
  assert.deepEqual(prepareIndex([
    {...base,scope:'private',title:'Private fixture'},
    record('page','//external.invalid/','External fixture'),
    record('page','/\\external.invalid/','External fixture'),
    record('page','/account/#journal','Private link'),
    record('secret','/status/','Unknown kind'),
    base,
  ]).map(row=>row.title),['Platform status']);
});
