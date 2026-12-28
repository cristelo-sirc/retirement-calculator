// tests/v20-13.test.js -- V20.13: the money runs out, simulations and percentages; entry help. No plan's score may move.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { loadAdapter } = require('./audit-helpers.js');
const { loadBuilders } = require('./ui-builders-helper.js');
const PR = require('../cover-app/plan-refresh.js');
const { ShortStart: S } = require('../cover-app/short-start.js');
const A = loadAdapter(), ME = A.engine, D = A.DEFAULTS, UI = loadBuilders(ME).window;
S.engine = ME; S.refresh = PR;
const read = (...p) => fs.readFileSync(path.join(__dirname, '..', ...p), 'utf8');
const norm = (p) => A.normalizeParams({ ...D, ...p }).params, plain = (x) => JSON.parse(JSON.stringify(x));
const near = (a, b, tol, why) => assert.ok(Math.abs(a - b) <= tol, `${why || ''} ${a} vs ${b}`);
const PLANS = [{}, { hasPartner: false, spending: 60000, userPreTax: 300000, taxable: 20000 }, { legacyGoal: 500000 }, { pension: 30000, spending: 110000 }, { spouseAge: 45 }, { hasPartner: false, ssBenefit: 0, spending: 70000 },
  { userPreTax: 5000000 }, { hasPartner: false, currentAge: 66, retireAge: 67, salary: 0, savingsRate: 0, userPreTax: 0, userRoth: 0, taxable: 0, ssBenefit: 20000, spending: 40000 }];

