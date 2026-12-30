// tests/v20-17.test.js -- V20.17: a plan at 90% only because of automatic cuts says so: the headline, the word beside the score, the sentence about its
// own cuts, and scores without them on Try changes. No score moves, and a plan that never cuts back sees what it saw before.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { loadAdapter } = require('./audit-helpers.js');
const T = require('../cover-app/two-scores.js'), X = require('../cover-app/plan-changes.js'), S = require('../cover-app/short-start.js');
const A = loadAdapter(), ME = A.engine, D = A.DEFAULTS;
T.engine = ME; X.engine = ME; X.scores = T; S.engine = ME;
const read = (...p) => fs.readFileSync(path.join(__dirname, '..', ...p), 'utf8');
const norm = (p) => A.normalizeParams({ ...D, numPaths: 1000, ...p }).params;
const score = (p) => new Promise(r => ME.scoreAsync(p, x => r({ score: x.successRate, exact: x.successExact, verdict: x.verdict, word: x.verdictWord, lasts: x.lasts }))), left = (p) => new Promise(r => ME.survivorAsync(p, r));
const known = new Map(), key = (p, k) => k + JSON.stringify(p);
const settle = async (f) => { for (let i = 0; i < 9; i++) { const want = new Map(), r = f((p, k) => known.get(key(p, k)) || null, (p, k) => { if (!known.has(key(p, k))) want.set(key(p, k), [p, k]); }); if (!want.size) return r; for (const [k, [p, kind]] of want) known.set(k, kind === 'left' ? await left(p) : await score(p)); } throw Error('never settled'); };
const two = { retireAge: 67, savingsRate: 15, enableGuardrails: true }, one = { hasPartner: false, currentAge: 58, retireAge: 66, userRoth: 40000, taxable: 40000, salary: 85000, ssBenefit: 30000, spousePreTax: 0, spouseRoth: 0, propertyTax: 4000, spouseSS: 0, spouseSalary: 0, spending: 42000, enableGuardrails: true };
const C = { n: 5000, funded: 4950, success: 4950, startedAtZero: 0 }, IF = 'Your money lasts if you can live on less than you planned.';
const no = () => assert.fail('nothing should be asked');

