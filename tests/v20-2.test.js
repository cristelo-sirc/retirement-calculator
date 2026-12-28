// tests/v20-2.test.js -- V20.2: the December 15 audit's open math findings, the December 24 bug hunt, and the
// new tabs. Expected dollars are worked out by hand from the published 2027 figures, never read from engine.js.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { loadAdapter } = require('./audit-helpers.js');
const PR = require('../cover-app/plan-refresh.js');
const NE = require('../cover-app/numeric-entry.js');
const { loadBuilders } = require('./ui-builders-helper.js');
const A = loadAdapter(), ME = A.engine, D = A.DEFAULTS, UI = loadBuilders(ME).window;
const read = (...p) => fs.readFileSync(path.join(__dirname, '..', ...p), 'utf8');
const calm = (p) => A.simulatePath(Object.assign(A.mapToReal(A.normalizeParams(Object.assign({}, D, p)).params, 1), { stockVol: 0, bondVol: 0 }), 0);
const near = (got, want, tol, msg) => assert.ok(Math.abs(got - want) <= tol, `${msg}: got ${got}, want ${want}`);

// ---- 1. Roth conversions while everyone still works -------------------------------------------
const BOTH_50 = { currentAge: 50, spouseAge: 50, retireAge: 62, spouseRetireAge: 62, spending: 100000,
  enableRothConversion: true, rothConversionAmount: 60000, rothConversionStartAge: 50, rothConversionEndAge: 61 };

test('V20.2 Roth: the first year\'s extra tax matches a hand calculation and comes from taxable savings', () => {
  // Take-home pay for tax: 145,000 x 88% + 78,000 x 94% = 200,920. Less the $33,200 joint deduction = 167,720.
  //   without: 2,560 + 12% x 78,450 + 22% x 63,670 = 25,981.40
  //   with $60,000 more (227,720): 2,560 + 9,414 + 22% x 114,200 + 24% x 9,470 = 39,370.80      extra 13,389.40
  // Selling W to pay it is 60% gain: 15% capital gains + 3.8% NIIT (income is already over $250,000) on 0.6 W.
  const W = 13389.40 / (1 - 0.6 * (0.15 + 0.038));
  const y = calm(BOTH_50).log[0];
  near(y.totalWithdrawal, W, 2, 'withdrawal'); near(y.wdTaxable, W, 2, 'from taxable'); assert.equal(y.wdPreTax, 0);
  near(y.conversionTaxPaid, W, 2, 'logged'); near(y.taxBill, 25981.40 + W, 2, 'tax bill');
});
test('V20.2 Roth: once taxable is gone the tax comes from pre-tax with the 10% penalty, and every balance reconciles', () => {
  const log = calm(BOTH_50).log, later = log.filter(y => y.age < 59 && y.wdPreTax > 1);
  assert.ok(later.length > 0, 'taxable savings run out in this plan');
  later.forEach(y => near(y.earlyPenalty, 0.1 * y.wdPreTax, 1, 'penalty at ' + y.age));
  log.forEach(y => near(y.startingBalance + y.investmentReturn + y.employeeContribution + y.employerContribution - y.rmd - y.totalWithdrawal + y.surplusBanked, y.totalBal, 1, 'balance at ' + y.age));
});
test('V20.2 Roth: early conversions no longer look free, and a plan without them is untouched', () => {
  const on = ME.compute({ ...D, ...BOTH_50 }), off = ME.compute({ ...D, ...BOTH_50, enableRothConversion: false });
  assert.ok(on.successExact < off.successExact, `with ${on.successExact}, without ${off.successExact}`);
  assert.equal(on.conversionTax.years, 12); assert.equal(off.conversionTax.years, 0);
  assert.ok(calm({ ...BOTH_50, enableRothConversion: false }).log.every(y => y.conversionTaxPaid === 0));
});
test('V20.2 Roth: conversions after retirement are charged exactly as before', () => {
  const log = calm({ enableRothConversion: true, rothConversionAmount: 50000, rothConversionStartAge: 65, rothConversionEndAge: 70 }).log;
  assert.ok(log.every(y => y.conversionTaxPaid === 0), 'the whole bill is already in the household budget then');
});

