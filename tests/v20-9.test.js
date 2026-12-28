// tests/v20-9.test.js -- V20.9: nine small fixes. No plan's score may move.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { loadAdapter } = require('./audit-helpers.js');
const { loadBuilders } = require('./ui-builders-helper.js');
const PR = require('../cover-app/plan-refresh.js');
const S = require('../cover-app/short-start.js');
const A = loadAdapter(), ME = A.engine, D = A.DEFAULTS, UI = loadBuilders(ME).window;
S.engine = ME; S.refresh = PR;
const read = (...p) => fs.readFileSync(path.join(__dirname, '..', ...p), 'utf8');
const norm = (p) => A.normalizeParams({ ...D, ...p }).params, plain = (x) => JSON.parse(JSON.stringify(x));
const LAYOUTS = ['cover-inputs.jsx', 'cover-mobile.jsx'];
const mine = { hasPartner: false, currentAge: 58, retireAge: 66, propertyTax: 6000 };

// ---- 1. Try Changes keeps what's being tried ------------------------------------------------------------------
const now = (kept, p) => plain(UI.cvTriedNow(kept, p));
test('V20.9 Try Changes: the dials being tried survive a look at another page, and an unrelated edit', () => {
  const p = norm(mine), kept = UI.cvTriedKeep({ retireAge: 70, spending: 60000 }, p);
  assert.deepEqual(now(kept, p), { retireAge: 70, spending: 60000 });
  assert.deepEqual(now(kept, norm({ ...mine, userPreTax: 700000, salary: 99000 })), { retireAge: 70, spending: 60000 }, 'savings and pay are not dials');
  assert.equal(UI.cvTriedKeep({}, p), null, 'nothing moved, nothing kept'); assert.deepEqual(now(null, p), {});
});
test('V20.9 Try Changes: an old plan\u2019s figure is never shown as something being tried', () => {
  const p = norm(mine), kept = UI.cvTriedKeep({ retireAge: 70, spending: 60000 }, p);
  assert.deepEqual(now(kept, norm({ ...mine, retireAge: 64 })), { spending: 60000 }, 'they set that one themselves since');
  assert.deepEqual(now(kept, norm({ ...mine, retireAge: 70 })), { spending: 60000 }, 'the plan has it now');
  assert.deepEqual(now(kept, norm({ ...mine, currentAge: 59 })), {}, 'another age'); assert.deepEqual(now(kept, norm({ ...mine, hasPartner: true })), {}, 'a second person');
  const two = { ...mine, hasPartner: true, spouseAge: 55 }, k2 = UI.cvTriedKeep({ spouseClaimAge: 70 }, norm(two));
  assert.deepEqual(now(k2, norm(two)), { spouseClaimAge: 70 }); assert.deepEqual(now(k2, norm({ ...two, spouseAge: 56 })), {}); assert.deepEqual(now(k2, norm(mine)), {});
  assert.deepEqual(now(UI.cvTriedKeep({ retireAge: 70 }, norm({})), norm({ salary: 90000 })), {}, 'tried on the sample, which this no longer is');
  assert.deepEqual(plain(Object.keys(kept)), ['on', 'from', 'set', 'held', 'card']); assert.deepEqual(plain(Object.keys(kept.set)), ['retireAge', 'spending'], 'only the dials, never a copy of the plan');
});
test('V20.9 Try Changes: a dial dropped because the plan changed is gone for good', () => {
  const p = norm(mine), kept = UI.cvTriedKeep({ retireAge: 70, spending: 60000 }, p), at63 = norm({ ...mine, retireAge: 63 }), pruned = UI.cvTriedPrune(kept, at63);
  assert.equal(UI.cvTriedPrune(kept, norm({ ...mine, salary: 99000 })), kept, 'nothing dropped, nothing changed'); assert.equal(UI.cvTriedPrune(null, p), null);
  assert.deepEqual(now(pruned, p), { spending: 60000 }, 'the plan says 66 again, and 70 stays gone');
  assert.equal(UI.cvTriedPrune(kept, norm({ ...mine, currentAge: 50 })), null, 'someone else');
});
test('V20.9 Try Changes: "already trying" is said only while both the card\u2019s change and an earlier one are on', () => {
  const p = norm(mine), at = { on: 'x', set: { spending: 65000, retireAge: 68 }, held: ['spending'], card: ['retireAge'] }, said = (set, was = at) => { const k = UI.cvTriedKeep(set, p, was); return !!(k && k.held.length && k.card.length); };
  assert.ok(said({ spending: 65000, retireAge: 68 })); assert.ok(said({ spending: 65000, retireAge: 68, ssClaimAge: 69 }), 'a third dial changes nothing');
  assert.ok(!said({ retireAge: 68 }), 'the earlier one put back'); assert.ok(!said({ spending: 61000, retireAge: 68 }), 'or typed again');
  assert.ok(!said({ spending: 65000, ssClaimAge: 69 }), 'the card\u2019s put back, another moved'); assert.ok(!said({})); assert.ok(!said({ spending: 1 }, null), 'after Reset all, a new dial');
});
test('V20.9 Try Changes: the app shell holds it in memory, and a file or a new plan clears it', () => {
  const page = read('index.html');
  assert.match(page, /const \[tried, setTried\] = useState\(null\);/); assert.match(page, /if \(!same\) setTried\(null\);/); assert.match(page, /setTried\(null\);[^\n]*\n\s*setParamsRaw\(theirs\);/, 'and so does a plan from another tab'); assert.match(page, /setTried\(k => window\.cvTriedPrune\(k, params\)\); \}, \[params\]\)/); assert.match(page, /<CoverAdjust \{\.\.\.shared\} tried=\{tried\} onTry=\{setTried\}/);
  assert.ok(!/(setItem|storeOrDrop)\([^\n]*tried/.test(page), 'never stored');
  assert.match(page, /const same = !startingNew\.current && !\(window\.CompassIO \|\| \{\}\)\._justLoaded;/, 'same = an edit, not a different plan');
});

