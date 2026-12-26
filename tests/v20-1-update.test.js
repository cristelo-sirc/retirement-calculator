// tests/v20-1-update.test.js -- V20.1: 2027 figures, the sample plan's move, the after-65 health
// note, the yearly update reminder and the falls-behind notice.
// The clock is fixed in every test, and the zone is Cris's: December 31 evening in Texas is already
// January 1 in UTC, which is the mistake these dates would catch. (Each test file is its own process.)
process.env.TZ = 'America/Chicago';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { loadAdapter, loadFinancialEngine } = require('./audit-helpers.js');
const { loadBuilders } = require('./ui-builders-helper.js');
const PR = require('../cover-app/plan-refresh.js');
const E = loadFinancialEngine(), A = loadAdapter(), ME = A.engine, D = ME.DEFAULTS;
const W = loadBuilders(ME).window;
W.PlanRefresh = PR;
const ROOT = path.join(__dirname, '..');
const read = (...p) => fs.readFileSync(path.join(ROOT, ...p), 'utf8');
const plain = (o) => JSON.parse(JSON.stringify(o));
const at = (s) => new Date(s);
const engineYear = Number(read('engine.js').match(/const MODEL_BASE_YEAR = (\d{4});/)[1]);

// ---------------------------------------------------------------- figures and wording stay in step

test('V20.1: every part of the app is on the same figures year', () => {
  assert.equal(engineYear, 2027);
  assert.equal(ME.PART_B.year, engineYear, 'the Part B premium is for the engine\'s year');
  assert.equal(ME.PART_B.annual, Math.round(ME.PART_B.monthly * 12), 'annual = monthly x 12, whole dollars');
  assert.equal(D.healthcare65, ME.HEALTH65.typical, 'the sample plan uses the typical cost (V20.4)'); assert.ok(ME.HEALTH65.typical > ME.PART_B.annual);
  // By law the second Part B surcharge step equals the standard premium itself (each is 25% of total
  // cost), so the premium must fit the engine's surcharge table: 249.10 less the 39.70 Part D part.
  assert.ok(Math.abs(E.calculateIRMAA(300000, 'MFJ', 1) / 12 - 39.70 - ME.PART_B.monthly) < 0.001, 'premium and surcharge table are the same year');
  assert.match(read('engine.js'), /window\.COMPASS_FIGURES_YEAR = MODEL_BASE_YEAR;/, 'the notice reads the engine\'s own year');
  // Help text is static, so check its typed years and amount.
  const help = read('cover-app', 'retire-ui.jsx');
  const years = [/The (\d{4}) Roth catch-up rule/, /whether (\d{4}) catch-up contributions/, /the (\d{4}) standard Medicare Part B premium/]
    .map(re => { const m = help.match(re); assert.ok(m, `help text has ${re}`); return Number(m[1]); });
  assert.deepEqual(years, [engineYear, engineYear, engineYear]);
  assert.ok(help.includes('$' + ME.PART_B.annual.toLocaleString('en-US') + ', the ' + engineYear), 'help text amount');
});

test('V20.1: Social Security help says statements assume work until 67, for both people', () => {
  const help = read('cover-app', 'retire-ui.jsx');
  const entry = (key) => { const i = help.indexOf('\n  ' + key + ':'); assert.ok(i > 0, key); return help.slice(i, help.indexOf('\n  ', help.indexOf('detail:', i))); };
  // "usually": benefits use the best 35 years, so someone who already has 35 good ones may lose little.
  assert.match(entry('ssBenefit'), /Your statement assumes you keep working at your current pay until 67\. If you plan to stop earlier, your real benefit will usually be lower/);
  assert.match(entry('spouseSS'), /Their statement assumes they keep working at their current pay until 67\. If they plan to stop earlier, their real benefit will usually be lower/);
  // The yearly update asks for this number, so it says so there too, and which number it wants: the engine
  // applies claiming early or late itself, so the statement's age-62 or age-70 amount would count it twice.
  const flow = read('cover-app', 'cover-update.jsx');
  assert.match(flow, /Use the monthly amount at 67, times 12\. It assumes you work until then; if you plan to stop earlier, use an estimate based on that age\./);
  assert.match(flow, /label: 'Your benefit at 67, per year'/); assert.match(flow, /label: 'Your spouse’s benefit at 67, per year'/);
  assert.doesNotMatch(read('cover-app', 'cover-inputs.jsx'), /has the exact figure/, 'nothing on screen says the statement is exact');
});

