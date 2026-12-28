// tests/v20-11.test.js -- V20.11: what share of a pension goes on to the one left, and a couple's optional details by both scores.
// The promises under test: no first score moves, a plan without an answer scores as in V20.10 on both, each person's share is their own,
// and someone with no pension (or no partner) sees nothing new.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { loadAdapter } = require('./audit-helpers.js');
const { loadBuilders } = require('./ui-builders-helper.js');
const T = require('../cover-app/two-scores.js'), SS = require('../cover-app/short-start.js'), PR = require('../cover-app/plan-refresh.js');
const A = loadAdapter(), ME = A.engine, D = A.DEFAULTS, S = SS.ShortStart;
T.engine = ME; SS.engine = ME; SS.refresh = PR;
const read = (...p) => fs.readFileSync(path.join(__dirname, '..', ...p), 'utf8'), plain = (x) => JSON.parse(JSON.stringify(x));
const norm = (p) => A.normalizeParams({ ...D, ...p }).params;
const score = (p) => new Promise(r => ME.scoreAsync(p, x => r({ score: x.successRate, exact: x.successExact, verdict: x.verdict, word: x.verdictWord })));
const left = (p) => new Promise(r => ME.survivorAsync(p, r));
const PENSION = norm({ numPaths: 500, currentAge: 62, retireAge: 64, spouseAge: 60, spouseRetireAge: 63, userPreTax: 160000, userRoth: 0, spousePreTax: 60000, spouseRoth: 20000, taxable: 50000, salary: 88000, savingsRate: 6, spouseSalary: 42000, spouseSavingsRate: 5, spending: 62000, propertyTax: 7000, ssBenefit: 24000, spouseSS: 13000, pension: 45000, pensionStartAge: 64, enablePensionCOLA: true });
const BOTH = norm({ ...PENSION, pension: 30000, spousePension: 24000, spousePensionStartAge: 63, enableSpousePensionCOLA: true });
const RENT = (o) => norm({ ...PENSION, pension: 0, enablePartTime: true, partTimeIncome: 30000, partTimeStartAge: 64, partTimeEndAge: 92, partTimeType: 'other', ...o });
const ids = (list) => plain(list.map(x => x.id));

