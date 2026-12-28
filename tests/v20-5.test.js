// tests/v20-5.test.js -- V20.5: a health cost for each person, from the plan that covers them.
// Expected dollars are worked out by hand in the comments from the official 2027 prices, never read from the app.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { loadAdapter } = require('./audit-helpers.js');
const PR = require('../cover-app/plan-refresh.js');
const { loadBuilders } = require('./ui-builders-helper.js');
const A = loadAdapter(), ME = A.engine, D = A.DEFAULTS, B = loadBuilders(ME), UI = B.window;
UI.PlanRefresh = PR;
const read = (...p) => fs.readFileSync(path.join(__dirname, '..', ...p), 'utf8');
const plain = (o) => JSON.parse(JSON.stringify(o)), norm = (p) => A.normalizeParams({ ...D, ...p }).params;
const near = (got, want, tol, msg) => assert.ok(Math.abs(got - want) <= tol, `${msg}: got ${got}, want ${want}`);
const answer = (p, who, you, partner) => A.normalizeParams(ME.healthAnswer(norm(p), who, [you || null, partner || null])).params;
// Each stretch of years as "from-to amount".
const spans = (part) => (part ? part.phases.map(f => `${f.from}-${f.to} ${f.amount}`) : null);
const costs = (p) => { const c = ME.healthCosts(p); return plain({ you: [spans(c.you.before), spans(c.you.after)], partner: c.partner && [spans(c.partner.before), spans(c.partner.after)] }); };
const EARLY = { retireAge: 60, spouseRetireAge: 60 };                    // the sample couple, 55 and 53, plan to 92

