// tests/v20-4.test.js -- V20.4: the house payment the way people know it, pensions typed by the month, and the small fixes.
// Expected dollars are worked out by hand in the comments, never read from the app.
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
const norm = (p) => A.normalizeParams(p).params, plain = (o) => JSON.parse(JSON.stringify(o));
const ids = (p) => PR.findConflicts(norm({ ...D, ...p })).map(c => c.id);
const near = (got, want, tol, msg) => assert.ok(Math.abs(got - want) <= tol, `${msg}: got ${got}, want ${want}`);
const calm = (p) => A.simulatePath(Object.assign(A.mapToReal(norm({ ...D, ...p }), 1), { stockVol: 0, bondVol: 0 }), 0).log;
const BOX = (() => {                                                     // retire-ui.jsx, run without a browser
  const Babel = require('../vendor/babel.min.js');
  const window = { MockEngine: ME, PlanRefresh: PR };
  const React = { createElement: () => null, createContext: () => ({}), Fragment: 'f' };
  vm.runInNewContext(Babel.transform(read('cover-app', 'retire-ui.jsx'), { presets: ['react'] }).code, { window, React, console, Math, JSON, sessionStorage: {} });
  return window;
})();

// ---- 1. House payment ---------------------------------------------------------------------------------
// One person of 64 retiring at 65, no inflation, no health cost, $20,000 of everyday spending.
const HOUSE = { hasPartner: false, currentAge: 64, retireAge: 65, endAge: 90, salary: 0, priorYearWages: 0, savingsRate: 0, userPreTax: 0, userRoth: 2000000, taxable: 0,
  ssBenefit: 0, spending: 20000, healthcare: 0, healthcare65: 0, inflation: 0, mortgagePayment: 890, mortgageLastAge: 70, propertyTax: 3600 };