// ---- the share ----------------------------------------------------------------------------------
test('V20.11: no answer, "Not sure" and "Half" give the second score V20.10 gave; no answer moves the first score', async () => {
  const first = await score(BOTH), was = plain(await left(BOTH));
  assert.equal(BOTH.pensionLeft, null); assert.equal(BOTH.spousePensionLeft, null);
  assert.deepEqual(plain(await left(norm({ ...BOTH, pensionLeft: 50, spousePensionLeft: 50 }))), was);
  for (const n of [0, 100]) assert.deepEqual(await score(norm({ ...BOTH, pensionLeft: n, spousePensionLeft: n })), first);
});
test('V20.11: each share is used for its own person, and checked against engine.js year by year', async () => {
  const run = (o) => left(norm({ ...BOTH, spending: 78000, ...o })), was = await run({}), mine = await run({ pensionLeft: 0 }), theirs = await run({ spousePensionLeft: 100 });
  const of = (l, w) => l.find(x => x.who === w).exact;
  assert.ok(of(mine, 'user') < of(was, 'user')); assert.equal(of(mine, 'spouse'), of(was, 'spouse'), 'your partner dying first has nothing to do with your pension');
  assert.ok(of(theirs, 'spouse') > of(was, 'spouse')); assert.equal(of(theirs, 'user'), of(was, 'user'));
  // The money itself, with both pensions already paying: $30,000 + $24,000 a year in today's dollars, then the share of the one who died plus all of the other's.
  for (const [who, key, own, other] of [['user', 'pensionLeft', 30000, 24000], ['spouse', 'spousePensionLeft', 24000, 30000]]) for (const n of [0, 25, 55, 75, 100]) {
    const m = norm({ ...BOTH, pensionStartAge: 62, spousePensionStartAge: 60, [key]: n }), real = Object.assign(A.mapToReal(m, 1), { stockVol: 0, bondVol: 0, survivorWho: who, survivorAge: 80, survivorSpending: 0.8, survivorPension: ME.goesOn(m, who).share / 100 });
    const log = A.simulatePath(real).log, y = log.find(x => x.age === 85); assert.ok(Math.abs(y.pensionIncome / y.inflation - (own * n / 100 + other)) < 1, `${who} ${n}: ${y.pensionIncome / y.inflation}`);
  }
});
test('V20.11: more going on never lowers the second score', async () => {
  let at = -1; for (const n of [0, 25, 50, 55, 75, 100]) { const e = (await left(norm({ ...PENSION, pensionLeft: n }))).find(x => x.who === 'user').exact; assert.ok(e >= at, `${n}: ${e} after ${at}`); at = e; }
});
test('V20.11: who is asked: only a person whose pension, annuity or rent would be there when a death Compass tests comes', () => {
  const what = (p, w) => { const g = ME.goesOn(p, w); return g && g.what; };
  assert.equal(what(PENSION, 'user'), 'pension'); assert.equal(what(PENSION, 'spouse'), null); assert.equal(what(BOTH, 'spouse'), 'pension');
  assert.equal(what(norm({ ...PENSION, hasPartner: false }), 'user'), null); assert.equal(what(norm({}), 'user'), null, 'the sample has no pension');
  assert.equal(what(RENT(), 'user'), 'other income'); assert.equal(what(RENT({ pension: 9000 }), 'user'), 'pension and other income');
  assert.equal(what(RENT({ partTimeType: 'work' }), 'user'), null); assert.equal(what(RENT({ partTimeEndAge: 75 }), 'user'), null, 'over before the death it is tested at');
  // Nothing to ask about income that would only have started after the check ends (yours ends when you’d be 94 here).
  assert.equal(what(RENT({ partTimeStartAge: 94, partTimeEndAge: 96 }), 'user'), null); assert.equal(what(norm({ ...PENSION, pensionStartAge: 96 }), 'user'), null);
  // 13 years apart: the younger partner's death isn't tested, so their pension isn't asked about.
  assert.equal(what(norm({ ...PENSION, currentAge: 64, retireAge: 65, spouseAge: 51, spouseRetireAge: 52, spousePension: 20000 }), 'spouse'), null);
});
test('V20.11: the answer is kept, checked and survives saving; older plans and files read as "not sure"', () => {
  for (const [raw, want] of [[undefined, null], [null, null], ['', null], ['abc', null], ['75', 75], [0, 0], [-5, 0], [250, 100], [55.5, 55.5]]) {
    const once = A.normalizeParams({ ...PENSION, pensionLeft: raw }).params; assert.equal(once.pensionLeft, want, String(raw)); assert.deepEqual(A.normalizeParams(once).params, once);
  }
  const { pensionLeft, spousePensionLeft, ...old } = D; assert.equal(JSON.stringify(A.normalizeParams(old).params), JSON.stringify(A.normalizeParams(D).params), 'a stored sample is still the sample');
  assert.equal(A.normalizeParams({ ...old, coverPartner: undefined }).params.coverPartner, true, 'and one from before V20.3 too');
  assert.deepEqual(plain(PR.checkPlanFile(old, D)), { ok: true, missing: [] });
  const UI = loadBuilders(ME).window; UI.PlanRefresh = PR; const back = UI.CompassIO.parsePlan(UI.CompassIO.buildPlanJSON(norm({ ...PENSION, pensionLeft: 0, spousePensionLeft: 55 })));
  const plan = back.params || back; assert.equal(plan.pensionLeft, 0); assert.equal(plan.spousePensionLeft, 55);
});