// Prices, from the sources: Medicare Part B 209.40 x 12 = 2,513. Typical bills 900.
// TRS-Care 2027: teacher under 65 $200 alone, $689 with a spouse; from 65 $50 and $230. The spouse's part: 489 and 180 a month.
test('V20.5 prices: the table is the official 2027 figures', () => {
  const H = ME.HEALTH;
  assert.equal(H.teacher, 200 * 12); assert.equal(H.teacherSpouse, (689 - 200) * 12); assert.equal(H.teacher65, 50 * 12); assert.equal(H.teacherSpouse65, (230 - 50) * 12);
  assert.deepEqual(plain(H.poverty), [15960, 21640]); assert.equal(ME.healthHelpLimit(norm({})), 86560); assert.equal(ME.healthHelpLimit(norm({ hasPartner: false })), 63840);
  assert.equal(H.bills.typical, 900); assert.equal(H.advantage, 12 * 12); assert.equal(H.medigap, 2966 + 432);
  assert.equal(H.bills.typical + H.advantage + 2513 - ME.HEALTH65.typical, -43, 'the same typical cost V20.4 uses, before rounding');
});
test('V20.5 teacher: both prices follow the teacher\u2019s age, whoever is older', () => {
  // You are 55, your partner the teacher is 53, both stop at 60. When you're 60 and 61 they still work: their school plan, (1,348 - 499) x 12 + 900 = 11,088 (TRS-ActiveCare Primary 2026-27, San Antonio).
  // From 62 they're retired and under 65: 489 x 12 + 900 = 6,768. You turn 65 when they're 63: 5,868 + 2,513 + 900 = 9,281 until they
  // turn 65, then 2,160 + 2,513 + 900 = 5,573. The teacher: 2,400 + 900, then 600 + 2,513 + 900 = 4,013.
  assert.deepEqual(costs(answer(EARLY, 'partner', null, 'retiree')), { you: [['60-62 11100', '62-65 6800'], ['65-67 9300', '67-94 5600']], partner: [['60-65 3300'], ['65-92 4000']] });
  // The other way round: you are the older teacher. Your partner is 63 when you turn 65: 2,160 + 900 = 3,060 for two years.
  assert.deepEqual(costs(answer(EARLY, 'me', 'retiree')), { you: [['60-65 3300'], ['65-94 4000']], partner: [['60-63 6800', '63-65 3100'], ['65-92 5600']] });
});
test('V20.5 teacher still working: job plan first, and Medicare alone from 65 until the teacher retires', () => {
  // Same ages, but the teacher works to 67. You turn 65 when they're 63 and still teaching.
  const c = costs(answer({ retireAge: 60, spouseRetireAge: 67 }, 'partner', null, 'retiree'));
  assert.deepEqual(c.you, [['60-65 11100'], ['65-69 3600', '69-94 5600']]); assert.deepEqual(c.partner, [null, ['67-92 4000']]);
});
test('V20.5 military: TRICARE for both, then Medicare Part B with TRICARE For Life', () => {
  // 396 + 400 = 796; 2,513 + 400 = 2,913.
  const c = costs(answer(EARLY, 'me', 'military'));
  assert.deepEqual(c, { you: [['60-65 800'], ['65-94 2900']], partner: [['60-65 800'], ['65-92 2900']] });
});
// KFF 2027 benchmark 703 a month at 40, federal age curve 1.278 at 40, 2.714 at 60, 2.810, 2.873, 2.952, 3.000 at 64.
// At 60: 703 / 1.278 x 2.714 x 12 = 17,915 + 900 = 18,815. At 64: 703 / 1.278 x 3 x 12 = 19,803 + 900 = 20,703.
test('V20.5 buying your own: the price goes up with age', () => {
  const c = ME.healthCosts(answer(EARLY, 'buy')), f = c.you.before.phases[0];
  assert.deepEqual(plain(c.you.byYear.slice(0, 11)), [0, 0, 0, 0, 0, 18800, 19400, 19900, 20400, 20700, 3600]);   // 61: 18,549 + 900; 62: 18,965; 63: 19,486
  assert.deepEqual([f.first, f.last, f.amount], [18800, 20700, 19800]); assert.deepEqual(plain(c.buying), [0, 1]);
  assert.equal(ME.healthCosts(answer({ currentAge: 38, retireAge: 40, hasPartner: false }, 'sep', 'own')).you.byYear[2], 9300, '703 x 12 = 8,436 + 900');
});
test('V20.5 a job\u2019s plan lasts only while its owner works', () => {
  // Your partner works to 61, three years after you stop at 60 (they're 58): 3,600 + 900 for three years, then you buy at 63 and 64.
  const c = ME.healthCosts(answer({ retireAge: 60, spouseRetireAge: 61 }, 'partner', null, 'job'));
  assert.deepEqual(plain(c.you.before.phases.map(f => [f.from, f.to, f.kind, f.first, f.last])), [[60, 63, 'job', 4500, 4500], [63, 65, 'ended', 20400, 20700]]);
  assert.equal(c.partner.before.phases[0].kind, 'ended', 'their own ends when they stop');
  assert.deepEqual(costs(answer({ retireAge: 60, spouseRetireAge: 65 }, 'partner', null, 'job')).you[0], ['60-65 4500'], 'covers you all the way');
});
test('V20.5 not sure and not answered both count the full price, and only one of them is still a question', () => {
  const ask = norm({ ...EARLY, healthEach: true }), unsure = answer(EARLY, 'unsure'), buy = answer(EARLY, 'buy');
  for (const p of [ask, unsure]) assert.deepEqual(costs(p), costs(buy));
  assert.deepEqual(plain(ME.healthCosts(ask).open), [0, 1]); assert.deepEqual(plain(ME.healthCosts(unsure).open), []); assert.deepEqual(plain(ME.healthCosts(unsure).unsure), [0, 1]);
  assert.match(UI.cvHealthOpenText(ask).text, /cover you both until Medicare.*full price of buying a plan for both of you/); assert.equal(UI.cvHealthOpenText(buy), null); assert.equal(UI.cvHealthOpenText(norm(EARLY)), null, 'never on a plan that keeps its amounts');
  const half = answer({ retireAge: 60, spouseRetireAge: 65 }, 'me', 'military');                    // then the partner decides to stop at 62
  assert.deepEqual(plain(ME.healthCosts(A.normalizeParams({ ...half, spouseRetireAge: 62 }).params).open), [1]);
});
test('V20.5 a partner who is taken out of the plan can\u2019t be covering anyone', () => {
  const p = answer(EARLY, 'partner', null, 'military'), alone = A.normalizeParams({ ...p, hasPartner: false }).params;
  assert.equal(ME.healthCosts(alone).partner, null); assert.deepEqual(plain(ME.healthCosts(alone).open), [0]); assert.equal(ME.healthCosts(alone).you.before.phases[0].kind, 'guess');
  assert.deepEqual(costs(A.normalizeParams({ ...alone, hasPartner: true }).params), costs(p), 'and the answer is back when they are');
});
test('V20.5 health: less, typical and more; what high costs add', () => {
  const p = answer(EARLY, 'me', 'retiree');
  // 2,400 + 400 / 900 / 2,000; from 65: 3,113 + the same.
  for (const [lvl, before, after, add] of [['less', 2800, 3500, 1600], ['typical', 3300, 4000, 1100], ['more', 4400, 5100, 2500]]) {
    const c = ME.healthCosts(A.normalizeParams({ ...p, healthLevel: lvl }).params).you; assert.deepEqual([c.before.average, c.after.average, c.add.after], [before, after, add], lvl);
  }
  assert.equal(ME.healthCosts(answer(EARLY, 'me', 'military')).you.add.after, 500, 'TRICARE: 900 - 400');
});
test('V20.5 from 65: any plan can be picked, and a number of your own wins', () => {
  const p = norm({ healthEach: true }), at = (x) => ME.healthCosts(A.normalizeParams({ ...p, ...x }).params).you.after.average;
  assert.equal(at({}), 3600); assert.equal(at({ health65Plan: 'medigap' }), 6800); assert.equal(at({ health65Plan: 'military' }), 2900); assert.equal(at({ health65Plan: 'retiree' }), 4000);
  // Both work to 65 and your partner is two years younger: Medicare alone for two years, then 5,600.
  assert.deepEqual(costs(A.normalizeParams({ ...p, health65Plan: 'partner' }).params).you[1], ['65-67 3600', '67-94 5600']);
  assert.equal(at({ healthFrom65: 7250 }), 7250); assert.equal(at({ healthFrom65: 0 }), 0, '$0 is an amount, not "no answer"');
});
// IRS Rev. Proc. 2026-26. $60,000 for two = 2.7726 poverty lines: 8.66% + (10.22 - 8.66) x (0.2726 / 0.5) = 9.5107%, $5,706 for the household.
test('V20.5 help: only when an income is entered, shared by the household, and gone one dollar over the limit', () => {
  const buy = answer(EARLY, 'buy'), y = (inc, i) => ME.healthCosts(A.normalizeParams({ ...buy, healthIncome: inc }).params)[i ? 'partner' : 'you'].byYear;
  assert.equal(buy.healthIncome, null, 'never by default');
  assert.equal(y(60000)[5], 6600, 'at 60 only you buy: 5,706 + 900'); assert.equal(y(60000)[7] + y(60000, 1)[7], 7500, 'then both do: 5,706 + 1,800, however it is split');
  // $86,560 is exactly four times the line: 10.22% = 8,846. One dollar more is the full price.
  assert.equal(y(86560)[5], 9700); assert.equal(y(86561)[5], 18800); assert.equal(y(21639)[5], 18800, 'under the poverty line there is none');
  assert.equal(y(21640)[5], 1400, '2.15% = 465, + 900');
  assert.deepEqual(plain(ME.healthCosts(A.normalizeParams({ ...answer(EARLY, 'me', 'military'), healthIncome: 40000 }).params).you.byYear), plain(ME.healthCosts(answer(EARLY, 'me', 'military')).you.byYear), 'only on a plan you buy');
});

