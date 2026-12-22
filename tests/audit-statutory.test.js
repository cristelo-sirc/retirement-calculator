// tests/audit-statutory.test.js — ENGINE-AUDIT-PLAN.md Phase 2b (2026-07 audit)
// P4: every expected value below is re-derived from PUBLISHED 2027 rules inside this
// file (IRS Rev. Proc. 2026-35, IRS Notice 2026-66, SSA Federal Register notice of
// 2026-10-26, CMS 2027 fact sheet of 2026-11-17; V20.1, was 2026),
// never from the engine's own constants. Where the engine diverges from the published
// rule, the test is marked { todo } and tagged as an audit FINDING — it documents the
// divergence without failing the suite until a fix is approved.

const test = require('node:test');
const assert = require('node:assert/strict');
const { loadFinancialEngine, auditParams } = require('./audit-helpers.js');

const eng = loadFinancialEngine();
const {
  simulatePath, calculateWorkplaceContributions, calculateFederalOrdinaryTax,
  calculateTaxableSS, calculateCapGainsTax, calculateNIIT, calculateStateTax,
  calculateIRMAA, calculateSSBenefit, calculateSpousalBenefit,
  calculateOwnBenefitAtClaiming, determineSpousalBenefitRecipient, getDistributionPeriod
} = eng;

const close = (a, b, msg, tol = 0.01) =>
  assert.ok(Math.abs(a - b) < tol, `${msg}: expected ${b}, got ${a}`);

// ---- Published 2027 oracles (independent of engine.js) --------------------------
const ORACLE = {
  SD: { Single: 16600, MFJ: 33200 },
  BRACKETS: {
    Single: [[12800, .10], [52025, .12], [109125, .22], [208325, .24], [264550, .32], [661375, .35], [Infinity, .37]],
    MFJ: [[25600, .10], [104050, .12], [218250, .22], [416650, .24], [529100, .32], [793650, .35], [Infinity, .37]]
  },
  CG0: { Single: 51050, MFJ: 102100 },
  CG15: { Single: 563200, MFJ: 633600 },
  NIIT: { Single: 200000, MFJ: 250000 },
  IRMAA_T: { Single: [112000, 141000, 177000, 212000, 500000], MFJ: [224000, 282000, 354000, 424000, 750000] },
  // CMS 2027: Part B standard $209.40; monthly Part B surcharges and Part D adders per tier.
  IRMAA_PART_B: [83.70, 209.40, 335.00, 460.60, 502.40],
  IRMAA_PART_D: [15.40, 39.70, 64.00, 88.30, 96.40],
  AGED_ACTUARIAL_RATE: 418.70,  // CMS Federal Register notice, 2026-11-19: half of total cost
  SS_EARNINGS_LIMIT: 25560,     // under-FRA annual exempt amount, $1 per $2 over
  LIMIT_401K: 25500, CATCHUP: 8500, SUPER_CATCHUP: 11750,
  TOTAL_PLAN: 75000, COMP_LIMIT: 375000, ROTH_CATCHUP_WAGES: 155000,
  // IRS Uniform Lifetime Table (2022+), used for RMDs at the ages the plan names
  ULT: { 75: 24.6, 80: 20.2, 90: 12.2, 100: 6.4, 110: 3.5, 111: 3.4, 115: 2.9, 120: 2.0 }
};

ORACLE.IRMAA_SURCHARGE = ORACLE.IRMAA_PART_B.map((b, i) => Math.round((b + ORACLE.IRMAA_PART_D[i]) * 100) / 100);

function oracleOrdinaryTax(income, status) {
  let taxable = Math.max(0, income - ORACLE.SD[status]);
  let tax = 0, prev = 0;
  for (const [cap, rate] of ORACLE.BRACKETS[status]) {
    if (taxable <= prev) break;
    tax += (Math.min(taxable, cap) - prev) * rate;
    prev = cap;
  }
  return tax;
}

test('2b. federal ordinary tax matches an independently derived 2027 oracle (both statuses)', () => {
  const incomes = [0, 10000, 16600, 16601, 29400, 33200, 58800, 75000, 120000, 150000,
    251450, 260000, 300000, 449850, 562300, 677975, 826850, 1000000, 2500000];
  for (const status of ['Single', 'MFJ']) {
    for (const inc of incomes) {
      close(calculateFederalOrdinaryTax(inc, status, 1, 1), oracleOrdinaryTax(inc, status),
        `${status} ordinary tax at ${inc}`);
    }
  }
});

