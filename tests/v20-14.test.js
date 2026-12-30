// tests/v20-14.test.js -- V20.14: Results in one order, and one place to try changes, the same on a phone and a laptop. No plan's score may move.
// The promises: what a change scores is what Keep stores, nothing tried is a copy of the plan, a change goes when its plan does, the picture ends
// at the score, a list never jumps, and a browser holding an old file never shows half a page.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { loadAdapter } = require('./audit-helpers.js');
const T = require('../cover-app/two-scores.js'), X = require('../cover-app/plan-changes.js');
const A = loadAdapter(), ME = A.engine, D = A.DEFAULTS;
T.engine = ME; X.engine = ME; X.scores = T;
const read = (...p) => fs.readFileSync(path.join(__dirname, '..', ...p), 'utf8'), plain = (x) => JSON.parse(JSON.stringify(x));
const norm = (p) => A.normalizeParams({ ...D, ...p }).params;
const score = (p) => new Promise(r => ME.scoreAsync(p, x => r({ score: x.successRate, exact: x.successExact, verdict: x.verdict, word: x.verdictWord, lasts: x.lasts })));
const left = (p) => new Promise(r => ME.survivorAsync(p, r));
const home = { housingType: 'own', mortgagePayment: 0, paymentIncludes: 'ask', numPaths: 400, propertyTax: 7500 };
const ONE = norm({ ...home, hasPartner: false, currentAge: 58, retireAge: 66, userPreTax: 420000, userRoth: 40000, taxable: 40000, salary: 85000, spending: 42000, ssBenefit: 30000 });
const GAP = norm({ ...home, currentAge: 64, retireAge: 65, spouseAge: 51, spouseRetireAge: 52, userPreTax: 300000, userRoth: 0, spousePreTax: 0, spouseRoth: 0, taxable: 40000, salary: 95000, spouseSalary: 0, spouseSavingsRate: 0, spending: 32000, ssBenefit: 38000, ssClaimAge: 65, spouseSS: 0, spouseClaimAge: 67 });
const PENSION = norm({ ...home, currentAge: 62, retireAge: 64, spouseAge: 60, spouseRetireAge: 63, userPreTax: 160000, spousePreTax: 60000, spouseRoth: 20000, taxable: 50000, salary: 88000, spouseSalary: 42000, spending: 62000, ssBenefit: 24000, spouseSS: 13000, pension: 45000, pensionStartAge: 64 });
const POOR = norm({ ...home, hasPartner: false, currentAge: 58, retireAge: 62, userPreTax: 60000, userRoth: 0, taxable: 5000, salary: 50000, spending: 60000, ssBenefit: 18000 });
const RENT = norm({ ...ONE, housingType: 'rent', monthlyRent: 1500 }), PLANS = [ONE, GAP, PENSION, POOR, RENT];
const ideas = (p, easy) => X.LIST.map(l => [l.id, X.idea(l, p, easy)]).filter(x => x[1] !== null);
// Answers the way the pool does: null at first, known once worked out.
function pool() {
  const known = new Map(), key = (p, k) => k + JSON.stringify(p), asked = new Map();
  return { peek: (p, k = 'both') => known.get(key(p, k)) || null, ask: (p, k) => { if (!known.has(key(p, k))) asked.set(key(p, k), [p, k]); }, set: (p, k, v) => known.set(key(p, k), v),
    settle: async () => { const n = asked.size; for (const [k, [p, kind]] of asked) known.set(k, kind === 'left' ? await left(p) : await score(p)); asked.clear(); return n; } };
}
const settle = async (P, f) => { for (let i = 0; i < 6; i++) { const r = f(); if (!await P.settle()) return r; } throw Error('never settled'); };

