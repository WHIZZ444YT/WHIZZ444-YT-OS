import { fetchJsonWithRetry } from './provider-http.mjs';

const cik = '0000320193';
const key = 'sec:apple:filings:v1';
const ttlMs = 6 * 60 * 60 * 1000;
const fetchFailures = new Set(['timeout', 'network', 'response-read', 'invalid-json']);
const formPattern = /^[A-Z0-9][A-Z0-9 /-]{0,19}$/;

function dateOnly(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const parsed = new Date(value + 'T00:00:00Z');
  return Number.isFinite(+parsed) && parsed.toISOString().slice(0, 10) === value ? value : null;
}

function enabled(env) {
  return env.SEC_EDGAR_ENABLED === '1' && env.SNAPSHOTS
    && typeof env.SEC_EDGAR_CONTACT === 'string'
    && /^[a-z0-9._+-]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(env.SEC_EDGAR_CONTACT)
    && !/@(?:example\.(?:com|org|net)|[^@]+\.invalid)$/i.test(env.SEC_EDGAR_CONTACT);
}

export function normalizeSecFilings(payload) {
  if (String(payload?.cik).padStart(10, '0') !== cik) throw new Error('Unexpected SEC issuer');
  const recent = payload.filings?.recent;
  if (!Array.isArray(recent?.accessionNumber)) throw new Error('Missing SEC filings');
  const rows = new Map();
  for (let i = 0; i < Math.min(recent.accessionNumber.length, 40) && rows.size < 12; i++) {
    const accessionNumber = recent.accessionNumber[i];
    const form = recent.form?.[i];
    const filingDate = dateOnly(recent.filingDate?.[i]);
    const document = recent.primaryDocument?.[i];
    if (typeof accessionNumber !== 'string' || !/^\d{10}-\d{2}-\d{6}$/.test(accessionNumber)
        || typeof form !== 'string' || !formPattern.test(form) || !filingDate
        || typeof document !== 'string' || !/^[a-z0-9][a-z0-9_.-]{0,149}\.html?$/i.test(document)) continue;
    if (!rows.has(accessionNumber)) rows.set(accessionNumber, {
      form, accessionNumber, filingDate, reportDate: dateOnly(recent.reportDate?.[i]),
      sourceUrl: 'https://www.sec.gov/Archives/edgar/data/320193/' + accessionNumber.replaceAll('-', '') + '/' + document,
    });
  }
  return [...rows.values()];
}

export async function secFilings(env, requestedCik, now = Date.now()) {
  if (requestedCik !== cik && requestedCik !== '320193') return { code: 400, status: 'unsupported-issuer', filings: [] };
  if (!enabled(env)) return { code: 200, status: 'disabled', filings: [] };
  try {
    const record = await env.SNAPSHOTS.get(key, 'json');
    if (record?.status === 'ready' && now < record.nextAttemptAt && Array.isArray(record.filings)) {
      return { code: 200, status: record.filings.length ? 'ready' : 'empty', filings: record.filings };
    }
  } catch { /* Reference fallback when KV is unavailable. */ }
  return { code: 503, status: 'unavailable', filings: [] };
}

// Only the existing scheduled dispatcher contacts SEC. Page traffic reads KV.
export async function refreshSecFilings(env, now = Date.now(), fetchImpl = fetch) {
  if (!enabled(env)) return;
  const previous = await env.SNAPSHOTS.get(key, 'json');
  if (previous?.nextAttemptAt > now) return;
  let next;
  let failure = 'fetch-or-response';
  try {
    const payload = await fetchJsonWithRetry('https://data.sec.gov/submissions/CIK' + cik + '.json', 'SEC EDGAR', {
      fetchImpl, retries: 0, timeoutMs: 8000, maxResponseBytes: 4 * 1024 * 1024,
      userAgent: 'Finance Intelligence OS (' + env.SEC_EDGAR_CONTACT + ')',
    });
    failure = 'invalid-filings';
    next = { status: 'ready', nextAttemptAt: now + ttlMs, filings: normalizeSecFilings(payload) };
  } catch (error) {
    const backoff = Math.max(60 * 60 * 1000, error.retryAfterMs ?? 0);
    const upstreamStatus = Number.isInteger(error.upstreamStatus) ? error.upstreamStatus : null;
    const fetchFailure = fetchFailures.has(error.failureKind) ? error.failureKind : failure;
    next = {
      status: 'unavailable',
      nextAttemptAt: now + backoff,
      lastAttemptAt: now,
      failure: upstreamStatus === null ? (error instanceof RangeError ? 'response-too-large' : fetchFailure) : 'upstream-http',
      upstreamStatus,
    };
  }
  await env.SNAPSHOTS.put(key, JSON.stringify(next), {
    expirationTtl: Math.ceil((next.nextAttemptAt - now) / 1000) + 3600,
  });
}