// ---- The math ------------------------------------------------------------------------------------------
test('V20.5 engine: each year charges each person their own amount, grown at health inflation', () => {
  const p = A.normalizeParams({ ...answer({ ...EARLY, spending: 50000 }, 'partner', null, 'retiree'), userRoth: 5000000, healthcareInflation: 5 }).params;
  const run = (real) => A.simulatePath(Object.assign(real, { stockVol: 0, bondVol: 0 }), 0).log, log = run(A.mapToReal(p, 1)), none = run(Object.assign(A.mapToReal(p, 1), { healthByYear: [0], spouseHealthByYear: [0] }));
  // Year by year: you 60, 61 (11,100), 62 (6,800, partner 60 joins at 3,300), 65 (9,300 + 3,300), 67 (5,600 + 4,000).
  for (const [age, want] of [[59, 0], [60, 11100], [61, 11100], [62, 6800 + 3300], [64, 6800 + 3300], [65, 9300 + 3300], [66, 9300 + 3300], [67, 5600 + 4000], [90, 5600 + 4000]]) {
    const i = log.findIndex(y => y.age === age); near(log[i].spending - none[i].spending, want * Math.pow(1.05, i), 0.01, `age ${age}`);
  }
});
test('V20.5 engine: without the lists nothing changes, and equal lists are the two amounts', () => {
  const m = norm({ ...EARLY, healthcare: 8000, healthcare65: 5000, numPaths: 500 }), flat = A.mapToReal(m, 500);
  assert.equal(flat.healthByYear, null); assert.equal(flat.spouseHealthByYear, null);
  const list = (age) => Array.from({ length: 95 }, (_, i) => (age + i < 65 ? 8000 : 5000));
  assert.deepEqual(plain(A.simulatePath({ ...A.mapToReal(m, 500), _solverDeterministic: true, _solverSeedBase: 7, healthByYear: list(55), spouseHealthByYear: list(53) }, 3)), plain(A.simulatePath({ ...A.mapToReal(m, 500), _solverDeterministic: true, _solverSeedBase: 7 }, 3)));
});
test('V20.5 engine: a later retirement is priced again, so moves and Try Changes never use a stale cost', () => {
  const p = answer(EARLY, 'buy'), c = (ra) => A.mapToReal(A.normalizeParams({ ...p, retireAge: ra }).params, 1).healthByYear;
  assert.equal(c(60)[5], 18800); assert.equal(c(62)[5], 0); assert.equal(c(62)[7], 19900); assert.equal(c(65)[10], 3600);
});
test('V20.5 what if: high costs are a separate run and never move the score', async () => {
  const m = A.normalizeParams({ ...answer({ ...EARLY, spending: 60000 }, 'partner', null, 'retiree'), numPaths: 500 }).params, b = ME.compute(m);
  const r = await new Promise(res => ME.extrasAsync(m, b, x => { if (!x.partial) res({ ...b, ...x }); }));
  const c = ME.healthCosts(m), real = A.mapToReal(m, 500);
  for (const [k, side] of [['healthByYear', c.you], ['spouseHealthByYear', c.partner]]) real[k] = side.byYear.map(v => (v ? v + 1100 : 0));       // typical 900 -> 2,000
  assert.equal(r.whatIf.health.exact, A.successExactOf(A.runPaths(real), 0)); assert.ok(r.whatIf.health.exact < b.successExact); assert.equal(r.successRate, b.successRate);
  const row = UI.cvWhatIfRows(r).find(x => x.key === 'health'); assert.equal(row.value, String(r.whatIf.health.rate)); assert.match(row.body, /^Each of you pays \$1,100 more every year/);
});

