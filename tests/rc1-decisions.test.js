// tests/rc1-decisions.test.js -- RC1 Stage 3: F2a-c, F3d, F3f, F3g and the first-view copy.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { loadAdapter } = require('./audit-helpers.js');
const { loadBuilders } = require('./ui-builders-helper.js');
const A = loadAdapter(), ME = A.engine;
const W = loadBuilders(ME).window;
const DIR = path.join(__dirname, 'fixtures');
const audit = (id) => { const d = path.join(DIR, 'audit-v19.22'); return A.normalizeParams(JSON.parse(fs.readFileSync(path.join(d, fs.readdirSync(d).find(f => f.startsWith(id + '-'))), 'utf8')).params).params; };
const edge = (n) => A.normalizeParams(JSON.parse(fs.readFileSync(path.join(DIR, 'edge-cases', n + '.json'), 'utf8')).params).params;
const extras = (p, base) => new Promise(res => ME.extrasAsync(p, base, res));
const merged = (r, ex) => W.cvMergeExtras(r, { forResults: r, data: ex });
const detailText = (r) => JSON.stringify(W.cvScoreDetails(r));
const plain = (o) => JSON.parse(JSON.stringify(o));   // objects from the vm realm
const many = (k, n) => Array.from({ length: n }, (_, i) => (i < k ? { everShortfall: false, finalBalance: 1 } : { everShortfall: true, finalBalance: 0 }));

// ---- F3g ----
test('F3g: the headline rounds down; only a perfect run shows 100', () => {
  assert.equal(A.successOf(many(4477, 5000), 0), 89);
  assert.equal(A.successOf(many(4499, 5000), 0), 89);
  assert.equal(A.successOf(many(4500, 5000), 0), 90);
  assert.equal(A.successOf(many(4999, 5000), 0), 99);
  assert.equal(A.successOf(many(5000, 5000), 0), 100);
  assert.equal(A.successOf(many(3, 5000), 0), 0, 'under 1% shows 0; details say under 1%');
  assert.equal(ME.shareText(3, 5000), 'under 1%');
});

test('F3g: verdict and the 90% test use the exact rate at every boundary', () => {
  const v = (k) => A.verdictForRate(A.successExactOf(many(k, 5000), 0)).verdictWord;
  assert.equal(v(4499), 'Tight'); assert.equal(v(4500), 'On Track');
  assert.equal(v(3999), 'Shaky'); assert.equal(v(4000), 'Tight');
  assert.equal(v(3249), 'At Risk'); assert.equal(v(3250), 'Shaky');
  assert.ok(A.successExactOf(many(4499, 5000), 0) < 90, '4,499 falls short of the 90% test');
  assert.equal(A.successExactOf(many(4500, 5000), 0), 90, '4,500 qualifies exactly');
});

// V20.1: 2027 figures (was 4,477 of 5,000 = 89.54%). Figures only; see the change log in tests/golden.
test('F3g: case 11 (4,483 of 5,000) shows 89, 89.66% in details, and a verdict below On Track', () => {
  const r = ME.compute(audit('11'));
  assert.equal(r.outcomeCounts.success, 4483);
  assert.equal(r.successRate, 89);
  assert.equal(r.successExact, 89.66);
  assert.equal(r.verdictWord, 'Tight');
  assert.match(detailText(r), /4,483 of 5,000 simulations \(89\.66%\)/);
});

test('F3g: scoreAsync (Welcome) agrees with compute on case 11', async () => {
  const m = audit('11');
  const s = await new Promise(res => ME.scoreAsync(m, res));
  assert.equal(s.successRate, 89); assert.equal(s.verdictWord, 'Tight'); assert.equal(s.successExact, 89.66);
});

