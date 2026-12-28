// tests/v20-8.test.js -- V20.8: four typing mistakes that could skew a score with nothing said. Questions only: no score may move.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { loadAdapter } = require('./audit-helpers.js');
const PR = require('../cover-app/plan-refresh.js');
const S = require('../cover-app/short-start.js');
const A = loadAdapter(), ME = A.engine, D = A.DEFAULTS;
S.engine = ME; S.refresh = PR;
const read = (...p) => fs.readFileSync(path.join(__dirname, '..', ...p), 'utf8');
const norm = (p) => A.normalizeParams({ ...D, ...p }).params;
const LAYOUTS = ['cover-inputs.jsx', 'cover-mobile.jsx'];
const mine = { isSample: false, isExample: () => false };                  // a plan whose numbers are the person's own
const ids = (p, kept, plan = mine) => PR.openConflicts(norm(p), kept, plan).map(c => c.id);
let shared = null;                                                         // what the screens share (CvPlan)
const BOX = (() => {                                                       // retire-ui.jsx, run without a browser; elements stay readable
  const window = { MockEngine: ME, PlanRefresh: PR, NumericEntry: require('../cover-app/numeric-entry.js') };
  const React = { createElement: (type, props, ...kids) => ({ type, props: props || {}, kids: kids.flat() }), createContext: () => ({}), useContext: () => shared, useEffect: (f) => { f(); }, Fragment: 'f' };
  vm.runInNewContext(require('../vendor/babel.min.js').transform(read('cover-app', 'retire-ui.jsx'), { presets: ['react'] }).code, { window, React, console, Math, JSON, sessionStorage: {} });
  return window;
})();
const words = (el) => (el == null || typeof el === 'boolean' ? '' : typeof el !== 'object' ? String(el) : el.kids.map(words).join(''));
const owner = { hasPartner: false, propertyTax: 6000 };                    // a plan with nothing to question

test('V20.8: a plan with ordinary numbers is asked nothing', () => {
  assert.deepEqual(ids(owner), []);
  assert.deepEqual(ids({ propertyTax: 8000, mortgagePayment: 2400, paymentIncludes: 'yes', pension: 24000, spousePension: 18000 }), []);
  assert.deepEqual(ids({ housingType: 'rent', monthlyRent: 1800 }), []);
});

// ---- 1. Nothing at all for tax and insurance -----------------------------------------------------------------
test('V20.8 home: no house payment and $0 of tax and insurance is questioned, once', () => {
  assert.deepEqual(ids({ propertyTax: 0 }), ['homeCostNone']);
  assert.deepEqual(ids({ propertyTax: 0 }, { propertyTax: 0 }), [], '"it\u2019s $0" is kept');
  assert.deepEqual(ids({ propertyTax: 0, housingType: 'rent', monthlyRent: 1500 }), [], 'renters pay neither');
  assert.deepEqual(ids({ propertyTax: 0, mortgagePayment: 1500, paymentIncludes: 'no' }), ['homeCostZero'], 'with a payment the V20.4 note still speaks, alone');
  assert.deepEqual(ids({ propertyTax: 0, mortgagePayment: 1500, paymentIncludes: 'no' }, { propertyTax: 0 }), ['homeCostZero'], 'and an old "it\u2019s $0" doesn\u2019t silence it');
});
test('V20.8 home: our own $0 is never questioned, on Results or under the box', () => {
  assert.deepEqual(ids({ propertyTax: 0 }, {}, { isSample: true, isExample: () => false }), []);
  assert.deepEqual(ids({ propertyTax: 0 }, {}, { isSample: false, isExample: (k) => k === 'propertyTax' }), [], 'a new plan lists it as an example instead');
  assert.deepEqual(PR.findConflicts(norm({})), [], 'the sample has no conflicts');
  const ask = BOX.cvAskZeroHome(norm({ propertyTax: 0 }));
  shared = { kept: {}, keep() {}, isSample: true, isExample: () => false }; assert.equal(BOX.BoxAsk({ ask }), null);
  shared = { kept: {}, keep() {}, isSample: false, isExample: () => true }; assert.equal(BOX.BoxAsk({ ask }), null);
  shared = { kept: {}, keep() {}, ...mine }; assert.match(words(BOX.BoxAsk({ ask })), /Is it really \$0 a year\?Enter my yearly costYes, it\u2019s \$0$/);
  shared = { kept: { propertyTax: 0 }, keep() {}, ...mine }; assert.equal(BOX.BoxAsk({ ask }), null);
});
test('V20.8 home: the first button puts the cursor in the box and changes nothing', () => {
  let went = null; shared = { kept: {}, keep() { throw Error('kept'); }, ...mine };
  const el = BOX.BoxAsk({ ask: BOX.cvAskZeroHome(norm({ propertyTax: 0 })) }), first = el.kids.find(k => k && k.type === 'button');
  first.props.onClick({ currentTarget: { closest: () => ({ querySelector: (q) => ({ focus() { went = q; } }) }) } }); assert.equal(went, 'input');
});
test('V20.8 home: saying $0 is right about our example makes it theirs', () => {
  assert.match(read('index.html'), /storeOrDrop\(KEPT_KEY, next\); lastKept\.current = keptText\(\); if \(examples\.some\(x => x\.key === k\)\) plan\.confirm\(k\); \}/);
});

