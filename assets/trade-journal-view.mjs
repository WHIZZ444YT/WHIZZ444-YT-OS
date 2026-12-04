import { legacyClass, matchesJournalFilters, readTradeReview, summarizeTrades, tradeClass, tradeClasses, tradeInstrument, tradeOutcome } from './trade-journal-model.mjs';

const distinct = values => [...new Set(values.filter(Boolean))].sort();
const currencyFor = row => readTradeReview(row)?.currency || 'USD';
const contractFor = row => row.exchange_contract || row.market_id;
const modelFor = row => row.model_id || row.setup_name;
export const tradeMoney = (value, currency) => value === null ? 'Unavailable' :
  new Intl.NumberFormat('en-US', { style: 'currency', currency: /^[A-Z]{3}$/.test(currency) ? currency : 'USD' }).format(value);

export function journalOptions(rows, H) {
  const filterSelect = (label, key, values) => `<label>${label}<select data-journal-filter="${key}"><option value="">All</option>${values.map(value => `<option value="${H(value)}">${H(value)}</option>`).join('')}</select></label>`;
  return `<article class="workspace-card"><h3>Review filters</h3><div class="account-form-grid">
    ${filterSelect('Trade classification', 'classification', [...tradeClasses, legacyClass])}
    ${filterSelect('Currency', 'currency', distinct(rows.map(currencyFor)))}
    ${filterSelect('Instrument', 'instrument', distinct(rows.map(tradeInstrument)))}
    ${filterSelect('Exact contract', 'market', distinct(rows.map(contractFor)))}
    ${filterSelect('Model', 'model', distinct(rows.map(modelFor)))}
    ${filterSelect('Session', 'session', distinct(rows.map(row => row.session_name)))}
    <label>Review period<select id="journalPeriod"><option value="">Custom dates or all history</option><option value="week">This week (UTC)</option><option value="month">This month (UTC)</option></select></label>
    <label>From date (UTC)<input type="date" data-journal-filter="from"></label>
    <label>To date (UTC)<input type="date" data-journal-filter="to"></label>
    </div><p class="small-muted">Dates use close time for closed trades and open time otherwise. Reviews include up to 1,000 recent account rows.</p>
    <p id="journalResultsStatus" role="status" class="small-muted"></p></article>`;
}

function calendarMarkup(days, selected, H) {
  const months = distinct([...days.keys()].map(day => day.slice(0,7))).reverse();
  if (!months.length) return '<p>No dated trades in this review.</p>';
  const month = months.includes(selected) ? selected : months[0];
  const first = new Date(month+'-01T00:00:00Z');
  const last = new Date(Date.UTC(first.getUTCFullYear(),first.getUTCMonth()+1,0)).getUTCDate();
  const leading = (first.getUTCDay()+6)%7;
  const dates = Array.from({length:last},(_, index) => {
    const date = index + 1, day = month+'-'+String(date).padStart(2,'0'), count = days.get(day) || 0;
    return count
      ? `<td><button class="mini-action" data-journal-day="${day}" aria-label="${day}, ${count} ${count===1?'trade':'trades'}">${date}<small>${count}</small></button></td>`
      : `<td>${date}</td>`;
  });
  const cells = Array.from({length:leading},()=>'<td></td>').concat(dates);
  const weeks = Array.from({length:Math.ceil(cells.length/7)},(_,index)=>`<tr>${cells.slice(index*7,index*7+7).join('')}</tr>`);
  return `<label>Calendar month<select id="journalCalendarMonth">${months.map(value=>`<option value="${H(value)}" ${value===month?'selected':''}>${H(value)}</option>`).join('')}</select></label>
    <table class="journal-calendar" aria-label="UTC trade calendar for ${H(month)}"><thead><tr>${['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(day=>`<th scope="col">${day}</th>`).join('')}</tr></thead><tbody>${weeks.join('')}</tbody></table>`;
}