test('V20.4 house: one payment is split into the loan, which ends, and tax and insurance, which don\u2019t', () => {
  // $890 x 12 = $10,680 a year while the mortgage lasts, all in. After 70 only the $3,600 goes on.
  const all = calm({ ...HOUSE, paymentIncludes: 'yes' }), at = (log, age) => log.find(y => y.age === age).spending;
  near(at(all, 66), 20000 + 10680, 0.01, 'the whole payment, once');
  near(at(all, 75), 20000 + 3600, 0.01, 'tax and insurance after payoff');
  // Paid separately: $890 x 12 + $3,600 = $14,280.
  const apart = calm({ ...HOUSE, paymentIncludes: 'no' });
  near(at(apart, 66), 20000 + 14280, 0.01, 'on top'); near(at(apart, 75), 20000 + 3600, 0.01, 'after payoff');
  // The report's two rows are now the same plan: $890 all in, or $590 of loan with $300 a month entered apart.
  assert.deepEqual(plain(A.mapToReal(norm({ ...D, ...HOUSE, paymentIncludes: 'yes' }), 1)), plain(A.mapToReal(norm({ ...D, ...HOUSE, mortgagePayment: 590, paymentIncludes: 'no' }), 1)));
});
test('V20.4 house: the loan is never negative, and rent ignores all of it', () => {
  assert.equal(ME.loanPart({ mortgagePayment: 200, propertyTax: 6000, paymentIncludes: 'yes' }), 0);
  assert.equal(A.mapToReal(norm({ ...D, ...HOUSE, paymentIncludes: 'yes', housingType: 'rent', monthlyRent: 1500 }), 1).mortgagePrincipal, 0);
});
test('V20.4 house: a saved payment is still the loan alone; no payment yet means the question is asked', () => {
  const old = plain(D); delete old.paymentIncludes; delete old.coverPartner;
  const saved = norm({ ...old, spending: 60000, mortgagePayment: 1500, propertyTax: 6000 });
  assert.equal(saved.paymentIncludes, 'no'); assert.equal(A.mapToReal(saved, 1).mortgagePrincipal, 1500);
  assert.equal(norm({ ...old, spending: 60000 }).paymentIncludes, 'ask');
  assert.equal(JSON.stringify(norm(saved)), JSON.stringify(saved), 'idempotent');
  assert.deepEqual(plain(norm(old)), plain(D), 'the untouched sample is still the sample');
  const v203 = plain(D); delete v203.paymentIncludes; assert.deepEqual(plain(norm(v203)), plain(D), 'and so is V20.3\u2019s');
  assert.deepEqual(PR.whatChanged({ ...v203, mortgagePayment: 1500 }, ME), [], 'nothing moved, so no note');
});
test('V20.4 house: what is missing is asked for, one note at a time', () => {
  const h = { mortgagePayment: 890, mortgageLastAge: 75 };
  assert.deepEqual(ids(h), ['paymentAsk']); assert.deepEqual(ids({ ...h, propertyTax: 3600 }), ['paymentAsk'], 'unanswered');
  assert.deepEqual(ids({ ...h, paymentIncludes: 'yes' }), ['homeCostZero']); assert.deepEqual(ids({ ...h, paymentIncludes: 'no' }), ['homeCostZero'], 'the saved plan that scored 92');
  assert.deepEqual(ids({ ...h, paymentIncludes: 'yes', propertyTax: 3600 }), []); assert.deepEqual(ids({ ...h, paymentIncludes: 'no', propertyTax: 3600 }), []);
  assert.deepEqual(ids({ ...h, paymentIncludes: 'yes', propertyTax: 12000 }), ['escrowTooBig']);
  assert.deepEqual(ids({}), [], 'no mortgage, no questions'); assert.deepEqual(ids({ ...h, housingType: 'rent' }), []);
});
test('V20.4 house: the line under the box adds up to the payment', () => {
  const h = { ...D, mortgagePayment: 890, propertyTax: 3600 };
  assert.equal(BOX.cvHousingHint({ ...h, paymentIncludes: 'yes' }), 'Of your $890 payment, about $590 is the loan, which ends at 70. The other $300 goes on.');
  assert.match(BOX.cvHousingHint({ ...h, paymentIncludes: 'no' }), /on top of your \$890 payment: about \$300 a month/);
  for (const none of [{ paymentIncludes: 'ask' }, { paymentIncludes: 'yes', propertyTax: 0 }, { paymentIncludes: 'yes', propertyTax: 12000 }, { housingType: 'rent' }, { mortgagePayment: 0 }]) assert.equal(BOX.cvHousingHint({ ...h, ...none }), null);
});
test('V20.4 house: the payoff age is an example until it is set, only when there is a mortgage', () => {
  const left = (p, t) => PR.examplesLeft({ ...D, ...p }, t, D).map(e => e.key);
  assert.ok(!left({}, []).includes('mortgageLastAge')); assert.ok(left({ mortgagePayment: 890 }, []).includes('mortgageLastAge'));
  assert.ok(!left({ mortgagePayment: 890, mortgageLastAge: 68 }, []).includes('mortgageLastAge')); assert.ok(!left({ mortgagePayment: 890 }, ['mortgageLastAge']).includes('mortgageLastAge'));
  const mine = { ...D, spending: 60000 }, now = { ...mine, mortgagePayment: 890 };
  assert.deepEqual(left(now, PR.touch(null, mine, now, D)), ['mortgageLastAge'], 'a mortgage added to a saved plan');
  for (const f of ['cover-inputs.jsx', 'cover-mobile.jsx']) assert.ok(read('cover-app', f).includes('ex="mortgageLastAge"'), f);
});