// ---- 2. A partner with no pay ---------------------------------------------------------------------------------
const pair = { ...mine, hasPartner: true, spouseAge: 57, spouseRetireAge: 65, salary: 90000, spouseSalary: 0, spouseSS: 0, userPreTax: 300000, numPaths: 400 };
const warns = (p) => PR.findConflicts(p).some(c => c.id === 'partnerNoPay' || c.id === 'youNoPay');
test('V20.9 partner with no pay: Compass\u2019s own "retire later" no longer ends in a warning', () => {
  const p = norm(pair); assert.ok(!warns(p)); assert.deepEqual(plain(ME.retirePatch(p, 68)), { retireAge: 68, spouseRetireAge: 67 });
  assert.ok(!warns(norm({ ...p, ...ME.retirePatch(p, 68) }))); assert.ok(warns(norm({ ...p, retireAge: 68 })), 'the date left behind is still worth a warning');
  let seed = 9; const r = (a, b) => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return a + seed % (b - a + 1); };
  for (let i = 0; i < 400; i++) {
    const c = r(30, 74), mate = r(30, 74), stop = r(c + 1, 80), q = norm({ ...pair, currentAge: c, spouseAge: mate, retireAge: stop, spouseRetireAge: Math.max(mate + 1, mate + stop - c) });
    if (warns(q) || mate + stop - c > 101) continue;
    for (let age = q.currentAge + 1; age <= 80; age++) { const next = norm({ ...q, ...ME.retirePatch(q, age) }); assert.ok(!warns(next), JSON.stringify([c, mate, q.retireAge, q.spouseRetireAge, age, next.spouseRetireAge])); }
  }
});
test('V20.9 partner with no pay: every other plan moves one date, as before', () => {
  const only = (o, age = 68) => assert.deepEqual(plain(ME.retirePatch(norm({ ...pair, ...o }), age)), { retireAge: age }, JSON.stringify(o));
  only({ spouseSalary: 40000 }); only({ hasPartner: false }); only({ spouseRetireAge: 63 }); only({ salary: 0 });
  const older = norm({ ...pair, spouseAge: 70, spouseRetireAge: 78 }); assert.deepEqual([68, 69, 72].map(a => ME.retirePatch(older, a).spouseRetireAge), [80, 80, 80], 'past 80 it stops at the end of the box, not back at 78');
});
test('V20.9 partner with no pay: the card, the suggested move and the plan you get agree', () => {
  const p = norm(pair), base = ME.compute(p), moves = ME.computeMoves(p, base.successRate, { includeCombined: true }), delay = moves.moves.find(m => m.id === 'delay');
  assert.equal(ME.compute(norm({ ...p, ...ME.retirePatch(p, 68) })).successRate, delay.rate, 'the card\u2019s number is the number it gives');
  assert.match(delay.detail, /^Retire at 68 instead of 66, and your partner at 67$/);
  const ss = moves.moves.find(m => m.id === 'ss'), all = { ...p, ...ME.retirePatch(p, 68), spending: Math.round(p.spending * 0.9 / 1000) * 1000, ...(ss.delta >= 0 ? ss.claim : {}) };
  assert.equal(ME.compute(norm(all)).successRate, moves.combined.rate, '"All together" too');
  const r55 = norm({ hasPartner: true, currentAge: 48, retireAge: 52, spouseAge: 48, spouseRetireAge: 52, salary: 150000, spouseSalary: 0, spouseSS: 0, userPreTax: 300000, spousePreTax: 1200000, taxable: 50000, spending: 65000, spouseRule55: 'all', propertyTax: 6000, numPaths: 400 });
  const m55 = ME.computeMoves(r55, null, { includeCombined: true }), w55 = m55.moves.find(m => m.id === 'ss');
  assert.equal(ME.compute(norm({ ...r55, ...ME.retirePatch(r55, 54), spending: 59000, ...(w55 && w55.delta >= 0 ? w55.claim : {}) })).successRate, m55.combined.rate, 'and when the new date changes a savings rule');
  assert.doesNotMatch(ME.computeMoves(norm({ ...pair, spouseSalary: 40000 }), 50).moves[0].detail, /partner/);
  const cs = read('cover-app', 'compass-cover.jsx');
  assert.match(cs, /Object\.assign\(at, window\.MockEngine\.retirePatch\(params, draft\.retireAge\)\)/); assert.match(cs, /mateMoves \? \{ \.\.\.draft, spouseRetireAge: sc\.spouseRetireAge \} : draft/, 'what is used is what was scored');
});
test('V20.9 partner with no pay: the same rule as the short path', () => {
  const p = norm(pair); for (const age of [60, 64, 68, 72]) assert.equal(S.ShortStart.write(p, 'retireAge', age).spouseRetireAge, ME.retirePatch(p, age).spouseRetireAge);
});