// ---- F2a ----
test('F2a: 5% change in confirmed safe-to-spend, just below / at / above, both directions', () => {
  const f = ME.safeChangeOf;
  assert.equal(f(100000, 104999).material, false);
  assert.equal(f(100000, 105000).material, true);
  assert.equal(f(100000, 105001).material, true);
  assert.equal(f(100000, 95001).material, false);
  assert.equal(f(100000, 95000).material, true);
  assert.equal(f(143000, 161000).pct, 12.6);
});

test('F2a: zero cases never divide by zero; two zeros need no alert', () => {
  assert.deepEqual(plain(ME.safeChangeOf(0, 5000)), { pct: null, material: true });
  assert.deepEqual(plain(ME.safeChangeOf(0, 0)), { pct: 0, material: false });
  assert.deepEqual(plain(ME.safeChangeOf(null, null)), { pct: 0, material: false }, '"no amount works" twice');
  assert.equal(ME.safeChangeOf(null, 20000).material, true);
  assert.equal(ME.safeChangeOf(20000, null).material, true);
});

// ---- F2a/F2b on case 32 ----
// V20.1: 2027 figures (was $143,000 at 4,530; next step 4,495; Rule of 55 $161,000 at 4,528, next 4,497). Figures only; see the change log in tests/golden.
test('F2b + F2a: case 32 confirmed limits, next step up fails, and the $18,000 swing is flagged', async () => {
  const m = audit('32'), base = ME.compute(m), ex = await extras(m, base);
  assert.equal(ex.sustainableSpending, 144000);
  const real = A.mapToReal(m, 5000);
  const funded = (s, patch) => A.outcomeCountsOf(A.runPaths(Object.assign({}, real, { lifestyleSpending: s }, patch || {})), 0).funded;
  assert.equal(funded(144000), 4509); assert.equal(funded(145000), 4482);
  const r55 = ex.sensitivity.find(x => x.kind === 'rule55');
  assert.equal(r55.material, true); assert.deepEqual(plain(r55.reasons), ['safe']);
  assert.equal(r55.safeBase, 144000, 'compares CONFIRMED figures'); assert.equal(r55.safeAlt, 162000);
  const realYes = A.mapToReal(Object.assign({}, m, { rule55: 'all' }), 5000);
  const fundedYes = (s) => A.outcomeCountsOf(A.runPaths(Object.assign({}, realYes, { lifestyleSpending: s })), 0).funded;
  assert.equal(fundedYes(162000), 4509); assert.equal(fundedYes(163000), 4487);
  const t = W.cvScoreAlert(merged(base, ex));
  assert.match(t.body, /\$162,000 a year instead of \$144,000/);
});

test('F2b: before confirmation no safe-to-spend number is shown anywhere', () => {
  const r = ME.compute(audit('32'));
  assert.ok(r.sustainableSpending > 0, 'the fast estimate exists internally');
  const fact = W.cvSafeFact(r.params, r);
  assert.equal(fact.value, 'Confirming…');
  assert.doesNotMatch(JSON.stringify(W.cvGlanceFacts(r.params, r)), /\$14\dk|\$14\d,000/);
  assert.doesNotMatch(detailText(r), /\$14\d/);
});

// ---- F2c ----
test('F2c: Both-alerts shows Roth once, signals one more, lists Rule of 55 in details', async () => {
  const m = edge('both-alerts'), base = ME.compute(m), ex = await extras(m, base), r = merged(base, ex);
  assert.equal(base.successRate, 84);
  assert.deepEqual(plain(ex.sensitivity.map(x => [x.kind, x.alt, x.material])), [['roth', 64, true], ['rule55', 92, true]]);   // V20.1: Roth was 63 with 2026 figures
  assert.match(W.cvScoreAlert(r).kicker, /Roth/);
  assert.equal(W.cvMaterialSens(r).length - 1, 1, 'one more warning on the closed control');
  const groups = W.cvScoreDetails(r), change = groups.find(g => g.title === 'What could change your result');
  assert.equal(change.rows.filter(x => x.warn).length, 1);
  assert.match(change.rows[0].label, /Rule of 55/);
  assert.doesNotMatch(JSON.stringify(change), /Depends on Roth/, 'the alert is not repeated');
});

