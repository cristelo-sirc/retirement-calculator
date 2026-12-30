// tests/v20-16.test.js -- V20.16: Compass never suggests spending more or stopping sooner on the strength of automatic cuts. Every amount it offers is
// tried again with cutting back turned off, for both of a couple. No score may move, and a plan that never cuts back sees what it saw before.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { loadAdapter } = require('./audit-helpers.js');
const { loadBuilders } = require('./ui-builders-helper.js');
const T = require('../cover-app/two-scores.js'), X = require('../cover-app/plan-changes.js');
const A = loadAdapter(), ME = A.engine, D = A.DEFAULTS;
T.engine = ME; X.engine = ME; X.scores = T;
const read = (...p) => fs.readFileSync(path.join(__dirname, '..', ...p), 'utf8');
const N = 1000, norm = (p) => A.normalizeParams({ ...D, numPaths: N, ...p }).params;
const score = (p) => new Promise(r => ME.scoreAsync(p, x => r({ score: x.successRate, exact: x.successExact, verdict: x.verdict, word: x.verdictWord, lasts: x.lasts }))), left = (p) => new Promise(r => ME.survivorAsync(p, r));
const known = new Map(), key = (p, k) => k + JSON.stringify(p);
const settle = async (f) => { for (let i = 0; i < 9; i++) { const want = new Map(), r = f((p, k) => known.get(key(p, k)) || null, (p, k) => { if (!known.has(key(p, k))) want.set(key(p, k), [p, k]); }); if (!want.size) return r; for (const [k, [p, kind]] of want) known.set(k, kind === 'left' ? await left(p) : await score(p)); } throw Error('never settled'); };
const judge = (p) => settle((peek, ask) => X.judge(p, peek, ask, T.applies(p))), room = (p, res) => settle((peek, ask) => X.room(p, res, peek, ask, T.applies(p), null)), holds = (p) => settle((peek, ask) => X.holds(p, peek, ask, T.applies(p)));
// The confirmed amounts, as Results gets them. The later checks aren't needed.
const extras = (p) => new Promise(ok => { const base = ME.compute(p); let done = false; const stop = ME.extrasAsync(p, base, ex => { if (done) return; done = true; setTimeout(() => { stop(); ok({ ...base, ...ex }); }, 0); }, { progressive: true, noSurvivor: true }); });

const two = { retireAge: 67, savingsRate: 15, enableGuardrails: true }, one = { hasPartner: false, currentAge: 58, retireAge: 66, userRoth: 40000, taxable: 40000, salary: 85000, ssBenefit: 30000, spousePreTax: 0, spouseRoth: 0, propertyTax: 4000, spouseSS: 0, spouseSalary: 0, spending: 42000, enableGuardrails: true };
const PLANS = {
  'a couple': { ...two, spending: 80000 }, 'a couple who depend on cuts': { ...two, spending: 95000 }, 'an amount to leave behind': { ...two, spending: 72000, legacyGoal: 300000 },
  'a pension that half goes on': { hasPartner: true, currentAge: 62, retireAge: 64, spouseAge: 60, spouseRetireAge: 62, userPreTax: 620000, spousePreTax: 0, userRoth: 0, spouseRoth: 0, taxable: 60000, salary: 90000, spouseSalary: 0, spending: 54000, ssBenefit: 26000, spouseSS: 0, pension: 60000, pensionStartAge: 64, pensionLeft: 50, propertyTax: 7500, enableGuardrails: true },
  'one person': { ...one, userPreTax: 620000 }, 'one person who depends on cuts': { ...one, userPreTax: 420000 } };
const DEPENDS = /depends? on cuts$/;