test('V20.1: the after-65 health note: $0, below the premium, the premium alone, above it', () => {
  const note = W.cvHealth65Note, p = ME.PART_B.annual;
  assert.equal(note(0), '$0 means no health costs after 65. Even the standard Medicare Part B premium alone is about $2,513 a person a year (2027).');
  for (const v of [1, 500, 2435, p - 1]) {
    assert.equal(note(v), 'This is less than the standard Medicare Part B premium alone, about $2,513 a person a year (2027).', `at ${v}`);
  }
  assert.equal(note(p), 'This is the 2027 standard Medicare Part B premium alone. It leaves out drug coverage, supplements, dental and out-of-pocket costs.');
  for (const v of [p + 1, 6000, 12000, undefined, NaN]) assert.equal(note(v), undefined, `no note at ${v}`);
  // One builder, both layouts.
  for (const f of ['cover-inputs.jsx', 'cover-mobile.jsx']) {
    assert.match(read('cover-app', f), /note=\{window\.cvHealth65Note\(params\.healthcare65\)\}/, f);
  }
});

// ---------------------------------------------------------------- the sample plan

// The V20.0 sample exactly as V20.0 stored it: copied from V20.0's own DEFAULTS pin, not built from
// today's DEFAULTS, so a wrong default can't hide a wrong migration.
const SAMPLE_V20_0 = {"hasPartner":true,"currentAge":55,"retireAge":65,"endAge":92,"spouseAge":53,"spouseRetireAge":65,"userPreTax":520000,"userRoth":120000,"spousePreTax":180000,"spouseRoth":40000,"taxable":90000,"salary":145000,"priorYearWages":145000,"savingsRate":12,"employerContributionRate":0,"savingsDest":"pretax","employerContributionDest":"pretax","spouseSalary":78000,"spousePriorYearWages":78000,"spouseSavingsRate":6,"spouseEmployerContributionRate":0,"spouseSavingsDest":"pretax","spouseEmployerContributionDest":"pretax","salaryGrowth":2.5,"spouseSalaryGrowth":2.5,"spending":115000,"inflation":2.5,"legacyGoal":0,"healthcare":8000,"healthcare65":2435,"healthcareInflation":5,"enableSpendingReduction":false,"spendingReductionAge":75,"spendingReductionPercent":20,"ssBenefit":33600,"ssClaimAge":67,"spouseSS":22800,"spouseClaimAge":67,"enableSpousalBenefit":false,"pension":0,"pensionStartAge":65,"enablePensionCOLA":false,"spousePension":0,"spousePensionStartAge":65,"enableSpousePensionCOLA":false,"enablePartTime":false,"partTimeIncome":0,"partTimeStartAge":65,"partTimeEndAge":70,"spouseEnablePartTime":false,"spousePartTimeIncome":0,"spousePartTimeStartAge":65,"spousePartTimeEndAge":70,"partTimeType":"work","spousePartTimeType":"work","jobNoSS":false,"spouseJobNoSS":false,"rule55":"unsure","rule55Amount":0,"spouseRule55":"unsure","spouseRule55Amount":0,"enableWindfall":false,"windfallAmount":0,"windfallAge":70,"enableRothConversion":false,"rothConversionAmount":0,"rothConversionStartAge":65,"rothConversionEndAge":72,"housingType":"own","mortgagePayment":0,"mortgageLastAge":70,"propertyTax":0,"monthlyRent":0,"stockAllocation":60,"enableGlidePath":true,"glidePathEndStock":40,"stockReturn":7,"bondReturn":3.5,"stockVol":17,"bondVol":6,"enableGuardrails":false,"guardrailCeiling":6,"guardrailFloor":4,"guardrailAdjustment":10,"guardrailMinSpending":75,"bracketGrowth":2.5,"enableTCJASunset":false,"stateTaxRate":0,"taxableGainRatio":60,"numPaths":5000};

// What a browser does when it opens a stored plan: `moved` is the sample year already applied there.
const open = (raw, moved) => PR.readStoredPlan(raw === null ? null : JSON.stringify(raw), moved, ME);
const YEAR = ME.SAMPLE_MARK;      // V20.4: no longer the year alone

test('V20.1: an untouched V20.0 sample moves to the new premium, once, and is still the sample', () => {
  assert.equal(JSON.stringify(open(SAMPLE_V20_0, null)), JSON.stringify(D), 'exactly DEFAULTS, so not relabeled as a personal plan');
  assert.equal(JSON.stringify(open(SAMPLE_V20_0, '2026')), JSON.stringify(D), 'also from an earlier year\'s sample');
  assert.equal(JSON.stringify(open(D, YEAR)), JSON.stringify(D), 'the next launch changes nothing');
  assert.equal(open(null, null), null, 'nothing stored');
  assert.throws(() => PR.readStoredPlan('{not json', null, ME), 'the app shell catches this and starts from the sample');
});

