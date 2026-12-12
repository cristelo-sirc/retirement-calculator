// tests/ui-builders-helper.js -- RC1: runs the shared Results builders in compass-cover.jsx (the
// text both layouts read) headlessly. JSX is transformed with the app's own vendored Babel; React
// is a stub, because only the plain builder functions are exercised.
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
function loadBuilders(engine) {
  const Babel = require(path.join(__dirname, '..', 'vendor', 'babel.min.js'));
  const src = fs.readFileSync(path.join(__dirname, '..', 'cover-app', 'compass-cover.jsx'), 'utf8');
  const code = Babel.transform(src, { presets: ['react'] }).code;
  const store = {};
  const sessionStorage = { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } };
  const React = { createElement: () => null, useState: (v) => [v, () => {}], useEffect: () => {}, useMemo: (f) => f(), useRef: (v) => ({ current: v }), Fragment: 'f' };
  const window = { MockEngine: engine, innerWidth: 1280 };
  const ctx = { window, React, console, Math, JSON, Date, Intl, sessionStorage, localStorage: sessionStorage, setTimeout, clearTimeout, document: { addEventListener() {} } };
  vm.createContext(ctx);
  vm.runInContext(code, ctx, { timeout: 20000 });
  return { window, sessionStorage };
}
module.exports = { loadBuilders };
