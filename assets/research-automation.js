/* Read-only public provider workflow. No account session, credentials, or trade
 * data are read. The report is a deterministic operational summary, not AI. */
(() => {
  "use strict";
  const known = new Set(["fresh","partial","stale","empty","unavailable","denied","limited","blocked",
    "not-configured","not-yet-fetched","available-on-demand","official-source-link",
    "reference-only","hosted-display-only","excluded","configured","unknown"]);
  const issues = new Set(["stale","unavailable","denied","limited","blocked","not-configured","unknown"]);
  const timestamp = value => {
    if (typeof value !== "string" || !/T.*(?:Z|[+-]\d{2}:\d{2})$/i.test(value)) return null;
    const millis = Date.parse(value);
    return Number.isFinite(millis) ? new Date(millis).toISOString() : null;
  };
  const safeId = value => typeof value === "string" && /^[a-z0-9][a-z0-9_:-]{0,79}$/i.test(value) ? value : null;
  function buildDigest({ edge, complete, datasets = [], now = new Date() } = {}) {
    const seen = new Set();
    const rows = [];
    for (const row of Array.isArray(datasets) ? datasets : []) {
      const id = safeId(row?.id);
      if (!id || seen.has(id) || rows.length >= 100) continue;
      seen.add(id);
      const health = row.health || {};
      const freshness = known.has(health.freshness) ? health.freshness : "unknown";
      const status = known.has(health.status) ? health.status : "unknown";
      // Count only verified snapshot states produced by the existing health
      // normalizer. Unknown/empty/on-demand/official-link are not fresh data.
      rows.push({ id, status, freshness, lastSuccessfulRetrieval: timestamp(health.successAt),
        lastAttempt: timestamp(health.attemptAt), observationDate: typeof health.asOf === "string" && /^\d{4}-\d{2}-\d{2}$/.test(health.asOf) ? health.asOf : timestamp(health.asOf),
        retryAfter: timestamp(health.retryAt) });
    }
    const freshOrPartial = rows.filter(r => ["fresh","partial"].includes(r.freshness)).length;
    const attention = rows.filter(r => issues.has(r.status)).map(r => r.id);
    return { schemaVersion: 1, type: "public-data-health-digest", generatedAt: now.toISOString(),
      gateway: edge?.ok === true ? "responding" : "unavailable",
      coverage: rows.length === 0 ? "unavailable" : complete ? "complete-status-responses" : "partial-status-responses",
      totalDatasets: rows.length, freshOrPartial, attention, rows };
  }

  let latest = null;
  let timer = null;
  const panel = document.getElementById("researchAutomation");
  const get = id => document.getElementById(id);
  const time = new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium", timeStyle: "medium", timeZone: "Asia/Kolkata"
  });
  const formatTime = value => time.format(new Date(value)) + " IST";
  let runNumber = 0;
  function recordRun(report) {
    const list = get("automationRuns");
    if (!list) return;
    const full = report.gateway === "responding" && report.coverage === "complete-status-responses";
    const result = !report.totalDatasets ? "Unavailable" : full ? "Complete" : "Partial";
    const item = document.createElement("li");
    const status = document.createElement("strong");
    status.className = "os-run-status";
    status.dataset.result = result;
    status.textContent = result;
    const stamp = formatTime(report.generatedAt);
    const detail = document.createElement("span");
    detail.textContent = report.totalDatasets
      ? report.totalDatasets + " datasets · " + report.attention.length + " flagged"
      : "No dataset response. Retry with Run checks.";
    item.append("Check " + (++runNumber) + " · " + stamp, status, detail);
    list.prepend(item);
    if (list.childElementCount > 10) list.lastElementChild.remove();
    if (full) get("automationLastComplete").textContent = "Last complete check · " + stamp;
  }
  function setChecking(checking, available = true) {
    if (!panel) return;
    get("automationRun").disabled = checking || !available;
    get("automationAutoCheck").disabled = !available;
    if (checking) get("automationReportStatus").textContent = latest
      ? "Rechecking provider status; previous report remains available until the check completes."
      : "Checking provider status…";
    if (!available) get("automationMonitorState").textContent = "Unavailable · configure a public gateway first.";
  }
  function render({ edge, complete, datasets, configured = true } = {}) {
    if (!panel) return;
    latest = buildDigest({ edge, complete, datasets });
    if (configured) recordRun(latest);
    else {
      get("automationReportStatus").textContent = "Configure a public gateway to run checks and export reports.";
      get("automationLastComplete").textContent = "No checks run. Gateway configuration required.";
      get("automationGateway").textContent = "Not configured";
      get("automationIssues").textContent = "";
      get("automationExport").disabled = true;
      latest = null;
      return;
    }
    get("automationGateway").textContent = latest.gateway === "responding" ? "Responding" : "Unavailable";
    get("automationCoverage").textContent = latest.totalDatasets
      ? latest.freshOrPartial + " / " + latest.totalDatasets : "Unavailable";
    get("automationAttention").textContent = latest.totalDatasets ? String(latest.attention.length) : "—";
    get("automationReportStatus").textContent = latest.totalDatasets
      ? (latest.coverage === "complete-status-responses" ? "Status responses complete." : "Partial coverage; missing responses are unknown.") +
        " Last checked " + formatTime(latest.generatedAt) + "."
      : "Dataset status unavailable. No fresh snapshot or attention count can be inferred.";
    const list = get("automationIssues");
    list.replaceChildren();
    if (!latest.totalDatasets) {
      const item = document.createElement("li");
      item.textContent = "Check gateway and publisher availability.";
      list.append(item);
    } else if (!latest.attention.length) {
      const item = document.createElement("li");
      item.textContent = "No flagged issues among returned datasets; this does not imply complete or live market coverage.";
      list.append(item);
    } else {
      for (const row of latest.rows.filter(row => latest.attention.includes(row.id))) {
        const item = document.createElement("li");
        item.textContent = row.id + " — " + row.status.replaceAll("-", " ") +
          (row.retryAfter ? " · retry after " + formatTime(row.retryAfter) : "");
        list.append(item);
      }
    }
    get("automationExport").disabled = false;
  }
  if (panel) {
    const toggle = get("automationAutoCheck");
    const refresh = get("healthRefresh");
    const state = get("automationMonitorState");
    toggle.addEventListener("change", () => {
      if (timer !== null) clearInterval(timer);
      timer = null;
      if (toggle.checked) {
        // No hidden-tab or closed-browser polling. One shared refresh path means
        // this never duplicates the provider requests already in progress.
        timer = setInterval(() => {
          if (document.visibilityState === "visible" && !refresh.disabled) refresh.click();
        }, 15 * 60 * 1000);
        state.textContent = "On · each 15 minutes while this page is visible.";
      } else state.textContent = "Off · manually recheck providers any time.";
    });
    get("automationRun").addEventListener("click", () => {
      if (!refresh.disabled) refresh.click();
    });
    get("automationExport").addEventListener("click", () => {
      if (!latest) return;
      const blob = new Blob([JSON.stringify(latest, null, 2)], {type:"application/json"});
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = "finance-os-data-health-" + latest.generatedAt.slice(0,10) + ".json";
      anchor.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    });
    window.addEventListener("pagehide", () => {
      if (timer !== null) clearInterval(timer);
      timer = null;
      toggle.checked = false;
      state.textContent = "Off · manually recheck providers any time.";
    });
  }
  window.FinanceResearchAutomation = Object.freeze({ buildDigest, render, setChecking });
})();
