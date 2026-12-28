// tests/rc2-corrections.test.js -- RC2: Codex RC1 review, rounds 1-2 (RC1-01 .. RC1-13). All plans synthetic.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { loadAdapter } = require('./audit-helpers.js');
const { loadBuilders } = require('./ui-builders-helper.js');
const PR = require('../cover-app/plan-refresh.js');
const A = loadAdapter(), ME = A.engine, D = A.DEFAULTS;
const W = loadBuilders(ME).window;
W.PlanRefresh = PR;
const ROOT = path.join(__dirname, '..'), DIR = path.join(__dirname, 'fixtures');
const rawAudit = (id) => { const d = path.join(DIR, 'audit-v19.22'); return JSON.parse(fs.readFileSync(path.join(d, fs.readdirSync(d).find(f => f.startsWith(id + '-'))), 'utf8')).params; };
const audit = (id) => A.normalizeParams(rawAudit(id)).params;
const edge = (n) => A.normalizeParams(JSON.parse(fs.readFileSync(path.join(DIR, 'edge-cases', n + '.json'), 'utf8')).params).params;
const extras = (p, base) => new Promise(res => ME.extrasAsync(p, base, res));
const merged = (r, ex) => W.cvMergeExtras(r, { forResults: r, data: ex });
const detailText = (r) => JSON.stringify(W.cvScoreDetails(r));
const plain = (o) => JSON.parse(JSON.stringify(o));
const src = (f) => fs.readFileSync(path.join(ROOT, 'cover-app', f), 'utf8');

// ---- RC1-01 ----
// V20.1: 2027 figures (was 904 and 717 of 1,000). Figures only; see the change log in tests/golden.
test('RC1-01: the recommended budget is checked for early Roth use even when the entered one has none', async () => {
  const m = Object.assign({}, edge('both-alerts'), { spending: 40000, userPreTax: 400000, pension: 60000, pensionStartAge: 55, rule55: 'no', numPaths: 1000 });
  const base = ME.compute(m);
  assert.equal(base.earlyAccess.rothEarlyPaths, 0, 'no early Roth at the entered $40,000');
  const ex = await extras(m, base);
  assert.equal(ex.sustainableSpending, 149000);
  const it = plain(ex.sensitivity).find(x => x.kind === 'rothAtSafe');
  assert.ok(it, 'a recommendation-only Roth check is reported');
  assert.equal(it.pathShare, 'over 99%');                      // 995 of 1,000
  assert.equal(it.fundedAtSafe, 906); assert.equal(it.fundedAtSafeStressed, 725);
  assert.equal(it.safeAlt, 139000); assert.equal(it.material, true); assert.deepEqual(it.reasons, ['safe']);
  const r = merged(base, ex), alert = W.cvScoreAlert(r);
  assert.match(alert.kicker, /recommended budget/);
  assert.match(alert.body, /entered budget of \$40,000 doesn.t use Roth savings early/);
  assert.match(alert.body, /recommended \$149,000/);
  assert.match(alert.body, /90\.6% of simulations instead of|72\.5% of simulations instead of 90\.6%/);
  assert.match(alert.body, /would be \$139,000/);
});