// ---- 3 to 5. Boxes ----------------------------------------------------------------------------------------------
test('V20.9 rent: a yearly rent too big for the box says what to do, on the short path too', () => {
  const f = S.ShortStart.fields(2, norm({ housingType: 'rent' })).find(x => x.k === 'monthlyRent'); assert.deepEqual([f.ask, f.high, f.max], ['rent', 'rent', 20000]);
  assert.match(read('cover-app', 'short-start.jsx'), /f\.high === 'rent' \? 'For a yearly rent, divide it by 12\.'/);
  for (const l of LAYOUTS) assert.match(read('cover-app', l), /label="Rent \/ mo"[^\n]*aboveMax="For a yearly rent, divide it by 12\."/, l);
});
test('V20.9 examples: typing 0 over our $0 makes it theirs', () => {
  const ui = read('cover-app', 'retire-ui.jsx'); assert.match(ui, /onInput=\{\(\) => \{ typedRef\.current = true; \}\}/); assert.match(ui.split("e.key === 'Escape'")[1].slice(0, 200), /typedRef\.current = false/, 'Escape takes it back');
});
test('V20.9 state tax: two decimals in every box, and a one-decimal rate looks and scores the same', () => {
  const short = S.ShortStart.fields(4, norm({ stateTaxRate: 4 })).find(f => f.k === 'stateTaxRate'); assert.equal(short.precision, 2);
  for (const l of LAYOUTS) assert.match(read('cover-app', l), /value=\{params\.stateTaxRate\} step=\{0\.5\} precision=\{2\} min=\{0\} max=\{14\}\s+onChange=\{v => update\('stateTaxRate', Math\.round\(v \* 100\) \/ 100\)\} format=\{window\.cvTaxRate\}/, l);
  const window = { MockEngine: ME, PlanRefresh: PR }, React = { createContext: () => ({}) };
  vm.runInNewContext(require('../vendor/babel.min.js').transform(read('cover-app', 'retire-ui.jsx'), { presets: ['react'] }).code, { window, React, console, Math, JSON });
  for (let t = 0; t <= 140; t++) assert.equal(window.cvTaxRate(t / 10), (t / 10).toFixed(1));
  assert.deepEqual([4.95, 3.07, 5.25, 0.01].map(window.cvTaxRate), ['4.95', '3.07', '5.25', '0.01']);
  assert.equal(norm({ stateTaxRate: 4.95 }).stateTaxRate, 4.95); assert.equal(UI.cvStateTaxFact({ stateTaxRate: 4.95 }).value, '4.95%');
  const rate = (r) => ME.compute(norm({ ...mine, stateTaxRate: r, userPreTax: 2000000, numPaths: 100 })).medianLegacy; assert.ok(rate(4.9) > rate(4.95) && rate(4.95) > rate(5), 'and the second decimal counts');
});

