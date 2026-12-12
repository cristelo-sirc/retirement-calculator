// tests/rc1-portability.test.js -- RC1 (F3a, F3b): the suite needs nothing outside the repository.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { execFileSync } = require('node:child_process');
const ROOT = path.join(__dirname, '..');

test('RC1 F3b: no test refers to a machine-specific folder', () => {
  for (const f of fs.readdirSync(__dirname).filter(x => x.endsWith('.js'))) {
    const s = fs.readFileSync(path.join(__dirname, f), 'utf8');
    assert.doesNotMatch(s, /['"`]\/(home|Users|tmp|mnt|sessions)\//, `${f} has an absolute path`);
  }
});

test('RC1 F3b: the pinned v19.22 reference matches its recorded checksums', () => {
  const dir = path.join(__dirname, 'reference', 'v19.22');
  const lines = fs.readFileSync(path.join(dir, 'SHA256SUMS'), 'utf8').trim().split('\n');
  assert.equal(lines.length, 3);
  for (const line of lines) {
    const [hash, file] = line.split(/\s+/);
    assert.equal(crypto.createHash('sha256').update(fs.readFileSync(path.join(dir, file))).digest('hex'), hash, file);
  }
});

test('RC1 F3a: audit fixtures are tracked; personal plan files stay ignored', (t) => {
  let inGit = true;
  try { execFileSync('git', ['rev-parse', '--is-inside-work-tree'], { cwd: ROOT, stdio: 'pipe' }); } catch (e) { inGit = false; }
  if (!inGit) { t.diagnostic('not a git checkout: only the .gitignore rules are checked'); }
  const gi = fs.readFileSync(path.join(ROOT, '.gitignore'), 'utf8').split('\n').map(s => s.trim());
  assert.ok(gi.includes('*.json') && gi.includes('data/'), 'JSON and data/ stay ignored');
  const exceptions = gi.filter(l => l.startsWith('!') && l.includes('json'));
  assert.deepEqual(exceptions.sort(), ['!tests/fixtures/audit-v19.22/*.json', '!tests/fixtures/edge-cases/*.json']);
  if (!inGit) return;
  const probe = (p) => { try { execFileSync('git', ['check-ignore', '-q', '--no-index', p], { cwd: ROOT, stdio: 'pipe' }); return true; } catch (e) { return false; } };
  for (const p of ['data/my-plan.json', 'my-plan.json', 'cover-app/plan.json', 'tests/plan.json', 'tests/fixtures/other/plan.json'])
    assert.ok(probe(p), `${p} must be ignored`);
  assert.ok(!probe('tests/fixtures/audit-v19.22/01-staggered.json'), 'audit fixtures must be tracked');
  assert.ok(!probe('tests/fixtures/edge-cases/pension-zero.json'), 'edge-case fixtures must be tracked');
});