// ---- 2. Spousal benefit and delayed credits ----------------------------------------------------
test('V20.2 spousal: delayed credits come off the spousal excess (POMS RS 00615.694)', () => {
  const at75 = (p) => { const y = calm({ ssBenefit: 45000, enableSpousalBenefit: true, ...p }).log.find(r => r.age === 80); return y.ssIncome / y.inflation; };
  // Both at 70: 45,000 x 1.24 + max(18,000 x 1.24, half of 45,000) = 55,800 + 22,500
  near(at75({ spouseSS: 18000, ssClaimAge: 70, spouseClaimAge: 70 }), 78300, 1, 'both at 70');
  // Credits bigger than the excess: 20,000 x 1.24 = 24,800 > 22,500, so no excess at all
  near(at75({ spouseSS: 20000, ssClaimAge: 70, spouseClaimAge: 70 }), 55800 + 24800, 1, 'excess gone');
  // Lower earner at 67 has no credits: 18,000 + 4,500, unchanged from V20.1
  near(at75({ spouseSS: 18000, ssClaimAge: 70, spouseClaimAge: 67 }), 55800 + 22500, 1, 'at 67');
  // Never worked: half the worker's PIA whenever they claim after 67
  near(at75({ spouseSS: 0, ssClaimAge: 67, spouseClaimAge: 70 }), 45000 + 22500, 1, 'no own benefit');
});
test('V20.2 spousal: works the same when the USER is the lower earner', () => {
  const y = calm({ ssBenefit: 18000, spouseSS: 45000, enableSpousalBenefit: true, ssClaimAge: 70, spouseClaimAge: 70 }).log.find(r => r.age === 80);
  near(y.ssIncome / y.inflation, 78300, 1, 'mirror');
});

// ---- 3. Pay left over while one partner works ----------------------------------------------------
// An early V20.2 build saved it. That made quitting early look BETTER than working: this couple went from 27 with
// both working to 65, to 99 with one leaving a $30,000 job at 51. It is left out of savings, as in V20.1.
const HIGH_LOW = { currentAge: 50, spouseAge: 50, retireAge: 65, salary: 250000, priorYearWages: 250000, spouseSalary: 30000,
  spousePriorYearWages: 30000, spouseSS: 0, spending: 80000, userPreTax: 300000, spousePreTax: 0, userRoth: 0, spouseRoth: 0, taxable: 20000 };
const scoreOf = (p) => ME.compute(ME.normalizeParams({ ...D, numPaths: 1000, ...p }).params).successExact;
test('V20.2 leftover pay: a partner who quits early never scores better than one who keeps working', () => {
  const works = scoreOf({ ...HIGH_LOW, spouseRetireAge: 65 });
  for (const age of [51, 55, 60]) assert.ok(scoreOf({ ...HIGH_LOW, spouseRetireAge: age }) <= works + 0.5, 'stops at ' + age);
  const noPay = { ...HIGH_LOW, spouseSalary: 0, spousePriorYearWages: 0 };
  assert.ok(Math.abs(scoreOf({ ...noPay, spouseRetireAge: 51 }) - scoreOf({ ...noPay, spouseRetireAge: 65 })) < 5, 'a no-pay partner’s age is not worth 70 points');
});
const STAGGERED = { currentAge: 58, retireAge: 60, spouseAge: 52, spouseRetireAge: 62, salary: 95000, priorYearWages: 95000,
  spouseSalary: 150000, spousePriorYearWages: 150000, spending: 100000 };
test('V20.2 leftover pay: the year table explains it instead of flagging those years as wrong', () => {
  const cs = read('cover-app', 'retire-charts.jsx'), ctx = {}; vm.createContext(ctx);
  vm.runInContext(cs.match(/function rcRowChecks\(r\) \{[\s\S]*?\n\}/)[0] + cs.match(/function rcPayLeft\(r\) \{[\s\S]*?\n\}/)[0] + ';this.f = rcRowChecks; this.g = rcPayLeft;', ctx);
  const rows = ME.compute({ ...D, ...STAGGERED, numPaths: 500 }).yearTables.average.rows, left = rows.filter(r => ctx.g(r) > 0);
  assert.ok(left.length > 0 && left.every(r => r.wages > 0 && r.savedBack === 0));
  rows.forEach(r => assert.ok(ctx.f(r).ok || ctx.g(r) > 0, 'age ' + r.age));
  const odd = { ...left[0], wages: 0 };
  assert.equal(ctx.g(odd), 0, 'without pay, a gap is still a gap'); assert.equal(ctx.f(odd).ok, false);
  const drew = { ...left[0], grossWithdrawals: left[0].grossWithdrawals + 5000, growth: left[0].growth + 5000 };
  assert.equal(ctx.g(drew), 0, 'a year that sold investments has no pay to spare'); assert.equal(ctx.f(drew).ok, false);
  assert.match(cs, /isn’t added to savings, so if you’d save it/);
});
// V20.3: at the length it had then (new plans now also cover the younger partner). V20.4: and at its health cost then.
test('V20.2: the sample plan scores exactly as before', () => { assert.equal(ME.compute({ ...D, coverPartner: false, healthcare65: 2513 }).successExact, 50.16); });

