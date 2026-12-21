// tests/v20-audit-scenarios.test.js — the 32 scenario plans from the independent v19.22 audit
// (2026-12-11, fixtures in tests/fixtures/audit-v19.22/), run through the real adapter + engine.
// Each assertion states the CORRECTED behavior. Path counts use the plan's own 5,000 paths.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { loadAdapter } = require('./audit-helpers.js');
const A = loadAdapter();
const DIR = path.join(__dirname, 'fixtures', 'audit-v19.22');
function plan(id) {
  const f = fs.readdirSync(DIR).find(x => x.startsWith(id + '-'));
  return JSON.parse(fs.readFileSync(path.join(DIR, f), 'utf8')).params;
}
function run(id, patch) {
  const m = Object.assign({}, A.normalizeParams(plan(id)).params, patch || {});
  const real = A.mapToReal(m, m.numPaths || 5000);
  return { m, real, results: A.runPaths(real) };
}
function steady(id) {
  const { m, real } = run(id, { numPaths: 500 });
  return { m, log: A.simulatePath(Object.assign({}, real, { stockVol: 0, bondVol: 0, numPaths: 1 }), 0).log };
}
module.exports = { plan, run, steady };

test('audit 01: staggered retirement with unpaid ages 61-63 has ZERO successful paths', () => {
  const { results } = run('01');
  assert.equal(A.successOf(results, 0), 0);
  assert.ok(results.every(r => r.everShortfall && r.firstShortfallAge === 61));
});

test('audit 02: windfall in a short year pays the bills first; no path is fully funded', () => {
  const { results } = run('02');
  assert.equal(A.successOf(results, 0), 0);
  const s = steady('02').log.find(y => y.age === 61);
  assert.ok(Math.abs(s.windfallToBills - 38873) <= 1, 'steady view: $38,873 of the windfall pays age-61 bills');
});

test('audit 26: wages from a job count toward the earnings test (all of a $21k benefit withheld at 62)', () => {
  const { m, log } = steady('26');
  const y62 = log.find(y => y.age === 62);
  assert.equal(m.salary, 80000);
  assert.ok(y62.ssIncome < 1, `benefit fully withheld, got ${y62.ssIncome}`);
});

test('audit 27: an annuity in the other-income box is NOT earnings-tested; work pay still is', () => {
  const work = steady('27').log.find(y => y.age === 63);
  // V20.1 (2027 limit $25,560): $50,000 of work pay withholds (50,000 - 25,560) / 2 = $12,220.
  assert.ok(Math.abs(work.ssIncome - 8780) <= 1, 'work pay: $21,000 - $12,220 withheld');
  const { real } = run('27', { partTimeType: 'other', numPaths: 500 });
  const other = A.simulatePath(Object.assign({}, real, { stockVol: 0, bondVol: 0 }), 0).log.find(y => y.age === 63);
  assert.ok(Math.abs(other.ssIncome - 21000) <= 1, 'annuity: full $21,000');
});

test('audit 28: both claim at 62 -> own reduced + reduced spousal excess, added ($49,800)', () => {
  const y62 = steady('28').log.find(y => y.age === 62);
  assert.ok(Math.abs(y62.ssIncome - 49800) <= 1, `got ${y62.ssIncome}`);
});

test('audit 29: a COLA pension starts at the entered amount and grows from its first payment', () => {
  const log = steady('29').log;
  assert.ok(Math.abs(log.find(y => y.age === 65).pensionIncome - 50000) <= 1);
  assert.ok(Math.abs(log.find(y => y.age === 66).pensionIncome - 51500) <= 1);
});

test('audit 30: RMD at 75 is the prior-year pre-tax balance / 24.6 (~$79,966), not the post-return $85,563', () => {
  const log = steady('30').log;
  const y75 = log.find(y => y.age === 75);
  assert.ok(Math.abs(y75.rmd - 79966) <= 2, `got ${y75.rmd}`);
});

// V20.1 (2027): $60,000 less 16,600 + 2,100 + 6,000 = 35,300 taxable -> $3,980; without the age
// deductions it would be 1,280 + 12% x 30,600 = $4,952.
test('audit 31: 65-year-old filer gets the age deductions ($3,980, not $4,952)', () => {
  const y = steady('31').log[0];
  assert.ok(Math.abs(y.taxBill - 3980) <= 1, `got ${y.taxBill}`);
});

test('audit 32: retiring at 55 -- 10% applies unless the Rule of 55 answer is yes', () => {
  const noAns = steady('32').log.find(y => y.age === 55);
  assert.ok(noAns.earlyPenalty > 9000, `not sure -> penalty, got ${noAns.earlyPenalty}`);
  const { real } = run('32', { rule55: 'all', numPaths: 500 });
  const yes = A.simulatePath(Object.assign({}, real, { stockVol: 0, bondVol: 0 }), 0).log.find(y => y.age === 55);
  assert.equal(yes.earlyPenalty, 0);
  // V20.1 (2027): by hand, W = 80,000 + 5,987 + 22% x (W - 16,600 - 52,025) -> $90,884 (was $91,242).
  assert.ok(Math.abs(yes.totalWithdrawal - 90884) <= 2, `got ${yes.totalWithdrawal}`);
});

test('audit 12/13: swapping who retires first no longer changes the score with guardrails on', () => {
  const a = run('12').results, b = run('13').results;
  assert.equal(A.successOf(a, 0), A.successOf(b, 0));
  const count = (rs) => rs.filter(r => !(r.everDepleted || r.everShortfall)).length;
  assert.equal(count(a), count(b), 'identical path counts');
});

test('audit 04: a missed legacy goal is named as such, not as running out of money', () => {
  const r = A.engine.compute(plan('04'));
  assert.equal(r.outcomeCounts.depleted, 0);
  assert.equal(r.outcomeCounts.funded, 5000, 'bills paid in every future');
  assert.equal(r.failCause, 'legacy');
  assert.match(r.verdictBlurb, /what falls short/i);
  assert.doesNotMatch(r.verdictBlurb, /runs out of money/i);
  // RC1 (F3g, Cris "Score display"): the headline rounds down, so 19 of 5,000 (0.38%) shows 0;
  // the details give the exact count, never "none".
  assert.equal(r.successRate, 0);
  assert.equal(r.outcomeCounts.success, 19);
  assert.equal(A.engine.shareText(19, 5000), 'under 1%');
});

test('audit 04: the delay card scores exactly what applying it produces (and says the plan end moves)', () => {
  const p = plan('04');
  const mv = A.engine.computeMoves(p, null, {}).moves.find(x => x.id === 'delay');
  const applied = A.normalizeParams(Object.assign({}, A.normalizeParams(p).params, { retireAge: 63 })).params;
  const rApplied = A.successOf(A.runPaths(A.mapToReal(applied, 5000)), applied.legacyGoal);
  assert.equal(mv.rate, rApplied);
  assert.equal(mv.endAgeMovedTo, 64);
  assert.match(mv.detail, /extends the plan to age 64/);
});

test('audit 05: 4 failures in 5,000 never show as 100 or as "none"', () => {
  const r = A.engine.compute(plan('05'));
  assert.ok(r.outcomeCounts.n - r.outcomeCounts.success > 0, 'some futures fail');
  assert.ok(r.successRate <= 99);
  assert.ok(r.depletionSummary.failedCount > 0 && r.depletionSummary.everDepletedShare > 0);
});
