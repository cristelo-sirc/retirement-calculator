// tests/v20-12.test.js -- V20.12: trying a suggested change on a phone.
// The promises under test: what a card scores is what's tried, what the page shows is what Keep stores, nothing is a copy of the plan, each person is
// compared with their own score, and a phone holding an old or missing file shows the list from before.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { loadAdapter } = require('./audit-helpers.js');
const { loadBuilders } = require('./ui-builders-helper.js');
const T = require('../cover-app/two-scores.js'), X = require('../cover-app/phone-try.js');
const A = loadAdapter(), ME = A.engine, D = A.DEFAULTS;
T.engine = ME; X.engine = ME; X.scores = T;
const read = (...p) => fs.readFileSync(path.join(__dirname, '..', ...p), 'utf8'), plain = (x) => JSON.parse(JSON.stringify(x));
const norm = (p) => A.normalizeParams({ ...D, ...p }).params;
const score = (p) => new Promise(r => ME.scoreAsync(p, x => r({ score: x.successRate, exact: x.successExact, verdict: x.verdict, word: x.verdictWord })));
const left = (p) => new Promise(r => ME.survivorAsync(p, r));
const home = { housingType: 'own', mortgagePayment: 0, paymentIncludes: 'ask', numPaths: 500, propertyTax: 7500 };
const ONE = norm({ ...home, hasPartner: false, currentAge: 58, retireAge: 66, userPreTax: 420000, userRoth: 40000, taxable: 40000, salary: 85000, spending: 42000, ssBenefit: 30000 });
const GAP = norm({ ...home, currentAge: 64, retireAge: 65, spouseAge: 51, spouseRetireAge: 52, userPreTax: 300000, userRoth: 0, spousePreTax: 0, spouseRoth: 0, taxable: 40000, salary: 95000, spouseSalary: 0, spouseSavingsRate: 0, spending: 32000, ssBenefit: 38000, ssClaimAge: 65, spouseSS: 0, spouseClaimAge: 67 });
const PENSION = norm({ ...home, currentAge: 62, retireAge: 64, spouseAge: 60, spouseRetireAge: 63, userPreTax: 160000, spousePreTax: 60000, spouseRoth: 20000, taxable: 50000, salary: 88000, spouseSalary: 42000, spending: 62000, ssBenefit: 24000, spouseSS: 13000, pension: 45000, pensionStartAge: 64 });
// Every suggestion the two lists can make for a plan, as a card gets it.
const offered = (p) => p.hasPartner ? T.changes(p).flatMap(c => c.ways ? c.ways.map(w => ({ ...c, ...w })) : [c]) : ME.computeMoves(p, 50).moves;

