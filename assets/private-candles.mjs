import { parseSignalCsv } from "./strategy-backtest-engine.mjs";
import { CandlestickSeries, createChart } from "./vendor/lightweight-charts-5.0.9.mjs";

const panel = document.querySelector("#private-candles");
const form = panel.querySelector("form");
const status = panel.querySelector("[role=status]");
const range = form.elements.range;
let chart, series, bars = null, generation = 0;

function clear() {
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

form.elements.csv.addEventListener("change", () => {
  generation++;
  clear();
  status.textContent = "File changed. Load the selected CSV to preview it.";
});
range.addEventListener("change", draw);

form.addEventListener("submit", async event => {
  event.preventDefault();
  const request = ++generation;
  clear();
  const file = form.elements.csv.files[0];
  if (!file || file.size > 5 * 1024 * 1024) {
    status.textContent = "Choose a CSV file no larger than 5 MiB.";
    return;
  }
  status.textContent = "Validating local CSV…";
  try {
    const parsed = parseSignalCsv(await file.text());
    if (request !== generation) return;
    const rows = parsed.bars;
    if (rows.some(row => row.epoch % 1000 !== 0)) throw new Error("Use timestamps with whole-second precision.");
    const precision = Number(form.elements.precision.value);
    chart = createChart(panel.querySelector("[data-private-chart]"), {
      autoSize:true, height:300, timeScale:{timeVisible:true, secondsVisible:true}
    });
    series = chart.addSeries(CandlestickSeries, {priceFormat:{type:"price", precision, minMove:10 ** -precision}});
    bars = rows.map(({epoch,open,high,low,close}) => ({time:epoch/1000, open, high, low, close}));
    range.disabled = false;
    draw();
    status.textContent = rows[0].contract + " · " + form.elements.unit.value.trim() + " · " +
      rows.length + " imported bars · last bar " + rows.at(-1).timestamp + " · local snapshot";
  } catch (error) {
    if (request !== generation) return;
    clear();
    status.textContent = error.message || "Unable to preview this CSV.";
  }
});