test('V20.4 house: not answered is counted exactly like no', () => {
  const as = (v) => plain(A.mapToReal(norm({ ...D, ...HOUSE, paymentIncludes: v }), 1));
  assert.deepEqual(as('ask'), as('no')); assert.equal(as('ask').mortgagePrincipal, 890); assert.equal(as('yes').mortgagePrincipal, 590);
});
test('V20.4 house: past the payoff age, only the note that says the payment is left out', () => {
  const at72 = { currentAge: 72, retireAge: 73, spouseAge: 70, spouseRetireAge: 71, mortgagePayment: 3000 };      // payoff age still 70
  assert.deepEqual(ids(at72), ['mortgagePast']); assert.deepEqual(ids({ ...at72, mortgageLastAge: 80 }), ['paymentAsk'], 'asked once that is fixed');
});
test('V20.4 house: an answer V20.3 saved over is asked for again, never taken for no', () => {
  const v203 = { ...plain(D), spending: 60000, mortgagePayment: 2400, propertyTax: 9600 }; delete v203.paymentIncludes;
  const open = (raw, again) => PR.readStoredPlan(JSON.stringify(raw), ME.SAMPLE_MARK, ME, again).paymentIncludes;
  assert.equal(open(v203, false), 'no', 'a plan V20.4 never saw'); assert.equal(open(v203, true), 'ask');
  assert.equal(open({ ...v203, paymentIncludes: 'yes' }, true), 'yes'); assert.equal(open({ ...v203, paymentIncludes: 'no' }, true), 'no');
  assert.match(read('index.html'), /storeOrDrop\(PAYMENT_KEY, params\.mortgagePayment > 0 && params\.paymentIncludes !== 'no' \? 1 : null\)/);
});
test('V20.4 house: the yearly update says to raise both amounts when tax and insurance are inside the payment', () => {
  // $2,400 with $9,600 inside is a $1,600 loan. Raising only the $9,600 to $12,600 would make it $1,350.
  assert.equal(ME.loanPart({ mortgagePayment: 2400, propertyTax: 9600, paymentIncludes: 'yes' }), 1600); assert.equal(ME.loanPart({ mortgagePayment: 2400, propertyTax: 12600, paymentIncludes: 'yes' }), 1350);
  assert.match(read('cover-app', 'cover-update.jsx'), /paymentIncludes === 'yes'\s*\? 'If your house payment went up because of property tax or insurance, raise both the payment and their yearly cost\.'/);
});

// ---- 2. Pensions by the month -------------------------------------------------------------------------
test('V20.4 pension: a monthly amount is questioned in both places, a yearly one is not', () => {
  assert.equal(PR.monthlyPensionNote(1100).yearly, 13200);                  // 1,100 x 12
  for (const v of [0, 150, 5501, 13200, 60000]) assert.equal(PR.monthlyPensionNote(v), null, String(v));
  assert.deepEqual(ids({ pension: 1100 }), ['pensionMonthly']); assert.deepEqual(ids({ spousePension: 900 }), ['spousePensionMonthly']);
  assert.deepEqual(ids({ spousePension: 900, hasPartner: false }), []); assert.deepEqual(ids({ pension: 13200 }), []);
  for (const f of ['cover-inputs.jsx', 'cover-mobile.jsx']) for (const k of ['pension', 'spousePension']) assert.ok(read('cover-app', f).includes(`cvAskMonthlyPension(params, '${k}'`), f + k);
  assert.ok(read('cover-app', 'cover-update.jsx').includes('cvAskMonthlyPension'), 'and in Update my numbers');
});

test('V20.4 amounts that are right: said once, the note stays away until the amount changes', () => {
  const p = norm({ ...D, pension: 4400, ssBenefit: 3000, healthcare65: 2513 }), open = (q, kept) => PR.openConflicts(q, kept).map(c => c.field);
  assert.deepEqual(open(p, {}), ['ssBenefit', 'healthcare65', 'pension']); assert.deepEqual(open(p, { pension: 4400, ssBenefit: 3000, healthcare65: 2513 }), []);
  assert.deepEqual(open({ ...p, pension: 4500 }, { pension: 4400, ssBenefit: 3000, healthcare65: 2513 }), ['pension'], 'a new amount is asked about');
  // Only a question can be answered that way. A setting that can't be right stays on Results.
  const past = norm({ ...D, currentAge: 72, retireAge: 73, spouseAge: 70, spouseRetireAge: 71, mortgagePayment: 3000 });
  assert.deepEqual(open(past, { mortgageLastAge: 70 }), ['mortgageLastAge']);
  for (const bad of [null, 'x', '[1]', '{']) assert.deepEqual(plain(PR.readKept(bad)), {});
  assert.deepEqual(plain(BOX.cvAskMonthlyPension({ pension: 4400 }, 'pension', () => {})).value, 4400);
});