// V20.1: the IRS prints the tax owed at every bracket edge ("$2,560 plus 12% of the excess over...").
// Reproducing that column checks the caps AND the rates against a second set of published numbers.
test('2b. V20.1: the tax at every bracket edge equals the base-tax column in Rev. Proc. 2026-35', () => {
  const BASE = {
    MFJ: [[25600, 2560], [104050, 11974], [218250, 37098], [416650, 84714], [529100, 120698], [793650, 213290.50]],
    Single: [[12800, 1280], [52025, 5987], [109125, 18549], [208325, 42357], [264550, 60349], [661375, 199237.75]]
  };
  for (const status of ['MFJ', 'Single']) {
    for (const [edge, tax] of BASE[status]) {
      close(calculateFederalOrdinaryTax(edge + ORACLE.SD[status], status, 1, 1), tax, `${status} at ${edge}`);
    }
  }
});

// V20.1: Part B surcharges are set by law as 35/50/65/80/85% of total cost, less the standard 25%.
test('2b. V20.1: CMS surcharges reproduce from the published actuarial rate', () => {
  const cents10 = (x) => Math.round(x * 10 + 1e-6) / 10;
  [0.35, 0.50, 0.65, 0.80, 0.85].forEach((share, i) => {
    close(cents10((share - 0.25) * 2 * ORACLE.AGED_ACTUARIAL_RATE), ORACLE.IRMAA_PART_B[i], `Part B tier ${i + 1}`);
  });
  assert.deepEqual(ORACLE.IRMAA_SURCHARGE, [99.10, 249.10, 399.00, 548.90, 598.80]);
});

test('2b. taxable Social Security worksheet: 0/50/85 tiers against hand-built cases', () => {
  // MFJ hand-derived (IRS Pub 915 worksheet):
  close(calculateTaxableSS(40000, 12000, 'MFJ'), 0, 'provisional 32000 exactly: 0% tier');
  close(calculateTaxableSS(40000, 20000, 'MFJ'), 4000, 'prov 40000: min(half excess 4000, half SS)');
  close(calculateTaxableSS(20000, 33990, 'MFJ'), 5995, 'prov 43990: half-excess just under 50% cap');
  close(calculateTaxableSS(40000, 24000, 'MFJ'), 6000, 'prov 44000 exactly: tier-2 max 6000');
  // prov 80000: 0.85*(80000-44000)=30600 + min(half SS 20000, 6000)=6000 -> 36600, cap 0.85*40000=34000
  close(calculateTaxableSS(40000, 60000, 'MFJ'), 34000, 'prov 80000: capped at 85% of benefits');
  // just over tier 2: prov 44002 -> 0.85*2 + 6000 = 6001.70
  close(calculateTaxableSS(40000, 24002, 'MFJ'), 6001.70, 'prov 44002: 85% tier begins');
  // Single hand-derived:
  close(calculateTaxableSS(30000, 10000, 'Single'), 0, 'prov 25000 exactly: 0% tier');
  close(calculateTaxableSS(30000, 14000, 'Single'), 2000, 'prov 29000: half excess');
  close(calculateTaxableSS(30000, 19000, 'Single'), 4500, 'prov 34000 exactly: tier-2 max 4500');
  // prov 50000: 0.85*16000=13600+4500=18100; cap 0.85*30000=25500 -> 18100
  close(calculateTaxableSS(30000, 35000, 'Single'), 18100, 'prov 50000: 85% tier');
  close(calculateTaxableSS(10000, 500000, 'Single'), 8500, 'huge income: capped at 85%');
  close(calculateTaxableSS(0, 100000, 'MFJ'), 0, 'no SS income');
});

