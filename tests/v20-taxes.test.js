// tests/v20-taxes.test.js — V20.0 Stage 3 (audit 2026-12-11 findings 30, 31, payroll).
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadFinancialEngine, auditParams } = require('./audit-helpers.js');
const E = loadFinancialEngine();
const close = (a, b, msg, tol = 1) => assert.ok(Math.abs(a - b) <= tol, `${msg}: ${a} vs ${b}`);

test('V20 S3: RMD uses the prior Dec 31 balance, the same in up, flat and down markets', () => {
  for (const ret of [0.10, 0, -0.10]) {
    const p = auditParams({ currentAge: 75, retireAge: 70, endAge: 77, userPreTaxBalance: 1000000,
      stockReturn: ret, bondReturn: ret, lifestyleSpending: 0 });
    close(E.simulatePath(p, 0).log[0].rmd, 1000000 / 24.6, `return ${ret}`);
  }
});

test('V20 S3: single 65-year-old, $60k wages in 2026 -> deductions $16,100 + $2,050 + $6,000', () => {
  // Taxable 35,850: 10% of 12,400 + 12% of 23,450 = 4,054 (federal ordinary only)
  const p = auditParams({ currentAge: 65, retireAge: 70, endAge: 67, currentSalary: 60000, userPriorYearWages: 60000 });
  close(E.simulatePath(p, 0).log[0].taxBill, 4054, 'federal tax');
});

test('V20 S3: senior deduction phases out 6% per qualifying person over $150k joint, and ends after 2028', () => {
  const both = { currentAge: 66, spouseAge: 66, retireAge: 60, spouseRetireAge: 60, endAge: 71,
    pension: 185000, pensionAge: 60, userPreTaxBalance: 0, lifestyleSpending: 100000, bracketGrowth: 0 };
  const log = E.simulatePath(auditParams(both), 0).log;
  // MAGI 185,000: each spouse 6,000 - 6% x 35,000 = 3,900 -> 7,800; plus 2 x 1,650; SD 32,200.
  const taxable2026 = 185000 - 32200 - 3300 - 7800;
  const taxable2029 = 185000 - 32200 - 3300;
  const tax = (t) => E.calculateFederalOrdinaryTax(t + 32200, 'MFJ', 1, 1, false);
  close(log[0].taxBill, tax(taxable2026), '2026');
  close(log[3].taxBill, tax(taxable2029), '2029: senior deduction gone');
});

test('V20 S3: payroll tax -- covered $50k job pays $3,825; a non-covered job pays Medicare only', () => {
  const base = { currentAge: 60, retireAge: 61, endAge: 63, spouseAge: 60, spouseRetireAge: 63,
    spouseCurrentSalary: 50000, spousePriorYearWages: 50000, userRothBalance: 500000, lifestyleSpending: 60000 };
  close(E.simulatePath(auditParams(base), 0).log[1].payrollTax, 3825, 'covered');
  close(E.simulatePath(auditParams({ ...base, spouseSSCovered: false }), 0).log[1].payrollTax, 725, 'not covered');
});

test('V20 S3: wage base cap per person and the 0.9% Additional Medicare Tax on joint wages over $250k', () => {
  const p = auditParams({ currentAge: 50, retireAge: 60, endAge: 52, spouseAge: 50, spouseRetireAge: 60,
    currentSalary: 300000, userPriorYearWages: 300000, spouseCurrentSalary: 100000, spousePriorYearWages: 100000 });
  const expected = 0.062 * 184500 + 0.062 * 100000 + 0.0145 * 400000 + 0.009 * 150000;
  close(E.simulatePath(p, 0).log[0].payrollTax, expected, 'year 0 payroll');
});
