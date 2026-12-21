// tests/rc1-cashflow.test.js -- RC1 Stage 4 (F3e): every year-table row reconciles; the first
// shortfall is shown with the exact amount, payroll tax counted once.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { loadAdapter } = require('./audit-helpers.js');
const A = loadAdapter(), ME = A.engine;
const DIR = path.join(__dirname, 'fixtures');
const files = [];
for (const sub of ['audit-v19.22', 'edge-cases']) for (const f of fs.readdirSync(path.join(DIR, sub))) files.push(path.join(DIR, sub, f));
const load = (f) => A.normalizeParams(JSON.parse(fs.readFileSync(f, 'utf8')).params).params;

test('F3e: every row of every table view reconciles (cash in = cash out; start -> end balance)', () => {
  let rowsChecked = 0, retiredRows = 0;
  for (const f of files) {
    const m = Object.assign({}, load(f), { numPaths: 300 });
    const out = ME.compute(m);
    for (const view of ['average', 'rough', 'strong']) {
      for (const r of out.yearTables[view].rows) {
        const end = r.startBalance + r.growth + r.contributions - r.grossWithdrawals + r.savedBack;
        // RC3 (RC1-07): two-sided, $0 rows included (a large negative pre-clamp balance is a real gap).
        assert.ok(Math.abs(end - r.endBalance) <= 1, `${path.basename(f)} ${view} age ${r.age}: balance off by ${end - r.endBalance}`);
        if (r.retired) {
          const inflow = r.wages + r.ss + r.pensionOther + r.grossWithdrawals + r.windfallToBills + r.unpaid;
          const outflow = r.expenses + r.taxes + r.payrollTax + (r.savedBack - r.windfallBanked);
          assert.ok(Math.abs(inflow - outflow) <= 2, `${path.basename(f)} ${view} age ${r.age}: cash off by ${inflow - outflow}`);
          retiredRows++;
        }
        rowsChecked++;
      }
    }
  }
  assert.ok(rowsChecked > 2500 && retiredRows > 2000, `${rowsChecked} rows, ${retiredRows} retired`);
});

// V20.1: $24,105 (was $24,205). By hand: the 2027 joint deduction is $1,000 higher, so tax at 10% is $100 lower.
test('F3e: case 01 steady projection shows $24,105 unpaid at 61, including $3,825 payroll tax once', () => {
  const out = ME.compute(load(path.join(DIR, 'audit-v19.22', '01-staggered.json')));
  const av = out.yearTables.average, row = av.rows.find(r => r.age === 61);
  assert.equal(Math.round(row.unpaid), 24105);
  assert.equal(Math.round(row.payrollTax), 3825);
  assert.equal(av.firstShortfallAge, 61);
  assert.equal(Math.round(av.firstShortfallAmount), 24105, 'banner amount = the row it names');
  assert.equal(Math.round(av.firstShortfallPayroll), 3825);
  assert.equal(out.firstShortfall.amount, Math.round(row.unpaid), 'Results sentence = table row');
  // payroll counted once: it is NOT inside the income-tax column
  const raw = A.simulatePath(Object.assign({}, A.mapToReal(out.params, 1), { stockVol: 0, bondVol: 0 }), 0).log.find(y => y.age === 61);
  assert.equal(row.taxes, raw.taxBill); assert.equal(row.payrollTax, raw.payrollTax);
  const inflow = row.wages + row.ss + row.pensionOther + row.grossWithdrawals + row.windfallToBills + row.unpaid;
  assert.ok(Math.abs(inflow - (row.expenses + row.taxes + row.payrollTax + row.savedBack - row.windfallBanked)) <= 1);
});

test('F3e: windfall used for bills appears in its own column (case 02, age 61)', () => {
  const out = ME.compute(load(path.join(DIR, 'audit-v19.22', '02-windfall.json')));
  const row = out.yearTables.average.rows.find(r => r.age === 61);
  assert.ok(Math.abs(row.windfallToBills - 38873) <= 1);
});

test('F3e: the steady projection is labelled apart from simulated outcomes; a link goes only to it', () => {
  const src = fs.readFileSync(path.join(__dirname, '..', 'cover-app', 'retire-charts.jsx'), 'utf8');
  assert.match(src, /Steady projection: markets earn their long-run average every year/);
  // RC2 (RC1-11): the real simulation count, never a hard-coded 5,000.
  assert.match(src, /One simulated future from the \$\{nSims\}/);
  assert.doesNotMatch(src, /from the 5,000/);
  const out = ME.compute(load(path.join(DIR, 'audit-v19.22', '01-staggered.json')));
  assert.equal(out.firstShortfall.view, 'average');
  const pz = ME.compute(load(path.join(DIR, 'edge-cases', 'pension-zero.json')));
  assert.equal(pz.firstShortfall, null, 'no shortfall, no link');
});
