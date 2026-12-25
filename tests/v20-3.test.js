// tests/v20-3.test.js -- V20.3: numbers you can trust. Expected dollars are worked out by hand from published rules
// (the arithmetic is in the comments), never read from engine.js.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { loadAdapter, loadFinancialEngine, auditParams, checkConservation } = require('./audit-helpers.js');
const PR = require('../cover-app/plan-refresh.js');
const NE = require('../cover-app/numeric-entry.js');
const { loadBuilders } = require('./ui-builders-helper.js');
const A = loadAdapter(), ME = A.engine, D = A.DEFAULTS, E = loadFinancialEngine(), UI = loadBuilders(ME).window;
const read = (...p) => fs.readFileSync(path.join(__dirname, '..', ...p), 'utf8');
const norm = (p) => A.normalizeParams(p).params, plain = (o) => JSON.parse(JSON.stringify(o));
const real = (p, n) => A.mapToReal(norm({ ...D, ...p }), n || 1);
const calm = (p, extra) => A.simulatePath(Object.assign(real(p), { stockVol: 0, bondVol: 0 }, extra), 0);
const pct = (p, n, extra) => { const m = norm({ ...D, ...p }); return A.successExactOf(A.runPaths(Object.assign(A.mapToReal(m, n || 400), extra)), m.legacyGoal || 0); };
const near = (got, want, tol, msg) => assert.ok(Math.abs(got - want) <= tol, `${msg}: got ${got}, want ${want}`);
const OLD = (() => { const o = plain(D); delete o.coverPartner; return o; })();      // the sample as V20.2 stored it
function rng(seed) { let a = seed; const r = () => { a = (a * 1103515245 + 12345) & 0x7fffffff; return a / 0x7fffffff; }; return { r, U: (x, y) => Math.round(x + (y - x) * r()) }; }

// ---- 1. Spousal benefit ----------------------------------------------------------------------------
const ONE = { currentAge: 60, spouseAge: 60, retireAge: 65, spouseRetireAge: 65, spouseSalary: 0, spousePriorYearWages: 0, spousePreTax: 0, spouseRoth: 0, ssBenefit: 36000, spouseSS: 0, ssClaimAge: 67, spouseClaimAge: 67 };
test('V20.3 spousal: a one-earner couple gets it, whatever the old switch says', () => {
  for (const on of [false, true]) {
    const y = calm({ ...ONE, enableSpousalBenefit: on }).log.find(x => x.age === 70);
    near(y.ssIncome / y.inflation, 36000 + 18000, 0.01, 'half of $36,000 on top');
  }
  const single = calm({ ...ONE, hasPartner: false }).log.find(x => x.age === 70);
  near(single.ssIncome / single.inflation, 36000, 0.01, 'nobody to top up');
});
test('V20.3 spousal: the line under the box says what is added, and to whom', () => {
  assert.deepEqual(plain(ME.spousalTopUp({ hasPartner: true, ssBenefit: 40000, spouseSS: 9000 })), { who: 'spouse', amount: 11000 });
  assert.deepEqual(plain(ME.spousalTopUp({ hasPartner: true, ssBenefit: 9000, spouseSS: 40000 })), { who: 'user', amount: 11000 });
  for (const p of [{ hasPartner: false, ssBenefit: 40000, spouseSS: 0 }, { hasPartner: true, ssBenefit: 30000, spouseSS: 15000 }, { hasPartner: true, ssBenefit: 0, spouseSS: 0 }]) assert.equal(ME.spousalTopUp(p), null);
});