// ---- A change --------------------------------------------------------------------------------------------------
test('V20.14: what a change scores is exactly the plan Keep stores', () => {
  for (const p of PLANS) for (const isNew of [false, true]) for (const easy of [false, true]) {
    const shell = { isNew, kept: {} }, all = ideas(p, easy), d = Object.fromEntries(all);
    for (const mix of [...all.map(x => ({ [x[0]]: x[1] })), d]) {
      let next = { ...p, ...X.toStore(p, mix) }; if (isNew) next = ME.healthForNew(p, next, undefined);      // index.html's setParams, line by line
      assert.deepEqual(plain(X.planOf(p, mix, shell)), plain(ME.normalizeParams(next).params), JSON.stringify(mix));
      assert.equal(ME.normalizeParams({ ...p, ...X.toStore(p, mix) }).notes.length, 0, 'nothing it suggests has to be corrected: ' + JSON.stringify(mix));
    }
  }
  assert.deepEqual(X.toStore(GAP, { stop: 67 }), { retireAge: 67, spouseRetireAge: 54 }, 'a partner with no pay stops when you do'); assert.deepEqual(X.toStore(PENSION, { stop: 66 }), { retireAge: 66 });
  assert.deepEqual(X.toStore(ONE, { part: 20000, stop: 68 }).partTimeStartAge, 68, 'part-time work follows the stop being tried, whichever came first');
});
test('V20.14: every amount the page can reach is one the plan can hold', () => {
  for (const p of PLANS) for (const l of X.LIST.filter(l => l.has(p))) for (const v of [l.min(p), l.max(p)]) {
    if (X.same(v, l.get(p))) continue; const q = X.planOf(p, { [l.id]: v }), got = l.id === 'part' ? (q.enablePartTime ? q.partTimeIncome : 0) : l.get(q); assert.ok(Math.abs(got - v) < 0.05, `${l.id} ${v} became ${got}`);
  }
});
test('V20.14: only real choices are offered', () => {
  const has = (p) => X.LIST.filter(l => l.has(p)).map(l => l.id);
  assert.ok(!has(ONE).some(id => /2$/.test(id))); assert.ok(!has(GAP).includes('stop2'), 'no pay, no date of their own'); assert.ok(!has(ONE).includes('rent')); assert.ok(has(RENT).includes('rent'));
  assert.ok(!has(norm({ ...ONE, currentAge: 68, retireAge: 70, ssClaimAge: 66 })).includes('ss'), 'Social Security already started'); assert.ok(!has(norm({ ...ONE, enablePartTime: true, partTimeIncome: 9000 })).includes('part'));
  assert.deepEqual(Object.fromEntries(ideas(ONE, false)).stop, 68); assert.deepEqual(Object.fromEntries(ideas(ONE, true)).stop, 65, 'a plan that holds up is asked about sooner');
  for (const p of PLANS) for (const [id, v] of ideas(p, false)) { const s = X.get(id).add(p, v); assert.doesNotMatch(s, /undefined|NaN|futures|paycheck/, s); assert.match(s, /^[A-Z]/); }
});

// ---- The record ------------------------------------------------------------------------------------------------
test('V20.14: what\u2019s tried survives an unrelated edit, and goes when its own number or the people change', () => {
  const kept = X.keep({ stop: 70, spend: 3000 }, ONE), now = (p) => plain(X.now(kept, p));
  assert.deepEqual(now(ONE), { stop: 70, spend: 3000 }); assert.deepEqual(now(norm({ ...ONE, userPreTax: 700000 })), { stop: 70, spend: 3000 });
  assert.deepEqual(now(norm({ ...ONE, retireAge: 64 })), { spend: 3000 }, 'they set that one themselves since'); assert.deepEqual(now(norm({ ...ONE, retireAge: 70 })), { spend: 3000 }, 'the plan has it now');
  assert.deepEqual(now(norm({ ...ONE, currentAge: 59 })), {}, 'another age'); assert.deepEqual(now(norm({ ...ONE, hasPartner: true })), {}, 'a second person');
  assert.deepEqual(plain(X.now(X.keep({ stop: 70 }, norm({})), norm({ salary: 90000 }))), {}, 'tried on the sample, which this no longer is');
  assert.deepEqual(Object.keys(kept), ['on', 'from', 'set'], 'never a copy of the plan'); assert.equal(X.keep({}, ONE), null); assert.equal(X.keep({ stop: 66 }, ONE), null, 'the plan\u2019s own number is no change');
  assert.deepEqual(Object.keys(X.keep({ spend: 3000, stop: 70 }, ONE).set), ['spend', 'stop'], 'in the order they were turned on');
});
test('V20.14: a change dropped because the plan changed is gone for good', () => {
  const kept = X.keep({ stop: 70, spend: 3000 }, ONE), pruned = X.prune(kept, norm({ ...ONE, retireAge: 63 }));
  assert.equal(X.prune(kept, norm({ ...ONE, salary: 99000 })), kept, 'nothing dropped, nothing changed'); assert.equal(X.prune(null, ONE), null);
  assert.deepEqual(plain(X.now(pruned, ONE)), { spend: 3000 }, 'the plan says 66 again, and 70 stays gone'); assert.equal(X.prune(kept, norm({ ...ONE, currentAge: 50 })), null);
  assert.equal(X.gone(['Stop work at 70, not 66'], true), 'You changed a number that \u201cStop work at 70, not 66\u201d starts from, so it is no longer being tried.');
  assert.equal(X.gone(['A', 'B'], false), 'Your plan changed, so \u201cA\u201d and \u201cB\u201d are no longer being tried.');
});
test('V20.14: the app shell holds it in memory, and a file, a new plan or another tab clears it', () => {
  const page = read('index.html');
  assert.match(page, /const \[tried, setTried\] = useState\(null\);/); assert.match(page, /if \(!same\) setTried\(null\);/); assert.match(page, /setTried\(null\);[^\n]*\n\s*setParamsRaw\(theirs\);/); assert.match(page, /setTried\(k => window\.PlanChanges\.prune\(k, params\)\); \}, \[params\]\)/);
  assert.ok(!/(setItem|storeOrDrop)\([^\n]*tried/.test(page), 'never stored'); assert.doesNotMatch(read('cover-app', 'results-page.jsx') + read('cover-app', 'plan-changes.js'), /localStorage|sessionStorage/);
  assert.equal(page.match(/setTried\(null\)/g).length, page.match(/io\._arrived = /g).length); assert.equal(read('cover-app', 'results-page.jsx').match(/setParams\(/g).length, 1, 'only Keep writes the plan');
  assert.match(read('cover-app', 'results-page.jsx'), /if \(q === params\) return \{ \.\.\.q, \.\.\.patch \};/, 'and only onto the plan it was tried on');
});