test('V20.1: last year\'s premium typed into the sample is the user\'s number and stays', () => {
  // The review of 09d993e found the move running on every change: the box jumped to $2,513.
  assert.equal(A.normalizeParams(SAMPLE_V20_0).params.healthcare65, 2435, 'typed in Input Data');
  assert.equal(open(SAMPLE_V20_0, YEAR).healthcare65, 2435, 'and still there at the next launch');
  const file = (version) => JSON.stringify({ schema: 'compass-retirement-plan', version, savedAt: null, exportedAt: '2027-01-15T18:00:00.000Z', params: SAMPLE_V20_0 });
  for (const v of ['20.0', '20.1']) assert.equal(W.CompassIO.parsePlan(file(v)).params.healthcare65, 2435, 'a file opens exactly as it was saved');
});

test('V20.1: normalizing twice always gives the same plan (the app does it on every calculation)', () => {
  const dir = path.join(ROOT, 'tests', 'fixtures');
  const plans = ['audit-v19.22', 'edge-cases'].flatMap(d => fs.readdirSync(path.join(dir, d)).filter(f => f.endsWith('.json')).map(f => d + '/' + f));
  assert.equal(plans.length, 35);
  const raws = plans.map(f => [f, JSON.parse(read('tests', 'fixtures', ...f.split('/'))).params]).concat([['V20.0 sample', SAMPLE_V20_0], ['sample', plain(D)]]);
  for (const [name, raw] of raws) {
    const once = A.normalizeParams(raw).params;
    assert.equal(JSON.stringify(A.normalizeParams(once).params), JSON.stringify(once), name);
  }
});

test('V20.1: any personal plan keeps the cost its owner entered', () => {
  // One setting different from the sample, for EVERY setting: the plan is personal, so 2435 stays.
  for (const k of Object.keys(D)) {
    if (k === 'healthcare65' || k === 'healthEach') continue;   // V20.5: with healthEach on, healthcare65 only mirrors each person's cost
    const v = D[k];
    const raw = Object.assign({}, SAMPLE_V20_0, { [k]: typeof v === 'boolean' ? !v : typeof v === 'number' ? v + 1 : 'roth' });
    assert.equal(open(raw, null).healthcare65, 2435, `personal plan differing in ${k}`);
  }
  // A V19.22 plan with the sample's numbers and a typed 2435 lacks the V20 settings: also kept.
  const typed = JSON.parse(read('tests', 'fixtures', 'audit-v19.22', '18-health-2435.json')).params;
  assert.equal(typed.rule55, undefined);
  const first = open(typed, null);
  assert.equal(first.healthcare65, 2435); assert.equal(open(first, YEAR).healthcare65, 2435, 'and at the next launch');
  assert.equal(ME.compute(Object.assign({}, first)).outcomeCounts.success, 2528, 'the app scores it as entered (matches the pinned result)');
  // Other amounts on an otherwise untouched sample are the user's.
  for (const v of [0, 2400, 2434, 2436, 6000]) {
    assert.equal(open(Object.assign({}, SAMPLE_V20_0, { healthcare65: v }), null).healthcare65, v);
  }
  // The older V19.22 sample ($0) still upgrades, now to the typical cost.
  const v1922 = JSON.parse(read('tests', 'fixtures', 'audit-v19.22', '16-default.json')).params;
  assert.equal(open(v1922, null).healthcare65, D.healthcare65);
});

// ---------------------------------------------------------------- the yearly reminder

test('V20.1: the reminder starts January 1 local time, not UTC', () => {
  const lastMinute = at('2026-12-31T23:59:00-06:00'), firstMinute = at('2027-01-01T00:00:00-06:00');
  assert.equal(lastMinute.toISOString().slice(0, 4), '2027', 'already 2027 in UTC');
  assert.deepEqual(PR.yearlyReminder(lastMinute, 2026), { year: 2026, due: false });
  assert.deepEqual(PR.yearlyReminder(firstMinute, 2026), { year: 2027, due: true });
});

test('V20.1: once done it stays hidden all year and returns the next January', () => {
  for (const d of ['2027-01-05T09:00:00-06:00', '2027-07-04T09:00:00-05:00', '2027-12-31T23:59:00-06:00']) {
    assert.equal(PR.yearlyReminder(at(d), 2027).due, false, d);
  }
  assert.deepEqual(PR.yearlyReminder(at('2028-01-01T00:00:00-06:00'), 2027), { year: 2028, due: true });
  // Skipped for a while: still one reminder, for the current year.
  assert.deepEqual(PR.yearlyReminder(at('2030-03-01T09:00:00-06:00'), 2026), { year: 2030, due: true });
  // Not done, so it keeps asking until December 31.
  assert.equal(PR.yearlyReminder(at('2027-12-31T23:59:00-06:00'), 2026).due, true);
});

