// tests/rc1-spending.test.js -- RC1 Stage 2 (brief section 04): what it takes to sustain the plan.
// Same household, same market paths, with and without automatic spending adjustments.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { loadAdapter } = require('./audit-helpers.js');
const A = loadAdapter(), ME = A.engine;
const DIR = path.join(__dirname, 'fixtures');
const audit = (id) => { const d = path.join(DIR, 'audit-v19.22'); return A.normalizeParams(JSON.parse(fs.readFileSync(path.join(d, fs.readdirSync(d).find(f => f.startsWith(id + '-'))), 'utf8')).params).params; };
const edge = (n) => A.normalizeParams(JSON.parse(fs.readFileSync(path.join(DIR, 'edge-cases', n + '.json'), 'utf8')).params).params;
const extras = (p, base) => new Promise(res => ME.extrasAsync(p, base, res));
const seeded = (real) => Object.assign({}, real, { _solverDeterministic: true, _solverSeedBase: 0x5f3759df });

// V20.1: 2027 figures (was cuts in 4,230 = 84.6%; no-adjustment run 4,734). Figures only; see the change log in tests/golden.
test('Stage 2: case 05 "both unsure" reproduces the review and fills the unknowns', async () => {
  const m = audit('05'), base = ME.compute(m), ex = await extras(m, base);
  const c = base.outcomeCounts, g = base.guardrailSummary;
  assert.equal(c.n - c.funded, 6, '6 of 5,000 fail with adjustments');
  assert.equal(g.cutCount, 4209); assert.equal(g.cutRate, 84.18);
  // RC2 (RC1-06, Cris 2026-12-12): every year below plan counts, so the median is 16 (was 15 under
  // whole-percent rounding; 2,746 of 5,000 paths changed their count -- confirmed by Codex Round 2).
  assert.equal(g.typicalCutYears, 16, 'median 16 years below plan among affected');
  assert.equal(ex.sustainableSpending, 132000); assert.equal(ex.sustainableSpendingNoCuts, 103000);
  assert.equal(ex.noAdjust.n, 5000);
  assert.equal(ex.noAdjust.funded, 4737, 'entered $100,000 budget, no adjustments: 4,737 of 5,000 funded');
  assert.equal(g.medianCutPct, 19); assert.equal(g.medianCutDollars, 19000);
});

test('Stage 2: case 05 "both eligible" reproduces the review', async () => {
  const m = Object.assign({}, audit('05'), { rule55: 'all', spouseRule55: 'all' }), base = ME.compute(m), ex = await extras(m, base);
  assert.equal(base.outcomeCounts.n - base.outcomeCounts.funded, 4);
  assert.equal(ex.sustainableSpending, 134000); assert.equal(ex.sustainableSpendingNoCuts, 104000);
});

test('Stage 2: the two runs use the same market paths', () => {
  // No cut ever happens here, so the runs must be identical year by year.
  const m = Object.assign({}, edge('pension-hundred'), { enableGuardrails: true, numPaths: 200 });
  const on = A.runPaths(A.mapToReal(m, 200)), off = A.runPaths(A.mapToReal(Object.assign({}, m, { enableGuardrails: false }), 200));
  assert.ok(on.every(r => r.log.every(y => y.guardrailMult === 1)));
  assert.deepEqual(JSON.parse(JSON.stringify(on.map(r => r.log))), JSON.parse(JSON.stringify(off.map(r => r.log))));
  // Case 05: every path matches the no-adjustment run until its first cut.
  const m5 = Object.assign({}, audit('05'), { numPaths: 300 });
  const a = A.runPaths(A.mapToReal(m5, 300)), b = A.runPaths(A.mapToReal(Object.assign({}, m5, { enableGuardrails: false }), 300));
  let compared = 0;
  a.forEach((r, i) => {
    const k = r.log.findIndex(y => y.guardrailMult < 1), stop = k < 0 ? r.log.length : k;
    for (let j = 0; j < stop; j++) { assert.equal(r.log[j].totalBal, b[i].log[j].totalBal, `path ${i} year ${j}`); compared++; }
  });
  assert.ok(compared > 3000);
});

test('Stage 2: scheduled reductions are not cuts; fixed budgets report none', async () => {
  const m = audit('07');                                    // slow-down only, adjustments off
  assert.equal(m.enableGuardrails, false); assert.equal(m.enableSpendingReduction, true);
  const base = ME.compute(m), ex = await extras(Object.assign({}, m, { numPaths: 1000 }), ME.compute(Object.assign({}, m, { numPaths: 1000 })));
  assert.equal(base.guardrailSummary, null);
  assert.equal(ex.noAdjust, null); assert.equal(ex.sustainableSpendingNoCuts, null);
  // With adjustments on, a year at the scheduled lower level is only a cut if the multiplier dropped.
  const r = A.simulatePath(seeded(A.mapToReal(Object.assign({}, audit('05'), { numPaths: 1 }), 1)), 7);
  for (const y of r.log) if (y.retired && y.age >= 75) assert.equal(y.lifestylePlanned, 65000, 'plan after the 35% reduction');
});

test('Stage 2: runs with no automatic cuts report zero, not a size', () => {
  const m = Object.assign({}, edge('pension-hundred'), { enableGuardrails: true, numPaths: 300 });
  const g = A.guardrailSummaryOf(A.runPaths(A.mapToReal(m, 300)), m);
  assert.equal(g.cutCount, 0); assert.equal(g.cutRate, 0);
  assert.equal(g.medianCutPct, null); assert.equal(g.typicalCutYears, null);
});

test('Stage 2: cut size is the median across simulations of each one\'s median cut; $0-plan years skipped', () => {
  const y = (g, planned) => ({ guardrailMult: g, lifestylePlanned: planned });
  const results = [
    { log: [y(1, 100000), y(0.9, 100000), y(0.81, 100000), y(0.81, 100000)] },  // cuts 10,19,19% -> 19%, $19,000
    { log: [y(0.9, 100000), y(0.9, 0), y(1, 100000)] },                         // 2 years below plan; $0-plan year not sized -> 10%, $10,000
    { log: [y(0.75, 200000), y(0.75, 200000), y(0.9, 200000)] },                // 25,25,10% -> 25%, $50,000
    { log: [y(1, 100000), y(1, 100000)] }                                       // never cut
  ];
  const g = A.guardrailSummaryOf(results, { enableGuardrails: true });
  assert.equal(g.cutCount, 3); assert.equal(g.cutRate, 75);
  assert.equal(g.typicalCutYears, 3, 'years below plan [2,3,3] -> 3');
  assert.equal(g.medianCutPct, 19, 'per-simulation medians [10,19,25]% -> 19%');
  assert.equal(g.medianCutDollars, 19000, 'per-simulation medians [$10k,$19k,$50k] -> $19,000');
});
