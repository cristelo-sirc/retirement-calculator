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
function rng(seed) { const r = E.mulberry32(seed); return { r, U: (x, y) => Math.round(x + (y - x) * r()) }; }   // the engine's own generator: a simpler one repeated itself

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
  const you = pct(q, 500, { survivorWho: 'user', ...S }), them = pct(q, 500, { survivorWho: 'spouse', ...S });   // same ages: both end at 92
  assert.equal(r.whatIf.survivor.exact, Math.min(you, them)); assert.ok(r.successExact - r.whatIf.survivor.exact > 30, 'two similar checks: losing one matters');
  assert.equal(r.whatIf.ssCut.exact, pct(q, 500, { ssCutPercent: 0.22, ssCutYear: 2033 }));
  assert.equal(r.successRate, ME.compute(norm({ ...D, numPaths: 500, ...q })).successRate);
  const rows = UI.cvWhatIfRows(r);
  assert.deepEqual(plain(rows.map(x => [x.label, x.value, x.vs])), [[r.whatIf.survivor.who === 'user' ? 'If you died at 80' : 'If your partner died at 80', String(r.whatIf.survivor.rate), 'instead of ' + r.successRate + '%'], ['If Social Security is cut', String(r.whatIf.ssCut.rate), 'instead of ' + r.successRate + '%'],
    ['If your health costs run high', String(r.whatIf.health.rate), 'instead of ' + r.successRate + '%']]);   // V20.5: the third row
});
test('V20.3 what if: rows that don\u2019t apply are left out, and a failed check ends', async () => {
  const labels = (r) => plain(UI.cvWhatIfRows(r).filter(x => x.key !== 'health').map(x => x.label + ':' + x.value));   // V20.5: the health row always applies
  const base = (p) => ({ params: norm({ ...D, ...p }), successRate: 50 });
  assert.deepEqual(labels(base({ hasPartner: false, ssBenefit: 0 })), []);
  assert.deepEqual(labels(base({ hasPartner: false })), ['If Social Security is cut:Checking\u2026']);
  assert.deepEqual(labels({ ...base({}), extrasError: true }), ['If one of you died at 80:Not available', 'If Social Security is cut:Not available']);
  // Someone already near 80 gets the next step up; when nobody can reach one before the plan ends, no row.
  assert.deepEqual(plain(ME.survivorCases(norm({ ...D, currentAge: 81, retireAge: 82, spouseAge: 60, spouseRetireAge: 61, coverPartner: false }))), [{ who: 'user', age: 85, otherAge: 64, endAge: 113 }]);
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
  assert.equal(two.length, 18); assert.equal(one.length, 11);   // V20.4: plus health after 65
  assert.ok(one.every(e => !/partner/.test(e.label)));
  const p = { ...D, spending: 62000 }, t = PR.touch([], D, p);
  assert.deepEqual(t, ['spending']); assert.ok(!PR.examplesLeft(p, t, D).some(e => e.key === 'spending'));
  assert.ok(!PR.examplesLeft(D, ['spending'], D).some(e => e.key === 'spending'), 'set back to the example\u2019s number: still theirs');
  for (const none of [null, undefined, 'x']) assert.deepEqual(PR.examplesLeft(D, none, D), [], 'not tracked');
  assert.ok(PR.examplesLeft({ ...D, housingType: 'rent' }, [], D).some(e => e.key === 'monthlyRent'));
  assert.equal(PR.touch(t, p, p), t, 'nothing changed: the same list');
  assert.equal(PR.readTouched(null), null); assert.equal(PR.readTouched('{"a":1}'), null); assert.deepEqual(PR.readTouched('["a",2]'), ['a']);
  assert.match(UI.cvExamplesText(one), /^This score still uses our example for your age \(55\), .* and 6 more\.$/);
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
  assert.equal(PR.changeText('spousal', p, ME), 'Social Security\u2019s spousal benefit is now counted automatically: up to $16,800 a year more for your partner, if you\u2019re married. That can raise the score.');
  assert.match(PR.changeText('partner', p, ME), /^Your plan ends when your partner is 80\. It can keep going until they\u2019re 92\./);
  assert.equal(PR.changeText('partner', { ...p, coverPartner: true }, ME), null, 'gone once covered');
});
test('V20.3 saved plans: nothing else moves. Every audit plan scores as in V20.2 unless its note says why', () => {
  const dir = path.join(__dirname, 'fixtures');
  for (const d of ['audit-v19.22', 'edge-cases']) for (const f of fs.readdirSync(path.join(dir, d))) {
    const raw = JSON.parse(fs.readFileSync(path.join(dir, d, f))).params; if (f === '16-default.json') continue;   // the sample
    assert.deepEqual(PR.whatChanged(raw, ME), [], f); assert.equal(norm(raw).coverPartner, raw.hasPartner === false, f + ': on only where there is no partner to cover yet');
  }
});