test('V20.1: no note, or one that can\'t be read, counts as due', () => {
  const now = at('2027-02-01T09:00:00-06:00');
  for (const bad of [null, undefined, 0, NaN, '2027', {}]) assert.equal(PR.yearlyReminder(now, bad).due, true, String(bad));
  assert.equal(PR.readYearlyNote('2027', now), 2027); assert.equal(PR.readYearlyNote('2026', now), 2026); assert.equal(PR.readYearlyNote('0', now), 0);
  for (const bad of [null, undefined, '', 'abc', '20270', '2027 ', '-1', '{}', 2027]) assert.equal(PR.readYearlyNote(bad, now), null, String(bad));
});

test('V20.1: a clock that was ever ahead can\'t switch the reminder off', () => {
  // Preview the reminder by moving the clock to January, tap "Already done", then put the clock back.
  const dec = at('2026-12-22T09:00:00-06:00');
  assert.equal(PR.readYearlyNote('2027', dec), null, 'a later year than today can\'t be right, so it is no note');
  const note = PR.yearlyNoteFor('2026-11-16T18:00:00.000Z', dec);
  assert.equal(PR.yearlyReminder(at('2027-01-01T08:00:00-06:00'), note).due, true, 'the real January 1 still asks');
  // The same for a plan or file whose edit date is in the future.
  const jan = at('2027-01-20T09:00:00-06:00');
  assert.equal(PR.yearlyNoteFor('2029-05-01T12:00:00.000Z', jan), 0);
  assert.equal(PR.yearlyNoteFor('2029-05-01T12:00:00.000Z', dec), 2026, 'never stores a year beyond this one');
});

test('V20.1: the first note comes from the plan\'s last edit', () => {
  const jan = at('2027-01-05T09:00:00-06:00');
  const due = (stamp, now) => PR.yearlyReminder(now, PR.yearlyNoteFor(stamp, now)).due;
  assert.equal(due('2026-11-16T18:00:00.000Z', jan), true, 'edited last November');
  assert.equal(due('2026-12-28T18:00:00.000Z', jan), true, 'edited last week, last year');
  assert.equal(due('2027-01-02T18:00:00.000Z', jan), false, 'edited this year');
  assert.equal(due('2027-01-01T03:00:00.000Z', jan), true, 'New Year\'s Eve in Texas is last year\'s edit');
  for (const unknown of [null, undefined, '', 'garbage', PR.UNKNOWN_STAMP]) assert.equal(due(unknown, jan), true, String(unknown));
  // First opened in December: nothing new until January 1, then due.
  const dec = at('2026-12-22T09:00:00-06:00');
  for (const stamp of ['2024-05-01T12:00:00.000Z', '2026-12-21T12:00:00.000Z', null]) {
    const note = PR.yearlyNoteFor(stamp, dec);
    assert.equal(note, 2026); assert.equal(PR.yearlyReminder(dec, note).due, false);
    assert.equal(PR.yearlyReminder(at('2027-01-01T08:00:00-06:00'), note).due, true);
  }
});

test('V20.1: a saved file carries its own edit date to the reminder', () => {
  const now = at('2027-01-20T09:00:00-06:00');
  const load = (savedAt, exportedAt) => {
    const res = W.CompassIO.parsePlan(JSON.stringify({ schema: 'compass-retirement-plan', version: '20.0', savedAt, exportedAt, params: Object.assign({}, D, { spending: 90000 }) }));
    assert.equal(res.ok, true);
    assert.ok(!W.CompassIO._pendingSavedAt, 'nothing is handed over until the load is committed');
    res.commit(); const pending = W.CompassIO._pendingSavedAt; W.CompassIO._pendingSavedAt = null;
    return PR.yearlyReminder(now, PR.yearlyNoteFor(pending, now)).due;
  };
  assert.equal(load('2026-11-16T18:00:00.000Z', '2027-01-19T18:00:00.000Z'), true, 'old numbers, saved to a file yesterday');
  assert.equal(load('2027-01-10T18:00:00.000Z', '2027-01-19T18:00:00.000Z'), false, 'updated this month');
  assert.equal(load(null, '2027-01-19T18:00:00.000Z'), true, 'edit date unknown');
  assert.equal(load('2027-01-19T18:00:00.000Z', undefined), true, 'a pre-V19.20 file: its date was the save time, so it is not trusted');
});