test('F2c: priority order holds in both directions', () => {
  const it = (kind, delta, vc, pct) => ({ kind, delta, verdictChanges: vc, safeChangePct: pct, material: true });
  assert.deepEqual(plain(ME.sortSensitivity([it('roth', -21, true, -8), it('rule55', 8, true, 7)]).map(x => x.kind)), ['roth', 'rule55']);
  assert.deepEqual(plain(ME.sortSensitivity([it('roth', -4, false, -2), it('rule55', 9, true, 7)]).map(x => x.kind)), ['rule55', 'roth'], 'verdict change wins');
  assert.deepEqual(plain(ME.sortSensitivity([it('roth', -5, false, -2), it('rule55', 5, false, 12)]).map(x => x.kind)), ['rule55', 'roth'], 'then safe-to-spend');
  assert.deepEqual(plain(ME.sortSensitivity([it('roth', 0, false, 6), it('rule55', 0, false, 6)]).map(x => x.kind)), ['rule55', 'roth'], 'tie: Rule of 55 first');
  assert.deepEqual(plain(ME.sortSensitivity([{ kind: 'roth', material: false, delta: 0 }, it('rule55', 1, false, 9)]).map(x => x.kind)), ['rule55', 'roth'], 'material first');
});

// ---- F3d ----
test('F3d: "without changes" never appears when automatic cuts happened (RC2: occurrence, not dependence)', () => {
  const off = ME.compute(Object.assign({}, audit('06'), { numPaths: 1000 }));
  assert.equal(off.params.enableGuardrails, false);
  const noCuts = ME.compute(Object.assign({}, edge('pension-hundred'), { enableGuardrails: true, numPaths: 500 }));
  assert.equal(noCuts.guardrailSummary.cutCount, 0);
  assert.match(noCuts.verdictBlurb, /never needed an automatic spending cut/);
  const c05 = ME.compute(audit('05'));
  assert.equal(c05.verdictWord, 'On Track');
  assert.doesNotMatch(c05.verdictBlurb, /without changes/);
  // RC2 (RC1-02): replaces /relies on automatic spending cuts in 85%/. 3,964 of the 4,230 cut paths are
  // funded either way, so the wording states what happened, not a dependence.
  // V20.1: 4,209 of 5,000 (84%) with 2027 figures; 4,230 (85%) with 2026.
  assert.match(c05.verdictBlurb, /Automatic adjustments reduced spending in 84% of simulations/);
  assert.doesNotMatch(c05.verdictBlurb, /relies on|assumes automatic/);
  assert.match(c05.verdictBlurb, /planned 35% reduction at 75 is separate/);
  assert.equal(W.cvGuardrailLine(c05), 'Automatic adjustments reduced spending in about 84% of simulations.');
  assert.equal(W.cvDangerLine(c05), 'The money runs out in under 1% of the simulations, at 67 at the earliest.');
});

test('F3d: across all 32 audit plans, cuts and "without changes" never appear together', () => {
  const d = path.join(DIR, 'audit-v19.22');
  for (const f of fs.readdirSync(d)) {
    const m = A.normalizeParams(JSON.parse(fs.readFileSync(path.join(d, f), 'utf8')).params).params;
    if (!m.enableGuardrails) continue;
    const r = ME.compute(Object.assign({}, m, { numPaths: 500 }));
    if (r.guardrailSummary.cutCount > 0) assert.doesNotMatch(r.verdictBlurb, /without changes/, f);
  }
});

test('cut mention: shown from 10% of simulations, details only below', () => {
  const g = (rate) => ({ outcomeCounts: { n: 5000 }, guardrailSummary: { cutCount: Math.round(rate * 50), cutRate: rate } });
  assert.equal(W.cvGuardrailLine(g(9.98)), null);
  assert.match(W.cvGuardrailLine(g(10)), /about 10%/);
});

