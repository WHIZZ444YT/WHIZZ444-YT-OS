import { addCategories, categories, enableArrows, prepareIndex, renderSearch } from './public-search-core.mjs';

const root = document.getElementById('public-search');
const form = root.querySelector('form');
const { q: field, category } = form.elements;
const status = root.querySelector('[role=status]');
const results = root.querySelector('[data-results]');
const index = prepareIndex(JSON.parse(root.querySelector('script').textContent));

addCategories(category);
enableArrows(root, field, results);
form.hidden = false;
function render() {
  const params = new URLSearchParams(location.search);
  field.value = (params.get('q') || '').slice(0,100);
  const type = params.get('category');
  category.value = Object.hasOwn(categories, type) ? type : '';
  renderSearch(index, field.value, category.value, results, status);
}

form.addEventListener('submit', event => {
  event.preventDefault();
  const next = new URL(location.href);
  for (const [key, value] of [['q',field.value.trim()],['category',category.value]]) {
    if (value) next.searchParams.set(key, value);
    else next.searchParams.delete(key);
  }
  if (next.href !== location.href) history.pushState(null, '', next);
  render();
});
category.addEventListener('change', () => form.requestSubmit());
root.querySelector('[data-clear-search]').addEventListener('click', () => {
  field.value = category.value = '';
  form.requestSubmit();
  field.focus();
});
addEventListener('popstate', render);
render();