test('V20.11: an answer is dropped when the kind of income it was about changes, and only then', () => {
  const q = norm({ ...PENSION, pensionLeft: 0, spousePensionLeft: 75 }), after = (o) => ME.leftAfter(q, { ...q, ...o }), rent = { enablePartTime: true, partTimeIncome: 30000, partTimeType: 'other', partTimeStartAge: 64, partTimeEndAge: 92 };
  assert.equal(after(rent).pensionLeft, null, '"None" of a pension says nothing about rent'); assert.equal(after(rent).spousePensionLeft, 75); assert.equal(after({ pension: 0 }).pensionLeft, null);
  for (const o of [{ pension: 52000 }, { pensionStartAge: 66 }, { hasPartner: false }, { enablePartTime: true, partTimeIncome: 30000, partTimeType: 'work' }, { spending: 1000 }, { ...rent, partTimeEndAge: 75 }, { endAge: 78 }]) assert.equal(after(o).pensionLeft, 0, JSON.stringify(o));
  assert.equal(after({ ...rent, pensionLeft: 100 }).pensionLeft, 100, 'one given at the same time stays');
  // Rent that stops before the check was never part of the question. Rent that starts reaching it is.
  const early = norm({ ...q, ...rent, partTimeEndAge: 75 }); assert.equal(ME.goesOn(early, 'user').what, 'pension'); assert.equal(ME.leftAfter(early, { ...early, partTimeEndAge: 92 }).pensionLeft, null); assert.equal(ME.leftAfter(early, { ...early, enablePartTime: false }).pensionLeft, 0);
  const trip = norm({ ...q, ...rent, partTimeEndAge: 75, endAge: 95 }), short = norm(ME.leftAfter(trip, { ...trip, endAge: 76 })); assert.equal(short.pensionLeft, 0, 'a shorter plan asks nothing, so it drops nothing'); assert.equal(ME.leftAfter(short, { ...short, endAge: 95 }).pensionLeft, 0);
  assert.equal(ME.goesOn(norm({ ...RENT(), partTimeStartAge: 90, partTimeEndAge: 85 }), 'user'), null, 'income that can never pay is never asked about');
  assert.match(read('index.html'), /if \(same && !back && window\.MockEngine\.leftAfter\)/, 'edits only: never a file, a new plan or Undo');
});
test('V20.11: a detail’s preview drops an answer exactly where saving it would', () => {
  const p = norm({ ...PENSION, ...{ enablePartTime: true, partTimeIncome: 12000, partTimeStartAge: 64, partTimeEndAge: 92, partTimeType: 'other' }, pensionLeft: 0 });
  const c = S.change('part', p, S.opening('part', p), 'partTimeIncome', 0), t = S.trying('part', p, c); assert.equal(t.pensionLeft, null);
  assert.deepEqual(plain(norm(ME.leftAfter(p, { ...p, ...S.patchOf(p, t) }))), plain(t)); assert.equal(S.trying('trim', p, S.opening('trim', p)).pensionLeft, 0);
});
test('V20.11: No and then Yes to a pension brings the share back only if it was about the same income', () => {
  const q = norm({ ...PENSION, pensionLeft: 0 }), was = { set: { pension: 45000, pensionStartAge: 64, pensionLeft: 0 }, kind: ME.leftKind(q, false) }, no = norm(ME.leftAfter(q, S.write(q, 'q:pension', 'no')));
  assert.equal(no.pensionLeft, null); const yes = S.write(no, 'q:pension', 'yes', was); assert.equal(yes.pension, 45000); assert.equal(yes.pensionLeft, 0);
  const rent = norm({ ...no, enablePartTime: true, partTimeIncome: 30000, partTimeStartAge: 64, partTimeEndAge: 92, partTimeType: 'other', pensionLeft: 100 }), back = ME.leftAfter(rent, S.write(rent, 'q:pension', 'yes', was));
  assert.equal(back.pension, 45000); assert.equal(back.pensionLeft, null, 'neither the old "None" nor the rent’s "All" speaks for both together');
});
test('V20.11: an older version of the page drops the answer when it saves, and it comes back', () => {
  const q = norm({ ...PENSION, pensionLeft: 0 }), kept = JSON.stringify(PR.leftAnswers(q)), { pensionLeft, spousePensionLeft, ...old } = q, open = (raw, k) => PR.readStoredPlan(JSON.stringify(raw), ME.SAMPLE_MARK, ME, false, null, k);
  assert.equal(open({ ...old, spending: 50000 }, kept).pensionLeft, 0); assert.equal(open({ ...old, pension: 20000 }, kept).pensionLeft, null, 'another pension, another plan');
  const b = norm({ ...BOTH, pensionLeft: 75, spousePensionLeft: 0 }), two = JSON.stringify(PR.leftAnswers(b)), { pensionLeft: x, spousePensionLeft: y, ...was } = b, got = open({ ...was, spousePension: 25000 }, two);
  assert.equal(got.pensionLeft, 75, 'a change to one pension costs only that answer'); assert.equal(got.spousePensionLeft, null);
  assert.equal(open({ ...q, pensionLeft: null }, kept).pensionLeft, null, '"Not sure" said here stays'); assert.equal(PR.leftAnswers(PENSION), null); assert.equal(open(old, 'junk').pensionLeft, null);
});

