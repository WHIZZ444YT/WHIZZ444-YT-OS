import { isLearningUser } from './learning-records.mjs';
import { validDate } from './academy-journal-model.mjs';
import { SCENARIO_CASES } from './academy-scenario-cases.mjs';
import { scenarioPracticeEvents } from './academy-scenario-state.mjs';

export const HOME_ID = '26a066fc-b60c-4189-8bec-cd8579ad5d9a';
export const HOME_KIND = 'personal-workspace';
export const widgets = Object.freeze({
  resume:['Continue learning','/academy/'], lessons:['Recent lessons','/academy/learn/'],
  notes:['Recent notes','/academy/notes/'], journal:['Recent learning journal entries','/academy/journal/'],
  trades:['Recent trade journal entries','/account/#journal'], playbooks:['Saved playbooks','/academy/playbooks/'],
  concepts:['Favorite concepts','/academy/learn/'], videos:['Saved videos','/academy/videos/?resource-collection=saved'],
  watchlists:['Watchlists','/account/#watchlists'], assignments:['Pending assignments','/academy/assignments/'],
  assessments:['Assessment history','/academy/assessments/'], practice:['Recent practice attempts','/academy/practice/'],
  research:['Recent research','/account/#research'], goals:['Learning goals','/academy/roadmap/#study-plan'],
  preferences:['Personal preferences','/account/#account'],
});
export const quickActions = [
  ['Create note','/academy/notes/?new=1'], ['Add learning journal entry','/academy/journal/?new=1'],
  ['Add trade journal entry','/account/#journal/new'], ['Open practice','/academy/practice/'],
  ['Run assessment','/academy/assessments/'], ['Open charts','/charts/'],
  ['Open Risk calculator','/risk/'], ['Review bookmarks','/account/#watchlists/bookmarks'],
];
export const kinds = Object.freeze({
  notes:'learning-note',journal:'learning-reflection',drafts:'assignment-draft',submissions:'assignment-submission',
  assessments:'assessment-attempt',practice:'practice-attempt',chart:'chart-practice',scenarios:'scenario-attempt',
  videos:'library-resource',playbooks:'model-study',goals:'roadmap-goals',
});
const groups = ['lesson','concept','playbook','video','practice','assignment','assessment','note','entry','trade','watchlist','research','destination'];
const label = (value, fallback = '') => typeof value === 'string' && value.trim() ? value.trim().slice(0, 140) : fallback;
const safeRef = /^([a-z-]+:[a-z0-9:_-]{1,120})$/i;
const unique = items => [...new Map(items.filter(Boolean).map(item => [item.id,item])).values()];

export function internalTarget(href) {
  if (typeof href !== 'string' || !href.startsWith('/') || href.startsWith('//') || /[\\\s]/.test(href)) return null;
  try {
    const url = new URL(href,'https://workspace.invalid');
    if(url.origin !== 'https://workspace.invalid') return null;
    url.searchParams.sort();
    return url.pathname + url.search + url.hash;
  } catch { return null; }
}

export function homeSettings(value) {
  const keys = Object.keys(widgets);
  const order = Array.isArray(value?.order) ? value.order.filter(key => keys.includes(key)) : [];
  const hidden = Array.isArray(value?.hidden) ? value.hidden.filter(key => keys.includes(key)) : [];
  const pins = Array.isArray(value?.pins) ? value.pins.flatMap(pin => {
    const target = internalTarget(pin?.target);
    return target && typeof pin.id === 'string' && safeRef.test(pin.id) && groups.includes(pin.id.split(':')[0])
      ? [{ id:pin.id,target }] : [];
  }) : [];
  return { order:[...new Set([...order,...keys])], hidden:[...new Set(hidden)], pins:unique(pins).slice(0,50) };
}

export function pinDestination(value, item) {
  const target = internalTarget(item?.href);
  if (!target || value.pins.some(pin => pin.id === item.id && pin.target === target)) return value;
  if (value.pins.length >= 50 && !value.pins.some(pin=>pin.id===item.id)) return value;
  return homeSettings({...value,pins:[...value.pins.filter(pin=>pin.id!==item.id),{id:item.id,target}]});
}

export function moveItem(items, index, direction) {
  const next = index + direction;
  if (index < 0 || next < 0 || next >= items.length || ![-1,1].includes(direction)) return items;
  const moved = [...items];
  [moved[index],moved[next]]=[moved[next],moved[index]];
  return moved;
}

export function validCatalog(value) {
  return new Map(Object.entries(value || {}).flatMap(([id,item]) => {
    const href = internalTarget(item?.href);
    return safeRef.test(id) && groups.includes(id.split(':')[0]) && href && label(item?.title)
      ? [[id,{ id,title:label(item.title),href }]] : [];
  }));
}

