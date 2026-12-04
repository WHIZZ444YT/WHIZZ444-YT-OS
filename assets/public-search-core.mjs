export const categories = Object.freeze({
  page:'Public pages', concept:'ICT concepts', lesson:'Lessons', playbook:'Playbooks', model:'Entry Models',
  practice:'Practice modules', resource:'Resources', video:'Videos', podcast:'Podcasts', mentor:'Mentors',
  instrument:'Futures instruments', report:'Public reports',
});
const quick = [
  {title:'Futures Desk',href:'/futures-intelligence/',type:'page'},
  {title:'ICT Academy',href:'/academy/',type:'page'},
  {title:'Charts',href:'/charts/',type:'page'},
  {title:'Futures News',href:'/news/',type:'page'},
  {title:'COT & Positioning',href:'/research/positioning/',type:'page'},
];
const words = query => query.normalize('NFKC').toLowerCase().match(/[\p{L}\p{N}]+/gu) || [];
const element = (tag, text) => {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  return node;
};

export function prepareIndex(records) {
  if (!Array.isArray(records)) throw new TypeError('Invalid public search index');
  const unique = new Map();
  for (const row of records) {
    if (row?.scope !== 'public' || !Object.hasOwn(categories, row.type) ||
        typeof row.title !== 'string' || typeof row.href !== 'string' ||
        !/^\/(?!\/)/.test(row.href) || /[\\\s]/.test(row.href) ||
        row.id !== row.type + ':' + row.href) continue;
    const path = new URL(row.href, 'https://search.invalid');
    if (path.origin !== 'https://search.invalid' || path.pathname.startsWith('/account/') && path.hash) continue;
    if (!unique.has(row.href)) unique.set(row.href, {
      ...row, titleWords: words(row.title),
      terms: words([row.title, row.keywords, row.label, categories[row.type]].join(' ')),
    });
  }
  return [...unique.values()];
}

export function search(index, query, category = '') {
  const tokens = words(query);
  if (!tokens.length && !category) return [];
  return index.flatMap((row, order) => {
    if (category && row.type !== category || !tokens.every(token => row.terms.some(term => term.includes(token)))) return [];
    const score = tokens.reduce((sum, token) => sum + (row.titleWords.includes(token) ? 4 :
      row.titleWords.some(term => term.startsWith(token)) ? 2 : 0), 0);
    return [{row,order,score}];
  }).sort((a,b) => b.score - a.score || a.order - b.order).map(v => v.row);
}

export function addCategories(select) {
  for (const [value, name] of Object.entries(categories)) select.add(new Option(name, value));
}

function highlight(link, title, query) {
  const tokens = [...new Set(words(query))].sort((a,b) => b.length - a.length);
  if (!tokens.length) { link.textContent = title; return; }
  let start = 0;
  for (const match of title.matchAll(new RegExp(tokens.join('|'), 'giu'))) {
    link.append(title.slice(start, match.index), element('mark', match[0]));
    start = match.index + match[0].length;
  }
  link.append(title.slice(start));
}

function list(rows, query) {
  const ul = element('ul');
  for (const row of rows) {
    const li = element('li');
    const link = element('a');
    link.href = row.href;
    highlight(link, row.title, query);
    li.append(link);
    if (row.label) li.append(' · ' + row.label);
    ul.append(li);
  }
  return ul;
}

export function renderSearch(index, query, category, results, status, limit = 30) {
  const matches = search(index, query, category);
  const emptyQuery = !words(query).length && !category;
  const displayed = matches.slice(0, limit);
  status.textContent = emptyQuery ? 'Type a topic, symbol or lesson ID, or choose a category.' :
    !matches.length ? 'No results. Try a symbol, a lesson ID or a different category.' :
      matches.length + (matches.length === 1 ? ' result.' : ' results.') +
      (matches.length > limit ? ' Showing the first ' + limit + '.' : '');
  const sections = [];
  for (const type of new Set(displayed.map(row => row.type))) {
    const section = element('section');
    section.append(element('h2', categories[type]), list(displayed.filter(row => row.type === type), query));
    sections.push(section);
  }
  results.replaceChildren(...sections);
  if (emptyQuery || !matches.length) {
    results.append(element('h2', 'Quick navigation'), list(quick, ''));
  }
}

export function enableArrows(root, field, results) {
  root.addEventListener('keydown', event => {
    if (!['ArrowDown','ArrowUp'].includes(event.key) || event.altKey || event.ctrlKey || event.metaKey) return;
    const links = [...results.querySelectorAll('a[href]')];
    const at = links.indexOf(event.target);
    if (!links.length || (event.target !== field && at === -1)) return;
    event.preventDefault();
    const next = at < 0 ? (event.key === 'ArrowDown' ? 0 : links.length - 1) :
      at + (event.key === 'ArrowDown' ? 1 : -1);
    (links[next] || field).focus();
  });
}