// ---- the question -------------------------------------------------------------------------------
test('V20.11: the short path asks right after the pension, never holds Next for it, and nobody else sees it', () => {
  const f = (p) => S.fields(4, p, () => false).map(x => x.k);
  assert.ok(f(BOTH).indexOf('pensionLeft') === f(BOTH).indexOf('enablePensionCOLA') + 1 && f(BOTH).includes('spousePensionLeft'));
  assert.deepEqual(f(PENSION).filter(k => /Left$/.test(k)), ['pensionLeft']); for (const p of [norm({}), norm({ ...PENSION, hasPartner: false }), norm({ ...PENSION, pension: 0 })]) assert.ok(!f(p).some(k => /Left$/.test(k)));
  assert.ok(!S.missing(4, BOTH, () => true).some(x => /Left$/.test(x.k))); assert.equal(S.stepFor('pensionLeft', PENSION), 4); assert.equal(S.stepFor('pensionLeft', RENT()), null, 'rent alone: the chapters have the box');
  assert.equal(S.leftLabel(PENSION, 0), 'If you die first, how much of your pension goes on to your partner?'); assert.equal(S.leftLabel(RENT(), 0), 'If you die first, how much of your annuity or rent goes on to your partner?'); assert.equal(S.leftLabel(BOTH, 1), 'If your partner dies first, how much of their pension goes on to you?');
  assert.deepEqual(S.LEFT.map(o => o[0]), [100, 75, 50, 0, 'other', null]);
});
test('V20.11: both layouts of the chapters show the same question, under the pension or under the other income', () => {
  for (const [file, src] of [['laptop', read('cover-app', 'cover-inputs.jsx')], ['phone', read('cover-app', 'cover-mobile.jsx')]]) for (const [key, mate, pen] of [['pensionLeft', 0, 'params.pension'], ['spousePensionLeft', 1, 'params.spousePension']]) {
    const tag = `window.PensionLeft && <window.PensionLeft params={params} mate={${mate}} onChange={v => update('${key}', v)} wide />}`;
    assert.ok(src.includes(`{${pen} > 0 && ${tag}`) && src.includes(`{!(${pen} > 0) && ${tag}`), `${file} ${key}`);
  }
});

