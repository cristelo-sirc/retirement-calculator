// tests/v20-15.test.js -- V20.15: a couple's second score stands once, under the first. Changes are ranked and shown by the score together, a change
// that hurts the one left alone says so, and "all three together" says why it isn't the sum. No plan's score may move, and one person sees only that last line.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { loadAdapter } = require('./audit-helpers.js');
const T = require('../cover-app/two-scores.js'), X = require('../cover-app/plan-changes.js');
const A = loadAdapter(), ME = A.engine, D = A.DEFAULTS;
T.engine = ME; X.engine = ME; X.scores = T;
const read = (...p) => fs.readFileSync(path.join(__dirname, '..', ...p), 'utf8');
const norm = (p) => A.normalizeParams({ ...D, ...p }).params, V = (s) => A.verdictForRate(s);
const score = (p) => new Promise(r => ME.scoreAsync(p, x => r({ score: x.successRate, exact: x.successExact, verdict: x.verdict, word: x.verdictWord, lasts: x.lasts }))), left = (p) => new Promise(r => ME.survivorAsync(p, r));
const home = { housingType: 'own', mortgagePayment: 0, paymentIncludes: 'ask', numPaths: 400, propertyTax: 7500, hasPartner: true };
const EARLY = norm({ ...home, currentAge: 50, spouseAge: 49, retireAge: 57, spouseRetireAge: 57, endAge: 92, userPreTax: 700000, spousePreTax: 200000, userRoth: 60000, spouseRoth: 0, taxable: 90000, salary: 120000, spouseSalary: 65000, spending: 72000, ssBenefit: 30000, spouseSS: 18000, ssClaimAge: 62, spouseClaimAge: 65 });
const PENSION = norm({ ...home, currentAge: 62, retireAge: 64, spouseAge: 60, spouseRetireAge: 63, userPreTax: 160000, spousePreTax: 60000, spouseRoth: 20000, taxable: 50000, salary: 88000, spouseSalary: 42000, spending: 62000, ssBenefit: 24000, spouseSS: 13000, pension: 45000, pensionStartAge: 64 });
// Fine for two, not for the partner: a pension that stops when they die.
const WEAK = norm({ ...home, currentAge: 62, retireAge: 64, spouseAge: 60, spouseRetireAge: 62, userPreTax: 420000, spousePreTax: 0, userRoth: 0, spouseRoth: 0, taxable: 60000, salary: 90000, spouseSalary: 0, spending: 58000, ssBenefit: 26000, spouseSS: 0, pension: 60000, pensionStartAge: 64, pensionLeft: 0 });
const ONE = norm({ ...home, hasPartner: false, currentAge: 58, retireAge: 66, userPreTax: 420000, userRoth: 40000, taxable: 40000, salary: 85000, spending: 42000, ssBenefit: 30000 });
function pool() {
  const known = new Map(), key = (p, k) => k + JSON.stringify(p), asked = new Map();
  return { peek: (p, k = 'both') => known.get(key(p, k)) || null, ask: (p, k) => { if (!known.has(key(p, k))) asked.set(key(p, k), [p, k]); }, settle: async () => { const n = asked.size; for (const [k, [p, kind]] of asked) known.set(k, kind === 'left' ? await left(p) : await score(p)); asked.clear(); return n; } };
}
const settle = async (P, f) => { for (let i = 0; i < 6; i++) { const r = f(); if (!await P.settle()) return r; } throw Error('never settled'); };
const help = (p) => { const P = pool(); return settle(P, () => X.help(p, P.peek, P.ask, T.applies(p), null)); };
// Scores typed in: both = together, u = "you died" (the partner is left), s = "your partner died" (you are left).
const own = (n) => ({ score: Math.floor(n), exact: n, verdict: V(n).verdict, word: V(n).verdictWord }), kase = (who, n) => ({ who, age: who === 'user' ? 80 : 81, otherAge: 78, endAge: 92, ...own(n) });
const J = (both, u, s) => { const cases = [kase('user', u), kase('spouse', s)], alone = T.harder(cases); return { ...own(both), lasts: null, cases, alone, low: Math.min(both, alone.exact) }; };

