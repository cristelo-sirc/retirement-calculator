// tests/v20-10.test.js -- V20.10: a couple's second score, for one of them alone, at the top of Results, and changes ranked by both.
// The promises under test: the first score never moves, the second is the "If you died at 80" figure Results has shown since V20.3, every
// change is the one computeMoves tests, and no sentence reassures a couple whose second score is low. One person sees nothing new.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { Worker } = require('node:worker_threads');
const { loadAdapter } = require('./audit-helpers.js');
const { loadBuilders } = require('./ui-builders-helper.js');
const T = require('../cover-app/two-scores.js');
const A = loadAdapter(), ME = A.engine, D = A.DEFAULTS;
T.engine = ME;
const read = (...p) => fs.readFileSync(path.join(__dirname, '..', ...p), 'utf8'), plain = (x) => JSON.parse(JSON.stringify(x));
const norm = (p) => A.normalizeParams({ ...D, ...p }).params;
const score = (p) => new Promise(r => ME.scoreAsync(p, x => r({ score: x.successRate, exact: x.successExact, verdict: x.verdict, word: x.verdictWord })));
const left = (p) => new Promise(r => ME.survivorAsync(p, r));
// Everything `read` asks for, until there is nothing left to ask: what the page does, without the page.
async function finish(p, opts) {
  const known = new Map(), key = (q, k) => k + JSON.stringify(q), first = await score(p); known.set(key(p, 'both'), first);
  for (let n = 0; n < 12; n++) {
    const r = T.read(p, first, (q, k) => known.get(key(q, k)), opts); if (!r.want.length) return r;
    for (const w of r.want) if (!known.has(key(w.plan, w.kind))) known.set(key(w.plan, w.kind), await (w.kind === 'left' ? left(w.plan) : score(w.plan)));
  }
  throw Error('never finished');
}
const home = { housingType: 'own', mortgagePayment: 0, paymentIncludes: 'ask', numPaths: 600 };
const GAP = norm({ ...home, currentAge: 64, retireAge: 65, spouseAge: 51, spouseRetireAge: 52, userPreTax: 300000, userRoth: 0, spousePreTax: 0, spouseRoth: 0, taxable: 40000, salary: 95000, savingsRate: 10, spouseSalary: 0, spouseSavingsRate: 0, spending: 32000, propertyTax: 7500, ssBenefit: 38000, ssClaimAge: 65, spouseSS: 0, spouseClaimAge: 67 });
const SAME = norm({ ...home, currentAge: 60, retireAge: 66, spouseAge: 59, spouseRetireAge: 65, userPreTax: 250000, userRoth: 60000, spousePreTax: 210000, spouseRoth: 40000, taxable: 60000, salary: 92000, savingsRate: 10, spouseSalary: 85000, spouseSavingsRate: 10, spending: 70000, propertyTax: 8000, ssBenefit: 34000, spouseSS: 33000 });
const PENSION = norm({ ...home, currentAge: 62, retireAge: 64, spouseAge: 60, spouseRetireAge: 63, userPreTax: 160000, userRoth: 0, spousePreTax: 60000, spouseRoth: 20000, taxable: 50000, salary: 88000, savingsRate: 6, spouseSalary: 42000, spouseSavingsRate: 5, spending: 62000, propertyTax: 7000, ssBenefit: 24000, spouseSS: 13000, pension: 45000, pensionStartAge: 64, enablePensionCOLA: true });
function mulberry32(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function couples(n, seed) {
  const r = mulberry32(seed), int = (a, b) => a + Math.floor(r() * (b - a + 1)), out = [];
  while (out.length < n) {
    const age = int(45, 72), mate = int(45, 72);
    out.push(norm({ currentAge: age, spouseAge: mate, retireAge: age + int(1, 9), spouseRetireAge: mate + int(1, 9), endAge: int(85, 98), coverPartner: r() < 0.8, salary: r() < 0.8 ? int(30, 180) * 1000 : 0, spouseSalary: r() < 0.6 ? int(20, 120) * 1000 : 0,
      userPreTax: int(5, 120) * 10000, spousePreTax: int(0, 50) * 10000, spending: int(25, 110) * 1000, ssBenefit: int(8, 45) * 1000, spouseSS: int(0, 35) * 1000, ssClaimAge: int(62, 70), spouseClaimAge: int(62, 70), pension: r() < 0.25 ? int(6, 50) * 1000 : 0, spousePension: r() < 0.2 ? int(6, 40) * 1000 : 0, legacyGoal: r() < 0.15 ? 100000 : 0, propertyTax: 6000, numPaths: 500 }));
  }
  return out;
}

// ---- the figures --------------------------------------------------------------------------------
test('V20.10: the second score is the "one of you died" figure Results has shown since V20.3', async () => {
  for (const p of [GAP, SAME, PENSION]) {
    const base = ME.compute(p), list = await left(p);
    const row = await new Promise(done => { const stop = ME.extrasAsync(p, base, ex => { if (ex && ex.whatIf) { stop(); done(ex.whatIf.survivor); } }, { progressive: true }); });
    const c = T.harder(list); assert.deepEqual([c.who, c.age, c.otherAge, c.endAge, c.score, c.exact], [row.who, row.age, row.otherAge, row.endAge, row.rate, row.exact]);
    assert.deepEqual(plain(list.map(x => x.who)), plain(ME.survivorCases(p).map(x => x.who)));
    for (const x of list) assert.equal(x.word, A.verdictForRate(x.exact).verdictWord);
  }
});
test('V20.10: when the page shows that score at the top, the later checks skip it and change nothing else', async () => {
  const p = norm({ ...GAP, numPaths: 500 }), base = ME.compute(p), run = (o) => new Promise(done => { const stop = ME.extrasAsync(p, base, ex => { if (ex && ex.whatIf) { stop(); done(plain(ex)); } }, { progressive: true, ...o }); });
  const was = await run({}), now = await run({ noSurvivor: true });
  assert.ok(was.whatIf.survivor); assert.equal(now.whatIf.survivor, null); delete was.whatIf.survivor; delete now.whatIf.survivor; assert.deepEqual(now, was);
});
test('V20.10: each change is the one computeMoves tests: same words, same first score', async () => {
  let ss = 0;
  for (const p of couples(7, 3).concat(GAP)) {     // GAP: a partner with no pay, whose date moves too (V20.9)
    const cm = ME.computeMoves(p, (await score(p)).score).moves, mine = T.changes(p);
    assert.deepEqual(plain(mine.map(x => x.id)), plain(cm.map(m => m.id)));
    for (const m of cm) {
      const c = mine.find(x => x.id === m.id), way = c.ways ? c.ways.find(w => JSON.stringify(w.patch) === JSON.stringify(m.claim)) : c;
      assert.ok(way, 'one of the ways to wait is the one computeMoves can pick'); assert.equal(c.title, m.title); assert.equal(way.detail, m.detail);
      assert.equal((await score(way.plan)).score, m.rate, m.id); if (c.ways) ss++;
    }
  }
  assert.ok(ss >= 4, `${ss}`);
});

// ---- which changes show, and in what order --------------------------------------------------------
test('V20.10: a change that helps the one left is offered even when it costs the first score a little', async () => {
  const r = await finish(GAP), cm = ME.computeMoves(GAP, r.first.score).moves.find(m => m.id === 'ss'), mine = r.moves.find(m => m.id === 'ss');
  assert.ok(cm.delta < 1, 'V20.9 left it out'); assert.ok(mine.d1 < 0 && mine.d2 > 20, `${mine.d1} ${mine.d2}`);
  assert.ok(T.trade(mine, r).startsWith(`A trade: ${T.pts(mine.d1)} less together, ${mine.d2} more for your partner alone.`)); if (mine.both.verdict !== r.first.verdict) assert.match(T.trade(mine, r), / Together would go from .+ to .+\.$/);
  assert.deepEqual(r.moves.map(m => m.low), r.moves.map(m => m.low).sort((a, b) => b - a), 'the lower score decides the order');
});
test('V20.10: who waits for Social Security is picked by the lower score', async () => {
  const r = await finish(SAME), ss = r.moves.find(m => m.id === 'ss');
  assert.deepEqual(plain(ME.computeMoves(SAME, r.first.score).moves.find(m => m.id === 'ss').claim), { ssClaimAge: 70, spouseClaimAge: 70 }, 'by the first score alone it is both');
  assert.deepEqual(plain(ss.patch), { ssClaimAge: 70 });
  const both = T.harder(await left(norm({ ...SAME, ssClaimAge: 70, spouseClaimAge: 70 }))); assert.ok(ss.second.exact > both.exact);
});
test('V20.10: the rank rule', () => {
  const m = (id, d1, d2, low) => ({ id, d1, d2, low });
  assert.deepEqual(T.rank([m('a', 9, 1, 60), m('b', -2, 28, 88), m('c', 0, 0, 90), m('d', 0, 1, 61)]).map(x => x.id), ['b', 'd', 'a']);
  assert.deepEqual(T.rank([m('a', 1, 1, 80), m('b', 5, 5, 80)]).map(x => x.id), ['b', 'a'], 'a tie goes to the bigger gain');
  assert.equal(T.trade(m('x', 4, -3)), 'A trade: 4 points more together, 3 less for your partner alone.'); assert.equal(T.trade(m('x', 4, 0)), '');
  // 93 / 82 today: +6 together that leaves the partner 11 worse off isn't help. -2 / +28 is, and so is a change that costs only the higher score.
  const least = (id, low) => ({ ...m(id, 6, -11, low), least: low });
  assert.deepEqual(T.rank([least('hurts', 71), least('level', 82), least('helps', 90)], 82).map(x => x.id), ['helps', 'level']);
});
test('V20.10: the list waits for every score, and says so when one can\u2019t be worked out', async () => {
  const p = GAP, first = { score: 90, exact: 90.5, verdict: 'green', word: 'On Track' }, c = { who: 'user', age: 80, otherAge: 67, endAge: 105, score: 60, exact: 60.2, verdict: 'red', word: 'At Risk' };
  let r = T.read(p, first, () => null); assert.equal(r.second, null); assert.equal(r.moves, null); assert.deepEqual(r.want.map(w => w.kind), ['left']);
  r = T.read(p, first, () => ({ failed: true })); assert.equal(r.second, false); assert.equal(r.moves, null); assert.equal(r.want.length, 0);
  r = T.read(p, first, (q, k) => q === p ? [c] : null); assert.equal(r.second, c); assert.equal(r.moves, null); assert.ok(r.of === 3 && r.done === 0 && r.want.length > 0);
  const some = (q, k) => k === 'left' ? [c] : q.spending !== p.spending ? { failed: true } : first;
  r = T.read(p, first, some); assert.equal(r.lost, true); assert.ok(!r.moves.some(m => m.id === 'spend')); assert.equal(r.done, 3);
  r = T.read(p, first, () => null, { list: false }); assert.deepEqual(r.want.map(w => w.kind), ['left']);
});
test('V20.10: when a change makes the other one the harder case, each person is compared with their own score', () => {
  const x = (who, score, v) => ({ who, age: 80, otherAge: 78, endAge: 92, score, exact: score, verdict: v, word: A.verdictForRate(score).verdictWord }), first = { score: 86, exact: 86, verdict: 'yellow', word: 'Tight' };
  const before = [x('user', 81, 'yellow'), x('spouse', 86, 'yellow')], after = [x('user', 95, 'green'), x('spouse', 82, 'yellow')];
  const r = T.read(PENSION, first, (q, k) => k === 'left' ? (q === PENSION ? before : after) : { ...first, score: 82, exact: 82 }, { all: true }), m = r.moves[0];
  assert.equal(m.second.who, 'spouse'); assert.equal(T.change(m, r), -4, 'not +1, which is somebody else\u2019s 81');
  assert.equal(T.trade(m, r), 'A trade: 4 points less together.'); assert.equal(T.turned(m, r), 'After this, the harder case is you alone, at 82 instead of 86. Your partner alone would go from 81 to 95.');
  assert.equal(T.change(r.all, r), -4); assert.equal(T.turned(r.all, r), T.turned(m, r)); assert.equal(T.now(r, { who: 'spouse' }).score, 86); assert.equal(T.now({ cases: [before[0]] }, { who: 'spouse' }), null);
  assert.equal(T.turned({ ...m, second: after[0] }, r), '');
});
test('V20.10: a change that takes the lower score down is not offered, and not in "All together"', () => {
  const now = { who: 'user', age: 80, otherAge: 78, endAge: 92, score: 82, exact: 82, verdict: 'yellow', word: 'Tight' }, first = { score: 93, exact: 93, verdict: 'green', word: 'On Track' };
  const say = (q, k) => { const hurt = q.ssClaimAge === 70 || q.spouseClaimAge === 70; return k === 'left' ? [q === PENSION ? now : { ...now, score: hurt ? 71 : 98, exact: hurt ? 71 : 98 }] : { ...first, score: 99, exact: 99 }; };
  const r = T.read(PENSION, first, say, { all: true }); assert.deepEqual(r.moves.map(x => x.id).sort(), ['delay', 'spend']); assert.equal(r.held, true); assert.equal(r.all.second.score, 98);
  const none = T.read(PENSION, first, (q, k) => k === 'left' ? [q === PENSION ? now : { ...now, score: 71, exact: 71 }] : { ...first, score: 99, exact: 99 }); assert.equal(none.moves.length, 0);
  assert.match(T.movesTitle(none).lead, /^No change we test helps without taking your lower score down\./);
});
test('V20.10: "All together" is every listed change at once', async () => {
  const r = await finish(SAME, { all: true }), p = Object.assign({}, SAME, ...r.moves.map(m => m.patch));
  assert.equal(r.all.both.score, (await score(norm(p))).score); assert.equal(r.all.second.exact, T.harder(await left(norm(p))).exact);
});

// ---- the words ------------------------------------------------------------------------------------
const V = { green: 95, yellow: 85, orange: 70, red: 40 }, at = (v, who) => ({ who: who || 'user', age: 80, otherAge: 67, endAge: 92, score: V[v], exact: V[v] + 0.4, verdict: v, word: A.verdictForRate(V[v]).verdictWord });
test('V20.10: no sentence reassures a couple whose second score is low', () => {
  const own = A.verdictForRate(95).verdictBlurb; assert.match(own, /without changes/);
  for (const a of Object.keys(V)) for (const b of Object.keys(V)) for (const who of ['user', 'spouse']) {
    const f = { score: V[a], exact: V[a] + 0.4, verdict: a }, s = at(b, who), said = T.blurb(f, s, own), head = T.headline(f, s);
    if (b !== 'green' && V[b] <= V[a]) { assert.doesNotMatch(said, a === 'green' ? /without changes/ : /^$/); assert.match(said, new RegExp('alone would run out of money in about ' + (100 - V[b]) + '% of simulations')); if (a === 'green') assert.match(said, /^Together, your plan has strong odds\. /); }
    if (a !== b) assert.match(head, new RegExp('for ' + (who === 'user' ? 'your partner' : 'you') + ' alone\\.$')); else assert.match(head, /either way\.$/);
  }
  assert.doesNotMatch(T.blurb({ verdict: 'green' }, null, own), /without changes|strong/, 'nor while the second is on its way');
  assert.equal(T.headline({ verdict: 'green' }, null), 'On track together.');
  // Results used to say both of these to a couple (V20.9), and one person's page still does.
  assert.equal(T.headline({ verdict: 'green' }, at('orange'), true), 'On track together, with spending cuts. Shaky for your partner alone.'); assert.equal(T.headline({ verdict: 'green' }, at('green'), true), 'On track either way, with spending cuts.');
  assert.match(T.blurb({ verdict: 'green' }, at('orange'), 'Your plan has strong odds. Automatic adjustments reduced spending in 60% of simulations.'), /^Together, your plan has strong odds\. Automatic adjustments reduced spending in 60% of simulations\. Your partner alone would run out of money/);
  assert.equal(T.blurb({ verdict: 'green' }, false, own), 'Together, your plan has strong odds. We couldn\u2019t work out the score for one of you alone.');
  assert.equal(T.blurb({ verdict: 'green' }, { ...at('red'), score: 0 }, own).includes('almost every simulation'), true);
});
test('V20.10: with money to leave, a low second score says it may be that money and not a bill', async () => {
  const p = norm({ currentAge: 66, spouseAge: 65, retireAge: 67, spouseRetireAge: 66, endAge: 90, userPreTax: 900000, taxable: 200000, userRoth: 0, spousePreTax: 0, spouseRoth: 0, salary: 0, spouseSalary: 0, spending: 88000, propertyTax: 4000, legacyGoal: 1500000, ssBenefit: 34000, spouseSS: 24000, ssClaimAge: 67, spouseClaimAge: 67, pension: 30000, enablePensionCOLA: true, numPaths: 600 });
  const c = T.harder(await left(p)); assert.equal(c.goal, 1500000); assert.equal(c.cause, 'legacy');
  assert.match(T.blurb({ verdict: 'green' }, c, ''), /In about \d+% of simulations, your partner alone would run out of money or leave less than \$1\.50M\. Mostly it\u2019s the \$1\.50M that falls short, not the bills\./);
  assert.equal((await left(GAP))[0].goal, undefined);
});
test('V20.10: why the second score differs, and when the two can\u2019t be compared', () => {
  const c = ME.survivorCases(PENSION).map(x => ({ ...x, score: 55, exact: 55 }));
  assert.equal(T.why(PENSION, c[0], { score: 98 }, [c[0], { ...c[1], score: 99 }]), 'Your partner, then 78, would keep the bigger Social Security check and half of your pension, spend 20% less day to day, and need the money to last to age 92. If your partner died at 80 instead, you alone would score 99%.');
  assert.match(T.why(PENSION, c[0], { score: 98 }, c), / you alone would score the same\.$/);
  assert.equal(T.guess(PENSION, c[0]), 'We assume half of your pension goes on to them until you say. It could be all or none, which would change this score. The pension papers say which, once it\u2019s chosen.'); assert.equal(T.guess(PENSION, c[1]), '');
  assert.equal(T.why(PENSION, c[1], { score: 40 }), 'You, then 82, would keep the bigger Social Security check, spend 20% less day to day, and need the money to last to age 92.', 'no comparison when the years differ');
  assert.match(T.why(PENSION, c[0], { score: 40 }), / This score is higher than the one together because one person costs less to support\.$/);
  assert.equal(T.years(PENSION, c[1]), 'The first score covers 2 years more than this one, which stops when you\u2019re 92.');
  // Nothing to keep from someone who had none: the one left's own check, once it starts.
  const none = (o) => { const q = norm({ ...GAP, ssBenefit: 0, spouseSS: 15000, ...o }); return T.why(q, ME.survivorCases(q)[0]); };
  assert.match(none({}), /keep their own Social Security check,/); assert.match(none({ spouseClaimAge: 70 }), /would get their own Social Security from 70, spend/); assert.doesNotMatch(none({ spouseSS: 0 }), /Social Security/);
  // An annuity or rent is halved too, while it's still coming in; pay from work just stops.
  const rent = (o) => T.why(norm({ ...PENSION, pension: 0, enablePartTime: true, partTimeIncome: 20000, partTimeStartAge: 66, partTimeEndAge: 92, partTimeType: 'other', ...o }), c[0]);
  assert.match(rent({}), /check and half of your annuity or rent,/); assert.match(rent({ pension: 9000 }), /half of your pension and annuity or rent,/); assert.doesNotMatch(rent({ partTimeType: 'work' }), /half/); assert.doesNotMatch(rent({ partTimeEndAge: 75 }), /half/);
  // No survivor's check before 60.
  const far = norm({ ...GAP, currentAge: 70, retireAge: 71, spouseAge: 46, spouseRetireAge: 47 }); assert.match(T.why(far, ME.survivorCases(far)[0]), /^Your partner, then 56, would get no Social Security check until 60 at the earliest, spend 20% less day to day, and need/);
  assert.equal(T.years(GAP, ME.survivorCases(GAP)[0]), '');
  const old = norm({ ...GAP, coverPartner: false }); assert.equal(T.years(old, ME.survivorCases(old)[0]), 'The first score stops when your partner is 79. This one goes on until they\u2019re 92, so it has 13 years more to cover.');
  assert.equal(T.span(old), 'until your partner is 79'); assert.equal(T.span(GAP), 'if you both live long lives'); assert.equal(T.span(norm({ ...PENSION, coverPartner: false })), 'until your partner is 90');
});
test('V20.10: what the second score counts, one case or two', () => {
  const one = T.about(GAP, { second: { ...ME.survivorCases(GAP)[0], score: 60 }, cases: ME.survivorCases(GAP).map(x => ({ ...x, score: 60 })) });
  assert.match(one.pick, /^We test only this one\. We don\u2019t test your partner dying first\. You would be 93 when your partner reached 80, and we test the one left only to age 92\.$/); assert.ok(!one.facts.some(f => f[0] === 'Pension'));
  const two = T.about(PENSION, { second: { ...ME.survivorCases(PENSION)[0], score: 55 }, cases: ME.survivorCases(PENSION).map(x => ({ ...x, score: 55 })) });
  assert.equal(two.cases.length, 2); assert.equal(two.pick, 'Results shows the lower of the two.'); assert.ok(two.facts.some(f => f[0] === 'Pension')); assert.match(two.out, /Life insurance/);
});

// ---- where it shows -------------------------------------------------------------------------------
test('V20.10: one person, and a plan too short for the check, get no second score', async () => {
  for (const p of [norm({ hasPartner: false }), norm({ currentAge: 60, retireAge: 65, endAge: 78, spouseAge: 60 })]) {
    assert.equal(T.applies(p), false); const r = T.read(p, { score: 90 }, () => { throw Error('asked'); }); assert.equal(r.on, false); assert.equal(r.want.length, 0);
  }
  assert.equal(T.applies(GAP), true); assert.equal(T.applies(D), true, 'the sample is a couple');
});
test('V20.10: the "If you died at 80" row left the what-if list for the top of the page', () => {
  const UI = loadBuilders(ME).window, r = { params: GAP, whatIf: { base: 90, survivor: null, ssCut: { percent: 22, year: 2033, rate: 50 }, health: { rate: 60 } } };
  UI.useTwoScores = () => {}; assert.deepEqual(plain(UI.cvWhatIfRows(r).map(x => x.key)), ['ssCut', 'health']);
  const b = UI.cvBlurb; UI.TwoScores = T; const own = { verdictBlurb: 'OWN' }, plan = { left: [], isSample: false };
  assert.equal(b(plan, own, null), 'OWN'); assert.equal(b(plan, own, { on: false }), 'OWN'); assert.match(b(plan, own, { on: true, first: { verdict: 'green' }, second: at('red') }), /run out of money/);
  assert.match(b({ left: [{ key: 'salary' }], isSample: false }, own, { on: true }), /either score yet/);
  assert.match(b({ left: [{ key: 'salary' }], isSample: false }, own, { on: true }), /still our example/, 'an unfinished plan still says so first');
});
test('V20.10: both layouts and Try Changes draw the same pieces, for couples only', () => {
  const lap = read('cover-app', 'compass-cover.jsx'), ph = read('cover-app', 'cover-mobile.jsx');
  for (const [name, src] of [['laptop', lap], ['phone', ph]]) {
    assert.match(src, /\{pair && <window\.SecondBlock two=\{two\} params=\{params\}/, name); assert.match(src, /\{listed && <(section|div) data-moves=""[^\n]*<window\.TwoMoves two=\{two\}/, name);
    assert.match(src, /listed \? \{ moves: \[\] \} : (window\.MockEngine|ME)\.computeMoves\(/, name + ': one person\u2019s moves still come from computeMoves');
    assert.ok(src.indexOf('window.SecondBlock') < src.indexOf('{pair && <strong'), name + ': the second score comes right after the first verdict');
  }
  assert.match(lap, /const card = typeof props\.stageLever === 'object'/, 'a card stages the change it scored');
  assert.match(lap, /tryTwo\.on && <window\.SecondScore c=\{tryTwo\.second\}/);
});
test('V20.10: the lines lower down say when they are about the two of you together', () => {
  const UI = loadBuilders(ME).window, r = { sustainableChecked: true, sustainableSpending: 64000 };
  assert.equal(UI.cvSafeFact(GAP, r).label, 'Safe to spend', 'no second score on the page, no change');
  UI.useTwoScores = () => {}; UI.TwoScores = T; assert.equal(UI.cvPair(GAP), true); assert.equal(UI.cvPair(norm({ hasPartner: false })), false);
  const f = UI.cvSafeFact(GAP, r); assert.equal(f.label, 'Safe to spend together'); assert.match(f.sub, /one of you alone may need to spend less$/); assert.equal(f.value, '$64,000/yr');
  assert.equal(UI.cvSafeFact(norm({ hasPartner: false }), r).label, 'Safe to spend');
});
test('V20.10: with an old or missing file beside it, the second score stays away instead of breaking Results', () => {
  const code = require('../vendor/babel.min.js').transform(read('cover-app', 'two-scores.jsx'), { presets: ['react'] }).code, all = () => ({ TwoScores: T, ScorePool: { kinds: true }, cvStyles: {}, cvUsePoolTick() {}, MockEngine: { survivorAsync() {}, goesOn() {} } });
  const load = (w) => { new Function('window', 'React', code)(w, {}); return typeof w.useTwoScores; };
  assert.equal(load(all()), 'function');
  for (const gone of [w => { delete w.TwoScores; }, w => { delete w.ScorePool; }, w => { w.ScorePool = {}; }, w => { delete w.cvUsePoolTick; }, w => { w.MockEngine = {}; }]) { const w = all(); gone(w); assert.equal(load(w), 'undefined'); }
});
test('V20.10: a detail someone opens goes ahead of the couple\u2019s list, which asks again on every redraw', () => {
  const sent = [], win = { setTimeout: () => 0, clearTimeout() {}, Worker: class { postMessage(m) { if (m === 'hello') { this.onmessage({ data: { ready: true, shares: true } }); return; } sent.push(m); this.last = m; sent.w = this; } terminate() {} } };
  const m = { exports: {} }; new Function('window', 'module', read('cover-app', 'short-start.js'))(win, m); const P = m.exports.ScorePool, plan = (n) => ({ n }), list = {}, detail = {};
  const ask = () => [1, 2, 3, 4].map(n => P.want(plan(n), list, true)); ask(); P.want(plan(9), detail, true); ask();
  sent.w.onmessage({ data: { key: sent[0].key, r: { score: 1 } } }); assert.equal(sent[1].plan.n, 9);
});
test('V20.10: the background scorer answers both kinds, and an old worker\u2019s answer is not taken for a list', async () => {
  const dir = path.join(__dirname, '..', 'cover-app'), shim = `const { parentPort } = require('node:worker_threads'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
    globalThis.self = globalThis; globalThis.addEventListener = () => {}; globalThis.postMessage = m => parentPort.postMessage(m); globalThis.importScripts = (...f) => f.forEach(x => vm.runInThisContext(fs.readFileSync(path.join(${JSON.stringify(dir)}, x.split('?')[0]), 'utf8')));
    vm.runInThisContext(fs.readFileSync(path.join(${JSON.stringify(dir)}, 'score-worker.js'), 'utf8')); parentPort.on('message', d => globalThis.onmessage({ data: d }));`;
  const w = new Worker(shim, { eval: true }), ask = (m) => new Promise(r => { w.once('message', r); w.postMessage(m); }), p = plain(norm({ ...GAP, numPaths: 500 }));
  const l = await ask({ key: 'a', plan: p, kind: 'left' }), s = await ask({ key: 'b', plan: p }); await w.terminate();
  assert.deepEqual(plain(l.r), plain(await left(p))); assert.deepEqual(s.r, await score(p));
  // The pool: the two kinds are kept apart, and the page works them out itself when there are no workers.
  const load = (win) => { const m = { exports: {} }; new Function('window', 'module', read('cover-app', 'short-start.js'))(win, m); m.exports.engine = ME; return m.exports.ScorePool; };
  const until = async (f) => { for (let i = 0; i < 2000; i++) { const v = f(); if (v) return v; await new Promise(r => setTimeout(r, 5)); } throw Error('never came'); };
  const page = load({ setTimeout, clearTimeout, Worker: class { constructor() { throw Error('none'); } } }); page.want(p, 'me', true, 'left'); page.want(p, 'me');
  assert.deepEqual(plain(await until(() => page.peek(p, 'left'))), plain(l.r)); assert.equal((await until(() => page.peek(p))).score, s.r.score);
  const fake = (hello) => load({ setTimeout, clearTimeout, Worker: class { postMessage(m) { setTimeout(() => this.onmessage({ data: m === 'hello' ? hello : { key: m.key, r: { score: 90 } } }), 1); } terminate() {} } }), bad = fake({ ready: true, shares: true }), old = fake({ ready: true }); bad.want(p, 'me', true, 'left'); old.want(p, 'me', true, 'left');
  assert.deepEqual(await until(() => bad.peek(p, 'left')), { failed: true });
  assert.deepEqual(plain(await until(() => old.peek(p, 'left'))), plain(l.r), 'V20.11: a worker from before the pension question isn\u2019t used at all');
});