// ---- the words ----------------------------------------------------------------------------------
test('V20.11: once they say what goes on, the guess goes and the sentences use their share', () => {
  const c = ME.survivorCases(PENSION).map(x => ({ ...x, score: 55, exact: 55 })), q = (n) => norm({ ...PENSION, pensionLeft: n }), why = (n) => T.why(q(n), c[0], { score: 98 }, [c[0]]);
  assert.match(T.guess(PENSION, c[0]), /^We assume half of your pension goes on to them until you say\./); for (const n of [0, 50, 100]) { assert.equal(T.guess(q(n), c[0]), ''); assert.equal(T.halved(q(n), c[0]), ''); }
  assert.match(why(null), /keep the bigger Social Security check and half of your pension, spend/); assert.match(why(100), / and all of your pension, spend/); assert.match(why(75), / and three quarters of your pension,/); assert.match(why(55), / and 55% of your pension,/);
  assert.match(why(0), /^Your partner, then 78, would keep the bigger Social Security check, lose your pension, spend 20% less day to day, and need the money to last to age 92\.$/);
  // Answered for the harder case, but the other one still rests on our guess, which can be the lower score in truth.
  const d = ME.survivorCases(BOTH).map((x, i) => ({ ...x, score: 48 + i * 37, exact: 48 + i * 37 })), half = norm({ ...BOTH, pensionLeft: 25 });
  assert.equal(T.guess(half, d[0], d), 'For you alone, we count half of your partner’s pension until you say. It could be all or none.'); assert.match(T.guess(BOTH, d[0], d), /^We assume half of your pension/);
  assert.deepEqual(plain(T.askAbout(BOTH, d[0], d)), { key: 'pensionLeft', text: 'Say how much of your pension goes on' }); assert.deepEqual(plain(T.askAbout(half, d[0], d)), { key: 'spousePensionLeft', text: 'Say how much of your partner’s pension goes on' });
  assert.deepEqual(plain(T.askAbout(norm({ ...half, spousePensionLeft: 100 }), d[0], d)), { key: 'pensionLeft', text: 'Change how much goes on for each of you' }); assert.equal(T.askAbout(norm({}), d[0], d), null);
  assert.equal(T.read(half, { score: 90, exact: 90 }, () => d, { list: false }).half, 'pension');
  const about = (p) => T.about(p, { second: c[0], cases: c }).facts.find(f => /ension|rent/.test(f[0]))[1];
  assert.match(about(PENSION), /^Half of what the one who died was getting goes on\. That’s our guess until you say\./);
  assert.equal(about(norm({ ...BOTH, pensionLeft: 0 })), 'If you died, your pension stops, as you told us. If your partner died, we count half of your partner’s pension. That’s our guess until you say.');
  assert.equal(about(q(100)), 'If you died, all of your pension goes on, as you told us.');
  const r = (n) => ({ first: { score: 80, exact: 80 }, second: c[0], guessed: T.guessed(q(n), [c[0]]), moves: [{ d1: 1, d2: 3, low: 58, least: 58 }] });
  assert.match(T.movesTitle(r(null)).lead, /count on half of your pension going on/); assert.doesNotMatch(T.movesTitle(r(75)).lead, /half/);
});
test('V20.11: the older "If you died at 80" row, shown when a new file is missing, uses their share too', () => {
  const UI = loadBuilders(ME).window, row = (o) => { const p = norm({ ...PENSION, ...o }); return UI.cvWhatIfRows({ params: p, whatIf: { base: 98, survivor: { ...ME.survivorCases(p)[0], rate: 55 }, ssCut: null } })[0].body; };
  assert.match(row({}), /and half of any pension, spends/); assert.match(row({ pensionLeft: 75 }), /and three quarters of the pension, spends/); assert.match(row({ pensionLeft: 0 }), /but none of the pension, spends/);
});