// ---- 2. Wait until 70 ------------------------------------------------------------------------------
const ss = (p, n) => ME.computeMoves({ ...D, numPaths: n || 1000, ...p }).moves.find(m => m.id === 'ss');
test('V20.3 wait card: a partner living on the top-up is not told to wait', () => {
  // Nothing of their own: past 67 the check can't grow, so only the earner should wait.
  const m = ss({ ...ONE, currentAge: 62, spouseAge: 57, retireAge: 64, spouseRetireAge: 59, userPreTax: 850000, spending: 72000 });
  assert.deepEqual(plain(m.claim), { ssClaimAge: 70 });
  assert.equal(m.detail, 'You claim at 70 instead of 67; your partner stays at 67');
});
test('V20.3 wait card: never beaten by "both of you", and it stages exactly what it scored', () => {
  const { r, U } = rng(9);
  for (let i = 0; i < 14; i++) {
    const ca = U(50, 61), sa = U(48, 61), q = { currentAge: ca, spouseAge: sa, retireAge: Math.max(ca + 1, U(58, 67)), spouseRetireAge: Math.max(sa + 1, U(56, 67)), userPreTax: U(300, 1500) * 1000,
      spending: U(60, 130) * 1000, ssBenefit: U(24, 44) * 1000, spouseSS: r() < 0.4 ? 0 : U(4, 30) * 1000, ssClaimAge: U(62, 69), spouseClaimAge: U(62, 69) };
    const m = ss(q, 1000), both = Math.floor(pct({ ...q, ssClaimAge: 70, spouseClaimAge: 70 }, 1000));
    assert.ok(m.rate >= both - 1, `card ${m.rate}, both ${both}`);
    assert.equal(m.rate, Math.floor(pct({ ...q, ...m.claim }, 1000)), 'the claim it carries gives the score it shows');
  }
  const cs = read('cover-app', 'compass-cover.jsx');
  assert.match(cs, /ssClaimAge: _claim\.ssClaimAge \|\| params\.ssClaimAge, spouseClaimAge: _claim\.spouseClaimAge \|\| params\.spouseClaimAge/);
});

// ---- 3. The younger partner -------------------------------------------------------------------------
test('V20.3 length: a new plan runs until the younger partner gets there; a saved one keeps its length', () => {
  const q = { currentAge: 62, retireAge: 65, spouseAge: 50, spouseRetireAge: 62, endAge: 92 };
  assert.equal(real(q).endAge, 104); assert.equal(calm(q).log.length, 42);
  assert.equal(real({ ...q, coverPartner: false }).endAge, 92);
  assert.equal(real({ ...q, spouseAge: 70, spouseRetireAge: 71 }).endAge, 92, 'an older partner changes nothing');
  assert.equal(real({ ...q, hasPartner: false }).endAge, 92);
  // Exactly the same as typing the later age: no math of its own.
  assert.equal(JSON.stringify(calm(q)), JSON.stringify(calm({ ...q, coverPartner: false, endAge: 104 })));
  const saved = { ...OLD, ...q };
  assert.equal(norm(saved).coverPartner, false); assert.equal(A.mapToReal(norm(saved), 1).endAge, 92);
  assert.equal(norm({ ...saved, endAge: 104 }).endAge, 104, 'someone who already typed a later age is not extended again');
  // Lowering the plan-to age always shortens the plan (a stored partner age once froze it).
  for (const s of [50, 62, 75]) assert.ok(real({ ...q, spouseAge: s, spouseRetireAge: s + 1, endAge: 85 }).endAge < real({ ...q, spouseAge: s, spouseRetireAge: s + 1 }).endAge);
});
test('V20.3 length: the screens and the math use one rule', () => {
  const { r, U } = rng(4);
  for (let i = 0; i < 400; i++) {
    const p = { hasPartner: r() < 0.8, coverPartner: r() < 0.5, currentAge: U(20, 85), spouseAge: U(20, 85), endAge: U(86, 110) };
    assert.equal(PR.planEndAge(p), ME.planEndAge(p));
  }
  const p = norm({ ...D, currentAge: 62, spouseAge: 50, retireAge: 65, spouseRetireAge: 62, numPaths: 500 }), res = ME.compute(p);
  assert.equal(res.planEndAge, 104); assert.equal(res.path.at(-1).age, 104); assert.equal(res.allocByYear.at(-1).age, 104);
  assert.equal(UI.cvHorizonFact(p).value, 'Ages 62\u2013104');
  assert.equal(UI.cvHorizonFact(p).sub, '42 years, until your partner is 92. Assumes you both live that long');
  assert.equal(UI.cvHorizonFact({ ...p, hasPartner: false }).sub, '30 years');
});
test('V20.3 samples: an untouched stored sample is still the sample; any edit makes it personal', () => {
  assert.deepEqual(plain(norm(OLD)), plain(D));
  assert.deepEqual(plain(PR.readStoredPlan(JSON.stringify({ ...OLD, healthcare65: 2435 }), null, ME)), plain(D), 'the 2026 sample too');
  for (const k of Object.keys(OLD)) {
    const v = OLD[k]; if (typeof v !== 'number' || k === 'numPaths') continue;
    assert.equal(norm({ ...OLD, [k]: v + 1 }).coverPartner, false, `differs in ${k}`);
  }
  const once = norm({ ...OLD, spending: 90000 }); assert.equal(JSON.stringify(norm(once)), JSON.stringify(once), 'idempotent');
});