test('2b. capital gains stacking against 2027 thresholds', () => {
  // MFJ: ordinary 83200 (taxable 50000 after SD) leaves 52100 of 0% room; gains 60000
  // -> 52100 at 0%, 7900 at 15% = 1185
  close(calculateCapGainsTax(60000, 83200, 'MFJ', 1, 1), 1185, 'MFJ 0/15 split');
  // Single: ordinary 216600 (taxable 200000), gains 400000: 0 room in 0%;
  // 15% cap 563200-200000=363200 at 15% = 54480; 36800 at 20% = 7360 -> 61840
  close(calculateCapGainsTax(400000, 216600, 'Single', 1, 1), 61840, 'Single 15/20 split');
  close(calculateCapGainsTax(102100, 0, 'MFJ', 1, 1), 0, 'gains fill the whole 0% bracket');
  // V19.5 (F-CG-SD fix): with $0 ordinary income, the unused SD now shelters gains too
  // (taxable income 102200-33200=69000 < the 102100 zero-rate cap), so $102,200 of gains
  // is still fully $0 tax -- this is NOT the same case as "100 over the ceiling"
  // anymore. Use nonzero ordinary income (so the SD is already spoken for) to test the
  // true 0%-ceiling boundary: ord 40000 (taxable 6800), room0 = 102100-6800 = 95300.
  close(calculateCapGainsTax(102200, 0, 'MFJ', 1, 1), 0, 'unused SD now shelters these gains too (F-CG-SD fix)');
  close(calculateCapGainsTax(95400, 40000, 'MFJ', 1, 1), 15, '100 over the 0% ceiling (with ordinary income already using the SD)');
});

// FINDING F-CG-SD -- FIXED (V19.5): unused standard deduction now shelters capital
// gains. Real law: taxable income = ord + gains - SD, so with $0 ordinary income
// the first $33,200 (MFJ, 2027) of gains is not taxable income at all; the 0% bracket then
// covers the next $102,100.
test('2b. FIXED F-CG-SD: leftover standard deduction offsets gains', () => {
  // ord 0, gains 135,300 MFJ. Law: taxable 102,100 -> all inside 0% bracket -> $0.
  // Pre-V19.5 engine: (135300-102100)*15% = 4980.
  close(calculateCapGainsTax(135300, 0, 'MFJ', 1, 1), 0, 'gains sheltered by SD then 0% bracket');
});

test('2b. NIIT thresholds and lesser-of rule (both statuses)', () => {
  close(calculateNIIT(240000, 20000, 'MFJ'), 10000 * 0.038, 'MFJ: MAGI 260k, over by 10k < gains');
  close(calculateNIIT(100000, 20000, 'MFJ'), 0, 'MFJ under threshold');
  close(calculateNIIT(300000, 20000, 'MFJ'), 20000 * 0.038, 'MFJ: gains fully surtaxed');
  close(calculateNIIT(195000, 30000, 'Single'), 25000 * 0.038, 'Single: over by 25k < gains');
  close(calculateNIIT(200000, 0, 'Single'), 0, 'no investment income');
});

test('2b. state tax approximation: flat rate on ord+gains minus federal SD', () => {
  close(calculateStateTax(50000, 10000, 0.05, 'MFJ', 1), (50000 + 10000 - 33200) * 0.05, 'MFJ');
  close(calculateStateTax(10000, 0, 0.05, 'Single', 1), 0, 'below SD');
  close(calculateStateTax(100000, 0, 0, 'Single', 1), 0, 'zero rate');
});

test('2b. IRMAA: every 2027 tier boundary ±$1, both statuses', () => {
  for (const status of ['Single', 'MFJ']) {
    const T = ORACLE.IRMAA_T[status];
    const engineSurcharges = ORACLE.IRMAA_SURCHARGE;   // Part B + Part D, typed from CMS above
    close(calculateIRMAA(T[0] - 1, status, 1), 0, `${status} below first threshold`);
    close(calculateIRMAA(T[0], status, 1), 0, `${status} at first threshold (<= is base)`);
    for (let t = 0; t < 4; t++) {
      close(calculateIRMAA(T[t] + 1, status, 1), engineSurcharges[t] * 12, `${status} $1 into tier ${t + 1}`);
      // An exact interior threshold belongs to the LOWER tier (SSA "above $X" rule);
      // the top threshold (500k/750k) belongs to the top tier (SSA ">= $X" rule).
      close(calculateIRMAA(T[t + 1], status, 1), t < 3 ? engineSurcharges[t] * 12 : engineSurcharges[4] * 12,
        `${status} at threshold ${t + 1} boundary rule`);
    }
    // top tier: >= 500k/750k pays the max (engine uses < for the last comparison: correct)
    close(calculateIRMAA(T[4] - 1, status, 1), engineSurcharges[3] * 12, `${status} $1 under top tier`);
    close(calculateIRMAA(T[4], status, 1), engineSurcharges[4] * 12, `${status} exactly at top tier`);
  }
});

