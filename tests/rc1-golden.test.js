// tests/rc1-golden.test.js -- RC1 (F3c): exactly the 32 approved audit plans, unaltered, with
// pinned outputs. Fails on a missing, duplicate, unexpected or substituted plan, or any output
// that differs from tests/golden/audit-v19.22.golden.js.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { loadAdapter } = require('./audit-helpers.js');
const G = require('./golden/golden-lib.js');
const GOLD = require('./golden/audit-v19.22.golden.js');
const A = loadAdapter();
const expected = Object.keys(GOLD.plans).sort();

test('RC1 F3c: the fixture folder holds exactly the 32 approved plans', () => {
  assert.equal(expected.length, 32);
  assert.deepEqual(G.listFixtures(), expected, 'missing or unexpected plan file');
  const hashes = expected.map(f => G.sha256(path.join(G.DIR, f)));
  assert.equal(new Set(hashes).size, 32, 'duplicate plan content');
  expected.forEach((f, i) => assert.equal(hashes[i], GOLD.plans[f].sha256, `${f} was altered or substituted`));
});

test('RC1 F3c: the seed is pinned', () => {
  const src = fs.readFileSync(path.join(__dirname, '..', 'cover-app', 'real-engine.js'), 'utf8');
  assert.match(src, /var SEED_BASE = 0x5f3759df;/);
  assert.equal(GOLD.seedBase, 0x5f3759df);
});

test('RC1 F3c: every changed expectation carries a reason', () => {
  // V20.1: a value can change more than once, so follow each one's history. Every entry must start
  // where the last one ended, and the newest must match the pinned value.
  const latest = {};
  for (const c of GOLD.changes) {
    assert.ok(c.date && c.plan && c.field && c.reason && c.reason.length > 20, JSON.stringify(c));
    assert.ok(GOLD.plans[c.plan], `change names unknown plan ${c.plan}`);
    const key = `${c.plan}.${c.field}`;
    if (latest[key]) assert.deepEqual(c.from, latest[key].to, `${key}: the change log skips a step`);
    latest[key] = c;
  }
  for (const [key, c] of Object.entries(latest)) {
    assert.deepEqual(GOLD.plans[c.plan][c.field], c.to, `${key} does not match its newest logged change`);
  }
});

for (const f of expected) {
  test(`RC1 F3c golden: ${f}`, () => {
    const { sha256, ...want } = GOLD.plans[f];
    assert.deepEqual(G.outputsFor(A, f), want);
  });
}