test('V20.12: trying a suggestion gives exactly the plan its card was scored on', async () => {
  for (const p of [GAP, PENSION]) for (const m of offered(p)) assert.deepEqual(plain(X.planOf(p, X.add({}, m, p))), plain(m.plan), m.id);
  for (const m of offered(ONE)) assert.equal((await score(X.planOf(ONE, X.add({}, m, ONE)))).score, m.rate, m.id);
});
test('V20.12: a second change goes on top, in any order, and one of the same kind replaces the first', () => {
  const [delay, spend, you, them] = offered(PENSION); assert.deepEqual([delay.id, spend.id, you.id, them.id], ['delay', 'spend', 'ss', 'ss']);
  const ab = X.add(X.add({}, delay, PENSION), spend, PENSION), ba = X.add(X.add({}, spend, PENSION), delay, PENSION);
  assert.deepEqual(plain(X.planOf(PENSION, ab)), plain(X.planOf(PENSION, ba))); assert.deepEqual(X.ids(ab), ['delay', 'spend']); assert.deepEqual(X.ids(ba), ['spend', 'delay']);
  assert.deepEqual(X.add({ retireAge: 70 }, delay, PENSION), { retireAge: 66 }); assert.deepEqual(X.add(X.add({}, you, PENSION), them, PENSION), { spouseClaimAge: 70 }, 'only the one the card names waits');
  assert.equal(X.isOn({ retireAge: 70 }, delay, PENSION), false); assert.equal(X.isOn(ab, delay, PENSION), true); assert.equal(X.isOn({ ssClaimAge: 70, spouseClaimAge: 70 }, you, PENSION), false);
  assert.deepEqual(X.without(ab, 'delay'), { spending: spend.patch.spending }); assert.deepEqual(X.ids({}), []);
});
test('V20.12: it is the record Try Changes uses, both ways', () => {
  const { window: w } = loadBuilders(ME), [delay, spend] = offered(GAP);
  const kept = w.cvTriedKeep(X.add(X.add({}, delay, GAP), spend, GAP), GAP, null); assert.deepEqual(plain(w.cvTriedNow(kept, GAP)), { retireAge: 67, spending: 29000 });
  assert.deepEqual(Object.keys(kept).sort(), ['card', 'from', 'held', 'on', 'set'], 'dials, never a copy of the plan');
  const edited = norm({ ...GAP, spending: 40000 }); assert.deepEqual(X.ids(w.cvTriedNow(kept, edited)), ['delay'], 'the plan\u2019s own number changed, so that one goes');
  assert.deepEqual(X.ids(w.cvTriedNow(kept, norm({ ...GAP, spouseAge: 55 }))), [], 'about someone else now');
  // A dial can hold any value on a laptop. The phone has words for it.
  assert.deepEqual(X.words('delay', ONE, { retireAge: 70 }), { title: 'Delay retirement 4 years', detail: 'Retire at 70 instead of 66' });
  assert.equal(X.words('delay', ONE, { retireAge: 65 }).title, 'Retire 1 year earlier'); assert.deepEqual(X.words('spend', ONE, { spending: 50000 }), { title: 'Spend $50,000 a year', detail: 'Instead of $42,000' });
  assert.deepEqual(X.words('ss', PENSION, { ssClaimAge: 68, spouseClaimAge: 69 }), { title: 'Change when Social Security starts', detail: 'You start at 68 instead of 67, and your partner at 69 instead of 67' });
});
test('V20.12: Keep stores what the page scored, in a plan begun here too', () => {
  const p = norm({ ...ONE, healthEach: false, healthcare: 8000 }), shell = { isNew: true, kept: {} }, dials = { spending: 38000 };
  const next = ME.normalizeParams(ME.healthForNew(p, { ...p, ...X.toStore(p, dials) }, undefined)).params; assert.equal(next.healthEach, true);
  assert.deepEqual(plain(X.planOf(p, dials, shell)), plain(next)); assert.equal(X.planOf(p, dials, { isNew: false }).healthEach, false);
  assert.deepEqual(X.toStore(GAP, { retireAge: 67 }), { retireAge: 67, spouseRetireAge: 54 }, 'a partner with no pay stops when you do'); assert.deepEqual(X.toStore(PENSION, { retireAge: 66 }), { retireAge: 66 });
});
test('V20.12: the words of a card', () => {
  const say = (p, m, again) => X.words(m.id, p, X.patchOf(m, p), again);
  for (const p of [ONE, GAP, PENSION]) for (const m of offered(p)) assert.equal(say(p, m).title, m.title, 'the name every other list uses');
  const [delay, , you, them, both] = offered(PENSION); assert.equal(say(GAP, offered(GAP)[0]).detail, 'Retire at 67 instead of 65. Your partner has no pay, so their date just follows yours.');
  assert.equal(say(PENSION, delay).detail, 'Retire at 66 instead of 64'); assert.equal(say(PENSION, you).detail, 'You start at 70 instead of 67. Your partner still starts at 67.'); assert.equal(say(PENSION, them).detail, 'Your partner starts at 70 instead of 67. You still start at 67.');
  assert.equal(say(PENSION, both).detail, 'You both start at 70 instead of 67');
  // Kept once already: the list offers the same kind of step again, and it can't look as if nothing was kept.
  assert.equal(say(ONE, { id: 'spend' }, true).title, 'Cut spending another 10%'); assert.equal(say(ONE, { id: 'delay' }, true).title, 'Delay retirement 2 more years');
  assert.equal(X.again('spend', ONE, { spending: 42000 }), true); assert.equal(X.again('spend', ONE, { spending: 41000 }), false); assert.equal(X.again('delay', ONE, { spending: 42000 }), false); assert.equal(X.again('delay', ONE, null), false);
  // Only a step the list would offer again counts: not a dial a laptop moved another way.
  assert.deepEqual(X.steps(ONE, { spending: 38000, retireAge: 68, ssClaimAge: 70 }), { spending: 38000, retireAge: 68 }); assert.deepEqual(X.steps(ONE, { spending: 60000, retireAge: 64 }), {});
  assert.equal(X.gone(['Cut spending 10%'], true), 'You changed a number that \u201cCut spending 10%\u201d starts from, so it is no longer being tried.');
  assert.equal(X.gone(['A', 'B'], false), 'Your plan changed, so \u201cA\u201d and \u201cB\u201d are no longer being tried.');
});

