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

test('V20 S3: single 65-year-old, $60k wages in 2027 -> deductions $16,600 + $2,100 + $6,000', () => {
  // V20.1 (2027). Taxable 35,300: 10% of 12,800 + 12% of 22,500 = 3,980 (federal ordinary only)
  const p = auditParams({ currentAge: 65, retireAge: 70, endAge: 67, currentSalary: 60000, userPriorYearWages: 60000 });
  close(E.simulatePath(p, 0).log[0].taxBill, 3980, 'federal tax');
});

test('V20 S3: senior deduction phases out 6% per qualifying person over $150k joint, and ends after 2028', () => {
  const both = { currentAge: 66, spouseAge: 66, retireAge: 60, spouseRetireAge: 60, endAge: 71,
    pension: 185000, pensionAge: 60, userPreTaxBalance: 0, lifestyleSpending: 100000, bracketGrowth: 0 };
  const log = E.simulatePath(auditParams(both), 0).log;
  // MAGI 185,000: each spouse 6,000 - 6% x 35,000 = 3,900 -> 7,800; plus 2 x 1,700; SD 33,200 (2027).
  const taxableWith = 185000 - 33200 - 3400 - 7800;
  const taxableWithout = 185000 - 33200 - 3400;
  const tax = (t) => E.calculateFederalOrdinaryTax(t + 33200, 'MFJ', 1, 1, false);
  // V20.1: plans now start in 2027, so 2028 is year 1 and 2029 is year 2 (was year 3).
  close(log[0].taxBill, tax(taxableWith), '2027');
  close(log[1].taxBill, tax(taxableWith), '2028: the last year of the senior deduction');
  close(log[2].taxBill, tax(taxableWithout), '2029: senior deduction gone');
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
  const expected = 0.062 * 192300 + 0.062 * 100000 + 0.0145 * 400000 + 0.009 * 150000;
  close(E.simulatePath(p, 0).log[0].payrollTax, expected, 'year 0 payroll');
});
