// tests/v20-6.test.js -- V20.6: four small fixes on Results, the rent box and Try Changes. No score may move.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { loadAdapter } = require('./audit-helpers.js');
const PR = require('../cover-app/plan-refresh.js');
const { loadBuilders } = require('./ui-builders-helper.js');
const A = loadAdapter(), ME = A.engine, D = A.DEFAULTS, UI = loadBuilders(ME).window;
UI.PlanRefresh = PR;
const read = (...p) => fs.readFileSync(path.join(__dirname, '..', ...p), 'utf8');
const norm = (p) => A.normalizeParams({ ...D, ...p }).params, ids = (p) => PR.findConflicts(norm(p)).map(c => c.id);
const LAYOUTS = ['cover-inputs.jsx', 'cover-mobile.jsx'], store = {}, focused = [];
const BOX = (() => {                                                     // retire-ui.jsx, run without a browser; elements stay readable
  const window = { MockEngine: ME, PlanRefresh: PR, NumericEntry: require('../cover-app/numeric-entry.js') };
  const React = { createElement: (type, props, ...kids) => ({ type, props: props || {}, kids: kids.flat() }), createContext: () => ({}), useContext: () => ({ kept: {}, keep() {} }), useEffect: (f) => { f(); }, Fragment: 'f' };
  const sessionStorage = { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = v; }, removeItem: (k) => { delete store[k]; } };
  vm.runInNewContext(require('../vendor/babel.min.js').transform(read('cover-app', 'retire-ui.jsx'), { presets: ['react'] }).code, { window, React, console, Math, JSON, sessionStorage });
  return window;
})();
const words = (el) => (el == null || typeof el === 'boolean' ? '' : typeof el !== 'object' ? String(el) : el.kids.map(words).join(''));