// ---- RC1-01 / RC1-10: pending, partial and terminal states ----
test('RC1-10: pending, failure after partial delivery, and stale retries end in honest states', () => {
  const r = ME.compute(Object.assign({}, audit('05'), { numPaths: 500 }));
  // Pending: no extras yet -> the check row says Calculating, safe-to-spend says Confirming.
  assert.match(detailText(r), /Checking how much your answers matter.*Calculating/);
  assert.equal(W.cvSafeFact(r.params ? audit('05') : {}, r).value, 'Confirming…');
  // Total failure: every pending row ends in a final state.
  const failed = W.cvMergeExtras(r, W.cvExtrasNext(null, r, null));
  const t = detailText(failed);
  assert.doesNotMatch(t, /Calculating|Confirming/, 'no endless pending text');
  assert.match(t, /Not available/);
  assert.equal(W.cvSafeFact(audit('05'), failed).value, 'Not confirmed');
  // Partial delivery, then failure: the confirmed figure stays; only the what-if row fails.
  const partial = { sustainableChecked: true, sustainableSpending: 132000, sustainableSpendingNoCuts: 103000,
    sustainableCapped: false, sustainableNoCutsCapped: false, noAdjust: { n: 500, funded: 470, success: 470 }, sensitivity: null, partial: true };
  const s1 = W.cvExtrasNext(null, r, partial), s2 = W.cvExtrasNext(s1, r, null);
  const pf = W.cvMergeExtras(r, s2);
  assert.equal(W.cvSafeFact(audit('05'), pf).value, '$132,000/yr');
  assert.match(detailText(pf), /Not available — the check didn’t finish/);
  assert.doesNotMatch(detailText(pf), /Calculating|Confirming/);
  // Stale: a failure for a NEW plan never inherits the old plan's figures.
  const r2 = ME.compute(Object.assign({}, audit('01'), { numPaths: 500 }));
  const s3 = W.cvExtrasNext(s1, r2, null);
  assert.equal(s3.data, null);
  assert.equal(W.cvMergeExtras(r, s3), r, 'state for another results object is never merged');
  // The final delivery replaces the partial.
  assert.equal(W.cvExtrasNext(s1, r, Object.assign({}, partial, { sensitivity: [] })).data.sensitivity.length, 0);
});

// ---- RC1-02 ----
test('RC1-02: case 05 says cuts happened, with the same-markets comparison beside it', () => {
  const base = ME.compute(audit('05'));
  // V20.1: 84% and 4,737 with 2027 figures (85% and 4,734 with 2026).
  assert.match(base.verdictBlurb, /Automatic adjustments reduced spending in 84% of simulations/);
  assert.doesNotMatch(base.verdictBlurb, /relies on/);
  const r = merged(base, { sustainableChecked: true, sustainableSpending: 132000, sustainableSpendingNoCuts: 103000,
    noAdjust: { n: 5000, funded: 4737, success: 4737 }, sensitivity: [] });
  assert.match(detailText(r), /Lasts in 4,994 of 5,000 \(99\.88%\) with adjustments · 4,737 \(94\.74%\) without/);
  assert.match(detailText(r), /planned 35% reduction at 75 happens in every simulation/);
});

// ---- RC1-03 ----
test('RC1-03: an explicit $0 survives on a current plan; an untouched V19.22 sample still upgrades', () => {
  const cur = Object.assign({}, D, { jobNoSS: true, healthcare65: 0 });
  assert.equal(A.normalizeParams(cur).params.healthcare65, 0, 'direct normalization');
  const back = W.CompassIO.parsePlan(W.CompassIO.buildPlanJSON(cur));
  assert.equal(back.ok, true); assert.equal(back.params.healthcare65, 0, 'file round trip');
  assert.equal(back.params.jobNoSS, true);
  // Current plan identical to the sample except healthcare65 = 0 (V20 keys present): kept.
  assert.equal(A.normalizeParams(Object.assign({}, D, { healthcare65: 0 })).params.healthcare65, 0);
  // Untouched V19.22 sample (no V20 keys): upgraded, directly and through a file.
  const old = rawAudit('16');
  for (const k of ['partTimeType', 'jobNoSS', 'rule55']) assert.equal(old[k], undefined, 'fixture predates V20');
  assert.equal(A.normalizeParams(old).params.healthcare65, D.healthcare65);
  const oldBack = W.CompassIO.parsePlan(JSON.stringify({ schema: 'compass-retirement-plan', version: '19.22', params: old }));
  assert.equal(oldBack.params.healthcare65, D.healthcare65);
  // Idempotent.
  const once = A.normalizeParams(cur).params;
  assert.deepEqual(plain(A.normalizeParams(once).params), plain(once));
});

