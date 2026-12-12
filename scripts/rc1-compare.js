// scripts/rc1-compare.js -- RC1 32-plan comparison harness (+ edge cases).
// usage: node scripts/rc1-compare.js <repoDir> <out.json> [fixturesDir]
// Runs every fixture through <repoDir>'s real adapter + engine (compute + background extras) at
// the plan's own path count and fixed seed, and records counts, score, verdict, cuts and the
// confirmed safe-to-spend figures. Read-only: never writes plans or storage.
const fs = require('node:fs'), path = require('node:path');
const REPO = path.resolve(process.argv[2]), OUT = process.argv[3];
const FIX = path.resolve(process.argv[4] || path.join(__dirname, '..', 'tests', 'fixtures'));
const E = require(path.join(REPO, 'tests', 'audit-helpers.js')).loadAdapter().engine;
const files = [];
for (const sub of ['audit-v19.22', 'edge-cases']) {
  const d = path.join(FIX, sub);
  if (fs.existsSync(d)) for (const f of fs.readdirSync(d).filter(x => x.endsWith('.json')).sort()) files.push([sub, f]);
}
const extras = (p, r) => new Promise(res => E.extrasAsync(p, r, ex => res(ex || {})));
(async () => {
  const out = {};
  for (const [sub, f] of files) {
    const t0 = Date.now();
    const p = E.normalizeParams(JSON.parse(fs.readFileSync(path.join(FIX, sub, f), 'utf8')).params).params;
    const r = E.compute(p);
    const ex = await extras(p, r);
    const c = r.outcomeCounts || ex.outcomeCounts || null;
    const keep = (o, ks) => o ? Object.fromEntries(ks.filter(k => k in o).map(k => [k, o[k]])) : null;
    out[f.replace('.json', '')] = {
      n: c && c.n, counts: c, exactRate: c ? +(100 * c.success / c.n).toFixed(4) : null,
      score: r.successRate, verdict: r.verdictWord,
      guardrails: keep(r.guardrailSummary, ['cutShare', 'cutCount', 'typicalLow', 'typicalCutYears', 'cutRate', 'medianYearsBelow', 'medianCutPct', 'medianCutDollars']),
      spending: r.spendingAnalysis || ex.spendingAnalysis || null,
      safe: ex.sustainableSpending, safeNoCuts: ex.sustainableSpendingNoCuts,
      safeCapped: ex.sustainableCapped, safeNoCutsCapped: ex.sustainableNoCutsCapped,   // RC2 (RC1-04)
      noAdjust: ex.noAdjust || null,                                                     // RC2: both strategies
      blurb: r.verdictBlurb,
      sensitivity: (ex.sensitivity || []).map(s => keep(s, ['kind', 'base', 'alt', 'deltaExact', 'material', 'safeBase', 'safeAlt', 'safeAltCapped', 'safeChangePct', 'reasons', 'fundedAtSafe', 'fundedAtSafeStressed'])),
      ms: Date.now() - t0
    };
    process.stderr.write(f + ' ' + (Date.now() - t0) + 'ms\n');
  }
  fs.writeFileSync(OUT, JSON.stringify(out, null, 1));
})();