const when = value => typeof value === 'string' && Number.isFinite(Date.parse(value)) ? value : '';
const newest = items => items.filter(Boolean).sort((a,b) => Date.parse(b.at || 0) - Date.parse(a.at || 0));
function ownerLink(kind, id, title, href, at) {
  return isLearningUser(id) ? { id:kind+':'+id,title,href,at:when(at) } : null;
}

export function workspaceEntries(catalog, settings, records, progress, resume, cloud) {
  const fromCatalog = (kind, key, at, extra) => {
    const found = catalog.get(kind+':'+key);
    return found ? {...found,at:when(at),extra} : null;
  };
  const items = kind => records[kind] || [];
  const lessons = newest(progress.map(row=>fromCatalog('lesson',row?.id,row?.at))).filter(row=>row.at);
  const continueTo = fromCatalog('lesson',resume?.id) || lessons[0] || null;
  const notes = newest(items('notes').map(({id,value,updatedAt})=>!value || value.deletedAt || value.archived ? null :
    ownerLink('note',id,label(value?.title,'Untitled note'),'/academy/notes/?note='+id,updatedAt)));
  const journal = newest(items('journal').map(({id,value,updatedAt})=>validDate(value?.studyDate)
    ? ownerLink('entry',id,label(value.session,'Study reflection')+' · '+value.studyDate,'/academy/journal/?entry='+id,updatedAt) : null));
  const trades = newest((cloud.trades || []).map(row=>ownerLink('trade',row.id,label(row.exchange_contract||row.market_id,'Trade'),
    '/account/#journal/trade/'+row.id,row.updated_at||row.opened_at)));
  const watchlists = newest((cloud.lists || []).map(row=>ownerLink('watchlist',row.id,label(row.name,'Watchlist'),'/account/#watchlists',row.updated_at)));
  const research = newest((cloud.notes || []).map(row=>ownerLink('research',row.id,label(row.market,'Research note'),
    '/account/#research/note/'+row.id,row.updated_at||row.created_at)));
  const submitted = new Set(items('submissions').map(({value})=>value?.assignmentId));
  const assignments = unique(newest(items('drafts').map(({value,updatedAt})=>
    label(value?.body) && !submitted.has(value?.assignmentId) ? fromCatalog('assignment',value.assignmentId,updatedAt) : null)));
  const assessments = newest(items('assessments').map(({value})=>when(value?.submittedAt) &&
    Number.isFinite(value?.score) && value.score>=0 && value.score<=100
    ? fromCatalog('assessment',value.setId,value.submittedAt,value.score+'%') : null));
  const practice = newest([
    ...items('practice').map(({value,updatedAt})=>value?.status==='submitted'
      ? fromCatalog('practice',/^lab-(\d+)$/.exec(value.exerciseId)?.[1],updatedAt) : null),
    ...items('chart').filter(({value})=>value?.decisions?.length).map(({updatedAt})=>fromCatalog('practice','13',updatedAt)),
    ...scenarioPracticeEvents(SCENARIO_CASES,items('scenarios')).map(row=>({...row,id:'practice:scenario-'+row.id})),
  ]);
  const videos = newest(items('videos').map(({value,updatedAt})=>value?.saved ? fromCatalog('video',value.key,updatedAt) : null));
  const playbooks = newest(items('playbooks').map(({value,updatedAt})=>
    Array.isArray(value?.revisions) && value.revisions.at(-1)?.snapshot?.bookmark
      ? fromCatalog('playbook',String(value.key).toLowerCase(),updatedAt) : null));
  const goals = items('goals').find(({value})=>value?.metric==='learning-activities')?.value;
  const destinationChoices = quickActions.map(([title,href],index)=>({id:'destination:'+index,title,href}));
  const destinations = new Map([...catalog,...[...notes,...journal,...trades,...watchlists,...research,...destinationChoices].map(item=>[item.id,item])]);
  const pinned = settings.pins.map(pin => {
    const candidate = destinations.get(pin.id);
    return internalTarget(candidate?.href) === pin.target ? candidate : {...pin,missing:true,title:'Unavailable destination'};
  });
  return {
    continueTo, destinations, pinned,
    sections:{ resume:continueTo ? [continueTo] : [], lessons:unique(lessons), notes, journal, trades,
      playbooks:unique([...pinned.filter(item=>!item.missing&&item.id.startsWith('playbook:')),...playbooks]),
      concepts:pinned.filter(item=>!item.missing&&item.id.startsWith('concept:')),
      videos:unique([...pinned.filter(item=>!item.missing&&item.id.startsWith('video:')),...videos]),
      watchlists,assignments,assessments,practice,research,
      goals:[['Daily',goals?.daily],['Weekly',goals?.weekly]].flatMap(([name,count])=>Number.isInteger(count)&&count>0
        ? [{title:name+' · '+count+' activities'}] : []),
      preferences:[label(cloud.timezone)&&{title:'Timezone · '+label(cloud.timezone)},
        ['system','light','dark'].includes(cloud.theme)&&{title:'Theme · '+cloud.theme}].filter(Boolean),
    },
  };
}
