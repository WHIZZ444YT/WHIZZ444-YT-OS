(() => {
  const root = document.querySelector('[data-market-profiles]');
  if (!root) return;
  const form = root.querySelector('form');
  const { q, tier } = form.elements;
  const cards = [...root.querySelectorAll('[data-market-profile]')];
  const status = root.querySelector('[role=status]');
  const symbols = new Map();
  for (const card of cards) {
    symbols.set(card.dataset.marketProfile, card);
    const codes = card.querySelector('h3').textContent.split('·')[1] || '';
    for (const code of codes.split('/')) {
      if (code.trim()) symbols.set(code.trim().toLowerCase(), card);
    }
  }
  const clear = document.createElement('button');
  clear.type = 'button';
  clear.className = 'secondary-button';
  clear.textContent = 'Clear filters';
  form.append(clear);
  const url = new URL(location.href);
  const preset = url.searchParams.get('market')?.toLowerCase();
  if (symbols.has(preset)) q.value = preset.toUpperCase();
  const level = url.searchParams.get('tier');
  if ([...tier.options].some(option => option.value === level)) tier.value = level;

  function update(event) {
    const query = q.value.trim().toLowerCase();
    const exact = symbols.get(query);
    for (const card of cards) {
      const matches = exact ? card === exact : card.textContent.toLowerCase().includes(query);
      card.hidden = !matches || Boolean(tier.value && tier.value !== card.dataset.tier);
    }
    const count = cards.filter(card => !card.hidden).length;
    status.textContent = count
      ? count + ' matching contract profile' + (count === 1 ? '' : 's')
      : 'No contracts match. Try another symbol or clear the filters.';
    clear.disabled = !q.value && !tier.value;
    if (event) {
      // Keep shareable selections on reload without exposing free-text searches.
      const next = new URL(location.href);
      if (exact) next.searchParams.set('market', query);
      else next.searchParams.delete('market');
      if (tier.value) next.searchParams.set('tier', tier.value);
      else next.searchParams.delete('tier');
      if (next.href !== location.href) history.replaceState(history.state, '', next);
    }
  }
  clear.addEventListener('click', event => {
    q.value = '';
    tier.value = '';
    update(event);
    q.focus();
  });
  form.hidden = false;
  form.addEventListener('input', update);
  form.addEventListener('submit', event => { event.preventDefault(); update(event); });
  update();
})();
