// tests/v20-benefits.test.js — V20.0 Stage 2 unit checks (audit 2026-12-11, findings 26-29).
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadFinancialEngine, auditParams } = require('./audit-helpers.js');
const E = loadFinancialEngine();
const close = (a, b, msg, tol = 1) => assert.ok(Math.abs(a - b) <= tol, `${msg}: ${a} vs ${b}`);

test('V20 S2: withheld months are credited back at FRA (ARF)', () => {
  // claim 62, earn $80k at 62-63 (benefit $14k/yr fully withheld = 24 months), retire at 64
  const p = auditParams({ currentAge: 62, retireAge: 64, endAge: 69, currentSalary: 80000, userPriorYearWages: 80000,
    userSS: 20000, userClaimAge: 62, userPreTaxBalance: 1000000, lifestyleSpending: 40000 });
  const log = E.simulatePath(p, 0).log;
  close(log.find(y => y.age === 62).ssIncome, 0, 'withheld at 62');
  close(log.find(y => y.age === 64).ssIncome, 14000, 'normal reduced benefit once retired');
  // At 67: 60 early months minus 24 credited = 36 months -> 20% reduction -> $16,000
  close(log.find(y => y.age === 67).ssIncome, 16000, 'ARF raises the benefit at FRA');
});

test('V20 S2: calculateSSBenefit default credit (0) leaves every claim age unchanged', () => {
  for (let a = 62; a <= 70; a++)
    close(E.calculateSSBenefit(10000, a, 70, 67, 0, 0, Infinity, 1), E.calculateOwnBenefitAtClaiming(10000, a, 67), `claim ${a}`);
});

test('V20 S2: spousal excess starts only when the worker has filed', () => {
  // spouse (lower, PIA 10k) claims 62; worker (PIA 40k) files at 66 when the spouse is 64.
  const d = E.determineSpousalBenefitRecipient(40000, 10000, 66, 62, 66, 64);
  assert.equal(d.recipient, 'spouse');
  close(d.excessPIA, 10000, 'excess = 20k - 10k');
  assert.equal(d.spousalStartAge, 64, 'starts at 64 (worker filed), not 62');
  // PIA-based eligibility: 41k vs 20k -> $500 excess even though reduced amounts would say "none"
  assert.equal(E.determineSpousalBenefitRecipient(41000, 20000, 62, 62, 62, 62).recipient, 'spouse');
});

test('V20 S2: a pension already being paid with COLA grows from today', () => {
  const p = auditParams({ currentAge: 66, retireAge: 66, endAge: 69, pension: 30000, pensionAge: 60,
    enablePensionCOLA: true, lifestyleInflation: 0.03, userPreTaxBalance: 500000, lifestyleSpending: 20000 });
  const log = E.simulatePath(p, 0).log;
  close(log[0].pensionIncome, 30000, 'today = entered amount');
  close(log[1].pensionIncome, 30900, 'then +3%');
});