// ---- Saved plans ---------------------------------------------------------------------------------------
const fixtures = fs.readdirSync(path.join(__dirname, 'fixtures', 'audit-v19.22')).map(f => JSON.parse(read('tests', 'fixtures', 'audit-v19.22', f)).params);
test('V20.5 saved plans: a plan without the new settings keeps its two amounts', () => {
  for (const raw of fixtures) {
    const p = A.normalizeParams(raw).params, real = A.mapToReal(p, 1);
    assert.equal(p.healthEach, false); assert.equal(real.healthByYear, null); assert.equal(real.healthcarePre65, p.healthcare); assert.equal(real.healthcare65, p.healthcare65);
    if (raw.healthcare65 > 0) assert.equal(p.healthcare65, raw.healthcare65); assert.equal(p.healthcare, raw.healthcare);
  }
  const v204 = plain(D); for (const k of ME.HEALTH_KEYS) delete v204[k];
  assert.deepEqual(plain(A.normalizeParams(v204).params), plain(D), 'the untouched V20.4 sample is still the sample');
  assert.deepEqual(plain(PR.readStoredPlan(JSON.stringify(v204), ME.SAMPLE_MARK, ME)), plain(D)); assert.equal(PR.checkPlanFile({ ...v204, spending: 60000 }, D).missing.length, 0, 'and an older file is complete');
});
test('V20.5 saved plans: giving each person a cost of their own starts from the same amounts', () => {
  for (const [pre, post] of [[8000, 3600], [8000, 6800], [12000, 2513], [0, 0], [9000, 5000]]) for (const ages of [EARLY, {}, { retireAge: 60, spouseRetireAge: 67 }]) {
    const p = norm({ ...ages, healthcare: pre, healthcare65: post }), s = A.normalizeParams(ME.healthSplit(p)).params, c = ME.healthCosts(s), flat = ME.healthCosts(p);
    assert.equal(s.healthEach, true); assert.deepEqual(plain(c.you.byYear), plain(flat.you.byYear), `${pre}/${post}`); assert.deepEqual(plain(c.partner.byYear), plain(flat.partner.byYear));
    assert.deepEqual([s.healthcare65, s.healthcare], [post, ages.retireAge ? pre : p.healthcare]);
  }
});
test('V20.5 normalizing twice changes nothing, whatever the health settings', () => {
  const pick = (a, n) => a[n % a.length], kinds = ['ask', 'military', 'retiree', 'job', 'partner', 'own', 'unsure'], after = ['auto', 'advantage', 'medigap', 'military', 'retiree', 'partner'];
  for (let n = 0; n < 1500; n++) {
    const p = { ...D, healthEach: n % 5 !== 0, hasPartner: n % 7 !== 0, currentAge: 40 + n % 40, retireAge: 50 + n % 27, spouseAge: 38 + n % 33, spouseRetireAge: 52 + n % 19, endAge: 88 + n % 20, healthPlan: pick(kinds, n), spouseHealthPlan: pick(kinds, n >> 3),
      health65Plan: pick(after, n >> 1), spouseHealth65Plan: pick(after, n >> 2), healthLevel: pick(['less', 'typical', 'more'], n), healthBefore: n % 4 ? null : n * 7, healthFrom65: n % 6 ? null : n * 3, healthIncome: n % 3 ? null : n * 90 };
    const once = A.normalizeParams(p).params; assert.equal(JSON.stringify(A.normalizeParams(once).params), JSON.stringify(once));
    const real = A.mapToReal(once, 1);
    for (const k of ['healthByYear', 'spouseHealthByYear']) if (real[k]) { assert.equal(real[k].length, 95); assert.ok(real[k].every(v => Number.isFinite(v) && v >= 0 && v <= 70000), JSON.stringify(p)); }
    assert.ok(once.currentAge + 95 > ME.planEndAge(once) + 1, 'the list reaches the end of any plan');
  }
  const bad = A.normalizeParams({ ...D, healthEach: 'x', healthPlan: 'pirate', healthBefore: 'abc', healthFrom65: -5, spouseHealthFrom65: 1e9, healthIncome: '' }).params;
  assert.deepEqual([bad.healthEach, bad.healthPlan, bad.healthBefore, bad.healthFrom65, bad.spouseHealthFrom65, bad.healthIncome], [false, 'ask', null, 0, 60000, null]);
});
test('V20.5 rollback: the two old amounts follow the averages, so V20.4 opens the plan close to where it was', () => {
  const p = answer(EARLY, 'partner', null, 'retiree');
  // Before 65: you (11,100 x 2 + 6,800 x 3) / 5 = 8,520, partner 3,300, average 5,910. From 65 the plan has 29 years for you: (9,300 x 2 + 5,600 x 27) / 29 = 5,855; partner 4,000.
  assert.deepEqual([p.healthcare, p.healthcare65], [5910, 4928]);
  assert.equal(answer({}, 'buy').healthcare, D.healthcare, 'nobody stops early: untouched');
});
test('V20.5 files: an answered plan comes back exactly, and an older app\u2019s file still opens', () => {
  const p = A.normalizeParams({ ...answer({ ...EARLY, spending: 60000 }, 'sep', 'own', 'retiree'), healthIncome: 50000, spouseHealthFrom65: 4100 }).params, io = UI.CompassIO;
  const back = io.parsePlan(io.buildPlanJSON(p)); io._justLoaded = false;
  assert.equal(back.ok, true); assert.deepEqual(plain(back.params), plain(p));
});

