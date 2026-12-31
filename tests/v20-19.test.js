// tests/v20-19.test.js -- V20.19: how big the cut is next to the plan, in the amber row of the bar. Words only: no score and no line of the bar moves.
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadAdapter } = require('./audit-helpers.js');
const T = require('../cover-app/two-scores.js'), X = require('../cover-app/plan-changes.js');
const A = loadAdapter(), ME = A.engine, D = A.DEFAULTS;
T.engine = ME; X.engine = ME; X.scores = T;
const norm = (p) => A.normalizeParams({ ...D, numPaths: 1000, enableGuardrails: true, ...p }).params, split = (p) => new Promise(r => ME.outcomesAsync(p, r));
const mid = (a) => a.sort((x, y) => x - y)[Math.floor((a.length - 1) / 2)], say = (r) => r.words.map(w => w.b || w).join('');
// The share, worked out from the yearly logs: among the simulations that needed the cuts, each one's typical cut against that year's planned amount.
const byHand = (p) => { const run = (q) => A.runPaths(A.mapToReal(q, p.numPaths)), on = run(p), off = run(X.bare(p)); return mid(on.filter((r, i) => !r.everShortfall && off[i].everShortfall).map(r => mid(r.log.filter(ME.isCutYear).map(y => (y.lifestylePlanned - y.lifestylePlanned * y.guardrailMult) / y.lifestylePlanned)))); };
const amber = async (raw) => { const p = norm(raw), s = await split(p); return { p, s, row: X.bar(p, ME.compute(p), s).rows.filter(r => r.id === 'cuts')[0] }; };

test('V20.19: the share is the one in the simulations that needed the cuts', async () => {
  for (const raw of [{ spending: 95000, guardrailMinSpending: 85 }, { spending: 100000 }, { spending: 110000, enableSpendingReduction: true, spendingReductionPercent: 20 }, { spending: 120000, enableSpendingReduction: true, spendingReductionPercent: 30 }, { spending: 85000, retireAge: 58, spouseRetireAge: 58, endAge: 100, enableSpendingReduction: true, spendingReductionPercent: 20 }]) {
    const { p, s, row } = await amber(raw), hand = byHand(p); assert.ok(Math.abs(s.cuts.part - hand) < 1e-9, JSON.stringify(raw)); assert.match(say(row), new RegExp('(^|\\D)' + Math.round(hand * 100) + '% less'), say(row));
    assert.ok(s.cuts.part <= 1 - p.guardrailMinSpending / 100 + 1e-9, 'never more than the plan allows');
  }
});
test('V20.19: with one planned amount the share and the dollars are the same cut', async () => {
  for (const raw of [{ spending: 95000, guardrailMinSpending: 85 }, { spending: 100000 }, { spending: 88000, guardrailMinSpending: 70 }]) {
    const { p, row } = await amber(raw), t = say(row), to = +t.match(/to about \$([\d,]+) a month/)[1].replace(/,/g, ''), part = +t.match(/, (\d+)% less than planned/)[1]; assert.ok(Math.abs((1 - to / (p.spending / 12)) * 100 - part) < 0.8, t);
  }
});
test('V20.19: when spending drops later, the share leads and stands out, and no single "from" or "to" is claimed', async () => {
  const { row } = await amber({ spending: 110000, enableSpendingReduction: true, spendingReductionPercent: 20 }); assert.match(say(row), /^last only if you spend about \d+% less than planned, a cut of around \$[\d,]+ a month, typically for /); assert.doesNotMatch(say(row), /cut back to|from \$/); assert.match(row.words.filter(w => w.b)[0].b, /^about \d+% less$/);
});
test('V20.19: a cut too small to be 1% is never called 0%', () => {
  const res = { successRate: 80, planEndAge: 94, goal: 0, guardrailSummary: { cutCount: 3000, cutRate: 60 }, outcomeCounts: { n: 5000, success: 4000, funded: 4000, startedAtZero: 0 } }, s = (part) => ({ n: 5000, plan: { count: 3000, lean: 1 }, cuts: { count: 1000, lean: 0.99, years: 2, less: 300, part }, goal: { count: 0 }, out: { count: 1000, lean: 0.5, age: 90 } });
  for (const later of [false, true]) for (const part of [0.004, null, undefined]) { const t = say(X.bar(norm({ enableSpendingReduction: later, spendingReductionPercent: 20 }), res, s(part)).rows[1]); assert.doesNotMatch(t, /%|NaN|undefined/, t); assert.match(t, /\$[\d,]+ a month/); }
});
