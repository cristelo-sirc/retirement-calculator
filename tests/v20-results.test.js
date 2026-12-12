// tests/v20-results.test.js — V20.0 Stage 6: background checks (extrasAsync), honest endpoints.
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadAdapter } = require('./audit-helpers.js');
const A = loadAdapter();
const ME = A.engine;
const extras = (p, base) => new Promise(res => ME.extrasAsync(p, base, res));

test('V20 S6 / RC1 F3g: 100 only for all; failures never round up', () => {
  const ok = { everDepleted: false, finalBalance: 1 }, bad = { everDepleted: true, everShortfall: true, finalBalance: 0 };   // RC1 F1: failure = unpaid bills
  const many = (k, n) => Array.from({ length: n }, (_, i) => (i < k ? ok : bad));
  assert.equal(A.successOf(many(4996, 5000), 0), 99);
  assert.equal(A.successOf(many(5000, 5000), 0), 100);
  assert.equal(A.successOf(many(19, 5000), 0), 0);   // RC1 (F3g, Cris): headline rounds down; details say "under 1%"
  assert.equal(A.successOf(many(0, 5000), 0), 0);
  assert.equal(ME.shareText(4, 5000), 'under 1%');
  assert.equal(ME.shareText(4996, 5000), 'over 99%');
});

test('V20 S6: safe-to-spend is confirmed at the FULL path count against the unrounded 90%', async () => {
  const p = { ...ME.DEFAULTS, numPaths: 2000 };
  const base = ME.compute(p);
  const ex = await extras(p, base);
  assert.equal(ex.sustainableChecked, true);
  const m = A.normalizeParams(p).params, real = A.mapToReal(m, 2000);
  const at = (s) => A.successExactOf(A.runPaths({ ...real, lifestyleSpending: s }), 0);
  assert.ok(at(ex.sustainableSpending) >= 90, `checked figure passes: ${at(ex.sustainableSpending)}`);
  assert.ok(ex.sustainableSpending <= base.sustainableSpending, 'never raised above the sample estimate');
  assert.equal(ex.sustainableSpendingNoCuts, null, 'guardrails off: one figure');
});

test('V20 S6: with guardrails, two figures, both honoring a planned slowdown', async () => {
  const p = { ...ME.DEFAULTS, numPaths: 1000, enableGuardrails: true, enableSpendingReduction: true, spendingReductionAge: 75, spendingReductionPercent: 20 };
  const base = ME.compute(p);
  const ex = await extras(p, base);
  assert.ok(ex.sustainableSpending != null && ex.sustainableSpendingNoCuts != null);
  assert.ok(ex.sustainableSpending >= ex.sustainableSpendingNoCuts, 'cuts allow more spending');
  const m = A.normalizeParams(p).params, real = A.mapToReal(m, 1000);
  assert.ok(A.successExactOf(A.runPaths({ ...real, enableGuardrails: false, lifestyleSpending: ex.sustainableSpendingNoCuts }), 0) >= 90);
});

test('V20 S6: Rule of 55 "not sure" runs both ways; material = 3+ points OR a verdict change', async () => {
  const p = { ...ME.DEFAULTS, numPaths: 1000, currentAge: 54, retireAge: 55, spouseRetireAge: 60, rule55: 'unsure' };
  const base = ME.compute(p);
  const ex = await extras(p, base);
  const s = ex.sensitivity.find(x => x.kind === 'rule55');
  assert.ok(s, 'rule55 sensitivity ran');
  assert.equal(s.base, base.successRate);
  assert.equal(s.material, Math.abs(s.alt - s.base) >= 3 || s.verdictChanges);
  assert.ok(s.alt >= s.base, 'penalty-free access never lowers the score');
});

test('V20 S6: no extra runs when nothing is uncertain', async () => {
  const p = { ...ME.DEFAULTS, numPaths: 500 };
  const ex = await extras(p, ME.compute(p));
  assert.equal(ex.sensitivity.length, 0);
});