// ---- 3. Small fixes -----------------------------------------------------------------------------------
test('V20.4 safe to spend: always says it leaves out housing and health', () => {
  const p = norm(D);
  for (const r of [{ sustainableChecked: false }, { sustainableChecked: true, sustainableSpending: 21000 }, { sustainableChecked: true, sustainableSpending: 2000000, sustainableCapped: true }])
    assert.match(UI.cvSafeFact(p, r).sub, /not counting housing and health costs/);
  assert.match(read('cover-app', 'compass-cover.jsx'), /label=\{'Safe to spend \/ yr, not counting housing and health'/);
});
test('V20.4 load: asks before replacing a plan of your own, and only then', () => {
  const io = UI.CompassIO, mine = norm({ ...D, spending: 60000 });
  io._own = true; io._current = mine;
  assert.equal(io.replacesPlan(norm({ ...D, spending: 70000 })), true); assert.equal(io.replacesPlan(mine), false, 'the same plan');
  io._own = false; assert.equal(io.replacesPlan(norm({ ...D, spending: 70000 })), false, 'only the sample');
  const say = (o) => UI.cvLoadPreviewText({ missing: [], adjusted: [], ...o }).join(' ');
  assert.match(say({ replaces: true }), /replaces the plan in this browser\. Want to keep yours/); assert.match(say({ replaces: true, draft: true }), /clears the changes you\u2019re trying/);
  assert.match(say({ replaces: false, draft: true }), /^Loading clears the changes/);
});
test('V20.4 load: the question comes before anything changes, and carries the changes being tried', () => {
  // compass-cover.jsx with a file picker, a file reader and an event bus small enough to follow.
  const Babel = require('../vendor/babel.min.js'), store = {}, seen = [];
  const ss = { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } };
  let input, saved = [];
  const React = { createElement: (type, props, ...kids) => ({ type, props: props || {}, kids: kids.flat(9) }), createContext: () => ({}), useContext: () => null, useState: (v) => [v, () => {}], useEffect() {}, useRef: (v) => ({ current: v }), Fragment: 'f' };
  const window = { MockEngine: ME, PlanRefresh: PR, innerWidth: 1280, dispatchEvent: (e) => seen.push(e.detail) };
  vm.runInNewContext(Babel.transform(read('cover-app', 'compass-cover.jsx'), { presets: ['react'] }).code, { window, React, console, Math, JSON, Date, Intl, Object, setTimeout,
    sessionStorage: ss, localStorage: ss, document: { addEventListener() {}, body: { appendChild: (x) => { x.onPage = true; } }, createElement: () => (input = { style: {}, remove() { this.onPage = false; }, click() { assert.ok(this.onPage, 'on the page before it opens'); } }) },
    CustomEvent: function (type, o) { this.detail = o.detail; }, FileReader: function () { this.readAsText = (t) => { this.result = t; this.onload(); }; } });
  const io = window.CompassIO, mine = norm({ ...D, spending: 60000 }), other = JSON.stringify({ params: { ...plain(D), spending: 70000 } });
  io._own = true; io._current = mine;
  const pick = (draft) => { const got = []; io.pickPlanFile(r => got.push(r), draft); input.onchange({ target: { files: [other] } }); return got; };
  let got = pick(null); assert.equal(seen.length, 1, 'asked'); assert.equal(got.length, 0, 'nothing loaded yet'); assert.ok(!io._justLoaded);
  seen[0].cancel(); assert.equal(got[0].ok, false); assert.ok(!io._justLoaded, 'keeping changes nothing');
  got = pick(null); seen[1].confirm(); assert.equal(got[0].params.spending, 70000);
  const tried = norm({ ...mine, retireAge: 70 }); pick(tried); assert.equal(seen[2].preview.draft.retireAge, 70, 'so the dialog can save them');
  io._own = false; got = pick(null); assert.equal(seen.length, 3, 'the sample: no question'); assert.equal(got[0].ok, true);
  // Save on Try Changes writes what is on screen.
  io.savePlan = (p, edited) => { saved.push([p.retireAge, !!edited]); return { ok: true }; };
  const button = (n, re) => (n && n.kids ? (n.type === 'button' && re.test(n.kids.join('')) ? n : n.kids.map(k => button(k, re)).find(Boolean)) : null);
  button(window.CoverSaveCompact({ params: mine, setParams() {}, draft: { ...mine, retireAge: 70 } }), /Save/).props.onClick();
  button(window.CoverSaveCompact({ params: mine, setParams() {}, draft: null }), /Save/).props.onClick();
  assert.deepEqual(saved, [[70, true], [mine.retireAge, false]]);
});
test('V20.4 save: a file made while trying changes is dated today, the plan\u2019s own file keeps its date', () => {
  B.sessionStorage.setItem('compassParamsSavedAt', '2025-03-01T00:00:00.000Z');       // the helper shares one store
  const io = UI.CompassIO, tried = norm({ ...D, retireAge: 70 });
  assert.equal(JSON.parse(io.buildPlanJSON(tried)).savedAt, '2025-03-01T00:00:00.000Z');
  const f = JSON.parse(io.buildPlanJSON(tried, true)); assert.equal(f.savedAt.slice(0, 4), String(new Date().getUTCFullYear())); assert.equal(f.params.retireAge, 70);
  B.sessionStorage.removeItem('compassParamsSavedAt');
});
test('V20.4 file status: saving changes being tried doesn\u2019t make the plan itself look unsaved', () => {
  const io = UI.CompassIO, mine = norm({ ...D, spending: 60000 }), tried = norm({ ...mine, retireAge: 70 }), st = (p) => UI.cvFileStatus(p, true).text;
  assert.equal(st(mine), 'Auto-saved in this browser'); 
  B.sessionStorage.setItem('compassLastFileJSON', JSON.stringify(mine)); B.sessionStorage.setItem('compassLastTriedJSON', JSON.stringify(tried));
  assert.equal(st(mine), 'Saved to a file'); assert.equal(st(tried), 'Saved to a file', 'published: that file has it'); assert.equal(st(norm({ ...mine, retireAge: 68 })), 'Changes not saved to a file');
  assert.match(read('cover-app', 'compass-cover.jsx'), /cvRememberFile\(params, editedNow\)/); UI.cvForgetFile(); assert.equal(st(mine), 'Auto-saved in this browser');
});
test('V20.4 amounts: shrink a little, then take the whole row; never wider than the room', () => {
  const fit = BOX.cvAmountFit;
  assert.deepEqual(plain(fit(100, 200, 300, 28)), { size: 28, stacked: false }, 'fits as it is');
  assert.deepEqual(plain(fit(100, 80, 180, 28)), { size: 22, stacked: false }, '28 x 80/100');
  assert.deepEqual(plain(fit(109, 39, 143, 28)), { size: 28, stacked: true }, '$520,000 on a phone enlarged to 200%');
  for (let t = 10; t < 400; t += 7) for (let r = 60; r < 400; r += 13) { const f = fit(t, r - 108, r, 28); assert.ok(t * f.size / 28 <= (f.stacked ? r : r - 108) + 0.01 || f.size === 9, `${t} in ${r}`); }
});
test('V20.4 retired: said on the first screen, and by the box that refuses the age', () => {
  assert.match(UI.CV_RETIRED_NOTE, /Already retired\? Compass can\u2019t model that yet/);
  const cover = read('cover-app', 'compass-cover.jsx'), first = cover.slice(cover.indexOf('// ---- First visit'), cover.indexOf('// ---- Started, not finished'));
  assert.ok(first.includes('{CV_RETIRED_NOTE}'));
  for (const f of ['cover-inputs.jsx', 'cover-mobile.jsx']) assert.ok(/ex="retireAge" belowMin="Already retired\?/.test(read('cover-app', f)), f);
});

// ---- 4. Health costs after 65 ---------------------------------------------------------------------------
test('V20.4 health: the example is a typical year, worked out from its sources', () => {
  // One method for both: Part B 209.40 x 12 = 2,512.80, today's average plan premiums, and about 900 of copays, drugs and dental.
  // Medicare Advantage: CMS's 2027 average of $12 x 12 = 144. Together 3,557.
  assert.equal(D.healthcare65, 3600); assert.ok(Math.abs(209.40 * 12 + 12 * 12 + 900 - ME.HEALTH65.typical) < 50);
  // Medigap: Plan G at $194 a month in 2025 (KFF), up 13% a year to 2027 = 2,973; a drug plan at $36 x 12 = 432 (CMS). Together 6,818.
  assert.ok(Math.abs(209.40 * 12 + 194 * 12 * 1.13 * 1.13 + 36 * 12 + 900 - ME.HEALTH65.medigap) < 50);
  assert.deepEqual(plain(PR.HEALTH65), plain(ME.HEALTH65), 'the screens and the notes use one pair of figures');
  assert.deepEqual(plain(PR.OLD_HEALTH65), plain(ME.EARLIER_SAMPLE_HEALTH65)); assert.ok(!PR.OLD_HEALTH65.includes(D.healthcare65));
  assert.equal(ME.PART_B.annual, 2513, 'still last year\u2019s sample, so it is on the list'); assert.ok(PR.OLD_HEALTH65.includes(ME.PART_B.annual));
});
test('V20.4 health: an untouched stored sample moves once; everyone else\u2019s number stays', () => {
  const v203 = { ...plain(D), healthcare65: 2513 }; delete v203.paymentIncludes;
  const open = (raw, mark) => plain(PR.readStoredPlan(JSON.stringify(raw), mark, ME));
  for (const mark of [null, '2026', '2027']) assert.deepEqual(open(v203, mark), plain(D), 'a browser that already did the 2027 move, or not: ' + mark);
  assert.equal(open({ ...plain(D), healthcare65: 2513 }, ME.SAMPLE_MARK).healthcare65, 2513, 'typed afterwards: theirs');
  assert.equal(open({ ...v203, spending: 90000 }, '2027').healthcare65, 2513, 'a personal plan');
  assert.ok(read('index.html').includes('localStorage.setItem(SAMPLE_KEY, String(window.MockEngine.SAMPLE_MARK))'));
});
test('V20.4 health: left alone, it keeps its tag but never makes a plan look unfinished', () => {
  const all = PR.examplesLeft(D, [], D); assert.deepEqual(all.filter(e => e.typical).map(e => e.key), ['healthcare65']);
  const done = all.map(e => e.key).filter(k => k !== 'healthcare65');
  assert.deepEqual(PR.examplesLeft(D, done, D).filter(e => !e.typical), [], 'nothing left to enter');
  assert.match(read('index.html'), /const left = examples\.filter\(x => !x\.typical\)/); assert.match(read('index.html'), /isExample: \(k\) => examples\.some/);
});
test('V20.4 health: Results points out the old figure, and only that', () => {
  for (const v of [2435, 2513]) assert.deepEqual(ids({ healthcare65: v }), ['health65Old']);
  for (const v of [0, 1200, 3000, 3600, 6800, 12000]) assert.deepEqual(ids({ healthcare65: v }), [], String(v));
  assert.match(PR.findConflicts(norm({ ...D, healthcare65: 2513 }))[0].text, /\$2,513 a person a year.*about \$3,600 in all, or \$6,800 with a Medigap/);
});
test('V20.4 health: the guide is on both layouts and asks nothing', () => {
  for (const f of ['cover-inputs.jsx', 'cover-mobile.jsx']) assert.match(read('cover-app', f), /ex="healthcare65"[^\n]*\n[^\n]*<window\.HealthNeeds value=\{params\.healthcare65\}/, f);
  const guide = read('cover-app', 'retire-ui.jsx').split('function HealthNeeds')[1].split('window.HealthNeeds')[0];
  assert.ok(guide.includes('<details') && !/<input|<select/.test(guide), 'optional reading, no new question');
  // Compass adds the higher-income premium itself, so the guide may say to leave it out: single, $150,000, about $1,400 more a year.
  assert.ok(require('./audit-helpers.js').loadFinancialEngine().calculateIRMAA(150000, 'Single', 1) > 1000);
});