export function journalReview(rows, filters, page, calendarMonth, { H, DATE, icon, metric }) {
  const filtered = rows.filter(row => matchesJournalFilters(row, filters));
  const pageCount = Math.max(1, Math.ceil(filtered.length / 30));
  const shownPage = Math.min(page, pageCount);
  const visible = filtered.slice((shownPage - 1) * 30, shownPage * 30);
  const days = new Map(), cohorts = new Map();
  for (const row of filtered) {
    const at = row.closed_at || row.opened_at;
    if (Number.isFinite(Date.parse(at))) {
      const day = new Date(at).toISOString().slice(0, 10);
      days.set(day, (days.get(day) || 0) + 1);
    }
    const key = JSON.stringify([tradeClass(row), currencyFor(row)]);
    if (!cohorts.has(key)) cohorts.set(key, []);
    cohorts.get(key).push(row);
  }
  const ledger = `<article class="workspace-card"><div class="section-headline"><h3>Trade ledger</h3><span>${filtered.length} entries</span></div>
    ${visible.length ? `<div class="workspace-table-wrap os-component-table" role="region" aria-label="Trade journal table" tabindex="0"><table class="workspace-table"><thead><tr><th>Market</th><th>Side</th><th>Setup</th><th>Classification</th><th>Opened</th><th>Closed</th><th>Net P&amp;L</th><th>R</th><th>Actions</th></tr></thead><tbody>${visible.map(x => {
      const result = tradeOutcome(x);
      return `<tr><td><b>${H(contractFor(x))}</b></td><td>${H(x.side)}</td><td>${H(x.setup_name || '—')}</td><td>${H(tradeClass(x))}</td><td>${H(DATE(x.opened_at))}</td><td>${H(DATE(x.closed_at))}</td><td>${H(tradeMoney(result.net, currencyFor(x)))}</td><td>${result.r === null ? '—' : result.r.toFixed(2) + 'R'}</td><td><button class="mini-action" data-edit-trade="${H(x.id)}">${icon('pencil', 16)} Edit</button> <button class="mini-action danger" data-delete-trade="${H(x.id)}">Delete</button></td></tr>`;
    }).join('')}</tbody></table></div>` : '<div class="empty-cloud">No trades match this review.</div>'}
    ${pageCount > 1 ? `<div class="form-actions"><button type="button" class="mini-action" data-journal-page="${shownPage - 1}" ${shownPage === 1 ? 'disabled' : ''}>Previous page</button><span>Page ${shownPage} of ${pageCount}</span><button type="button" class="mini-action" data-journal-page="${shownPage + 1}" ${shownPage === pageCount ? 'disabled' : ''}>Next page</button></div>` : ''}</article>`;
  const calendar = `<details class="workspace-card"><summary>Trade calendar (UTC)</summary>${calendarMarkup(days, calendarMonth, H)}</details>`;
  const money = (value, currency) => tradeMoney(value, currency);
  const percentage = value => value === null ? 'Unavailable' : (value * 100).toFixed(1) + '%';
  const summary = `<section class="workspace-card" aria-label="Journal performance and mistake analysis"><h3>Performance review</h3><p class="small-muted">Manual account entries. Actual, simulated, hypothetical and unclassified records are reported separately. The date filters define the review window.</p>${[...cohorts].sort().map(([key, trades]) => {
    const [classification, currency] = JSON.parse(key), m = summarizeTrades(trades);
    return `<section><h4>${H(classification)} · ${H(currency)}</h4><p class="small-muted">${m.eligible} eligible closed · ${m.excluded} closed without a known net result · ${m.open} open or undated</p><div class="workspace-metrics">
      ${metric('Win rate', percentage(m.winRate), 'Winners / eligible, including breakevens')}${metric('Average win', money(m.averageWin, currency), 'Profitable closed trades')}
      ${metric('Average loss', money(m.averageLoss, currency), 'Losing closed trades')}${metric('Profit factor', m.profitFactor === null ? 'Unavailable' : m.profitFactor.toFixed(2), 'Gains / absolute losses')}
      ${metric('Expectancy', money(m.expectancy, currency), 'Mean eligible net')}${metric('Net P&L', money(m.net, currency), 'Sum of eligible net')}
      ${metric('Drawdown', money(m.drawdown, currency), 'Maximum peak-to-trough from zero')}${metric('Average R', m.averageR === null ? 'Unavailable' : m.averageR.toFixed(2) + 'R', m.rCount + ' with valid monetary risk')}
      ${metric('Rule adherence', percentage(m.adherence), m.evaluated + ' explicitly evaluated')}
      </div><h5>Mistake analysis</h5>${m.mistakes.length ? '<ul>' + m.mistakes.map(([mistake, count]) => `<li>${H(mistake)} · ${count}</li>`).join('') + '</ul>' : '<p>No mistakes entered for this group.</p>'}</section>`;
  }).join('') || '<p>No matching records to review.</p>'}</section>`;
  return { ledger, calendar, summary, count: filtered.length };
}