// ---- The questions -------------------------------------------------------------------------------------
test('V20.5 questions: every answer is read back as it was given', () => {
  const K = ['military', 'retiree', 'job'], shapes = [EARLY, { retireAge: 60, spouseRetireAge: 65 }, { retireAge: 65, spouseRetireAge: 60 }];
  for (const s of shapes) for (const who of ['me', 'partner']) for (const k of K) { const q = answer(s, who, who === 'me' ? k : null, who === 'partner' ? k : null), a = ME.healthAsked(q); assert.equal(a.who, who); assert.equal(a.kinds[who === 'me' ? 0 : 1], k); assert.equal(ME.healthCosts(q).open.length, 0); }
  for (const s of shapes) for (const who of ['buy', 'unsure']) assert.equal(ME.healthAsked(answer(s, who)).who, who);
  assert.deepEqual(plain(ME.healthAsked(answer(EARLY, 'sep', 'own', 'retiree'))), { who: 'sep', kinds: ['own', 'retiree'] });
  assert.deepEqual(plain(ME.healthAsked(answer({ ...EARLY, hasPartner: false }, 'sep', 'military'))).who, 'sep');
  assert.equal(ME.healthAsked(norm(EARLY)), null); assert.equal(ME.healthAsked(norm({})), null, 'nobody stops before 65: nothing to ask');
});
test('V20.5 questions: changing an answer keeps your own numbers unless their plan changed', () => {
  const p = A.normalizeParams({ ...answer(EARLY, 'sep', 'own', 'retiree'), healthBefore: 9000, healthFrom65: 7000, spouseHealthBefore: 4000, spouseHealthFrom65: 4500, healthIncome: 50000 }).params;
  const q = A.normalizeParams(ME.healthAnswer(p, 'sep', ['military', 'retiree'])).params;
  assert.deepEqual([q.healthBefore, q.healthFrom65, q.spouseHealthBefore, q.spouseHealthFrom65, q.healthIncome], [null, null, 4000, 4500, null]);
  const r = A.normalizeParams(ME.healthAnswer(p, 'sep', ['unsure', 'retiree'])).params; assert.deepEqual([r.healthBefore, r.healthFrom65], [null, 7000], 'Medicare Advantage either way: that number still fits');
  // The two amounts of an older plan make way, but Medigap chosen there is kept where it still makes sense.
  const old = norm({ ...EARLY, healthcare: 12000, healthcare65: 6800 });
  assert.equal(A.normalizeParams(ME.healthAnswer(old, 'buy', [null, null])).params.healthcare65, 6800); assert.equal(ME.healthCosts(A.normalizeParams(ME.healthAnswer(old, 'me', ['military', null])).params).you.after.average, 2900);
});
test('V20.5 new plans: asked as soon as someone types an early age, never given $8,000', () => {
  const edit = (prev, patch) => A.normalizeParams(ME.healthForNew(prev, { ...prev, ...patch })).params;
  const a = edit(D, { currentAge: 57 }); assert.equal(a.healthEach, true); assert.equal(ME.compute({ ...a, numPaths: 500 }).successExact, ME.compute({ ...D, currentAge: 57, numPaths: 500 }).successExact, 'a switch nobody can feel');
  const b = edit(D, { retireAge: 60 }); assert.deepEqual(plain(ME.healthCosts(b).open), [0]); assert.equal(ME.healthCosts(b).you.before.average, 19840);
  assert.deepEqual(plain(edit(a, { currentAge: D.currentAge })), plain(D), 'edited back to the sample, it is the sample');
  assert.equal(edit(D, { healthcare65: 5000 }).healthFrom65, 5000, 'an amount typed in the box is kept'); assert.equal(edit(D, { healthcare65: 6800 }).health65Plan, 'medigap');
  const flat = norm({ retireAge: 60, spending: 60000 }); assert.equal(edit(flat, { retireAge: 61 }).healthEach, false, 'a plan already paying the $8,000 is left alone');
  const html = read('index.html'); assert.match(html, /if \(same && !back && \(touchedRef\.current \|\| !isOwnPlan\(prev\)\) && window\.MockEngine\.healthForNew\)/); assert.match(html, /isNew: !own \|\| !!touched/);
  assert.match(read('cover-app', 'compass-cover.jsx'), /fresh && window\.MockEngine\.healthNewBase \?/, 'Try Changes starts from the same plan');
});
test('V20.5 Results: the old example before 65 is pointed out once, only where someone pays it', () => {
  const ids = (p) => PR.findConflicts(norm(p)).map(c => c.id).filter(x => /health/i.test(x));
  assert.equal(PR.OLD_HEALTH, D.healthcare); assert.deepEqual(ids({}), []); assert.deepEqual(ids({ retireAge: 60 }), ['healthOld']); assert.deepEqual(ids({ spouseRetireAge: 60 }), ['healthOld']); assert.deepEqual(ids({ spouseRetireAge: 60, hasPartner: false }), []);
  assert.deepEqual(ids({ retireAge: 60, healthcare: 9000 }), []); assert.deepEqual(plain(PR.openConflicts(norm({ retireAge: 60 }), { healthcare: 8000 }).map(c => c.id)), []);
  assert.deepEqual(PR.findConflicts(answer(EARLY, 'buy')), [], 'and never once answered');
});
test('V20.5 Results: the costs shown are the costs counted', () => {
  const p = answer(EARLY, 'partner', null, 'retiree');
  assert.deepEqual(plain(UI.cvHealthRows(p)), [{ who: 'You', late: true, list: [{ label: '60 to 62', amount: 11100, early: true }, { label: '62 to 65', amount: 6800, early: true }, { label: '65 to 67', amount: 9300, early: false }, { label: 'From 67', amount: 5600, early: false }] },
    { who: 'Your partner', late: false, list: [{ label: '60 to 65', amount: 3300, early: true }, { label: 'From 65', amount: 4000, early: false }] }]);
  assert.deepEqual(plain(UI.cvHealthRows(norm(EARLY))), []);
  for (const f of ['compass-cover.jsx', 'cover-mobile.jsx']) for (const c of ['CoverHealthCosts', 'CoverHealthOpenNote']) assert.ok(read('cover-app', f).includes('<' + (f[0] === 'c' && f[3] === 'p' ? '' : 'window.') + c) , f + c);
});

