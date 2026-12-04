import { basename } from 'node:path';

const sourceName = value => {
  const name = basename(String(value ?? ''));
  return /^[a-z0-9_.-]+\.(?:m?js|py)$/i.test(name) ? name : null;
};

export function safeFailure(error, file, line) {
  const allowed = ['AssertionError', 'TimeoutError', 'TypeError', 'SyntaxError', 'AbortError', 'Error'];
  return {
    kind: allowed.includes(error?.name) ? error.name : 'TestError',
    source: sourceName(file),
    line: Number.isInteger(line) && line > 0 ? line : null,
  };
}

export default async function* report(events) {
  const failures = [];
  let summary;
  for await (const {type, data} of events) {
    if (type === 'test:fail' && data.details?.error?.failureType !== 'subtestsFailed') {
      failures.push(safeFailure(data.details?.error?.cause ?? data.details?.error, data.file, data.line));
    }
    if (type === 'test:summary' && !data.file) summary = data.counts;
  }
  const counts = Object.fromEntries(['tests','passed','failed','skipped','cancelled','todo']
    .map(key => [key, Number.isInteger(summary?.[key]) ? summary[key] : null]));
  yield JSON.stringify({schemaVersion:1, suite:'node', counts, failures}, null, 2) + '\n';
}