// ---- 6. The score and the sentence under it -------------------------------------------------------------------
test('V20.9 score: the sentences beside it round the same way, for every count', () => {
  const n = 5000, num = (t) => (/under/.test(t) ? 0 : /over/.test(t) ? 100 : parseInt(t, 10));
  for (let ok = 0; ok <= n; ok++) {
    const score = Math.floor(ok * 100 / n), c = ME.coveredText(ok, n), u = ME.unpaidText(n - ok, n);
    if (ok && ok < n) { assert.notEqual(c, '0%'); assert.notEqual(c, '100%'); assert.notEqual(u, '0%'); assert.notEqual(u, '100%'); }
    assert.equal(num(c), score, String(ok)); if (score < 99 || ok === n) assert.equal(num(u), 100 - score, String(ok)); else assert.ok(num(u) <= 1);
  }
  assert.deepEqual([ME.coveredText(3431, n), ME.unpaidText(1569, n), ME.unpaidText(20, n), ME.unpaidText(4990, n), ME.coveredText(0, n), ME.unpaidText(0, n)], ['68%', '32%', 'under 1%', 'over 99%', '0%', '0%']);
});
test('V20.9 score: the sentence, the outcomes line and the verdict all use it', () => {
  const at = (funded, o = {}) => ({ outcomeCounts: { n: 5000, funded, success: funded, startedAtZero: 0, depleted: 0 }, params: norm(mine), depletionSummary: { failedCount: 5000 - funded, n: 5000, everDepletedShare: Math.round((5000 - funded) / 50) }, ...o });
  assert.match(UI.cvDangerLine(at(3431)), /runs out in 32% of the simulations/); assert.match(UI.cvOutcomes(at(3431)).riskLine, /ran out in 32% of simulations/);
  assert.match(UI.cvDangerLine(at(1580)), /runs out in 69% of the simulations/, 'a score of 31'); assert.match(UI.cvDangerLine(at(4999)), /runs out in under 1% of the simulations/);
  // Real plans: whatever number of futures a sentence gives, it is the score or what the score leaves.
  let seen = 0; for (const spending of [50000, 60000, 65000, 70000, 80000, 95000]) for (const legacyGoal of [0, 300000]) {
    const r = ME.compute(norm({ ...mine, spending, legacyGoal, numPaths: 300 })), c = r.outcomeCounts, covered = Math.floor(c.funded * 100 / c.n);
    for (const m of (UI.cvDangerLine(r) + ' ' + UI.cvOutcomes(r).riskLine).matchAll(/(ran out|runs out|down to)(?: in)? (\d+)%/g)) { assert.equal(+m[2], m[1] !== 'down to' ? 100 - covered : covered); seen++; }
    if (r.failCause) { const said = [...r.verdictBlurb.matchAll(/(\d+)% (?:of simulations|also)/g)].map(m => +m[1]); assert.ok(said.includes(r.successRate) && said.includes(covered), r.verdictBlurb + ' ' + r.successRate); seen++; }
  }
  assert.ok(seen >= 10, String(seen));
  assert.match(read('cover-app', 'compass-cover.jsx'), /\(ME\.unpaidText \|\| ME\.shareText\)\(c\.depleted, n\)/, 'the same futures read the same in "Used up savings"');
});