// ---- Found by the independent reviewers before release ----
test('V20.5 review: someone the plan ends for before they stop work is not asked, and nothing crashes', () => {
  const p = norm({ currentAge: 60, retireAge: 62, endAge: 80, spouseAge: 40, spouseRetireAge: 61, coverPartner: false });
  assert.deepEqual(plain(ME.healthCosts(p).early), [0]); const q = answer(p, 'me', 'job'); assert.equal(ME.healthCosts(q).partner.before, null);
  assert.equal(ME.healthAsked(q).who, 'me'); assert.equal(ME.compute({ ...q, numPaths: 500 }).numPaths, 500);
  assert.match(read('cover-app', 'retire-ui.jsx'), /before \|\| \{ phases: \[\] \}/); assert.match(read('cover-app', 'retire-ui.jsx'), /before \|\| \{ average: params\.healthcare \}/);
});
test('V20.5 review: "All together" counts the extra working years on a job\u2019s plan', () => {
  // Your partner is on your job's plan: two more years of your work are two more years at 4,500 for them instead of the full price.
  const p = norm({ ...answer({ currentAge: 54, retireAge: 58, spouseAge: 54, spouseRetireAge: 55 }, 'me', 'job'), salary: 30000, priorYearWages: 30000, savingsRate: 0, spending: 60000, userPreTax: 700000, userRoth: 100000, ssClaimAge: 70, spouseClaimAge: 70, numPaths: 1000 });
  assert.equal(ME.computeMoves(p, null, { includeCombined: true }).combined.rate, ME.compute(norm({ ...p, retireAge: 60, spending: 54000 })).successRate);
});
test('V20.5 review: answered alone, a partner added later is asked and counted at full price', () => {
  const p = answer({ retireAge: 60, hasPartner: false }, 'sep', 'own'), q = norm({ ...p, hasPartner: true, spouseRetireAge: 60 }), c = ME.healthCosts(q);
  assert.deepEqual(plain(c.open), [1]); assert.equal(c.partner.before.average, 19840); assert.equal(q.spouseHealthBefore, null);
});
test('V20.5 review: an amount someone confirmed stays theirs; asking for a cost each always works', () => {
  const p = norm({ spending: 60000 }), q = A.normalizeParams(ME.healthForNew(p, { ...p, retireAge: 60 }, 8000)).params;
  assert.equal(q.healthBefore, 8000); assert.equal(ME.healthCosts(q).you.before.average, 8000); assert.equal(ME.healthNewBase(p, 8000).healthBefore, 8000);
  assert.equal(A.normalizeParams(ME.healthForNew(p, { ...p, retireAge: 60 })).params.healthBefore, null, 'an example nobody confirmed is not theirs');
  assert.equal(ME.healthForNew(D, ME.healthSplit(D, true)).healthEach, true);
  assert.match(read('index.html'), /healthForNew\(prev, next, keptRef\.current\.healthcare\)/);
});
test('V20.5 review: put back means put back, and a damaged amount is no amount', () => {
  const flat = norm({ ...EARLY, healthLevel: 'more' }); assert.deepEqual(plain(ME.healthCosts(flat).you.add), { before: 1100, after: 1100 });
  for (const v of [false, true, [], {}, ' ', 'abc']) assert.equal(norm({ healthEach: true, healthBefore: v, healthIncome: v }).healthBefore, null, JSON.stringify(v));
  assert.equal(norm({ healthEach: true, healthBefore: 0 }).healthBefore, 0); assert.equal(norm({ healthEach: true, healthBefore: '5000' }).healthBefore, 5000);
});
test('V20.5 review: answers an older version dropped come back, and only then', () => {
  const p = answer(EARLY, 'partner', null, 'retiree'), kept = JSON.stringify(PR.healthAnswers(p, ME)), old = plain(p); ME.HEALTH_KEYS.forEach(k => delete old[k]);
  const open = (o, a) => plain(PR.readStoredPlan(JSON.stringify(o), ME.SAMPLE_MARK, ME, false, a));
  assert.deepEqual(open(old, kept), plain(p)); assert.deepEqual(open({ ...old, retireAge: 61 }, kept).healthPlan, 'partner', 'other edits made there are kept');
  assert.equal(open({ ...old, healthcare: 9000 }, kept).healthEach, false, 'an amount typed there wins'); assert.equal(open({ ...old, hasPartner: false }, kept).healthEach, false);
  assert.equal(open({ ...plain(p), healthPlan: 'own' }, kept).healthPlan, 'own', 'never over answers that are there');
  for (const bad of [null, '', '{', '5', '{"healthEach":true}']) assert.equal(open(old, bad).healthEach, false);
  const asked = norm({ ...EARLY, healthEach: true }), was = plain(asked); ME.HEALTH_KEYS.forEach(k => delete was[k]);
  assert.deepEqual(open(was, JSON.stringify(PR.healthAnswers(asked, ME))), plain(asked), 'a question still open stays open');
  assert.equal(PR.healthAnswers(norm(EARLY), ME), null); assert.equal(PR.healthAnswers(norm({ ...D, healthEach: true }), ME), null, 'nothing answered, nothing kept');
  const html = read('index.html');
  assert.match(html, /fromOtherTab\.current = theirs;/); assert.match(html, /const adopted = fromOtherTab\.current === params; fromOtherTab\.current = null;\n\s*if \(adopted\) return;/, 'a plan taken from another tab is never written back');
  assert.match(html, /storeOrDrop\(HEALTH_KEY, window\.PlanRefresh\.healthAnswers \? window\.PlanRefresh\.healthAnswers\(params, window\.MockEngine\) : null\)/, 'kept whenever the plan is'); assert.match(html, /readStoredPlan\([^\n]*, localStorage\.getItem\(HEALTH_KEY\), localStorage\.getItem\(LEFT_KEY\)\)/, 'and read with it');
  assert.equal(open({ ...old, currentAge: 58 }, kept).healthEach, false, 'another plan with the same amounts');
});
test('V20.5 review: help with the premium starts empty, and Results says when it is counted', () => {
  const ui = read('cover-app', 'retire-ui.jsx'); assert.match(ui, /set\(\{ healthIncome: 0 \}\)/);
  const p = answer(EARLY, 'buy'), at = (n) => norm({ ...p, healthIncome: n });
  assert.equal(ME.healthCosts(at(0)).you.before.average, ME.healthCosts(p).you.before.average, 'no income typed: the full price');
  for (const x of [p, at(0), at(90000)]) assert.match(UI.cvHealthNotes(x).join(' '), /^Buying a plan is counted at its full price\. There can be help at incomes up to \$86,560/);
  const card = ui.match(/const hcHelped = [^\n]*/)[0].replace('const hcHelped = ', 'return '), helped = new Function('window', card)({ MockEngine: ME });
  assert.deepEqual([p, at(0), at(21639), at(21640), at(86560), at(86561)].map(helped), [false, false, false, true, true, false], 'the card says help only when there is some');
  assert.match(UI.cvHealthNotes(at(60000))[0], /counts help .*\$60,000 a year.*Over \$86,560/);
  assert.match(UI.cvHealthNotes(answer(EARLY, 'partner', null, 'retiree'))[0], /^Your cost stays higher until your partner turns 65/);
});
test('V20.5 review: Try Changes says when an earlier age brings in the full price', () => {
  assert.equal(UI.cvHealthTryText(norm({ healthEach: true })), null); assert.match(UI.cvHealthTryText(norm({ healthEach: true, retireAge: 60 })), /^Counts about \$19,800 a year for health insurance/);
  assert.match(UI.cvHealthTryText(norm({ healthEach: true, ...EARLY })), /for each of you/); assert.equal(UI.cvHealthTryText(answer(EARLY, 'me', 'military')), null);
});
test('V20.5 review: the "costs run high" row says what each person is charged', () => {
  const row = (p) => UI.cvWhatIfRows({ params: norm(p) }).find(r => r.key === 'health').body;
  assert.match(row(answer(EARLY, 'me', 'military')), /^Each of you pays \$500 more/); assert.match(row({ ...answer(EARLY, 'me', 'military'), health65Plan: 'advantage' }), /up to \$1,100 more/);
  assert.match(row({ ...answer(EARLY, 'buy'), healthLevel: 'more' }), /1 in 10 people for you.*1 in 4 for your partner/);
});

