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
  for (const p of couples(8, 3)) {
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
  assert.equal(T.trade(mine), `A trade: it takes ${T.pts(mine.d1)} off the first score and adds ${mine.d2} to the second.`);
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
  assert.equal(T.trade(m('x', 4, -3)), 'A trade: it adds 4 points to the first score and takes 3 off the second.'); assert.equal(T.trade(m('x', 4, 0)), '');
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
    if (b !== 'green' && V[b] <= V[a]) { assert.doesNotMatch(said, a === 'green' ? /without changes/ : /^$/); assert.match(said, new RegExp('alone would fall short in about ' + (100 - V[b]) + ' of 100 simulations')); }
    if (a !== b) assert.match(head, new RegExp('for ' + (who === 'user' ? 'your partner' : 'you') + ' alone\\.$')); else assert.match(head, /either way\.$/);
  }
  assert.doesNotMatch(T.blurb({ verdict: 'green' }, null, own), /without changes|strong/, 'nor while the second is on its way');
  assert.equal(T.headline({ verdict: 'green' }, null), 'On track together.');
  assert.equal(T.blurb({ verdict: 'green' }, { ...at('red'), score: 0 }, own).includes('almost every simulation'), true);
});
test('V20.10: why the second score differs, and when the two can\u2019t be compared', () => {
  const c = ME.survivorCases(PENSION).map(x => ({ ...x, score: 55, exact: 55 }));
  assert.equal(T.why(PENSION, c[0], { score: 98 }), 'On their own, your partner would have one Social Security check instead of two and half of your pension, and spend 20% less.');
  assert.equal(T.why(PENSION, c[1], { score: 40 }), 'On your own, you would have one Social Security check instead of two, and spend 20% less.', 'no comparison when the years differ');
  assert.match(T.why(PENSION, c[0], { score: 40 }), / The second score is higher because one person spends less\.$/);
  assert.match(T.years(PENSION, c[1]), /The first covers 2 years more\.$/);
  assert.equal(T.years(GAP, ME.survivorCases(GAP)[0]), '');
  const old = norm({ ...GAP, coverPartner: false }); assert.equal(T.years(old, ME.survivorCases(old)[0]), 'The two scores don\u2019t cover the same years, so don\u2019t compare them. The first stops 13 years sooner, when your partner is 79.');
});
test('V20.10: what the second score counts, one case or two', () => {
  const one = T.about(GAP, { second: { ...ME.survivorCases(GAP)[0], score: 60 }, cases: ME.survivorCases(GAP).map(x => ({ ...x, score: 60 })) });
  assert.match(one.pick, /^Compass tests only this one\. By the time your partner reached 80, you would be 93, and you\u2019re planning to age 92\.$/); assert.ok(!one.facts.some(f => f[0] === 'Pension'));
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
  assert.equal(b(plan, own, null), 'OWN'); assert.equal(b(plan, own, { on: false }), 'OWN'); assert.match(b(plan, own, { on: true, first: { verdict: 'green' }, second: at('red') }), /fall short/);
  assert.match(b({ left: [{ key: 'salary' }], isSample: false }, own, { on: true }), /still our example/, 'an unfinished plan still says so first');
});
test('V20.10: both layouts and Try Changes draw the same pieces, for couples only', () => {
  const lap = read('cover-app', 'compass-cover.jsx'), ph = read('cover-app', 'cover-mobile.jsx');
  for (const [name, src] of [['laptop', lap], ['phone', ph]]) {
    assert.match(src, /\{pair && <window\.SecondBlock two=\{two\} params=\{params\}/, name); assert.match(src, /\{pair && <(section|div) data-moves=""[^\n]*<window\.TwoMoves two=\{two\}/, name);
    assert.match(src, /pair \? \{ moves: \[\] \} : (window\.MockEngine|ME)\.computeMoves\(/, name + ': one person\u2019s moves still come from computeMoves');
    assert.ok(src.indexOf('window.SecondBlock') < src.indexOf('{pair && <strong'), name + ': the second score comes right after the first verdict');
  }
  assert.match(lap, /const card = typeof props\.stageLever === 'object'/, 'a card stages the change it scored');
  assert.match(lap, /tryTwo\.on && <window\.SecondScore c=\{tryTwo\.second\}/);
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
  const old = load({ setTimeout, clearTimeout, Worker: class { postMessage(m) { setTimeout(() => this.onmessage({ data: m === 'hello' ? { ready: true } : { key: m.key, r: { score: 90 } } }), 1); } terminate() {} } }); old.want(p, 'me', true, 'left');
  assert.deepEqual(await until(() => old.peek(p, 'left')), { failed: true });
});