// ---- Results: the sentences ----------------------------------------------------------------------------------
test('V20.13: every share in the sentences is the score, or the share of the same runs by age', () => {
  let falls = 0;
  for (const o of PLANS) {
    const r = ME.compute(norm({ ...o, numPaths: 400 })), L = r.lasts, c = r.outcomeCounts, said = UI.cvDangerLine(r) || '', m = UI.cvMeaning(r);
    assert.equal(L.endCount, c.funded, 'the last birthday is the whole plan'); assert.equal(L.end, r.planEndAge);
    const pct = [...m.matchAll(/(\d+)%/g)].map(x => +x[1]); if (pct.length && !/under 1/.test(m)) assert.deepEqual(pct, [r.successRate], m);
    const at = said.match(/^At (\d+)(?:, when your partner is \d+)?, you still had enough money in (\d+)% of the simulations\. By (\d+)/);
    if (at) { falls++; assert.ok(+at[2] >= 90); assert.equal(+at[1], L.at90); assert.equal(+at[3], r.planEndAge); if (!r.goal && c.funded) assert.match(said, new RegExp(`down to ${r.successRate}%`)); }
    assert.doesNotMatch(m + said, /futures|of 100|expenses|unpaid/);
  }
  assert.ok(falls >= 4, String(falls));
});
test('V20.13: the share at an age counts by hand to the same figure', () => {
  const m = norm({ hasPartner: false, spending: 60000, userPreTax: 300000, taxable: 20000, numPaths: 300 }), r = ME.compute(m), L = r.lasts;
  assert.ok(L.at90 > L.from && L.at90 < L.end); assert.ok(L.first >= L.at90 - 15 && L.first < L.end);
  // A plan that stops at the age named scores the share named.
  const cut = ME.compute({ ...m, endAge: L.at90 }); assert.ok(Math.abs(cut.successRate - L.share90) <= 1, `${cut.successRate} vs ${L.share90}`);
});
test('V20.13: "the money runs out" is true: savings are gone in the first year a bill goes unpaid', () => {
  let seen = 0;
  for (const o of PLANS) { const r = ME.compute(norm({ ...o, numPaths: 200 })); for (const k of ['average', 'rough', 'strong']) { const v = r.yearTables[k]; if (v.firstShortfallAge == null) continue; seen++; const row = v.rows.find(x => x.age === v.firstShortfallAge); assert.ok(row.endBalance < 1, `${JSON.stringify(o)} ${k}: ${row.endBalance}`); } }
  assert.ok(seen >= 6, String(seen));
});
test('V20.13: what keeps coming, and how much of the bills it pays, by hand', () => {
  const r = ME.compute(norm({ hasPartner: false, spending: 60000, userPreTax: 300000, taxable: 20000, numPaths: 300 })), k = r.stillPaid, v = r.yearTables.average.firstShortfallAge != null ? r.yearTables.average : r.yearTables.rough, row = v.rows.find(x => x.age === k.age);
  assert.ok(v.firstShortfallAge != null); assert.equal(k.age, v.firstShortfallAge + 1); near(k.share, row.ss * 100 / (row.expenses + row.taxes + row.payrollTax), 0.51); assert.deepEqual(plain(k.bits), ['ss']);
  assert.match(UI.cvDangerLine(r), new RegExp(`Running out means your savings are gone\\. Social Security keeps coming\\. At ${k.age}, it pays about ${k.share}% of your bills\\.$`));
  const none = ME.compute(norm({ hasPartner: false, ssBenefit: 0, spending: 80000, numPaths: 200 })); assert.equal(none.stillPaid, null); assert.match(UI.cvDangerLine(none), /Running out means your savings are gone\.$/);
  const late = ME.compute(norm({ hasPartner: false, currentAge: 60, retireAge: 61, ssClaimAge: 70, userPreTax: 100000, userRoth: 0, taxable: 0, spending: 50000, numPaths: 200 })); assert.ok(late.stillPaid.later); assert.match(UI.cvDangerLine(late), /Social Security still comes\. At 70, it pays about \d+% of your bills\.$/);
});
test('V20.13: starting with no savings has words of its own', () => {
  const r = ME.compute(norm({ ...PLANS[7], numPaths: 200 })); assert.match(UI.cvDangerLine(r), /^You start retirement with no savings, so your income has to cover everything\. It falls short in every simulation/); assert.doesNotMatch(UI.cvDangerLine(r) + UI.cvMeaning(r), /savings are gone|money ran out/);
});
test('V20.13: a strong plan is not lectured, and a perfect one has nothing to add', () => {
  const r = ME.compute(norm({ hasPartner: false, spending: 40000, userPreTax: 900000, numPaths: 300 })); assert.equal(r.successRate, 100); assert.equal(UI.cvDangerLine(r), null); assert.match(UI.cvMeaning(r), / in every simulation\.$/);
});
test('V20.13: the bills are in today\u2019s dollars, every part by the same factor', () => {
  for (const o of PLANS) { const pc = ME.compute(norm({ ...o, numPaths: 100 })).paycheck, t = UI.cvInToday(pc), f = pc.neededToday / pc.needed;
    near(t.needed, pc.neededToday, 0.5); for (const k of ['ss', 'pension', 'portfolio', 'taxes', 'unpaid']) near(t[k] || 0, (pc[k] || 0) * f, 0.5, k); assert.equal(pc.needed > 0, true); assert.equal(UI.cvPaycheckFact(pc).label, 'Monthly bills'); }
  assert.deepEqual(plain(UI.cvInToday({})), {}); assert.deepEqual(plain(UI.cvInToday(null)), {});
});
test('V20.13: old words are gone from the pages', () => {
  for (const f of ['compass-cover.jsx', 'cover-mobile.jsx', 'two-scores.js', 'two-scores.jsx', 'phone-try.js', 'phone-try.jsx', 'retire-charts.jsx', 'short-start.jsx', 'short-start.js', 'cover-update.jsx']) {
    const src = read('cover-app', f).split('\n').filter(l => !/^\s*(\/\/|\{?\/\*|\*)/.test(l)).map(l => l.replace(/\s\/\/ .*$/, '')).join('\n');
    assert.doesNotMatch(src, /\/100[<"']|out of 100|of 100 simul|simulated future|[Mm]onthly paycheck|Your paycheck/, f);
  }
  const key = read('cover-app', 'compass-cover.jsx'); assert.match(key, /\['On Track', '90% and up'\], \['Tight', '80 to 89%'\], \['Shaky', '65 to 79%'\], \['At Risk', 'under 65%'\]/);
  for (const [n, w] of [[90, 'On Track'], [89.99, 'Tight'], [80, 'Tight'], [79.99, 'Shaky'], [65, 'Shaky'], [64.99, 'At Risk']]) assert.equal(A.verdictForRate(n).verdictWord, w, String(n));
});

test('V20.13: a partner still saving is the one case with something left, and the sentence leaves "gone" out', () => {
  const m = A.normalizeParams(JSON.parse(read('tests', 'fixtures', 'audit-v19.22', '01-staggered.json')).params).params, r = ME.compute({ ...m, numPaths: 200 });
  assert.equal(r.savingsLeft, true); assert.doesNotMatch(UI.cvDangerLine(r), /savings are gone/); assert.equal(ME.compute(norm({ numPaths: 100 })).savingsLeft, false);
});

test('V20.13 review: a job is never counted as Social Security, and nothing that hasn\u2019t started keeps coming', () => {
  const one = { hasPartner: false, userRoth: 0, taxable: 0, salary: 0, savingsRate: 0, numPaths: 100 };
  const job = ME.compute(norm({ ...one, currentAge: 60, retireAge: 61, ssBenefit: 12000, ssClaimAge: 62, userPreTax: 60000, spending: 40000, enablePartTime: true, partTimeIncome: 20000, partTimeStartAge: 61, partTimeEndAge: 70 }));
  const row = job.yearTables.average.rows.find(x => x.age === job.stillPaid.age); assert.ok(row.pensionOther > 15000); near(job.stillPaid.share, row.ss * 100 / (row.expenses + row.taxes + row.payrollTax), 0.51); assert.ok(job.stillPaid.share < 25);
  const wait = ME.compute(norm({ currentAge: 62, spouseAge: 50, retireAge: 63, ssClaimAge: 70, spouseRetireAge: 67, spouseSalary: 45000, salary: 0, savingsRate: 0, spouseSavingsRate: 0, userPreTax: 30000, userRoth: 0, taxable: 0, spousePreTax: 0, spouseRoth: 0, spending: 75000, ssBenefit: 20000, spouseSS: 0, numPaths: 100 }));
  assert.match(UI.cvDangerLine(wait), /Social Security still comes, from age 70\.$/);
});
test('V20.13 review: two shares at the same age say why they differ, and $0 savings never run out', () => {
  const r = ME.compute(norm({ legacyGoal: 500000, numPaths: 300 })); assert.notEqual(r.outcomeCounts.success, r.outcomeCounts.funded); assert.match(UI.cvDangerLine(r), /, before counting the \$500k you want left\./);
  const z = ME.compute(norm({ ...PLANS[7], numPaths: 100 })), o = UI.cvOutcomes(z); assert.doesNotMatch(z.verdictBlurb + o.riskLine + o.longevityLine, /money r[au]ns? out|money ran/i); assert.match(z.verdictBlurb, /^Your income doesn\u2019t cover every bill in too many simulations\./);
});
test('V20.13 review: an estimate stays marked in a plan begun in the chapters too, through a file', () => {
  const p = norm({ salary: 60000, spending: 50000 }), back = PR.touchedFromFile(['spouseSalary', 'u:ssBenefit'], p, D); assert.ok(back.includes('u:ssBenefit')); assert.ok(!back.includes('short'));
  assert.match(read('index.html'), /k === 'u:ssBenefit' \|\| k === 'u:spouseSS'/);
});

// ---- The suggestions all together --------------------------------------------------------------------------------
test('V20.13: all the suggestions together reach both layouts, one person and couples', () => {
  for (const f of ['compass-cover.jsx', 'cover-mobile.jsx']) { const src = read('cover-app', f); assert.match(src, /<window\.AllTogether params=\{params\} cards=\{moveCards\}/, f); assert.match(src, /useTwoScores\(params, window\.cvFirstOf\((?:base)?[rR]esults\), \{ all: true \}\)/, f); assert.match(src, /<window\.TwoMoves two=\{two\}[^>]* all \/>/, f); }
  assert.match(read('cover-app', 'short-start.jsx'), /X\.planOf\(params, cards\.reduce\(\(d, m\) => X\.add\(d, m, params\), \{\}\), shell\)/, 'the plan the try page would score');
});

// ---- Entry --------------------------------------------------------------------------------------------------------
test('V20.13 estimate: the parts Social Security publishes for 2027, and the engine\u2019s own top pay', () => {
  assert.deepEqual(plain(ME.SS_EST.bend), [1340, 8077]); assert.equal(ME.SS_EST.top, 192300); assert.ok(read('engine.js').includes('192300'), 'the same yearly figure as the payroll tax');
});
test('V20.13 estimate: within 3% of Social Security\u2019s Quick Calculator, on its 2026 figures', () => {
  const f26 = { ...ME.SS_EST, bend: [1286, 7749], top: 184500 }, e = (pay, age, stop) => ME.ssEstimate(norm({ hasPartner: false, salary: pay, currentAge: age, retireAge: stop }), 'user', f26).month;
  for (const [got, theirs] of [[e(75000, 50, 67), 2574], [e(75000, 50, 56), 2305], [e(250000, 38, 67), 4369], [e(35000, 61, 67), 1488]]) assert.ok(Math.abs(got / theirs - 1) < 0.03, `${got} vs ${theirs}`);
});
test('V20.13 estimate: only from real pay, and it says what it used', () => {
  const p = norm({ salary: 60000, currentAge: 40, retireAge: 60, spouseSalary: 0 }), e = ME.ssEstimate(p, 'user'); assert.equal(e.year, e.month * 12); assert.equal(e.pay, 60000); assert.equal(e.stop, 60); assert.equal(e.month % 10, 0);
  assert.equal(ME.ssEstimate(p, 'spouse'), null, 'no pay, no estimate'); assert.equal(ME.ssEstimate(norm({ jobNoSS: true }), 'user'), null); assert.equal(ME.ssEstimate(norm({ hasPartner: false }), 'spouse'), null);
  assert.ok(ME.ssEstimate({ ...p, retireAge: 67 }, 'user').month >= e.month, 'stopping sooner never pays more');
});
test('V20.13 estimate: it is never in a plan unless they ask, and it stays marked as one', () => {
  assert.ok(PR.UNSURE.includes('u:ssBenefit') && PR.UNSURE.includes('u:spouseSS')); assert.equal(D.ssBenefit, norm({}).ssBenefit);
  const jsx = read('cover-app', 'short-start.jsx'); assert.match(jsx, /is our rough estimate\./); assert.match(jsx, /Type the real one/);
});
test('V20.13: the total under spending is the plan\u2019s own yearly cost', () => {
  const rent = norm({ hasPartner: false, housingType: 'rent', monthlyRent: 1150, spending: 34800 }), t = S.spendTotal(rent); assert.equal(t.year, 48600); assert.equal(t.bits.reduce((x, b) => x + b[1], 0), 48600);
  for (const o of [{}, { mortgagePayment: 0, propertyTax: 5000 }, { housingType: 'rent', monthlyRent: 2000 }]) { const p = norm(o), x = S.spendTotal(p); if (x) near(x.bits.reduce((a, b) => a + b[1], 0), x.year, 1); }
});
test('V20.13: Next waits for pay, savings and Social Security, but never on a plan that has been on Results', () => {
  const all = [1, 4].flatMap(i => S.fields(i, norm({}), () => true)), must = all.filter(f => f.first).map(f => f.k).sort();
  assert.deepEqual(must, ['salary', 'savingsRate', 'spousePreTax', 'spouseRoth', 'spouseSS', 'spouseSalary', 'spouseSavingsRate', 'ssBenefit', 'taxable', 'userPreTax', 'userRoth']);
  const emp = all.filter(f => /mployerContributionRate/.test(f.k)); assert.equal(emp.length, 2); assert.ok(emp.every(f => !f.need), 'the employer box is optional');
  assert.match(read('cover-app', 'short-start.jsx'), /f\.need && !\(f\.first && resultsReady\)/);
});

// ---- No score moved --------------------------------------------------------------------------------------------
test('V20.13: no saved plan\u2019s score moved', () => {
  const was = JSON.parse(read('tests', 'fixtures', 'v20-12-scores.json')); let n = 0;
  for (const x of was.plans) { const r = ME.compute(norm({ ...x.plan, numPaths: 300 })), c = r.outcomeCounts; assert.deepEqual([c.success, c.funded, r.successRate, r.verdictWord, Math.round(r.medianLegacy)], x.was, JSON.stringify(x.plan)); n++; }
  assert.ok(n >= 40, String(n));
});