const V = (s) => A.verdictForRate(s), kase = (who, s) => ({ who, age: 80, otherAge: 78, endAge: 92, score: s, exact: s, verdict: V(s).verdict, word: V(s).verdictWord }), own = (s) => ({ score: s, exact: s, verdict: V(s).verdict, word: V(s).verdictWord });
const two = (a, u, s) => { const cases = [kase('user', u), kase('spouse', s)]; return { on: true, first: own(a), second: T.harder(cases), cases }; };
test('V20.12: the page waits, fails or shows both, and never half', () => {
  const now = two(90, 60, 74), was = own(90); let r = X.result(was, now, null, null); assert.equal(r.wait, true); assert.deepEqual(r.rows.map(x => [x.name, x.is]), [['Together', null], ['Partner alone', null]]);
  assert.equal(X.result(was, now, own(95), null).wait, true); assert.equal(X.result(was, now, own(95), null).rows[0].is, null, 'one score alone would look like the answer');
  r = X.result(was, now, own(95), { failed: true }); assert.equal(r.failed, true); assert.equal(r.wait, false); assert.match(X.said(r), /couldn\u2019t/); assert.equal(X.result(was, null, { failed: true }).failed, true);
  r = X.result(was, null, own(95)); assert.deepEqual(r.rows, [{ name: '', was: { score: 90, word: 'On Track' }, is: { score: 95, word: 'On Track' } }]); assert.equal(X.said(r), 'Your score: 95%, now 90%. Not in your plan yet.');
  assert.equal(X.result(was, { on: true, second: false }, own(95)).rows[0].name, 'Together', 'a couple whose second score can\u2019t be worked out');
});
test('V20.12: a trade is said, and so is who would then have the lower score', () => {
  const was = own(90), r = X.result(was, two(90, 60, 74), own(88), [kase('user', 88), kase('spouse', 80)]);
  assert.deepEqual(r.rows.map(x => [x.name, x.was.score, x.is.score]), [['Together', 90, 88], ['Partner alone', 60, 88], ['You alone', 74, 80]], 'each person against their own score');
  assert.match(r.note, /A trade: 2 points less together\. Together would go from On Track to Tight\. The lower of the last two would then be you alone\./);
  assert.match(X.result(was, two(90, 60, 74), own(88), [kase('user', 88), kase('spouse', 89)]).note, /^A trade: 2 points less together, 28 more for your partner alone\./);
  assert.match(X.result(was, two(90, 60, 74), own(95), [kase('user', 52), kase('spouse', 89)]).note, /Your lowest score would go from 60% to 52%\.$/);
  // A plan-to age can end a test: said, never shown as a zero.
  // And a later date can start one: the second score appears, with nothing to compare it with.
  const fresh = X.result(own(13), null, own(100), [kase('user', 97)]); assert.deepEqual(fresh.rows.map(x => [x.name, x.was && x.was.score, x.is.score]), [['Together', 13, 100], ['Partner alone', null, 97]]); assert.equal(X.result(own(13), null, own(100), null).wait, true); assert.equal(X.result(own(13), null, own(100), []).rows.length, 1); assert.equal(X.result(own(13), null, own(100), { failed: true }).failed, true, 'not dropped without a word');
  const gone = X.result(was, two(90, 60, 74), own(95), []); assert.equal(gone.wait, false); assert.equal(gone.rows[1].is, false); assert.match(X.said(gone), /not tested any more/);
});
test('V20.12: a change that adds nothing on top of the others is called out', () => {
  const now = X.result(own(90), two(90, 60, 74), own(99), [kase('user', 99), kase('spouse', 99)]), say = (a, l) => X.extra('Wait', 1, now, a, l, true);
  assert.equal(say(own(99), [kase('user', 99), kase('spouse', 99)]), '\u201cWait\u201d adds nothing on top of the other one.'); assert.equal(say(own(100), [kase('user', 99), kase('spouse', 99)]), '\u201cWait\u201d takes points away on top of the other one.');
  assert.equal(say(own(99), [kase('user', 90), kase('spouse', 99)]), ''); assert.equal(say(null, null), '', 'not known, not said'); assert.equal(X.extra('Wait', 2, now, own(99), [kase('user', 99)], true), '\u201cWait\u201d adds nothing on top of the others.');
});
test('V20.12: an answer about a pension counts in what\u2019s tried', async () => {
  const run = async (n) => { const p = norm({ ...PENSION, pensionLeft: n }), q = X.planOf(p, { spending: 56000 }); assert.equal(q.pensionLeft, n); return (await left(q)).find(x => x.who === 'user').exact; };
  const none = await run(0), all = await run(100), half = await run(null); assert.ok(none < half && half < all, `${none} ${half} ${all}`);
});