// ---- 4. Advice that can be followed ----------------------------------------------------------------
const FAST = { numPaths: 500 };
const ss = (p) => ME.computeMoves({ ...D, ...FAST, ...p }).moves.find(m => m.id === 'ss');
test('V20.2 moves: nobody already collecting is told to wait until 70', () => {
  assert.equal(ss({ currentAge: 68, retireAge: 70, ssClaimAge: 65, spouseAge: 72, spouseRetireAge: 73 }), undefined, 'the couple that exposed it');
  assert.equal(ss({ currentAge: 73, retireAge: 74, hasPartner: false }), undefined);
  assert.equal(ss({ currentAge: 60, retireAge: 63, spouseAge: 68, spouseRetireAge: 69, spouseClaimAge: 66 }).detail, 'You claim at 70 instead of 67');
  assert.match(ss({}).detail, /both of you/, 'a couple who can both wait still sees it');
});
test('V20.2 moves: Try Changes takes who can wait from the same rule', () => {
  assert.match(read('cover-app', 'compass-cover.jsx'), /const _wait = window\.MockEngine\.ssWaitable\(params\)/);
});
test('V20.2 no moves: the message depends on the score', () => {
  assert.match(UI.cvNoMoves(98).message, /already at the top/); assert.doesNotMatch(UI.cvNoMoves(92).message, /top of the range/);
  for (const r of [0, 45, 89]) { assert.doesNotMatch(UI.cvNoMoves(r).message, /top|on track/); assert.match(UI.cvNoMoves(r).message, /bigger change/); }
  for (const f of ['cover-mobile.jsx', 'retire-charts.jsx']) assert.match(read('cover-app', f), /cvNoMoves\(/, f);
});
test('V20.2 verdict: with a legacy goal, the sentence never overstates unpaid bills', () => {
  let seen = 0;
  for (const goal of [200000, 500000, 800000]) for (const spending of [85000, 95000, 105000]) {
    const r = ME.compute({ ...D, numPaths: 1000, legacyGoal: goal, spending }), c = r.outcomeCounts, unpaid = (c.n - c.funded) / c.n;
    if (/More than 1 in 5 simulations leave some expenses unpaid/.test(r.verdictBlurb)) assert.ok(unpaid > 0.2, `${goal}/${spending}: ${unpaid}`);
    if (/also leave the/.test(r.verdictBlurb)) seen++;
  }
  assert.ok(seen > 0, 'the new sentence is reached');
});

// ---- 5. Paycheck, runway and the income chart -------------------------------------------------------
const BROKE = { ...FAST, hasPartner: false, currentAge: 64, retireAge: 66, userPreTax: 30000, userRoth: 0, taxable: 0, ssBenefit: 24000, salary: 60000, savingsRate: 0 };
test('V20.2 paycheck: a plan that comes up short says so', () => {
  const r = ME.compute({ ...D, ...BROKE }), pc = r.paycheck, s = UI.cvPaycheckStory(r.params, pc);
  near(pc.total + pc.windfall + pc.unpaid, pc.needed, 1, 'paid + unpaid = needed');
  assert.ok(s.short); assert.match(s.headline, /^At 66, your bills come to about \$[\d,]+ a month\. Your plan can pay \$[\d,]+ of it\.$/); assert.match(s.uses, /of that isn\u2019t covered/);   // V20.13: bills, in today's dollars
  assert.match(UI.cvPaycheckFact(pc).sub, /your plan can pay \$[\d,]+ of it/);
});
test('V20.2 paycheck: a funded plan names the year\'s dollars and today\'s', () => {
  const r = ME.compute({ ...D, ...FAST }), pc = r.paycheck, s = UI.cvPaycheckStory(r.params, pc);
  assert.ok(!s.short); near(pc.today * Math.pow(1.025, pc.atAge - 55), pc.total, 1, 'today'); near(pc.total, pc.needed + pc.saved, 1, 'uses');
  assert.match(s.dollars, /today\u2019s dollars/); assert.match(UI.cvPaycheckFact(pc).sub, /^at 67, once fully retired, with home, health and tax . in today\u2019s dollars$/);
  assert.doesNotMatch(read('cover-app', 'compass-cover.jsx'), /inflation-protected and certain/);
});
test('V20.2 runway: never negative', () => {
  const r = ME.compute({ ...D, ...FAST, currentAge: 50, retireAge: 67, spouseAge: 60, spouseRetireAge: 61, salary: 40000, spouseSalary: 60000,
    userPreTax: 60000, spousePreTax: 40000, userRoth: 0, spouseRoth: 0, taxable: 0 });
  assert.equal(r.runwayYears, 0);
});
test('V20.2 income chart: sources plus unpaid bills equal the year\'s spending and taxes', () => {
  for (const p of [{}, STAGGERED, { userPreTax: 300000, userRoth: 50000, spousePreTax: 50000, spouseRoth: 0, taxable: 20000 }]) {
    const rows = ME.compute({ ...D, ...FAST, ...p }).incomeByYear;
    rows.forEach(d => {   // pay left over while one partner works can exceed the bills; nothing else may
      const gap = d.ss + d.pension + d.other + d.wages + d.portfolio + d.windfall + d.unpaid - d.need - d.taxes;
      assert.ok(gap > -2 && gap <= (d.wages > 0 ? d.wages : 2), 'age ' + d.age + ': ' + gap);
    });
  }
  const src = read('cover-app', 'retire-charts.jsx');
  assert.match(src, /const drawn = d => earned\(d\) \+ Math\.max\(0, d\.portfolio\)/); assert.doesNotMatch(src, /d => d\.need, 'url\(#rc-port-hatch\)'/);
});

// ---- 6. Settings that were silently ignored -----------------------------------------------------------
const ids = (p) => PR.findConflicts({ ...D, ...p }).map(c => c.id);
const AT_72 = { currentAge: 72, retireAge: 73, spouseAge: 70, spouseRetireAge: 71 };
test('V20.2 past ages: a setting whose window is already behind you gets a note', () => {
  assert.deepEqual(ids({}), [], 'the sample has none'); assert.deepEqual(ids(AT_72), []);
  // V20.4: a payment now also needs its question answered and a tax and insurance figure, so these plans have both.
  const HOME = { paymentIncludes: 'no', propertyTax: 6000 };
  assert.deepEqual(ids({ ...AT_72, mortgagePayment: 3000 }), ['mortgagePast']); assert.deepEqual(ids({ ...AT_72, ...HOME, mortgagePayment: 3000 }), ['mortgagePast']);
  assert.deepEqual(ids({ ...AT_72, ...HOME, mortgagePayment: 3000, mortgageLastAge: 80 }), []);
  assert.deepEqual(ids({ ...AT_72, mortgagePayment: 3000, housingType: 'rent' }), [], 'renters have no mortgage');
  assert.deepEqual(ids({ ...AT_72, enablePartTime: true, partTimeIncome: 30000 }), ['partTimePast']);
  assert.deepEqual(ids({ ...AT_72, spouseAge: 73, spouseRetireAge: 74, spouseEnablePartTime: true, spousePartTimeIncome: 9000 }), ['spousePartTimePast']);
  assert.deepEqual(ids({ ...AT_72, currentAge: 73, retireAge: 74, enableRothConversion: true, rothConversionAmount: 5000 }), ['rothPast']);
  assert.deepEqual(ids({ enableRothConversion: true, rothConversionAmount: 5000, rothConversionStartAge: 95, rothConversionEndAge: 96 }), ['rothAfterEnd']);
  assert.deepEqual(ids({ ...HOME, mortgagePayment: 2000, mortgageLastAge: 60 }), [], 'paid off before retiring is a real answer');
});
test('V20.2 home costs: a monthly figure in the yearly box is questioned, a normal one is not', () => {
  assert.match(PR.homeCostNote(1400), /\$117 a month.*enter \$16,800/); assert.equal(PR.homeCostNote(0), null); assert.equal(PR.homeCostNote(3000), null); assert.equal(PR.homeCostNote(16800), null);
  assert.deepEqual(ids({ propertyTax: 1400 }), ['homeCostLow']); assert.deepEqual(ids({ propertyTax: 2500 }), []); assert.deepEqual(ids({ propertyTax: 1400, housingType: 'rent' }), []);
});
test('V20.2 partner without pay: the note names the right age, both ways round, and clears when used', () => {
  const p = { spouseSalary: 0, spouseRetireAge: 54, healthcare: 9000 }, c = PR.findConflicts({ ...D, ...p });
  assert.equal(c[0].id, 'partnerNoPay'); assert.match(c[0].text, /to 63, their age the year you retire/); assert.deepEqual(ids({ ...p, spouseRetireAge: 63 }), []);
  assert.deepEqual(ids({ salary: 0 }), ['youNoPay']); assert.deepEqual(ids({ salary: 0, retireAge: 67 }), []);
  assert.deepEqual(ids({ salary: 0, spouseSalary: 0 }), [], 'neither works: nothing to match'); assert.deepEqual(ids({ spouseSalary: 0, hasPartner: false }), []);
});

// ---- 7. Boxes, saving and tabs ----------------------------------------------------------------------------
test('V20.2 boxes: contribution rates take decimals and + never lowers a large balance', () => {
  assert.equal(NE.validateDraft('8.25', { min: 0, max: 60, precision: 2 }).value, 8.25); assert.equal(NE.adjustedValue(4.5, 1, { min: 0, max: 60, precision: 2 }), 5.5);
  assert.match(read('cover-app', 'retire-ui.jsx'), /max: Math\.max\(max, base\)/);
  for (const f of ['cover-inputs.jsx', 'cover-mobile.jsx']) {
    const src = read('cover-app', f);
    for (const k of ['savingsRate', 'employerContributionRate', 'spouseSavingsRate', 'spouseEmployerContributionRate']) assert.match(src, new RegExp(`precision=\\{2\\} onChange=\\{v => update\\('${k}'`), f + k);
    assert.match(src, /label=\{partner \? 'Taxable \(joint\)' : 'Taxable'\}/); assert.match(src, /max=\{partnerLastAge\} onChange=\{v => update\('spousePartTimeEndAge'/);
  }
  assert.equal(A.normalizeParams({ ...D, savingsRate: 8.25 }).params.savingsRate, 8.25, 'kept when saved');
});
test('V20.2 saving: every save and load is remembered, wherever it happens', () => {
  const src = read('cover-app', 'compass-cover.jsx');
  assert.equal((src.match(/cvRememberFile\(/g) || []).length, 3, 'defined once, used by save and load inside CompassIO');
});
test('V20.2 tabs: one list of names for both layouts, and the old step labels are gone', () => {
  const cover = read('cover-app', 'compass-cover.jsx'), phone = read('cover-app', 'cover-mobile.jsx');
  assert.match(cover, /label: 'My numbers' \}, \{ id: 'cover', label: 'Results' \}/); assert.match(phone, /window\.CV_TABS\.slice\(0, 2\)/);
  for (const [f, s] of [['cover', cover], ['phone', phone], ['inputs', read('cover-app', 'cover-inputs.jsx')], ['update', read('cover-app', 'cover-update.jsx')]]) {
    const screen = s.replace(/\{\/\*[\s\S]*?\*\/\}/g, '').replace(/^\s*\/\/.*$/gm, '');
    assert.doesNotMatch(screen, /Step 1 ·|Step 2 ·|Input Data/, f);
  }
});

// ---- Release review, 2026-12-24 ------------------------------------------------------------------
test('V20.2 paycheck: a windfall that pays the first retired year is named', () => {
  const m = ME.normalizeParams({ ...D, hasPartner: false, numPaths: 500, currentAge: 60, retireAge: 62, salary: 50000, savingsRate: 0,
    employerContributionRate: 0, userPreTax: 0, userRoth: 0, taxable: 0, spending: 60000, ssClaimAge: 67, enableWindfall: true, windfallAmount: 900000, windfallAge: 62 }).params;
  const pc = ME.compute(m).paycheck, st = UI.cvPaycheckStory(m, pc);
  assert.ok(pc.total < 1 && pc.unpaid < 1); near(pc.windfall, pc.needed, 1, 'the windfall covers the year');
  assert.match(st.headline, /^At 62, your bills come to about \$[1-9][\d,]* a month, paid by your windfall\.$/); assert.doesNotMatch(st.story, /Income covers/);
  assert.match(UI.cvPaycheckFact(pc).value, /^\$[1-9]/);
});
test('V20.2 Try Changes: a draft holds only the dials moved there, and a loaded file clears it', () => {
  const cs = read('cover-app', 'compass-cover.jsx');
  assert.match(cs, /const draft = React\.useMemo\(\(\) => cvTriedNow\(kept, filed\), \[kept, filed\]\);/);   // V20.9: kept between visits (tests/v20-9.test.js)
  assert.match(cs, /setParams\(p => \(\{ \.\.\.p, \.\.\.mine \}\)\); setDraft\(\{\}\);/);
  assert.match(cs, /if \(n\[k\] === params\[k\]\) delete n\[k\];/, 'a dial put back is no draft');
  assert.match(cs, /const loadPlan = \(next\) => \{ setDraft\(\{\}\); setParams\(next\); \};/);
  assert.match(cs, /active="rework"[^\n]*setParams=\{loadPlan\}/);
});
test('V20.2 start over: storage is asked at the moment of the tap', () => {
  assert.match(read('index.html'), /holdsPlan = holdsPlan \|\| isOwnPlan\(readStored\(\)\);[\s\S]{0,60}if \(holdsPlan && !window\.confirm/);
});
