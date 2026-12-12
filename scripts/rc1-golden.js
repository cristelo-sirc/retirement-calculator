// scripts/rc1-golden.js -- prints the current outputs of the 32 audit fixtures in the golden
// format, for review before they are written into tests/golden/audit-v19.22.golden.js.
// Never paste these over the golden file just to make a test pass: every change needs a reason
// in that file's `changes` list.
const { loadAdapter } = require('../tests/audit-helpers.js');
const G = require('../tests/golden/golden-lib.js');
const A = loadAdapter(), out = {};
for (const f of G.listFixtures()) out[f] = Object.assign({ sha256: G.sha256(require('node:path').join(G.DIR, f)) }, G.outputsFor(A, f));
console.log(JSON.stringify(out, null, 1));
