// tests/v20-data-safety.test.js — V20.0 Stage 7: plan files, old plans, sample detection, rollback.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { loadAdapter } = require('./audit-helpers.js');
const PR = require('../cover-app/plan-refresh.js');
const A = loadAdapter();
const D = A.DEFAULTS;

test('V20 S7: a salary-only file is refused (it used to become a $950k sample household)', () => {
  const r = PR.checkPlanFile({ salary: 25000 }, D);
  assert.equal(r.ok, false);
  assert.match(r.error, /didn.t load it/);
});

test('V20 S7: every V19.22 audit plan file passes the check with nothing reported missing', () => {
  const dir = path.join(__dirname, 'fixtures', 'audit-v19.22');
  for (const f of fs.readdirSync(dir)) {
    const raw = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')).params;
    const r = PR.checkPlanFile(raw, D);
    assert.equal(r.ok, true, f);
    assert.equal(r.missing.length, 0, `${f}: ${r.missing}`);
  }
});

test('V20 S7: a file with gaps is accepted only with a preview listing them', () => {
  const raw = { currentAge: 50, retireAge: 60, spending: 70000, salary: 90000 };
  const r = PR.checkPlanFile(raw, D);
  assert.equal(r.ok, true);
  assert.ok(r.missing.includes('userPreTax') && r.missing.includes('ssBenefit'));
  assert.ok(!r.missing.includes('rule55'), 'settings older versions never wrote are not "missing"');
});

test('V20 S7: old plans load unchanged except the new settings, which take their safe defaults', () => {
  const raw = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'audit-v19.22', '26-working-claimant.json'), 'utf8')).params;
  const n = A.normalizeParams(raw).params;
  for (const k of Object.keys(raw)) assert.deepEqual(n[k], raw[k], k);
  // Audit plan 16 IS the untouched V19.22 sample, so it becomes the V20 sample (Part B health cost).
  const s16 = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'audit-v19.22', '16-default.json'), 'utf8')).params;
  assert.equal(A.normalizeParams(s16).params.healthcare65, D.healthcare65);
  assert.equal(n.partTimeType, 'work'); assert.equal(n.jobNoSS, false); assert.equal(n.rule55, 'unsure');
});

test('V20 S7: an untouched V19.22 sample is still recognized as the sample; edited plans are left alone', () => {
  const oldSample = { ...D, healthcare65: 0 };
  for (const k of ['partTimeType', 'spousePartTimeType', 'jobNoSS', 'spouseJobNoSS', 'rule55', 'rule55Amount', 'spouseRule55', 'spouseRule55Amount']) delete oldSample[k];
  assert.deepEqual(JSON.parse(JSON.stringify(A.normalizeParams(oldSample).params)), JSON.parse(JSON.stringify(D)));
  const edited = { ...oldSample, spending: 90000 };
  assert.equal(A.normalizeParams(edited).params.healthcare65, 0, 'a personal $0 stays $0');
});

test('V20 S7: rollback -- a V20 plan opens in V19.22, which ignores exactly the V20-only settings', () => {
  const v1922 = require('./reference/v19.22/tests/audit-helpers.js').loadAdapter();   // RC1 (F3b): pinned copy, checked by SHA256SUMS
  const v20plan = A.normalizeParams({ ...D, rule55: 'all', partTimeType: 'other', jobNoSS: true }).params;
  const back = v1922.engine.normalizeParams(v20plan);
  const ignored = Object.keys(v20plan).filter(k => !(k in back.params)).sort();
  assert.deepEqual(ignored.filter(k => !A.engine.HEALTH_KEYS.includes(k)), ['coverPartner', 'jobNoSS', 'partTimeType', 'paymentIncludes', 'pensionLeft', 'rule55', 'rule55Amount', 'spouseJobNoSS', 'spousePartTimeType', 'spousePensionLeft', 'spouseRule55', 'spouseRule55Amount']);
  for (const k of Object.keys(back.params)) assert.deepEqual(back.params[k], v20plan[k], k);
  assert.ok(Number.isFinite(v1922.engine.compute({ ...back.params, numPaths: 500 }).successRate));
});

test('V20 S8: saved plan files carry the same version as the app title (no stale hard-coded label)', () => {
  const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  const title = html.match(/<title>[^<]*V(\d+\.\d+)/)[1];
  const cover = fs.readFileSync(path.join(__dirname, '..', 'cover-app', 'compass-cover.jsx'), 'utf8');
  const fileVer = cover.match(/schema: this\.SCHEMA, version: '([^']+)'/)[1];
  assert.equal(fileVer, title);
  // Every visible version label in the screens matches too (V19.22 shipped three stale ones).
  for (const f of fs.readdirSync(path.join(__dirname, '..', 'cover-app')).filter(x => x.endsWith('.jsx'))) {
    const src = fs.readFileSync(path.join(__dirname, '..', 'cover-app', f), 'utf8');
    for (const m of src.matchAll(/>V(\d+\.\d+)</g)) assert.equal(m[1], title, `${f} shows V${m[1]}`);
  }
});