// ---- 4. Required withdrawals while someone works ----------------------------------------------------
// Age 75 with $246,000 pre-tax and no growth: the withdrawal is 246,000 / 24.6 = $10,000.
test('V20.3 withdrawals: one person still working keeps it, less the tax it causes', () => {
  // Single, $100,000 pay. The deduction for people 65+ shrinks 6 cents per dollar over $75,000: $4,500 at $100,000,
  // $3,900 at $110,000. Taxable income goes from 76,800 to 87,400, all in the 22% bracket: 10,600 x 22% = $2,332.
  const p = auditParams({ currentAge: 75, retireAge: 78, endAge: 80, userPreTaxBalance: 246000, currentSalary: 100000, userPriorYearWages: 100000, stockReturn: 0, bondReturn: 0 });
  const r = E.simulatePath(p, 0), y = r.log[0];
  near(y.rmd, 10000, 0.01, 'withdrawal'); near(y.surplusBanked, 10000 - 2332, 0.5, 'kept'); near(y.totalBal, 236000 + 7668, 0.5, 'savings');
  assert.deepEqual(checkConservation(r, p), []);
});
test('V20.3 withdrawals: the same when one partner still works and their pay covers the bills', () => {
  // Joint: 150,000 pay, one person 65+. Taxable 109,100 without it, 119,700 with it (the senior deduction loses $600).
  // Both sit in the 22% bracket, so again 10,600 x 22% = $2,332.
  const p = auditParams({ currentAge: 75, retireAge: 75, endAge: 80, spouseAge: 60, spouseRetireAge: 66, userPreTaxBalance: 246000, spouseCurrentSalary: 150000, spousePriorYearWages: 150000,
    lifestyleSpending: 50000, stockReturn: 0, bondReturn: 0 });
  const r = E.simulatePath(p, 0), y = r.log[0];
  assert.equal(y.unfundedNeed, 0); near(y.surplusBanked, 7668, 0.5, 'kept'); assert.deepEqual(checkConservation(r, p), []);
  // When the bills need it, it is spent, not saved.
  const poor = E.simulatePath({ ...p, spouseCurrentSalary: 40000, spousePriorYearWages: 40000, lifestyleSpending: 60000 }, 0).log[0];
  assert.equal(poor.surplusBanked, 0); assert.ok(poor.totalWithdrawal > 0);
});
test('V20.3 withdrawals: working longer is never clearly worse than quitting', () => {
  // The first version kept the withdrawal before its tax: quitting a $12,000 job at 75 scored 96.7, staying 94.5.
  const q = { currentAge: 73, spouseAge: 66, retireAge: 81, spouseRetireAge: 75, endAge: 96, salary: 12000, priorYearWages: 12000, savingsRate: 0, spouseSalary: 260000, spousePriorYearWages: 260000, spouseSavingsRate: 0,
    userPreTax: 2200000, userRoth: 0, spousePreTax: 0, spouseRoth: 0, taxable: 0, ssBenefit: 36000, spouseSS: 36000, ssClaimAge: 70, spouseClaimAge: 70, healthcare65: 4500, coverPartner: false };
  for (const spending of [150000, 190000, 230000]) assert.ok(pct({ ...q, spending, retireAge: 75 }, 1500) <= pct({ ...q, spending }, 1500) + 0.5, `at ${spending}`);
});
test('V20.3 withdrawals: pay and pensions received while everyone works are still not saved', () => {
  const p = auditParams({ currentAge: 60, retireAge: 65, endAge: 70, currentSalary: 100000, userPriorYearWages: 100000, pension: 30000, pensionAge: 60, stockReturn: 0, bondReturn: 0 });
  for (const y of E.simulatePath(p, 0).log.slice(0, 5)) { assert.equal(y.surplusBanked, 0); assert.equal(y.totalBal, 0); }
});