// ---- 2. Large pensions ---------------------------------------------------------------------------------------
test('V20.8 pension: above $5,500 only a plan with a big-pension career is asked', () => {
  const teacher = { ...owner, salary: 90000, jobNoSS: true }, cover = (plan) => ({ ...owner, salary: 90000, retireAge: 60, healthEach: true, healthPlan: plan });
  assert.deepEqual(ids({ ...teacher, pension: 7000 }), ['pensionMonthly']);                       // 84,000 a year on 90,000 of pay
  assert.deepEqual(ids({ ...cover('retiree'), pension: 7000 }), ['pensionMonthly']);
  assert.deepEqual(ids({ ...cover('military'), pension: 7000 }), ['pensionMonthly']);
  assert.deepEqual(ids({ ...owner, salary: 90000, ssBenefit: 0, pension: 7000 }), ['pensionMonthly'], 'no Social Security of their own');
  // Real small pensions, in ordinary plans.
  for (const pension of [5501, 7000, 9600, 11440, 16000]) assert.deepEqual(ids({ ...owner, pension }), [], String(pension));
  for (const plan of ['job', 'own', 'unsure']) assert.deepEqual(ids({ ...cover(plan), pension: 7000 }), [], plan);
  assert.ok(!ids({ ...cover('military'), healthEach: false, pension: 7000 }).includes('pensionMonthly'), 'an answer that isn\u2019t in use is no sign');
});
test('V20.8 pension: not when twelve times it would pass their pay, or the box', () => {
  const teacher = { ...owner, salary: 90000, jobNoSS: true };
  assert.deepEqual(ids({ ...teacher, pension: 7500 }), ['pensionMonthly']); assert.deepEqual(ids({ ...teacher, pension: 7501 }), [], '90,012 a year on 90,000');
  assert.deepEqual(ids({ ...owner, salary: 60000, retireAge: 60, healthEach: true, healthPlan: 'military', pension: 7000 }), ['pensionMonthly'], 'a military pension comes from an earlier career');
  const rich = { ...owner, salary: 400000, jobNoSS: true };
  assert.deepEqual(ids({ ...rich, pension: 16666 }), ['pensionMonthly']); assert.deepEqual(ids({ ...rich, pension: 16667 }), [], 'twelve times it would not fit the box');
  for (const f of LAYOUTS) for (const k of ['pension', 'spousePension']) assert.match(read('cover-app', f), new RegExp(`value=\\{params\\.${k}\\} step=\\{1000\\} min=\\{0\\} max=\\{${PR.PENSION_MAX}\\}`), f + k);
});
test('V20.8 pension: each person\u2019s own answers count, and the partner\u2019s are not mixed in', () => {
  const two = { propertyTax: 6000, salary: 90000, spouseSalary: 95000 };
  assert.deepEqual(ids({ ...two, spouseJobNoSS: true, spousePension: 7000 }), ['spousePensionMonthly']); assert.deepEqual(ids({ ...two, jobNoSS: true, spousePension: 7000 }), []);
  assert.deepEqual(ids({ ...two, spouseJobNoSS: true, pension: 7000 }), []); assert.deepEqual(ids({ ...two, spouseSS: 0, spousePension: 7000 }), ['spousePensionMonthly']);
  assert.ok(!ids({ ...two, spouseSalary: 0, spouseJobNoSS: true, spousePension: 7000 }).includes('spousePensionMonthly'), 'the switch is hidden, and means nothing, without pay');
});
test('V20.8 pension: up to $5,500 nothing changed, and the box reads the whole plan', () => {
  for (const v of [200, 1100, 5500]) assert.equal(PR.monthlyPensionNote(v).yearly, v * 12); for (const v of [0, 199, 5501]) assert.equal(PR.monthlyPensionNote(v), null);
  let got = null; const ask = BOX.cvAskMonthlyPension(norm({ salary: 90000, jobNoSS: true, pension: 7000 }), 'pension', v => { got = v; });
  assert.equal(ask.button, 'Yes, use $84,000 a year'); ask.apply(); assert.equal(got, 84000);
  const up = read('cover-app', 'cover-update.jsx'); assert.match(up, /cvAskMonthlyPension\(params, name,/); assert.match(up, /isMobile=\{isMobile\} params=\{now\} \/>/, 'Update my numbers passes the other answers too');
  assert.match(up, /if \(c\.status === 'changed'\) now\[f\] = c\.value;/, 'the ones just typed included');
});

// ---- 3. A year's house payment in the monthly box ------------------------------------------------------------
test('V20.8 house payment: a yearly amount in the monthly box is questioned', () => {
  const home = { ...owner, paymentIncludes: 'no' };
  assert.deepEqual(ids({ ...home, mortgagePayment: 18000 }), ['mortgagePaymentYearly']); assert.deepEqual(ids({ ...home, mortgagePayment: 5000 }), ['mortgagePaymentYearly']); assert.deepEqual(ids({ ...home, mortgagePayment: 4999 }), []);
  assert.deepEqual(ids({ ...home, mortgagePayment: 18000, housingType: 'rent', monthlyRent: 1500 }), [], 'an old payment a renter no longer has');
  assert.deepEqual(ids({ ...home, currentAge: 72, retireAge: 74, mortgagePayment: 18000, mortgageLastAge: 70 }), ['mortgagePast'], 'already over, so not counted, and said so');
  let got = null; const ask = BOX.cvAskYearlyPayment(norm({ ...home, mortgagePayment: 18000 }), v => { got = v; }); ask.apply(); assert.equal(got, 1500);                       // 18,000 / 12
  assert.match(ask.text, /\$18,000 a month is \$216,000 a year/); assert.equal(ask.button, 'Yes, use $1,500 a month');
  shared = { kept: {}, keep() {}, ...mine }; assert.match(words(BOX.BoxAsk({ ask })), /No, that\u2019s the monthly amount$/);
});
test('V20.8 house payment: over the box\u2019s limit, the message says what to do', () => {
  for (const f of LAYOUTS) assert.match(read('cover-app', f), /label="House payment \/ mo"[^\n]*max=\{20000\}[^\n]*aboveMax="For a yearly payment, divide it by 12\." ask=\{window\.cvAskYearlyPayment\(/, f);
  const box = S.ShortStart.fields(2, norm({})).find(f => f.k === 'mortgagePayment'); assert.equal(box.high, 'year'); assert.equal(box.max, 20000);
  assert.match(read('cover-app', 'short-start.jsx'), /f\.high === 'year' \? 'For a yearly payment, divide it by 12\.'/);
});

// ---- 4. A month's pay in the yearly box ----------------------------------------------------------------------
test('V20.8 pay: a month\u2019s pay is questioned in the chapters, on Results and in Update my numbers', () => {
  assert.deepEqual(ids({ ...owner, salary: 7500 }), ['salaryMonthly']); assert.deepEqual(ids({ propertyTax: 6000, spouseSalary: 5000 }), ['spouseSalaryMonthly']);
  for (const salary of [0, 199, 10000, 85000]) assert.deepEqual(ids({ ...owner, salary }), [], String(salary));
  assert.deepEqual(ids({ ...owner, spouseSalary: 5000 }), [], 'nobody\u2019s partner');
  assert.match(PR.openConflicts(norm({ ...owner, salary: 7500 }), {}, mine)[0].text, /\$7,500 a year, about \$625 a month.*enter \$90,000/);
  for (const f of LAYOUTS) for (const k of ['salary', 'spouseSalary']) assert.ok(read('cover-app', f).includes(`ask={window.cvAskMonthlyPay(params, '${k}', v => update('${k}', v))}`), f + k);
  assert.match(read('cover-app', 'cover-update.jsx'), /name === 'salary' \|\| name === 'spouseSalary'\) && status === 'changed' && !inBox/);
  assert.match(read('cover-app', 'short-start.jsx'), /f\.ask === 'pay' \? window\.cvAskMonthlyPay\(/, 'one rule for both views');
});

// ---- All four ------------------------------------------------------------------------------------------------
test('V20.8: "that\u2019s right" lasts through small changes, and a real slip is still asked about', () => {
  const open = (o, kept) => ids({ ...owner, paymentIncludes: 'no', ...o }, kept).length;
  assert.deepEqual([open({ salary: 8000 }, { salary: 8000 }), open({ salary: 8400 }, { salary: 8000 }), open({ mortgagePayment: 6750 }, { mortgagePayment: 6500 })], [0, 0, 0]);
  assert.deepEqual([open({ salary: 4000 }, { salary: 8000 }), open({ mortgagePayment: 18000 }, { mortgagePayment: 6500 })], [1, 1]);
  const teacher = { salary: 200000, jobNoSS: true };
  assert.deepEqual([open({ ...teacher, pension: 9200 }, { pension: 9000 }), open({ ...teacher, pension: 15000 }, { pension: 9000 }), open({ pension: 4500 }, { pension: 4400 })], [0, 1, 1], 'the V20.4 range keeps its own rule');
});
test('V20.8: a box shows its question once, not as a note too', () => {
  const p = norm({ ...owner, salary: 7500, mortgagePayment: 18000, paymentIncludes: 'no', pension: 1100 }), list = PR.openConflicts(p, {}, mine);
  assert.equal(list.length, 3); for (const c of list) assert.equal(PR.conflictNote(list, c.field), null, c.id);
  assert.equal(PR.conflictNote([{ field: 'propertyTax', text: 'question', keep: true }, { field: 'propertyTax', text: 'note' }], 'propertyTax'), 'note');
});
test('V20.8: Results passes on whose numbers they are', () => {
  assert.match(read('cover-app', 'compass-cover.jsx'), /cvConflictNote\(params, plan && plan\.kept, plan\)/); assert.match(read('cover-app', 'compass-cover.jsx'), /\(PR\.openConflicts \|\| PR\.findConflicts\)\(params, kept, plan\)/);
});
test('V20.8: asking changes nothing in the plan', () => {
  for (const o of [{ propertyTax: 0 }, { ...owner, salary: 7500 }, { ...owner, mortgagePayment: 18000 }, { ...owner, salary: 90000, jobNoSS: true, pension: 7000 }]) {
    const p = Object.freeze(norm(o)), before = JSON.stringify(p); PR.openConflicts(p, {}, mine); BOX.cvAskZeroHome(p); BOX.cvAskYearlyPayment(p); BOX.cvAskMonthlyPay(p, 'salary'); BOX.cvAskMonthlyPension(p, 'pension'); assert.equal(JSON.stringify(p), before);
  }
});

test('V20.8: an amount set by "Yes" is never questioned in turn', () => {
  // Found in review: $1,200 a month became $14,400, which looked like a month's pension again, and a second Yes stored $172,800.
  const military = { ...owner, salary: 90000, retireAge: 60, healthEach: true, healthPlan: 'military' };
  const run = (o, key, make) => { let p = norm(o), kept = {}, taps = 0, ask;
    const plan = { ...mine, keep: (k, v) => { kept = { ...kept, [k]: v }; } };
    while ((ask = make(p, (v) => { p = norm({ ...p, [key]: v }); })) && !PR.isKept(kept, ask.key, ask.value)) { if (++taps > 2) break; BOX.cvUseAmount(plan, ask); }
    return { taps, value: p[key], left: PR.openConflicts(p, kept, plan).map(c => c.field).filter(f => f === key).length }; };
  for (let v = 200; v <= 5500; v += 100) assert.deepEqual(run({ ...military, pension: v }, 'pension', (p, set) => BOX.cvAskMonthlyPension(p, 'pension', set)), { taps: 1, value: v * 12, left: 0 });
  for (let v = 200; v < 10000; v += 100) assert.deepEqual(run({ ...owner, salary: v }, 'salary', (p, set) => BOX.cvAskMonthlyPay(p, 'salary', set)), { taps: 1, value: v * 12, left: 0 });
  for (let v = 5000; v <= 20000; v += 500) assert.deepEqual(run({ ...owner, paymentIncludes: 'no', mortgagePayment: v }, 'mortgagePayment', BOX.cvAskYearlyPayment), { taps: 1, value: Math.round(v / 12), left: 0 });
  for (let v = 200; v <= 5500; v += 100) assert.equal(run({ ...owner, ssBenefit: v }, 'ssBenefit', (p, set) => BOX.cvAskMonthlySS(p, 'ssBenefit', set)).taps, 1);
  // Both places with a Yes button use it.
  let used = 0; shared = { kept: {}, keep: () => { used++; }, ...mine };
  BOX.BoxAsk({ ask: BOX.cvAskMonthlyPay(norm({ ...owner, salary: 800 }), 'salary', () => { used += 10; }) }).kids.find(k => k && k.type === 'button').props.onClick({ currentTarget: { closest: () => null } }); assert.equal(used, 11);
  assert.match(read('cover-app', 'short-start.jsx'), /window\.cvUseAmount\(plan, first\.asking\); \}\} style=\{holdBtn\}>\{first\.asking\.button\}/);
});
test('V20.8: each question is wired to its box, in both views and both layouts', () => {
  const asks = (i) => Object.fromEntries(S.ShortStart.fields(i, norm({ pension: 7000 })).filter(f => f.ask).map(f => [f.k, f.ask]));
  assert.deepEqual(asks(2), { spending: 'spending', mortgagePayment: 'payment', propertyTax: 'home' }); assert.deepEqual(asks(1), { salary: 'pay', spouseSalary: 'pay' }); assert.equal(asks(4).pension, 'pension');
  const short = read('cover-app', 'short-start.jsx');
  assert.match(short, /if \(f\.ask === 'payment'\) return window\.cvAskYearlyPayment\(params, set\);/); assert.match(short, /if \(f\.ask === 'home'\) return window\.cvAskZeroHome\(params\);/);
  assert.match(short, /const a = asked\(f\); return a \? \{ \.\.\.f, asking: a \} : f\.need && !\(f\.first && resultsReady\) \? f : null;/, 'the question comes before "is our example"');
  assert.match(short, /if \(first\.asking\.type\) \{ type\(first\); return; \}/); assert.match(short, /\{first\.asking\.right \|\| 'No, that/); assert.match(short, /first\.asking \? first\.label \+ ': ' \+ first\.asking\.text/, 'the panel names the box: two partners can both be asked');
  for (const f of LAYOUTS) assert.match(read('cover-app', f), /label="Tax \+ home insurance \/ yr"[^\n]*ask=\{window\.cvAskZeroHome\(params\)\}/, f);
});
test('V20.8: a finished plan is not held at Next for the new questions', () => {
  assert.match(read('cover-app', 'short-start.jsx'), /const later = \(f\) => resultsReady && \(f\.ask === 'home' \|\| f\.ask === 'payment' \|\| \(f\.ask === 'pension' && !PR\.monthlySSNote\(params\[f\.k\]\)\)\);/);
});
test('V20.8 pension: with no sign, the box only says what it comes to by the month', () => {
  const p = norm({ ...owner, pension: 6800 }); assert.equal(PR.pensionHint(6800, p, 'pension'), '$6,800 a year is about $567 a month.');
  for (const v of [0, 1100, 5500, 16667, 24000]) assert.equal(PR.pensionHint(v, p, 'pension'), null, String(v)); assert.equal(PR.pensionHint(6800, norm({ ...owner, ssBenefit: 0, pension: 6800 }), 'pension'), null, 'never beside the question');
  for (const f of LAYOUTS) for (const k of ['pension', 'spousePension']) assert.ok(read('cover-app', f).includes(`hint={window.PlanRefresh.pensionHint(params.${k}, params, '${k}')}`), f + k);
});
test('V20.8 Results: each question names the page its box is on, in the words of the view', () => {
  const titles = [...read('cover-app', 'cover-inputs.jsx').matchAll(/\{ title: (?:'([^']+)'|"([^"]+)"),/g)].map(m => m[1] || m[2]); assert.equal(titles.length, 8);
  for (const [k, t] of Object.entries(PR.BOX_CHAPTER)) assert.ok(titles.includes(t), k);
  const say = (o) => PR.openConflicts(norm(o), {}, mine)[0].text, both = (o, long, short) => { assert.ok(say(o).endsWith('in \u201c' + long + '\u201d.'), say(o)); assert.ok(S.ShortStart.relabel(say(o)).endsWith('in \u201c' + short + '\u201d.')); };
  both({ propertyTax: 0 }, 'Your home', 'Spending and home'); both({ ...owner, salary: 7500 }, 'Salary & contributions', 'Work and savings'); both({ ...owner, pension: 1100 }, 'Guaranteed income', 'Income you can count on'); both({ ...owner, spending: 4000 }, 'Spending', 'Spending and home');
});

test('V20.8: our own example is never questioned: "Yes" to a pension puts in $12,000', () => {
  // Found in review: a military retiree was asked whether our $12,000 was monthly, and one tap stored $144,000.
  const o = { ...owner, currentAge: 50, retireAge: 60, salary: 90000, healthEach: true, healthPlan: 'military', pension: PR.SHORT_EX.pension }, p = norm(o), ours = { isSample: false, isExample: (k) => k === 'pension' };
  assert.deepEqual(ids(o), ['pensionMonthly'], 'typed by them, it is a question'); assert.deepEqual(ids(o, {}, ours), [], 'ours, it is not, on Results');
  const ask = BOX.cvAskMonthlyPension(p, 'pension', () => {}); assert.ok(ask);
  shared = { kept: {}, keep() {}, ...ours }; assert.equal(BOX.BoxAsk({ ask }), null, 'nor under the box'); shared = { kept: {}, keep() {}, ...mine }; assert.ok(BOX.BoxAsk({ ask }));
  assert.match(read('cover-app', 'short-start.jsx'), /f\.ask && !later\(f\) && \(f\.ask === 'home' \|\| !plan\.isExample\(f\.k\)\) \? askFor\(f\) : null/, 'nor beside Next');
});
test('V20.8: answers reach the other tab, and an abandoned update leaves none behind', () => {
  const page = read('index.html'), up = read('cover-app', 'cover-update.jsx');
  assert.match(page, /if \(keptText\(\) !== lastKept\.current\) \{ lastKept\.current = keptText\(\); keptRef\.current = window\.PlanRefresh\.readKept\(lastKept\.current\); setKept\(keptRef\.current\); \}/);
  assert.match(page, /e\.key === KEPT_KEY\) sync\(\)/); assert.match(page, /const next = \{ \.\.\.keptRef\.current, \[k\]: v \}; keptRef\.current = next;/, 'and two quick answers both stay');
  assert.match(up, /const answers = plan && \{ \.\.\.plan, isSample: false, isExample: \(\) => false, kept:/, 'an amount typed over our example is asked about');
  assert.match(up, /keep: \(k, v\) => setSaid\(/); assert.match(up, /<window\.CvPlan\.Provider value=\{answers\}>\{step\.fields\.map/); assert.match(up.split('const commit = ')[1].split('return withWages')[0], /plan\.keep\(k, said\[k\]\)/);
});