// ---- 1. State tax ------------------------------------------------------------------------------------------
test('V20.6 state tax: Results says when none is counted, and where to add it', () => {
  const fact = (p) => UI.cvGlanceFacts(norm(p), { paycheck: {} }).filter(f => f.label === 'State income tax');
  assert.equal(D.stateTaxRate, 0, 'a new plan starts at 0%');
  const [none, ...more] = fact({});
  assert.equal(more.length, 0); assert.equal(none.value, 'None'); assert.match(none.sub, /like Texas/); assert.match(none.sub, /My numbers, under Fine-tuning/);
  assert.match(none.sub, /If your state taxes retirement income/, 'some states with an income tax leave it alone');
  assert.equal(fact({ stateTaxRate: 4.25 })[0].value, '4.25%', 'the rate the plan uses, not a rounded one');
  assert.equal(fact({ stateTaxRate: 4.4 })[0].value, '4.4%'); assert.doesNotMatch(fact({ stateTaxRate: 4.4 })[0].sub, /Texas/);
  assert.ok(!PR.findConflicts(norm({})).some(c => /tax rate/i.test(c.text)), 'information, never one of the settings to check');
  // The place it names exists, on both layouts, and both show the same list of facts.
  for (const f of LAYOUTS) assert.match(read('cover-app', f).split('Fine-tuning ──')[1], /label="State tax rate"/, f);
  assert.match(read('cover-app', 'cover-mobile.jsx'), /const facts = window\.cvGlanceFacts\(params, results\);[^]{0,300}\{facts\.map\(/);
});

// ---- 2. Rent -----------------------------------------------------------------------------------------------
test('V20.6 rent: a yearly amount in the monthly box is questioned, a monthly one is not', () => {
  assert.equal(PR.yearlyRentNote(18000).monthly, 1500);                    // 18,000 / 12
  assert.match(PR.yearlyRentNote(18000).text, /\$18,000 a month is \$216,000 a year/);
  assert.equal(PR.yearlyRentNote(20000).monthly, 1667, 'whole dollars');  // 1,666.67
  for (const v of [5000, 9600, 14400, 20000]) assert.ok(PR.yearlyRentNote(v), String(v));
  for (const v of [0, 950, 1500, 3200, 4999, NaN, undefined]) assert.equal(PR.yearlyRentNote(v), null, String(v));
});
test('V20.6 rent: one tap fixes it, the other says it is right', () => {
  let got = null; const ask = BOX.cvAskYearlyRent({ monthlyRent: 18000 }, v => { got = v; });
  ask.apply(); assert.equal(got, 1500); assert.equal(BOX.cvAskYearlyRent({ monthlyRent: 1500 }, () => {}), null);
  assert.equal(ask.button, 'Yes, use $1,500 a month');
  assert.match(words(BOX.BoxAsk({ ask })), /No, that\u2019s the monthly amount$/);
  assert.match(words(BOX.BoxAsk({ ask: BOX.cvAskMonthlySS({ ssBenefit: 2100 }, 'ssBenefit', () => {}) })), /No, that\u2019s the yearly amount$/, 'the yearly boxes keep their own words');
  for (const f of LAYOUTS) assert.match(read('cover-app', f), /label="Rent \/ mo"[^\n]*\n\s*ask=\{window\.cvAskYearlyRent\(params, v => update\('monthlyRent', v\)\)\}/, f);
});
test('V20.6 rent: a yearly amount over the limit is told what to do', () => {
  // $24,000 a year ($2,000 a month) is refused by the box, which stops at $20,000.
  for (const f of LAYOUTS) assert.match(read('cover-app', f), /label="Rent \/ mo"[^\n]*max=\{20000\}[^\n]*aboveMax="For a yearly rent, divide it by 12\."/, f);
  for (const f of LAYOUTS) assert.match(read('cover-app', f), /<window\.NumericStepper label=\{label\} belowMin=\{belowMin\} aboveMax=\{aboveMax\}/, f + ' passes it on');
  assert.match(read('cover-app', 'retire-ui.jsx'), /\(aboveMax && typedValue > max \? ' ' \+ aboveMax : ''\)/);
});
test('V20.6 rent: tapping the answer also clears an earlier refusal', () => {
  // The box drawn over and over with its own memory, as React would. $24,000 is refused, then the tap under the box sets $1,500.
  const NE = require('../cover-app/numeric-entry.js'), mem = []; let at = 0, after = [];
  const same = (a, b) => a && b && a.length === b.length && a.every((x, i) => x === b[i]), slot = (init) => (mem[at] = mem[at] || { v: init }, mem[at++]);
  const effect = (f, deps) => { const s = slot(null); if (!same(s.deps, deps)) { s.deps = deps; after.push(f); } };
  const React = { createElement: (type, props, ...kids) => ({ type, props: props || {}, kids: kids.flat() }), createContext: () => ({}), Fragment: 'f', useId: () => 'id',
    useRef: (v) => slot({ current: v }).v, useState: (v) => { const s = slot(v); return [s.v, (n) => { s.v = typeof n === 'function' ? n(s.v) : n; }]; }, useEffect: effect, useLayoutEffect: effect };
  const window = { MockEngine: ME, PlanRefresh: PR, NumericEntry: NE, addEventListener() {}, removeEventListener() {} };
  vm.runInNewContext(require('../vendor/babel.min.js').transform(read('cover-app', 'retire-ui.jsx'), { presets: ['react'] }).code, { window, React, console, Math, JSON, sessionStorage: {} });
  const draw = (value) => { let el; for (let i = 0; i < 3; i++) { at = 0; after = []; el = window.NumericStepper({ label: 'Rent / mo', value, min: 0, max: 20000, step: 250, format: (v) => '$' + v, aboveMax: 'For a yearly rent, divide it by 12.', onChange() {} }); after.forEach(f => f()); } return el; };
  const find = (el, ok) => (!el || typeof el !== 'object' ? null : ok(el) ? el : el.kids.map(k => find(k, ok)).find(Boolean)), box = (el) => find(el, e => e.type === 'input');
  box(draw(18000)).props.onChange({ target: { value: '24000' }, currentTarget: { value: '24000' } }); box(draw(18000)).props.onBlur({});
  const refused = words(draw(18000)); assert.match(refused, /\$0 to \$20000\. For a yearly rent, divide it by 12\. Your previous value was kept/); assert.doesNotMatch(refused, /This box/);
  assert.doesNotMatch(words(draw(1500)), /divide it by 12/); assert.equal(NE.takeRejection(), false, 'and Next is not held back for it');
});
test('V20.6 rent: Results asks about it too, only for renters, until someone says it is right', () => {
  const rent = { housingType: 'rent', monthlyRent: 18000 };
  assert.deepEqual(ids(rent), ['monthlyRentYearly']); assert.deepEqual(ids({ ...rent, monthlyRent: 1500 }), []);
  assert.deepEqual(ids({ ...rent, housingType: 'own' }), [], 'an owner\u2019s old rent is not counted, so not questioned');
  const note = PR.findConflicts(norm(rent))[0];
  assert.match(note.text, /\$18,000 a month, which is \$216,000 a year/); assert.match(note.text, /enter \$1,500/);
  assert.equal(PR.openConflicts(norm(rent), { monthlyRent: 18000 }).length, 0); 
});
test('V20.6 rent: once someone says a rent is right, a small change to it is not asked about again', () => {
  const open = (now, said) => PR.openConflicts(norm({ housingType: 'rent', monthlyRent: now }), { monthlyRent: said }).length;
  assert.deepEqual([open(6500, 6500), open(6750, 6500), open(6250, 6500), open(8125, 6500)], [0, 0, 0, 0]);    // 6,500 + a quarter = 8,125
  assert.deepEqual([open(8126, 6500), open(18000, 6500), open(6500, 18000), open(6500, 0), open(6500, undefined)], [1, 1, 1, 1, 1], 'a yearly amount typed later is still asked about');
  // Under the box the same rule, and only for rent: a Social Security amount is asked about again as soon as it changes.
  const BoxAsk = (value, key, kept) => { const w = vm.runInNewContext('(' + BOX.BoxAsk.toString().replace(/_extends/g, 'Object.assign') + ')', { React: { useContext: () => ({ kept, keep() {} }), createElement: () => 'asked' }, CvPlan: 0, window: { PlanRefresh: PR }, cvFocus() {} }); return w({ ask: { key, value, text: '', button: '' } }); };
  assert.equal(BoxAsk(6750, 'monthlyRent', { monthlyRent: 6500 }), null); assert.equal(BoxAsk(18000, 'monthlyRent', { monthlyRent: 6500 }), 'asked');
  assert.equal(BoxAsk(2100, 'ssBenefit', { ssBenefit: 2100 }), null); assert.equal(BoxAsk(2150, 'ssBenefit', { ssBenefit: 2100 }), 'asked');
});

// ---- 3. Where a link lands ---------------------------------------------------------------------------------
test('V20.6 landing: a box taller than the screen opens at its top, with the cursor off its numbers', () => {
  const land = (height, inside) => {
    const seen = {}, el = (name) => ({ name, style: {}, focus() { seen.focus = name; }, scrollIntoView(o) { seen.scroll = [name, o.block]; } });
    const parts = Object.fromEntries(inside.map(n => [n, el(n)]));
    const box = { ...el('box'), getBoundingClientRect: () => ({ height }), querySelector: (q) => { const hit = q.split(',').map(s => s.replace(/[[\]]/g, '')).find(k => parts[k]); return hit ? parts[hit] : null; } };
    store.compassFocusBox = 'healthAsk';
    BOX.useAimedBox({ current: { clientHeight: 640, querySelector: (q) => (q === '[data-ex="healthAsk"]' ? box : null) } });
    assert.equal(store.compassFocusBox, undefined, 'used once'); return seen;
  };
  assert.deepEqual(land(1400, ['data-hrecap', 'data-hcard', 'input']), { scroll: ['box', 'start'], focus: 'data-hrecap' });     // "Change these"
  assert.deepEqual(land(1400, ['data-hcard', 'input']), { scroll: ['box', 'start'], focus: 'data-hcard' });                      // one person
  assert.deepEqual(land(1400, ['input']), { scroll: ['box', 'start'], focus: 'input' });
  assert.deepEqual(land(1400, ['data-hq', 'input']), { scroll: ['data-hq', 'start'], focus: 'data-hq' }, 'an open question still starts at its heading');
  assert.match(read('cover-app', 'retire-ui.jsx'), /data-ex="healthAsk" style=\{\{[^}]*scrollMarginTop: 56 \}\}/, 'room for the Healthcare heading above it');
  assert.match(read('cover-app', 'retire-ui.jsx'), /data-hrecap="" role="group" aria-label=/, 'and a screen reader says what has the focus');
  assert.deepEqual(land(160, ['input']), { scroll: ['box', 'center'], focus: 'input' }, 'an ordinary box is still centered, ready to type in');
});

// ---- 4. Wording --------------------------------------------------------------------------------------------
test('V20.6 wording: nothing on screen says a plan gets published', () => {
  const Babel = require('../vendor/babel.min.js'), cover = read('cover-app', 'compass-cover.jsx');
  assert.match(cover, /<button onClick=\{commit\}[^]{0,400}>Use this as my plan<\/button>/);
  assert.match(cover, /until you tap &ldquo;Use this as my plan\.&rdquo;/, 'the line above the dials names the button');
  // Every string and every piece of text in every screen, comments left out.
  for (const f of fs.readdirSync(path.join(__dirname, '..', 'cover-app'))) {
    const code = Babel.transform(read('cover-app', f), { presets: ['react'], comments: false }).code;
    assert.doesNotMatch(code.replace(/Many published forecasts/g, ''), /\bpublish/i, f);        // that one is about other people's forecasts
  }
});
