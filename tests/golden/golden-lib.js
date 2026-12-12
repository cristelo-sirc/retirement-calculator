// tests/golden/golden-lib.js -- shared by the golden test and scripts/rc1-golden.js (RC1, F3c).
// Computes the pinned per-plan outputs for the 32 audit fixtures: path counts, score, verdict and
// guardrail cuts, at each plan's own path count and the adapter's fixed seed.
const fs = require('node:fs'), path = require('node:path'), crypto = require('node:crypto');
const DIR = path.join(__dirname, '..', 'fixtures', 'audit-v19.22');
function sha256(file) { return crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex'); }
function listFixtures() { return fs.readdirSync(DIR).filter(f => f.endsWith('.json')).sort(); }
function outputsFor(A, file) {
  const m = A.normalizeParams(JSON.parse(fs.readFileSync(path.join(DIR, file), 'utf8')).params).params;
  const res = A.runPaths(A.mapToReal(m, m.numPaths || 5000));
  const c = A.outcomeCountsOf(res, m.legacyGoal || 0);
  let cut = 0;
  // RC2 (RC1-06): the adapter's own year-below-plan definition, so the pin matches the app.
  for (const r of res) if (r.log.some(A.engine.isCutYear)) cut++;
  const exact = 100 * c.success / c.n;
  return { n: c.n, success: c.success, funded: c.funded, depleted: c.depleted, shortfall: c.shortfall,
    score: A.successOf(res, m.legacyGoal || 0), verdictExact: A.verdictForRate(exact).verdictWord, cutPaths: cut };
}
module.exports = { DIR, sha256, listFixtures, outputsFor };