test('V20.1: the falls-behind notice shows only when the calendar passes the figures', () => {
  assert.equal(PR.figuresBehind(at('2026-12-22T09:00:00-06:00'), engineYear), false, 'shipped a few days early');
  assert.equal(PR.figuresBehind(at('2027-12-31T23:59:00-06:00'), engineYear), false);
  assert.equal(PR.figuresBehind(at('2028-01-01T00:00:00-06:00'), engineYear), true);
  for (const bad of [undefined, null, NaN, '2020']) assert.equal(PR.figuresBehind(at('2030-01-01T09:00:00-06:00'), bad), false, 'unknown year says nothing');
});

// ---------------------------------------------------------------- help bubbles

test('V20.1: a help bubble always fits the screen, wherever its icon sits', () => {
  const Babel = require('../vendor/babel.min.js');
  const ctx = { window: {}, React: { createContext: () => ({}) }, console };
  vm.createContext(ctx);
  vm.runInContext(Babel.transform(read('cover-app', 'retire-ui.jsx'), { presets: ['react'] }).code, ctx);
  const shift = ctx.window.infoTipShift, WIDE = 232;
  for (const screen of [320, 360, 375, 390, 430, 768, 1024, 1680]) {
    for (let icon = 0; icon <= screen - 15; icon++) {
      const s = shift(icon, screen), left = icon + s;
      assert.ok(s <= 0 && left >= 0 && left + WIDE <= screen - 10, `icon at ${icon} on a ${screen}px screen: ${left}..${left + WIDE}`);
      if (icon + WIDE <= screen - 10) assert.equal(s, 0, 'a bubble that already fits does not move');
    }
  }
});

// The browser checks cover the screens themselves; these keep the connections from being dropped.
test('V20.1: the app shell connects the reminder, and opening the plan does not count as done', () => {
  const shell = read('index.html');
  assert.match(shell, /const YEARLY_KEY = 'compassYearlyDone';/);
  // Full storage: the year just worked out is used even when it can't be saved.
  assert.match(shell, /try \{ localStorage\.setItem\(YEARLY_KEY, String\(first\)\); \} catch \(e\) \{\}\s*return first;/);
  // The sample moves once: both first reads use the marker, and it is written only after the moved plan is saved.
  // V20.2: two more, both later. One picks up a plan another tab saved, one checks for a plan when "Start over" is
  // tapped. By then this page's first write has moved the sample and set the marker, so neither can move it again.
  assert.equal(shell.split('readStored()').length - 1, 4);
  assert.match(shell, /lastText\.current === null \|\| text === lastText\.current\) return;\s*const theirs = readStored\(\);/,
    'the third read waits for this page\u2019s first write');
  const write = shell.indexOf('localStorage.setItem(SAVE_KEY, text);');
  assert.ok(write > 0 && write < shell.indexOf('localStorage.setItem(SAMPLE_KEY,'));
  assert.match(shell, /yearlyDone=\{yearlyDone\} onYearlyDone=\{markYearDone\}/, 'opening screen');
  assert.match(shell, /onYearDone=\{markYearDone\}/, 'end of the update walk-through');
  assert.match(shell, /const beginNew = \(\) => \{[\s\S]*?markYearDone\(\);[\s\S]*?\n      \};/, 'a new plan');
  assert.match(shell, /const beginContinue = \(\) => setStarted\(true\);/, '"They\'re still right" only opens the plan');
  const flow = read('cover-app', 'cover-update.jsx');
  assert.equal(flow.split('onYearDone()').length - 1, 1, 'called in exactly one place');
  assert.match(flow, /const answerLife = \(changed\) => \{\s*if \(onYearDone\) onYearDone\(\);/);
  // A stored plan that can't be opened is never replaced by the sample: the read falls back to the plain
  // V20.0 way, and if even that fails the first write is skipped.
  assert.match(shell, /catch \(e\) \{ return text \? window\.MockEngine\.normalizeParams\(JSON\.parse\(text\)\)\.params : null; \}/);
  assert.match(shell, /if \(firstPersist\.current && unreadable\.current\) \{ firstPersist\.current = false; return; \}[^\n]*\n\s*const text = JSON\.stringify\(params\);[\s\S]{0,400}?localStorage\.setItem\(SAVE_KEY, text\);/);
  // Never inside the plan or a saved file.
  assert.ok(!Object.keys(D).some(k => /year/i.test(k) && /done/i.test(k)));
  assert.doesNotMatch(W.CompassIO.buildPlanJSON(D), /yearly/i);
});