// ---- RC1-04 ----
test('RC1-04: the search tests the cap itself; both budgets give the same capped lower bound', async () => {
  const m0 = Object.assign({}, audit('04'), { endAge: 62, legacyGoal: 0, userRoth: 3000000, stockVol: 0, bondVol: 0, numPaths: 500 });
  for (const spending of [50000, 150000]) {
    const m = Object.assign({}, m0, { spending }), ex = await extras(m, ME.compute(m));
    assert.equal(ex.sustainableSpending, ME.SPEND_CAP, `entered $${spending}`);
    assert.equal(ex.sustainableCapped, true);
    assert.equal(W.cvSafeFact(m, merged(ME.compute(m), ex)).value, 'at least $2,000,000/yr');
  }
});

test('RC1-04: exact confirmed amounts everywhere; no percentage from a lower bound', () => {
  const r = { sustainableChecked: true, sustainableSpending: 1137000, sustainableCapped: false };
  assert.equal(W.cvSafeFact({}, r).value, '$1,137,000/yr', 'never rounded to $1.14M (fails) or $1.13M (understates)');
  assert.equal(W.cvSafeAmt(2000000, true), 'at least $2,000,000');
  const cap = ME.SPEND_CAP, f = (b, a, bc, ac) => plain(ME.safeChangeOf(b, a, bc, ac));
  assert.deepEqual(f(cap, cap, true, true), { pct: null, material: false, indeterminate: true }, 'two lower bounds');
  assert.deepEqual(f(cap, 1800000, true, false), { pct: null, material: true, indeterminate: false }, 'drop of at least 10%');
  assert.deepEqual(f(cap, 1950000, true, false), { pct: null, material: false, indeterminate: true }, 'drop of at least 2.5%: unknown');
  assert.deepEqual(f(1800000, cap, false, true), { pct: null, material: true, indeterminate: false });
  assert.deepEqual(f(1950000, cap, false, true), { pct: null, material: false, indeterminate: true });
  assert.equal(f(100000, 105000).material, true, 'uncapped rule unchanged');
  // Every primary display uses the exact formatter, not the compact one.
  const cc = src('compass-cover.jsx');
  assert.doesNotMatch(cc, /sustainableSpending(NoCuts)?, \{ compact: true \}/);
});

// ---- RC1-05 ----
test('RC1-05: with a legacy goal, Charts, tooltip and safe-to-spend name the combined result', () => {
  const p = Object.assign({}, D, { legacyGoal: 500000 });
  assert.match(W.cvChanceTooltip(p), /AND you finish with at least \$500k/);
  assert.equal(W.cvChanceTooltip(D), W.CV_CHANCE_TOOLTIP);
  const fact = W.cvSafeFact(p, { sustainableChecked: true, sustainableSpending: null });
  assert.match(fact.sub, /no spending level lasts and leaves \$500k/);
  assert.match(W.cvSafeFact(p, { sustainableChecked: true, sustainableSpending: 90000 }).sub, /, with \$500k left, in at least 90% of simulations/);
  const cc = src('compass-cover.jsx');
  assert.doesNotMatch(cc, /label="Chance of covering all expenses"/, 'no hard-coded expenses-only label');
  assert.match(cc, /label=\{cvChanceLabel\(params\)\}/);
  assert.match(src('cover-mobile.jsx'), /cvChanceTooltip\(params\)/);
});

// ---- RC1-07 ----
test('RC1-07: a $0 ending balance cannot bypass the cash check; the column says future dollars', () => {
  const cs = src('retire-charts.jsx');
  const fn = cs.match(/function rcRowChecks\(r\) \{[\s\S]*?\n\}/)[0];
  const ctx = {}; vm.createContext(ctx); vm.runInContext(fn + ';this.f = rcRowChecks;', ctx);
  const row = { retired: true, startBalance: 1000, growth: 0, contributions: 0, grossWithdrawals: 1000, savedBack: 0, endBalance: 0,
    wages: 0, ss: 0, pensionOther: 0, windfallToBills: 0, unpaid: 0, expenses: 1000, taxes: 0, payrollTax: 0, windfallBanked: 0 };
  assert.equal(ctx.f(row).ok, true, 'reconciling row passes');
  assert.equal(ctx.f(Object.assign({}, row, { expenses: 5000 })).ok, false, '$4,000 of cash unaccounted for fails even at $0');
  assert.match(cs, /Adds up \(future \$\)/);
  assert.match(cs, /That gap is inflation, not missing money/);
});

