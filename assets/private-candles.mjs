import { CandlestickSeries, createChart } from "./vendor/lightweight-charts-5.0.9.mjs";

const panel = document.querySelector("#private-candles");
const form = panel.querySelector("form");
const status = panel.querySelector("[role=status]");
const range = form.elements.range;
const limit = Math.max(...Array.from(range.options, option => Number(option.value)));
let chart, series, bars = null, activeImport;

function clear() {
  activeImport?.abort();
  activeImport = null;
  chart?.remove();
  chart = null;
  bars = null;
  range.disabled = true;
}

function draw() {
  if (!bars) return;
  series.setData(bars.slice(-Number(range.value)));
  chart.timeScale().fitContent();
}

async function requestPreview(text, signal) {
  const worker = new Worker(new URL('./private-candles-worker.mjs', import.meta.url), { type: 'module' });
  try {
    return await new Promise((resolve, reject) => {
      signal.onabort = () => reject(signal.reason);
      worker.onmessage = event => resolve(event.data);
      worker.onerror = event => {
        event.preventDefault();
        reject(new Error('Chart worker could not start.'));
      };
      worker.postMessage({ text, limit });
    });
  } finally {
    signal.onabort = null;
    worker.terminate();
  }
}

async function readPreview(file, signal) {
  // Some WebKit builds cannot read a File cloned into a module worker.
  // Keep parsing in the worker and read the size-limited file only once.
  const text = await file.text();
  if (signal.aborted) throw signal.reason;
  let reply;
  try { reply = await requestPreview(text, signal); }
  catch (error) {
    if (signal.aborted) throw error;
    const { parseCandlePreview } = await import('./private-candles-worker.mjs');
    if (signal.aborted) throw signal.reason;
    return parseCandlePreview(text, limit);
  }
  if (reply.error) throw new Error(reply.error);
  return reply.result;
}

form.elements.csv.addEventListener("change", () => {
  clear();
  status.textContent = "File changed. Load the selected CSV to preview it.";
});
range.addEventListener("change", draw);

form.addEventListener("submit", async event => {
  event.preventDefault();
  clear();
  const file = form.elements.csv.files[0];
  if (!file || file.size > 5 * 1024 * 1024) {
    status.textContent = "Choose a CSV file no larger than 5 MiB.";
    return;
  }
  activeImport = new AbortController();
  const { signal } = activeImport;
  status.textContent = "Validating local CSV…";
  try {
    const preview = await readPreview(file, signal);
    if (signal.aborted) return;
    const precision = Number(form.elements.precision.value);
    chart = createChart(panel.querySelector("[data-private-chart]"), {
      localization: { locale: new Intl.DateTimeFormat().resolvedOptions().locale },
      autoSize:true, height:300, timeScale:{timeVisible:true, secondsVisible:true}
    });
    series = chart.addSeries(CandlestickSeries, {priceFormat:{type:"price", precision, minMove:10 ** -precision}});
    bars = preview.bars;
    range.disabled = false;
    draw();
    status.textContent = preview.contract + " · " + form.elements.unit.value.trim() + " · " +
      preview.count + " imported bars · last bar " + preview.lastTimestamp + " · local snapshot";
  } catch (error) {
    if (signal.aborted) return;
    clear();
    status.textContent = error.message || "Unable to preview this CSV.";
  }
});