// ---- the details --------------------------------------------------------------------------------
const kase = (who, s) => ({ who, age: 80, otherAge: 78, endAge: 92, score: s, exact: s, verdict: A.verdictForRate(s).verdict, word: A.verdictForRate(s).verdictWord }), now = (a, u, s) => ({ first: { score: a, exact: a }, second: T.harder([kase('user', u), kase('spouse', s)]), cases: [kase('user', u), kase('spouse', s)] });
const say = (table) => (p, kind) => { const x = table[p]; return !x ? null : kind === 'left' ? x[1] === null ? { failed: true } : [kase('user', x[1]), kase('spouse', x[2])] : { score: x[0], exact: x[0] }; };
const list = (t) => Object.keys(t).map(id => ({ id, plan: id }));
test('V20.11: a couple\u2019s details are ordered by what they do to the lower score, up or down, then by both together', () => {
  const t = { together: [99, 55, 99], alone: [99, 99, 99], down: [95, 45, 96], tie: [98, 56, 99], none: [98, 55, 99], big1: [88, 55, 99] };
  const d = T.details(now(98, 55, 99), list(t), say(t));
  assert.deepEqual(ids(d.rows), ['alone', 'down', 'tie', 'big1', 'together', 'none']);
  assert.deepEqual(plain(d.rows.find(x => x.id === 'alone').alone), [{ who: 'user', d: 44 }]); assert.equal(d.rows.find(x => x.id === 'big1').most, 10, 'ten points off together is never called small');
  assert.equal(T.moved(d.rows.find(x => x.id === 'down')), 'together down 3 points, your partner alone down 10 points');
});
test('V20.11: when a detail makes the other one the harder case, each is compared with their own score', () => {
  const t = { swap: [90, 88, 70] }, x = T.details(now(90, 60, 74), list(t), say(t)).rows[0];
  assert.deepEqual(plain(x.alone), [{ who: 'user', d: 28 }, { who: 'spouse', d: -4 }]); assert.equal(x.low, 10, 'the lower score goes from 60 to 70'); assert.equal(x.most, 28);
});
test('V20.11: the list waits for every score, and one that can\u2019t be worked out doesn\u2019t hold the rest', () => {
  const t = { a: [99, 60, 99], b: [98, null] }, r = now(98, 55, 99); let d = T.details(r, list(t).concat({ id: 'c', plan: 'c' }), say(t));
  assert.equal(d.rows, null); assert.equal(d.done, 2); assert.deepEqual(d.want.map(w => w.plan + w.kind), ['cboth', 'cleft']);
  d = T.details(r, list(t), say(t)); assert.deepEqual(ids(d.rows), ['a', 'b']); assert.equal(d.rows[1].failed, true);
  assert.equal(T.details({ first: { score: 98 }, second: null }, list(t), say(t)).rows, null, 'nothing to compare with yet');
});
test('V20.11: the points a couple sees are the ones they get, on real plans', async () => {
  const m = new Map(), key = (p, k) => k + JSON.stringify(p), r = { first: await score(PENSION), cases: await left(PENSION) }; r.second = T.harder(r.cases);
  const few = ['trim', 'leave', 'mix'].map(id => ({ id, plan: S.withExample(id, PENSION) })); let d;
  for (;;) { d = T.details(r, few, (p, k) => m.get(key(p, k))); if (!d.want.length) break; for (const w of d.want) m.set(key(w.plan, w.kind), await (w.kind === 'left' ? left(w.plan) : score(w.plan))); }
  assert.equal(d.rows[0].id, 'trim', 'cutting back after bad years: next to nothing together, a great deal for the one left'); assert.ok(d.rows[0].d1 <= 5 && d.rows[0].alone[0].d >= 25, JSON.stringify(d.rows[0]));
  for (const x of d.rows) { const p = norm(S.trying(x.id, PENSION, S.opening(x.id, PENSION))); assert.equal((await score(p)).score - r.first.score, x.d1); assert.equal((await left(p)).find(c => c.who === r.second.who).score - r.second.score, x.alone[0].d); }
});
test('V20.11: a plan-to age that adds or ends one of the two cases is told as that, never as "no change" or a failure', () => {
  const r = now(94, 0, 94); r.cases = [r.cases[1]]; r.second = r.cases[0];
  assert.deepEqual(plain(T.sides(r, [kase('user', 18), kase('spouse', 94)]).map(x => [x.who, x.was && x.was.score, x.is.score, x.d])), [['spouse', 94, 94, 0], ['user', null, 18, null]]);
  assert.deepEqual(plain(T.sides(r, []).map(x => [x.who, x.is])), [['spouse', null]]);
});
test('V20.11: the note after a change follows the person, not the box', () => {
  const u = (n) => kase('user', n), m = (n) => kase('spouse', n);
  assert.equal(T.since(u(55), u(99), [u(55)], [u(99)]), 'Your partner alone: 55% to 99%.'); assert.equal(T.since(u(55), u(55), [u(55), m(70)], [u(55), m(70)]), 'Your partner alone: still 55%.'); assert.equal(T.since(null, u(1), [], []), '');
  assert.equal(T.since(m(92), u(95), [u(95), m(92)], [u(95), m(97)]), 'You alone: 92% to 97%. The lower of the two is now your partner alone, at 95%.');
  assert.equal(T.since(m(92), m(92), [u(95), m(92)], [u(97), m(92)]), 'You alone: still 92%. Your partner alone: 95% to 97%.', 'their pension answer moved the score that isn\u2019t in the box');
  assert.equal(T.since(m(92), u(95), [u(94), m(92)], [u(95)]), 'Your partner alone: 94% to 95%. The score for you alone isn’t shown any more, because this plan ends too soon to test it.', 'only one is left, so there is no "lower of the two"');
  assert.equal(T.since(m(92), u(95), [u(95), m(92)], [u(95)]), 'The score for you alone isn’t shown any more, because this plan ends too soon to test it. That leaves your partner alone, at 95%.');
  assert.equal(T.since(m(99), u(100), [u(99), m(99)], [u(100), m(100)]), 'You alone: 99% to 100%. Your partner alone: 99% to 100%. Either of you alone would score 100%.');
  assert.equal(T.ended([m(92)], []), 'The score for you alone isn’t shown any more, because this plan ends too soon to test it.');
  const said = (o) => T.said(BOTH, { ...BOTH, ...o }); assert.equal(said({ spousePensionLeft: 100 }), 'You said all of your partner’s pension goes on.'); assert.equal(said({ pensionLeft: 0 }), 'You said none of your pension goes on.'); assert.equal(T.said({ ...BOTH, pensionLeft: 0 }, BOTH), 'We count half of your pension until you say.'); assert.match(T.ended([u(95), m(92)], []), /^The score for one of you alone isn/); assert.equal(said({ pensionLeft: 75, spending: 1 }), ''); assert.equal(said({}), '');
});
test('V20.11: the list says whose half it counts on, and only while a score in it does', () => {
  const p = norm({ ...BOTH, spousePensionLeft: 0 }), one = [{ who: 'spouse' }, { who: 'spouse' }]; assert.equal(T.guessed(p, one), ''); assert.equal(T.guessed(p, one.concat({ who: 'user' })), 'your pension'); assert.equal(T.guessed(BOTH, one.concat({ who: 'user' })), 'your partner’s pension and your pension');
});
test('V20.11: a file from the last release beside these ones shows less, and breaks nothing', () => {
  const src = read('cover-app', 'short-start.jsx'), two = read('cover-app', 'two-scores.jsx'); assert.match(src, /if \(S\.LEFT\) window\.PensionLeft = PensionLeft/); assert.match(src, /\|\| !T\.details;/); assert.match(two, /!T\.askAbout/); assert.match(two, /!window\.MockEngine\.goesOn\) return;/);
  const { goesOn, ...older } = ME, was = T.engine; T.engine = older; try { const c = ME.survivorCases(PENSION).map(x => ({ ...x, score: 5, exact: 5 })); assert.doesNotMatch(T.why(PENSION, c[0], { score: 9 }, c), /pension/); assert.equal(T.guess(PENSION, c[0], c), ''); } finally { T.engine = was; }
});
test('V20.11: one person\u2019s list still ranks and reads as before', () => {
  assert.deepEqual(S.rank([{ id: 'a', m: 2 }, { id: 'b', m: -9 }, { id: 'c', m: 4 }]).map(x => x.id), ['b', 'c', 'a']);
  const src = read('cover-app', 'short-start.jsx'); assert.match(src, /one = !two \|\| two\.second === false/); assert.match(src, /with the biggest first\./);
});
