// tests/rc3-corrections.test.js -- RC3: Codex RC2 review, round 3 (RC1-04, RC1-07, RC1-08 residuals).
// All plans synthetic. Each test starts from the reproduction Codex posted on PR #5.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { loadAdapter } = require('./audit-helpers.js');
const { loadBuilders } = require('./ui-builders-helper.js');
const A = loadAdapter(), ME = A.engine;
const W = loadBuilders(ME).window;
const ROOT = path.join(__dirname, '..'), DIR = path.join(__dirname, 'fixtures');
const edge = (n) => A.normalizeParams(JSON.parse(fs.readFileSync(path.join(DIR, 'edge-cases', n + '.json'), 'utf8')).params).params;
const extras = (p, base) => new Promise(res => ME.extrasAsync(p, base, res));
const merged = (r, ex) => W.cvMergeExtras(r, { forResults: r, data: ex });
const plain = (o) => JSON.parse(JSON.stringify(o));
const changeRows = (r) => ((plain(W.cvScoreDetails(r)).find(g => g.title === 'What could change your result') || {}).rows || []);
const CAP = ME.SPEND_CAP;
const NO_SIZE_CLAIM = /Barely changes the recommended amount|safe to spend [+-]?\d|most you can spend/;

// ---- RC1-04: both limits at the cap (Codex's reproduction, end to end) ----
test('RC1-04 (RC3): two capped limits are reported as an unknown change, never "barely changes" or "the most"', async () => {
  const m = Object.assign({}, edge('both-alerts'), { userPreTax: 0, userRoth: 4000000, spending: 40000, endAge: 56,
    numPaths: 500, rule55: 'no', pension: 100000, pensionStartAge: 55 });
  const base = ME.compute(m), ex = await extras(m, base);
  assert.equal(ex.sustainableSpending, CAP); assert.equal(ex.sustainableCapped, true);
  const it = plain(ex.sensitivity).find(x => x.kind === 'rothAtSafe');
  assert.ok(it && it.safeIndeterminate && it.safeAltCapped && !it.material, 'reproduces Codex: both limits capped, not material');
  const r = merged(base, ex);
  const row = changeRows(r).find(x => /recommended budget/.test(x.label));
  assert.equal(row.value, 'Unknown effect on the recommended amount (at least $2,000,000 vs at least $2,000,000): the check stops at $2,000,000.');
  const fact = W.cvSafeFact(m, r);
  assert.equal(fact.value, 'at least $2,000,000/yr');
  assert.doesNotMatch(fact.sub, /most you can spend/);
  assert.match(fact.sub, /the check stops at \$2,000,000, so an .at least. figure may go higher/);
  assert.doesNotMatch(JSON.stringify(W.cvScoreDetails(r)) + fact.sub, NO_SIZE_CLAIM);
});

// ---- RC1-04: only ONE limit at the cap, for every kind of check ----
test('RC1-04 (RC3): one capped limit within 5% of the cap is unknown, in both directions and for every check', () => {
  const r0 = ME.compute(Object.assign({}, edge('both-alerts'), { numPaths: 300 }));
  const mk = (kind, b, a) => {
    const bc = ME.isCapped(b), ac = ME.isCapped(a), sc = plain(ME.safeChangeOf(b, a, bc, ac));
    return { kind, material: sc.material, base: 70, alt: 69, delta: -1, deltaExact: -0.8, verdictChanges: false,
      safeBase: b, safeAlt: a, safeBaseCapped: bc, safeAltCapped: ac, safeIndeterminate: sc.indeterminate,
      safeChangePct: sc.pct, reasons: sc.material ? ['safe'] : [], pathShare: '40%', entered: 50000, n: 300,
      fundedAtSafe: 280, fundedAtSafeStressed: 270 };
  };
  for (const [b, a, label] of [[CAP, 1950000, 'base capped'], [1950000, CAP, 'alternative capped'], [CAP, CAP, 'both capped']]) {
    for (const kind of ['rothAtSafe', 'roth', 'rule55']) {
      const x = mk(kind, b, a);
      assert.equal(x.safeIndeterminate, true, `${label} ${kind}: indeterminate`);
      assert.equal(x.material, false);
      // a material item first, so the one under test is listed in the details rather than used as the alert
      const lead = Object.assign(mk('rule55', 500000, 400000), { kind: kind === 'rule55' ? 'roth' : 'rule55' });
      const rows = changeRows(Object.assign({}, r0, { sensitivity: [lead, x] }));
      const row = rows[rows.length - 1];
      assert.match(row.value, /^(Unknown effect on the recommended amount|Score barely changes \(70 vs 69\)\. Unknown effect on safe to spend)/, `${label} ${kind}: ${row.value}`);
      assert.match(row.value, /the check stops at \$2,000,000\.$/);
      assert.doesNotMatch(row.value, /Barely changes|%/, `${label} ${kind}: no size claim`);
      assert.match(row.value, label === 'base capped' ? /at least \$2,000,000 vs \$1,950,000/ : label === 'alternative capped' ? /\$1,950,000 vs at least \$2,000,000/ : /at least \$2,000,000 vs at least \$2,000,000/);
    }
  }
  // a single cap that still PROVES a 5%+ change stays a material, measured statement
  const prov = mk('roth', CAP, 1800000);
  assert.equal(prov.material, true); assert.equal(prov.safeIndeterminate, false);
  assert.match(W.cvScoreAlert({ sensitivity: [prov] }).body, /safe to spend would be \$1,800,000 a year instead of at least \$2,000,000/);
  const up = mk('rule55', 1800000, CAP);
  assert.match(W.cvScoreAlert({ sensitivity: [up] }).body, /safe to spend would be at least \$2,000,000 a year instead of \$1,800,000/);
  // uncapped, small change: the measured wording is unchanged
  const small = mk('roth', 100000, 98000);
  const rows = changeRows(Object.assign({}, r0, { sensitivity: [mk('rule55', 500000, 400000), small] }));
  assert.equal(rows[rows.length - 1].value, 'Barely changes your result (score 70 vs 69; safe to spend -2%).');
});