// FINDING F-IRMAA-T4 -- CORRECTED (V19.9): CMS 2026 tier-4 combined Part B + Part D
// surcharge is 446.30 + 83.30 = $529.60/mo. V19.5 changed this to $529.70 citing Part B
// 446.40, which was wrong per the official CMS 2026 fact sheet; V19.9 restored $529.60.
// V20.1: CMS 2027 tier 4 is 460.60 + 88.30 = $548.90, above $424,000 joint.
test('2b. F-IRMAA-T4: tier-4 surcharge matches CMS 2027 exactly ($548.90)', () => {
  close(calculateIRMAA(425000, 'MFJ', 1), 548.90 * 12, 'MFJ tier 4 vs CMS');
});

test('2b. IRMAA inside simulatePath: 2-year MAGI lookback and per-person doubling', () => {
  // Retired MFJ couple, both 66 at start, big pre-tax withdrawals -> high MAGI.
  // Roth conversions in years 0-1 only push those years' MAGI into a higher tier;
  // years 2-3 must be charged from the LOOKED-BACK years-0/1 MAGI, not their own.
  const base = {
    currentAge: 66, retireAge: 66, endAge: 72, spouseAge: 66, spouseRetireAge: 66,
    userPreTaxBalance: 4000000, taxableBalance: 0, userRothBalance: 0,
    lifestyleSpending: 150000, stockReturn: 0, bondReturn: 0, stockAllocation: 1,
    lifestyleInflation: 0, bracketGrowth: 0, taxableGainRatio: 0
  };
  const withConv = simulatePath(auditParams({
    ...base,
    enableRothConversion: true, rothConversionAmount: 150000,
    rothConversionStartAge: 66, rothConversionEndAge: 67
  }), 0);
  const noConv = simulatePath(auditParams(base), 0);
  // Year 2 (age 68): lookback hits year-0 MAGI. With conversions year-0 MAGI is
  // ~150k higher -> higher IRMAA tier -> larger spending (IRMAA rides on totalNeed).
  const spendDiff2 = withConv.log[2].spending - noConv.log[2].spending;
  assert.ok(spendDiff2 > 1000,
    `age-68 spending must reflect the higher age-66 MAGI via lookback (diff ${Math.round(spendDiff2)})`);
  // Year 4 (age 70): lookback hits year-2 MAGI (conversions over) -> tiers realign.
  const spendDiff4 = Math.abs(withConv.log[4].spending - noConv.log[4].spending);
  assert.ok(spendDiff4 < 1000,
    `age-70 spending should realign once conversions leave the lookback window (diff ${Math.round(spendDiff4)})`);

  // Per-person doubling: same plan but spouse only 63 -> one covered person until
  // spouse turns 65 two years in. Spending 250k keeps MAGI above the 224k MFJ tier.
  const gap = simulatePath(auditParams({
    ...base, lifestyleSpending: 250000, spouseAge: 63, spouseRetireAge: 63
  }), 0);
  const irmaaOf = (run, i) => run.log[i].spending - 250000; // baseSpending is flat 250000
  assert.ok(irmaaOf(gap, 0) > 0, 'one covered partner already pays IRMAA');
  close(irmaaOf(gap, 2) / irmaaOf(gap, 0), 2, 'IRMAA doubles when the second partner reaches 65', 0.35);
});

