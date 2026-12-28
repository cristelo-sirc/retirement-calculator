// tests/v20-7.test.js -- V20.7: the short first path, the details offered after the score, and what Compass filled in.
// The promise under test: the short path writes the same settings with the same limits as the eight chapters, no saved plan moves,
// and every score shown beside a detail is the score the plan gets when it is added.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { Worker } = require('node:worker_threads');
const { loadAdapter } = require('./audit-helpers.js');
const PR = require('../cover-app/plan-refresh.js');
const SHORT = require('../cover-app/short-start.js');
const A = loadAdapter(), ME = A.engine, D = A.DEFAULTS;
SHORT.engine = ME; SHORT.refresh = PR;
const S = SHORT.ShortStart, read = (...p) => fs.readFileSync(path.join(__dirname, '..', ...p), 'utf8');
const norm = (p) => A.normalizeParams({ ...D, ...p }).params, plain = (x) => JSON.parse(JSON.stringify(x)), fresh = (p) => norm(ME.healthSplit(norm(p), true));
const nobody = () => false, keysOf = (p, open) => S.STEPS.flatMap((s, i) => S.fields(i, p, open).map(f => f.k)).filter(Boolean);
function mulberry32(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function randomPlans(n, seed) {
  const r = mulberry32(seed), int = (a, b) => a + Math.floor(r() * (b - a + 1)), yes = (p) => r() < p, out = [];
  for (let i = 0; i < n; i++) {
    const age = int(35, 70), two = yes(0.6), mate = int(35, 72), stop = int(age + 1, Math.min(80, age + 25)), mateStop = int(mate + 1, Math.min(80, mate + 25));
    const each = yes(0.7), health = { healthPlan: ['ask', 'own', 'military', 'unsure'][int(0, 3)], spouseHealthPlan: ['ask', 'own', 'retiree', 'partner'][int(0, 3)] };
    out.push(norm({ ...(each ? fresh : norm)({ hasPartner: two, currentAge: age, spouseAge: mate, retireAge: stop, spouseRetireAge: mateStop, endAge: int(82, 100), coverPartner: yes(0.7), salary: yes(0.85) ? int(20, 250) * 1000 : 0, spouseSalary: yes(0.7) ? int(20, 160) * 1000 : 0,
      savingsRate: int(0, 30), spouseSavingsRate: int(0, 20), userPreTax: int(0, 150) * 10000, spousePreTax: int(0, 60) * 10000, userRoth: int(0, 30) * 10000, taxable: yes(0.6) ? int(0, 60) * 10000 : 0, spending: int(20, 160) * 1000,
      ssBenefit: int(0, 45) * 1000, spouseSS: int(0, 35) * 1000, ssClaimAge: int(62, 70), housingType: yes(0.7) ? 'own' : 'rent', mortgagePayment: yes(0.5) ? int(5, 40) * 100 : 0, mortgageLastAge: int(age, 85), paymentIncludes: ['yes', 'no', 'ask'][int(0, 2)], propertyTax: int(0, 15) * 1000, monthlyRent: int(8, 40) * 100,
      pension: yes(0.2) ? int(5, 60) * 1000 : 0, legacyGoal: yes(0.15) ? 100000 : 0, enableGuardrails: yes(0.2), enablePartTime: yes(0.2), partTimeIncome: int(0, 30) * 1000, partTimeStartAge: stop, partTimeEndAge: stop + int(0, 8), enableWindfall: yes(0.15), windfallAmount: 80000, windfallAge: int(age, 80),
      enableRothConversion: yes(0.15), rothConversionAmount: 20000, rothConversionStartAge: stop, rothConversionEndAge: stop + 6, employerContributionRate: yes(0.3) ? 4 : 0, stateTaxRate: yes(0.3) ? 5 : 0, stockAllocation: yes(0.3) ? 80 : 60, numPaths: 500 }), ...(each ? health : {}) }));
  }
  return out;
}
const PLANS = randomPlans(400, 7);

// ---- every setting still has a place --------------------------------------------------------------
test('V20.7: every setting is on the short path, in a detail, or named as one only the chapters hold', () => {
  const seen = new Set(S.ELSEWHERE);
  for (const p of [{}, { hasPartner: false }, { housingType: 'rent' }, { mortgagePayment: 1000, pension: 5000, spousePension: 5000, stateTaxRate: 4 }]) keysOf(fresh(p), nobody).forEach(k => seen.add(k));
  for (const id of Object.keys(S.ITEMS)) S.ITEMS[id].keys.forEach(k => seen.add(k));
  const health = ['healthcare', 'healthcare65', 'healthEach', 'healthPlan', 'spouseHealthPlan', 'healthBefore', 'spouseHealthBefore', 'healthFrom65', 'spouseHealthFrom65'];   // the Health step (HealthCosts)
  assert.deepEqual(Object.keys(D).filter(k => !seen.has(k) && !health.includes(k)), ['enableSpousalBenefit'], 'retired in V20.3');
  assert.match(read('cover-app', 'short-start.jsx'), /<window\.HealthCosts [^>]*params=\{params\} setParams=\{setParams\}/);
  // The chapters are still there, a tap away on both layouts, and lead back.
  for (const f of ['cover-inputs.jsx', 'cover-mobile.jsx']) assert.match(read('cover-app', f), /See the short version/, f);
  assert.match(read('cover-app', 'short-start.jsx'), /See every setting/);
});
test('V20.7: a box takes the same numbers here as in the chapters', () => {
  const src = read('cover-app', 'cover-inputs.jsx'), limits = {};
  for (const m of src.matchAll(/<CField ([\s\S]*?)\/>/g)) {
    const k = (m[1].match(/update\('([^']+)'/) || [])[1], lo = m[1].match(/ min=\{(-?\d+)\}/), hi = m[1].match(/ max=\{(\d+)\}/); if (k) limits[k] = [lo && +lo[1], hi && +hi[1]];
  }
  const p = fresh({ mortgagePayment: 1000, pension: 5000, spousePension: 5000, stateTaxRate: 4, retireAge: 57, spouseRetireAge: 57, enableRothConversion: true, partTimeIncome: 1, spousePartTimeIncome: 1 }), rent = fresh({ housingType: 'rent' });
  const list = S.STEPS.flatMap((s, i) => S.fields(i, p, nobody).concat(S.fields(i, rent, nobody))).concat(...Object.keys(S.ITEMS).map(id => S.ITEMS[id].fields(p, p).filter(Boolean)));
  let checked = 0;
  for (const f of list.filter(x => x.t === 'num' && limits[x.k])) {
    if (limits[f.k][1] !== null) { assert.equal(f.max, limits[f.k][1], f.k + ' max'); checked++; }
    if (limits[f.k][0] !== null && f.k !== 'spending') assert.equal(f.min, limits[f.k][0], f.k + ' min');
  }
  assert.ok(checked >= 35, `${checked}`);
  const spend = list.find(f => f.k === 'spending'); assert.equal(spend.min, 500, 'a month\u2019s amount gets in, so that it can be asked about'); assert.equal(spend.ask, 'spending');
});
test('V20.7: about 20 questions for one person and 30 for two, as the opening screen says', () => {
  const home = { mortgagePayment: 1500, paymentIncludes: 'yes' };
  for (const p of [{}, { retireAge: 62 }]) assert.equal(S.count(fresh({ ...home, ...p, hasPartner: false }), nobody), 20);   // V20.13: one more, optional: what your employer adds
  for (const p of [{}, { retireAge: 62, spouseRetireAge: 61 }]) assert.equal(S.count(fresh({ ...home, ...p }), nobody), 31);
  assert.match(read('cover-app', 'compass-cover.jsx'), /Answer about 20 questions, or about 30 if you&rsquo;re planning with a partner/);
});

// ---- Next -----------------------------------------------------------------------------------------------
test('V20.7: Next waits only for questions with no fair guess, and says which', () => {
  const p = fresh({ retireAge: 62, mortgagePayment: 1500 }), left = PR.examplesLeft(p, ['short'], D), open = (k) => left.some(e => e.key === k);
  assert.deepEqual([0, 1, 2, 3, 4].map(i => S.missing(i, p, open).filter(f => !f.first).map(f => f.k)), [[], [], ['spending', 'paymentIncludes', 'propertyTax'], ['healthAsk'], ['q:pension', 'q:spousePension', 'q:tax']]);
  assert.deepEqual(S.missing(2, fresh({ housingType: 'rent' }), (k) => PR.examplesLeft(fresh({ housingType: 'rent' }), ['short', 'spending'], D).some(e => e.key === k)).map(f => f.k), ['monthlyRent']);
  assert.deepEqual(S.missing(2, fresh({}), (k) => PR.examplesLeft(fresh({}), ['short'], D).some(e => e.key === k)).map(f => f.k), ['spending', 'mortgagePayment', 'propertyTax'], 'a home that costs nothing is never assumed');
  assert.equal(S.firstMissing(p, open), 1);   // V20.13: pay and savings are waited for too, on step two
  const said = norm(ME.healthAnswer({ ...p, paymentIncludes: 'yes' }, 'unsure', [null, null]));
  assert.equal(S.firstMissing(said, () => false), -1); assert.equal(S.missing(3, said, open).length, 0, 'not sure is an answer');
  assert.equal(S.firstMissing(norm({ retireAge: 62, spending: 60000 }), nobody), -1, 'a saved plan is never held');
  const jsx = read('cover-app', 'short-start.jsx');
  assert.match(jsx, /One answer needed before you go on/); assert.match(jsx, /\{hold\}\s*<div className="cv-tiny-wrap"/, 'right above the button');
  assert.match(jsx, /if \(!old \|\| told\.current === old\) return false;/, 'a number that wasn\u2019t kept is said once');
});
test('V20.7: yes and no answers', () => {
  const p = fresh({ hasPartner: false, retireAge: 62 });
  const y = S.write(p, 'q:pension', 'yes'); assert.equal(y.pension, 12000); assert.equal(y.pensionStartAge, 62); assert.equal(S.write({ ...y, pension: 30000 }, 'q:pension', 'yes').pension, 30000);
  assert.equal(S.write(y, 'q:pension', 'no').pension, 0); assert.equal(S.write(y, 'q:pension', 'unsure').pension, 0);
  assert.equal(S.write(p, 'q:tax', 'yes').stateTaxRate, 4); assert.equal(S.write({ ...p, stateTaxRate: 6 }, 'q:tax', 'yes').stateTaxRate, 6); assert.equal(S.write({ ...p, stateTaxRate: 6 }, 'q:tax', 'no').stateTaxRate, 0);
});
test('V20.7: a partner with no pay follows your date, and a date someone chose is left alone', () => {
  const p = fresh({ currentAge: 58, retireAge: 64, spouseAge: 55, spouseRetireAge: 62 });
  const none = S.write(p, 'spouseSalary', 0); assert.equal(none.spouseRetireAge, 61); assert.ok(!keysOf(none, nobody).includes('spouseRetireAge'), 'not asked');
  assert.equal(S.write(none, 'retireAge', 66).spouseRetireAge, 63); assert.equal(S.write(p, 'retireAge', 66).spouseRetireAge, 62, 'with pay it is theirs');
  const chosen = norm({ ...p, spouseSalary: 0, spouseRetireAge: 58 }); assert.equal(S.write(chosen, 'spending', 50000).spouseRetireAge, 58); assert.equal(S.write(chosen, 'retireAge', 66).spouseRetireAge, 58);
  assert.ok(keysOf(chosen, nobody).includes('spouseRetireAge'), 'and it is on screen, because it changes the score');
  assert.ok(!PR.findConflicts(none).some(c => c.id === 'partnerNoPay'));
});
test('V20.7: a month\u2019s pay or spending in a yearly box is asked about', () => {
  assert.equal(PR.monthlyYearNote(4000, 200).yearly, 48000); assert.match(PR.monthlyYearNote(2300, 500).text, /Is \$2,300 the monthly amount/);
  for (const v of [0, 199, 10000, 85000, NaN]) assert.equal(PR.monthlyYearNote(v, 200), null);
});

// ---- examples and marks --------------------------------------------------------------------------------
test('V20.7: examples on the short path: marked, answered, saved and opened again', () => {
  const p = fresh({ spending: 60000 }), left = (t, q) => PR.examplesLeft(q || p, t, D).map(e => e.key);
  assert.deepEqual(left(['x']).filter(k => /^q:|mortgagePayment|ClaimAge/.test(k)), [], 'a plan begun before V20.7 gets no new marks');
  const now = left(['short']); for (const k of ['q:pension', 'q:spousePension', 'q:tax', 'mortgagePayment', 'ssClaimAge', 'spouseClaimAge']) assert.ok(now.includes(k), k);
  const steps = PR.examplesLeft(p, ['short'], D).map(e => e.step); assert.deepEqual(steps, steps.slice().sort(), 'in the order they are asked'); assert.ok(PR.examplesLeft(p, ['short'], D).every(e => e.label && e.value));
  // Yes opens an example amount; typing over it, or typing the amount in the chapters, makes it theirs.
  const yes = S.write(p, 'q:pension', 'yes'), t1 = PR.touch(['short', 'q:pension'], p, yes, D, 'pension'); assert.ok(left(t1, yes).includes('pension'));
  const typed = { ...yes, pension: 20000 }, t2 = PR.touch(t1, yes, typed, D); assert.ok(!left(t2, typed).includes('pension'));
  const direct = { ...p, pension: 9000, stateTaxRate: 5 }, t3 = PR.touch(['short'], p, direct, D); assert.ok(t3.includes('q:pension') && t3.includes('q:tax')); assert.ok(!left(t3, { ...direct, pension: 0 }).includes('q:pension'), 'back to 0 is an answer');
  // A file carries what is still open, and nothing about it is in the plan.
  const file = left(['short', 'q:tax', 'spending']).concat('short'), back = PR.touchedFromFile(file, p, D); assert.ok(PR.isShort(back)); assert.deepEqual(left(back), left(['short', 'q:tax', 'spending']));
  assert.deepEqual(PR.touchedFromFile(['short'], p, D).filter(k => k.startsWith('q:')).length, 3, 'a finished one asks nothing again');
  assert.equal(PR.touchedFromFile(['q:tax'], p, D), null); assert.equal(PR.touchedFromFile(undefined, p, D), null);
  assert.ok(!Object.keys(D).some(k => /short|^q:/i.test(k)));
});
test('V20.7: saved plans open on the chapters, new ones on the short path', () => {
  const html = read('index.html');
  assert.match(html, /return \(hasSession \|\| unreadable\.current\) && !window\.PlanRefresh\.isShort\(touchedRef\.current\) \? 'all' : 'short';/);
  assert.match(html, /storeTouched\(\['short'\]\); setView\('short'\)/); assert.match(html, /setView\(window\.PlanRefresh\.isShort\(io\._pendingTouched\) \? 'short' : 'all'\)/);
  for (const k of Object.keys(D)) { const at = S.stepFor(k, fresh({ mortgagePayment: 1, pension: 1, spousePension: 1, stateTaxRate: 1 })); assert.ok(at === null || (at >= 0 && at < 5)); }
  assert.equal(S.stepFor('healthAsk', norm({})), 3); assert.equal(S.stepFor('healthHelp', norm({})), null, 'only the chapters have it, so a link to it opens them');
  assert.equal(S.relabel('set \u201cPartner retires at\u201d to 61'), 'set \u201cThe age they\u2019ll stop working\u201d to 61'); assert.equal(S.relabel(null), null);
});

// ---- the details ---------------------------------------------------------------------------------------
test('V20.7: every detail can be added, taken out, and leaves everything else alone', () => {
  const seen = {};
  for (const p of PLANS) {
    for (const id of S.left(p)) {
      const it = S.ITEMS[id], d = S.withExample(id, p); seen[id] = 1;
      assert.ok(!S.same(d, p), `${id}: the example changes something`); assert.ok(S.isOn(id, d), `${id} counts as added`);
      assert.deepEqual(plain(norm({ ...p, ...S.patchOf(p, d) })), plain(d), `${id}: storing it gives the plan that was scored`);
      assert.deepEqual(Object.keys(S.patchOf(p, d)).filter(k => !it.keys.includes(k) && !/^(healthcare|healthcare65)$/.test(k)), [], `${id} touches only its own settings`);
      assert.ok(!S.isOn(id, norm({ ...d, ...it.off })), `${id} can be taken out`); assert.ok(S.added(d).includes(id) && !S.left(d).includes(id));
      for (const w of [S.title(id, d), S.why(id, p), it.say(d, p), it.val(d)]) assert.ok(typeof w === 'string' && w.length > 1 && !/undefined|NaN|null|false/.test(w), `${id}: ${w}`);
      for (const f of it.fields(d, p).filter(Boolean)) if (f.t === 'num') assert.ok(d[f.k] >= f.min && d[f.k] <= f.max, `${id} ${f.k}: ${d[f.k]} fits its own box ${f.min}-${f.max}`);
      assert.deepEqual(plain(S.trying(id, p, S.opening(id, p))), plain(d), `${id}: opening it shows its example`); assert.deepEqual(plain(S.trying(id, d, S.opening(id, d))), plain(d), `${id}: opening it again changes nothing`);
    }
    for (const id of S.added(p)) { const it = S.ITEMS[id]; assert.deepEqual(plain(it.grp === 'more' ? S.norm(p) : p), plain(p)); assert.ok(!/undefined|NaN|null/.test(it.val(p) + S.why(id, p)), id); }
    for (const id of S.filled(p)) { assert.ok(it_ok(S.ITEMS[id].val(p)), id); for (const x of S.examples(id, p)) assert.ok(it_ok(x.words), id); if (S.ITEMS[id].grp === 'assume' && S.isOwn(id, p)) assert.ok(!S.isOwn(id, norm({ ...p, ...S.resetPatch(id, p) })), `${id} goes back`); }
  }
  function it_ok(w) { return typeof w === 'string' && w.length > 1 && !/undefined|NaN|null|false/.test(w); }
  assert.deepEqual(Object.keys(S.ITEMS).filter(id => S.ITEMS[id].grp === 'more' && !seen[id]), [], 'all of them were tried');
});
test('V20.7: biggest first, whichever way it moves the score', () => {
  assert.deepEqual(S.rank([{ id: 'a', m: 2 }, { id: 'b', m: -22 }, { id: 'c', m: 13 }]).map(x => x.id), ['b', 'c', 'a']);
  const ui = read('cover-app', 'short-start.jsx'); assert.match(ui, /Math\.abs\(x\.m\) >= 3/); assert.match(ui, /Each one moves your score by 2 points or less/);
  assert.match(S.why('trim', norm({})), /only because you\u2019d be living on less/, 'the one that is easy to add for the points says what it costs');
});

// ---- what the first review round found -------------------------------------------------------------------
test('V20.7: a file answers only what was on screen', () => {
  const ex = (t, p) => PR.examplesLeft(p, t, D).map(e => e.key), trip = (t, p) => PR.touchedFromFile(ex(t, p).concat('short', t.filter(k => PR.UNSURE.includes(k))), p, D);
  const all = Object.keys(D).concat('short', 'q:pension', 'q:spousePension', 'q:tax'), solo = fresh({ hasPartner: false, retireAge: 66, spending: 60000 }), back = trip(all, solo);
  assert.deepEqual(ex(back, solo), [], 'a finished plan stays finished');
  const two = norm({ ...solo, hasPartner: true }); for (const k of ['q:spousePension', 'spouseClaimAge']) assert.ok(ex(back, two).includes(k), k + ' is still asked when a partner is added later');
  const yes = S.write(solo, 'q:pension', 'yes'); assert.ok(ex(PR.touch(back, solo, yes, D, 'pension'), yes).includes('pension') && ex(PR.touch(back, solo, yes, D, 'pension'), yes).includes('pensionStartAge'), 'our amount and our age are tagged after a round trip too');
  assert.ok(trip(['short', 'spending', 'q:pension', 'u:pension'], solo).includes('u:pension'), '"Not sure" is still "Not sure"');
  const own = { ...yes, pension: 30000, pensionStartAge: 60 }; assert.deepEqual(ex(trip(all, own), own), []);
});
test('V20.7: the age a pension starts is an example until it is set', () => {
  const p = fresh({ hasPartner: false, retireAge: 66 }), yes = S.write(p, 'q:pension', 'yes'), t = PR.touch(['short', 'q:pension'], p, yes, D, 'pension'), left = (l, q) => PR.examplesLeft(q, l, D).map(e => e.key).filter(k => /ension/.test(k));
  assert.deepEqual(left(t, yes), ['pension', 'pensionStartAge']); const typed = { ...yes, pensionStartAge: 60 }; assert.deepEqual(left(PR.touch(t, yes, typed, D), typed), ['pension']);
  const later = { ...yes, retireAge: 68 }; assert.ok(left(PR.touch(t, yes, later, D), later).includes('pensionStartAge'));
});
test('V20.7: a partner\u2019s date is ours until they give one, and an amount typed in the chapters is theirs', () => {
  const p = fresh({ retireAge: 65 }), none = S.write(p, 'spouseSalary', 0), t = PR.touch(['short'], p, none, D); assert.ok(!t.includes('spouseRetireAge'));
  const moved = S.write(none, 'retireAge', 66); assert.ok(!PR.touch(t, none, moved, D).includes('spouseRetireAge'));
  const back = { ...none, spouseSalary: 50000, spouseRetireAge: 65 }; assert.ok(PR.examplesLeft(back, PR.touch(t, none, back, D), D).some(e => e.key === 'spouseRetireAge'));
  assert.ok(PR.touch(['short'], p, { ...p, spouseRetireAge: 60 }, D).includes('spouseRetireAge')); assert.ok(PR.touch(t, none, { ...none, spouseRetireAge: 58 }, D).includes('spouseRetireAge'));
  assert.ok(PR.touch(['short'], p, { ...p, pension: 12000 }, D).includes('pension'), 'typed over an open question');
  assert.ok(!PR.touch(['short', 'q:pension'], p, { ...p, pension: 12000 }, D, 'pension').includes('pension'), 'filled in by Yes');
  assert.ok(PR.touch(['short', 'q:pension', 'q:tax'], p, { ...p, pension: 12000, stateTaxRate: 4 }, D).includes('stateTaxRate'), 'typed in the chapters after a No');
});
test('V20.7: a month of spending in the yearly box is asked about on Results until it is answered', () => {
  const ids = (p, kept) => PR.openConflicts(norm(p), kept).map(c => c.id);
  assert.ok(ids({ spending: 4000 }).includes('spendingMonthly')); assert.ok(!ids({ spending: 4000 }, { spending: 4000 }).includes('spendingMonthly')); assert.ok(!ids({ spending: 10000 }).includes('spendingMonthly'));
});
test('V20.7: opening a detail never switches on what someone switched off, and stores only what it changed', () => {
  const p = norm({ hasPartner: true, retireAge: 62, partTimeIncome: 40000, enablePartTime: false, spouseEnablePartTime: true, spousePartTimeIncome: 10000 }), c = S.opening('part', p), from = S.trying('part', p, c);
  assert.equal(from.enablePartTime, false); assert.equal(from.partTimeIncome, 0);
  const t = S.trying('part', p, S.change('part', p, c, 'spousePartTimeIncome', 12000)); assert.deepEqual(plain(S.patchOf(from, t)), { spousePartTimeIncome: 12000 });
  // The plan changed meanwhile, in another tab: the detail is laid over it.
  const q = { ...p, spending: 50000 }; assert.equal(S.trying('part', q, c).spending, 50000);
  const job = (o) => S.examples('ssjob', norm(o)).map(x => x.words); assert.deepEqual(job({}), ['If your job skips it', 'If your partner\u2019s job skips it']); assert.deepEqual(job({ hasPartner: false, jobNoSS: true }), ['If your job takes it out']);
  for (const [id, o] of [['part', { enablePartTime: true, partTimeIncome: 0 }], ['lump', { enableWindfall: true, windfallAmount: 0 }], ['slow', { enableSpendingReduction: true, spendingReductionPercent: 0 }]]) assert.equal(S.isOn(id, norm(o)), false, id + ' with nothing in it is not in the plan');
  const theirs = norm({ salary: 0 }); assert.match(S.title('raise', theirs), /^Your partner/); assert.match(S.ITEMS.raise.say(theirs), /^If their raises/);
});

// ---- scores in the background ----------------------------------------------------------------------------
test('V20.7: the background worker gives the app\u2019s own score', async () => {
  const dir = path.join(__dirname, '..', 'cover-app'), shim = `const { parentPort } = require('node:worker_threads'), fs = require('node:fs'), vm = require('node:vm'), path = require('node:path');
    globalThis.self = globalThis; globalThis.addEventListener = () => {}; globalThis.postMessage = m => parentPort.postMessage(m); globalThis.importScripts = (...f) => f.forEach(x => vm.runInThisContext(fs.readFileSync(path.join(${JSON.stringify(dir)}, x.split('?')[0]), 'utf8')));
    vm.runInThisContext(fs.readFileSync(path.join(${JSON.stringify(dir)}, 'score-worker.js'), 'utf8')); parentPort.on('message', d => globalThis.onmessage({ data: d }));`;
  const w = new Worker(shim, { eval: true }), ask = (m) => new Promise((res, rej) => { w.once('message', res); w.once('error', rej); w.postMessage(m); });
  assert.deepEqual(await ask('hello'), { ready: true, shares: true });
  for (const p of [norm({}), ...PLANS.slice(0, 12).map(x => norm({ ...x, numPaths: 1000 }))]) {
    const here = await new Promise(res => ME.scoreAsync(plain(p), res)), there = await ask({ key: 'k', plan: plain(p) });
    assert.deepEqual([there.r.score, there.r.exact, there.r.verdict], [here.successRate, here.successExact, here.verdict]);
  }
  await w.terminate();
  assert.match(read('cover-app', 'score-worker.js'), /importScripts\('\.\.\/engine\.js\?v=\d+\.\d+', 'real-engine\.js\?v=\d+\.\d+'\)/);
});
test('V20.7: without workers the page works through the list itself, and what is no longer wanted is dropped', async () => {
  const text = read('cover-app', 'short-start.js'), run = (win) => { const m = { exports: {} }; new Function('window', 'module', text)(win, m); m.exports.engine = win.MockEngine; m.exports.refresh = PR; return m.exports.ScorePool; };
  const calls = [], win = { setTimeout, clearTimeout, MockEngine: { scoreAsync: (p, cb) => { calls.push(p.n); const t = setTimeout(() => cb({ successRate: p.n }), 5); return () => clearTimeout(t); } } };
  const pool = run(win), landed = () => new Promise(res => { const off = pool.on(() => { off(); res(); }); });
  let l = landed(); assert.equal(pool.want({ n: 1 }, 'a'), null); assert.equal(pool.mode(), 'slow'); await l; assert.equal(pool.peek({ n: 1 }).score, 1);
  l = landed(); pool.want({ n: 2 }, 'a'); pool.want({ n: 3 }, 'a'); pool.want({ n: 5 }, 'a'); pool.want({ n: 5 }, 'b'); pool.drop('a'); pool.want({ n: 4 }, 'b', true); await l; await landed(); assert.equal(pool.peek({ n: 4 }).score, 4); assert.equal(pool.peek({ n: 3 }), null); assert.equal(pool.peek({ n: 5 }).score, 5, 'someone else still wanted it');
  // A worker that breaks hands its plan back.
  const broken = run({ setTimeout, clearTimeout, navigator: { hardwareConcurrency: 2 }, Worker: class { postMessage(m) { setTimeout(() => (m === 'hello' ? this.onmessage({ data: { ready: true, shares: true } }) : this.onerror()), 1); } terminate() {} }, MockEngine: win.MockEngine });
  l = new Promise(res => broken.on(res)); broken.want({ n: 9 }, 'a'); await l; assert.equal(broken.peek({ n: 9 }).score, 9);
});