for (const [name, raw] of Object.entries(PLANS)) test('V20.16: advice to ' + name + ' holds without cutting back', async () => {
  const p = norm(raw), res = await extras(p), now = await judge(p), bare = await judge(X.bare(p)), r = await room(p, res);
  assert.ok(now.low >= 90, 'Results shows Room to spare: ' + now.low);
  // What V20.15 said rested on the amount found with cuts on. It is what this release is for, so the plan has to show the flaw.
  const old = Math.floor((res.sustainableSpending - p.spending) / 120) * 10, bad = await judge(X.bare(X.planOf(p, { spend: p.spending / 12 + old }))); assert.ok(old > 0 && bad.low < 90, JSON.stringify([old, bad.low]));
  if (DEPENDS.test(name)) { assert.ok(bare.low < 90); assert.deepEqual(r, { more: 0, cuts: true }); assert.equal(X.roomLine(r), 'There\u2019s no room to spend more. This plan already counts on automatic cuts.'); }
  else {
    assert.ok(bare.low >= 90 && r.more > 0 && r.more < old, JSON.stringify([bare.low, r, old])); assert.equal(r.on, true); assert.match(X.roomLine(r), /, even without automatic cuts\.$/);
    const after = await judge(X.bare(X.planOf(p, { spend: p.spending / 12 + r.more }))); assert.ok(after.low >= 90, 'both scores: ' + after.low);
  }
  const d = {}; ['stop', 'stop2'].forEach(id => { const v = X.idea(X.get(id), p, true); if (v !== null) d[id] = v; }); assert.ok(Object.keys(d).length);
  const q = X.planOf(p, d), sooner = await judge(X.bare(q)); assert.equal(await holds(q), sooner.low >= 90); if (DEPENDS.test(name)) assert.equal(await holds(q), false);
});
test('V20.16: the line is drawn at 90% without cutting back, to the thousand', async () => {
  const p = norm({ ...one, userPreTax: 620000 }), S = (await extras(p)).sustainableSpendingNoCuts, at = async (spending) => { const q = norm({ ...one, userPreTax: 620000, spending }); return [(await judge(X.bare(q))).exact, await room(q, { sustainableChecked: true, sustainableSpending: S + 20000, sustainableSpendingNoCuts: S })]; };
  const [ok, r1] = await at(S), [no, r2] = await at(S + 1000); assert.ok(ok >= 90 && no < 90, JSON.stringify([ok, no]));
  assert.deepEqual(r1, { more: 0, on: true }); assert.equal(X.roomLine(r1), 'There\u2019s no room to spend more and stay at 90% without automatic cuts.'); assert.deepEqual(r2, { more: 0, cuts: true });
});
test('V20.16: a plan that never cuts back sees what it saw before', async () => {
  const p = norm({ ...one, userPreTax: 620000, enableGuardrails: false }), none = () => null, no = () => assert.fail('nothing new is worked out');
  assert.equal(X.bare(p), p); assert.equal(X.holds(p, none, no, false), true);
  assert.deepEqual(X.room(p, { sustainableChecked: true, sustainableSpending: 47000, sustainableSpendingNoCuts: null }, none, no, false, null), { more: 410, capped: false });
  assert.equal(X.roomLine({ more: 410 }), 'You could spend about $410 a month more and still be at 90%.'); assert.equal(X.roomLine({ more: 0 }), 'There\u2019s no room to spend more and stay at 90%.');
});
test('V20.16: turning cutting back off changes nothing else', () => {
  const p = norm(PLANS['a couple']), b = X.bare(p); assert.equal(b.enableGuardrails, false); assert.equal(p.enableGuardrails, true, 'the plan itself is left alone');
  assert.deepEqual(Object.keys(p).filter(k => JSON.stringify(p[k]) !== JSON.stringify(b[k])), ['enableGuardrails']);
});
test('V20.16: until it is known nothing is offered, and a check that fails offers nothing', () => {
  const p = norm(PLANS['one person']), res = { sustainableChecked: true, sustainableSpending: 61000, sustainableSpendingNoCuts: 47000 }, bad = () => ({ failed: true }), none = () => null;
  assert.equal(X.room(p, { sustainableChecked: false }, none, none, false, null), null); assert.equal(X.room(p, res, none, none, false, null), null); assert.equal(X.holds(p, none, none, false), null);
  assert.equal(X.roomLine(X.room(p, res, bad, none, false, null)), ''); assert.equal(X.holds(p, bad, none, false), false);
  // The old amount never stands in for one that couldn't be found.
  const fine = () => ({ score: 95, exact: 95 }); assert.deepEqual(X.room(p, { ...res, sustainableSpendingNoCuts: null }, fine, none, false, null), { more: 0, on: true });
});
test('V20.16: under 90% together, the one left alone is not worked out', () => {
  const p = norm(PLANS['a couple who depend on cuts']), asked = [], ask = (q, k) => asked.push(k), at = (n) => (q, k) => k === 'both' ? { score: Math.floor(n), exact: n } : null;
  assert.equal(X.bareScores(p, () => null, ask, true), null); assert.deepEqual(asked, ['both']); asked.length = 0; assert.equal(X.bareScores(p, at(83), ask, true).low, 83); assert.equal(X.holds(p, at(83), ask, true), false); assert.deepEqual(asked, []);
  assert.equal(X.bareScores(p, at(93), ask, true), null); assert.deepEqual(asked, ['left'], 'at 90% both have to be known');
});
test('V20.16: Try changes says what a score would be without cutting back', () => {
  const x = (n, alone) => ({ score: Math.floor(n), exact: n, alone: alone === undefined ? null : { who: 'user', age: 80, score: Math.floor(alone), exact: alone } });
  assert.equal(X.bareLine(x(90.2), x(53.2)), 'Without automatic cuts, this would be 53%.'); assert.equal(X.bareLine(x(99), x(90)), ''); assert.equal(X.bareLine(x(99), x(89.98)), 'Without automatic cuts, this would be 89%.');
  assert.equal(X.bareLine(x(85), x(50)), '', 'under 90% the page says so already'); assert.match(X.bareLine(x(95), null), /^Checking/); assert.match(X.bareLine(x(95), { failed: true }), /couldn\u2019t check/);
  assert.equal(X.bareLine(x(97, 94), x(93, 71)), 'Without automatic cuts, if you died at 80, your partner would be at 71%.'); assert.equal(X.bareLine(x(97, 80), x(93, 71)), '', 'the line about the one left alone says it');
});
test('V20.16: the amount that holds without cuts leads, and the other is never called recommended', () => {
  const W = loadBuilders(ME).window, r = { sustainableChecked: true, sustainableSpending: 115000, sustainableSpendingNoCuts: 89000 }, g = { enableGuardrails: true }, f = W.cvSafeFact(g, r);
  assert.equal(f.value, '$89,000/yr'); assert.match(f.sub, /^without automatic cuts · \$115,000\/yr with them · /); assert.equal(W.cvSafeFact({}, r).value, '$115,000/yr'); assert.doesNotMatch(W.cvSafeFact({}, r).sub, /cut/);
  const none = W.cvSafeFact(g, { ...r, sustainableSpendingNoCuts: null }); assert.equal(none.value, 'None'); assert.match(none.sub, /\$115,000\/yr with them · no spending level passes/);
  const roth = { kind: 'rothAtSafe', material: true, base: 95, alt: 95, safeBase: 115000, safeAlt: 100000, entered: 80000, pathShare: '40%', n: 5000, fundedAtSafe: 4500, fundedAtSafeStressed: 4000 }, say = (on) => W.cvScoreAlert({ params: { enableGuardrails: on }, sensitivity: [roth] });
  assert.doesNotMatch(JSON.stringify(say(true)), /recommended/i); assert.match(say(true).body, /At \$115,000, the most that passes the 90% test with automatic cuts, 40% of simulations would/); assert.match(say(false).body, /At the recommended \$115,000, 40%/);
});
// ---- Found by the independent review before release --------------------------------------------------------------
// Scores typed in, for the plan with cutting back off: together, and for the one left alone.
const typed = (both, alone, asked) => (q, k) => { if (asked) asked.push(q); const n = k === 'both' ? both : alone, x = { score: Math.floor(n), exact: n, lasts: null }; return k === 'both' ? x : [{ who: 'user', age: 80, otherAge: 78, ...x }]; };
test('V20.16 review: the one left alone counts too', async () => {
  const p = norm({ ...PLANS['a pension that half goes on'], spending: 70000, retireAge: 63 }), b = await judge(X.bare(p)); assert.ok(b.exact >= 90 && b.alone.exact < 90, JSON.stringify([b.exact, b.alone.exact])); assert.equal(await holds(p), false);
  const q = norm(PLANS['a couple']), res = { sustainableChecked: true, sustainableSpending: 115000, sustainableSpendingNoCuts: 89000 }, no = () => assert.fail('nothing left to ask');
  assert.equal(X.holds(q, typed(95, 80), no, true), false); assert.deepEqual(X.room(q, res, typed(95, 80), no, true, null), { more: 0, cuts: true }); assert.equal(X.holds(q, typed(95, 90), no, true), true); assert.equal(X.room(q, res, typed(95, 90), no, true, null).more, 750);
});
test('V20.16 review: a plan that needs cutting back is told at once, and "at least" belongs to the amount without cuts', () => {
  const p = norm(PLANS['a couple']), no = () => assert.fail(); assert.deepEqual(X.room(p, { sustainableChecked: false }, typed(83, 0), no, true, null), { more: 0, cuts: true }, 'before the slow search is done');
  const one = norm(PLANS['one person']), at = (more) => X.room(one, { sustainableChecked: true, sustainableSpending: 2000000, sustainableSpendingNoCuts: 47000, ...more }, typed(97, 0), no, false, null);
  assert.equal(at({ sustainableCapped: true, sustainableNoCutsCapped: false }).capped, false); assert.equal(at({ sustainableCapped: false, sustainableNoCutsCapped: true }).capped, true);
});
test('V20.16 review: under $1,200 a year the higher amount is still the one that is tried', () => {
  for (const enableGuardrails of [true, false]) { const p = norm({ ...PLANS['a couple'], spending: 1000, enableGuardrails }), seen = []; X.room(p, { sustainableChecked: true, sustainableSpending: 73000, sustainableSpendingNoCuts: 73000 }, typed(95, 95, seen), () => {}, true, null); assert.ok(seen.some(q => q.spending > 70000), JSON.stringify(seen.map(q => q.spending))); }
});
test('V20.16 review: when a score is worth checking without cutting back', () => {
  const on = { enableGuardrails: true }, off = { enableGuardrails: false }, x = (n) => ({ exact: n });
  assert.equal(X.counts(on, on, x(90)), true); assert.equal(X.counts(off, on, x(95)), false, 'cutting back is what is new, and its note says it'); assert.equal(X.counts(on, off, x(95)), false); assert.equal(X.counts(off, off, x(95)), false); assert.equal(X.counts(on, on, x(89.9)), false); assert.equal(X.counts(on, on, null), false); assert.equal(X.counts(on, on, { failed: true }), false);
});
test('V20.16 review: no part of the details calls the amount with cuts recommended', () => {
  const W = loadBuilders(ME).window, r = { ...ME.compute(norm({ ...PLANS['one person'], numPaths: 500 })), sustainableChecked: true, sustainableSpending: 61000, sustainableSpendingNoCuts: 47000, sensitivity: [{ kind: 'rothAtSafe', material: false, base: 99, alt: 99, safeBase: 61000, safeAlt: 60000 }] };
  assert.match(JSON.stringify(W.cvScoreDetails(r)), /at the highest budget with automatic cuts/); assert.doesNotMatch(JSON.stringify(W.cvScoreDetails(r)), /recommended/i); assert.match(JSON.stringify(W.cvScoreDetails({ ...r, params: { ...r.params, enableGuardrails: false } })), /at the recommended budget/);
});
// ---- Cris and Codex, 2026-12-30: the same standard under 90%, and Keep when the check fails ----------------------
const help = (p) => settle((peek, ask) => X.help(p, peek, ask, T.applies(p), null));
test('V20.16: under 90%, advice that gets there only by cutting back says so', async () => {
  const p = norm({ spending: 114000, propertyTax: 8700, enableGuardrails: true }), H = await help(p), q = X.planOf(p, H.mix), b = await judge(X.bare(q));
  assert.ok(H.was.exact < 90 && H.together.exact >= 90 && b.exact < 90, JSON.stringify([H.was.exact, H.together.exact, b.exact])); assert.equal(H.bare, 'Without automatic cuts, this would be ' + b.score + '%.');
  // The amount for spending alone holds without cuts, and the one found with cuts on doesn't.
  const res = await extras(p), first = { exact: H.was.exact }, line = X.far(p, res, first), cut = +line.match(/about \$([\d,]+) a month less/)[1].replace(/,/g, ''); assert.match(line, / to get the two of you to 90% without automatic cuts\./);
  const after = await judge(X.bare(X.planOf(p, { spend: p.spending / 12 - cut }))), old = await judge(X.bare(X.planOf(p, { spend: res.sustainableSpending / 12 }))); assert.ok(after.exact >= 90 && old.exact < 90, JSON.stringify([after.exact, old.exact]));
});
test('V20.16: under 90%, a set that holds without cutting back gets no sentence, and a plan without cuts reads as it did', async () => {
  const cuts = { ...one, userPreTax: 330000, guardrailMinSpending: 90, spending: 43000 }, p = norm(cuts), H = await help(p); assert.ok(H.was.exact < 90, String(H.was.exact)); assert.ok((await judge(X.bare(X.planOf(p, H.mix)))).low >= 90); assert.equal(H.bare, '');
  const asked = [], off = norm({ ...cuts, enableGuardrails: false }), O = await settle((peek, ask) => X.help(off, peek, (q, k) => { asked.push(q); ask(q, k); }, false, null)); assert.equal(O.bare, ''); assert.ok(asked.every(q => !q.enableGuardrails));
  assert.equal(X.far(off, { sustainableChecked: true, sustainableSpending: 35000, sustainableSpendingNoCuts: null }, { exact: 50 }), 'On spending alone, it would take about $670 a month less to get you to 90%.');
  assert.equal(X.far(p, { sustainableChecked: true, sustainableSpending: 41000, sustainableSpendingNoCuts: null }, { exact: 50 }), 'Spending less can\u2019t get you to 90% by itself.', 'never the amount with cuts in its place');
});
test('V20.16: the sentence under the set waits in words, says when it failed, and names the couple beside scores for one', () => {
  const x = { score: 94, exact: 94, alone: null }; assert.match(X.bareLine(x, null, false), /^Checking/); assert.match(X.bareLine(x, { failed: true }, true), /couldn\u2019t check/); assert.equal(X.bareLine(x, { score: 57, exact: 57 }, true), 'Without automatic cuts, the two of you would be at 57%.');
  const body = read('cover-app', 'results-page.jsx'); assert.match(body, /\(all \|\| n === 1\) && H\.bare \? <span data-bare-help=""/, 'in the place of the note on why the gains don\u2019t add up');
});
test('V20.16: Keep waits for the check, and a check that fails doesn\u2019t block it', () => {
  const on = { enableGuardrails: true }, off = { enableGuardrails: false }, x = { exact: 94 };
  assert.equal(X.canKeep(on, on, x, null), false, 'still checking'); assert.equal(X.canKeep(on, on, x, { failed: true }), true, 'the check failed'); assert.equal(X.canKeep(on, on, x, { exact: 57 }), true);
  assert.equal(X.canKeep(on, on, { failed: true }, null), false, 'the score itself failed'); assert.equal(X.canKeep(on, on, null, null), false); assert.equal(X.canKeep(on, on, { exact: 82 }, null), true, 'under 90% there is nothing to check'); assert.equal(X.canKeep(off, off, x, null), true); assert.equal(X.canKeep(on, off, x, null), true);
  // Either score without cuts failing counts as failed, never as passed.
  const p = norm(PLANS['a couple']), good = { score: 95, exact: 95 }, no = () => {}; assert.equal(X.bareScores(p, (q, k) => k === 'left' ? { failed: true } : good, no, true).failed, true); assert.equal(X.bareScores(p, () => ({ failed: true }), no, true).failed, true);
});
// ---- Found by the second review -------------------------------------------------------------------------------
const PAIR = { hasPartner: true, currentAge: 62, retireAge: 64, spouseAge: 60, spouseRetireAge: 62, userPreTax: 620000, spousePreTax: 0, userRoth: 0, spouseRoth: 0, taxable: 60000, salary: 90000, spouseSalary: 0, ssBenefit: 26000, spouseSS: 0, pension: 60000, pensionStartAge: 64, pensionLeft: 0, propertyTax: 7500, enableGuardrails: true };
test('V20.16 review 2: where the list is about the one left alone, so is the sentence', async () => {
  for (const spending of [88000, 91000]) { const p = norm({ ...PAIR, spending }), H = await help(p), b = await judge(X.bare(X.planOf(p, H.mix))); assert.equal(H.weak, true); assert.ok(b.alone.exact < 90, String(b.alone.exact)); assert.equal(H.bare, 'Without automatic cuts, this would be ' + b.alone.score + '%.', String(spending)); }
});
test('V20.16 review 2: one suggestion gets the sentence too, and a line beside the one left alone names the couple', () => {
  const p = norm({ ...PLANS['one person'], userPreTax: 230000 }), base = JSON.stringify(p);
  // Only spending less helps here, and it gets to 90% only with cuts.
  const peek = (q) => { const n = !q.enableGuardrails ? 40 : JSON.stringify(q) === base ? 80 : q.spending < p.spending ? 93 : 80; return { score: n, exact: n, lasts: { end: 92, at90: 80, at50: 92, curve: [] } }; }, H = X.help(p, peek, () => assert.fail(), false, null);
  assert.deepEqual(H.top.map(x => x.l.id), ['spend']); assert.equal(H.bare, 'Without automatic cuts, this would be 40%.');
  const k = (n) => ({ who: 'user', age: 80, score: n, exact: n }), x = (n, a) => ({ score: n, exact: n, alone: k(a), cases: [k(a)] });
  assert.equal(X.speaksOfOne(x(95, 75), x(99, 95)), true); assert.equal(X.speaksOfOne(x(95, 94), x(95, 94)), false); assert.equal(X.speaksOfOne({ score: 95, exact: 95, alone: null }, null), false); assert.equal(X.speaksOfOne(x(95, 94), { failed: true }), false);
});
test('V20.16 review 2: only a row that asks for more is checked', () => {
  const p = norm(PLANS['a couple']), at = (id, v) => X.asksMore(X.get(id), p, v);
  assert.deepEqual([at('stop', 66), at('stop', 69), at('spend', 9000), at('spend', 3000), at('save', 12), at('save', 18), at('ss', 70), at('ss', 65), at('slow', 20), at('part', 20000), at('cuts', 35)], [true, false, true, false, true, false, false, true, false, false, false]);
  assert.match(read('cover-app', 'results-page.jsx'), /const easy = !!kept\.current\.easy;/, 'which way the list goes is set once, with the list');
});
test('V20.16: both pages use the rule', () => {
  const body = read('cover-app', 'results-page.jsx'); assert.match(body, /if \(!C \|\| !C\.holds \|\| !C\.asksMore/, 'an old copy of the rules asks for a reload');
  assert.match(body, /C\.holds\(C\.planOf\(p, d, t && t\.shell\)/); assert.match(body, /safe = all\.length \? C\.holds\([^;]*Pool\.peek, ask, pair\) : false, ids = safe \? all : \[\]/); assert.match(body, /bareNow = !plain && any && C\.counts\(p, next, full\) \? C\.bareScores\(next, Pool\.peek, ask, pair\) : null/, 'asked for, or Keep would wait for good'); assert.match(body, /lost = p\.enableGuardrails && \(r \? r\.failed : results\.extrasError\)/); assert.match(body, /C\.speaksOfOne\(full, was\)/); assert.match(body, /C\.speaksOfOne\(x, full\)/); assert.match(body, /none \? 'Spending more' : 'Room to spare'/); assert.match(body, /!none && results\.medianLegacy/); assert.match(body, /none = p\.enableGuardrails && \(!r \|\| r\.failed \|\| r\.cuts\)/);
  assert.match(body, /\{ready && bareSay && <p data-bare=""/); assert.ok(body.indexOf('C.bareScores(next') < body.indexOf('const mains = list'), 'ahead of the list, so that it is there before Keep'); assert.match(body, /if \(sure\) t\.keep/); assert.match(body, /sure = plain \? [^;]* : C\.canKeep\(p, next, full, bareNow\)/);
  assert.match(body, /was\.low >= 90 && stands === true/, 'a plan that needs cutting back isn\u2019t offered more'); assert.match(body, /more = !plain && easy && !bareSay && C\.asksMore\(l, p, v\) && C\.counts\(p, q, x\), b = more \? C\.bareScores\(q, Pool\.peek, ask, pair\) : null, e = more && !b \? null : /); assert.match(body, /bareRow \? \[bareRow\] : \[\]/);
});
