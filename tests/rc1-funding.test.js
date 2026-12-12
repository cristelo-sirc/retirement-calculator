// tests/rc1-funding.test.js -- RC1 Stage 1 (F1): a simulation fails only when an obligation goes
// unpaid. Reserves are reported separately. Brief section 02, pass condition: Pension-Zero and
// Pension-Hundred (recreated from case 32) are both 5,000 of 5,000 funded.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { loadAdapter } = require('./audit-helpers.js');
const A = loadAdapter(), ME = A.engine;
const edge = (n) => A.normalizeParams(JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'edge-cases', n + '.json'), 'utf8')).params).params;
const audit = (id) => {
  const d = path.join(__dirname, 'fixtures', 'audit-v19.22');
  return A.normalizeParams(JSON.parse(fs.readFileSync(path.join(d, fs.readdirSync(d).find(f => f.startsWith(id + '-'))), 'utf8')).params).params;
};
const run = (m) => A.runPaths(A.mapToReal(m, m.numPaths || 5000));
const extras = (p, base) => new Promise(res => ME.extrasAsync(p, base, res));

test('F1 pass condition: Pension-Zero and Pension-Hundred are both fully funded', () => {
  for (const [name, startedAtZero] of [['pension-zero', 5000], ['pension-hundred', 0]]) {
    const m = edge(name), res = run(m), c = A.outcomeCountsOf(res, 0);
    assert.equal(c.n, 5000);
    assert.equal(c.funded, 5000, `${name}: every simulation pays every bill`);
    assert.equal(c.shortfall, 0, `${name}: no unpaid year`);
    assert.equal(A.successOf(res, 0), 100, name);
    assert.equal(c.depleted, 0, `${name}: no savings it had were used up`);
    assert.equal(c.startedAtZero, startedAtZero, `${name}: retirement-start balance classified`);
  }
});

test('F1: Pension-Zero starts retirement at $0 after a working year that closes at $0', () => {
  const m = edge('pension-zero');
  const r = A.simulatePath(Object.assign({}, A.mapToReal(m, 1), { stockVol: 0, bondVol: 0 }), 0);
  const work = r.log.find(y => y.age === 54);
  assert.equal(work.retired, false);
  assert.ok(work.totalBal < 1, 'final working year closes at $0');
  assert.equal(r.everDepleted, true, 'raw "ever under $1" still recorded');
  assert.equal(r.everShortfall, false);
  assert.equal(r.retireStartBalance < 1, true);
  assert.equal(r.reserveDepleted, false, 'starting retirement at $0 is not a depletion');
  assert.ok(r.log.find(y => y.age === 56).totalBal > 1, 'leftover pension income is banked');
});

test('F1: the spending search works on both pension plans and agrees', async () => {
  const out = [];
  for (const name of ['pension-zero', 'pension-hundred']) {
    const m = edge(name), base = ME.compute(m), ex = await extras(m, base);
    assert.notEqual(ex.sustainableSpending, null, `${name}: a confirmed safe-to-spend exists`);
    out.push(ex.sustainableSpending);
  }
  assert.ok(Math.abs(out[0] - out[1]) <= 1000, `$100 of savings barely matters: ${out}`);
});

test('F1: unpaid bills with a POSITIVE balance still fail (case 01, contributions keep savings above $0)', () => {
  const m = audit('01'), res = run(m), c = A.outcomeCountsOf(res, 0);
  assert.equal(c.funded, 0);
  assert.ok(res.every(r => r.everShortfall && r.firstShortfallAge === 61));
  const y61 = res[0].log.find(y => y.age === 61);
  assert.ok(y61.unfundedNeed > 0 && y61.totalBal >= 1, 'short year closes with money in the account');
});

test('F1: a later recovery does not erase an earlier unpaid year', () => {
  const m = A.normalizeParams({ hasPartner: false, currentAge: 60, retireAge: 60, endAge: 80, userPreTax: 100000,
    userRoth: 0, taxable: 0, spending: 120000, ssBenefit: 0, ssClaimAge: 70, healthcare: 0, healthcare65: 0,
    enableWindfall: true, windfallAmount: 3000000, windfallAge: 72 }).params;
  const r = A.simulatePath(Object.assign({}, A.mapToReal(m, 1), { stockVol: 0, bondVol: 0 }), 0);
  assert.equal(r.everShortfall, true);
  assert.ok(r.finalBalance > 1000000, 'recovered on paper');
  assert.equal(A.successOf([r], 0), 0);
  assert.equal(r.reserveDepleted, true, 'savings it had were used up');
});

test('F1: fully funded years that end at $0 pass (case 26 path 3284)', () => {
  const m = audit('26'), r = A.simulatePath(Object.assign({}, A.mapToReal(m, m.numPaths), { _solverDeterministic: true, _solverSeedBase: 0x5f3759df }), 3284);
  assert.equal(r.everShortfall, false);
  assert.ok(r.finalBalance < 1, 'ends at $0');
  assert.equal(A.successOf([r], 0), 100);
});

test('F1: hidden-shortfall cases stay failures (cases 01 and 02 score 0)', () => {
  for (const id of ['01', '02']) assert.equal(A.successOf(run(audit(id)), 0), 0, id);
});

test('F1: every consumer uses the same rule (summary, moves base, table storyline)', () => {
  const m = edge('pension-zero'), out = ME.compute(m);
  assert.equal(out.successRate, 100);
  assert.equal(out.depletionSummary.failedCount, 0);
  assert.equal(out.medianDepletion.everDepleted, false, 'middle outcome is not reported as running out');
  assert.equal(Object.keys(out.yearTables).length, 3);
  for (const k of Object.keys(out.yearTables)) assert.equal(out.yearTables[k].everDepleted, false, `table ${k}`);
});
