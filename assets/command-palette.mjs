import { addCategories, enableArrows, prepareIndex, renderSearch } from './public-search-core.mjs';
import { cycleDialogFocus } from './dialog-focus.mjs';

let index;
let active;

export function openPalette(opener) {
  if (active) { active.field.focus(); return; }
  const dialog = document.createElement('dialog');
  dialog.className = 'os-command-palette';
  dialog.setAttribute('aria-labelledby', 'os-command-title');
  dialog.innerHTML = `<header><h2 id="os-command-title">Search the site</h2><button type="button" data-close>Close</button></header>
    <form role="search" aria-label="Command palette">
      <label>Search public content <input name="q" type="search" maxlength="100" placeholder="Try NQ, FVG or COT"></label>
      <label>Category <select name="category" aria-label="Category"><option value="">All categories</option></select></label>
    </form><p role="status"></p><button type="button" data-retry hidden>Retry search</button>
    <div data-palette-results></div><a href="/search/">Open full search</a>`;
  const form = dialog.querySelector('form');
  const {q:field,category} = form.elements;
  const status = dialog.querySelector('[role=status]');
  const results = dialog.querySelector('[data-palette-results]');
  const retry = dialog.querySelector('[data-retry]');
  const state = {field, dialog};
  active = state;
  let request;

  function render() {
    if (index) renderSearch(index, field.value, category.value, results, status, 12);
  }
  async function load() {
    if (index) { render(); return; }
    request?.abort();
    const controller = new AbortController();
    request = controller;
    retry.hidden = true;
    status.textContent = 'Loading public search…';
    const deadline = setTimeout(() => controller.abort(), 8000);
    try {
      const response = await fetch('/data/public-search.json', {signal:controller.signal});
      if (!response.ok) throw new Error('Search index unavailable');
      const records = prepareIndex(await response.json());
      if (!records.length) throw new Error('Search index is empty');
      if (active !== state || request !== controller) return;
      if (controller.signal.aborted) throw new Error('Search request timed out');
      index = records;
      render();
    } catch {
      if (active !== state || request !== controller) return;
      status.textContent = 'Search is unavailable. Retry or open full search to browse the directory.';
      retry.hidden = false;
    } finally {
      clearTimeout(deadline);
    }
  }
  function dispose(restoreFocus) {
    if (active !== state) return;
    active = undefined;
    request?.abort();
    window.removeEventListener('pagehide', leave);
    dialog.remove();
    if (restoreFocus && opener?.isConnected) opener.focus();
  }
  function leave() { dispose(false); }
  addCategories(category);
  enableArrows(dialog, field, results);
  dialog.addEventListener('keydown', cycleDialogFocus);
  dialog.addEventListener('close', () => dispose(true), {once:true});
  dialog.addEventListener('cancel', event => { event.preventDefault(); dispose(true); });
  dialog.querySelector('[data-close]').addEventListener('click', () => dispose(true));
  retry.addEventListener('click', () => {
    field.focus();
    load();
  });
  form.addEventListener('input', render);
  form.addEventListener('submit', event => {
    event.preventDefault();
    results.querySelector('a')?.focus();
  });
  window.addEventListener('pagehide', leave, {once:true});
  document.body.append(dialog);
  dialog.showModal();
  field.focus();
  load();
}
