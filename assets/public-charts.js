(() => {
  const form = document.querySelector('#public-chart-controls');
  if (!form) return;
  const [market, comparison, interval] = ['market', 'comparison', 'interval'].map(name => form.elements[name]);
  const slots = [...document.querySelectorAll('[data-chart-slot]')];
  const status = document.querySelector('#public-chart-status');
  const previewButton = form.querySelector('button[type="submit"]');
  const params = new URLSearchParams(location.search);
  const widgets = window.FinanceTradingViewWidgets;
  const previewReady = typeof widgets?.mount === 'function' && typeof widgets?.theme === 'function';
  const dispose = [];
  let previewsRequested = false;
  function applySelection(params) {
    const defaults = {market: 'nq', comparison: '', interval: '15'};
    for (const field of [market, comparison, interval]) {
      const value = params.get(field.name);
      field.value = [...field.options].some(option => option.value === value) ? value : defaults[field.name];
    }
  }

  function syncComparison() {
    for (const option of comparison.options) {
      option.disabled = option.value !== '' && option.value === market.value;
    }
    if (comparison.value === market.value) comparison.value = '';
  }

  function update(mount = false) {
    const selected = [market, comparison];
    const hasHostedPreview = selected.some(field => field.selectedOptions[0]?.dataset.preview === 'pilot');
    previewButton.disabled = !hasHostedPreview || !previewReady;
    previewsRequested = mount && hasHostedPreview && previewReady;
    let mounted = 0;
    slots.forEach((slot, i) => {
      const option = selected[i].selectedOptions[0];
      const symbol = option?.dataset.symbol;
      slot.hidden = !symbol;
      const mountPoint = slot.querySelector('[data-chart-mount]');
      dispose[i]?.();
      dispose[i] = undefined;
      mountPoint.replaceChildren();
      if (!symbol) return;
      slot.querySelector('h2').textContent = option.textContent;
      const external = new URL('https://www.tradingview.com/chart/');
      external.search = new URLSearchParams({symbol, interval: interval.value});
      slot.querySelector('a').href = external.href;
      const context = slot.querySelector('[data-chart-context]');
      if (context) context.textContent = [option.dataset.exchange, symbol,
        symbol.endsWith('!') ? 'Continuous series' : 'Provider symbol',
        'TradingView · delay unconfirmed'].filter(Boolean).join(' · ');
      const profile = slot.querySelector('[data-chart-profile]');
      if (profile) profile.href = '/ict-futures/markets/' + encodeURIComponent(option.value) + '.html';
      if (option.dataset.preview !== "pilot") {
        mountPoint.textContent = "Hosted preview unavailable for this symbol. Contract references and sessions are available on this site.";
        return;
      }
      if (!previewsRequested) return;
      mounted++;
      dispose[i] = widgets.mount(mountPoint, "chart", {
        autosize:true, symbol, interval:interval.value, theme:widgets.theme(),
        locale:"en", style:"1", timezone:"America/New_York", allow_symbol_change:false, save_image:false,
        calendar:false, details:false, hotlist:false
      }, option.textContent + " chart", external.href);
    });
    if (!hasHostedPreview) {
      status.textContent = 'No hosted preview for these selections. Direct chart links are ready.';
    } else if (!previewReady) {
      status.textContent = 'Preview tools unavailable. Use the direct chart links or reload to retry.';
    } else if (mounted) {
      status.textContent = 'Provider previews requested. TradingView controls coverage and delay.';
    } else {
      status.textContent = 'Direct chart links are ready. Load previews to connect to TradingView.';
    }
  }
  form.addEventListener('change', () => {
    syncComparison();
    const next = new URL(location.href);
    for (const field of [market, comparison, interval]) {
      if (field.value) next.searchParams.set(field.name, field.value);
      else next.searchParams.delete(field.name);
    }
    if (next.href !== location.href) history.pushState(null, '', next);
    update();
  });
  form.addEventListener('submit', event => {
    event.preventDefault();
    update(true);
  });
  addEventListener('popstate', () => {
    applySelection(new URLSearchParams(location.search));
    syncComparison();
    update();
  });
  widgets?.onThemeChange?.(() => { if (previewsRequested) update(true); });
  const privatePanel = document.querySelector('#private-candles');
  const enable = privatePanel?.querySelector('[data-enable-private-chart]');
  if (enable) {
    enable.hidden = false;
    let loadFailed = false;
    enable.addEventListener('click', async () => {
      if (loadFailed) { location.reload(); return; }
      enable.disabled = true;
      try {
        await import('./private-candles.mjs');
        const privateForm = privatePanel.querySelector('form');
        privateForm.hidden = false;
        privateForm.elements.csv.focus();
        enable.hidden = true;
      } catch {
        loadFailed = true;
        enable.textContent = 'Reload chart workspace';
        enable.disabled = false;
        privatePanel.querySelector('[role=status]').textContent =
          'Private chart unavailable. Reload the chart workspace to try again.';
        if (document.activeElement === document.body) enable.focus();
      }
    });
  }
  applySelection(params);
  syncComparison();
  form.inert = false;
  update();
})();
