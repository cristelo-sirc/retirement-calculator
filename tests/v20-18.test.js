// tests/v20-18.test.js -- V20.18: the bar under the score. How the simulations of a plan end, counted from the same runs as the score, and the words.
// No score moves: engine.js is unchanged and scoreAsync, compute's score and safe-to-spend never read any of this.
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
const split = (p) => new Promise(r => ME.outcomesAsync(p, r)), score = (p) => new Promise(r => ME.scoreAsync(p, r));
const say = (row) => row.words.map(w => w.b || w).join(''), row = (b, id) => b.rows.filter(r => r.id === id)[0];
const one = { hasPartner: false, currentAge: 58, retireAge: 66, userRoth: 40000, taxable: 40000, salary: 85000, ssBenefit: 30000, spousePreTax: 0, spouseRoth: 0, propertyTax: 4000, spouseSS: 0, spouseSalary: 0, spending: 42000 };
const FIX = path.join(__dirname, 'fixtures', 'audit-v19.22');
const plans = { sample: {}, cuts: { spending: 95000, enableGuardrails: true, guardrailMinSpending: 85 }, deep: { spending: 100000, enableGuardrails: true }, one: { ...one, userPreTax: 420000, enableGuardrails: true }, poor: { ...one, userPreTax: 60000, enableGuardrails: true },
  goal: { spending: 70000, legacyGoal: 500000 }, goalCuts: { spending: 85000, legacyGoal: 500000, enableGuardrails: true }, sure: { ...one, userPreTax: 9000000, enableGuardrails: true }, later: { spending: 95000, enableGuardrails: true, enableSpendingReduction: true, spendingReductionPercent: 20 } };

// The plain way to the same answer: both runs in full, joined by simulation.
function byHand(p) {
  const run = (q) => A.runPaths(A.mapToReal(A.normalizeParams(q).params, p.numPaths)), g = p.legacyGoal || 0, on = run(p), off = run({ ...p, enableGuardrails: false }), n = { plan: 0, cuts: 0, goal: 0, out: 0, odd: 0 };
  on.forEach((r, i) => { const ok = !r.everShortfall && r.finalBalance >= g, bare = !off[i].everShortfall && off[i].finalBalance >= g; if (bare && !ok) n.odd++; n[ok ? bare ? 'plan' : 'cuts' : r.everShortfall ? 'out' : 'goal']++; });
  return n;
}

