import { parseMoneyMicros } from './futures-risk-engine.mjs';

export const tradeClasses = ['actual', 'simulated', 'hypothetical'];
export const legacyClass = 'unclassified';
const microsPerUnit = 1000000;
const numeric = value => typeof value === 'number' || typeof value === 'string' && value.trim()
  ? (Number.isFinite(Number(value)) ? Number(value) : null) : null;

export function readTradeReview(row) {
  const review = row?.evidence?.journalReview;
  return review?.version === 1 && [legacyClass, ...tradeClasses].includes(review.classification) ? review : null;
}

export function tradeClass(row) {
  return readTradeReview(row)?.classification ?? (row.source_backtest_id ? 'hypothetical' : legacyClass);
}

export function tradeInstrument(row) {
  const value = readTradeReview(row)?.instrument;
  if (typeof value === 'string' && value.trim()) return value.trim();
  const contract = row.exchange_contract || row.market_id || '';
  return /^([A-Z0-9]+)[FGHJKMNQUVXZ]\d{1,4}$/.exec(contract)?.[1] || contract;
}

function micros(value) {
  try {
    if (numeric(value) === null) return null;
    const raw = String(value).trim().replace(/^(-?)\./, (_, sign) => sign + '0.');
    return raw.startsWith('-') ? -parseMoneyMicros(raw.slice(1)) : parseMoneyMicros(raw);
  } catch {
    return null;
  }
}

function priceUnits(value) {
  const number = numeric(value);
  if (number === null) return null;
  let raw = String(value).trim();
  if (/e/i.test(raw)) raw = number.toFixed(12);
  raw = raw.replace(/^(-?)\./, (_, sign) => sign + '0.');
  const match = /^(-?)(\d{1,15})(?:\.(\d{1,12}))?$/.exec(raw);
  if (!match) return null;
  const [, sign, whole, decimal = ''] = match;
  return BigInt(sign + whole + decimal.padEnd(12, '0'));
}

export function tradeOutcome(row) {
  if (!Number.isFinite(Date.parse(row.closed_at))) return { gross: null, net: null, r: null };
  const review = readTradeReview(row);
  if (!review || review.classification === legacyClass) {
    const fees = numeric(row.fees);
    const net = fees !== null && fees >= 0 ? numeric(row.net_pnl) : null;
    const risk = numeric(row.planned_risk_usd);
    return { gross: numeric(row.gross_pnl), net, r: net !== null && risk > 0 ? net / risk : null };
  }
  const quantity = numeric(row.quantity);
  const [entry, exit, tick] = [row.entry_price, row.exit_price, row.tick_size].map(priceUnits);
  const [tickValue, fees, slippage, risk] = [review.tickValue, review.fees, review.slippage, review.plannedRisk].map(micros);
  const unknown = { gross: null, net: null, r: null };
  if (entry === null || exit === null || !(tick > 0n) || !(tickValue > 0n) ||
      !Number.isSafeInteger(quantity) || quantity < 1 || !['long', 'short'].includes(row.side)) return unknown;
  const distance = row.side === 'long' ? exit - entry : entry - exit;
  if (distance % tick !== 0n) return unknown;
  const grossMicros = distance / tick * tickValue * BigInt(quantity);
  const gross = Number(grossMicros) / microsPerUnit;
  const cost = review.slippageMode === 'in-fills' ? 0n : review.slippageMode === 'modeled' ? slippage : null;
  if (fees === null || fees < 0n || cost === null || cost < 0n) return { ...unknown, gross };
  const net = Number(grossMicros - fees - cost) / microsPerUnit;
  return { gross, net, r: risk > 0n ? net / (Number(risk) / microsPerUnit) : null };
}

export function matchesJournalFilters(row, filters) {
  const { classification, currency, instrument, market, model, session, from, to } = filters;
  const timestamp = row.closed_at || row.opened_at;
  const day = Number.isFinite(Date.parse(timestamp)) ? new Date(timestamp).toISOString().slice(0, 10) : '';
  return (!classification || classification === tradeClass(row)) &&
    (!currency || currency === (readTradeReview(row)?.currency || 'USD')) &&
    (!instrument || instrument === tradeInstrument(row)) &&
    (!market || market === (row.exchange_contract || row.market_id)) &&
    (!model || model === (row.model_id || row.setup_name)) &&
    (!session || session === row.session_name) &&
    (!from || day && day >= from) && (!to || day && day <= to);
}

export function summarizeTrades(rows) {
  const eligible = [], mistakes = new Map();
  let closed = 0, evaluated = 0, followed = 0;
  for (const row of rows) {
    const review = readTradeReview(row);
    const mistake = typeof review?.mistake === 'string' && review.mistake.trim();
    if (mistake) mistakes.set(mistake, (mistakes.get(mistake) || 0) + 1);
    if (typeof row.rule_adherence === 'boolean') {
      evaluated += 1;
      if (row.rule_adherence) followed += 1;
    }
    if (!Number.isFinite(Date.parse(row.closed_at))) continue;
    closed += 1;
    const result = tradeOutcome(row);
    if (result.net !== null) eligible.push({ ...result, at: Date.parse(row.closed_at), id: row.id });
  }
  eligible.sort((a, b) => a.at - b.at || String(a.id).localeCompare(String(b.id)));
  let net = 0, peak = 0, drawdown = 0, wins = 0, losses = 0, gains = 0, lost = 0, rCount = 0, sumR = 0;
  for (const item of eligible) {
    net += item.net;
    peak = Math.max(peak, net);
    drawdown = Math.max(drawdown, peak - net);
    if (item.net > 0) { wins += 1; gains += item.net; }
    if (item.net < 0) { losses += 1; lost += item.net; }
    if (item.r !== null) { rCount += 1; sumR += item.r; }
  }
  const n = eligible.length;
  return {
    eligible: n, excluded: closed - n, open: rows.length - closed, rCount, evaluated,
    net: n ? net : null, drawdown: n ? drawdown : null, winRate: n ? wins / n : null,
    averageWin: wins ? gains / wins : null, averageLoss: losses ? lost / losses : null,
    profitFactor: losses ? gains / -lost : null, expectancy: n ? net / n : null,
    averageR: rCount ? sumR / rCount : null, adherence: evaluated ? followed / evaluated : null,
    mistakes: [...mistakes].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])),
  };
}

export function utcReviewWindow(period, date = new Date()) {
  const from = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const to = new Date(from);
  if (period === 'week') {
    from.setUTCDate(from.getUTCDate() - (from.getUTCDay() + 6) % 7);
    to.setTime(from.getTime());
    to.setUTCDate(to.getUTCDate() + 6);
  } else if (period === 'month') {
    from.setUTCDate(1);
    to.setUTCMonth(to.getUTCMonth() + 1, 0);
  }
  return { from: from.toISOString().slice(0, 10), to: to.toISOString().slice(0, 10) };
}
