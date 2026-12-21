// tests/v20-early-access.test.js — V20.0 Stage 4 (audit 2026-12-11 finding 32): 10% additional tax
// before 59 1/2, the Rule of 55 (employer plan tracked separately), withdrawal order, Roth flag.
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadFinancialEngine, loadAdapter, auditParams } = require('./audit-helpers.js');
const E = loadFinancialEngine();
const A = loadAdapter();
const close = (a, b, msg, tol = 1) => assert.ok(Math.abs(a - b) <= tol, `${msg}: ${a} vs ${b}`);
const base = { currentAge: 55, retireAge: 55, endAge: 62, userPreTaxBalance: 2000000, lifestyleSpending: 80000,
  stockReturn: 0, bondReturn: 0 };

test('V20 S4: without an exception, pre-tax money before 59 1/2 owes 10% (half in the year you are 59, none at 60)', () => {
  const log = E.simulatePath(auditParams(base), 0).log;
  const y55 = log.find(y => y.age === 55), y59 = log.find(y => y.age === 59), y60 = log.find(y => y.age === 60);
  close(y55.earlyPenalty, 0.10 * y55.wdPreTax, 'age 55: 10% of the pre-tax draw');
  close(y59.earlyPenalty, 0.05 * y59.wdPreTax, 'age 59: half the year is after 59 1/2');
  close(y60.earlyPenalty, 0, 'age 60: none');
  assert.ok(y55.taxBill >= y55.earlyPenalty, 'penalty is part of the tax bill');
});

test('V20 S4: Rule of 55 (all in the employer plan, left at 55) removes the penalty', () => {
  const r = E.simulatePath(auditParams({ ...base, userRule55On: true, userRule55Balance: 2000000 }), 0);
  assert.ok(r.log.every(y => y.earlyPenalty === 0));
  // V20.1 (2027), by hand: draw W covers $80,000 plus its own tax. Taxable = W - 16,600, in the 22%
  // bracket: tax = 5,987 + 22% x (W - 16,600 - 52,025), so W = 70,889.50 / 0.78 = $90,884.
  close(r.log[0].totalWithdrawal + r.log[0].rmd, 90884, 'audit case 32 draw', 5);
});

test('V20 S4: part in the employer plan -> that part first (penalty-free), the rest penalized', () => {
  const r = E.simulatePath(auditParams({ ...base, userRule55On: true, userRule55Balance: 150000 }), 0);
  const y55 = r.log[0], y56 = r.log[1];
  assert.equal(y55.earlyPenalty, 0, 'year 1 fits inside the $150k employer plan');
  assert.ok(y56.earlyPenalty > 0, 'year 2 exhausts it and pays 10% on the remainder');
  close(y56.earlyPenalty, 0.10 * (y56.wdPreTax - y55.rule55Balance), 'penalty only on the non-plan part', 2);
});

test('V20 S4: the Rule of 55 needs separation -- still working means no penalty-free access', () => {
  // spouse retired at 55 and draws from the user's pre-tax while the user (55) still works
  const r = E.simulatePath(auditParams({ currentAge: 55, retireAge: 58, spouseAge: 55, spouseRetireAge: 55, endAge: 57,
    userPreTaxBalance: 1000000, lifestyleSpending: 60000, userRule55On: true, userRule55Balance: 1000000,
    stockReturn: 0, bondReturn: 0 }), 0);
  assert.ok(r.log[0].earlyPenalty > 0, 'user has not left the job yet');
});

test('V20 S4: nobody under 59 1/2 -> identical to the pre-V20 order (no penalty, same draws)', () => {
  const p = auditParams({ currentAge: 62, retireAge: 62, spouseAge: 63, spouseRetireAge: 62, endAge: 80,
    userPreTaxBalance: 400000, spousePreTaxBalance: 300000, lifestyleSpending: 70000 });
  assert.ok(E.simulatePath(p, 0).log.every(y => y.earlyPenalty === 0 && y.rothEarly === 0));
});

test('V20 S4: Roth drawn before 59 1/2 is flagged; the worst-case run taxes and penalizes it', () => {
  const p = auditParams({ currentAge: 52, retireAge: 52, endAge: 58, userRothBalance: 600000, lifestyleSpending: 60000,
    stockReturn: 0, bondReturn: 0 });
  const head = E.simulatePath(p, 0), worst = E.simulatePath({ ...p, _rothEarlyWorstCase: true }, 0);
  assert.ok(head.rothEarlyTotal > 0 && head.log[0].taxBill === 0, 'headline: flagged, no tax');
  assert.ok(worst.log[0].taxBill > 0.10 * worst.log[0].wdRoth, 'worst case: income tax + 10%');
});

test('V20 S4: adapter asks only when relevant and sends the answer only when it applies', () => {
  const D = A.normalizeParams({}).params;
  const at = (o) => A.mapToReal(A.normalizeParams({ ...D, currentAge: 50, ...o }).params, 100);
  assert.equal(at({ retireAge: 56, rule55: 'all' }).userRule55On, true);
  assert.equal(at({ retireAge: 52, rule55: 'all' }).userRule55On, false, 'leaving before 54 never qualifies');
  assert.equal(at({ retireAge: 62, rule55: 'all' }).userRule55On, false, 'not needed at 60+');
  assert.equal(at({ retireAge: 56, rule55: 'unsure' }).userRule55On, false, 'not sure = cautious (penalty applies)');
  assert.equal(at({ retireAge: 56, rule55: 'part', rule55Amount: 9e9 }).userRule55Balance, D.userPreTax, 'part is capped at the balance');
});