// ---- 10. What the two independent reviews of this build found (2026-12-24) ------------------------------------
// The survivor's yearly check, worked out here from SSA's rules (POMS RS 00615.301, .320), in today's dollars. b =
// person who died, s = survivor, `works(age)` = the survivor's earnings that year.
function ssaSurvivor({ pia, claim, own, ownClaim, ageAtDeath, works, limit }) {
  const early = (c) => { const m = (67 - c) * 12; return c >= 67 ? 1 + 0.08 * (Math.min(c, 70) - 67) : 1 - Math.min(m, 36) * 5 / 900 - Math.max(0, m - 36) * 5 / 1200; };
  let start = null; const out = {};
  for (let a = ageAtDeath; a <= 95; a++) {
    if (start === null && (a >= 67 || (a >= 60 && works(a) <= limit))) start = a;
    const mine = a >= ownClaim ? own * early(ownClaim) : 0; let theirs = 0;
    if (start !== null) {
      const cut = 1 - 0.285 * Math.max(0, 67 - start) / 7;
      theirs = claim >= 67 ? pia * early(claim) * cut : Math.min(pia * cut, Math.max(pia * early(claim), 0.825 * pia));
    }
    out[a] = Math.max(mine, theirs);
  }
  return out;
}
test('V20.3 review: a survivor under 67 gets the check SSA would pay, for life', () => {
  // By hand: $35,000 at 67, widow of 63. Filing at 63 costs 28.5% x 4/7 = 16.29%: $29,300 every year, never climbing.
  const gap = { currentAge: 69, spouseAge: 52, retireAge: 70, spouseRetireAge: 53, salary: 0, spouseSalary: 0, savingsRate: 0, spouseSavingsRate: 0, ssBenefit: 35000, ssClaimAge: 67, spouseSS: 11000, spouseClaimAge: 67, userPreTax: 4000000, coverPartner: true };
  const die = { survivorWho: 'user', survivorAge: 80, survivorSpending: 0.8, survivorPension: 0.5 };
  const y = calm(gap, die).log.filter(x => x.age >= 80);
  for (const r of y) near(r.ssIncome / r.inflation, 29300, 0.01, `widow of ${52 + r.age - 69}`);
  // The cap comes after the age cut: $40,000 claimed at 62 pays 28,000; a widow of 63 gets min(33,486, max(28,000, 33,000)).
  const cap = calm({ ...gap, ssBenefit: 40000, ssClaimAge: 62 }, die).log.find(x => x.age === 82);
  near(cap.ssIncome / cap.inflation, 33000, 0.01, 'limited to 82.5%');
  // Random couples, against the calculation above. Earning survivors wait until they stop or reach 67.
  const { r, U } = rng(77);
  for (let i = 0; i < 300; i++) {
    const ca = U(62, 78), sa = ca - U(0, 26), stop = U(54, 70), pay = r() < 0.5 ? U(40, 150) * 1000 : 0;
    const q = { currentAge: ca, spouseAge: Math.max(35, sa), retireAge: ca + 1, spouseRetireAge: Math.max(Math.max(35, sa) + 1, stop), salary: 0, spouseSalary: pay, spousePriorYearWages: pay, savingsRate: 0, spouseSavingsRate: 0,
      spouseSalaryGrowth: 2.5, ssBenefit: U(10, 55) * 1000, spouseSS: U(0, 30) * 1000, ssClaimAge: U(62, 70), spouseClaimAge: U(62, 70), userPreTax: 5000000, spending: 40000, coverPartner: true };
    const log = calm(q, die).log, at = 80 - ca + q.spouseAge;
    const want = ssaSurvivor({ pia: q.ssBenefit, claim: q.ssClaimAge, own: q.spouseSS, ownClaim: q.spouseClaimAge, ageAtDeath: at, limit: 25560, works: (a) => a < q.spouseRetireAge ? pay : 0 });
    for (const l of log.filter(x => x.age >= 80)) {
      const a = q.spouseAge + l.age - ca; if (a > 95 || (a < 67 && a < q.spouseRetireAge && pay > 0)) continue;   // own check in a working year: the earnings test has its own tests
      if (a >= q.spouseClaimAge && q.spouseClaimAge < Math.min(67, q.spouseRetireAge) && pay > 0) continue;        // withheld months credited back at 67
      near(l.ssIncome / l.inflation, want[a], 0.5, `#${i} survivor ${a}`);
    }
  }
});
test('V20.3 review: a survivor also gets back the months withheld while the other one worked', () => {
  // $44,000 at 67, claimed at 63, but earning far over the limit until 68: every check from 63 to 66 was withheld, so
  // Social Security restores all 48 months at 67 and the check is $44,000. The survivor's is the same.
  const q = { currentAge: 63, spouseAge: 63, retireAge: 68, spouseRetireAge: 64, salary: 400000, priorYearWages: 400000, spouseSalary: 0, savingsRate: 0, spouseSavingsRate: 0, ssBenefit: 44000, ssClaimAge: 63, spouseSS: 0, spouseClaimAge: 67, userPreTax: 3000000, coverPartner: false };
  const l = calm(q, { survivorWho: 'user', survivorAge: 80, survivorSpending: 0.8, survivorPension: 0.5 }).log, at = (a) => { const y = l.find(x => x.age === a); return y.ssIncome / y.inflation; };
  near(at(82), 44000, 0.01, 'survivor');
  near(calm({ ...q, salary: 0, retireAge: 64 }, { survivorWho: 'user', survivorAge: 80, survivorSpending: 0.8, survivorPension: 0.5 }).log.find(x => x.age === 82).ssIncome / l.find(x => x.age === 82).inflation, 36300, 0.01, 'nothing withheld: 82.5%');
});
test('V20.3 review: a plan file carries the boxes that are still examples, outside the plan', () => {
  const W = UI; W.PlanRefresh = PR; W.CompassIO._examples = ['userRoth', 'taxable'];
  const f = JSON.parse(W.CompassIO.buildPlanJSON({ ...D, currentAge: 58 })); assert.deepEqual(f.examples, ['userRoth', 'taxable']); assert.ok(!('examples' in f.params));
  W.CompassIO._examples = []; assert.ok(!('examples' in JSON.parse(W.CompassIO.buildPlanJSON(D))), 'a finished plan has none');
  assert.deepEqual(PR.examplesLeft({ ...D, currentAge: 58 }, PR.touchedFromFile(f.examples, { ...D, currentAge: 58 }, D), D).map(e => e.key), ['userRoth', 'taxable']);
  // Boxes the plan wasn't showing are still ours when they appear: a partner added after loading, or a switch to rent.
  const single = { ...D, hasPartner: false, currentAge: 58, userPreTax: 310000 }, t = PR.touchedFromFile(['userRoth'], single, D);
  assert.equal(PR.examplesLeft({ ...single, hasPartner: true }, t, D).filter(e => e.added === 'two').length, 7); assert.ok(PR.examplesLeft({ ...single, housingType: 'rent' }, t, D).some(e => e.key === 'monthlyRent'));
  assert.equal(PR.examplesLeft({ ...single, hasPartner: true, spouseSS: 9000 }, PR.touchedFromFile(['userRoth'], { ...single, spouseSS: 9000 }, D), D).filter(e => e.added === 'two').length, 6, 'their own number from before');
  for (const none of [undefined, null, [], ['nonsense'], 'userRoth', [1]]) assert.equal(PR.touchedFromFile(none, D, D), null);
});
test('V20.3 review: "Just me" and back does not mark a real partner\u2019s numbers', () => {
  const couple = { ...D, currentAge: 60, spending: 80000 }, single = { ...couple, hasPartner: false };   // the partner's boxes equal the examples, but were on screen
  const t = PR.touch(null, couple, single, D); assert.deepEqual(PR.examplesLeft({ ...couple }, PR.touch(t, single, couple, D), D), []);
});
test('V20.3 review: a partner added to an older single plan is covered', () => {
  const single = norm({ ...OLD, hasPartner: false, spending: 60000 }); assert.equal(single.coverPartner, true);
  assert.equal(ME.planEndAge({ ...single, hasPartner: true, currentAge: 66, spouseAge: 55 }), 103);
  assert.equal(norm({ ...OLD, spending: 60000 }).coverPartner, false, 'an older couple still chooses');
  assert.deepEqual(PR.whatChanged({ ...OLD, hasPartner: false, spending: 60000, enableTCJASunset: true }, ME), ['taxes'], 'and a single plan still gets its notes');
});
test('V20.3 review: the one left is followed to the plan-to age, whatever the main score covers', () => {
  const c = (p) => plain(ME.survivorCases(norm({ ...D, ...p })));
  for (const coverPartner of [true, false]) {
    const [you, them] = c({ currentAge: 66, retireAge: 68, spouseAge: 54, spouseRetireAge: 62, coverPartner });
    assert.deepEqual(you, { who: 'user', age: 80, otherAge: 68, endAge: 104 }); assert.equal(them, undefined, 'you would be 92 when your partner is 80');
  }
  assert.deepEqual(c({ currentAge: 69, retireAge: 70, spouseAge: 58, spouseRetireAge: 59 })[1], { who: 'spouse', age: 80, otherAge: 91, endAge: 92 });
  assert.deepEqual(c({ currentAge: 60, retireAge: 65, spouseAge: 66, spouseRetireAge: 67 })[0], { who: 'user', age: 80, otherAge: 86, endAge: 86 });
});
test('V20.3 review: pension-type income goes on in part after a death; pay stops', () => {
  const q = { currentAge: 66, spouseAge: 66, retireAge: 67, spouseRetireAge: 67, salary: 0, spouseSalary: 0, savingsRate: 0, spouseSavingsRate: 0, ssBenefit: 0, spouseSS: 0, userPreTax: 2000000, enablePartTime: true, partTimeIncome: 24000, partTimeStartAge: 67, partTimeEndAge: 92 };
  for (const [type, left] of [['other', 12000], ['work', 0]]) {
    const l = calm({ ...q, partTimeType: type }, { survivorWho: 'user', survivorAge: 80, survivorSpending: 0.8, survivorPension: 0.5 }).log;
    near(l.find(y => y.age === 79).partTimeIncome / l.find(y => y.age === 79).inflation, 24000, 0.01, type); near(l.find(y => y.age === 80).partTimeIncome / l.find(y => y.age === 80).inflation, left, 0.01, type);
  }
});
test('V20.3 review: the what-if row says who, how old the other is, and explains a score that doesn\u2019t fall', () => {
  const row = (who, rate, base, cases) => { const p = norm({ ...D, currentAge: 66, spouseAge: cases === 1 ? 54 : 66, retireAge: 68, spouseRetireAge: 68 }), s = ME.survivorCases(p).find(c => c.who === who); return UI.cvWhatIfRows({ params: p, whatIf: { base, survivor: { ...s, rate }, ssCut: null } })[0]; };
  assert.equal(row('user', 40, 60, 1).label, 'If you died at 80');
  assert.equal(row('user', 40, 60, 1).body, 'Your partner, then 68, keeps the bigger Social Security check and half of any pension, spends 20% less, and needs the money to last to 92.');
  assert.match(row('spouse', 74, 68, 2).body, /^You, then 80, keep .* spend 20% less, and need .* This is the harder of the two cases\. It\u2019s higher because one person spends less\.$/);
  assert.doesNotMatch(row('spouse', 0, 0, 2).body, /higher/);
  // A saved plan that stops when the partner is 80: 12 more years, so no "instead of".
  const p = norm({ ...D, currentAge: 66, spouseAge: 54, retireAge: 68, spouseRetireAge: 62, coverPartner: false }), r = UI.cvWhatIfRows({ params: p, whatIf: { base: 98, survivor: { ...ME.survivorCases(p)[0], rate: 82 }, ssCut: null } })[0];
  assert.equal(r.vs, 'to age 92'); assert.match(r.body, /Your main score stops 12 years sooner, when your partner is 80, so don\u2019t compare it with this one\.$/);
  // Shorter than the main plan (an older partner, or an older you left alone): the same.
  const o = norm({ ...D, currentAge: 64, spouseAge: 72, retireAge: 65, spouseRetireAge: 73 }), u = UI.cvWhatIfRows({ params: o, whatIf: { base: 69, survivor: { ...ME.survivorCases(o)[0], rate: 77 }, ssCut: null } })[0];
  assert.equal(u.vs, 'to age 92'); assert.match(u.body, /Your main score covers 8 years more, so don\u2019t compare it with this one\.$/); assert.doesNotMatch(u.body, /higher/);
});
test('V20.3 review: Medicare judges income by the filing status of the year it came from', () => {
  // About $200,000 as a couple: under the joint line ($224,000), over the single one ($112,000) once it is judged as single.
  const q = { currentAge: 78, spouseAge: 78, retireAge: 79, spouseRetireAge: 79, salary: 0, spouseSalary: 0, savingsRate: 0, spouseSavingsRate: 0, ssBenefit: 40000, spouseSS: 40000, ssClaimAge: 70, spouseClaimAge: 70,
    pension: 120000, pensionStartAge: 70, enablePensionCOLA: true, userPreTax: 0, spousePreTax: 0, userRoth: 2000000, taxable: 0, spending: 60000, healthcare65: 0, mortgagePayment: 0, propertyTax: 0 };
  const run = (p) => calm(p, { survivorWho: 'spouse', survivorAge: 80, survivorSpending: 1, survivorPension: 0.5 }).log;
  const l = run(q), low = run({ ...q, pension: 0 });      // the same bills with an income too small for any surcharge
  const extra = (a) => { const y = l.find(x => x.age === a); return (y.spending - low.find(x => x.age === a).spending) / y.inflation; };
  near(extra(79), 0, 1, 'both alive'); near(extra(80), 0, 1, 'first year alone: income from two years ago was joint'); near(extra(81), 0, 1, 'second year alone');
  assert.ok(extra(82) > 1000, 'then the single line applies: ' + extra(82));
});
test('V20.3 review: higher future taxes use one law throughout', () => {
  const T = (o, g, old, extra) => E.calculateYearIncomeTax(o, g, 0, { filingStatus: 'MFJ', bracketMult: 1, age65Count: 0, calendarYear: 2027, enableTCJASunset: old, stateTaxRate: 0, ...extra }).tax;
  // $60,000 plus $80,000 of gains, old law: 60,000 - 28,174.58 = 31,825.42 of ordinary income, 2,519.84 + 15% x 6,627.03 = 3,513.89.
  // The gains stack on it: the 0% line less 31,825.42 is free, the rest is taxed at 15%.
  const free = +read('engine.js').match(/const CAP_GAINS_0_MFJ = (\d+)/)[1];
  near(T(60000, 80000, true), 3513.89 + (80000 - (free - 31825.42)) * 0.15, 0.05, 'ordinary plus gains');
  assert.ok(T(90000, 0, true, { age65Count: 2 }) - T(90000, 0, true, { age65Count: 2, calendarYear: 2030 }) === 0, 'no 2025-law senior deduction under the old law');
  assert.ok(T(90000, 0, false, { age65Count: 2 }) < T(90000, 0, false, { age65Count: 2, calendarYear: 2030 }), 'today\u2019s law has it through 2028');
});
test('V20.3 review: the current-job warning leaves out money a retired partner could have used', () => {
  const q = { currentAge: 57, retireAge: 62, spouseAge: 57, spouseRetireAge: 58, salary: 60000, spouseSalary: 0, savingsRate: 0, userPreTax: 600000, userRoth: 0, spouseRoth: 0, taxable: 0, spending: 90000, numPaths: 300 };
  assert.equal(ME.compute(norm({ ...D, ...q, spousePreTax: 900000 })).jobDraw, null); assert.ok(ME.compute(norm({ ...D, ...q, spousePreTax: 0 })).jobDraw);
});
test('V20.3 review: "All together" never includes a wait that costs points', () => {
  const { r, U } = rng(12);
  for (let i = 0; i < 12; i++) {
    const m = norm({ ...D, numPaths: 400, currentAge: U(58, 64), spouseAge: U(52, 64), retireAge: 65, spouseRetireAge: 65, userPreTax: U(100, 500) * 1000, spending: U(50, 90) * 1000, ssBenefit: U(24, 44) * 1000, spouseSS: U(0, 20) * 1000 });
    const x = ME.computeMoves(m, { includeCombined: true }); if (!x.combined) continue;
    const s = x.moves.find(v => v.id === 'ss'), noWait = ME.computeMoves({ ...m, ssClaimAge: m.ssClaimAge }, { includeCombined: true });
    if (s && s.delta < 0) assert.ok(x.combined.rate >= Math.max(...x.moves.filter(v => v.id !== 'ss').map(v => v.rate)) - 1, `#${i}`);
    assert.equal(noWait.combined.rate, x.combined.rate);
  }
});
test('V20.3 review: no saved plan changes score without a note', () => {
  // $0 of pre-tax savings today, but pre-tax contributions, and work past 75.
  const q = { ...OLD, hasPartner: false, currentAge: 58, retireAge: 80, endAge: 95, userPreTax: 0, userRoth: 0, taxable: 20000, salary: 90000, savingsRate: 20, employerContributionRate: 5, spending: 62000, ssBenefit: 26000, ssClaimAge: 70 };
  assert.deepEqual(PR.whatChanged(q, ME), ['withdrawals']);
  assert.deepEqual(PR.whatChanged({ ...q, savingsDest: 'roth', employerContributionDest: 'roth' }, ME), [], 'nothing pre-tax, nothing changes');
  assert.deepEqual(PR.whatChanged({ ...q, savingsRate: 0, employerContributionRate: 0 }, ME), []);
});
test('V20.3 review: income that lasted to the plan\u2019s end is questioned once the plan runs longer', () => {
  const p = { ...D, currentAge: 66, retireAge: 68, spouseAge: 54, spouseRetireAge: 62, healthcare: 9000, enablePartTime: true, partTimeType: 'other', partTimeIncome: 30000, partTimeStartAge: 68, partTimeEndAge: 92 };
  const ids = (x) => PR.findConflicts(norm({ ...p, ...x })).map(c => c.id);
  // Your own goes on by itself, whether it was entered to 92 or 91 (the last year the old plan counted).
  const last = (x) => { const l = calm({ ...p, ...x }).log; return l.filter(y => y.partTimeIncome > 0).at(-1).age; };
  assert.equal(last({}), 103); assert.equal(last({ partTimeEndAge: 91 }), 103); for (const typed of [85, 95, 98, 102]) assert.equal(last({ partTimeEndAge: typed }), typed, 'a fixed end is kept: ' + typed); assert.equal(last({ partTimeEndAge: 104 }), 103); assert.equal(last({ partTimeType: 'work' }), 92);
  assert.equal(last({ coverPartner: false }), 91, 'a plan that ends at 92 is unchanged');
  assert.match(UI.cvLifelongHint(norm(p)), /goes on to the end of the plan, when you\u2019re 104/); assert.equal(UI.cvLifelongHint(norm({ ...p, coverPartner: false })), null);
  // A partner's, entered to 80 (their age where the plan used to end), gets a note.
  const s = { enablePartTime: false, spouseEnablePartTime: true, spousePartTimeType: 'other', spousePartTimeIncome: 30000, spousePartTimeStartAge: 62 };
  for (const [end, want] of [[80, ['spouseIncomeStopsShort']], [79, ['spouseIncomeStopsShort']], [92, []], [75, []]]) assert.deepEqual(ids({ ...s, spousePartTimeEndAge: end }), want, `to ${end}`);
  assert.deepEqual(ids({ ...s, spousePartTimeEndAge: 80, coverPartner: false }), []); assert.deepEqual(ids({}), []);
  // The "if you died" run follows the partner to 92, and half of the income goes with them.
  const m = norm({ ...D, ...p, coverPartner: false }), c = ME.survivorCases(m)[0], log = A.simulatePath(Object.assign(A.mapToReal(m, 1), { stockVol: 0, bondVol: 0, endAge: c.endAge, survivorWho: 'user', survivorAge: 80, survivorSpending: 0.8, survivorPension: 0.5 }), 0).log;
  near(log.at(-1).partTimeIncome / log.at(-1).inflation, 15000, 0.01, 'still paid when the partner is 91');
});
test('V20.3 review: a partner added later starts out as an example', () => {
  const single = { ...D, hasPartner: false, currentAge: 58, userPreTax: 310000, spending: 32000 }, both = { ...single, hasPartner: true };
  const t = PR.touch(null, single, both, D);
  assert.deepEqual(PR.examplesLeft(both, t, D).map(e => e.key), ['spouseAge', 'spouseRetireAge', 'spousePreTax', 'spouseRoth', 'spouseSalary', 'spouseSavingsRate', 'spouseSS']);
  assert.equal(PR.touch(null, single, { ...single, spending: 40000 }, D), null, 'an ordinary edit starts nothing');
  assert.equal(PR.touch(null, { ...single, spouseAge: 60, spouseRetireAge: 66, spousePreTax: 1, spouseRoth: 1, spouseSalary: 1, spouseSavingsRate: 1, spouseSS: 1 }, { ...both, spouseAge: 60, spouseRetireAge: 66, spousePreTax: 1, spouseRoth: 1, spouseSalary: 1, spouseSavingsRate: 1, spouseSS: 1 }, D).length, 18, 'their own numbers from before: nothing is marked');
  assert.deepEqual(PR.examplesLeft({ ...single, housingType: 'rent' }, PR.touch(null, single, { ...single, housingType: 'rent' }, D), D).map(e => e.key), ['monthlyRent']);
  assert.equal(PR.examplesLeft({ ...D, spending: 70000 }, PR.touch(null, D, { ...D, spending: 70000 }, D), D).length, 17, 'editing the sample itself');
  assert.ok(!PR.examplesLeft({ ...both, spouseSalary: 0 }, ['spouseSalary'], D).some(e => e.key === 'spouseSavingsRate'), 'no pay: the rate can\u2019t matter');
});
test('V20.3 review: ages past the plan-to age come with the partner\u2019s', () => {
  const p = norm({ ...D, currentAge: 63, spouseAge: 51, retireAge: 65, spouseRetireAge: 53 });
  assert.equal(UI.cvAgeBoth(101, p), '101, when your partner is 89'); assert.equal(UI.cvAgeBoth(92, p), '92'); assert.equal(UI.cvAgeBoth(101, { ...p, hasPartner: false }), '101');
});
test('V20.3 review: nobody is held on a page for a box that is gone, and a held box is shown', () => {
  let shown = 0; NE.noteRejection({ isConnected: false }); assert.equal(NE.takeRejection(), false);
  NE.noteRejection({ isConnected: true, scrollIntoView: () => { shown++; } }); assert.equal(NE.takeRejection(), true); assert.equal(shown, 1); assert.equal(NE.takeRejection(), false);
});
