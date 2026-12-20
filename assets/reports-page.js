(() => {
  const loadFilings = document.getElementById('secAppleLoad');
  const api = window.FINANCE_OS_CONFIG?.apiBase || window.FINANCE_OS_API_BASE;
  if (loadFilings && api) {
    const status = document.getElementById('secAppleStatus');
    const list = document.getElementById('secAppleFilings');
    loadFilings.hidden = false;
    loadFilings.addEventListener('click', async () => {
      loadFilings.disabled = true;
      list.replaceChildren();
      list.hidden = true;
      status.textContent = 'Checking the Apple filings snapshot…';
      try {
        const response = await fetch(api.replace(/\/$/, '') + '/api/v1/sec/filings?cik=0000320193', {
          signal: AbortSignal.timeout(10000), cache: 'no-store',
        });
        if (!response.ok) throw new Error('Snapshot unavailable');
        const { status: state, filings } = await response.json();
        if (state === 'disabled') {
          status.textContent = 'The filings pilot is disabled. Use official EDGAR search below.';
          return;
        }
        if (state === 'empty') {
          status.textContent = 'No filings are available in the snapshot. Use official EDGAR search below.';
          return;
        }
        if (state !== 'ready' || !Array.isArray(filings)) throw new Error('Invalid snapshot');
        for (const filing of filings.slice(0, 12)) {
          if (typeof filing?.sourceUrl !== 'string' ||
              !/^https:\/\/www\.sec\.gov\/Archives\/edgar\/data\/320193\/\d{18}\/[a-z0-9][a-z0-9_.-]{0,149}\.html?$/i.test(filing.sourceUrl)) continue;
          const item = document.createElement('li');
          const link = document.createElement('a');
          link.href = filing.sourceUrl;
          link.textContent = filing.form + ' · ' + filing.accessionNumber;
          item.append(link, ' · Filed ' + filing.filingDate + ' · Report date ' + (filing.reportDate ?? 'not supplied'));
          list.append(item);
        }
        list.hidden = !list.childElementCount;
        status.textContent = list.hidden ? 'No filing links available. Use official EDGAR search below.'
          : 'Recent filings from the SEC EDGAR snapshot.';
      } catch {
        status.textContent = 'The filings snapshot is unavailable. Use official EDGAR search below.';
      } finally {
        loadFilings.disabled = false;
      }
    });
  }

  const filters = document.getElementById('reportFilters');
  if (!filters) return;

  const topic = document.getElementById('reportTopic');
  const publisher = document.getElementById('reportPublisher');
  const result = document.getElementById('reportResult');
  const reports = [...document.querySelectorAll('[data-report-topic]')];

  const clear = document.createElement('button');
  clear.type = 'button';
  clear.id = 'reportClear';
  clear.className = 'secondary-button';
  clear.textContent = 'Clear filters';
  filters.querySelector('.filter-row').append(clear);
  clear.addEventListener('click', () => {
    topic.value = '';
    publisher.value = '';
    updateReports();
    topic.focus();
  });

  function updateReports() {
    clear.disabled = !topic.value && !publisher.value;
    let visible = 0;
    for (const report of reports) {
      const matches = (!topic.value || report.dataset.reportTopic === topic.value)
        && (!publisher.value || report.dataset.reportPublisher === publisher.value);
      report.hidden = !matches;
      if (matches) visible += 1;
    }
    result.textContent = visible
      ? `${visible} of ${reports.length} sources`
      : 'No sources match these filters. Change a filter or clear both to see all sources.';
  }

  filters.addEventListener('change', updateReports);
  topic.disabled = false;
  publisher.disabled = false;
  updateReports();
})();
