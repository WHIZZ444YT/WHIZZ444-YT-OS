import { CandlestickSeries, createChart, CrosshairMode } from './vendor/lightweight-charts-5.0.9.mjs';
import { RECTANGLES } from './academy-chart-practice-state.mjs';

const svg = (tag, values) => {
  const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [name, value] of Object.entries(values)) node.setAttribute(name, value);
  return node;
};
const palette = { 'Entry': '#16a981', 'Stop': '#d45e55', 'Target': '#3385da',
  'Fair value gap': '#6b8be0', 'Order block': '#b379db', 'Liquidity': '#c48724' };

// The last closed candle can sit only a few pixels from the replay boundary.
function fitLabel(label, right) {
  const available = Math.max(0, right - 4);
  const full = label.textContent;
  if (label.getComputedTextLength() > available) {
    const chars = Array.from(full);
    let low = 0, high = chars.length;
    while (low < high) {
      const mid = Math.ceil((low + high) / 2);
      label.textContent = chars.slice(0, mid).join('') + '…';
      if (label.getComputedTextLength() <= available) low = mid;
      else high = mid - 1;
    }
    label.textContent = chars.slice(0, low).join('') + '…';
    label.setAttribute('aria-label', full);
    const title = svg('title', {});
    title.textContent = full;
    label.append(title);
  }
  const width = label.getComputedTextLength();
  label.setAttribute('x', Math.max(2, Math.min(Number(label.getAttribute('x')), right - width - 2)));
}

export function mountChartViewport(element, overlay, onAnchor) {
  const theme = getComputedStyle(element);
  const chart = createChart(element, {
    localization: { locale: new Intl.DateTimeFormat().resolvedOptions().locale },
    layout: { background: { color: theme.getPropertyValue('--os-bg').trim() || '#fff' },
      textColor: theme.getPropertyValue('--os-text').trim() || '#253347', attributionLogo: true },
    grid: { vertLines: { visible: false }, horzLines: { visible: false } },
    timeScale: { timeVisible: true, secondsVisible: false, rightOffset: 0, lockVisibleTimeRangeOnResize: true, fixLeftEdge: true, fixRightEdge: true },
    crosshair: { mode: CrosshairMode.Normal },
  });
  const series = chart.addSeries(CandlestickSeries);
  const scale = chart.timeScale();
  let rendered = [], drawings = [], frame;

  function repaint() {
    frame = undefined;
    overlay.replaceChildren();
    const width = element.clientWidth - chart.priceScale('right').width();
    const height = element.clientHeight - scale.height();
    if (width <= 0 || height <= 0 || !rendered.length) return;
    const right = Math.min(width, (scale.timeToCoordinate(rendered.at(-1).time) ?? 0) + 4);
    if (right <= 0) return;
    overlay.setAttribute('width', right);
    overlay.setAttribute('height', height);
    overlay.setAttribute('viewBox', '0 0 ' + right + ' ' + height);
    for (const mark of drawings) {
      const x = scale.timeToCoordinate(mark.time);
      if (x === null || x > right) continue;
      const color = palette[mark.type] || '#757dcc';
      const y = mark.type === 'Vertical marker' ? 0 : series.priceToCoordinate(mark.price);
      if (y === null) continue;
      const attrs = { stroke: color, 'stroke-width': 2, 'data-drawing-type': mark.type,
        'data-anchor-time': mark.time };
      if (RECTANGLES.includes(mark.type)) {
        const endX = scale.timeToCoordinate(mark.endTime);
        const endY = series.priceToCoordinate(mark.endPrice);
        if (endX === null || endY === null) continue;
        overlay.append(svg('rect', { ...attrs, x, y: Math.min(y, endY), width: Math.max(0, Math.min(endX, right) - x),
          height: Math.abs(y - endY), fill: color, 'fill-opacity': 0.18 }));
      } else if (mark.type === 'Vertical marker') {
        overlay.append(svg('line', { ...attrs, x1: x, x2: x, y1: 0, y2: height }));
      } else if (mark.type !== 'Text label') {
        overlay.append(svg('line', { ...attrs, x1: x, x2: right, y1: y, y2: y }));
      }
      if (mark.label || mark.type === 'Text label' || Object.hasOwn(palette, mark.type)) {
        const label = svg('text', { 'data-drawing-type': mark.type, 'data-anchor-time': mark.time,
          x: Math.max(1, Math.min(x + 4, right - 12)), y: Math.max(16, Math.min(y - 4, height - 4)),
          fill: color, 'font-size': 13 });
        label.textContent = mark.label || mark.type;
        overlay.append(label);
        fitLabel(label, right);
      }
    }
  }

  function update() {
    if (frame !== undefined) cancelAnimationFrame(frame);
    frame = requestAnimationFrame(repaint);
  }
  const resize = new ResizeObserver(() => {
    chart.resize(element.clientWidth, element.clientHeight);
    update();
  });
  resize.observe(element);
  scale.subscribeVisibleLogicalRangeChange(update);
  chart.subscribeCrosshairMove(update);
  chart.subscribeClick(param => {
    if (!param.point || !rendered.some(bar => bar.time === param.time)) return;
    const price = series.coordinateToPrice(param.point.y);
    if (price !== null) onAnchor(param.time, Math.round(price * 4) / 4);
  });
  return {
    render(bars, marks, reset = false) {
      const previous = scale.getVisibleLogicalRange();
      if (rendered !== bars && (rendered.length !== bars.length || rendered[0]?.time !== bars[0]?.time ||
          rendered[0]?.open !== bars[0]?.open)) {
        rendered = bars;
        series.setData(bars);
        if (reset || !previous) scale.fitContent();
        else if (previous.to >= rendered.length - 2) scale.scrollToRealTime();
        else scale.setVisibleLogicalRange(previous);
      }
      drawings = marks;
      update();
    },
    view(operation) {
      if (operation === 'fit') { scale.fitContent(); return; }
      const range = scale.getVisibleLogicalRange();
      if (!range) return;
      if (operation === 'left' || operation === 'right') {
        const shift = operation === 'left' ? -1 : 1;
        scale.setVisibleLogicalRange({ from: range.from + shift, to: range.to + shift });
      } else {
        const middle = (range.from + range.to) / 2;
        const distance = Math.max(0.75, (range.to - range.from) * (operation === 'in' ? 0.35 : 0.65));
        scale.setVisibleLogicalRange({ from: middle - distance, to: middle + distance });
      }
      update();
    },
    close() {
      resize.disconnect();
      if (frame !== undefined) cancelAnimationFrame(frame);
      chart.remove();
    },
  };
}
