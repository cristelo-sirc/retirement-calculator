// score-worker.js — V20.7: runs Compass's own scoring away from the page, so the screen never freezes. One plan in, one score out.
// It loads the same engine.js and real-engine.js as the page, unchanged. Those two expect a page around them, so this gives them an
// empty one: engine.js only looks for its old buttons at load, and real-engine.js's loader waits for an event that never comes here.
self.window = self;
self.document = { addEventListener() {}, getElementById() { return null; }, querySelector() { return null; }, querySelectorAll() { return []; },
  createElement() { return { style: {}, setAttribute() {}, appendChild() {} }; }, body: { style: {}, classList: { add() {}, remove() {}, contains() { return false; } }, appendChild() {} }, head: { appendChild() {} } };
try { if (!self.localStorage) throw 0; } catch (e) { try { Object.defineProperty(self, 'localStorage', { value: { getItem() { return null; }, setItem() {}, removeItem() {} } }); } catch (x) {} }
importScripts('../engine.js?v=20.19', 'real-engine.js?v=20.19');
self.onmessage = (e) => {
  if (e.data === 'hello') { self.postMessage({ ready: typeof self.simulatePath === 'function' && !!self.MockEngine, shares: !!(self.MockEngine && self.MockEngine.goesOn) }); return; }
  const { key, plan, kind } = e.data;
  try {
    // V20.10: 'left' = the score for each case where one of a couple dies (two-scores.js). The answer is a list.
    if (kind === 'left') { self.MockEngine.survivorAsync(plan, (r) => { self.postMessage({ key, r }); }); return; }
    // V20.18: 'split' = how the simulations of a plan with automatic cuts end (the bar on Results).
    if (kind === 'split') { self.MockEngine.outcomesAsync(plan, (r) => { self.postMessage({ key, r }); }); return; }
    self.MockEngine.scoreAsync(plan, (r) => { self.postMessage({ key, r: r && { score: r.successRate, exact: r.successExact, verdict: r.verdict, word: r.verdictWord, lasts: r.lasts } }); }); }
  catch (err) { self.postMessage({ key, r: null }); }
};