test('V20.15: a couple\u2019s changes are ranked by the score together', async () => {
  for (const p of [EARLY, PENSION]) {
    const H = await help(p); assert.ok(H.ready && !H.weak && H.top.length, JSON.stringify([H.was.exact, H.was.low])); const g = H.top.map(x => x.r.exact - H.was.exact); assert.deepEqual(g, g.slice().sort((a, b) => b - a));
    for (const x of H.top) { assert.ok(!X.hurts(x.r, H.was), 'never one that lowers the second score without a word'); assert.equal(X.main(x.r, H.was), x.r); }
    const P = pool(), ids = await settle(P, () => X.order(p, P.peek, P.ask, true, null, false)), at = (id) => X.judge(X.planOf(p, { [id]: X.offer(X.get(id), p, false) }), P.peek, () => {}, true).exact; const s = ids.map(at); assert.deepEqual(s, s.slice().sort((a, b) => b - a));
  }
  assert.equal(X.gain(J(70, 40, 80), J(55, 60, 80)), 15); assert.equal(X.hurts(J(70, 40, 80), J(55, 60, 80)), true); assert.equal(X.hurts(J(70, 59.5, 80), J(55, 60, 80)), false, 'half a point is not hurt');
});
test('V20.15: at 90% together with the one left under it, the list is about them, in one score', async () => {
  const H = await help(WEAK); assert.ok(H.was.exact >= 90 && H.was.alone.exact < 90, JSON.stringify([H.was.exact, H.was.alone.exact])); assert.equal(H.weak, true); assert.ok(H.top.length);
  for (const x of H.top) { assert.equal(X.main(x.r, H.was), x.r.alone); assert.ok(x.r.alone.exact - H.was.alone.exact >= 1 && x.r.exact >= 90); }
  assert.equal(X.weak(J(92, 93, 95)), false); assert.equal(X.weak(J(70, 60, 60)), false); assert.equal(X.main(J(85, 95, 95), J(92, 60, 95)), null, 'it may not cost the two of them their 90%');
});
test('V20.15: Try changes speaks of the one left alone only when a change hurts them, or when only the two of you are at 90%', () => {
  const was = J(55, 60, 52);
  assert.equal(X.hurtLine(J(70, 67, 66), was), ''); assert.equal(X.hurtLine(J(56, 40, 65), was), 'If you died at 80, your partner would do worse: 40%, now 60%.', 'compared with their own score, not the other one\u2019s'); assert.equal(X.hurtLine(J(56, 80, 45), was), 'If your partner died at 81, you would do worse: 45%, now 52%.');
  assert.equal(X.hurtLine(J(50, 55, 47), was), '', 'the score on the row already falls'); assert.match(X.hurtLine(J(53, 60, 30), was), /30%, now 52%/, 'and falls far less than theirs'); assert.match(X.hurtLine(J(93, 85, 95), J(97, 92, 96)), /85%, now 92%/, 'theirs drops under 90%'); assert.equal(X.hurtLine(J(100, 95, 99), J(100, 97, 99)), '', 'still fine'); assert.deepEqual(X.notes(X.get('spend'), 5000, WEAK, WEAK, J(100, 88, 99), J(100, 97, 99)), ['If you died at 80, your partner would do worse: 88%, now 97%.'], 'and never beside \u201cyour money already lasts in every simulation\u201d');
  assert.equal(X.leftLine(J(92, 95, 93), was), ''); assert.equal(X.leftLine(J(80, 40, 70), was), ''); assert.equal(X.leftLine(J(92, 72, 95), was), 'The two of you reach 90%, but if you died at 80, your partner would be at 72%, now 60%.');
  assert.equal(X.leftLine(J(94, 60, 95), J(92, 60, 95)), 'The two of you are at 90% or more, but if you died at 80, your partner would still be at 60%.'); assert.equal(X.leftLine(J(92, 60, 95), null), 'The two of you are at 90% or more, but if you died at 80, your partner would be at 60%.');
  assert.equal(X.effect(J(55, 70, 70), was).kind, 'none', 'the row shows one score');
  // From the review: while the list is about the one left, a change that helps only them is never called "no change".
  const weak = J(99, 70, 98), x = J(99, 89, 98); assert.equal(X.effect(x, weak).kind, 'score'); assert.deepEqual(X.notes(X.get('spend'), 3000, WEAK, WEAK, x, weak), ['If you died at 80, your partner would be at 89%, now 70%.']); assert.equal(X.helpLine(J(70, 67, 66), was), '');
  assert.equal(X.hurtLine(J(56, 40, 65), { ...was, cases: [was.cases[1]] }), '', 'a death that wasn\u2019t tested before has nothing to compare with');
  const say = (cause) => X.headline(own(99), { ...kase('user', 80), cause }, { n: 1, funded: 1, success: 1 }, PENSION); assert.match(say('bills'), /But it might not if you died at 80\.$/); assert.match(say('legacy'), /But you might leave less than you want to if you died at 80\.$/);
  assert.match(read('cover-app', 'results-page.jsx'), /C\.weak\(r\) \? C\.hurtLine\(r, \{ \.\.\.first, alone: two\.second, cases: two\.cases \}\)/, 'and stopping sooner says what it costs them');
});
test('V20.15: "together" says why it is less than the gains added up, and only when it is', async () => {
  const H = (was, tops, all, share) => ({ was: own(was), top: tops.map(n => ({ r: own(n) })), together: all === null ? null : own(all), share });
  assert.equal(X.overlap(H(55, [70, 69, 56], 77)), 'This is less than the three gains added up, because they overlap. Once one change makes the money last in a simulation, the others can\u2019t add to that.');
  assert.match(X.overlap(H(55, [70, 69], 77)), /the two gains added up.*the other can\u2019t/); assert.equal(X.overlap(H(55, [60, 61], 66)), '', 'as much as the sum'); assert.equal(X.overlap(H(10, [15, 20], 40)), '', 'more than the sum');
  assert.equal(X.overlap(H(55, [70], null)), ''); assert.equal(X.overlap(H(3, [9, 9, 9], 10, 90)), '', 'a list told in ages'); assert.equal(X.overlap(H(55.2, [60.1, 60.1], 65)), '', 'as shown it adds up'); assert.equal(X.overlap(H(55, [60.9, 60.9], 66.9)), '', 'less, but not as shown'); assert.equal(X.overlap(H(55.9, [60, 60], 64.5)), '', 'as shown, but not in truth');
  for (const p of [ONE, EARLY, PENSION]) { const h = await help(p), sum = h.top.reduce((s, x) => s + x.r.score - h.was.score, 0); if (h.together && !h.share && h.together.score - h.was.score > sum) assert.equal(X.overlap(h), ''); }
});
test('V20.15: one person\u2019s page has no word about anyone left alone', async () => {
  const H = await help(ONE); assert.equal(H.weak, false); assert.equal(H.held, false); for (const x of H.top) { assert.equal(X.hurtLine(x.r, H.was), ''); assert.equal(X.leftLine(x.r, H.was), ''); assert.equal(X.main(x.r, H.was), x.r); }
});
test('V20.15: the second score is drawn once on Results and in no column or row', () => {
  const body = read('cover-app', 'results-page.jsx'), rules = read('cover-app', 'plan-changes.js'); assert.equal(body.match(/<window\.SecondBlock /g).length, 1);
  assert.doesNotMatch(body, /alone\.score|T\.label\(|C\.alone\(|for both scores/); assert.match(body, / : all && over && <span data-overlap/);
  assert.doesNotMatch(rules, /alone would do worse|weaker case/); assert.doesNotMatch(read('cover-app', 'short-start.jsx'), /Together <strong/);
});