test('V20.17: a plan that needs its cuts is found by the unrounded score, and only then', async () => {
  const leans = (p) => settle((peek, ask) => { const f = peek(p, 'both'); if (!f) { ask(p, 'both'); return null; } return X.leans(p, f, peek, ask, false); });
  for (const p of [norm({ ...two, spending: 95000 }), norm({ ...one, userPreTax: 420000 })]) { const L = await leans(p); assert.equal(L.on, true); assert.ok(L.exact < 90); assert.equal(L.score, (await score(X.bare(p))).score); }
  assert.equal((await leans(norm({ ...two, spending: 80000 }))).on, false);
  const p = norm({ ...one }), at = (n) => () => ({ score: Math.floor(n), exact: n, lasts: null });
  assert.equal(X.leans(p, { exact: 90 }, at(89.98), no, false).on, true, 'just under is under'); assert.equal(X.leans(p, { exact: 90 }, at(90), no, false).on, false);
  assert.equal(X.leans(p, { exact: 89.98 }, no, no, false).on, false, 'under 90% nothing is checked'); assert.equal(X.leans({ ...p, enableGuardrails: false }, { exact: 99 }, no, no, false).on, false, 'cuts off: nothing is checked');
  let asked = 0; assert.equal(X.leans(p, { exact: 99 }, () => null, () => asked++, false), null); assert.equal(asked, 1); assert.equal(X.leans(p, { exact: 99 }, () => ({ failed: true }), no, false).failed, true);
});
test('V20.17: when no simulation had a cut, the score without cuts is the same, so nothing is checked', async () => {
  const p = norm({ ...one, userPreTax: 9000000 }), r = ME.compute(p); assert.equal(r.guardrailSummary.cutCount, 0); assert.equal((await score(X.bare(p))).exact, r.successExact);
  assert.equal(X.leans(p, { exact: r.successExact }, no, no, true).on, false);
});
test('V20.17: the headline', () => {
  const p = norm(one), say = (exact, lean, second, goal, q) => X.headline({ exact, score: Math.floor(exact) }, second || null, C, q || p, { goal: goal || 0, lean });
  assert.equal(say(97, { on: true, funded: 80 }), IF);
  for (const lean of [null, { failed: true }]) { assert.equal(say(97, lean), 'Your money lasts in at least 90% of the simulations.'); assert.doesNotMatch(say(97, lean), /rough markets/); }
  assert.equal(say(97, { on: false }), 'Your money lasts, even in rough markets.'); assert.equal(say(97, undefined), 'Your money lasts, even in rough markets.');
  assert.equal(say(85, { on: false }), 'Your money lasts in most simulations, but a bad run of markets could still use it up.');
  // Money to leave behind: the bills can hold without cuts while that amount doesn't.
  assert.match(say(92, { on: true, funded: 95 }, null, 300000), /^Your money lasts, but leaving what you want to depends on living on less than you planned\.$/); assert.equal(say(92, { on: true, funded: 80 }, null, 300000), IF);
  assert.equal(say(97, { on: true, funded: 80 }, { who: 'user', age: 80, exact: 70 }, 0, norm(two)), IF + ' But it might not if you died at 80.');
});
test('V20.17: the word beside the score', () => {
  assert.equal(X.status({ on: true }).word, 'Depends on cutting back'); assert.equal(X.status({ on: false }), null, 'On Track is right');
  assert.equal(X.status(null).word, ''); assert.match(X.status(null).note, /^Checking this without automatic cuts/); assert.equal(X.status({ failed: true }).word, ''); assert.match(X.status({ failed: true }).note, /couldn\u2019t check this without automatic cuts/);
});
test('V20.17: the sentence about the cuts says only what is true of this plan', () => {
  const p = norm({ ...two, currentAge: 45, spouseAge: 43, spouseRetireAge: 65, retireAge: 67, spending: 102600 }), say = (g, q) => X.cutsLine(q || p, { planEndAge: 94, guardrailSummary: { cutCount: 100, cutRate: 71, medianCutDollars: 19500, typicalCutYears: 20, ...g } });
  assert.equal(say({}), 'In most simulations, everyday spending fell from $8,550 to about $6,930 a month, typically for most of retirement.');
  assert.match(say({ typicalCutYears: 6 }), /typically for about 6 years in all\.$/); assert.match(say({ typicalCutYears: 1 }), /for about 1 year in all\.$/); assert.match(say({ cutRate: 31.4 }), /^In about 31% of the simulations, /); assert.match(say({ cutRate: 50 }), /^In about 50%/, 'half is not most');
  // Retirement starts at 67 for both here and runs to 94: 28 years. 14 is half of it, 15 is more.
  assert.match(say({ typicalCutYears: 14 }), /14 years in all/); assert.match(say({ typicalCutYears: 15 }), /most of retirement/);
  assert.match(say({}, { ...p, enableSpendingReduction: true, spendingReductionPercent: 20 }), /everyday spending was about \$1,630 a month less than planned, typically/);
  assert.equal(say({ cutCount: 0 }), ''); assert.equal(X.cutsLine(p, { guardrailSummary: null }), '');
});
test('V20.17: its figures are the ones the simulations gave', () => {
  const p = norm({ ...two, spending: 95000 }), r = ME.compute(p), g = r.guardrailSummary, line = X.cutsLine(p, r);
  assert.ok(g.cutRate > 50); assert.match(line, /^In most simulations, everyday spending fell from \$7,920 to about \$([\d,]+) a month/); const to = +line.match(/to about \$([\d,]+)/)[1].replace(/,/g, '') * 12;
  assert.ok(Math.abs(p.spending - g.medianCutDollars - to) <= 120, JSON.stringify([line, g]));
});
test('V20.17: Try changes speaks without cuts for these plans, and as before for every other', async () => {
  const J = (p) => settle((peek, ask) => { const was = X.judge(p, peek, ask, T.applies(p)), v = X.plain(p, was, peek, ask, T.applies(p)); return was && v !== null ? { was, v } : null; });
  for (const [raw, is] of [[{ ...two, spending: 95000 }, true], [{ ...one, userPreTax: 420000 }, true], [{ ...two, spending: 80000 }, false], [{ ...one, userPreTax: 60000 }, false]]) { const r = await J(norm(raw)); assert.equal(r.v, is, JSON.stringify([raw, r.was.exact])); }
  assert.equal(X.plain(norm({ enableGuardrails: false }), null, no, no, true), false, 'nothing to wait for with cuts off'); assert.equal(X.plain(norm(two), null, no, no, true), null);
  assert.equal(X.plain(norm(two), { exact: 95, low: 95 }, () => ({ failed: true }), no, true), false, 'a check that fails leaves the scores with cuts');
  // The two of them hold without cuts and the one left alone doesn't.
  const alone = (n) => (q, k) => k === 'both' ? { score: 95, exact: 95 } : [{ who: 'user', age: 80, score: n, exact: n }]; assert.equal(X.plain(norm(two), { exact: 97, low: 93 }, alone(71), no, true), true); assert.equal(X.plain(norm(two), { exact: 97, low: 93 }, alone(91), no, true), false);
  assert.equal(X.plain(norm(two), { exact: 97, low: 80 }, alone(71), no, true), false, 'the one left alone is under 90% with cuts too, and the page says so already');
});
test('V20.17: a change that read "No change" shows what it does', async () => {
  const p = norm({ ...two, spending: 95000 }), J = (q) => settle((peek, ask) => X.judge(q, peek, ask, true)), d = { spend: X.offer(X.get('spend'), p, false) }, q = X.planOf(p, d);
  assert.equal(X.effect(await J(q), await J(p)).kind, 'none', 'with cuts'); const a = await J(X.bare(p)), b = await J(X.bare(q)); assert.equal(X.effect(b, a).kind, 'score'); assert.ok(b.exact - a.exact > 5, JSON.stringify([a.exact, b.exact]));
});
test('V20.17: the one left alone has a word and a line of their own', () => {
  const p = norm(two), sec = { who: 'user', age: 80, score: 94, exact: 94 }, list = (u, s) => () => [{ who: 'user', age: 80, score: u, exact: u }, { who: 'spouse', age: 80, score: s, exact: s }];
  const L = X.leansAlone(p, sec, list(71, 85), no); assert.equal(L.on, true); assert.equal(X.aloneLine(sec, L), 'Without automatic cuts, this would be 71%.');
  assert.equal(X.aloneLine(sec, X.leansAlone(p, sec, list(88, 60), no)), 'Without automatic cuts, if your partner died at 80, you would be at 60%.');
  assert.equal(X.aloneLine(sec, X.leansAlone(p, sec, list(93, 91), no)), ''); assert.equal(X.leansAlone(p, { ...sec, exact: 80 }, no, no).on, false); assert.equal(X.leansAlone({ ...p, enableGuardrails: false }, sec, no, no).on, false);
  assert.equal(X.leansAlone(p, sec, () => null, () => {}), null); assert.equal(X.leansAlone(p, sec, () => ({ failed: true }), no).failed, true);
});
test('V20.17: the name says what sets a cut off', () => {
  // Steady markets, so not one bad year, and the plan still cuts back in every simulation.
  const calm = ME.compute(norm({ ...one, userPreTax: 420000, stockVol: 0, bondVol: 0 })); assert.equal(calm.guardrailSummary.cutRate, 100);
  const p = norm({ enableGuardrails: false }), l = X.get('cuts'), on = norm({ ...two, guardrailCeiling: 5.5 }); assert.equal(l.add(p, 25), 'Cut back by up to 25% when savings are stretched'); assert.equal(l.add(on, 35), 'Cut back by up to 35% when savings are stretched, not 25%');
  assert.ok(X.notes(l, 35, on, X.planOf(on, { cuts: 35 }), null, null).includes('Savings are stretched when a year\u2019s bills would take more than 5.5% of them.'), 'the plan\u2019s own percentage');
  assert.match(S.ShortStart.why('trim', on), /would take more than 5\.5% of your savings/);
  for (const f of fs.readdirSync(path.join(__dirname, '..', 'cover-app'))) { const code = read('cover-app', f).split('\n').filter(x => !/^\s*(\/\/|\{\/\*)/.test(x)).join('\n').replace(/\/\/ .*$/gm, ''); assert.doesNotMatch(code, /after bad (years|markets)|without cutting back|with cutting back|when markets swing/i, f); }
});
test('V20.17: an old plan-changes.js beside the page asks for a reload', () => { assert.match(read('cover-app', 'results-page.jsx'), /!C\.asksMore \|\| !C\.leans/); });
// ---- Found by the independent review before release --------------------------------------------------------------
test('V20.17 review: on Try changes, On Track is never said of a score that needs its cuts', () => {
  const p = norm(two), x = (n, w) => ({ score: Math.floor(n), exact: n, word: w || 'On Track' }), at = (n) => () => x(n);
  assert.equal(X.wordFor(p, x(98), at(77), no), 'Depends on cutting back'); assert.equal(X.wordFor(p, x(98), at(93), no), 'On Track'); assert.equal(X.wordFor(p, x(98), () => null, () => {}), 'Checking\u2026'); assert.equal(X.wordFor(p, x(98), () => ({ failed: true }), no), 'Not checked without cuts');
  assert.equal(X.wordFor(p, x(85, 'Tight'), no, no), 'Tight'); assert.equal(X.wordFor({ ...p, enableGuardrails: false }, x(98), no, no), 'On Track');
});
test('V20.17 review: each death has its own word, also when the harder one is under 90%', () => {
  const p = norm(two), c = (who, n) => ({ who, age: 80, score: Math.floor(n), exact: n }), list = [c('user', 87), c('spouse', 99)], at = (a, b) => () => [c('user', a), c('spouse', b)];
  assert.deepEqual(X.deathWords(p, list, at(30, 58), no), [null, 'Depends on cutting back']); assert.deepEqual(X.deathWords(p, list, at(30, 95), no), [null, null]); assert.deepEqual(X.deathWords(p, list, () => null, () => {}), [null, '']); assert.deepEqual(X.deathWords(p, list, () => ({ failed: true }), no), [null, '']);
  assert.deepEqual(X.deathWords(p, [c('user', 80)], no, no), [null]); assert.deepEqual(X.deathWords({ ...p, enableGuardrails: false }, list, no, no), [null, null]);
});
test('V20.17 review: the picture waits for both plans, a failed check never blocks Keep, and a cut being tried says why nothing moves', () => {
  const page = read('cover-app', 'results-page.jsx');
  assert.match(page, /full\.lasts && \(!plain \|\| was && was\.lasts\) \? <LastsCurve/, 'the tried plan can be scored before the plan itself'); assert.match(page, /sure = plain \? !!full && \(!blind \|\| !!withCuts && !withCuts\.failed\)/);
  assert.match(page, /plain && id === 'cuts' \? \['These scores are without automatic cuts, so this doesn\\u2019t move them\.'/);
});