// ---- 5. What if ------------------------------------------------------------------------------------
test('V20.3 what if: the one left keeps the bigger check, half the pension, and spends 20% less', () => {
  const q = { currentAge: 66, spouseAge: 63, retireAge: 67, spouseRetireAge: 64, salary: 0, spouseSalary: 0, savingsRate: 0, spouseSavingsRate: 0, userPreTax: 900000, spousePreTax: 100000, ssBenefit: 36000, spouseSS: 14000,
    ssClaimAge: 67, spouseClaimAge: 65, spending: 80000, pension: 20000, pensionStartAge: 67, coverPartner: false };
  const die = (survivorWho) => calm(q, { survivorWho, survivorAge: 80, survivorSpending: 0.8, survivorPension: 0.5 });
  const before = die('user').log.find(y => y.age === 79), you = die('user').log.find(y => y.age === 80), them = die('spouse').log.find(y => y.age === 83);
  // Both alive: 36,000, plus the partner's own 14,000 less 13.33% (claimed 24 months early) = 12,133, plus a top-up of
  // 18,000 - 14,000 = 4,000 less 16.67% (also 24 months early) = 3,333.
  near(before.ssIncome / before.inflation, 51466.67, 1, 'both');
  near(you.ssIncome / you.inflation, 36000, 0.01, 'your partner keeps your check'); near(you.pensionIncome, 10000, 0.01, 'half the pension'); near(you.lifestylePlanned, 64000, 0.01, '80% of spending');
  near(them.ssIncome / them.inflation, 36000, 0.01, 'you keep your own'); near(them.pensionIncome, 20000, 0.01, 'your own pension stays whole');
  assert.equal(die('user').log.length, 26, 'the plan still runs to its end');
  for (const y of die('user').log) if (y.retired) near(y.wages + y.ssIncome + y.pensionIncome + y.rmd + y.totalWithdrawal + y.unfundedNeed - y.spending - y.taxBill - y.payrollTax - y.surplusBanked, 0, 2, `cash at ${y.age}`);
});
test('V20.3 what if: a survivor\u2019s check when the other claimed early or they are under 67', () => {
  const at = (p, age) => { const y = calm({ salary: 0, spouseSalary: 0, savingsRate: 0, spouseSavingsRate: 0, userPreTax: 3000000, coverPartner: false, spending: 60000, ...p }, { survivorWho: 'user', survivorAge: 80, survivorSpending: 0.8, survivorPension: 0 }).log.find(x => x.age === age); return y.ssIncome / y.inflation; };
  // Claimed at 62: they got 70% of $30,000, but a survivor gets at least 82.5% = $24,750.
  near(at({ currentAge: 70, spouseAge: 70, retireAge: 71, spouseRetireAge: 71, ssBenefit: 30000, ssClaimAge: 62, spouseSS: 5000, spouseClaimAge: 67 }, 85), 24750, 0.01, '82.5% floor');
  // Survivor aged 62 when you die at 80: 28.5% less at 60, shrinking evenly to nothing at 67. 5 of 7 years early: 30,000 x (1 - 0.285 x 5/7).
  near(at({ currentAge: 74, spouseAge: 56, retireAge: 75, spouseRetireAge: 57, ssBenefit: 30000, ssClaimAge: 67, spouseSS: 0, spouseClaimAge: 67 }, 80), 30000 * (1 - 0.285 * 5 / 7), 0.01, 'at 62');
});
test('V20.3 what if: the cut is 22% of every check from 2033 on, and nothing before', () => {
  const q = { currentAge: 68, spouseAge: 68, retireAge: 69, spouseRetireAge: 69 }, a = calm(q).log, b = calm(q, { ssCutPercent: 0.22, ssCutYear: 2033 }).log;
  a.forEach((y, i) => near(b[i].ssIncome, y.ssIncome * (2027 + i >= 2033 ? 0.78 : 1), 0.01, `year ${2027 + i}`));
  assert.deepEqual(plain(ME.SS_CUT), { percent: 22, year: 2033 });
});
const extras = (p) => new Promise(res => { const m = norm({ ...D, numPaths: 500, ...p }), b = ME.compute(m); ME.extrasAsync(m, b, x => res(Object.assign({}, b, x))); });
test('V20.3 what if: the rows match separate runs, show the harder death, and never move the score', async () => {
  const q = { currentAge: 66, spouseAge: 66, retireAge: 67, spouseRetireAge: 67, salary: 0, spouseSalary: 0, savingsRate: 0, spouseSavingsRate: 0, userPreTax: 300000, userRoth: 0, spousePreTax: 0, spouseRoth: 0, taxable: 0, ssBenefit: 30000, spouseSS: 30000, spending: 66000 };
  const r = await extras(q), S = { survivorAge: 80, survivorSpending: 0.8, survivorPension: 0.5 };
  const you = pct(q, 500, { survivorWho: 'user', ...S }), them = pct(q, 500, { survivorWho: 'spouse', ...S });
  assert.equal(r.whatIf.survivor.exact, Math.min(you, them)); assert.ok(r.successExact - r.whatIf.survivor.exact > 30, 'two similar checks: losing one matters');
  assert.equal(r.whatIf.ssCut.exact, pct(q, 500, { ssCutPercent: 0.22, ssCutYear: 2033 }));
  assert.equal(r.successRate, ME.compute(norm({ ...D, numPaths: 500, ...q })).successRate);
  const rows = UI.cvWhatIfRows(r);
  assert.deepEqual(plain(rows.map(x => [x.label, x.value, x.vs])), [['One of you dies at 80', String(r.whatIf.survivor.rate), 'instead of ' + r.successRate], ['Social Security is cut', String(r.whatIf.ssCut.rate), 'instead of ' + r.successRate]]);
});
test('V20.3 what if: rows that don\u2019t apply are left out, and a failed check ends', async () => {
  const labels = (r) => plain(UI.cvWhatIfRows(r).map(x => x.label + ':' + x.value));
  const base = (p) => ({ params: norm({ ...D, ...p }), successRate: 50 });
  assert.deepEqual(labels(base({ hasPartner: false, ssBenefit: 0 })), []);
  assert.deepEqual(labels(base({ hasPartner: false })), ['Social Security is cut:Checking\u2026']);
  assert.deepEqual(labels({ ...base({}), extrasError: true }), ['One of you dies at 80:Not available', 'Social Security is cut:Not available']);
  // Someone already near 80 gets the next step up; when nobody can reach one before the plan ends, no row.
  assert.deepEqual(plain(ME.survivorCases(norm({ ...D, currentAge: 81, retireAge: 82, spouseAge: 60, spouseRetireAge: 61, coverPartner: false }))), [{ who: 'user', age: 85 }]);
  assert.deepEqual(plain(ME.survivorCases(norm({ ...D, currentAge: 60, retireAge: 65, endAge: 78, spouseAge: 60 }))), []);
  assert.equal((await extras({ hasPartner: false, ssBenefit: 0 })).whatIf.ssCut, null);
});