// FINDING F-IRMAA-SKIP -- FIXED (V19.5): the tax convergence loop used to be able to
// converge on its FIRST pass (total tax change < $1 — e.g. a Roth-funded year with no
// ordinary income) and break BEFORE totalNeed was ever updated with IRMAA, so the
// household was never charged IRMAA that year even when the 2-year-lookback MAGI was
// far into the surcharge tiers. The loop now also requires totalNeed itself (which
// bakes in IRMAA) to have stabilized before it will converge.
test('2b. FIXED F-IRMAA-SKIP: Roth-funded years still carry IRMAA in spending', () => {
  const run = simulatePath(auditParams({
    currentAge: 66, retireAge: 66, endAge: 71, spouseAge: 66, spouseRetireAge: 66,
    userPreTaxBalance: 600000, userRothBalance: 2000000,
    lifestyleSpending: 100000, stockReturn: 0, bondReturn: 0, stockAllocation: 1,
    lifestyleInflation: 0, bracketGrowth: 0, taxableGainRatio: 0,
    enableRothConversion: true, rothConversionAmount: 300000,
    rothConversionStartAge: 66, rothConversionEndAge: 67
  }), 0);
  // Age 66 converts $300k + withdraws pre-tax (MAGI ~$521k, multi-pass convergence:
  // IRMAA IS charged that year). By 68 the pre-tax side is empty; spending is
  // Roth-funded, ordinary income is $0, tax converges on the first pass.
  assert.ok(run.log[0].spending > 100000 + 1000, 'conversion year carries IRMAA in spending');
  // Age 68 (i=2): lookback MAGI is age-66's (~$521k, tier-topping for two) even though
  // age 68 itself is fully Roth-funded and converges on the very first tax pass
  // (taxBill ~0, ordIncome $0) -- exactly the case that used to skip IRMAA entirely.
  // (Age 69's own lookback lands on age 67, whose MAGI is legitimately low here because
  // that year's discretionary withdrawal alone drained the remaining pre-tax balance,
  // leaving nothing left to convert -- so age 69 correctly owes no IRMAA; this test
  // only asserts the specific year the finding's repro was about.)
  const at68 = run.log.find(y => y.age === 68);
  assert.ok(at68.taxBill < 1, 'age 68 is Roth-funded: tax converges on the first pass');
  assert.ok(at68.spending > 100000 + 1000,
    `age 68: tax converged on pass 1 but IRMAA should still be charged (spending ${Math.round(at68.spending)})`);
});

test('2b. SS claiming 62–70: engine matches the two-tier formula and implementations agree', () => {
  const PIA = 24000, FRA = 67;
  const oracleFactor = (claimAge) => {
    const diff = claimAge - FRA;
    if (diff >= 0) return 1 + diff * 0.08;
    const m = -diff * 12;
    return m <= 36 ? 1 - m * (5 / 900) : 1 - 36 * (5 / 900) - (m - 36) * (5 / 1200);
  };
  for (let claim = 62; claim <= 70; claim++) {
    const expected = PIA * oracleFactor(claim);
    close(calculateSSBenefit(PIA, claim, claim, FRA, 0.028, 0, ORACLE.SS_EARNINGS_LIMIT),
      expected, `calculateSSBenefit at ${claim}`);
    close(calculateOwnBenefitAtClaiming(PIA, claim, FRA), expected, `own-at-claiming at ${claim}`);
  }
  // canonical anchors: 62 -> 70%, 64 -> 80%, 67 -> 100%, 70 -> 124%
  close(calculateSSBenefit(PIA, 62, 62, FRA, 0, 0, 1e9), PIA * 0.70, 'age 62 is 70%');
  close(calculateSSBenefit(PIA, 64, 64, FRA, 0, 0, 1e9), PIA * 0.80, 'age 64 is 80%');
  close(calculateSSBenefit(PIA, 70, 70, FRA, 0, 0, 1e9), PIA * 1.24, 'age 70 is 124%');
  // benefit is zero before claiming
  close(calculateSSBenefit(PIA, 67, 66, FRA, 0, 0, 1e9), 0, 'no benefit before claim age');
});

test('2b. spousal benefit: 50% cap, tiered early reduction, no delayed credits, recipient logic', () => {
  const HI = 40000;
  close(calculateSpousalBenefit(HI, 67, 67), 20000, 'spousal at FRA is exactly 50%');
  close(calculateSpousalBenefit(HI, 70, 67), 20000, 'spousal earns NO delayed credits');
  // 3 years early: 36 months at 25/36%/mo = 25% reduction
  close(calculateSpousalBenefit(HI, 64, 67), 20000 * 0.75, 'spousal at 64 is 75% of half');
  // 5 years early: 25% + 24 months * 5/12% = 35%
  close(calculateSpousalBenefit(HI, 62, 67), 20000 * 0.65, 'spousal at 62 is 65% of half');
  // Recipient selection: low-PIA spouse takes spousal when it beats own benefit
  const pick = determineSpousalBenefitRecipient(48000, 10000, 67, 67, 67, 67);
  assert.equal(pick.recipient, 'spouse');
  assert.equal(pick.higherPIA, 48000);
  const none = determineSpousalBenefitRecipient(30000, 28000, 67, 67, 67, 67);
  assert.equal(none.recipient, 'none', 'similar PIAs: nobody benefits from spousal');
  const notFiled = determineSpousalBenefitRecipient(48000, 10000, 67, 70, 67, 67);
  assert.equal(notFiled.recipient, 'none', 'no spousal until BOTH have filed');
  const userPick = determineSpousalBenefitRecipient(10000, 48000, 67, 67, 68, 67);
  assert.equal(userPick.recipient, 'user');
});