test('V20.12: the screens', () => {
  const page = read('index.html'), try_ = read('cover-app', 'phone-try.jsx'), phone = read('cover-app', 'cover-mobile.jsx'), lists = read('cover-app', 'two-scores.jsx'), short = read('cover-app', 'short-start.jsx'), laptop = read('cover-app', 'compass-cover.jsx');
  assert.ok(page.indexOf('two-scores.js?') < page.indexOf('phone-try.js?') && page.indexOf('two-scores.jsx?') < page.indexOf('phone-try.jsx?') && page.indexOf('phone-try.jsx?') < page.indexOf('cover-mobile.jsx?'));
  assert.match(page, /<CoverMobile \{\.\.\.shared\} tried=\{tried\} onTry=\{setTried\}/);
  // An old or missing neighbor: nothing is defined, and every use of a piece here is behind `trying`.
  assert.match(try_, /if \(!X \|\| !T \|\| !T\.sides .*\) return;/); assert.match(phone, /const trying = window\.usePhoneTry \? /);
  for (const m of phone.matchAll(/<window\.(Try\w+)/g)) assert.match(phone.slice(Math.max(0, m.index - 1400), m.index), /trying/, m[1]);
  assert.match(try_, /if \(!plan \|\| plan\.isSample\) return null;/, 'the sample is nobody\u2019s plan to keep');
  // The laptop has none of it.
  assert.doesNotMatch(laptop, /usePhoneTry|TryPage|trying=\{/); assert.match(lists, /two\.moves\.map\(m => trying \? /); assert.match(short, /show = \(id\) => \{ if \(onHold\) onHold\(\(\) => go\(id\), id\); else go\(id\); \}/);
  // A plan from a file, a new start or another tab is counted, so no message or "another 10%" follows the old one onto it.
  assert.equal(page.match(/setTried\(null\)/g).length, page.match(/io\._arrived = /g).length); assert.match(try_, /if \(q === params\) return \{ \.\.\.q, \.\.\.patch \};/);
  // Words only a screen reader gets are position: absolute. Without this they hang below the screen, and a scroll slides the header and tabs away.
  assert.match(read('cover-app/cover-mobile.jsx'), /<main style=\{\{ flex: 1, position: 'relative', overflowY: 'auto'/);
  // Trying and undoing must never take away the only way back from an earlier change.
  assert.ok(!/_did\.back !== undefined\) io\._did = null/.test(try_)); assert.match(try_, /Your earlier change is undone\./);
  // Nothing being tried is ever stored, and only Keep writes the plan.
  assert.doesNotMatch(try_ + read('cover-app', 'phone-try.js'), /localStorage|sessionStorage/); assert.equal(try_.match(/setParams\(/g).length, 1);
});