// ---- 6. Higher future tax rates ----------------------------------------------------------------------
test('V20.3 taxes: the old law in today\u2019s dollars, with its personal exemptions', () => {
  // Index = 793,650 / 600,000 = 1.32275, the growth of the 35% joint line from the official 2018 table to 2027.
  // Joint, $150,000: deductions (13,000 + 8,300) x 1.32275 = 28,174.58, leaving 121,825.43. Then
  // 10% to 25,198.39 = 2,519.84; 15% to 102,380.85 = 11,577.37; 25% of the last 19,444.58 = 4,861.14.
  near(E.calculateFederalOrdinaryTax(150000, 'MFJ', 1, 1, true), 18958.35, 0.05, 'joint');
  // Single, $60,000: deductions 10,650 x 1.32275 = 14,087.29, leaving 45,912.71: 1,259.92 + 15% of 33,313.52 = 4,997.03.
  near(E.calculateFederalOrdinaryTax(60000, 'Single', 1, 1, true), 6256.95, 0.05, 'single');
  assert.match(read('engine.js'), /const OLD_LAW_GROWTH = 793650 \/ 600000;/);
  assert.match(read('engine.js'), /const BRACKETS_MFJ = \[[\s\S]*?cap: 793650, rate: 0\.35/, 'the yearly refresh must move both');
  // Real quirk of the old law: a single filer near $570,000 paid up to $489 less (33% there, 35% now). Everyone else pays more.
  for (const f of ['Single', 'MFJ']) for (let i = 30000; i <= 900000; i += 10000) if (f === 'MFJ' || i < 550000 || i > 590000) assert.ok(E.calculateFederalOrdinaryTax(i, f, 1, 1, true) > E.calculateFederalOrdinaryTax(i, f, 1, 1, false), `${f} ${i}: still a stress test`);
});

// ---- 7. Savings at a current job -----------------------------------------------------------------------
test('V20.3 current job: the plan says how much, when and whose; the score is the same', () => {
  const q = { currentAge: 50, retireAge: 62, spouseAge: 60, spouseRetireAge: 61, salary: 70000, spouseSalary: 40000, spouseSavingsRate: 0, userPreTax: 900000, userRoth: 0, spousePreTax: 60000, spouseRoth: 0, taxable: 20000, spending: 85000, numPaths: 500 };
  const r = ME.compute(norm({ ...D, ...q })), j = r.jobDraw;
  assert.equal(j.who, 'user'); assert.ok(j.fromAge >= 51 && j.toAge <= 59 && j.median > 50000);
  assert.match(UI.cvJobDraw(r).text, /^In (over )?\d+% of simulations, this plan takes money from your pre-tax savings while you still work: about \$\d+k in a typical one, from 5\d to 59\. If that money is in a 401\(k\) at the current job/);
  assert.ok(UI.cvScoreDetails(r).some(g => g.rows.some(x => x.warn && /still working/.test(x.label))));
  assert.equal(ME.compute(norm({ ...D, numPaths: 500 })).jobDraw, null, 'the sample never does');
  assert.equal(UI.cvJobDraw({ jobDraw: { paths: 24, n: 500 } }), null, 'under 5% of simulations: not worth a warning');
});

// ---- 8. Entering numbers ---------------------------------------------------------------------------------
test('V20.3 examples: what is still ours, until it is typed, changed or confirmed', () => {
  const two = PR.examplesLeft(D, [], D), one = PR.examplesLeft({ ...D, hasPartner: false }, [], D);
  assert.equal(two.length, 17); assert.equal(one.length, 10); assert.ok(one.every(e => !/partner/.test(e.label)));
  const p = { ...D, spending: 62000 }, t = PR.touch([], D, p);
  assert.deepEqual(t, ['spending']); assert.ok(!PR.examplesLeft(p, t, D).some(e => e.key === 'spending'));
  assert.ok(!PR.examplesLeft(D, ['spending'], D).some(e => e.key === 'spending'), 'set back to the example\u2019s number: still theirs');
  for (const none of [null, undefined, 'x']) assert.deepEqual(PR.examplesLeft(D, none, D), [], 'not tracked');
  assert.ok(PR.examplesLeft({ ...D, housingType: 'rent' }, [], D).some(e => e.key === 'monthlyRent'));
  assert.equal(PR.touch(t, p, p), t, 'nothing changed: the same list');
  assert.equal(PR.readTouched(null), null); assert.equal(PR.readTouched('{"a":1}'), null); assert.deepEqual(PR.readTouched('["a",2]'), ['a']);
  assert.match(UI.cvExamplesText(one), /^This score still uses our example for your age \(55\), .* and 5 more\.$/);
  // Every box that can hold one carries the tag, on both layouts.
  for (const f of ['cover-inputs.jsx', 'cover-mobile.jsx']) for (const e of PR.examplesLeft(D, [], D).concat(PR.examplesLeft({ ...D, housingType: 'rent' }, [], D)))
    assert.match(read('cover-app', f), new RegExp(`ex="${e.key}"[^\\n]*update\\('${e.key}'`), `${f} ${e.key}`);
  assert.ok(!Object.keys(D).some(k => /touched|example/i.test(k)), 'never inside the plan');
});
test('V20.3 monthly Social Security: a monthly amount is questioned, a yearly one is not', () => {
  for (const v of [200, 1200, 2100, 4152, 5500]) assert.equal(PR.monthlySSNote(v).yearly, v * 12);
  for (const v of [0, 199, 5501, 12000, 33600, NaN, undefined]) assert.equal(PR.monthlySSNote(v), null, `${v}`);
  const ids = (p) => PR.findConflicts(norm({ ...D, ...p })).map(c => c.id);
  assert.deepEqual(ids({ ssBenefit: 2100 }), ['ssBenefitMonthly']); assert.deepEqual(ids({ spouseSS: 1500 }), ['spouseSSMonthly']);
  assert.deepEqual(ids({ hasPartner: false, spouseSS: 1500 }), []); assert.deepEqual(ids({}), []);
});
test('V20.3 refused numbers: the next move stops once, then goes on', () => {
  assert.equal(NE.takeRejection(), false); NE.noteRejection(); assert.equal(NE.takeRejection(), true); assert.equal(NE.takeRejection(), false);
  NE.noteRejection(); NE.clearRejection(); assert.equal(NE.takeRejection(), false);
  for (const f of ['cover-inputs.jsx', 'cover-mobile.jsx']) assert.equal(read('cover-app', f).split('window.NumericEntry.takeRejection()').length - 1, 2, `${f}: chapters and See results`);
  assert.match(read('cover-app', 'compass-cover.jsx'), /if \(!window\.NumericEntry\.takeRejection\(\)\) onSelect\(t\.id\)/, 'tabs');
});
test('V20.3 spending: under $40,000 can be entered everywhere', () => {
  for (const f of ['cover-inputs.jsx', 'cover-mobile.jsx']) assert.match(read('cover-app', f), /field="spending"[^\n]*min=\{10000\}/, f);
  assert.match(read('cover-app', 'compass-cover.jsx'), /min=\{10000\} max=\{250000\} step=\{5000\}/); assert.ok(!/40000/.test(read('cover-app', 'compass-cover.jsx')));
});
test('V20.3 saving: "Auto-saved" only when it was', () => {
  assert.equal(UI.cvFileStatus(D, true).text, 'Auto-saved in this browser');
  assert.deepEqual(plain(UI.cvFileStatus(D, false)), { text: 'Not saved in this browser. Tap Save to keep a file.', warn: true });
  assert.match(read('index.html'), /try \{ localStorage\.setItem\(SAVE_KEY, text\); \} catch \(err\) \{ setSaveOk\(false\); throw err; \}\s*setSaveOk\(true\);/);
});
test('V20.3 pension: one that starts before anyone retires says it isn\u2019t saved', () => {
  const p = { hasPartner: true, currentAge: 45, retireAge: 65, spouseAge: 45, spouseRetireAge: 60, pension: 30000, pensionStartAge: 50, spousePension: 0, spousePensionStartAge: 50 };
  assert.match(PR.earlyPensionNote(p, 'user'), /before either of you retires/); assert.equal(PR.earlyPensionNote(p, 'spouse'), null, 'no pension');
  assert.equal(PR.earlyPensionNote({ ...p, pensionStartAge: 60 }, 'user'), null, 'starts when the first of you stops');
  assert.match(PR.earlyPensionNote({ ...p, hasPartner: false, pensionStartAge: 64 }, 'user'), /before you retire/);
});

// ---- 9. Plans saved before V20.3 ---------------------------------------------------------------------------
test('V20.3 saved plans: told once what changed, and only what changed', () => {
  const ids = (p) => PR.whatChanged({ ...OLD, ...p }, ME);
  assert.deepEqual(ids({}), [], 'the sample'); assert.deepEqual(ids({ spending: 90000 }), [], 'nothing moved');
  assert.deepEqual(ids({ spouseSS: 0 }), ['spousal']); assert.deepEqual(ids({ spouseSS: 0, enableSpousalBenefit: true }), [], 'it was already on');
  assert.deepEqual(ids({ spouseSS: 0, hasPartner: false }), []);
  assert.deepEqual(ids({ spouseAge: 43, spouseRetireAge: 60 }), ['partner']); assert.deepEqual(ids({ spouseAge: 43, spouseRetireAge: 60, endAge: 104 }), [], 'already typed a later age');
  assert.deepEqual(ids({ spouseAge: 43 }), ['partner', 'withdrawals'], 'a partner of 43 working to 65 is still working when you are 75');
  assert.deepEqual(ids({ enableTCJASunset: true }), ['taxes']);
  assert.deepEqual(ids({ currentAge: 70, retireAge: 77, spouseAge: 70, spouseRetireAge: 71 }), ['withdrawals']); assert.deepEqual(ids({ currentAge: 70, retireAge: 75, spouseAge: 70, spouseRetireAge: 71 }), []);
  assert.deepEqual(PR.whatChanged({ ...D, spouseSS: 0 }, ME), [], 'a V20.3 plan or file');
  const p = norm({ ...OLD, spouseSS: 0, spouseAge: 43 });
  assert.equal(PR.changeText('spousal', p, ME), 'Social Security\u2019s spousal benefit is now counted automatically: up to $16,800 a year more for your partner.');
  assert.match(PR.changeText('partner', p, ME), /^Your plan ends when your partner is 80\. It can keep going until they\u2019re 92\./);
  assert.equal(PR.changeText('partner', { ...p, coverPartner: true }, ME), null, 'gone once covered');
});
test('V20.3 saved plans: nothing else moves. Every audit plan scores as in V20.2 unless its note says why', () => {
  const dir = path.join(__dirname, 'fixtures');
  for (const d of ['audit-v19.22', 'edge-cases']) for (const f of fs.readdirSync(path.join(dir, d))) {
    const raw = JSON.parse(fs.readFileSync(path.join(dir, d, f))).params; if (f === '16-default.json') continue;   // the sample
    assert.deepEqual(PR.whatChanged(raw, ME), [], f); assert.equal(norm(raw).coverPartner, false, f);
  }
});