test('RC1-04 (RC3): the Glance sub-text drops "most you can spend" when either limit is at the cap', () => {
  const g = { enableGuardrails: true }, off = { enableGuardrails: false };
  const ok = { sustainableChecked: true };
  const sub = (p, r) => W.cvSafeFact(p, Object.assign({}, ok, r)).sub;
  assert.match(sub(off, { sustainableSpending: 900000 }), /most you can spend/, 'uncapped keeps the plain wording');
  assert.match(sub(g, { sustainableSpending: 900000, sustainableSpendingNoCuts: 800000 }), /most you can spend/);
  for (const r of [{ sustainableSpending: CAP, sustainableCapped: true, sustainableSpendingNoCuts: 1900000 },
                   { sustainableSpending: 1950000, sustainableSpendingNoCuts: CAP, sustainableNoCutsCapped: true },
                   { sustainableSpending: CAP, sustainableCapped: true, sustainableSpendingNoCuts: CAP, sustainableNoCutsCapped: true }]) {
    const s = sub(g, r);
    assert.doesNotMatch(s, /most you can spend/, JSON.stringify(r));
    assert.match(s, /the check stops at \$2,000,000/);
  }
  assert.doesNotMatch(sub(off, { sustainableSpending: CAP, sustainableCapped: true }), /most you can spend/);
  // the legacy goal still appears in the capped wording
  assert.match(sub({ legacyGoal: 500000 }, { sustainableSpending: CAP, sustainableCapped: true }), /, with \$500k left, in at least 90% of simulations/);
});

// ---- RC1-08 ----
test('RC1-08 (RC3): a windfall drawn down from $300,000 to $100,000 is not described as savings that build', () => {
  const m = Object.assign({}, edge('pension-zero'), { pension: 0, endAge: 59, enableWindfall: true, windfallAmount: 300000,
    windfallAge: 55, stockReturn: 0, bondReturn: 0, stockVol: 0, bondVol: 0, numPaths: 500 });
  const r = ME.compute(m);
  assert.equal(r.outcomeCounts.startedAtZero, 500); assert.equal(r.outcomeCounts.funded, 500);
  assert.ok(r.medianLegacy > 0, 'reproduces Codex: savings remain at the end');
  const rows = r.yearTables.average.rows.filter(x => x.retired && x.age >= 56);
  assert.ok(rows.every((x, i) => i === 0 || x.endBalance < rows[i - 1].endBalance), 'savings fall every year after the windfall');
  const all = W.cvDangerLine(r) + JSON.stringify(W.cvScoreDetails(r)) + JSON.stringify(W.cvOutcomes(r));
  assert.doesNotMatch(all, /savings build|reserve builds|Leftover income is saved/i);
  assert.match(JSON.stringify(W.cvOutcomes(r)), /Savings start at \$0\. The money lasted in every simulation\./);
  assert.doesNotMatch(fs.readFileSync(path.join(ROOT, 'cover-app', 'compass-cover.jsx'), 'utf8'), /savings build over time/, 'claim removed at both sites');
});

// ---- RC1-07 ----
test('RC1-07 (RC3): a $0 row that drew more than it had fails the check; real $0 rows still pass', () => {
  const cs = fs.readFileSync(path.join(ROOT, 'cover-app', 'retire-charts.jsx'), 'utf8');
  const fn = cs.match(/function rcRowChecks\(r\) \{[\s\S]*?\n\}/)[0];
  const ctx = {}; vm.createContext(ctx); vm.runInContext(fn + ';this.f = rcRowChecks;', ctx);
  const row = { retired: true, startBalance: 1000, growth: 0, contributions: 0, grossWithdrawals: 5000, savedBack: 0, endBalance: 0,
    wages: 0, ss: 0, pensionOther: 0, windfallToBills: 0, unpaid: 0, expenses: 5000, taxes: 0, payrollTax: 0, windfallBanked: 0 };
  assert.deepEqual(plain(ctx.f(row)), { bal: -4000, cash: 0, ok: false }, "Codex's row: $4,000 withdrawn that wasn't there");
  assert.equal(ctx.f(Object.assign({}, row, { grossWithdrawals: 1000, expenses: 1000 })).ok, true, 'exact draw-down to $0 passes');
  assert.equal(ctx.f(Object.assign({}, row, { grossWithdrawals: 1001.5, expenses: 1001.5 })).ok, true, '$1.50 rounding passes');
  assert.equal(ctx.f(Object.assign({}, row, { grossWithdrawals: 1003, expenses: 1003 })).ok, false, '$3 over fails');
  // every real $0 row in every fixture still shows a check
  let zero = 0;
  for (const sub of ['audit-v19.22', 'edge-cases']) for (const f of fs.readdirSync(path.join(DIR, sub))) {
    const out = ME.compute(Object.assign({}, A.normalizeParams(JSON.parse(fs.readFileSync(path.join(DIR, sub, f), 'utf8')).params).params, { numPaths: 300 }));
    for (const v of ['average', 'rough', 'strong']) for (const r of out.yearTables[v].rows) {
      if (r.endBalance !== 0) continue;
      zero++;
      assert.equal(ctx.f(r).ok, true, `${f} ${v} ${r.age}`);
    }
  }
  assert.ok(zero > 100, `${zero} real $0 rows checked`);
});