// ---- F3f ----
test('F3f: a late or mismatched background result is never merged; errors are labelled', () => {
  const r01 = ME.compute(Object.assign({}, audit('01'), { numPaths: 300 }));
  const r05 = ME.compute(Object.assign({}, audit('05'), { numPaths: 300 }));
  const stale = { forResults: r01, data: { sustainableChecked: true, sustainableSpending: 47000 } };
  const shown = W.cvMergeExtras(r05, stale);                   // switched to 05; 01's answer arrives late
  assert.equal(shown.sustainableChecked, false);
  assert.equal(W.cvSafeFact(shown.params, shown).value, 'Confirming…');
  assert.doesNotMatch(JSON.stringify(W.cvGlanceFacts(shown.params, shown)), /47/);
  const back = W.cvMergeExtras(r01, stale);                    // back on 01: its own answer applies
  assert.equal(back.sustainableSpending, 47000);
  const err = W.cvMergeExtras(r05, { forResults: r05, error: true });
  assert.equal(W.cvSafeFact(err.params, err).value, 'Not confirmed');
  assert.equal(W.cvMergeExtras(r05, null), r05);
});

// ---- first-view copy (F1 narrative) ----
test('F1 copy: Pension-Zero says income covered everything and never mentions unpaid bills', async () => {
  const m = edge('pension-zero'), base = ME.compute(m), r = merged(base, await extras(m, base));
  assert.equal(r.successRate, 100); assert.equal(r.verdictWord, 'On Track');
  // RC2 (RC1-08): factual statements only -- no attribution to guaranteed income.
  assert.equal(W.cvDangerLine(r), 'You start retirement with no savings to fall back on.');
  const all = W.cvDangerLine(r) + detailText(r) + JSON.stringify(W.cvOutcomes(r));
  assert.doesNotMatch(all, /unpaid|ran out of money|came up short in/i);
  assert.match(detailText(r), /Savings when retirement starts.*\$0/);
});

// V20.1: $24,105 (was $24,205). By hand: the 2027 joint deduction is $1,000 higher, so tax at 10% is $100 lower.
test('F3e copy: case 01 names $24,105 at 61 including $3,825 payroll tax', () => {
  const r = ME.compute(audit('01'));
  assert.deepEqual(JSON.parse(JSON.stringify(r.firstShortfall)), { age: 61, amount: 24105, payroll: 3825, view: 'average' });
  assert.match(W.cvDangerLine(r), /^The money starts running out at 61\. /);   // V20.13: the amount is in the details and the table, not in the sentence
  assert.match(detailText(r), /Age 61: \$24,105 short, including \$3,825 payroll tax/);
});

test('headline label: covering all expenses (and the legacy goal when set)', () => {
  assert.equal(W.cvChanceLabel({ legacyGoal: 0 }), 'How often your money lasts');
  assert.equal(W.cvChanceLabel({ legacyGoal: 500000 }), 'How often your money lasts and leaves $500k');
});

test('performance: progressive delivery gives confirmed figures first, then the what-ifs', async () => {
  const m = edge('both-alerts'), base = ME.compute(m), got = [];
  await new Promise(res => ME.extrasAsync(m, base, (ex) => { got.push(ex); if (!ex.partial) res(); }, { progressive: true }));
  // V20.3: a delivery in between carries the "what if" rows.
  assert.equal(got.length, 3);
  assert.equal(got[0].partial, true); assert.equal(got[0].sensitivity, null); assert.equal(got[0].whatIf, null);
  assert.equal(got[1].partial, true); assert.equal(got[1].sensitivity, null); assert.ok(got[1].whatIf);
  assert.equal(got[0].sustainableSpending, got[2].sustainableSpending, 'same confirmed figure in every delivery');
  assert.equal(got[2].sensitivity.length, 2);
  const r = merged(base, got[0]);
  assert.equal(W.cvScoreAlert(r), null, 'no alert until the checks finish');
  assert.match(detailText(r), /Checking how much your answers matter/);
});