// ---- RC1-08 ----
test('RC1-08: a windfall-funded, zero-reserve plan gets factual statements only', () => {
  const m = Object.assign({}, edge('pension-zero'), { pension: 0, endAge: 56, enableWindfall: true, windfallAmount: 50000, windfallAge: 55, numPaths: 500 });
  const r = ME.compute(m);
  const all = W.cvDangerLine(r) + detailText(r) + JSON.stringify(W.cvOutcomes(r));
  assert.doesNotMatch(all, /guaranteed income/i);
  assert.doesNotMatch(all, /reserve builds|savings build/i, 'every path ends at $0, so no growth claim');
});

// ---- RC1-09 ----
test('RC1-09: employer-only pre-tax deposits make the Rule of 55 question apply, for both partners', () => {
  const u = A.normalizeParams(Object.assign({}, D, { retireAge: 55, userPreTax: 0, salary: 150000, savingsRate: 0, employerContributionRate: 12, employerContributionDest: 'pretax' })).params;
  assert.equal(ME.rule55Relevant(u, 'user'), true);
  assert.equal(A.mapToReal(Object.assign({}, u, { rule55: 'all' }), 500).userRule55On, true);
  assert.equal(A.mapToReal(Object.assign({}, u, { rule55: 'unsure' }), 500).userRule55On, false, 'asking never presumes eligibility');
  assert.equal(ME.rule55Relevant(Object.assign({}, u, { employerContributionDest: 'roth' }), 'user'), false, 'Roth employer deposits do not count');
  const s = A.normalizeParams(Object.assign({}, D, { hasPartner: true, spouseRetireAge: 56, spousePreTax: 0, spouseSalary: 90000, spouseSavingsRate: 0, spouseEmployerContributionRate: 5, spouseEmployerContributionDest: 'pretax' })).params;
  assert.equal(ME.rule55Relevant(s, 'spouse'), true);
  assert.equal(A.mapToReal(Object.assign({}, s, { spouseRule55: 'all' }), 500).spouseRule55On, true);
});

// ---- RC1-11 ----
test('RC1-11: every on-screen version stamp matches the title; no stale V19.22 chrome', () => {
  const title = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8').match(/<title>.*?V(\d+\.\d+)<\/title>/)[1];
  const all = ['compass-cover.jsx', 'cover-inputs.jsx', 'cover-mobile.jsx'].map(src).join('\n');
  const tags = [...all.matchAll(/tag="V([\d.]+)"/g)].map(x => x[1]);
  assert.ok(tags.length >= 2);
  for (const t of tags) assert.equal(t, title, `CoverChrome tag V${t}`);
  const kickers = [...all.matchAll(/>V(\d+\.\d+)</g)].map(x => x[1]);
  assert.ok(kickers.length >= 4);
  for (const k of kickers) assert.equal(k, title, `stamp V${k}`);
});

// ---- RC1-13 ----
test('RC1-13: the 3-point trigger is exact -- 3.00 qualifies, 2.98 and 2.6 do not', () => {
  assert.equal(ME.scoreMovedExact(4500, 5000, 4650, 5000), true, 'exactly 3.00 points');
  assert.equal(ME.scoreMovedExact(4500, 5000, 4649, 5000), false, '2.98 points');
  assert.equal(ME.scoreMovedExact(968, 1000, 994, 1000), false, 'case 32: 96.8% -> 99.4% is 2.6 points (floored 96 -> 99 looked like 3)');
  assert.equal(ME.scoreMovedExact(4650, 5000, 4500, 5000), true, 'either direction');
  // Priority follows the exact difference too.
  const it = (kind, d) => ({ kind, material: true, verdictChanges: false, delta: Math.round(d), deltaExact: d, safeChangePct: 0 });
  assert.deepEqual(plain(ME.sortSensitivity([it('rule55', 3.2), it('roth', 3.4)]).map(x => x.kind)), ['roth', 'rule55'], 'rounded deltas tie at 3; exact 3.4 > 3.2');
});
