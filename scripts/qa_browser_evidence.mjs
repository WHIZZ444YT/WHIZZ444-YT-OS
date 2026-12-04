import { writeFileSync } from 'node:fs';
import { safeFailure } from './qa_test_evidence.mjs';

const families = new Set(['academy','account','charts','contract-specs','data-health','docs','entry-models',
  'futures-intelligence','ict-futures','ict-lab','legacy','macro','markets','news','prediction-markets',
  'research','risk','search','sessions','sources','status','strategy-lab','tools','volume-open-interest']);

export function browserEvidence(output, suite = 'chromium') {
  if (!output) return {track() {}, failure() {}};
  const failures = [];
  let current = {routeFamily:'route-delivery', role:'public', viewport:null};
  let lastPage;
  function context(url, role, viewport) {
    let prefix;
    try { prefix = new URL(url, 'http://localhost').pathname.split('/')[1]; } catch {}
    return {
      routeFamily: families.has(prefix) ? prefix : prefix === '' ? 'home' : 'other',
      role, viewport: viewport ? {width:viewport.width, height:viewport.height} : null,
    };
  }
  function failure(error, route) {
    const frame = String(error?.stack ?? '').match(/(?:^|[\/])(check_(?:public_ui|browser_compat)\.mjs):(\d+):\d+/m);
    const where = route ? context(route, 'public', null) : lastPage ?
      {...current, viewport:lastPage.viewportSize()} : current;
    failures.push({...where,
      ...safeFailure(error, frame?.[1], frame ? Number(frame[2]) : null),
      outcome:'failed'});
  }
  process.on('uncaughtExceptionMonitor', error => failure(error));
  process.on('exit', code => {
    writeFileSync(output, JSON.stringify({schemaVersion:1, suite,
      commit:/^[a-f0-9]{40}$/.test(process.env.GITHUB_SHA ?? '') ? process.env.GITHUB_SHA : null,
      cutover:process.env.ICT_TERMINAL_CUTOVER === '1', exitCode:code,
      outcome:code === 0 ? 'passed' : 'failed', failures}, null, 2) + '\n');
  });
  return {failure, track(page, role = 'public') {
    const update = () => { lastPage = page; current = context(page.url(), role, page.viewportSize()); };
    page.on('framenavigated', frame => { if (frame === page.mainFrame()) update(); });
  }};
}