test('2b. SS earnings test at simulation year 0 (no inflation distortion)', () => {
  // claim 62 while earning 30,000 part-time; limit 25,560 -> reduction (4,440)/2 = 2,220
  close(calculateSSBenefit(10000, 62, 62, 67, 0.028, 30000, ORACLE.SS_EARNINGS_LIMIT),
    10000 * 0.70 - 2220, 'benefit reduced $1 per $2 over the exempt amount');
  // at/after FRA no reduction
  close(calculateSSBenefit(10000, 67, 67, 67, 0.028, 500000, ORACLE.SS_EARNINGS_LIMIT),
    10000, 'earnings test ends at FRA');
});

// FINDING F-SS-EARNTEST-INFL -- FIXED (V19.5): inside simulatePath the earnings-test
// reduction used to be computed in NOMINAL dollars (part-time income and limit are
// both × inflation) but subtracted from a TODAY'S-dollars benefit, with the difference
// then multiplied by inflation AGAIN -- double-inflating the reduction every year i > 0.
// calculateSSBenefit now takes the inflation multiplier and converts the reduction back
// to today's dollars before subtracting.
test('2b. FIXED F-SS-EARNTEST-INFL: earnings-test reduction is inflated exactly once', () => {
  const p = auditParams({
    currentAge: 62, retireAge: 62, endAge: 66,
    userPreTaxBalance: 1000000, lifestyleSpending: 40000,
    userSS: 20000, userClaimAge: 62,
    enablePartTime: true, partTimeIncome: 40000, partTimeStartAge: 62, partTimeEndAge: 66,
    lifestyleInflation: 0.10, // deliberately large to expose the distortion
    stockReturn: 0, bondReturn: 0, stockAllocation: 1, taxableGainRatio: 0
  });
  const run = simulatePath(p, 0);
  // Correct nominal benefit in year i: (PIA*0.70)*infl - (40000*infl - 25560*infl)/2
  //   = infl * (14000 - 7220) = infl * 6780.
  for (let i = 0; i < run.log.length; i++) {
    const infl = Math.pow(1.10, i);
    const expected = infl * (20000 * 0.70 - (40000 - 25560) / 2);
    close(run.log[i].ssIncome, expected, `year ${i} SS after earnings test`, 1);
  }
});

test('2b. RMD: Uniform Lifetime Table ages, zero before 75, forced when need is zero', () => {
  assert.equal(getDistributionPeriod(74), 0, 'no RMD at 74 (SECURE 2.0, born 1960+)');
  for (const age of [75, 80, 90, 100, 110]) {
    close(getDistributionPeriod(age), ORACLE.ULT[age], `ULT at ${age}`);
  }
  // RMD satisfied even when discretionary need is $0
  const run = simulatePath(auditParams({
    currentAge: 75, retireAge: 75, endAge: 77,
    userPreTaxBalance: 492000, lifestyleSpending: 0,
    stockReturn: 0, bondReturn: 0, stockAllocation: 1
  }), 0);
  close(run.log[0].rmd, 492000 / 24.6, 'RMD taken with zero spending need', 1);
  assert.equal(run.log[0].totalWithdrawal, 0, 'no discretionary withdrawal on top');
});

// FINDING F-RMD-110 -- FIXED (V19.5): IRS ULT continues past 110 (111 -> 3.4 ...
// 120+ -> 2.0); engine previously floored the divisor at 3.5, understating RMDs at
// very advanced ages. (The oracle's own 115 value was corrected from 3.0 to the
// verified 2.9 -- 26 CFR 1.401(a)(9)-9 Table 2 -- while fixing this finding.)
test('2b. FIXED F-RMD-110: divisor keeps falling beyond age 110', () => {
  close(getDistributionPeriod(115), ORACLE.ULT[115], 'ULT at 115');
  close(getDistributionPeriod(120), ORACLE.ULT[120], 'ULT at 120');
});