// ---- Found by the second round of reviewers ----
test('V20.5 review 2: help is questioned when the plan itself makes too much income for it', () => {
  // $90,000 of spending from 401(k)s takes about that much income, over the 86,560 line, whatever was typed.
  const base = { currentAge: 57, spouseAge: 57, retireAge: 60, spouseRetireAge: 60, userPreTax: 2500000, spousePreTax: 500000, userRoth: 0, spouseRoth: 0, taxable: 0, numPaths: 500 };
  const at = (more) => ME.compute(norm({ ...answer({ ...base, ...more }, 'buy'), healthIncome: 60000 })), over = at({ spending: 90000 });
  assert.ok(over.helpPlan.typical > 90000 && over.helpPlan.typical < 140000, JSON.stringify(over.helpPlan)); assert.equal(over.helpPlan.over, over.helpPlan.years);
  assert.match(UI.cvHelpNote(over).text, /makes about \$1?\d\d,000 of taxable income.*Help ends above \$86,560, so the score is likely too high/);
  // From a taxable account 60% of what is sold is gain: 160,000 of spending is over 96,000 of income.
  const gains = at({ spending: 160000, userPreTax: 0, spousePreTax: 0, taxable: 4500000 }); assert.ok(gains.helpPlan.typical > 86560, JSON.stringify(gains.helpPlan)); assert.ok(UI.cvHelpNote(gains));
  // Your partner earns 120,000 for 2 of your 5 buying years, and little is drawn after that.
  const part = ME.compute(norm({ ...answer({ ...base, spending: 60000, spouseAge: 57, spouseRetireAge: 62, spouseSalary: 120000, spousePriorYearWages: 120000, spouseSavingsRate: 0, userPreTax: 0, spousePreTax: 0, userRoth: 3000000 }, 'sep', 'own', 'own'), healthIncome: 40000 }));
  assert.deepEqual([part.helpPlan.years, part.helpPlan.over], [5, 2]); assert.match(UI.cvHelpNote(part).text, /goes over the \$86,560 limit in 2 of those 5 years/);
  // The same spending from Roth money makes almost none, so there is nothing to question.
  assert.equal(UI.cvHelpNote(at({ spending: 60000, userPreTax: 0, spousePreTax: 0, userRoth: 3000000 })), null);
  assert.equal(ME.compute(norm({ ...answer({ ...base, spending: 90000 }, 'buy') })).helpPlan, null, 'no help counted, nothing to say'); assert.equal(ME.compute(norm({ ...EARLY, numPaths: 500 })).helpPlan, null);
  for (const f of ['compass-cover.jsx', 'cover-mobile.jsx']) assert.match(read('cover-app', f), /<(window\.)?CoverHelpNote results=\{results\}/);
});
test('V20.5 review 2: an amount confirmed for one plan never becomes the next plan\u2019s own', () => {
  const html = read('index.html'), i = html.indexOf('} else if (startingNew.current) {'); assert.ok(i > 0); assert.match(html.slice(i, i + 260), /keptRef\.current = \{\}; setKept\(\{\}\); storeOrDrop\(KEPT_KEY, null\);/);
  assert.equal(html.split('keptRef.current = {}; setKept({}); storeOrDrop(KEPT_KEY, null);').length, 3, 'nor a loaded one');
});
test('V20.5 review 2: Try Changes speaks up for an older plan too, and names the right people', () => {
  assert.match(UI.cvHealthTryText(norm({ retireAge: 59 })), /^Counts the \$8,000 a year already in your plan/); assert.equal(UI.cvHealthTryText(norm({ retireAge: 59 }), { healthcare: 8000 }), null); assert.equal(UI.cvHealthTryText(norm({})), null);
  assert.match(UI.cvHealthTryText(answer(EARLY, 'sep', 'military', null)), /a year for your partner for health/);
});
test('V20.5 review 2: the old notes still appear where they apply, and only there', () => {
  const ids = (p) => PR.findConflicts(norm(p)).map(c => c.id);
  assert.ok(ids(A.normalizeParams(ME.healthSplit(norm({ healthcare65: 2513 }), true)).params).includes('health65Old'), 'carried over as their own number, it is still only the Medicare premium');
  assert.ok(!ids({ ...answer(EARLY, 'me', 'military') }).includes('health65Old'));
  assert.ok(!ids({ currentAge: 70, retireAge: 71, endAge: 85, spouseAge: 40, spouseRetireAge: 60, coverPartner: false }).includes('healthOld'), 'the plan ends before they stop');
});
test('V20.5 review 2: the buttons and links do what they say', () => {
  const ui = read('cover-app', 'retire-ui.jsx'), cover = read('cover-app', 'compass-cover.jsx');
  assert.match(ui, /set\(\{ healthEach: false, healthcare: b\.healthcare, healthcare65: b\.healthcare65 \}\)/, 'Put them back'); assert.match(ui, /block: ask \|\| tall \? 'start' : 'center'/, 'a question starts at its heading (V20.6: and so does a tall box)');
  assert.match(cover, /n\.health && <div/); assert.match(cover, /plan\.keep\('healthcare', params\.healthcare\)/); assert.match(cover, /cvHealthTryText\(\{ \.\.\.params, \.\.\.sc \}, shell && shell\.kept\) && <div/);
  assert.match(ui, /data-ex="healthHelp"/); assert.match(cover, /cvGoHealth\(onFill, 'healthHelp'\)/);
  assert.match(read('index.html'), /if \(!same\) io\._healthBefore = null;/);
});