// ---- Scores ----------------------------------------------------------------------------------------------------
test('V20.14: the picture ends at the score, falls, and says 90% at the age the sentence names', async () => {
  for (const p of PLANS) {
    const r = ME.compute(p), L = r.lasts, s = await score(p); assert.deepEqual(plain(s.lasts), plain(L), 'the background scorer gives the same picture'); assert.equal(s.exact, r.successExact);
    if (!r.goal) assert.ok(Math.abs(L.curve[L.curve.length - 1][1] - r.successExact) < 1e-9, 'it ends at the score'); assert.equal(L.curve[L.curve.length - 1][0], r.planEndAge);
    for (let i = 1; i < L.curve.length; i++) { assert.equal(L.curve[i][0], L.curve[i - 1][0] + 1); assert.ok(L.curve[i][1] <= L.curve[i - 1][1]); }
    const last = (n) => { const ok = L.curve.filter(x => x[1] >= n - 1e-9); return ok.length ? ok[ok.length - 1][0] : null; }; assert.equal(L.at90, last(90)); assert.equal(L.at50, last(50));
  }
});
test('V20.14: the three that help most are of different kinds, best first, and "together" is those three', async () => {
  for (const p of [ONE, PENSION]) {
    const P = pool(), pair = T.applies(p), first = X.help(p, P.peek, P.ask, pair, null); assert.equal(first.ready, false, 'nothing shown until all are in');
    const H = await settle(P, () => X.help(p, P.peek, P.ask, pair, null)); assert.ok(H.ready && H.top.length >= 2 && H.top.length <= 3);
    const kinds = H.top.map(x => x.l.kind); assert.equal(new Set(kinds).size, kinds.length); for (const x of H.top) { assert.ok(X.gain(x.r, H.was) >= 1); assert.notEqual(x.l.id, 'cuts', 'living on less for years is never recommended'); }
    for (let i = 1; i < H.top.length; i++) assert.ok(X.gain(H.top[i - 1].r, H.was) >= X.gain(H.top[i].r, H.was));
    assert.deepEqual(plain(H.mix), Object.fromEntries(H.top.map(x => [x.l.id, x.v]))); assert.equal(H.together.exact, (await score(X.planOf(p, H.mix))).exact);
  }
});
test('V20.14: a very low score is told in ages, not in points nobody can feel', async () => {
  const P = pool(), H = await settle(P, () => X.help(POOR, P.peek, P.ask, false, null)); assert.ok(H.was.exact < X.LOW && H.low && H.top.length);
  assert.ok(H.share === 90 || H.share === 50); for (const x of H.top) { const e = X.effect(x.r, H.was, H.share); assert.equal(e.kind, 'age', 'one kind of number on the whole list'); assert.equal(e.share, H.share); assert.equal(e.same, false); assert.equal(e.was, X.age(H.was, H.share)); }
  const L = (at90, at50) => ({ score: 0, exact: 0, lasts: { from: 63, end: 93, at90, at50 } }); assert.deepEqual(X.effect(L(66, 70), L(66, 68)), { kind: 'age', was: '66', is: '66', same: true, share: 90 }); assert.equal(X.effect(L(66, 70), L(66, 68), 50).is, '70'); assert.equal(X.age(L(null, 64)), 'not at any age'); assert.equal(X.age(L(93, 93)), 'the end');
});
test('V20.14: a very low plan also hears the other partner\u2019s version of a change, in the same measure as the picture', async () => {
  const p = norm({ ...home, propertyTax: 0, hasPartner: true, currentAge: 57, spouseAge: 55, retireAge: 63, spouseRetireAge: 62, endAge: 93, salary: 70000, spouseSalary: 40000, savingsRate: 5, spouseSavingsRate: 4, spending: 78000, ssBenefit: 24000, spouseSS: 14000, userPreTax: 140000, userRoth: 20000, spousePreTax: 60000, spouseRoth: 0, taxable: 15000, ssClaimAge: 65, spouseClaimAge: 64 });
  const P = pool(), H = await settle(P, () => X.help(p, P.peek, P.ask, true, null)); assert.ok(H.low);
  assert.equal(H.share, 90, 'the same measure as the picture and Try changes'); assert.deepEqual(H.top.map(x => x.l.id), ['stop', 'stop2']); assert.ok(H.together.lasts.at90 >= H.top[0].r.lasts.at90);
});
test('V20.14: a couple has no answer until both scores are in, and a failed score is never a zero', () => {
  const V = (s) => A.verdictForRate(s), own = (s) => ({ score: s, exact: s, verdict: V(s).verdict, word: V(s).verdictWord }), kase = (who, s) => ({ who, age: 80, otherAge: 78, endAge: 92, score: s, exact: s, verdict: V(s).verdict, word: V(s).verdictWord });
  const P = pool(); P.set(PENSION, 'both', own(90)); assert.equal(X.judge(PENSION, P.peek, () => {}, true), null, 'one score alone would look like the answer');
  P.set(PENSION, 'left', [kase('user', 60), kase('spouse', 74)]); const j = X.judge(PENSION, P.peek, () => {}, true); assert.equal(j.low, 60); assert.equal(j.alone.who, 'user');
  P.set(PENSION, 'left', { failed: true }); assert.deepEqual(X.judge(PENSION, P.peek, () => {}, true), { failed: true }); assert.deepEqual(X.effect({ failed: true }, j), { kind: 'failed' });
  assert.equal(X.judge(PENSION, P.peek, () => {}, false).exact, 90, 'and with no second score to show, the first stands alone');
  assert.equal(X.effect({ score: 90, exact: 90.4, alone: null }, { score: 90, exact: 90, alone: null }).kind, 'none');
});
test('V20.14: the rows of Try changes come in one order, once every score is in', async () => {
  const P = pool(); assert.equal(X.order(ONE, P.peek, P.ask, false, null, false), null); const a = await settle(P, () => X.order(ONE, P.peek, P.ask, false, null, false)); assert.ok(a.length >= 4); assert.deepEqual(X.order(ONE, P.peek, P.ask, false, null, false), a);
  assert.match(read('cover-app', 'results-page.jsx'), /if \(!kept\.current\.list && stands !== null\) \{ [^\n]*kept\.current\.list = C\.order\(/);   // V20.16: and once it's known which way the list goes
});

// ---- Words -----------------------------------------------------------------------------------------------------
test('V20.14: the headline agrees with the exact score, never the rounded one', () => {
  const V = (s) => A.verdictForRate(s), at = (x, more) => X.headline({ score: Math.floor(x), exact: x, verdict: V(x).verdict }, null, { n: 5000, funded: Math.round(x * 50), success: Math.round(x * 50), startedAtZero: 0 }, ONE, more);
  assert.match(at(90), /^Your money lasts, even/); assert.doesNotMatch(at(89.98), /even in rough/); assert.match(at(65), /not safely/); assert.match(at(50), /at least half/); assert.match(at(49.9), /runs out in most/); assert.match(at(2), /almost every simulation\. Your Social Security doesn/); assert.match(at(0), /every simulation/);
  assert.match(X.goal('Tight'), /The goal is 90%/); assert.match(X.headline({ score: 92, exact: 92, verdict: 'green' }, kaseOf(60), { n: 1, funded: 1, success: 1 }, PENSION), /even in rough markets\. But it might not if your partner died at 80\.$/);
});
const kaseOf = (s) => ({ who: 'spouse', age: 80, otherAge: 78, endAge: 92, score: s, exact: s, verdict: A.verdictForRate(s).verdict });
test('V20.14: what spending alone would take is the confirmed amount, on the safe side', () => {
  const far = (S, spending, x, more) => X.far({ ...ONE, spending }, { sustainableChecked: true, sustainableSpending: S, ...more }, { exact: x });
  assert.equal(far(null, 40000, 50, { sustainableChecked: false }), null); assert.match(far(0, 40000, 50), /can\u2019t get you to 90% by itself/);
  assert.match(far(35000, 40000, 50), /about \$420 a month less/, 'rounded so that it is enough');
  assert.match(far(20000, 40000, 50), /That\u2019s a lot to cut/); assert.equal(far(47000, 40000, 95), null, 'past 90% that is room\u2019s to say');
});

// ---- Found by the independent review before release --------------------------------------------------------------
test('V20.14 review: room to spend is room for the one left too', async () => {
  const p = norm({ ...home, currentAge: 62, retireAge: 64, spouseAge: 60, spouseRetireAge: 62, userPreTax: 700000, spousePreTax: 0, userRoth: 0, spouseRoth: 0, taxable: 100000, salary: 90000, spouseSalary: 0, spending: 60000, ssBenefit: 26000, spouseSS: 0, pension: 60000, pensionStartAge: 64, pensionLeft: 0 });
  const both = await score(p), alone = T.harder(await left(p)); assert.ok(both.exact >= 90, String(both.exact)); const S = 78000, P = pool(), res = { sustainableChecked: true, sustainableSpending: S };
  assert.ok(T.harder(await left(X.planOf(p, { spend: S / 12 }))).exact < 90, 'the amount for two is too much for one');
  const r = await settle(P, () => X.room(p, res, P.peek, P.ask, true, null)); assert.ok(r.more < 1500); if (r.more) { const q = X.planOf(p, { spend: p.spending / 12 + r.more }); assert.ok((await score(q)).exact >= 90 && T.harder(await left(q)).exact >= 90); } else assert.match(X.roomLine(r), /no room/); assert.ok(alone);
  assert.equal(X.room(ONE, { sustainableChecked: false }, P.peek, P.ask, false, null), null); assert.deepEqual(X.room({ ...ONE, spending: 40000 }, { sustainableChecked: true, sustainableSpending: 47000 }, P.peek, P.ask, false, null), { more: 580, capped: false }); assert.equal(X.roomLine({ more: 580 }), 'You could spend about $580 a month more and still be at 90%.');
});
test('V20.14 review: an amount to leave behind never reads as the money running out', async () => {
  const say = (funded, ok, goal = 600000) => X.headline({ score: Math.floor(ok / 5), exact: ok / 5, verdict: A.verdictForRate(ok / 5).verdict }, null, { n: 500, funded, success: ok, startedAtZero: 0 }, ONE, { goal });
  assert.match(say(365, 240), /^Your money runs out in some simulations, and in others you leave less/); assert.match(say(490, 10), /^Your money usually lasts, but you often leave less/); assert.match(say(498, 430), /^Your money lasts, but in some/); assert.match(say(200, 190), /^Your money runs out in most simulations\./); assert.doesNotMatch(say(490, 10), /Social Security doesn/);
  const p = norm({ ...ONE, legacyGoal: 3500000, spending: 30000 }), P = pool(), H = await settle(P, () => X.help(p, P.peek, P.ask, false, null)); assert.ok(H.was.exact < X.LOW, String(H.was.exact)); assert.equal(H.low, false, 'told in points, because no age could move'); assert.ok(H.top.length, 'and something does help');
});
test('V20.14 review: both sides of the plan\u2019s own number can be tried, and every real choice has a row', () => {
  const stop = X.get('stop'); assert.equal(X.turn(stop, ONE, 67, -1), 65, 'over 66, the plan\u2019s own'); assert.equal(X.turn(stop, ONE, 65, 1), 67); assert.equal(X.turn(stop, ONE, 80, 1), null); assert.equal(X.turn(stop, ONE, 59, -1), null);
  const spend = X.get('spend'), p = norm({ ...ONE, spending: 42000 }); assert.equal(X.turn(spend, p, 3400, 1), 3600); assert.equal(X.turn(spend, p, 3150, 1), 3200, 'onto round amounts');
  const at70 = norm({ ...ONE, ssClaimAge: 70 }); assert.equal(X.idea(X.get('ss'), at70, false), null, 'nothing to recommend'); assert.equal(X.offer(X.get('ss'), at70, false), 67, 'and still something to try');
  for (const q of PLANS) for (const easy of [false, true]) for (const l of X.LIST.filter(l => l.has(q))) { const v = X.offer(l, q, easy); assert.ok(v !== null && !X.same(v, l.get(q)), l.id); assert.doesNotMatch(l.add(q, v), /undefined|NaN/); }
  assert.match(X.get('rent').add(RENT, X.offer(X.get('rent'), RENT, true)), /more in rent$/);
  // Someone who already plans to spend less is asked about more of it, never offered less under the same words.
  const less = norm({ ...ONE, enableSpendingReduction: true, spendingReductionPercent: 35, spendingReductionAge: 75, enableGuardrails: true, guardrailMinSpending: 60 }); assert.equal(X.get('slow').add(less, X.offer(X.get('slow'), less, false)), 'Spend 45% less from 75, not 35%'); assert.equal(X.get('cuts').add(less, X.offer(X.get('cuts'), less, false)), 'Cut back by up to 50% when savings are stretched, not 40%');
});
test('V20.14 review: Save keeps what\u2019s being tried on both layouts, and a tap keeps the reader\u2019s place', () => {
  const body = read('cover-app', 'results-page.jsx'); for (const f of ['compass-cover.jsx', 'cover-mobile.jsx']) assert.match(read('cover-app', f), /CoverSaveCompact params=\{params\} setParams=\{setParams\}[^>]* draft=\{draft\}/, f);
  assert.match(body, /then\.current = l\.id; t\.set/); assert.match(body, /then\.current = 'list'; t\.off/); assert.match(body, /funded > results\.outcomeCounts\.success && <p data-goal-note/);
});

// ---- The screens -----------------------------------------------------------------------------------------------
test('V20.14: one Results page and one Try changes page, for both layouts', () => {
  const page = read('index.html'), body = read('cover-app', 'results-page.jsx'), lap = read('cover-app', 'compass-cover.jsx'), ph = read('cover-app', 'cover-mobile.jsx');
  for (const s of [lap, ph]) { assert.match(s, /<window\.ResultsBody /); assert.match(s, /<window\.TryChanges /); assert.match(s, /<window\.TryStrip /); }
  assert.ok(page.indexOf('two-scores.js?') < page.indexOf('plan-changes.js?') && page.indexOf('two-scores.jsx?') < page.indexOf('results-page.jsx?') && page.indexOf('results-page.jsx?') < page.indexOf('cover-mobile.jsx?')); assert.ok(!/phone-try/.test(page));
  // An old or missing neighbor: nothing here is defined, and both layouts ask for a reload.
  assert.match(body, /if \(!C \|\| !C\.holds \|\| !C\.asksMore \|\| !C\.leans \|\| !T \|\| !Pool .*\) return;/);   // V20.16: an older plan-changes.js counts as missing too
  assert.match(lap, /if \(!ok\) return cvOldFiles\(\);/); assert.match(ph, /!window\.ResultsBody \? window\.cvOldFiles\(\)/); assert.match(page, /started && Host \? <Host/);
  // The order: the score and its picture, then what helps, then the closed parts.
  const at = ['data-headline', 'data-score', '<LastsCurve lasts={results.lasts} params', 'data-danger', '<window.SecondBlock', '<Help H=', "fold('years'"].map(k => body.indexOf(k)); assert.ok(at.every((x, i) => x > 0 && (!i || x > at[i - 1])), String(at));
  // Words only a screen reader gets are position: absolute. Without this they hang below the screen, and a scroll slides the header and tabs away.
  assert.match(ph, /<main key=\{tab\}[^\n]*position: 'relative', overflowY: 'auto'/); assert.match(lap, /<main ref=\{left\} style=\{\{ position: 'relative', overflowY: 'auto'/);
  assert.match(body, /const own = !plan\.isSample|own = !plan\.isSample/); assert.match(body, /This is the sample plan\. Enter your numbers/, 'the sample is nobody\u2019s plan to keep');
});
