// tests/v20-cash-integrity.test.js — V20.0 Stage 1 (audit 2026-12-11, finding 1).
// Every year from the first retirement onward must balance:
//   wages + pensions + part-time + SS + RMD + withdrawals + windfall-to-bills + UNPAID
//     == spending + tax + surplus banked          (to $1)
// and any year with UNPAID > $1 must fail the path. Pre-V20 the B1 identity was only checked
// for fully-retired, solvent years, which is how the staggered-retirement gap survived.
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadFinancialEngine, loadAdapter, auditParams, checkConservation } = require('./audit-helpers.js');
const { simulatePath } = loadFinancialEngine();

function identityViolations(r) {
  const bad = [];
  for (const y of r.log) {
    // V20.0 (S3): payroll tax comes out of wages/work income before anything is spent.
    const sources = y.wages + y.pensionIncome + y.partTimeIncome + y.ssIncome + y.rmd + y.totalWithdrawal
      + (y.windfallToBills || 0) + (y.unfundedNeed || 0) - (y.payrollTax || 0);
    const uses = y.spending + y.taxBill + (y.surplusBanked || 0);
    // Only years with modeled spending: once anyone is retired, or any year with unpaid need.
    if (y.spending > 0 || y.unfundedNeed > 0) {
      // Sources may exceed uses ONLY by leftover take-home wages: by design (V19.5 F-SURPLUS),
      // excess salary is assumed spent on unmodeled living costs and is never banked. Anything
      // else -- a deficit, or an excess larger than wages -- is a real imbalance.
      const excess = sources - uses;
      if (excess < -1 || excess > y.wages - (y.payrollTax || 0) + 1) bad.push({ age: y.age, diff: excess });
    }
  }
  return bad;
}

const grid = [];
for (const spouseRetire of [61, 64, 70]) for (const roth of [10000, 300000]) for (const wf of [false, true])
  grid.push(auditParams({
    currentAge: 60, retireAge: 61, endAge: 85, spouseAge: 60, spouseRetireAge: spouseRetire,
    userRothBalance: roth, spousePreTaxBalance: 50000, taxableBalance: 20000,
    spouseCurrentSalary: 50000, spouseSavingsRate: 0.10, spousePriorYearWages: 50000,
    spousePension: 30000, spousePensionAge: 64, lifestyleSpending: 80000,
    enableWindfall: wf, windfallAmount: 70000, windfallAge: 62, userSS: 24000, userClaimAge: 67
  }));

test('V20 S1: household cash balances in EVERY spending year, staggered retirements and windfalls included', () => {
  for (const p of grid) {
    const r = simulatePath(p, 0);
    assert.deepEqual(identityViolations(r), [], JSON.stringify({ sr: p.spouseRetireAge, roth: p.userRothBalance, wf: p.enableWindfall }));
    assert.deepEqual(checkConservation(r, p), [], 'portfolio conservation still holds');
  }
});

test('V20 S1: any unpaid year fails the path, even when a contribution keeps the balance positive', () => {
  // Audit case 01 shape: tiny Roth, one spouse still saving $5k/yr, $80k bills.
  const p = auditParams({ currentAge: 60, retireAge: 61, endAge: 70, spouseAge: 60, spouseRetireAge: 64,
    userRothBalance: 10000, spouseCurrentSalary: 50000, spouseSavingsRate: 0.10, spousePriorYearWages: 78000,
    spousePension: 96000, spousePensionAge: 64, lifestyleSpending: 80000, stockReturn: 0.05, bondReturn: 0.05 });
  const r = simulatePath(p, 0);
  const y61 = r.log.find(y => y.age === 61);
  assert.ok(y61.unfundedNeed > 15000, 'age 61 has unpaid bills');
  assert.ok(y61.totalBal > 1, 'the contribution keeps the balance above $1 (the old hiding place)');
  assert.equal(r.everDepleted, false, 'never hit $0');
  assert.equal(r.everShortfall, true, 'but the shortfall is recorded');
  assert.equal(r.firstShortfallAge, 61);
  const A = loadAdapter();
  assert.equal(A.successOf([r], 0), 0, 'and the path scores as a failure');
});

test('V20 S1: a windfall in a short year pays the bills first and only the rest is banked', () => {
  const p = auditParams({ currentAge: 60, retireAge: 61, endAge: 64, userRothBalance: 10000,
    lifestyleSpending: 50000, enableWindfall: true, windfallAmount: 70000, windfallAge: 61,
    stockReturn: 0, bondReturn: 0 });
  const r = simulatePath(p, 0);
  const y = r.log.find(z => z.age === 61);
  assert.ok(Math.abs(y.windfallToBills - 40000) <= 1, 'windfall covers the $40k gap');
  assert.equal(y.unfundedNeed, 0);
  assert.ok(Math.abs(y.totalBal - 30000) <= 1, 'only $30k banked');
  // 61 is fully paid by the windfall; the $30k remainder then runs short at 62 ($20k unpaid).
  assert.equal(r.firstShortfallAge, 62, 'the windfall year itself is not a shortfall');
  assert.ok(Math.abs(r.firstShortfallAmount - 20000) <= 1);
});

test('V20 S1: a plan with no shortfall years is unaffected (no unpaid need anywhere)', () => {
  const p = auditParams({ currentAge: 60, retireAge: 62, endAge: 90, userPreTaxBalance: 2000000, lifestyleSpending: 60000 });
  const r = simulatePath(p, 0);
  assert.equal(r.everShortfall, false);
  assert.ok(r.log.every(y => y.unfundedNeed === 0 && y.windfallToBills === 0));
});

test('V20 S5: couple symmetry holds WITH guardrails on (household trigger)', () => {
  const mk = (uR, sR) => auditParams({ currentAge: 55, spouseAge: 55, retireAge: uR, spouseRetireAge: sR, endAge: 90,
    userPreTaxBalance: 500000, spousePreTaxBalance: 500000, taxableBalance: 90000, lifestyleSpending: 110000,
    currentSalary: 50000, spouseCurrentSalary: 50000, userPriorYearWages: 50000, spousePriorYearWages: 50000,
    userSS: 20000, spouseSS: 20000, userClaimAge: 67, spouseClaimAge: 67,
    enableGuardrails: true, guardrailCeiling: 0.06, guardrailFloor: 0.04, guardrailAdjustment: 0.10, guardrailMinSpending: 0.75,
    stockVol: 0.15, bondVol: 0.05 });
  for (let i = 0; i < 50; i++) {
    const a = simulatePath(mk(56, 61), i), b = simulatePath(mk(61, 56), i);
    assert.ok(Math.abs(a.finalBalance - b.finalBalance) < 1, `path ${i}`);
    assert.equal(a.everShortfall || a.everDepleted, b.everShortfall || b.everDepleted);
  }
});