test('V20.18: the parts are counted from the runs behind the score, and add up to it', async () => {
  for (const [name, raw] of Object.entries(plans)) {
    const p = norm(raw), r = ME.compute(p), s = r.outcomes || await split(p), hand = byHand(p);
    for (const k of ['plan', 'cuts', 'goal', 'out']) assert.equal(s[k].count, hand[k], name + ' ' + k);
    assert.equal(hand.odd, 0, name + ': no simulation is worse off for cutting back');
    assert.equal(s.plan.count + s.cuts.count, r.outcomeCounts.success, name); assert.equal(s.out.count, r.outcomeCounts.shortfall, name);
    const b = X.bar(p, r, s); assert.ok(b, name); const t = (id) => (row(b, id) || { ticks: 0 }).ticks;
    assert.equal(t('plan') + t('cuts'), r.successRate, name + ': the parts that last are the score'); assert.equal(b.rows.reduce((x, y) => x + y.ticks, 0), 100, name);
    if (p.enableGuardrails) assert.equal(t('plan'), (await score(X.bare(p))).successRate, name + ': without cuts it is the score Compass gives without cuts');
  }
});
test('V20.18: the same on every pinned plan, with cuts and without', async () => {
  for (const f of fs.readdirSync(FIX).filter(x => /^\d.*\.json$/.test(x))) for (const on of [false, true]) {
    const raw = JSON.parse(fs.readFileSync(path.join(FIX, f), 'utf8')), p = A.normalizeParams({ ...(raw.params || raw), numPaths: 200, enableGuardrails: on }).params, r = ME.compute(p), s = r.outcomes || await split(p), b = X.bar(p, r, s);
    assert.ok(b, f + on); assert.equal(b.rows.reduce((x, y) => x + y.ticks, 0), 100, f + on); assert.equal(byHand(p).odd, 0, f + on); assert.ok(b.rows.every(x => x.ticks >= 0 && x.high > 0 && x.high <= 1 && !/NaN|undefined|null|Infinity/.test(say(x))), f + on + JSON.stringify(b.rows));
  }
});
test('V20.18: cuts off, or never needed: the bar is there with the score, and nothing is run twice', () => {
  const r = ME.compute(norm({})); assert.ok(r.outcomes); assert.equal(r.outcomes.cuts.count, 0);
  const s = ME.compute(norm(plans.sure)); assert.equal(s.guardrailSummary.cutCount, 0); assert.ok(s.outcomes); assert.equal(ME.compute(norm(plans.cuts)).outcomes, null, 'with cuts it has to be worked out');
});
test('V20.18: the leanest year, worked out by hand', async () => {
  const p = norm(plans.cuts), s = await split(p), on = A.runPaths(A.mapToReal(p, p.numPaths)), off = A.runPaths(A.mapToReal(X.bare(p), p.numPaths)), lean = [], less = [], years = [];
  on.forEach((r, i) => { if (r.everShortfall || !off[i].everShortfall) return; const L = r.log.filter(y => y.retired);
    lean.push(Math.min(...L.map(y => { const cut = Math.max(0, 1 - y.guardrailMult) * y.lifestylePlanned * y.inflation; return (y.spending - y.unfundedNeed) / (y.spending + cut); })));
    const c = L.filter(y => y.guardrailMult < 1); years.push(c.length); less.push(c.map(y => y.lifestylePlanned * (1 - y.guardrailMult)).sort((a, b) => a - b)[Math.floor((c.length - 1) / 2)]); });
  const mid = (a) => a.sort((x, y) => x - y)[Math.floor((a.length - 1) / 2)];
  assert.ok(Math.abs(s.cuts.lean - mid(lean)) < 1e-9); assert.equal(s.cuts.years, mid(years)); assert.equal(s.cuts.less, Math.round(mid(less) / 100) * 100);
  assert.ok(s.cuts.lean >= 0.849 && s.cuts.lean < 1, 'never below the floor of 85%: ' + s.cuts.lean); assert.ok(s.out.lean < s.cuts.lean);
  // What cutting back asks can be more, among the simulations that needed it, than in the typical one that had a cut. The bar speaks of the first.
  const d = norm(plans.deep), q = await split(d); assert.ok(q.cuts.less >= ME.compute(d).guardrailSummary.medianCutDollars);
});
const res = (n, extra) => ({ successRate: Math.floor((n.plan + n.cuts) / 50), planEndAge: 94, goal: 0, guardrailSummary: { cutCount: 3000, cutRate: 69 }, outcomeCounts: { n: 5000, success: n.plan + n.cuts, funded: 5000 - n.out, startedAtZero: 0 }, ...extra });
const made = (n) => ({ n: 5000, plan: { count: n.plan, lean: 1 }, cuts: { count: n.cuts, lean: 0.87, years: 27, less: 14300, part: 0.15 }, goal: { count: n.goal || 0, lean: 1 }, out: { count: n.out, lean: 0.5, age: 90 } });
const words = (raw, n, extra) => X.bar(norm(raw), res(n, extra), made(n));
test('V20.18: the words', () => {
  const b = words({ spending: 95000, enableGuardrails: true }, { plan: 3624, cuts: 954, out: 422 });
  assert.deepEqual(b.rows.map(r => [r.share, r.ticks, say(r)]), [['72%', 72, 'would last on the everyday spending you planned, $7,920 a month, without automatic cuts'], ['19%', 19, 'last only if you cut back to about $6,730 a month, 15% less than planned, typically for most of retirement'], ['9%', 9, 'run out of money even so, typically around age 90']]);
  assert.equal(b.note, 'Each line is 1% of the simulations. Shorter lines had less to live on.'); assert.match(b.tip, /^Green stands at full height, because it lasts without a single cut\./);
  const off = words({ spending: 95000 }, { plan: 3624, cuts: 0, out: 1376 }, { guardrailSummary: null }); assert.deepEqual(off.rows.map(r => [r.share, say(r)]), [['72%', 'last on the everyday spending you planned, $7,920 a month'], ['28%', 'run out of money, typically around age 90']]); assert.doesNotMatch(off.tip + off.often + off.note, /\bcuts?\b/); assert.equal(off.often, '');
});
test('V20.18 review: how often cuts came stands on the page, not only how often they decided it', async () => {
  // Green is what would have lasted without them. In the runs themselves most of green can have been cut too, so nothing may let it read as "never cut".
  const p = norm(plans.cuts), r = ME.compute(p), b = X.bar(p, r, await split(p)), never = A.runPaths(A.mapToReal(p, p.numPaths)).filter(x => !x.log.some(ME.isCutYear) && !x.everShortfall).length / 10;
  assert.ok(row(b, 'plan').ticks - never > 20, 'the case the reviewer found'); assert.match(say(row(b, 'plan')), /^would last .* without automatic cuts$/); assert.equal(b.often, 'Nobody can tell ahead of time which ones need cuts, so spending was lowered in about ' + Math.round(r.guardrailSummary.cutRate) + '% of the simulations.');
  const g = { enableGuardrails: true }, n = { plan: 100, cuts: 2400, out: 2500 }; assert.match(words(g, n, { guardrailSummary: { cutCount: 5000, cutRate: 100 } }).often, /lowered in every simulation\.$/); assert.match(words(g, n, { guardrailSummary: { cutCount: 4990, cutRate: 99.8 } }).often, /in almost every simulation\.$/);
  const page = read('cover-app', 'results-page.jsx'); assert.match(page, /parts\.often && <p data-often/); assert.match(page, /parts\.often \|\| \(lean && lean\.on\) \? null : window\.cvGuardrailLine/, 'said once'); assert.match(page, /onTry=\{lean && lean\.on \? onTry : null\}/);
});
test('V20.18: shares that round, and plans at either end', () => {
  const g = { enableGuardrails: true };
  assert.deepEqual(words(g, { plan: 5000, cuts: 0, out: 0 }).rows.map(r => [r.id, r.share, r.ticks]), [['plan', '100%', 100]]); assert.equal(words(g, { plan: 5000, cuts: 0, out: 0 }).note, 'Each line is 1% of the simulations.');
  let b = words(g, { plan: 4990, cuts: 7, out: 3 }); assert.deepEqual(b.rows.map(r => [r.id, r.share, r.ticks]), [['plan', '99%', 99], ['cuts', 'under 1%', 0], ['out', 'under 1%', 1]]); assert.doesNotMatch(say(row(b, 'out')), /age/, 'three simulations have no typical age');
  b = words(g, { plan: 0, cuts: 0, out: 5000 }); assert.equal(say(b.rows[0]), 'run out of money even with automatic cuts, typically around age 90'); assert.equal(b.rows[0].share, '100%');
  b = words(g, { plan: 0, cuts: 10, out: 4990 }); assert.match(say(row(b, 'cuts')), /^last only if you cut everyday spending to about /); assert.equal(row(b, 'out').share, 'over 99%');
});
test('V20.18: money to leave behind, no savings, and spending less later', () => {
  let b = words({ enableGuardrails: true, spending: 95000 }, { plan: 2500, cuts: 500, goal: 1000, out: 1000 }, { goal: 300000 });
  assert.deepEqual(b.rows.map(r => [r.id, r.ticks]), [['plan', 50], ['cuts', 10], ['goal', 20], ['out', 20]]); assert.match(say(b.rows[0]), /\$7,920 a month, and leave \$300k, without automatic cuts$/); assert.match(say(b.rows[1]), /^get there only if you cut back to about/); assert.equal(say(b.rows[2]), 'last, but leave less than $300k'); assert.match(say(b.rows[3]), /^run out of money even with automatic cuts,/, '"even so" would point at the row about leaving less');
  b = words({}, { plan: 2500, cuts: 0, out: 2500 }, { outcomeCounts: { n: 5000, success: 2500, funded: 2500, startedAtZero: 5000 } }); assert.match(say(b.rows[0]), /^cover the everyday spending you planned/); assert.match(say(b.rows[1]), /^don\u2019t cover every bill, typically around age 90$/);
  b = words({ enableGuardrails: true, spending: 95000, enableSpendingReduction: true, spendingReductionPercent: 20 }, { plan: 3000, cuts: 1000, out: 1000 }); assert.equal(say(b.rows[0]), 'would last on the spending you planned, without automatic cuts'); assert.match(say(b.rows[1]), /^last only if you spend about 15% less than planned, a cut of around \$1,190 a month, typically/);
});
test('V20.18: counts that aren\u2019t the ones behind the score are never shown', () => { const n = { plan: 3000, cuts: 1000, out: 1000 }, r = res(n); assert.equal(X.bar(norm({}), r, made({ ...n, plan: 2999 })), null); assert.equal(X.bar(norm({}), r, null), null); assert.equal(X.bar(norm({}), r, { ...made(n), n: 4000 }), null); });
test('V20.18: the scores never read the bar, and an old file beside the page is noticed', () => {
  assert.match(read('cover-app', 'results-page.jsx'), /!C\.bar \|\| !Pool\.split \|\| !ME\.outcomesAsync\) return/); assert.match(read('cover-app', 'short-start.js'), /'split:' && !\(r && r\.plan && r\.out\)\) r = null/); assert.match(read('cover-app', 'score-worker.js'), /kind === 'split'/);
  assert.equal((read('cover-app', 'real-engine.js').match(/outcomesOf\(/g) || []).length, 3);
});
test('V20.18: on the page itself the pool works it out too, when there are no workers', async () => {
  const P = S.ScorePool, p = norm({ ...plans.cuts, numPaths: 200 }), who = {}; const got = await new Promise((ok, no) => { const t = setTimeout(() => no(Error('never came')), 60000); P.on(() => { const r = P.peek(p, 'split'); if (r) { clearTimeout(t); ok(r); } }); P.want(p, who, true, 'split'); });
  assert.deepEqual(got, await split(p)); assert.equal(P.peek(p, 'both'), null, 'kept apart from the score');
});
