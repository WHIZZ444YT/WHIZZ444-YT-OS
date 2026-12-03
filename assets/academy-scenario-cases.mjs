const London = 'London · 08:00 local (UTC)';
const NewYork = 'New York · 09:30 local (EST)';

function makeCase({ id, title, symbol, session, start, tick, prices, rows, stages, debrief }) {
  const bars = rows.map(([open, high, low, close], index) => ({
    time: Date.parse('2026-01-14T' + start + ':00Z') / 1000 + index * 300,
    ...Object.fromEntries(Object.entries({ open, high, low, close }).map(([key, value]) =>
      [key, Number((prices + value * tick).toFixed(4))])),
  }));
  return { id, title, symbol, session, version: 1, bars, debrief,
    stages: stages.map(([name, context, evidence, competing, rubric], index) => ({
      id: 'stage-' + (index + 1), name, context, competing, boundary: 4 + 2 * index,
      observation: { id: 'evidence-' + (index + 1), text: evidence },
      rubric: { concept: rubric[0], bias: rubric[1], confirmation: rubric[2],
        invalidation: rubric[3], decision: rubric[4] },
    })) };
}

export const SCENARIO_CASES = [
  makeCase({
    id: 'nq-london-sweep', title: 'NQ · Range high sweep', symbol: 'NQ', session: London,
    start: '08:00', tick: 0.25, prices: 20000,
    rows: [[8,12,6,10],[10,14,8,12],[12,15,10,14],[14,16,12,15],
      [15,22,14,17],[17,19,9,10],[10,12,3,4],[4,8,2,7],[7,13,6,11],[11,12,0,2]],
    stages: [
      ['Pre-open hypothesis', 'The index fixture opens above an earlier 19,998–20,001 range.',
        'Four closed bars remain above the earlier high. Acceptance still requires a retest.',
        'Acceptance above the earlier high, or a move above the nearest swing followed by rejection.',
        ['Liquidity sweep', 'Neutral', 'Closed displacement', 'Beyond the sweep extreme', 'Wait']],
      ['Sweep and invalidation', 'Review the first move through the visible swing at 20,004.',
        'The fifth bar crosses the swing and the sixth closes back below it.',
        'The sweep may reverse the session, or a quick reclaim may restore the breakout thesis.',
        ['Liquidity sweep', 'Bearish', 'Closed displacement', 'Beyond the sweep extreme', 'Wait']],
      ['Response and review', 'Two further bars are now closed. Review the downside response.',
        'The seventh bar closes below the prior reaction lows. The next bar remains below them.',
        'The shift can continue, or the market can reclaim the broken reaction level.',
        ['Structure shift', 'Bearish', 'Retracement holds', 'Reclaim of broken structure', 'Wait']],
    ],
    debrief: 'The fixture tests a retracement and closes lower. Waiting for a closed shift and a defined invalidation met the process rubric even before the follow-through appeared.',
  }),
  makeCase({
    id: 'es-ny-gap', title: 'ES · Displacement and gap retest', symbol: 'ES', session: NewYork,
    start: '14:30', tick: 0.25, prices: 5000,
    rows: [[0,4,-3,1],[1,5,-1,3],[3,6,1,4],[4,7,2,5],
      [5,20,4,19],[19,23,15,21],[21,22,12,14],[14,19,9,17],[17,27,15,25],[25,30,22,28]],
    stages: [
      ['Opening range', 'Price is rotating around the start of a synthetic New York session.',
        'Four overlapping bars establish a local range with limited extension.',
        'An upside break may accept higher prices, or an opening probe may rotate back.',
        ['Displacement', 'Neutral', 'Closed displacement', 'Close through the gap', 'Wait']],
      ['Bullish displacement', 'Review the first closed expansion before considering a retracement.',
        'The fifth bar expands higher. The sixth leaves a gap between its low and the fourth bar high.',
        'An orderly return can hold the imbalance, or a deep return can invalidate it.',
        ['Fair value gap', 'Bullish', 'Retracement holds', 'Close through the gap', 'Wait']],
      ['Retest decision', 'Review the test of the gap without assuming continuation.',
        'The seventh and eighth bars reach the gap and the eighth closes back above it.',
        'The hold is consistent with continuation. A close through the far edge would invalidate it.',
        ['Fair value gap', 'Bullish', 'Retracement holds', 'Close through the gap', 'Proceed hypothetically']],
    ],
    debrief: 'The next synthetic bars extend upward after the retest. The rubric checks the observed hold and the declared invalidation. It does not award points for predicting recovery.',
  }),
  makeCase({
    id: 'gc-london-reversal', title: 'GC · Failed bearish gap', symbol: 'GC', session: London,
    start: '08:00', tick: 0.1, prices: 2400,
    rows: [[10,15,7,12],[12,16,9,11],[11,13,6,8],[8,12,6,9],
      [9,10,-14,-11],[-11,-6,-18,-15],[-15,3,-17,1],[1,17,-1,16],[16,23,12,20],[20,24,15,18]],
    stages: [
      ['Compression before a move', 'Read the overlapping London candles in this gold fixture.',
        'The visible range is intact and no close has left its lower boundary.',
        'A genuine bearish expansion may follow, or the range can hold.',
        ['Displacement', 'Neutral', 'Closed displacement', 'Reclaim of broken structure', 'Wait']],
      ['Bearish displacement', 'Review the impulse and potential bearish imbalance.',
        'A wide red candle closes below the range. The following high sits below the prior low.',
        'A return may respect the bearish gap, or a range reclaim can cancel the short thesis.',
        ['Fair value gap', 'Bearish', 'Retracement holds', 'Close through the gap', 'Wait']],
      ['Failed setup', 'Reassess after the subsequent closed candles.',
        'The seventh bar closes inside the bearish gap. The eighth closes through it at the pre-drop range high.',
        'A session reversal is possible. A fresh setup still needs its own confirmation.',
        ['Failed setup', 'Neutral', 'Retracement holds', 'Reclaim of broken structure', 'No trade']],
    ],
    debrief: 'The fixture continues above the former range. The key observation is the invalidation of the bearish plan. A no-trade decision is justified without forecasting a new long.',
  }),
  makeCase({
    id: 'cl-ny-event', title: 'CL · Event-window no-trade decision', symbol: 'CL', session: NewYork,
    start: '14:30', tick: 0.01, prices: 72,
    rows: [[0,8,-6,3],[3,11,-2,8],[8,12,1,4],[4,10,-1,5],
      [5,46,-34,-21],[-21,21,-39,17],[17,31,-20,-11],[-11,26,-25,12],[12,39,-28,-18],[-18,33,-25,22]],
    stages: [
      ['Synthetic event clock', 'A fictional macro headline is scheduled before the next candle. The event and price series are invented.',
        'Price is still inside a narrow opening range. The event window has not resolved.',
        'There may be trend continuation after the release, or wide repricing in both directions.',
        ['Event risk', 'Neutral', 'Ranges normalize', 'Volatility remains elevated', 'Wait']],
      ['Expansion after the event', 'Compare churn and range width before assuming direction.',
        'Two post-event candles sweep opposite sides and have ranges much wider than the opening bars.',
        'An impulse could become directional. The reversals could instead reflect elevated risk.',
        ['Event risk', 'Neutral', 'Ranges normalize', 'Volatility remains elevated', 'No trade']],
      ['Risk decision', 'Review the next candles against the opening range.',
        'The sixth through eighth candle ranges still overlap widely and alternate direction.',
        'There is no repeatable confirmation yet. More time could allow price ranges to contract.',
        ['Event risk', 'Neutral', 'Ranges normalize', 'Volatility remains elevated', 'No trade']],
    ],
    debrief: 'The later synthetic bars remain volatile. The exercise rewards a documented risk boundary and a defensible no-trade decision. No fill, position size, or performance claim is modeled.',
  }),
];