// ---- 7 to 9 -----------------------------------------------------------------------------------------------------
test('V20.9 "i" buttons: 44 pixels to tap, 15 to look at, and nothing around them moves', () => {
  const src = read('cover-app', 'retire-ui.jsx').split('function InfoTip(')[1].split('function DiffChip')[0];
  assert.match(src, /position: 'absolute', left: -14\.5, top: -14\.5, width: 44, height: 44/); assert.match(src, /display: 'inline-block', width: 15, height: 15, flex: '0 0 auto'/);
  assert.match(src, /<span onMouseEnter=\{\(\) => setOpen\(true\)\} style=\{\{ width: 15, height: 15/, 'a mouse crossing the label opens nothing'); assert.match(src, /onMouseLeave=\{\(\) => setOpen\(false\)\}/);
});
test('V20.9 small green text passes the 4.5 to 1 line on every background it sits on', () => {
  const lum = (h) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(x => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4)).reduce((a, x, i) => a + x * [0.2126, 0.7152, 0.0722][i], 0);
  const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); }, c = UI.cvStyles;
  for (const bg of [c.paper, c.paperWarm, c.sageSoft, '#ece8e1']) assert.ok(ratio(c.sageInk, bg) >= 4.5, bg + ' ' + ratio(c.sageInk, bg).toFixed(2));   // the last is a change tag on cream
  assert.ok(ratio(c.sage, c.paper) >= 3, 'large text only needs 3');
  // Every place sage is still a text color is large: 24px and up, or a heading that takes the verdict's color.
  for (const f of ['compass-cover.jsx', 'cover-inputs.jsx', 'cover-mobile.jsx', 'cover-update.jsx', 'short-start.jsx', 'retire-charts.jsx'])
    for (const line of read('cover-app', f).split('\n').filter(l => /[^dn]color: [^,;}]*\.sage\b/i.test(l) && !/borderColor/.test(l))) assert.match(line, /fontSize: (2[4-9]|[3-9]\d)/, f + ': ' + line.trim().slice(0, 120));
});
test('V20.9 blocked storage: the math file loads to its end', () => {
  const src = read('engine.js'), seen = [];
  const blocked = { get localStorage() { throw new Error('SecurityError'); } };
  const list = [], doc = { addEventListener() {}, getElementById: () => null, querySelector: () => null, querySelectorAll: () => list, createElement: () => ({ style: {}, appendChild() {}, setAttribute() {} }), body: { style: {}, appendChild() {}, classList: { add() {}, remove() {}, contains: () => false } } };
  const ctx = { console: { ...console, error: (...a) => seen.push(a) }, Math, Intl, Date, JSON, Promise, setTimeout, clearTimeout, document: doc, window: { addEventListener() {}, location: {}, history: {} } };
  Object.defineProperty(ctx, 'localStorage', Object.getOwnPropertyDescriptor(blocked, 'localStorage')); vm.createContext(ctx);
  vm.runInContext(src, ctx); assert.equal(typeof ctx.simulatePath, 'function'); assert.deepEqual(seen, []);
});
