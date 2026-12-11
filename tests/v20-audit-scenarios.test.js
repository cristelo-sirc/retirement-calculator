// tests/v20-audit-scenarios.test.js — the 32 scenario plans from the independent v19.22 audit
// (2026-12-11, fixtures in tests/fixtures/audit-v19.22/), run through the real adapter + engine.
// Each assertion states the CORRECTED behavior. Path counts use the plan's own 5,000 paths.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { loadAdapter } = require('./audit-helpers.js');
const A = loadAdapter();
const DIR = path.join(__dirname, 'fixtures', 'audit-v19.22');
function plan(id) {
  const f = fs.readdirSync(DIR).find(x => x.startsWith(id + '-'));
  return JSON.parse(fs.readFileSync(path.join(DIR, f), 'utf8')).params;
}
function run(id, patch) {
  const m = Object.assign({}, A.normalizeParams(plan(id)).params, patch || {});
  const real = A.mapToReal(m, m.numPaths || 5000);
  return { m, real, results: A.runPaths(real) };
}
function steady(id) {
  const { m, real } = run(id, { numPaths: 500 });
  return { m, log: A.simulatePath(Object.assign({}, real, { stockVol: 0, bondVol: 0, numPaths: 1 }), 0).log };
}
module.exports = { plan, run, steady };

test('audit 01: staggered retirement with unpaid ages 61-63 has ZERO successful paths', () => {
  const { results } = run('01');
  assert.equal(A.successOf(results, 0), 0);
  assert.ok(results.every(r => r.everShortfall && r.firstShortfallAge === 61));
});

test('audit 02: windfall in a short year pays the bills first; no path is fully funded', () => {
  const { results } = run('02');
  assert.equal(A.successOf(results, 0), 0);
  const s = steady('02').log.find(y => y.age === 61);
  assert.ok(Math.abs(s.windfallToBills - 38873) <= 1, 'steady view: $38,873 of the windfall pays age-61 bills');
});