test('2b. contribution limits: 2027 values, age steps, inflation growth, Roth catch-up gate', () => {
  // age 64 reversion: super catch-up (60-63) reverts to the regular 8,500
  const age63 = calculateWorkplaceContributions(400000, 63, 1, 0, 'pretax', 'pretax', 1, 100000);
  const age64 = calculateWorkplaceContributions(400000, 64, 1, 0, 'pretax', 'pretax', 1, 100000);
  close(age63.employeeTotal, ORACLE.LIMIT_401K + ORACLE.SUPER_CATCHUP, 'age 63 super catch-up');
  close(age64.employeeTotal, ORACLE.LIMIT_401K + ORACLE.CATCHUP, 'age 64 reverts to 8,500');
  // 49 vs 50 boundary
  const age49 = calculateWorkplaceContributions(400000, 49, 1, 0, 'pretax', 'pretax', 1, 100000);
  const age50 = calculateWorkplaceContributions(400000, 50, 1, 0, 'pretax', 'pretax', 1, 100000);
  close(age49.employeeTotal, ORACLE.LIMIT_401K, 'no catch-up at 49');
  close(age50.employeeTotal, ORACLE.LIMIT_401K + ORACLE.CATCHUP, 'catch-up begins at 50');
  // all limits scale with the inflation multiplier
  const inflated = calculateWorkplaceContributions(1000000, 55, 1, 1, 'pretax', 'pretax', 1.5, 100000);
  close(inflated.employeeTotal, (ORACLE.LIMIT_401K + ORACLE.CATCHUP) * 1.5, 'employee limit × 1.5');
  close(inflated.employeeTotal + inflated.employerTotal,
    (ORACLE.TOTAL_PLAN + ORACLE.CATCHUP) * 1.5, 'annual additions × 1.5');
  // compensation cap: employer % applies to at most 375,000 × mult
  const comp = calculateWorkplaceContributions(1000000, 40, 0, 0.10, 'pretax', 'pretax', 1, 1000000);
  close(comp.employerTotal, ORACLE.COMP_LIMIT * 0.10, 'employer rate on capped compensation');
  // Roth catch-up gate rides prior-year wages ABOVE 155,000 × mult
  const gateAt = calculateWorkplaceContributions(200000, 55, 1, 0, 'pretax', 'pretax', 1, 155000);
  const gateOver = calculateWorkplaceContributions(200000, 55, 1, 0, 'pretax', 'pretax', 1, 155001);
  close(gateAt.forcedRothCatchup, 0, 'at exactly 155,000: not forced');
  close(gateOver.forcedRothCatchup, ORACLE.CATCHUP, '$1 over: catch-up forced to Roth');
  // gate threshold also inflates
  const gateInfl = calculateWorkplaceContributions(400000, 55, 1, 0, 'pretax', 'pretax', 2, 250000);
  close(gateInfl.forcedRothCatchup, 0, 'threshold doubles with inflation (250k < 310k)');
});

test('2b. prior-year wages: explicit value first year, modeled salary thereafter (engine loop)', () => {
  // Salary 160k, prior-year wages 100k: year 0 catch-up stays pre-tax;
  // year 1 prior wages = modeled salary (160k) > threshold -> forced Roth.
  const run = simulatePath(auditParams({
    currentAge: 55, retireAge: 58, endAge: 58,
    currentSalary: 160000, userSavingsRate: 0.25, userPriorYearWages: 100000,
    userSavingsDest: 'pretax', lifestyleInflation: 0,
    stockReturn: 0, bondReturn: 0, stockAllocation: 1
  }), 0);
  // year 0: 40k desired -> 25.5k regular + 8.5k catch-up, all pre-tax (prior wages 100k)
  close(run.log[0].employeeContribution, 34000, 'year-0 employee total at limit');
  // Detect Roth routing via ordinary income: Roth contributions stay in ordIncome.
  // year 0 ordIncome = salary - pretax 34k = 126k; year 1 = salary - 25.5k = 134.5k
  close(run.log[0].ordIncome, 160000 - 34000, 'year 0: all deferrals pre-tax');
  close(run.log[1].ordIncome, 160000 - 25500, 'year 1: catch-up forced to Roth (stays taxable)');
});
