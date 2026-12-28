/* The Gap: a working mockup. One file, read top to bottom:
   1 small helpers   2 the calculator (workers)   3 the "can carry" search   4 a plan from answers
   5 levers          6 the state and recalculating 7 words                   8 pictures
   9 screens         10 actions and start
   Every result comes from compass-worker.js. Nothing here invents or adjusts one. */
(function () {
'use strict';

/* ---------- 1. Small helpers ---------- */
const $ = (sel, root) => (root || document).querySelector(sel);
const $$ = (sel, root) => [...(root || document).querySelectorAll(sel)];
const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const whole = x => Math.round(x) || 0;                                   // never "-0"
const usd = x => '$' + Math.abs(whole(x)).toLocaleString('en-US');
const to10 = x => whole(x / 10) * 10, to50 = x => whole(x / 50) * 50;
const about = x => Math.abs(x) < 200 ? to10(x) : to50(x);                // sensible rounding for "about $…"
const num = s => { const t = String(s == null ? '' : s).replace(/[$,%\s]/g, ''); return t === '' ? null : /^\d*\.?\d+$|^\d+\.$/.test(t) ? Number(t) : NaN; };
const plural = (n, one, many) => n + ' ' + (n === 1 ? one : many || one + 's');
const listWords = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
const pct = x => (Math.round(x * 100) / 100) + '%';
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
const YEAR0 = 2027;                                                      // the first year the math counts

const SHARES = [[.1, 'about a tenth'], [.2, 'about a fifth'], [.25, 'about a quarter'], [.333, 'about a third'], [.4, 'about two fifths'], [.5, 'about half'],
  [.6, 'about three fifths'], [.667, 'about two thirds'], [.75, 'about three quarters'], [.8, 'about four fifths'], [.9, 'about nine tenths']];
const shareWords = x => x < .03 ? 'almost none' : x > .97 ? 'almost all' : SHARES.reduce((a, b) => Math.abs(b[0] - x) < Math.abs(a[0] - x) ? b : a)[1];
const shareOf = (x, what) => shareWords(x) + (/half|all$/.test(shareWords(x)) ? ' ' : ' of ') + what;    // "about half your bills", "about a third of your bills"

/* ---------- 2. The calculator: a few workers, one queue ---------- */
const FULL = 5000, QUICK = 1000;
const STALE = { stale: true };                                           // thrown when nobody wants an answer any more
const pool = (() => {
  const team = [], queue = [], known = new Map(); let id = 0, broken = false;
  function fail() {
    if (broken) return; broken = true;
    const b = document.createElement('div'); b.className = 'broken'; b.setAttribute('role', 'alert');
    b.textContent = 'The calculator couldn\'t start in this browser, so this page can\'t show results. Try another browser, or open the page from a web address.';
    document.body.prepend(b);
  }
  function start() {
    try {
      for (let i = 0; i < clamp((navigator.hardwareConcurrency || 4) - 1, 2, 3); i++) {
        const w = { box: new Worker('compass-worker.js'), job: null };
        w.box.onmessage = e => {
          const j = w.job; w.job = null;
          if (j) { if (e.data.error) { known.delete(j.key); j.no(new Error(e.data.error)); } else j.ok(e.data.result); }
          next();
        };
        w.box.onerror = e => { if (e.preventDefault) e.preventDefault(); fail(); };
        team.push(w);
      }
    } catch (err) { fail(); }
  }
  function next() {
    for (const w of team) while (!w.job && queue.length) {
      let best = 0; for (let i = 1; i < queue.length; i++) if (queue[i].rank < queue[best].rank) best = i;
      const j = queue.splice(best, 1)[0];
      if (!j.wanted.some(f => f())) { known.delete(j.key); j.no(STALE); continue; }
      w.job = j; w.box.postMessage({ id: ++id, job: j.job, plan: j.plan, opts: j.opts });
    }
  }
  function run(job, plan, opts, rank, alive) {                           // rank: smaller goes first
    if (!broken && !team.length) start();
    if (broken) return new Promise(() => {});
    const key = job + JSON.stringify(opts || 0) + JSON.stringify(plan), want = alive || (() => true); let j = known.get(key);
    if (!j) {
      if (known.size > 1500) for (const [k, v] of known) { if (v.done) known.delete(k); if (known.size < 900) break; }
      j = { key, job, plan, opts, rank, wanted: [want] };
      j.answer = new Promise((ok, no) => { j.ok = r => { j.done = true; ok(r); }; j.no = no; }); j.answer.catch(() => {});
      known.set(key, j); queue.push(j); next();
    } else if (!j.done) { j.wanted.push(want); j.rank = Math.min(j.rank, rank); }
    return j.answer;
  }
  return { run };
})();
const scoreOf = (plan, n, rank, alive) => pool.run('score', { ...plan, numPaths: n }, null, rank, alive);

/* ---------- 3. The search: the highest everyday spending that still works in 90 of 100 ----------
   It walks in $10-a-month steps. A quick hunt with 1,000 futures finds the neighbourhood. The answer is final only when,
   on all 5,000 futures, one amount passes and the amount $10 higher fails. */
const STEP = 10, MOST = 160000;                                          // dollars a month
const solved = new Map();
const solveKey = (plan, line) => line + JSON.stringify(plan);
async function solve(plan, line, o) {
  o = o || {}; const key = solveKey(plan, line); if (solved.has(key)) return solved.get(key);
  const rank = o.rank || 0, alive = o.alive, E = plan.spending / 12, jMin = -Math.ceil(E / STEP - 1e-9) || 0, jMax = Math.max(0, Math.floor((MOST - E) / STEP)), memo = {};
  const amount = j => Math.max(0, E + STEP * j);
  const at = (j, n) => memo[n + '/' + j] || (memo[n + '/' + j] = scoreOf(j === 0 ? plan : { ...plan, spending: amount(j) * 12 }, n, rank, alive).then(r => r.exact));
  async function hunt(n, start, width, step, pairs) {
    let lo = null, hi = null, g = clamp(start, jMin, jMax), turn = 0, reach = 400;
    const see = (j, v) => { if (v >= line) { if (!lo || j > lo.j) lo = { j, v }; } else if (!hi || j < hi.j) hi = { j, v }; };
    for (;;) {
      const js = [...new Set((!pairs ? [g] : lo && hi ? [g, g + 1] : [g - step, g + step]).map(j => clamp(j, jMin, jMax)))];
      const vs = await Promise.all(js.map(j => at(j, n))); js.forEach((j, i) => see(j, vs[i]));
      if (hi && hi.j === jMin) return { none: true };
      if (lo && lo.j === jMax) return { j: jMax, capped: true };
      if (lo && hi && hi.j <= lo.j) { hi = null; g = lo.j + step; continue; }        // a wobble in the futures: look again above
      if (lo && hi) {
        if (hi.j - lo.j <= width) return { j: lo.j, top: hi.j };
        const t = ++turn % 3 ? (lo.v - line) / (lo.v - hi.v) : 0.5;
        g = clamp(Math.round(lo.j + t * (hi.j - lo.j)), lo.j + 1, hi.j - 1); if (pairs && g + 1 > hi.j - 1 && g > lo.j + 1) g--;
      } else {
        const d = clamp(Math.round(Math.abs((lo || hi).v - line) / 0.35), step, reach);
        g = lo ? lo.j + d : hi.j - d; step *= 2; reach *= 2;
      }
    }
  }
  const say = (r, exact) => { const none = !!r.none, carry = none ? null : amount(r.j); return { exact, score: Math.floor(exact), E, none, carry, gap: none ? null : E - carry, capped: !!r.capped }; };
  const quick = await hunt(QUICK, Number.isFinite(o.near) ? Math.round((o.near - E) / STEP) : 0, 5, 20, false);
  if (o.onQuick) o.onQuick(say(quick, await at(0, QUICK)));
  const [exact, full] = await Promise.all([at(0, FULL), hunt(FULL, quick.none ? jMin : Math.round((quick.j + (quick.top || quick.j)) / 2), 1, quick.none ? 0 : 4, true)]);
  const out = say(full, exact); solved.set(key, out); return out;
}

/* ---------- 4. A plan from answers ----------
   ZERO sets every key that matters, so that no sample figure of Compass's can slip in. */
const ZERO = { hasPartner: false, currentAge: 40, retireAge: 65, endAge: 92, spouseAge: 40, spouseRetireAge: 65, coverPartner: true,
  userPreTax: 0, userRoth: 0, spousePreTax: 0, spouseRoth: 0, taxable: 0,
  salary: 0, priorYearWages: 0, savingsRate: 0, employerContributionRate: 0, savingsDest: 'pretax', employerContributionDest: 'pretax',
  spouseSalary: 0, spousePriorYearWages: 0, spouseSavingsRate: 0, spouseEmployerContributionRate: 0, spouseSavingsDest: 'pretax', spouseEmployerContributionDest: 'pretax',
  salaryGrowth: 2.5, spouseSalaryGrowth: 2.5, spending: 0, inflation: 2.5, legacyGoal: 0,
  healthEach: true, healthPlan: 'unsure', spouseHealthPlan: 'unsure', health65Plan: 'auto', spouseHealth65Plan: 'auto', healthLevel: 'typical', spouseHealthLevel: 'typical',
  healthBefore: null, spouseHealthBefore: null, healthFrom65: null, spouseHealthFrom65: null, healthIncome: null, healthcareInflation: 5,
  enableSpendingReduction: false, ssBenefit: 0, ssClaimAge: 67, spouseSS: 0, spouseClaimAge: 67,
  pension: 0, pensionStartAge: 65, enablePensionCOLA: false, spousePension: 0, spousePensionStartAge: 65, enableSpousePensionCOLA: false, pensionLeft: null, spousePensionLeft: null,
  enablePartTime: false, partTimeIncome: 0, partTimeStartAge: 65, partTimeEndAge: 67, partTimeType: 'work',
  spouseEnablePartTime: false, spousePartTimeIncome: 0, spousePartTimeStartAge: 65, spousePartTimeEndAge: 67, spousePartTimeType: 'work',
  jobNoSS: false, spouseJobNoSS: false, rule55: 'unsure', spouseRule55: 'unsure', enableWindfall: false, windfallAmount: 0, windfallAge: 70, enableRothConversion: false, rothConversionAmount: 0,
  housingType: 'rent', mortgagePayment: 0, paymentIncludes: 'no', mortgageLastAge: 0, propertyTax: 0, monthlyRent: 0,
  stockAllocation: 60, enableGlidePath: true, glidePathEndStock: 40, stockReturn: 7, bondReturn: 3.5, stockVol: 17, bondVol: 6,
  enableGuardrails: false, guardrailCeiling: 6, guardrailFloor: 4, guardrailAdjustment: 10, guardrailMinSpending: 75,
  bracketGrowth: 2.5, enableTCJASunset: false, stateTaxRate: 0, taxableGainRatio: 60, numPaths: FULL };

// State rates: 2026, the rate that reaches about $60,000 of taxable pay (Tax Foundation). Also 0 for IL, IA, MS and PA, which don't tax retirement income.
const STATES = ('Alabama 5,Alaska 0,Arizona 2.5,Arkansas 3.9,California 8,Colorado 4.4,Connecticut 5.5,Delaware 5.55,District of Columbia 6.5,Florida 0,Georgia 5.19,Hawaii 7.6,'
  + 'Idaho 5.3,Illinois 0,Indiana 2.95,Iowa 0,Kansas 5.58,Kentucky 3.5,Louisiana 3,Maine 6.75,Maryland 4.75,Massachusetts 5,Michigan 4.25,Minnesota 6.8,Mississippi 0,Missouri 4.7,'
  + 'Montana 5.65,Nebraska 4.55,Nevada 0,New Hampshire 0,New Jersey 5.53,New Mexico 4.7,New York 5.4,North Carolina 3.99,North Dakota 1.95,Ohio 2.75,Oklahoma 4.5,Oregon 8.75,'
  + 'Pennsylvania 0,Rhode Island 3.75,South Carolina 6,South Dakota 0,Tennessee 0,Texas 0,Utah 4.5,Vermont 6.6,Virginia 5.75,Washington 0,West Virginia 4.44,Wisconsin 5.3,Wyoming 0')
  .split(',').map(s => { const i = s.lastIndexOf(' '); return [s.slice(0, i), Number(s.slice(i + 1))]; });
const HOME_TAX = 450, LOAN_TAX_SHARE = 0.25;                             // our guesses: a paid-off home's tax and insurance; their share of a mortgage payment

// Social Security a year at 67, from pay today and the 2027 bend points (ssa.gov). Pay is assumed to have kept its place against
// everyone's wages since 22, so average indexed monthly pay = pay / 12, less any of the 35 counted years that would be empty.
function socialSecurity(pay, stopAge) {
  const m = Math.min(pay, 192300) / 12 * clamp(stopAge - 22, 0, 35) / 35;
  return Math.round(0.9 * Math.min(m, 1340) + 0.32 * clamp(m - 1340, 0, 8077 - 1340) + 0.15 * Math.max(0, m - 8077)) * 12;
}
const emptyAnswers = () => ({ who: '', age: '', age2: '', stop: 65, stop2: 65, pay: '', payUnit: 'year', pay2: '', payUnit2: 'year', state: '', month: '', home: '', homeCost: '', homeEnd: '', parts: ['', '', '', '', ''],
  pen: '', penAmt: '', penFrom: 65, penSS: 'yes', pen2: '', penAmt2: '', penFrom2: 65, penSS2: 'yes', pre: '', roth: '', other: '', pre2: '', roth2: '', other2: '',
  add: '', addAmt: '', addUnit: 'pct', emp: '', empUnit: 'pct', add2: '', addAmt2: '', addUnit2: 'pct', emp2: '', empUnit2: 'pct', health: '', health2: '' });
const yearly = (v, unit) => (num(v) || 0) * (unit === 'month' ? 12 : unit === 'hour' ? 2080 : 1);
function stopsOf(a) {                                                    // someone with no pay stops the year the other one does
  const two = a.who === 'both', p1 = yearly(a.pay, a.payUnit), p2 = two ? yearly(a.pay2, a.payUnit2) : 0, age = num(a.age) || 0, age2 = num(a.age2) || 0;
  let s1 = num(a.stop), s2 = num(a.stop2), tied = null;
  if (two && !p2 && p1) { s2 = Math.max(age2 + 1, age2 + s1 - age); tied = 'spouse'; }
  else if (two && !p1 && p2) { s1 = Math.max(age + 1, age + s2 - age2); tied = 'user'; }
  return { s1, s2, tied, p1, p2 };
}
const YOU = { pre: 'userPreTax', roth: 'userRoth', rate: 'savingsRate', emp: 'employerContributionRate', pension: 'pension', from: 'pensionStartAge', left: 'pensionLeft', noSS: 'jobNoSS', ss: 'ssBenefit', claim: 'ssClaimAge', stop: 'retireAge', age: 'currentAge', pay: 'salary' };
const PARTNER = { pre: 'spousePreTax', roth: 'spouseRoth', rate: 'spouseSavingsRate', emp: 'spouseEmployerContributionRate', pension: 'spousePension', from: 'spousePensionStartAge', left: 'spousePensionLeft', noSS: 'spouseJobNoSS', ss: 'spouseSS', claim: 'spouseClaimAge', stop: 'spouseRetireAge', age: 'spouseAge', pay: 'spouseSalary' };
// The made-up people's own answers, to walk through the questions with every box already filled in.
const WALK = {
  rosa: { who: 'me', age: 60, stop: 65, pay: 48000, state: 'Florida', month: 3250, home: 'rent', homeCost: 1250, pen: 'no', pre: 96000, other: 14000, add: 'yes', addAmt: 5, emp: 3, health: 'own' },
  couple: { who: 'both', age: 58, age2: 56, stop: 64, stop2: 62, pay: 96000, pay2: 54000, state: 'Texas', month: 6880, home: 'mortgage', homeCost: 2050, homeEnd: YEAR0 + 10, pen: 'yes', penAmt: 800, penFrom: 65, pen2: 'no',
    pre: 340000, roth: 45000, other: 60000, pre2: 120000, roth2: 15000, add: 'yes', addAmt: 8, add2: 'yes', addAmt2: 5, health: 'own', health2: 'own' } };
let walking = null, walkStart = '';
function planFrom(a) {
  const two = a.who === 'both', { s1, s2, tied, p1, p2 } = stopsOf(a), age = num(a.age), month = num(a.month) || 0, cost = num(a.homeCost), src = {};
  const p = { ...ZERO, hasPartner: two, currentAge: age, retireAge: s1, salary: p1, priorYearWages: p1 };
  if (two) Object.assign(p, { spouseAge: num(a.age2), spouseRetireAge: s2, spouseSalary: p2, spousePriorYearWages: p2 });
  // Home first. What's left of the month is everyday spending.
  let home = 0;
  if (a.home === 'rent') p.monthlyRent = home = cost || 0;
  else if (a.home === 'mortgage') {
    home = cost || 0; src.propertyTax = 'est';
    Object.assign(p, { housingType: 'own', mortgagePayment: home, paymentIncludes: 'yes', propertyTax: whole(home * LOAN_TAX_SHARE) * 12, mortgageLastAge: age + (num(a.homeEnd) || YEAR0) - YEAR0 });
  } else if (a.home === 'paid') {
    home = cost === null ? Math.min(HOME_TAX, month) : cost; src.propertyTax = cost === null ? 'est' : 'you';
    Object.assign(p, { housingType: 'own', propertyTax: home * 12 });
  }
  p.spending = Math.max(0, month - home) * 12;
  // Each person: savings, saving, pension, Social Security.
  const person = (n, K) => {
    const g = k => a[k + n], pay = n ? p2 : p1, rate = (v, u) => clamp(u === 'pct' ? num(v) || 0 : (num(v) || 0) * 1200 / pay, 0, 100);
    p[K.pre] = num(g('pre')) || 0; p[K.roth] = num(g('roth')) || 0; p.taxable += num(g('other')) || 0;
    if (pay > 0 && g('add') === 'yes') { p[K.rate] = rate(g('addAmt'), g('addUnit')); p[K.emp] = rate(g('emp'), g('empUnit')); }
    if (g('pen') === 'yes') { p[K.pension] = (num(g('penAmt')) || 0) * 12; p[K.from] = num(g('penFrom')) || 65; p[K.left] = 0; p[K.noSS] = g('penSS') === 'no'; }
    p[K.ss] = p[K.noSS] ? 0 : socialSecurity(pay, p[K.stop]); p[K.claim] = clamp(Math.max(67, p[K.age]), 62, 70); src[K.ss] = 'est';
  };
  person('', YOU); if (two) person('2', PARTNER);
  // Health insurance before 65.
  const cover = { partner: 'partner', employer: 'retiree', military: 'military', own: 'own', unsure: 'unsure' };
  p.healthPlan = s1 < 65 ? cover[a.health] || 'unsure' : 'unsure'; p.spouseHealthPlan = two && s2 < 65 ? cover[a.health2] || 'unsure' : 'unsure';
  if (two) {                                                             // "my partner's job": the partner then has a job plan, which ends when they stop
    const youLast = s1 - age >= s2 - num(a.age2);
    if (p.healthPlan === 'partner' && p.spouseHealthPlan === 'partner') p[youLast ? 'healthPlan' : 'spouseHealthPlan'] = 'job';
    else if (p.healthPlan === 'partner' && !/military|retiree/.test(p.spouseHealthPlan)) p.spouseHealthPlan = 'job';
    else if (p.spouseHealthPlan === 'partner' && !/military|retiree/.test(p.healthPlan)) p.healthPlan = 'job';
  }
  const st = STATES.find(s => s[0] === a.state); p.stateTaxRate = st ? st[1] : 0; src.stateTaxRate = 'est';
  return { plan: p, src, tied };
}

// A model is what the page is about: where the plan came from, what was corrected, and what was ruled out.
const modelFrom = answers => ({ kind: 'typed', answers, edits: {}, blocked: {}, line: 90, earlier: null });
const modelExample = who => ({ kind: 'example', who, edits: {}, blocked: {}, line: 90, earlier: null });
function baseOf(m) {                                                     // { plan, src, tied }
  if (m.kind === 'example') return { plan: { ...ZERO, ...window.PEOPLE[m.who].plan, ...m.edits }, src: { ssBenefit: 'example', spouseSS: 'example' }, tied: null };
  const b = planFrom(m.answers), p = { ...b.plan, ...m.edits };
  for (const [K, O, me] of [[YOU, PARTNER, 'user'], [PARTNER, YOU, 'spouse']]) {
    if (b.tied === me && O.stop in m.edits && !(K.stop in m.edits)) p[K.stop] = Math.max(p[K.age] + 1, b.plan[K.stop] + p[O.stop] - b.plan[O.stop]);
    if (!(K.ss in m.edits)) p[K.ss] = (me === 'user' || p.hasPartner) && !p[K.noSS] ? socialSecurity(p[K.pay], p[K.stop]) : 0;   // our estimate follows pay and stop age
  }
  return { ...b, plan: p };
}

// What a month looks like in the first year after work stops.
const firstStop = p => Math.min(p.retireAge - p.currentAge, p.hasPartner ? p.spouseRetireAge - p.spouseAge : 999);
const endAge = p => p.endAge + (p.hasPartner && p.coverPartner ? Math.max(0, p.currentAge - p.spouseAge) : 0);
const loanOf = p => p.housingType !== 'own' ? 0 : p.paymentIncludes === 'yes' ? Math.max(0, p.mortgagePayment - p.propertyTax / 12) : p.mortgagePayment;
const hasLoanAt = (p, year) => loanOf(p) > 0 && p.currentAge + year <= p.mortgageLastAge;
const housingOf = p => p.housingType === 'rent' ? p.monthlyRent : p.propertyTax / 12 + (hasLoanAt(p, firstStop(p)) ? loanOf(p) : 0);
const liveOn = p => p.spending / 12 + housingOf(p);
const inTodays = (p, atAge) => Math.pow(1 + p.inflation / 100, Math.max(0, atAge - p.currentAge));   // divide a future amount by this

/* ---------- 5. The levers ----------
   get: where it stands in the untouched plan. set: the plan with it moved. why: one sentence after a move.
   chip: its name once moved. ahead: words for the next step. b is baseOf(model). */
function shiftStop(p, b, K, v) {                                         // a later or earlier stop, and what hangs on it
  const O = K === YOU ? PARTNER : YOU, q = { ...p, [K.stop]: v }, by = v - b.plan[K.stop];
  if (b.tied === (K === YOU ? 'spouse' : 'user')) q[O.stop] = Math.max(q[O.age] + 1, b.plan[O.stop] + by);
  if (b.src[K.ss] === 'est' && !(K.ss in S.model.edits) && !q[K.noSS]) q[K.ss] = socialSecurity(q[K.pay], v);   // our own estimate counts the years worked
  if (q.enablePartTime) { const len = p.partTimeEndAge - p.partTimeStartAge; q.partTimeStartAge = q.retireAge; q.partTimeEndAge = q.retireAge + len; }
  return q;
}
const payer = p => p.salary > 0 ? YOU : p.hasPartner && p.spouseSalary > 0 ? PARTNER : null;
const stopWhy = (n, paid) => { const k = Math.abs(n), y = k === 1 ? 'year' : 'years'; return (paid ? k + (n > 0 ? ' more ' : ' fewer ') + y + ' of pay, ' : k + ' ' + y + (n > 0 ? ' later, ' : ' sooner, ')) + k + (n > 0 ? ' fewer to cover.' : ' more to cover.'); };
const ssWhy = n => n > 0 ? 'Checks start later and are bigger for life.' : 'Checks start sooner and are smaller for life.';
const more1 = d => d > 0 ? '1 more year' : '1 year sooner';
const text = v => String(v);
// Compass doesn't save income that arrives while someone still works. Say so when a later stop runs into it.
const idleWords = (p, K) => { const a = []; if (p[K.pension] > 0 && p[K.from] < p[K.stop]) a.push('a pension'); if (p[K.ss] > 0 && p[K.claim] < p[K.stop]) a.push('Social Security'); return a.length ? ' Our math doesn\'t save ' + a.join(' or ') + ' paid while you still work.' : ''; };

const stopLever = (id, K, chip) => ({ id, group: 'stop', K, title: 'Stop working at', step: 1, dir: 1, show: text, max: () => 80, min: p => p[K.age] + 1, get: p => p[K.stop],
  has: (p, b) => K === YOU ? b.tied !== 'user' : p.hasPartner && b.tied !== 'spouse', set: (p, v, b) => shiftStop(p, b, K, v), why: (v, b, p) => stopWhy(v - b.plan[K.stop], b.plan[K.pay] > 0) + (v > b.plan[K.stop] ? idleWords(p, K) : ''), chip, ahead: more1 });
const ssLever = (id, K, chip) => ({ id, group: 'ss', K, title: 'Start Social Security at', step: 1, dir: 1, show: text, max: () => 70, min: p => clamp(p[K.age], 62, 70), get: p => p[K.claim],
  has: p => (K === YOU || p.hasPartner) && p[K.ss] > 0, set: (p, v) => ({ ...p, [K.claim]: v }), why: (v, b) => ssWhy(v - b.plan[K.claim]), chip, ahead: (d, v) => (d > 0 ? 'Waiting to ' : 'Starting at ') + v, end: 'Checks stop growing at 70.' });

const LEVERS = [
  stopLever('stop', YOU, (v, p) => (p.hasPartner ? 'You stop at ' : 'Stop at ') + v),
  stopLever('stop2', PARTNER, v => 'Your partner stops at ' + v),
  { id: 'live', group: 'live', title: 'Live on, a month', step: 100, dir: -1, has: () => true, get: p => p.spending / 12, min: () => 0, max: () => 100000, show: (v, p) => usd(to10(v + housingOf(p))),
    set: (p, v) => ({ ...p, spending: v * 12 }), chip: (v, p) => 'Live on ' + usd(to10(v + housingOf(p))),
    why: (v, b) => { const d = v - b.plan.spending / 12; return usd(d) + ' a month ' + (d < 0 ? 'less' : 'more') + ', every year after work stops.'; } },
  { id: 'save', group: 'save', title: 'Save more, a month', step: 200, dir: 1, has: p => !!payer(p), no: 'There\'s no pay in this plan to save from.', get: () => 0, min: () => 0, show: v => '+ ' + usd(v),
    max: p => { const K = payer(p); return Math.floor(p[K.pay] * (100 - p[K.rate]) / 1200 / 200) * 200; },
    set: (p, v) => { const K = payer(p); return { ...p, [K.rate]: Math.min(100, p[K.rate] + v * 1200 / p[K.pay]) }; },
    why: (v, b) => usd(v) + ' a month more goes in until ' + (payer(b.plan) === YOU ? 'you stop' : 'your partner stops') + '.', chip: v => 'Save ' + usd(v) + ' more', ahead: () => '$200 more' },
  ssLever('ss', YOU, (v, p) => (p.hasPartner ? 'Your Social Security at ' : 'Social Security at ') + v),
  ssLever('ss2', PARTNER, v => 'Partner\'s Social Security at ' + v),
  { id: 'part', group: 'part', title: 'Part-time work', step: 500, dir: 1, has: () => true, get: p => p.enablePartTime ? p.partTimeIncome / 12 : 0, min: () => 0, max: () => 10000, show: v => usd(v),
    set: (p, v) => ({ ...p, enablePartTime: v > 0, partTimeIncome: v * 12, partTimeType: 'work', partTimeStartAge: p.retireAge, partTimeEndAge: p.retireAge + 2 }),
    why: (v, b, p) => v ? usd(v) + ' a month before tax, from ' + p.retireAge + ' until ' + (p.retireAge + 3) + '.' : 'No part-time pay counted.',
    chip: (v, p) => v ? 'Part-time ' + usd(v) + ' a month until ' + (p.retireAge + 3) : 'No part-time work', ahead: (d, v, now) => now ? '$500 a month more' : usd(v) + ' a month for 3 years' },
  // More things to try
  { id: 'home', more: true, title: 'Pay less for housing, a month', step: 100, dir: -1, has: p => housingOf(p) > 0, no: 'There\'s no housing cost in the first year after work stops.', get: p => housingOf(p), min: () => 0, max: () => 20000, show: v => usd(to10(v)),
    set: (p, v, b) => { const f = v / housingOf(b.plan); return { ...p, monthlyRent: p.monthlyRent * f, mortgagePayment: p.mortgagePayment * f, propertyTax: p.propertyTax * f }; },
    why: (v, b) => usd(v - housingOf(b.plan)) + ' a month ' + (v < housingOf(b.plan) ? 'less' : 'more') + ' for a home. Money from selling one isn\'t counted.', chip: v => 'Housing ' + usd(to10(v)), ahead: () => '$100 less' },
  { id: 'cover', more: true, title: 'Health insurance before 65', has: p => p.retireAge < 65 || (p.hasPartner && p.spouseRetireAge < 65), no: 'Nobody here stops before 65, so there\'s nothing to choose.',
    get: p => !p.hasPartner || p.healthPlan === p.spouseHealthPlan ? p.healthPlan : 'mixed', pick: [['own', 'Buy our own'], ['retiree', 'Past employer'], ['military', 'Military']],
    set: (p, v) => ({ ...p, healthPlan: v, spouseHealthPlan: v, healthBefore: null, spouseHealthBefore: null }), why: () => 'We use a typical price for that kind of plan.', chip: v => 'Health plan: ' + { own: 'buy our own', retiree: 'past employer', military: 'military' }[v] },
  { id: 'emp', more: true, title: 'Employer adds, share of pay', step: 1, dir: 1, has: p => !!payer(p), no: 'There\'s no pay in this plan.', get: p => p[payer(p).emp], min: () => 0, max: () => 25, show: pct,
    set: (p, v) => ({ ...p, [payer(p).emp]: v }), why: () => 'It goes in every year until work stops. Take-home pay doesn\'t change.', chip: v => 'Employer adds ' + pct(v), ahead: () => '1% more' },
  { id: 'mix', more: true, title: 'Share of savings in stocks', step: 10, dir: 1, has: () => true, get: p => p.stockAllocation, min: () => 0, max: () => 100, show: pct,
    set: (p, v, b) => ({ ...p, stockAllocation: v, glidePathEndStock: clamp(b.plan.glidePathEndStock + v - b.plan.stockAllocation, 0, 100) }), why: (v, b, p) => 'It starts at ' + pct(v) + ' and moves to ' + pct(p.glidePathEndStock) + ' by the end. More stocks swing more.', chip: v => pct(v) + ' in stocks', ahead: () => '10% more' },
  { id: 'cuts', more: true, title: 'Cut back after bad years', has: () => true, get: p => p.enableGuardrails ? 'yes' : 'no', pick: [['no', 'No'], ['yes', 'Yes']], set: (p, v) => ({ ...p, enableGuardrails: v === 'yes' }),
    why: v => v === 'yes' ? 'Everyday spending drops 10% at a time when savings fall far, never below 75% of the plan. Futures with cuts count as paid.' : 'Spending stays the same in good years and bad.', chip: v => v === 'yes' ? 'Cut back after bad years' : 'No cutting back' },
  { id: 'lump', more: true, title: 'A one-time sum', step: 10000, dir: 1, has: () => true, get: p => p.enableWindfall ? p.windfallAmount / inTodays(p, p.windfallAge) : 0, min: () => 0, max: () => 2000000, show: v => usd(v),
    set: (p, v) => { const a = lumpAge(p); return { ...p, enableWindfall: v > 0, windfallAge: a, windfallAmount: v * inTodays(p, a) }; }, why: (v, b) => usd(v) + ' in today\'s money, arriving at ' + lumpAge(b.plan) + '. No tax is taken from it.', chip: v => 'One-time ' + usd(v), ahead: (d, v, now) => usd(10000) + (now ? ' more' : '') },
  { id: 'leave', more: true, title: 'Leave money to family', step: 25000, dir: 1, has: () => true, get: p => p.legacyGoal / inTodays(p, endAge(p)), min: () => 0, max: () => 5000000, show: v => usd(v),
    set: (p, v) => ({ ...p, legacyGoal: v * inTodays(p, endAge(p)) }), why: v => v ? 'A future now counts only if ' + usd(v) + ' or more is left at the end, in today\'s money.' : 'Nothing has to be left over.', chip: v => 'Leave ' + usd(v), ahead: (d, v, now) => 'Leaving ' + usd(25000) + (now ? ' more' : '') }
];
const lumpAge = p => Math.max(70, p.currentAge + 3);
const lever = id => LEVERS.find(l => l.id === id);
const blockKey = l => l.group || l.id;

/* ---------- 6. The state, and working things out again ---------- */
const BLANK = { model: null, changes: {}, undo: [], now: null, start: null, rough: null, painted: null, working: true, futures: null, left: null, table: null, hints: {}, swings: null, drop: null, chip: null, mix: null, last: null, said: '' };
let S = { ...BLANK }, screen = 'start', A = emptyAnswers(), gen = 0, back = null, more = false, view = 'middle';
const base = () => baseOf(S.model);
function withChanges(changes) { const b = base(); let p = b.plan; for (const l of LEVERS) if (l.id in changes) p = l.set(p, changes[l.id], b); return p; }
const planNow = () => withChanges(S.changes);
const same = (a, b) => typeof a === 'number' && typeof b === 'number' ? Math.abs(a - b) < 0.005 : a === b;
const steady = r => !!r && r.exact >= S.model.line;
const isWide = () => !!(window.matchMedia && window.matchMedia('(min-width: 1000px)').matches);
const quiet = e => { if (e !== STALE) { console.error(e); announce('Something went wrong with the math. Try the last step again.'); } };

async function recalc() {
  if (!S.model) return;
  const g = ++gen, alive = () => g === gen, line = S.model.line, P = planNow(), B = base().plan, known = solved.get(solveKey(P, line)), known0 = solved.get(solveKey(B, line));
  const together = screen === 'answer' || isWide();                        // the full answer is showing: change it in one go, so nothing below it jumps
  Object.assign(S, { futures: null, left: null, table: null, hints: {}, swings: null, drop: null, chip: null, rough: null }); if (S.mix && S.mix.busy) S.mix = null;
  try {
    S.working = together || !(known && known0); if (!S.working) Object.assign(S, { now: known, start: known0 }); paint();
    if (!known) scoreOf(P, QUICK, -2, alive).then(r => { if (alive() && S.working && !S.rough) { S.rough = { exact: r.exact, score: Math.floor(r.exact), only: true }; paint(); } }, () => {});   // the count first
    const futures = pool.run('futures', P, { today: true }, 1, alive), left = P.hasPartner ? pool.run('left', P, null, 1, alive) : null;
    const now = await solve(P, line, { rank: -1, alive, near: S.now && S.now.carry != null ? S.now.carry : NaN, onQuick: r => { if (alive()) { S.rough = r; paint(); } } });
    const start = await solve(B, line, { rank: 0, alive }), settle = o => Object.assign(S, { now, start, working: false, rough: null }, o), rest = async () => { const l = left && await left; return { futures: await futures, left: l, drop: l && await whyDrop(P, l, now, alive) }; };
    if (!alive()) return;
    if (!together) { settle(); paint(); announce(short(now)); }
    const others = await rest(); if (!alive()) return; settle(others); paint(); if (together) announce(short(now)); remember();
    if (screen === 'levers' || (isWide() && screen === 'answer')) await workHints(alive);
    if (!alive() || (screen === 'levers' && !isWide() && !(S.mix && S.mix.best))) return;
    const t = await pool.run('compute', P, null, 3, alive); if (!alive()) return; S.table = t; paint();
    if (screen !== 'numbers') await workSwings(P, alive);
  } catch (e) { quiet(e); }
}
// If the pension is what sinks the one left, say so: test the same death with the whole pension carrying on.
const low10 = (list, now) => { const l = (list || []).slice().sort((a, b) => a.exact - b.exact)[0]; return l && now && l.score <= now.score - 10 ? l : null; };
async function whyDrop(P, list, now, alive) {
  const low = low10(list, now); if (!low) return null;
  const K = low.who === 'user' ? YOU : PARTNER; if (!P[K.pension] || P[K.left] === 100) return null;
  const all = await pool.run('left', { ...P, [K.left]: 100 }, null, 2, alive), then = all.find(x => x.who === low.who);
  return then && then.exact - low.exact >= (now.exact - low.exact) / 2 ? { who: low.who, share: P[K.left] === null ? 50 : P[K.left] } : null;
}
const nowOf = l => l.id in S.changes ? S.changes[l.id] : l.get(base().plan);
const leverDir = l => steady(S.now) && (l.group === 'stop' || l.group === 'live') ? -l.dir : l.dir;    // the step worth hearing about
function nextStep(l, dir) { const p = base().plan, v = nowOf(l) + l.step * dir; return v < l.min(p) - 0.005 || v > l.max(p) + 0.005 ? null : v; }
async function workHints(alive) {
  const near = S.now.carry == null ? NaN : S.now.carry, b = base();
  await Promise.all(LEVERS.map(l => {
    if (l.pick || l.id === 'live' || (l.more && !more) || !l.has(b.plan, b) || S.model.blocked[blockKey(l)]) return null;
    const v = nextStep(l, leverDir(l)); if (v === null) return null;
    return solve(withChanges({ ...S.changes, [l.id]: v }), S.model.line, { rank: 2, alive, near }).then(r => { if (alive()) { S.hints[l.id] = r; paintLevers(); } });
  }));
}
async function workSwings(P, alive) {                                    // which of our estimates could move the answer most
  const list = estimates(P), near = S.now.carry == null ? NaN : S.now.carry;
  await Promise.all(list.map(e => solve(e.other, S.model.line, { rank: 4, alive, near }).then(r => { e.result = r; }))); if (!alive()) return;
  const size = e => e.result.none || S.now.none ? Math.abs(e.result.exact - S.now.exact) / 1000 : Math.abs(e.result.gap - S.now.gap);
  S.swings = list.slice().sort((a, b) => size(b) - size(a)); paint();
}

/* Typed plans are kept in this browser. The examples aren't. */
const STORE = 'compass-gap-plan'; let hideShelf = false;
const shelf = {
  get() { if (hideShelf) return null; try { const k = JSON.parse(localStorage.getItem(STORE)); return k && k.model && k.model.answers && k.result ? k : null; } catch (e) { return null; } },
  set(v) { try { localStorage.setItem(STORE, JSON.stringify(v)); hideShelf = false; } catch (e) { /* a private window: nothing is kept */ } },
  clear() { try { localStorage.removeItem(STORE); } catch (e) { /* the same */ } }
};
function remember() { if (S.model.kind === 'typed') shelf.set({ model: S.model, seen: new Date().toISOString(), result: S.start }); }

/* ---------- 7. Words ---------- */
const count = r => r.exact === 0 ? '0' : r.exact < 1 ? 'fewer than 1' : String(r.score);
const ofHundred = r => r.exact > 0 && r.exact < 1 ? 'fewer than 1 in 100' : count(r) + ' of 100';
const gapUp = r => Math.ceil(r.gap / 50 - 1e-9) * 50, spareDown = r => Math.floor(-r.gap / 50 + 1e-9) * 50 || 0;   // always rounded to the careful side
const shown = r => steady(r) ? { steady: true, amount: r.none ? 0 : Math.max(0, spareDown(r)) } : { steady: false, amount: r.none ? null : Math.max(50, gapUp(r)) };
function short(r) {
  const s = shown(r), n = 'It works in ' + ofHundred(r) + '.';
  return (s.steady ? s.amount ? 'About ' + usd(s.amount) + ' a month to spare. ' : 'Steady, with little to spare. ' : s.amount === null ? 'Short of steady. ' : 'The gap is about ' + usd(s.amount) + ' a month. ') + n;
}
const untilWhen = p => p.hasPartner ? (p.coverPartner || p.spouseAge >= p.currentAge ? 'until the younger of you is ' : 'until you are ') + p.endAge : 'to ' + p.endAge;
const stopTitle = p => p.hasPartner ? 'You stop at ' + p.retireAge + ', your partner at ' + p.spouseRetireAge : 'Stopping at ' + p.retireAge;
function headline(r) {
  const s = shown(r), a = s.amount;
  if (s.steady) return r.capped ? 'Your plan looks steady, with plenty to spare.' : a ? 'Your plan looks steady, with about ' + usd(a) + ' a month to spare.' : 'Your plan looks steady, with little to spare.';
  if (r.exact === 0) return 'This is hard news. As it stands, this plan doesn\'t work.';
  if (r.score < 50) return 'As it stands, this plan is likely to run short.' + (a ? ' The gap is about ' + usd(a) + ' a month.' : '');
  if (!a) return 'You\'re short of a steady plan.';
  return (r.score >= 75 ? 'You\'re close: about ' : 'You\'re about ') + usd(a) + ' a month short of a steady plan.';
}
function countWords(r, p) {                                              // { text, extra }
  const goal = p.legacyGoal > 0 ? ' and ' + usd(p.legacyGoal / inTodays(p, endAge(p))) + ' is left' : '', till = untilWhen(p) + goal, cut = p.enableGuardrails ? ' This counts futures where you cut back for a while.' : '';
  if (r.exact === 0) {
    const f = S.futures, years = firstStop(p); let t = 'In 0 of 100 futures is every bill paid ' + till + '.';
    if (f && f.runsShort.median != null) t += ' Savings usually run out around ' + f.runsShort.median + '.' + keepsComing(p, f);
    return { text: t + cut, extra: 'You have ' + plural(years, 'year') + ' to change it.' };
  }
  const tried = 'We tried your plan in 5,000 market futures. ';
  if (r.exact === 100) return { text: tried + 'It held in every future we tried. Life can still do something we didn\'t try.' + cut };
  if (r.exact < 1) return { text: tried + 'In fewer than 1 in 100 every bill is paid ' + till + '. In the rest, money runs short.' + cut };
  return { text: tried + 'In ' + r.score + ' of 100 every bill is paid ' + till + '. In ' + (100 - r.score) + ', ' + (goal ? 'it falls short of that.' : 'money runs short.') + cut };
}
function keepsComing(p, f) {                                             // income that never stops, against the bills, once every check has begun
  const partnersAge = a => a + p.currentAge - p.spouseAge, last = f.ages.length - 1;
  const from = Math.max(f.runsShort.median, p.ssBenefit > 0 ? p.ssClaimAge : 0, p.hasPartner && p.spouseSS > 0 ? partnersAge(p.spouseClaimAge) : 0, p.pension > 0 ? p.pensionStartAge : 0, p.hasPartner && p.spousePension > 0 ? partnersAge(p.spousePensionStartAge) : 0);
  const t = clamp(from - f.ages[0], 0, last), bills = f.income.spending[t] + f.income.incomeTax[t], ss = f.income.socialSecurity[t], pen = f.income.pension[t]; if (!(bills > 0) || ss + pen < 1) return '';
  return ' ' + (ss < 1 ? 'Your pension keeps' : pen < 1 ? 'Social Security keeps' : 'Social Security and pensions keep') + ' coming: ' + shareOf((ss + pen) / bills, 'your bills') + ', for life.';
}
function effect(r) {                                                     // what the next step does, against where the plan stands now
  const n = S.now; if (n.none && r.none) return Math.floor(r.exact) === n.score ? 'leaves it at ' + ofHundred(n) : 'takes it from ' + ofHundred(n) + ' to ' + ofHundred(r);
  if (n.none) return 'gets it to where cutting everyday spending can help'; if (r.none) return 'takes it to where cutting everyday spending can\'t help';
  const d = n.gap - r.gap, a = usd(about(d)); if (Math.abs(d) < 10) return 'changes almost nothing';
  if (steady(n)) return d > 0 ? 'adds about ' + a + ' to what you can spare' : 'uses about ' + a + (steady(r) ? ' of what you can spare' : ', more than you can spare');
  return d > 0 ? 'closes about ' + a : 'adds about ' + a + ' to the gap';
}
const gapSentence = r => r.none ? 'the plan works in ' + ofHundred(r) : steady(r) ? 'you\'d have about ' + usd(shown(r).amount) + ' a month to spare' : 'your gap is ' + usd(shown(r).amount);

/* The guesses in this plan that a person could correct. "other" is the plan if the guess is off, for the "if it's…" sentence. */
function estimates(p) {
  const m = S.model, b = base(), out = [], ex = m.kind === 'example', is = k => b.src[k] && b.src[k] !== 'you' && !(k in m.edits), avg = S.table && S.table.params, each = p.hasPartner ? ' each' : '';
  const put = (id, title, tip, when, change, label, patch, o) => out.push({ id, title, tip, when, other: { ...p, ...change }, field: { label, patch, ...o } });
  for (const K of p.hasPartner ? [YOU, PARTNER] : [YOU]) {
    if (!is(K.ss)) continue; const you = K === YOU, name = (you ? p.hasPartner ? 'Your ' : '' : 'Your partner\'s ') + 'Social Security', month = p[K.ss] / 12, less = Math.min(300, to10(month / 2)), patch = v => ({ [K.ss]: v * 12 }), label = 'The real figure at 67, a month';
    if (p[K.noSS]) put(K.ss, name + ': we counted none, because that job doesn\'t pay in.', 'Other jobs may have earned some. The figure is in the account at ssa.gov.', 'If it\'s $300 a month', { [K.ss]: 3600 }, label, patch);
    else if (month >= 20) put(K.ss, name + ': ' + (ex ? 'this example uses ' : 'we guessed ') + usd(to10(month)) + ' a month at 67.', 'The real figure is in ' + (you ? 'your' : 'their') + ' account at ssa.gov.', 'If it\'s ' + usd(less) + ' lower', { [K.ss]: p[K.ss] - less * 12 }, label, patch);
  }
  const early = p.retireAge < 65 || (p.hasPartner && p.spouseRetireAge < 65), both = (k, k2, v) => ({ [k]: v, [k2]: v });
  if (avg && early && p.healthBefore === null) put('healthBefore', 'Health costs before 65: we used ' + usd(to10(avg.healthcare / 12)) + ' a month' + each + '.', 'A typical price for that kind of plan, with doctor bills. Help with the price isn\'t counted.', 'If it\'s $200 a month lower' + (p.hasPartner ? ' for each' : ''),
    both('healthBefore', 'spouseHealthBefore', Math.max(0, avg.healthcare - 2400)), 'Your figure, a month' + each, v => both('healthBefore', 'spouseHealthBefore', v * 12));
  if (avg && p.healthFrom65 === null) put('healthFrom65', 'Health costs from 65: we used ' + usd(to10(avg.healthcare65 / 12)) + ' a month' + each + '.', 'Medicare, a plan on top of it, and a typical year of doctor bills.', 'If it\'s $200 a month higher' + (p.hasPartner ? ' for each' : ''),
    both('healthFrom65', 'spouseHealthFrom65', avg.healthcare65 + 2400), 'Your figure, a month' + each, v => both('healthFrom65', 'spouseHealthFrom65', v * 12));
  if (is('propertyTax') && p.housingType === 'own') {
    const paid = p.mortgagePayment === 0, patch = v => paid ? { propertyTax: v * 12, spending: Math.max(0, p.spending + p.propertyTax - v * 12) } : { propertyTax: v * 12 };
    put('propertyTax', 'Property tax and home insurance: we guessed ' + usd(to10(p.propertyTax / 12)) + ' a month.', paid ? 'We took it out of the month you gave us, so the total stays the same.' : 'We treated it as part of your payment. It goes on after the last one.', 'If it\'s $200 higher', patch(p.propertyTax / 12 + 200), 'Your figure, a month', patch);
  }
  if (is('stateTaxRate') && p.stateTaxRate > 0) put('stateTaxRate', 'State income tax: we used ' + pct(p.stateTaxRate) + ' for ' + m.answers.state + '.', 'A middle rate. We take it on taxable income after a standard deduction.', 'If it\'s 0%', { stateTaxRate: 0 }, 'Your rate, in percent', v => ({ stateTaxRate: v }), { percent: true, max: 60 });
  if (!ex) for (const [n, K, name] of [['', YOU, 'Your pension'], ['2', PARTNER, 'Your partner\'s pension']]) if (m.answers['pen' + n] === 'unsure' && (!n || p.hasPartner) && !(K.pension in m.edits))
    put(K.pension, name + ': you weren\'t sure, so we counted none.', 'The benefits office at work can say.', 'If it pays $500 a month from 65', { [K.pension]: 6000, [K.from]: 65 }, 'What it pays, a month from 65', v => ({ [K.pension]: v * 12, [K.from]: 65 }));
  return out;
}
// Several keys can belong to one setting (a pay change also sets last year's pay), so count settings, not keys.
const SETTING_OF = [[/PriorYearWages$/i, 'salary'], [/partTime/i, 'part'], [/windfall/i, 'lump'], [/stockAllocation|glidePath/, 'mix'], [/health(Before|Plan)$/i, 'cover'], [/healthFrom65$/i, 'from65']];
const editCount = () => new Set(Object.keys(S.model.edits).map(k => { const s = SETTING_OF.find(x => x[0].test(k)); return s ? s[1] + (/salary/.test(s[1]) && /^spouse/.test(k) ? '2' : '') : k === 'spouseSalary' ? 'salary2' : k; })).size + (S.model.line === 90 ? 0 : 1);
function usesLine() {
  if (!S.table) return 'Check our estimates'; const n = estimates(planNow()).length, e = editCount();
  return 'Uses ' + (n ? n + ' of our estimates' : 'none of our estimates') + (e ? ' and ' + e + ' of your own settings' : '') + '. Check';
}

/* ---------- 8. Pictures ---------- */
function bars(r, p) {
  const s = shown(r), live = to10(liveOn(p)), carry = s.amount === null ? null : s.steady ? live + s.amount : Math.max(0, live - s.amount), hatch = carry !== null && carry < live;
  const st = S.start, moved = Object.keys(S.changes).length > 0 && st && !st.none, live0 = moved ? to10(liveOn(base().plan)) : 0, was = moved ? Math.max(0, live0 + (steady(st) ? shown(st).amount : -shown(st).amount)) : null;
  const top = Math.max(live, carry || 0, was || 0, live0, 1), w = x => (100 * x / top).toFixed(2) + '%', carryText = (r.capped ? 'more than ' : '') + usd(carry || 0);
  return `<div class="bars" role="img" aria-label="You'd live on ${usd(live)} a month. ${carry === null ? 'There is no amount your plan can carry.' : 'Your plan can carry ' + carryText + ' a month.' + (was !== null ? ' It started at ' + usd(was) + '.' : '')}">
    <div class="bar-row"><span>You'd live on</span><b>${usd(live)}</b></div><div class="track"><i class="fill live" style="width:${w(live)}"></i></div>
    ${carry === null ? '' : `<div class="bar-row"><span>Your plan can carry</span><b>${carryText}</b></div><div class="track"><i class="fill carry" style="width:${w(carry)}"></i>${hatch ? `<i class="short" style="left:${w(carry)};width:${w(live - carry)}"></i>` : ''}${was !== null ? `<i class="mark" style="left:${w(was)}"></i>` : ''}</div>`}</div>`;
}
function dots(r) {
  const n = r ? r.score : 0; let c = '';
  for (let i = 0; i < 100; i++) c += `<circle cx="${8 + (i % 20) * 16}" cy="${7 + Math.floor(i / 20) * 14}" r="${i < n ? 5.4 : 4.4}" class="${i < n ? 'on' : 'off'}"/>`;
  return `<svg class="dots" viewBox="0 0 320 70" role="img" aria-label="${r ? n + ' of 100 dots are filled' : 'Working'}">${c}</svg>`;
}
const SOURCES = [['ss', 'Social Security'], ['pension', 'Pension and part-time'], ['pay', 'Pay'], ['savings', 'From savings']];
function middleYears(t, p) {                                             // the middle one of the 5,000 futures, by month, in today's money
  return t.incomeByYear.map(y => { const f = 12 * inTodays(p, y.age), v = x => Math.max(0, x / f);
    return { age: y.age, ss: v(y.ss), pension: v(y.pension + y.other), pay: v(y.wages), savings: v(y.portfolio + y.windfall), unpaid: v(y.unpaid), total: v(y.need + y.taxes) }; });
}
const niceTop = x => { const e = Math.pow(10, Math.floor(Math.log10(Math.max(x, 1)))); return [1, 1.5, 2, 3, 4, 5, 6, 8, 10].map(k => k * e).find(k => k >= x) || x; };
const moneyShort = x => x >= 1e6 ? '$' + Math.round(x / 1e5) / 10 + 'M' : x >= 1e4 ? '$' + Math.round(x / 1000) + 'k' : usd(x);
const CHART = { L: 56, R: 8, T: 10, B: 26, H: 230 };
function frame(w, top, ages) {
  const { L, R, T, B, H } = CHART, x = i => L + (w - L - R) * (i + .5) / ages.length, y = v => T + (H - T - B) * (1 - v / top), every = ages.length > 40 ? 10 : 5; let g = '';
  for (const k of [0, .5, 1]) g += `<line x1="${L}" x2="${w - R}" y1="${y(top * k)}" y2="${y(top * k)}" class="grid"/><text x="${L - 8}" y="${y(top * k) + 5}" text-anchor="end">${moneyShort(top * k)}</text>`;
  ages.forEach((a, i) => { if (a % every === 0) g += `<text x="${x(i)}" y="${H - 6}" text-anchor="middle">${a}</text>`; });
  return { x, y, g, col: (w - L - R) / ages.length };
}
const svg = (w, label, inner) => `<svg viewBox="0 0 ${w} ${CHART.H}" width="${w}" height="${CHART.H}" class="chart" role="img" aria-label="${label} The sentence below gives the figures for the age you pick.">${inner}</svg>`;
function incomeChart(rows, pick, w) {
  const f = frame(w, niceTop(Math.max(...rows.map(r => Math.max(r.total, r.ss + r.pension + r.pay + r.savings + r.unpaid)))), rows.map(r => r.age)), wide = Math.max(2, f.col - 2); let c = '';
  rows.forEach((r, i) => { let at = 0; for (const k of ['ss', 'pension', 'pay', 'savings', 'unpaid']) if (r[k] > 0.5) { const y1 = f.y(at + r[k]), y0 = f.y(at); at += r[k]; c += `<rect x="${(f.x(i) - wide / 2).toFixed(1)}" y="${y1.toFixed(1)}" width="${wide.toFixed(1)}" height="${Math.max(0, y0 - y1 - 1).toFixed(1)}" class="s-${k}"/>`; } });
  const line = rows.map((r, i) => (i ? 'V' + f.y(r.total).toFixed(1) : 'M' + (f.x(0) - f.col / 2).toFixed(1) + ' ' + f.y(r.total).toFixed(1)) + 'H' + (f.x(i) + f.col / 2).toFixed(1)).join('');
  return svg(w, 'Money coming in each month by age, against bills.', `<defs><pattern id="hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="6" class="hatch-bg"/><line x1="0" y1="0" x2="0" y2="6" class="hatch-line"/></pattern></defs>
    ${f.g}${c}<path d="${line}" class="bills"/><rect x="${(f.x(pick) - f.col / 2 - 1).toFixed(1)}" y="8" width="${(f.col + 2).toFixed(1)}" height="${CHART.H - 34}" class="pick"/>`);
}
function savingsChart(f, pick, w) {
  const g = frame(w, niceTop(Math.max(...f.balances.map(b => b.high))), f.ages), pt = k => f.balances.map((b, i) => g.x(i).toFixed(1) + ' ' + g.y(b[k]).toFixed(1));
  return svg(w, 'Savings left at the end of each year: low, middle and high.', `${g.g}<path class="band" d="M${pt('high').join('L')}L${pt('low').reverse().join('L')}Z"/><path class="edge" d="M${pt('high').join('L')}"/><path class="edge" d="M${pt('low').join('L')}"/><path class="mid" d="M${pt('middle').join('L')}"/>
    <line x1="${g.x(pick)}" x2="${g.x(pick)}" y1="8" y2="${CHART.H - 26}" class="cross"/><circle cx="${g.x(pick)}" cy="${g.y(f.balances[pick].middle)}" r="5" class="knob"/>`);
}
const legend = `<ul class="legend">${SOURCES.map(([k, n]) => `<li><i class="key k-${k}"></i>${n}</li>`).join('')}<li><i class="key k-unpaid"></i>Unpaid</li><li><i class="key k-bills"></i>Bills and tax</li></ul>`;
function incomeSentence(r) {
  const inn = r.ss + r.pension + r.pay + r.savings, name = { ss: 'Social Security', pension: 'a pension or part-time work', pay: 'pay', savings: 'savings' };
  const parts = SOURCES.map(([k]) => [r[k] / (inn || 1), name[k]]).filter(x => x[0] > .03).sort((a, b) => b[0] - a[0]);
  return `At ${r.age}, about ${usd(to50(inn))} a month comes in${parts.length ? ': ' + listWords(parts.map(x => shareWords(x[0]) + ' from ' + x[1])) : ''}. Bills and tax are about ${usd(to50(r.total))}.` + (r.unpaid > 5 ? ` About ${usd(about(r.unpaid))} goes unpaid.` : '');
}

/* ---------- 9. Screens ---------- */
let pickIncome = null, pickSavings = null, openRow = null, find = '', editing = null;
const announce = t => { const e = $('#live'); if (e) e.textContent = t; };
const TITLES = { answer: 'Your answer', levers: 'Changes to try', answers: 'Answers', numbers: 'All the numbers', limits: 'What this can\'t tell you' };
function go(name, o) {                                                   // draw a screen from scratch
  o = o || {}; screen = name; document.body.dataset.screen = name.replace(/\d+$/, ''); document.body.classList.remove('working');
  if (!o.quiet) { try { history[o.replace ? 'replaceState' : 'pushState']({ screen: name }, ''); } catch (e) { /* works without it */ } }
  const pages = { start: startPage, welcome: welcomePage, limits: limitsPage, answer: resultPage, levers: resultPage, answers: answersPage, numbers: numbersPage };
  $('#app').innerHTML = /^q\d/.test(name) ? questionPage(Number(name.slice(1))) : pages[name]();
  document.title = (TITLES[name] ? TITLES[name] + ' | ' : '') + 'Compass'; paint();
  try { window.scrollTo(0, 0); } catch (e) { /* not in tests */ }
  if (!o.first) { const h = $('[data-focus]') || $('h1'); if (h) h.focus({ preventScroll: true }); }
}
const topBar = (act, words, right) => `<header class="bar"><button class="link" data-act="${act}"><span aria-hidden="true">‹</span> ${words}</button>${right || ''}</header>`;
const monthYear = d => new Date(d).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

const framed = window.parent !== window;                                 // inside the proposals page, where downloads and printing are blocked
function startPage() {
  const kept = shelf.get();
  return `<div class="narrow start"><p class="brand">Compass</p>
    <h1 tabindex="-1">When you stop working, will your money cover your bills?</h1>
    <p class="lead">Answer a few questions. Rough numbers are fine.</p>
    ${kept ? `<section class="card"><h2>Welcome back</h2><p>You last looked in ${monthYear(kept.seen)}.</p><button class="main" data-act="welcome">Open my plan</button></section>` : ''}
    <div class="go"><button class="${kept ? 'second' : 'main'}" data-act="start">${kept ? 'Start a new plan' : 'Start'}</button><span>about 3 minutes</span></div>
    <p>No account. Nothing to buy. Your answers stay in this browser.</p>
    <p>For people who haven't retired yet. <button class="link inline" data-act="limits">What this can't tell me</button></p>
    <p class="small">Or look at a made-up example: <button class="link inline" data-act="example" data-who="couple">Sam and Jo</button> <span aria-hidden="true">/</span> <button class="link inline" data-act="example" data-who="rosa">Rosa</button></p>
    <p class="small">Or walk through the questions with their answers filled in: <button class="link inline" data-act="walk" data-who="couple">Sam and Jo</button> <span aria-hidden="true">/</span> <button class="link inline" data-act="walk" data-who="rosa">Rosa</button></p>
    <p class="small"${framed ? ' hidden' : ''}><label class="link inline filelabel">Open a saved copy<input type="file" accept=".json,application/json" data-file></label></p><p class="err" id="fileErr" role="alert"></p></div>`;
}
const limitsPage = () => `${topBar('back', 'Back')}<div class="narrow read"><h1 tabindex="-1">What this can't tell you</h1>
    <p>It tries your plan in 5,000 made-up market futures and counts how often every bill is paid. It isn't a forecast, and it isn't advice.</p>
    <h2>It leaves these out</h2><ul><li>A nursing home or other long-term care.</li><li>Money from selling your home.</li><li>Life insurance.</li><li>Yearly tax on dividends.</li><li>What you spend before you stop. We assume pay covers it.</li></ul>
    <h2>It fixes these in place</h2><ul><li>Prices rise 2.5% a year. Health costs rise 5% a year.</li><li>You live to 92. For a couple, it runs until the younger of you is 92.</li><li>Tax and Social Security rules stay as they are for 2027.</li></ul><p>You can change most of these in All the numbers.</p>
    <h2>"Steady" is our line</h2><p>We call a plan steady when every bill is paid in at least 90 of 100 futures. That's our choice, not a law. You can move the line in All the numbers.</p></div>`;

/* The questions. check() returns { boxId: message }, empty when all is well. */
const err = id => `<p class="err" id="${id}Err" role="alert"></p>`;
const comma = v => { const n = num(v); return n === null || Number.isNaN(n) ? v : n.toLocaleString('en-US', { maximumFractionDigits: 2 }); };
const both = () => A.who === 'both', people = () => both() ? ['', '2'] : [''];
function box(id, label, o) {
  o = o || {}; const v = A[id] == null ? '' : A[id];
  return `<div class="field"><label for="${id}">${label}</label>${o.help ? `<p class="help" id="${id}Help">${o.help}</p>` : ''}<div class="inbox">${o.money ? '<span aria-hidden="true">$</span>' : ''}<input id="${id}" data-a="${id}" type="text" inputmode="${o.decimal ? 'decimal' : 'numeric'}" autocomplete="off" value="${esc(o.money ? comma(v) : v)}"${o.money ? ' data-money' : ''} aria-describedby="${o.help ? id + 'Help ' : ''}${id}Err">${o.unit ? `<span class="unit">${o.unit}</span>` : ''}${o.after || ''}</div>${err(id)}</div>`;
}
const unitPick = (id, list, label) => `<select data-a="${id}" id="${id}" aria-label="${label}">${list.map(([v, t]) => `<option value="${v}"${A[id] === v ? ' selected' : ''}>${t}</option>`).join('')}</select>`;
const choices = (id, legendText, list, hide) => `<fieldset class="choices"><legend${hide ? ' class="sr"' : ''}>${legendText}</legend>${list.map(([v, t]) => `<label class="choice"><input type="radio" name="${id}" data-a="${id}" value="${v}"${A[id] === v ? ' checked' : ''}><span>${t}</span></label>`).join('')}${err(id)}</fieldset>`;
const stepper = (id, label) => `<div class="field"><label for="${id}">${label}</label><div class="stepper"><button type="button" data-act="nudge" data-id="${id}" data-by="-1" aria-label="One year earlier">−</button><input id="${id}" data-a="${id}" type="text" inputmode="numeric" autocomplete="off" value="${esc(A[id])}" aria-describedby="${id}Err"><button type="button" data-act="nudge" data-id="${id}" data-by="1" aria-label="One year later">+</button></div>${err(id)}</div>`;
const pair = f => both() ? `<div class="pair"><section><h2>You</h2>${f('')}</section><section><h2>Your partner</h2>${f('2')}</section></div>` : f('');
const PCT_USD = [['pct', '% of pay'], ['usd', '$ a month']], PICK = 'Pick one to go on.';
const PARTS = ['Rent or mortgage, with property tax and home insurance', 'Food and things for the house', 'Power, water, phone and internet', 'Cars and getting around', 'Everything else: fun, clothes, gifts, trips'];

const QUESTIONS = [null,
  { q: 'Who is this plan for?', body: () => choices('who', 'Who is this plan for?', [['me', 'Just me'], ['both', 'Me and my partner']], true), check: () => A.who ? {} : { who: PICK } },
  { q: () => both() ? 'How old are you, and your partner?' : 'How old are you?', body: () => both() ? `<div class="pair">${box('age', 'You')}${box('age2', 'Your partner')}</div>` : box('age', 'Your age'),
    check() { const e = {}; for (const n of people()) { const v = num(A['age' + n]); if (!(v >= 18 && v <= 79) || v % 1) e['age' + n] = 'Type an age from 18 to 79.'; } return e; },
    leave() { for (const n of people()) if (num(A['stop' + n]) <= num(A['age' + n])) A['stop' + n] = num(A['age' + n]) + 1; } },
  { q: 'When would you like to stop working?', help: 'Not sure? Leave it at 65.', body: () => both() ? `<div class="pair">${stepper('stop', 'You, at age')}${stepper('stop2', 'Your partner, at age')}</div><p class="help">If one of you has no paid work, leave that one. We'll use the year the other one stops.</p>` : stepper('stop', 'At age'),
    check() { const e = {}; for (const n of people()) { const v = num(A['stop' + n]), a = num(A['age' + n]); if (!(v > a && v <= 80) || v % 1) e['stop' + n] = 'Type an age from ' + (a + 1) + ' to 80.'; } return e; } },
  { q: 'What are you paid before tax?', help: 'By the hour, we count 40 hours a week, all year.',
    body: () => pair(n => box('pay' + n, n ? 'Your partner\'s pay' : 'Your pay', { money: true, decimal: true, help: n ? 'Put 0 if they have no paid work.' : 'Put 0 if you have no paid work.', after: unitPick('payUnit' + n, [['year', 'a year'], ['month', 'a month'], ['hour', 'an hour']], 'How often') }))
      + `<div class="field"><label for="state">And which state do you live in?</label><select id="state" data-a="state" class="wide" aria-describedby="stateErr"><option value="">Choose a state</option>${STATES.map(s => `<option${A.state === s[0] ? ' selected' : ''}>${s[0]}</option>`).join('')}<option value="none"${A.state === 'none' ? ' selected' : ''}>Somewhere else</option></select>${err('state')}</div>`,
    check() { const e = {}; for (const n of people()) { const v = num(A['pay' + n]); if (v === null || Number.isNaN(v)) e['pay' + n] = 'Type an amount, or 0.'; else if (yearly(A['pay' + n], A['payUnit' + n]) > 5e6) e['pay' + n] = 'That\'s more than $5 million a year. Check the amount and how often.'; } if (!A.state) e.state = 'Choose a state. If you live outside the US, choose Somewhere else.'; return e; } },
  { q: 'What does a normal month cost you, rent or mortgage included?', help: 'Leave out income tax, health insurance and money you save. We handle those.',
    body: () => box('month', 'A normal month', { money: true, unit: 'a month' }) + `<details class="adder"><summary>Help me add it up</summary>${PARTS.map((t, i) => `<div class="field"><label for="part${i}">${t}</label><div class="inbox"><span aria-hidden="true">$</span><input id="part${i}" data-part="${i}" type="text" inputmode="numeric" autocomplete="off" data-money value="${esc(comma(A.parts[i]))}"></div></div>`).join('')}<p class="help" id="partsSum">The total goes in the box above.</p></details>`,
    check() { const v = num(A.month); return !(v > 0) ? { month: 'Type what a month costs you.' } : v > 150000 ? { month: 'That\'s a very large month. Check the amount.' } : {}; } },
  { q: 'How much of that is housing?', body: () => choices('home', 'Kind of housing', [['rent', 'Rent'], ['mortgage', 'Mortgage'], ['paid', 'Paid off'], ['none', 'I don\'t pay for housing']], true)
      + (A.home === 'rent' ? box('homeCost', 'Rent, a month', { money: true }) : A.home === 'mortgage' ? box('homeCost', 'The whole payment, a month', { money: true, help: 'With property tax and home insurance.' }) + box('homeEnd', 'Last payment: year', { help: 'Rough is fine. It\'s on your loan papers.' })
        : A.home === 'paid' ? box('homeCost', 'Property tax and home insurance, a month', { money: true, help: 'Not sure? Leave it empty and we\'ll use ' + usd(HOME_TAX) + '.' }) : ''),
    check() {
      if (!A.home) return { home: PICK }; const v = num(A.homeCost), e = {}; if (A.home === 'none' || (A.home === 'paid' && v === null)) return e;
      if (v === null || Number.isNaN(v)) e.homeCost = 'Type an amount.'; else if (v > num(A.month)) e.homeCost = 'That\'s more than the ' + usd(num(A.month)) + ' month you gave. Check one of them.';
      if (A.home === 'mortgage') { const y = num(A.homeEnd); if (!(y >= YEAR0 && y <= YEAR0 + 50) || y % 1) e.homeEnd = 'Type a year from ' + YEAR0 + ' to ' + (YEAR0 + 50) + '. If it\'s already paid, choose Paid off.'; } return e; } },
  { q: 'Will a pension pay you every month for life?', help: 'Common for teachers, military, police and government workers. A 401(k) isn\'t one.',
    body: () => pair(n => choices('pen' + n, n ? 'Your partner\'s pension' : 'Your pension', [['no', 'No'], ['yes', 'Yes'], ['unsure', 'Not sure']], true) + (A['pen' + n] !== 'yes' ? '' : box('penAmt' + n, 'How much, a month', { money: true, help: 'The amount when it starts, before tax.' }) + box('penFrom' + n, 'From age')
      + choices('penSS' + n, 'Does Social Security tax come out of ' + (n ? 'their' : 'your') + ' pay?', [['yes', 'Yes, or not sure'], ['no', 'No']]))),
    check() { const e = {}; for (const n of people()) { if (!A['pen' + n]) e['pen' + n] = PICK; else if (A['pen' + n] === 'yes') { if (!(num(A['penAmt' + n]) > 0)) e['penAmt' + n] = 'Type what it will pay.'; const f = num(A['penFrom' + n]); if (!(f >= 40 && f <= 90) || f % 1) e['penFrom' + n] = 'Type an age from 40 to 90.'; } } return e; } },
  { q: 'What have you saved for retirement so far?', help: 'Zero is a fine answer. Leave a box empty for zero.', body: () => pair(n => box('pre' + n, '401(k), 403(b), TSP or regular IRA', { money: true, help: n ? '' : 'Not sure which? Use this first box.' }) + box('roth' + n, 'Roth', { money: true }) + box('other' + n, 'Other savings', { money: true })),
    check() { const e = {}; for (const n of people()) for (const k of ['pre', 'roth', 'other']) if (Number.isNaN(num(A[k + n]))) e[k + n] = 'Type a number, or leave it empty.'; return e; } },
  { q: 'Are you adding to it?', skip: () => { const s = stopsOf(A); return !s.p1 && !s.p2; },
    body() { const s = stopsOf(A); return pair(n => !(n ? s.p2 : s.p1) ? '<p>No pay, so there\'s nothing to add here.</p>' : choices('add' + n, n ? 'Is your partner adding to savings?' : 'Are you adding to savings?', [['no', 'No'], ['yes', 'Yes']], true)
      + (A['add' + n] !== 'yes' ? '' : box('addAmt' + n, n ? 'They add' : 'You add', { decimal: true, after: unitPick('addUnit' + n, PCT_USD, 'Percent or dollars') }) + box('emp' + n, n ? 'Their employer adds' : 'My employer adds', { decimal: true, help: 'Leave it empty if nothing.', after: unitPick('empUnit' + n, PCT_USD, 'Percent or dollars') }))); },
    check() { const e = {}, s = stopsOf(A); for (const n of people()) { const pay = n ? s.p2 : s.p1; if (!pay) continue; if (!A['add' + n]) e['add' + n] = PICK; else if (A['add' + n] === 'yes') for (const [k, u] of [['addAmt', 'addUnit'], ['emp', 'empUnit']]) { const v = num(A[k + n]); if (Number.isNaN(v) || (k === 'addAmt' && v === null)) e[k + n] = 'Type an amount, or 0.'; else if ((A[u + n] === 'pct' ? v : v * 1200 / pay) > 100) e[k + n] = 'That\'s more than all the pay. Check the amount.'; } } return e; } },
  { q: 'Medicare starts at 65. Who covers your health insurance until then?', skip: () => { const s = stopsOf(A); return s.s1 >= 65 && (!both() || s.s2 >= 65); },
    body() { const s = stopsOf(A); return pair(n => (n ? s.s2 : s.s1) >= 65 ? '<p>Stops at 65 or later, so there\'s nothing to choose.</p>' : choices('health' + n, n ? 'Your partner\'s cover' : 'Your cover', [...(both() ? [['partner', n ? 'Your job' : 'Partner\'s job']] : []), ['employer', 'Past employer'], ['military', 'Military'], ['own', n ? 'They\'d buy their own' : 'I\'d buy my own'], ['unsure', 'Not sure']], true)) + '<p class="help">If you\'re not sure, we use the cost of buying your own.</p>'; },
    check() { const e = {}, s = stopsOf(A); if (s.s1 < 65 && !A.health) e.health = PICK; if (both() && s.s2 < 65 && !A.health2) e.health2 = PICK; return e; } }
];
const asked = i => i >= 1 && i < QUESTIONS.length && !(QUESTIONS[i].skip && QUESTIONS[i].skip());
const nextQ = i => { for (let k = i + 1; k < QUESTIONS.length; k++) if (asked(k)) return k; return null; };
const prevQ = i => { for (let k = i - 1; k > 0; k--) if (asked(k)) return k; return null; };
function questionPage(i) {
  const Q = QUESTIONS[i];
  return `${topBar('qback', 'Back', `<span class="where">${back ? '' : 'Question ' + i + (i < 10 ? ' of about 10' : '')}</span>`)}
    <form class="narrow ask${both() ? ' two' : ''}" data-q="${i}" novalidate><h1 tabindex="-1">${typeof Q.q === 'function' ? Q.q() : Q.q}</h1>${Q.help ? `<p class="lead">${Q.help}</p>` : ''}<div id="qbody">${Q.body()}</div><button class="main" type="submit">${back ? 'Save' : nextQ(i) === null ? 'Show my answer' : 'Next'}</button></form>`;
}

/* The result. On a phone the levers are a second view of it; on a laptop both show at once. */
const NO_CARRY = 'Cutting everyday spending can\'t fix this by itself. Start with when you stop, or housing.';
function resultPage() {
  const lev = screen === 'levers', ex = S.model.kind === 'example' && window.PEOPLE[S.model.who];
  return `<header class="bar"><span id="stopTitle" class="where strong"></span><button class="link" data-act="answers">Answers</button></header>
    <div class="result ${lev ? 'is-levers' : 'is-answer'}">
      <section class="answer" aria-label="Your answer"><div class="stay">
        ${ex ? `<p class="tag">Made-up example: ${ex.name}. ${ex.partner ? `Read it as ${ex.you}. Your partner is ${ex.partner}.` : `Read it as ${ex.you}.`}</p>` : ''}
        <h1 tabindex="-1" id="say"${lev ? '' : ' data-focus'}>Working out your answer.</h1><p id="lastTime" class="small"></p><div id="bars"></div>
        <details class="inside"><summary id="onTop">Health costs and tax come on top. What's in these?</summary><div id="inside"></div></details>
        <div id="dots">${dots(null)}</div><p id="count"></p><p id="countMore" class="small"></p><div id="couple"></div><p class="status" id="status"></p>
        <button class="main only-phone" data-act="levers" id="toLevers">Close the gap</button><button class="link uses" data-act="uses" id="uses">Check our estimates</button></div></section>
      <section class="levers" aria-label="Changes to try"><div class="pinned" id="pinned"></div>
        <button class="link only-phone" data-act="toanswer"><span aria-hidden="true">‹</span> The full answer</button><h2 tabindex="-1" id="levTitle"${lev ? ' data-focus' : ''}>Close the gap</h2>
        <div id="chips"></div><div id="leverList">${leverList(false)}</div>
        <button class="link row-link" data-act="more" aria-expanded="${more}" id="moreBtn">More things to try (7)</button><div id="moreList"${more ? '' : ' hidden'}>${leverList(true)}</div>
        <button class="second" data-act="mix" id="mixBtn">Find a mix that works</button><div id="mix"></div></section>
      <section class="rows" aria-label="More about this answer">
        <details class="row" id="row1"><summary id="row1Title">When money would run short</summary><div id="row1Body"></div></details>
        <details class="row" id="row2"><summary id="row2Title">Where the money would come from</summary><div id="row2Body"></div></details>
        <details class="row" id="row3"><summary id="row3Title">Check our estimates</summary><div id="row3Body"></div></details>
        <div class="end"${framed ? ' hidden' : ''}><h2>Keep it</h2><p>Browsers may clear what they store. A copy is safer.</p><button class="second" data-act="copy">Save a copy</button> <button class="second" data-act="print">Print one page</button></div>
        <button class="link row-link" data-act="numbers">All the numbers <span aria-hidden="true">›</span></button></section></div>`;
}
function leverList(isMore) {
  const b = base(), p = b.plan;
  const card = (key, title, inner, can) => `<div class="lever"><div class="lever-top"><h3 id="h-${key}">${title}</h3>${can ? `<button class="link block" data-act="block" data-id="${key}" aria-pressed="false">Not possible for me</button>` : ''}</div>${inner}</div>`;
  const control = l => {
    const whose = l.K && p.hasPartner ? (l.K === YOU ? 'You' : 'Your partner') : '', name = l.title + (whose ? ', ' + whose.toLowerCase() : ''), hint = `<p class="hint" id="hint-${l.id}"></p>`;
    if (l.pick) return `<div class="picks" role="group" aria-labelledby="h-${l.id}">${l.pick.map(([v, t]) => `<button data-act="pick" data-id="${l.id}" data-v="${v}" aria-pressed="false">${t}</button>`).join('')}</div>${hint}`;
    return `<div class="turn">${whose ? `<span class="whose">${whose}</span>` : ''}<button class="nudge" data-act="turn" data-id="${l.id}" data-by="-1" aria-label="Less. ${name}">−</button><output id="val-${l.id}"></output><button class="nudge" data-act="turn" data-id="${l.id}" data-by="1" aria-label="More. ${name}">+</button></div>${hint}`;
  };
  if (isMore) return LEVERS.filter(l => l.more).map(l => card(l.id, l.title, l.has(p, b) ? control(l) : `<p class="hint">${l.no}</p>`, l.has(p, b))).join('');
  return ['stop', 'live', 'save', 'ss', 'part'].map(g => { const ls = LEVERS.filter(l => l.group === g && l.has(p, b)); return card(g, g === 'part' ? '<span id="partTitle"></span>' : lever(g).title, ls.length ? ls.map(control).join('') : `<p class="hint">${lever(g).no || 'No Social Security is counted in this plan.'}</p>`, ls.length > 0); }).join('');
}

function paint() { if (screen === 'numbers') paintNumbers(); else if (S.model && (screen === 'answer' || screen === 'levers')) { paintAnswer(); paintLevers(); paintRows(); } }
function set(id, html) { const e = document.getElementById(id); if (e && e._html !== html) { e.innerHTML = html; e._html = html; } }
function paintAnswer() {
  const p = planNow(), r = S.now, st = S.start, live = S.working ? S.rough : r, moved = Object.keys(S.changes).length > 0, done = !S.working && !!r;
  set('stopTitle', stopTitle(p)); document.body.classList.toggle('working', S.working); $('.answer').setAttribute('aria-busy', String(S.working));
  set('status', S.working && r ? 'Still working on the exact figures.' : '');
  if (done) S.painted = { r, p }; else if (S.rough && !S.rough.only) S.painted = { r: S.rough, p };      // the bars wait for a gap that belongs to this plan
  const pt = S.painted, html = pt ? bars(pt.r, pt.p) + (pt.r.none ? `<p class="note">${NO_CARRY}</p>` : '') : ''; if (pt) set('bars', html);
  if (done) {
    const c = countWords(r, p), good = steady(r); set('say', headline(r)); set('dots', dots(r)); set('count', c.text); set('countMore', (moved ? 'It was ' + ofHundred(st) + ' before your changes. ' : '') + (c.extra || '')); if (S.left || !p.hasPartner) set('couple', coupleWords(p));
    set('toLevers', good ? 'See what you could do with it' : r.exact === 0 ? 'See what would help most' : 'Close the gap'); set('levTitle', good ? 'What you could do with it' : r.exact === 0 ? 'See what would help most' : 'Close the gap'); set('uses', usesLine());
  } else if (live) { set('dots', dots(live)); set('count', 'About ' + live.score + ' of 100 so far. Still working.'); set('countMore', ''); }
  const top = done && S.futures ? to50(onTop(p).health + onTop(p).tax) : 0; if (done && S.futures) set('onTop', top ? `Health costs and tax come on top: about ${usd(top)} a month at first. What's in these?` : 'Health costs and tax come on top. What\'s in these?');
  set('inside', insideWords(p)); set('lastTime', S.last && !moved ? 'Last time, in ' + S.last.when + ': ' + S.last.words : '');
  if (!pt || !live && !r) return;
  const s = shown(pt.r), was = shown(st || pt.r), wasText = !moved || !st || was.amount === null ? '' : 'was ' + usd(was.amount) + (was.steady === s.steady ? '' : was.steady ? ' to spare' : ' short');
  set('pinned', `<div class="pin"><b>${s.steady ? s.amount ? usd(s.amount) + ' a month to spare' : 'Steady, little to spare' : s.amount === null ? 'Short of steady' : 'Gap ' + usd(s.amount) + ' a month'}</b><span>${wasText}</span></div>${html}<div class="pin"><span><i class="dot"></i> ${S.working ? 'about ' : ''}${ofHundred(live || r)}</span><span>${S.working ? 'still working' : moved ? 'was ' + ofHundred(st) : ''}</span></div>`);
}
function onTop(p) {                                                      // by the month, that first year, in a middle future
  const f = S.futures, y = firstStop(p), home = p.housingType === 'rent' ? p.monthlyRent : p.propertyTax / 12 + (hasLoanAt(p, y) ? loanOf(p) / inTodays(p, p.currentAge + y) : 0);
  return { health: Math.max(0, f.income.spending[y] / 12 - p.spending / 12 - home), tax: f.income.incomeTax[y] / 12 };
}
function insideWords(p) {
  const f = S.futures, y = firstStop(p), h = to10(housingOf(p)), r = S.now, loan = loanOf(p) > 0, still = hasLoanAt(p, y), s = r && shown(r), t = [];
  t.push(`<p><b>In both amounts:</b> ${h ? `housing of ${usd(h)} a month${p.housingType === 'own' ? still ? ' (mortgage, property tax and insurance)' : ' (property tax and insurance)' : ''}` : 'no housing cost'}. The rest is everyday spending: ${usd(to10(liveOn(p)) - h)} in what you'd live on${s && s.amount !== null && !S.working ? `, ${usd(Math.max(0, to10(liveOn(p)) - h + (s.steady ? s.amount : -s.amount)))} in what your plan can carry` : ''}.</p>`);
  if (loan) t.push('<p>' + (still ? `The mortgage counts until you're ${p.mortgageLastAge}. After that your bills drop, and every future allows for it.` : 'Your mortgage ends before work stops, so it isn\'t in here.') + '</p>');
  if (f) {
    const { health, tax } = onTop(p);
    t.push(`<p><b>In neither, paid on top:</b> health insurance and doctor bills (${health > 5 ? 'about ' + usd(to10(health)) + ' a month' : 'none'} that year) and income tax (${tax > 5 ? 'about ' + usd(to10(tax)) + ' a month' : 'little or none'} in a middle future). Every future has to pay these too.</p>`);
  } else t.push('<p><b>In neither, paid on top:</b> health insurance, doctor bills and income tax. Every future has to pay these too.</p>');
  t.push(`<p><b>"Can carry"</b> is the most you could spend and still have every bill paid in ${S.model.line} of 100 futures. It isn't guaranteed. In the others money runs short. The ${S.model.line} is our line, not a law.</p><p>These amounts are for the first year after work stops, in today's money, like every amount here.</p>`);
  return t.join('');
}
function coupleWords(p) {
  const L = p.hasPartner && S.left; if (!L || !L.length) return '';
  const one = L.find(x => x.who === 'user'), two = L.find(x => x.who === 'spouse'), sameAge = L.every(x => x.age === L[0].age), at = sameAge ? ' at ' + L[0].age : '', parts = [];
  if (one) parts.push(`If it's you${sameAge ? '' : ' at ' + one.age}, your partner's bills are paid in ${count(one)} of 100 futures.`);
  if (two) parts.push(`If it's your partner${sameAge ? '' : ' at ' + two.age}, yours are paid in ${count(two)}${one ? '' : ' of 100 futures'}.`);
  const d = S.drop, you = d && d.who === 'user', pen = d ? `<p>${d.share === 0 ? `Mostly because ${you ? 'your pension stops with you' : 'your partner\'s pension stops with them'}.` : `Mostly because only ${d.share === 50 ? 'half' : d.share + '%'} of ${you ? 'your' : 'your partner\'s'} pension goes on.`} Ask what share ${you ? 'your partner' : 'you'} could keep.</p>` : '';
  const how = '<p class="small">This counts every year of the plan, before and after. The one left keeps the bigger Social Security check and spends 20% less on everyday things. Housing stays the same.</p>';
  if (low10(L, S.now)) return `<div class="couple"><p><b>If one of you dies${at}.</b> ${parts.join(' ')}</p>${pen}<details class="inside"><summary>How we counted this</summary>${how}</details></div>`;
  return `<details class="inside"><summary>${L.every(x => Math.abs(x.score - S.now.score) < 10) ? 'About the same' : 'No worse'} if one of you dies${at}</summary><p>${parts.join(' ')}</p>${how}</details>`;
}

// The list of changes sits above the levers. When it grows, scroll by the same amount, so the button under a thumb stays there.
let pressed = null;
function keepPlace(draw) {
  const e = pressed && pressed.isConnected && pressed.closest('.lever') ? pressed : null, y = e && e.getBoundingClientRect().top; draw();
  const d = e ? e.getBoundingClientRect().top - y : 0; if (d) window.scrollBy(0, d);
}
function paintLevers() {
  if (!$('#leverList')) return; const b = base(), p = planNow(), good = steady(S.now); set('partTitle', 'Part-time work after ' + p.retireAge);
  for (const l of LEVERS) {
    const hint = document.getElementById('hint-' + l.id); if (!hint) continue;
    const off = !!S.model.blocked[blockKey(l)], v = nowOf(l), card = hint.closest('.lever'), bb = $('.block', card), why = l.id in S.changes ? l.why(v, b, p) + ' ' : ''; let t;
    card.classList.toggle('off', off); bb.setAttribute('aria-pressed', String(off)); bb.textContent = off ? 'Possible after all' : 'Not possible for me';
    if (l.pick) {
      $$('[data-v]', card).forEach(x => { x.setAttribute('aria-pressed', String(x.dataset.v === v || (x.dataset.v === 'own' && (v === 'unsure' || v === 'job')))); x.setAttribute('aria-disabled', String(off)); });
      t = off ? '' : why || (l.id === 'cuts' ? 'A way to spend a little less only when markets are bad.' : 'Pick what would cover you.');
    } else {
      set('val-' + l.id, l.show(v, p)); $$('.nudge', card).forEach(x => { if (x.dataset.id === l.id) x.setAttribute('aria-disabled', String(off || nextStep(l, Number(x.dataset.by)) === null)); });
      const dir = leverDir(l), nv = nextStep(l, dir), h = S.hints[l.id];
      if (l.id === 'live') t = why + (!S.now ? '' : S.now.none ? 'Spending less can\'t fix this by itself.' : good ? 'Each $100 more uses $100 of what you can spare.' : nv === null ? 'That\'s as low as this goes.' : 'Each $100 less closes $100.');
      else t = why + (nv === null ? l.end || 'That\'s as far as this goes.' : h && !S.working ? cap(l.ahead(dir, nv, v)) + ' ' + effect(h) + '.' : 'Working out the next step.');
    }
    set('hint-' + l.id, off ? 'We\'ll leave this alone.' : t);
  }
  const on = LEVERS.filter(l => l.id in S.changes);
  keepPlace(() => set('chips', S.said ? `<p class="status">${S.said}</p>` : !on.length && !S.undo.length ? '<p class="status">Nothing changed yet. Tap − or + and watch the gap.</p>' : `<div class="chips">${on.length ? `<p id="trying">Trying:</p><ul aria-labelledby="trying">${on.map(l => { const t = esc(l.chip(S.changes[l.id], p)); return `<li><button class="chip" data-act="chip" data-id="${l.id}" aria-expanded="${!!S.chip && S.chip.id === l.id}">${t}</button><button class="chip-x" data-act="unchip" data-id="${l.id}" aria-label="Remove: ${t}">✕</button></li>`; }).join('')}</ul>` : ''}
    ${S.chip ? `<p role="status">${S.chip.text}</p>` : ''}<div class="acts">${S.undo.length ? '<button class="link" data-act="undo">Undo</button>' : ''}${on.length ? '<button class="link" data-act="reset">Back to my plan</button><button class="second" data-act="keep">Keep this plan</button>' : ''}</div></div>`));
  $('#mixBtn').hidden = !S.now || steady(S.start || S.now); paintMix();
}

function paintRows() {
  if (!$('#row1')) return; const p = planNow(), f = S.working ? null : S.futures, t = S.working ? null : S.table;
  if (!f) { if (!S.now) set('row1Body', '<p>Still working.</p>'); }
  else if (!f.someBillUnpaid) { set('row1Title', 'Money didn\'t run short in any future we tried.'); set('row1Body', '<p>Every bill was paid in all 5,000. Life can still do something we didn\'t try.</p>'); }
  else {
    const u = f.runsShort, from = p.currentAge + firstStop(p), to = endAge(p), max = Math.max(...Object.values(u.ages)), bad = 100 - Math.floor(100 * f.everyBillPaid / f.n), tenth = u.p10 === u.p90 ? '' : ` In 1 of 10 of those, it's at ${u.p10} or sooner. In 1 of 10, it's at ${u.p90} or later.`; let strip = '';
    for (let a = from; a < to; a++) strip += `<i style="height:${u.ages[a] ? Math.max(6, 100 * u.ages[a] / max).toFixed(0) : 0}%"></i>`;
    set('row1Title', `If money runs short, it's usually around ${u.median}.`);
    set('row1Body', `<div class="strip" role="img" aria-label="When bills first go unpaid, from ${from} to ${to}. The middle is ${u.median}.">${strip}</div><div class="strip-ages" aria-hidden="true"><span>${from}</span><span>${to}</span></div><p class="small">Taller means more futures where a bill first goes unpaid at that age.${p.hasPartner ? ' All ages here are yours, not your partner\'s.' : ''}</p>
      <p>${f.someBillUnpaid === f.n ? 'Money runs short in every future we tried.' : `Money runs short in ${100 * f.someBillUnpaid / f.n < 1 ? 'fewer than 1' : bad} of 100 futures.`}${tenth}</p>
      <p>Once it starts, some bills go unpaid for about ${plural(u.yearsShort, 'year')}. ${cap(shareOf(u.billsStillPaid, 'the bills'))} still get paid in those years.</p>`);
  }
  if (t) {
    const rows = middleYears(t, p), first = rows[0].age, last = rows[rows.length - 1].age, want = Math.max(70, p.ssBenefit > 0 ? p.ssClaimAge : 0, p.hasPartner && p.spouseSS > 0 ? p.spouseClaimAge + p.currentAge - p.spouseAge : 0), y = rows[clamp(want, first, last) - first], inn = y.ss + y.pension + y.pay + y.savings;
    set('row2Title', y.ss > 0 ? `At ${y.age}, ${shareOf(y.ss / inn, 'your income')} is Social Security.` : `At ${y.age}, about ${usd(to50(inn))} a month comes in.`);
    incomeBlock('row2Body', rows, y.age, `<p class="small">This follows one future, the middle one of the 5,000. By the month, in today's money.${p.hasPartner && p.spouseRetireAge - p.spouseAge < p.retireAge - p.currentAge ? ' It starts when you stop. All the numbers has the years when only your partner has stopped.' : ''}</p>`);
  } else if (!$('#incomeAge')) set('row2Body', '<p>Still working.</p>');
  const n = t ? estimates(p).length : 0, list = S.swings; if (t) set('row3Title', n ? 'Check our ' + plural(n, 'estimate') + '.' : 'None of our estimates are left to check.');
  if ($('#row3Body').contains(document.activeElement)) return;
  if (!list) { if (!$('#row3Body .ests')) set('row3Body', '<p>Working out which ones matter most.</p>'); return; }
  set('row3Body', `${list.length ? `<p>${list.length > 3 ? 'The three that could move your answer most come first.' : 'The one that could move your answer most comes first.'} A better figure from you replaces ours.</p>` : ''}<ul class="ests">${list.map(estimateItem).join('')}</ul>
    <p><b>We also assumed:</b> spending stays the same after work stops, the plan runs to ${p.endAge}, a pension has no yearly raise, and markets and prices behave as listed in <button class="link inline" data-act="numbers">All the numbers</button>.</p>`);
}
const estimateItem = e => `<li><p><b>${e.title}</b> ${e.tip}</p><p>${e.when}, ${gapSentence(e.result)}.</p><form class="fix" data-fix="${e.id}" novalidate><label for="fix-${e.id}">${e.field.label}</label><div class="inbox">${e.field.percent ? '' : '<span aria-hidden="true">$</span>'}<input id="fix-${e.id}" type="text" inputmode="decimal" autocomplete="off" aria-describedby="fix-${e.id}Err">${e.field.percent ? '<span class="unit">%</span>' : ''}<button class="second" type="submit">Use it</button></div>${err('fix-' + e.id)}</form></li>`;

/* Charts, each with an age slider and a sentence that rewrites itself */
const scrub = (id, lo, hi, v) => `<div class="chart-box" id="${id}Chart"></div><label class="scrub"><span>Age <b id="${id}Now">${v}</b></span><input type="range" id="${id}Age" min="${lo}" max="${hi}" step="1" value="${v}"></label><p class="reads" id="${id}Say"></p>`;
const fits = (id, lo, hi) => { const e = document.getElementById(id + 'Age'); return e && Number(e.min) === lo && Number(e.max) === hi; };
function incomeBlock(where, rows, age, note) {
  const lo = rows[0].age, hi = rows[rows.length - 1].age; if (pickIncome === null || pickIncome < lo || pickIncome > hi) pickIncome = age;
  if (!fits('income', lo, hi)) set(where, legend + scrub('income', lo, hi, pickIncome) + note); drawIncome();
}
const chartWidth = id => clamp(Math.floor(document.getElementById(id).clientWidth || 340), 260, 900);
function drawIncome() {
  if (!S.table || !$('#incomeChart')) return; const rows = middleYears(S.table, planNow()), i = clamp(pickIncome - rows[0].age, 0, rows.length - 1), t = incomeSentence(rows[i]);
  set('incomeChart', incomeChart(rows, i, chartWidth('incomeChart'))); set('incomeSay', t); set('incomeNow', String(rows[i].age)); $('#incomeAge').setAttribute('aria-valuetext', t);
}
function drawSavings() {
  const f = S.futures; if (!f || !$('#savingsChart')) return; const i = clamp(pickSavings - f.ages[0], 0, f.ages.length - 1), b = f.balances[i], v = x => x < 500 ? 'nothing' : usd(Math.round(x / 1000) * 1000);
  const t = `At the end of the year you're ${f.ages[i]}: ${v(b.middle)} left in the middle, ${v(b.low)} at the low end, ${v(b.high)} at the high end.`; set('savingsChart', savingsChart(f, i, chartWidth('savingsChart'))); set('savingsSay', t); set('savingsNow', String(f.ages[i])); $('#savingsAge').setAttribute('aria-valuetext', t);
}

/* Find a mix: two ladders of ever larger changes. Take the smallest rung that reaches steady, then drop what isn't needed. */
async function findMix() {
  const g = ++gen, alive = () => g === gen, b = base(), P = b.plan, line = S.model.line, E = P.spending / 12, start = S.start; S.mix = { busy: true }; paintLevers();
  const can = id => { const l = lever(id); return l.has(P, b) && !S.model.blocked[blockKey(l)]; }, fit = (id, v) => clamp(v, lever(id).min(P), lever(id).max(P)), test = (c, n) => scoreOf(withChanges(c), n, 0, alive).then(r => r.exact);
  const K = payer(P), saveMost = K ? Math.floor(P[K.pay] / 12 * 0.15 / 200) * 200 : 0, cut = d => Math.min(d, Math.floor(E * 0.2 / 50) * 50);
  const LADDERS = { small: { stop: [1, 1, 2, 2, 3, 3, 4, 5], live: [100, 200, 300, 400, 500, 700, 900, 1200], save: [0, 200, 200, 200, 400, 400, 400, 600], ss: [0, 0, 1, 1, 2, 2, 3, 3], part: [0, 0, 0, 500, 500, 1000, 1000, 1500] },
    keep: { live: [100, 200, 300, 400, 600, 800, 1000, 1500], save: [200, 200, 400, 400, 400, 600, 600, 600], ss: [0, 1, 1, 2, 2, 3, 3, 3], part: [0, 500, 500, 1000, 1000, 1500, 1500, 2000] } };
  const rung = (w, k) => { const c = {}, put = (id, v) => { if (can(id) && !same(v = fit(id, v), lever(id).get(P))) c[id] = v; };
    if (w.stop) { put('stop', P.retireAge + w.stop[k]); put('stop2', P.spouseRetireAge + w.stop[k]); } put('live', E - cut(w.live[k])); put('save', Math.min(saveMost, w.save[k])); put('ss', P.ssClaimAge + w.ss[k]); put('ss2', P.spouseClaimAge + w.ss[k]); put('part', Math.max(lever('part').get(P), w.part[k])); return c; };
  async function climb(w) {
    const rungs = w.live.map((x, k) => rung(w, k)), top = rungs.length - 1, rough = await Promise.all(rungs.map(c => test(c, QUICK))); let k = rough.findIndex(x => x >= line - 1); if (k < 0) k = top;
    let x = await test(rungs[k], FULL); while (x < line && k < top) x = await test(rungs[++k], FULL);
    while (x >= line && k > 0) { const y = await test(rungs[k - 1], FULL); if (y < line) break; k--; x = y; }
    let c = rungs[k]; if (x < line) return { changes: c, exact: x };
    for (const id of ['part', 'ss2', 'ss', 'save']) if (id in c && Object.keys(c).length > 2) { const d = { ...c }; delete d[id]; const y = await test(d, FULL); if (y >= line) { c = d; x = y; } }
    while ('live' in c && c.live + 50 < E) { const d = { ...c, live: c.live + 50 }, y = await test(d, FULL); if (y < line) break; c = d; x = y; }
    return { changes: c, exact: x, ok: true };
  }
  const single = async (id, vs) => { if (!can(id)) return null; vs = [...new Set(vs.map(v => fit(id, v)))].filter(v => !same(v, lever(id).get(P))); const xs = await Promise.all(vs.map(v => test({ [id]: v }, FULL))), i = xs.findIndex(x => x >= line); return i < 0 ? null : lever(id).chip(vs[i], withChanges({ [id]: vs[i] })); };
  const years = a => [1, 2, 3, 4, 5].map(n => a + n);
  try {
    const [a, z, ...ones] = await Promise.all([can('stop') || can('stop2') ? climb(LADDERS.small) : null, climb(LADDERS.keep), single('stop', years(P.retireAge)), single('stop2', years(P.spouseRetireAge)),
      can('live') && !start.none && gapUp(start) <= E * 0.2 ? lever('live').chip(E - gapUp(start), P) : null, single('ss', [70]), single('ss2', [70]), single('part', [500, 1000, 1500, 2000]), single('save', [200, 400, 600].filter(x => x <= saveMost))]);
    if (!alive()) return;
    const cards = [a && { ...a, title: 'Small steps' }, { ...z, title: P.hasPartner ? 'Stop when you planned' : 'Stop at ' + P.retireAge + ' as planned' }].filter((x, i, l) => x && Object.keys(x.changes).length && !(i && l[0] && JSON.stringify(l[0].changes) === JSON.stringify(x.changes)));
    const mix = { ones: ones.filter(Boolean), cards: cards.filter(c => c.ok), start };
    if (!mix.cards.length && cards.length) { for (const c of cards) c.result = await solve(withChanges(c.changes), line, { rank: 0, alive }); if (!alive()) return; mix.best = cards.sort((x, y) => y.exact - x.exact || (x.result.none ? 1e9 : x.result.gap) - (y.result.none ? 1e9 : y.result.gap))[0]; }
    S.mix = mix; recalc(); announce('The search is done. ' + (mix.cards.length ? plural(mix.cards.length, 'mix', 'mixes') + ' found.' : 'No mix reaches steady.')); const h = $('#mix h2'); if (h) h.focus({ preventScroll: true });
  } catch (e) { quiet(e); }
}
function lifeIncome(p) {
  const two = p.hasPartner, ss = (p.ssBenefit + (two ? p.spouseSS : 0)) / 12, pen = (p.pension + (two ? p.spousePension : 0)) / 12, a = [];
  if (ss > 1) a.push('Social Security (about ' + usd(to50(ss)) + ' a month from 67)'); if (pen > 1) a.push((a.length ? 'a' : 'A') + ' pension (' + usd(to10(pen)) + ' a month)'); return a.length ? listWords(a) + (a.length > 1 ? ' keep' : ' keeps') + ' coming for life.' : '';
}
function paintMix() {
  const m = S.mix; if (!m) return set('mix', ''); if (m.busy) return set('mix', '<p class="status">Trying mixes. This takes a few seconds.</p>');
  const card = (c, i) => { const p = withChanges(c.changes); return `<li><h3>${c.title}</h3><p>${LEVERS.filter(l => l.id in c.changes).map(l => esc(l.chip(c.changes[l.id], p))).join(' · ')}</p><div class="pin"><b>${ofHundred({ exact: c.exact, score: Math.floor(c.exact) })}</b><button class="second" data-act="try" data-i="${i}" aria-label="Try this: ${c.title}">Try this</button></div></li>`; }, from = '<p class="small">Each starts from your plan, without the changes you\'re trying now.</p>';
  if (m.cards.length) return set('mix', `<h2 tabindex="-1">${m.ones.length ? 'One change alone would do it.' : 'No single change gets you to steady.'}</h2><p>${m.ones.length ? 'Any one of these: ' + esc(m.ones.join('; ')) + '. Or mix smaller ones:' : m.cards.length > 1 ? 'These mixes do:' : 'This mix does:'}</p><ul class="mixes">${m.cards.map(card).join('')}</ul>${from}`);
  if (!m.best) return set('mix', '<p>There\'s nothing left to try. Make at least one change possible again.</p>');
  const r = m.best.result, top = S.swings && S.swings[0], life = lifeIncome(base().plan), gap = r.none ? '' : m.start.none ? ', and cutting everyday spending can then help' : ', and the gap falls from ' + usd(gapUp(m.start)) + ' to ' + usd(gapUp(r));
  set('mix', `<h2 tabindex="-1">Nothing we tried gets all the way.</h2><p>This gets closest: ${count(m.start) === count(r) ? 'still ' + count(r) : count(m.start) + ' to ' + count(r)} of 100${gap}.</p><ul class="mixes">${card(m.best, 'best')}</ul>${from}${life ? `<p>${life}</p>` : ''}${top ? `<p>The estimate most worth checking: ${top.title.split(':')[0].replace(/^(Your|Health|Property|State)/, x => x.toLowerCase())}.</p>` : ''}`);
}

/* Answers, and coming back */
const PLANS = { own: 'buying your own', partner: 'a partner\'s job', job: 'a job, then buying your own', retiree: 'a past employer', military: 'military', unsure: 'not sure (priced as buying your own)' };
const allSavings = p => p.userPreTax + p.userRoth + p.taxable + (p.hasPartner ? p.spousePreTax + p.spouseRoth : 0);
function answersPage() {
  const m = S.model, p = base().plan, two = p.hasPartner, a = m.answers, pay = K => usd(p[K.pay]) + ' a year', pen = K => p[K.pension] ? usd(p[K.pension] / 12) + ' a month from ' + p[K.from] : 'none', add = K => p[K.rate] || p[K.emp] ? pct(p[K.rate]) + ' of pay' + (p[K.emp] ? ', and ' + pct(p[K.emp]) + ' from work' : '') : 'nothing', cover = (K, k) => p[K.stop] < 65 ? PLANS[p[k]] : 'works to 65';
  const each = (x, y) => two ? 'You: ' + x + '. Your partner: ' + y + '.' : cap(x), of = f => each(f(YOU), f(PARTNER)); if (a) A = a;
  const home = p.housingType === 'rent' ? p.monthlyRent ? usd(p.monthlyRent) + ' rent' : 'None' : p.mortgagePayment ? usd(p.mortgagePayment) + ' mortgage until ' + (YEAR0 + p.mortgageLastAge - p.currentAge) + (p.paymentIncludes === 'yes' ? '' : ', and ' + usd(p.propertyTax / 12) + ' property tax and insurance') : usd(p.propertyTax / 12) + ' property tax and insurance';
  const rows = [[1, 'Who is this plan for?', two ? 'Me and my partner' : 'Just me'], [2, 'How old are you?', of(K => String(p[K.age]))], [3, 'When would you like to stop working?', of(K => 'at ' + p[K.stop])], [4, 'What are you paid before tax?', of(pay) + (a ? (two ? ' ' : '. ') + (a.state === 'none' ? 'Outside the US' : a.state) : '')],
    [5, 'What does a normal month cost you?', (a ? usd(num(a.month)) + ' today. ' : '') + usd(to10(liveOn(p))) + ' in the first year after work stops'], [6, 'How much of that is housing?', home], [7, 'Will a pension pay you every month for life?', of(pen)],
    [8, 'What have you saved for retirement so far?', usd(allSavings(p)) + ' in all'], [9, 'Are you adding to it?', of(add)], [10, 'Who covers your health insurance until 65?', each(cover(YOU, 'healthPlan'), cover(PARTNER, 'spouseHealthPlan'))]];
  return `${topBar('result', 'Back to my answer')}<div class="narrow read"><h1 tabindex="-1">Answers</h1>${a ? '' : '<p>This is a made-up example. You can change any figure in <button class="link inline" data-act="numbers">All the numbers</button>.</p>'}
    <dl class="answers">${rows.map(([i, q, v]) => `<div><dt>${q}</dt><dd>${esc(v)}</dd>${a && asked(i) ? `<button class="link" data-act="editq" data-i="${i}" aria-label="Change: ${q}">Change</button>` : ''}</div>`).join('')}</dl>
    ${m.earlier ? `<section class="card"><h2>Your earlier plan</h2><p>${esc(m.earlier.words)}</p><button class="second" data-act="earlier">Go back to it</button></section>` : ''}
    <section class="card"><h2>Start again</h2><p>${a ? 'This clears your answers from this browser.' : 'Put in your own numbers. It takes about 3 minutes.'}</p><button class="second" data-act="fresh">${a ? 'Clear and start again' : 'Start my own plan'}</button></section></div>`;
}
function welcomePage() {
  const k = shelf.get(), p = baseOf(k.model).plan, f = (id, label, v, unit) => `<div class="field"><label for="${id}">${label}</label><div class="inbox"><span aria-hidden="true">$</span><input id="${id}" type="text" inputmode="numeric" data-money autocomplete="off" value="${comma(whole(v))}" aria-describedby="${id}Err">${unit ? `<span class="unit">${unit}</span>` : ''}</div>${err(id)}</div>`;
  return `${topBar('home', 'Back')}<form class="narrow ask" data-welcome novalidate><h1 tabindex="-1">Welcome back. You last looked in ${monthYear(k.seen)}. What's changed?</h1><p class="lead">If nothing has, leave these as they are.</p>
    ${f('wSave', 'All your retirement savings', allSavings(p))}${f('wPay', p.hasPartner ? 'Your pay before tax' : 'Pay before tax', p.salary, 'a year')}${p.hasPartner ? f('wPay2', 'Your partner\'s pay before tax', p.spouseSalary, 'a year') : ''}${f('wMonth', 'What a normal month costs, housing included', num(k.model.answers.month), 'a month')}<button class="main" type="submit">Show my answer</button></form>`;
}

/* All the numbers. A setting: where it sits, its keys, who it's from, how to read it (v), show it, and turn a typed value into plan keys. */
const dollars = k => ({ v: p => p[k], show: p => usd(p[k]), patch: x => ({ [k]: x }) });
const monthly = k => ({ v: p => p[k] / 12, show: p => usd(p[k] / 12) + ' a month', patch: x => ({ [k]: x * 12 }) });
const perMonth = k => ({ v: p => p[k], show: p => usd(p[k]) + ' a month', patch: x => ({ [k]: x }) });
const percent = max => k => ({ v: p => p[k], show: p => pct(p[k]), patch: x => ({ [k]: x }), max, plain: true, unit: '%' });
const ageBox = (lo, hi) => k => ({ v: p => p[k], show: p => String(p[k]), patch: x => ({ [k]: x }), min: lo, max: hi, int: true, plain: true });
const yesNo = k => ({ v: p => p[k] ? 'yes' : 'no', show: p => p[k] ? 'Yes' : 'No', patch: x => ({ [k]: x === 'yes' }), options: [['no', 'No'], ['yes', 'Yes']] });
function settings(p) {
  const two = p.hasPartner, own = p.housingType === 'own', avg = S.table && S.table.params, OUR = 'Our estimate', TYPICAL = 'Typical cost', LAW = 'Current law', YOURS = 'You', out = [];
  const add = (group, name, key, kind, src) => out.push({ id: key, group, name, src, ...kind }), each = (group, name, k, kind, src, when) => { for (const K of two ? [YOU, PARTNER] : [YOU]) if (!when || when(K)) add(group, (two ? K === YOU ? 'You: ' : 'Your partner: ' : '') + name, K[k] || k(K), kind(K[k] || k(K), K), src); };
  const K2 = (a, b) => K => K === YOU ? a : b;
  add('Our line', 'Steady means at least this many of 100', 'line', { line: true, v: () => S.model.line, show: () => S.model.line + ' of 100', patch: () => ({}), int: true, plain: true, min: 50, max: 99 }, OUR);
  each('Ages', 'stop working at', 'stop', (k, K) => ageBox(p[K.age] + 1, 80)(k), YOURS); add('Ages', 'Plan runs to age', 'endAge', ageBox(Math.max(p.retireAge + 1, 75), 105)('endAge'), OUR);
  add('Spending', 'Everyday spending', 'spending', monthly('spending'), YOURS);
  if (own) { if (p.mortgagePayment > 0) { add('Spending', 'Mortgage payment', 'mortgagePayment', perMonth('mortgagePayment'), YOURS); add('Spending', 'Your age at the last payment', 'mortgageLastAge', ageBox(p.currentAge, 110)('mortgageLastAge'), YOURS); } add('Spending', 'Property tax and home insurance', 'propertyTax', monthly('propertyTax'), YOURS); } else add('Spending', 'Rent', 'monthlyRent', perMonth('monthlyRent'), YOURS);
  add('Spending', 'Leave to family', 'legacyGoal', { v: q => q.legacyGoal / inTodays(q, endAge(q)), show: q => usd(q.legacyGoal / inTodays(q, endAge(q))), patch: x => ({ legacyGoal: x * inTodays(p, endAge(p)) }) }, OUR); add('Spending', 'Cut back after bad years', 'enableGuardrails', yesNo('enableGuardrails'), OUR);
  each('Pay and saving', 'pay before tax, a year', 'pay', k => ({ ...dollars(k), max: 5e6, patch: x => ({ [k]: x, [k === 'salary' ? 'priorYearWages' : 'spousePriorYearWages']: x }) }), YOURS); each('Pay and saving', 'share of pay saved', 'rate', percent(100), YOURS); each('Pay and saving', 'employer adds, share of pay', 'emp', percent(100), YOURS); each('Pay and saving', 'raise each year', K2('salaryGrowth', 'spouseSalaryGrowth'), percent(10), OUR);
  each('Savings today', '401(k), 403(b), TSP or IRA', 'pre', dollars, YOURS); each('Savings today', 'Roth', 'roth', dollars, YOURS); add('Savings today', 'Other savings', 'taxable', dollars('taxable'), YOURS);
  each('Social Security', 'a month at 67', 'ss', monthly, OUR); each('Social Security', 'start at', 'claim', ageBox(62, 70), OUR); each('Social Security', 'pay is taxed for Social Security', 'noSS', k => ({ v: q => q[k] ? 'no' : 'yes', show: q => q[k] ? 'No' : 'Yes', patch: x => ({ [k]: x === 'no' }), options: [['yes', 'Yes'], ['no', 'No']] }), LAW);
  each('Pension', 'a month when it starts', 'pension', monthly, YOURS); each('Pension', 'starts at', 'from', ageBox(40, 100), YOURS); each('Pension', 'rises with prices', K2('enablePensionCOLA', 'enableSpousePensionCOLA'), yesNo, OUR);
  if (two) each('Pension', 'share that goes on to the one left', 'left', k => ({ ...percent(100)(k), v: q => q[k] === null ? 50 : q[k], show: q => pct(q[k] === null ? 50 : q[k]) }), OUR);
  const health = f => k => ({ v: q => (q[k] === null ? avg ? avg[f] : 0 : q[k]) / 12, show: q => q[k] !== null ? usd(to10(q[k] / 12)) + ' a month' : avg ? usd(to10(avg[f] / 12)) + ' a month' + (two ? ' on average' : '') : 'Working', patch: x => ({ [k]: x * 12 }), max: 5000 });
  each('Health costs', 'before 65', K2('healthBefore', 'spouseHealthBefore'), health('healthcare'), TYPICAL, K => p[K.stop] < 65); each('Health costs', 'from 65', K2('healthFrom65', 'spouseHealthFrom65'), health('healthcare65'), TYPICAL);
  for (const [g, n, k, max, src] of [['Health costs', 'Health costs rise each year', 'healthcareInflation', 30, OUR], ['Markets and prices', 'Prices rise each year', 'inflation', 15, OUR], ['Markets and prices', 'Stocks return each year, on average', 'stockReturn', 20, OUR], ['Markets and prices', 'Bonds return each year, on average', 'bondReturn', 20, OUR],
    ['Markets and prices', 'How much stocks swing', 'stockVol', 60, OUR], ['Markets and prices', 'How much bonds swing', 'bondVol', 40, OUR], ['Markets and prices', 'Share in stocks today', 'stockAllocation', 100, OUR], ['Markets and prices', 'Share in stocks at the end', 'glidePathEndStock', 100, OUR],
    ['Tax', 'State income tax rate', 'stateTaxRate', 20, OUR], ['Tax', 'Federal tax brackets rise each year', 'bracketGrowth', 20, LAW], ['Tax', 'Share of other savings that is growth', 'taxableGainRatio', 100, OUR]]) add(g, n, k, percent(max)(k), src);
  return out;
}
const isMine = s => s.line ? S.model.line !== 90 : s.id in S.model.edits;
function sourceOf(s) {
  const m = S.model; if (isMine(s)) return 'You'; if (m.kind === 'example') return s.id in window.PEOPLE[m.who].plan ? 'Example' : s.src === 'You' ? 'Not set' : s.src;
  return s.src === 'You' && base().src[s.id] === 'est' ? 'Our estimate' : s.src;
}
function numbersPage() {
  const views = [['middle', 'Middle: half do better'], ['rough', 'Rough: 9 in 10 do better'], ['strong', 'Strong: 1 in 10 does better'], ['average', 'Calm: the same return every year']];
  return `${topBar('result', 'Back to my answer')}<div class="numbers"><div class="num-top"><h1 tabindex="-1">All the numbers</h1><p id="numNow"></p></div>
    <section class="settings" aria-labelledby="setH"><h2 id="setH">Every setting</h2><p class="small">All in today's money, except a mortgage payment and a pension. Those stay the same number for good.</p><div class="field"><label for="find">Search the settings</label><div class="inbox"><input id="find" type="text" autocomplete="off" value="${esc(find)}"></div></div><p id="setChanged"></p><div id="setList"></div></section>
    <section class="pictures" aria-label="Charts and table"><div class="panel"><h2>Income against bills</h2><div id="numIncome"><p>Still working.</p></div></div><div class="panel"><h2>Savings left</h2><div id="numSavings"><p>Still working.</p></div></div>
      <div class="panel"><h2>Year by year</h2><div class="tab-top"><div class="field"><label for="view">Which future</label><select id="view" class="wide">${views.map(([v, t]) => `<option value="${v}"${view === v ? ' selected' : ''}>${t}</option>`).join('')}</select></div><button class="second"${framed ? " hidden" : ""} data-act="csv">Download for a spreadsheet</button></div><div id="table"><p>Still working.</p></div></div></section>
    <section class="how read"><h2>How it works</h2><p>We take your plan through 5,000 made-up market futures. Each one draws a stock and a bond return for every year. Prices, pay, health costs and tax rules follow fixed paths.</p><p>From the year the first person stops work, each year adds up everyday spending, housing, health costs and tax. Social Security, pensions and any pay come first. Savings pay the rest. If any year falls more than $1 short, that future counts as running short, even if it recovers.</p>
      <p>"Can carry" is found by trying amounts. The final figure is checked on all 5,000 futures: that amount passes the line, and $10 a month more doesn't. We then round the gap up to the next $50, so what you see is on the careful side.</p>
      <p>Before anyone stops, we assume pay covers your life. Once one of two has stopped, the other's pay goes to the bills, and any left over isn't saved.</p><button class="link inline" data-act="limits">What this can't tell you</button></section></div>`;
}
function paintNumbers() {
  if (!$('#setList')) return; const p = planNow(), r = S.now, n = editCount(), ready = !S.working;
  set('numNow', S.working || !r ? 'Still working.' : short(r) + (Object.keys(S.changes).length ? ' This includes the changes you\'re trying.' : '')); paintSettings();
  set('setChanged', n ? `${plural(n, 'setting')} of your own. <button class="link inline" data-act="clearedits">Put ${n === 1 ? 'it' : 'them all'} back</button>` : '');
  if (ready && S.table) { incomeBlock('numIncome', middleYears(S.table, p), 70, '<p class="small">By the month, in today\'s money, from when you stop. This is one future, the middle one of the 5,000.</p>'); paintTable(); }
  if (ready && S.futures) {
    const f = S.futures, lo = f.ages[0], hi = f.ages[f.ages.length - 1]; if (pickSavings === null || pickSavings < lo || pickSavings > hi) pickSavings = clamp(p.retireAge, lo, hi);
    if (!fits('savings', lo, hi)) set('numSavings', '<ul class="legend"><li><i class="key k-mid"></i>Middle</li><li><i class="key k-band"></i>Low to high</li></ul>' + scrub('savings', lo, hi, pickSavings) + '<p class="small">In today\'s money. At each age, 1 in 10 futures is below the low line and 1 in 10 is above the high line.</p>'); drawSavings();
  }
}
function paintSettings() {
  if (editing && $('#setForm')) return;                                  // don't pull a box out from under someone typing
  const p = base().plan, q = find.trim().toLowerCase(), list = settings(p).filter(s => !q || (s.group + ' ' + s.name + ' ' + sourceOf(s)).toLowerCase().includes(q)); let group = null, html = '';
  for (const s of list) {
    if (s.group !== group) { html += (group ? '</ul>' : '') + `<h3>${s.group}</h3><ul class="set">`; group = s.group; }
    html += `<li>${editing === s.id ? editForm(s, p) : `<div class="set-row"><span class="set-name">${cap(s.name)}</span><b>${s.show(p)}</b><span class="src">${sourceOf(s)}</span><button class="link" data-act="edit" data-id="${s.id}" aria-label="Edit: ${cap(s.name)}">Edit</button></div>`}</li>`;
  }
  set('setList', html ? html + '</ul>' : '<p>No setting has those words.</p>');
}
function editForm(s, p) {
  const v = s.v(p), input = s.options ? `<select id="setBox">${s.options.map(([o, t]) => `<option value="${o}"${o === v ? ' selected' : ''}>${t}</option>`).join('')}</select>`
    : `${s.plain ? '' : '<span aria-hidden="true">$</span>'}<input id="setBox" type="text" inputmode="decimal" autocomplete="off" value="${s.plain ? Math.round(v * 100) / 100 : comma(whole(v))}" aria-describedby="setBoxErr">${s.unit ? `<span class="unit">${s.unit}</span>` : ''}`;
  return `<form id="setForm" data-edit="${s.id}" novalidate><label for="setBox">${cap(s.name)}</label><div class="inbox">${input}</div>${err('setBox')}<div class="acts"><button class="second" type="submit">Save</button><button class="link" type="button" data-act="canceledit">Cancel</button>${isMine(s) ? `<button class="link" type="button" data-act="unedit" data-id="${s.id}">Put it back</button>` : ''}</div></form>`;
}
function tableRows() {                                                   // by the year, in today's money
  const p = planNow(), t = S.table, i = 1 + p.inflation / 100;
  if (view === 'middle') return t.incomeByYear.map(y => { const f = inTodays(p, y.age), end = t.path.find(x => x.age === y.age + 1); return { age: y.age, ss: y.ss / f, pension: (y.pension + y.other) / f, pay: y.wages / f, savings: y.portfolio / f, once: y.windfall / f, bills: y.need / f, tax: y.taxes / f, unpaid: y.unpaid / f, end: (end ? end.balance : 0) / f / i }; });
  return t.yearTables[view].rows.map(y => { const f = y.inflation; return { age: y.age, ss: y.ss / f, pension: y.pensionOther / f, pay: y.wages / f, savings: y.withdrawals / f, once: y.windfallToBills / f, bills: y.expenses / f, tax: (y.taxes + y.payrollTax) / f, unpaid: y.unpaid / f, end: y.endBalance / f / i }; });
}
const COLS = [['ss', 'Social Security'], ['pension', 'Pension, part-time'], ['pay', 'Pay after saving'], ['savings', 'From savings'], ['once', 'One-time sum'], ['bills', 'Bills'], ['tax', 'Tax'], ['unpaid', 'Unpaid'], ['end', 'Savings left']];
function paintTable() {
  const rows = tableRows(), cols = COLS.filter(c => c[0] !== 'once' || rows.some(r => r.once > .5)), m = x => usd(Math.max(0, x)), wideOnly = k => k === 'end' ? '' : ' class="full-col"';
  const about = view === 'middle' ? 'It starts when you stop work. Pick another future to see the years before.' : (view === 'average' ? 'No ups and downs, so it\'s kinder than most futures. It isn\'t one of the 5,000.' : 'This is one of the 5,000, ranked by what\'s left at the end.') + ' Until someone stops, bills show as $0 because pay covers them.';
  set('table', `<p class="small">By the year, in today's money. ${about}</p><table><thead><tr><th scope="col">Age</th><th scope="col" class="phone-col">Comes in</th><th scope="col" class="phone-col">Bills, tax</th>${cols.map(([k, n]) => `<th scope="col"${wideOnly(k)}>${n}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr${r.unpaid > 1 ? ' class="unpaid"' : ''}><th scope="row"><button class="link age-btn" data-act="year" data-age="${r.age}" aria-expanded="${openRow === r.age}" aria-label="Age ${r.age}, every source">${r.age}</button><span class="age-txt">${r.age}</span></th><td class="phone-col">${m(r.ss + r.pension + r.pay + Math.max(0, r.savings) + r.once)}</td><td class="phone-col">${m(r.bills + r.tax)}</td>${cols.map(([k]) => `<td${wideOnly(k)}>${m(r[k])}</td>`).join('')}</tr>${openRow === r.age ? `<tr class="year-more"><td colspan="4"><dl>${cols.map(([k, n]) => `<div><dt>${n}</dt><dd>${m(r[k])}</dd></div>`).join('')}</dl></td></tr>` : ''}`).join('')}</tbody></table>`);
}

/* ---------- 10. Actions and start ---------- */
const still = id => { const e = document.getElementById(id); if (e) e.focus({ preventScroll: true }); };
function change(next) { S.undo.push(S.changes); if (S.undo.length > 50) S.undo.shift(); S.changes = next; S.said = ''; recalc(); }
function setLever(id, v) { const c = { ...S.changes }; if (same(v, lever(id).get(base().plan))) delete c[id]; else c[id] = v; change(c); }
function without(id) { const c = { ...S.changes }; delete c[id]; return c; }
function open(model, first) { S = { ...BLANK, model, changes: {}, undo: [], hints: {} }; more = false; back = null; editing = null; find = ''; view = 'middle'; openRow = pickIncome = pickSavings = null; go('answer', { first, replace: first }); recalc(); }
function newGround() {                                                   // the plan underneath changed, so old steps no longer fit
  Object.assign(S, { undo: [], changes: {}, mix: null, said: '', last: null }); if ($('#leverList')) { $('#leverList').innerHTML = leverList(false); $('#moreList').innerHTML = leverList(true); }
}
function download(name, body, type) {
  const url = URL.createObjectURL(new Blob([body], { type })), a = document.createElement('a'); a.href = url; a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 2000);
}
// Which corrections a changed answer replaces. null = all of them.
const FROM_QUESTION = { 1: null, 2: ['mortgageLastAge'], 3: ['retireAge', 'spouseRetireAge'], 4: ['salary', 'spouseSalary', 'priorYearWages', 'spousePriorYearWages', 'stateTaxRate', 'ssBenefit', 'spouseSS'], 5: ['spending'], 6: ['spending', 'monthlyRent', 'mortgagePayment', 'mortgageLastAge', 'propertyTax'],
  7: ['pension', 'spousePension', 'pensionStartAge', 'spousePensionStartAge', 'jobNoSS', 'spouseJobNoSS', 'pensionLeft', 'spousePensionLeft'], 8: ['userPreTax', 'userRoth', 'spousePreTax', 'spouseRoth', 'taxable'], 9: ['savingsRate', 'employerContributionRate', 'spouseSavingsRate', 'spouseEmployerContributionRate'], 10: ['healthPlan', 'spouseHealthPlan', 'healthBefore', 'spouseHealthBefore'] };
let cameFrom = 'start';
function showMore() { const b = $('#moreBtn'); if (b) { b.setAttribute('aria-expanded', String(more)); $('#moreList').hidden = !more; } }
function closeEdit(id) { editing = null; const f = $('#setForm'); if (f) { f.remove(); $('#setList')._html = ''; } paintSettings(); const e = $(`[data-act="edit"][data-id="${id}"]`); if (e) e.focus({ preventScroll: true }); }

const ACTIONS = {
  start() { S = { ...BLANK }; gen++; A = emptyAnswers(); walking = null; back = null; go('q1'); },
  limits() { cameFrom = screen; go('limits'); }, back() { go(S.model || !/answer|levers|numbers/.test(cameFrom) ? cameFrom : 'start'); }, home() { go('start'); }, welcome() { go('welcome'); },
  walk(b) { S = { ...BLANK }; gen++; walking = b.dataset.who; A = Object.assign(emptyAnswers(), JSON.parse(JSON.stringify(WALK[walking]))); for (const k in A) if (typeof A[k] === 'number') A[k] = String(A[k]); walkStart = JSON.stringify(A); back = null; go('q1'); },
  example(b) { open(modelExample(b.dataset.who)); }, answers() { go('answers'); }, result() { go('answer'); recalc(); },
  qback() { if (back) { back = null; return go('answers'); } const k = prevQ(Number(screen.slice(1))); go(k ? 'q' + k : 'start'); },
  nudge(b) { const id = b.dataset.id, v = clamp((num(A[id]) || 65) + Number(b.dataset.by), 19, 80); A[id] = v; $('#' + id).value = v; announce(String(v)); },
  levers() { if (steady(S.now)) more = true; go('levers'); recalc(); }, toanswer() { go('answer'); recalc(); },
  uses() { const r = $('#row3'); r.open = true; if (r.scrollIntoView) r.scrollIntoView({ block: 'start' }); $('summary', r).focus({ preventScroll: true }); },
  turn(b) { if (b.getAttribute('aria-disabled') === 'true') return; const l = lever(b.dataset.id), v = nextStep(l, Number(b.dataset.by)); if (v !== null) setLever(l.id, Math.round(v * 1e6) / 1e6); },
  pick(b) { if (b.getAttribute('aria-disabled') !== 'true' && b.getAttribute('aria-pressed') !== 'true') setLever(b.dataset.id, b.dataset.v); },
  block(b) { const k = b.dataset.id; if (S.model.blocked[k]) delete S.model.blocked[k]; else S.model.blocked[k] = true; S.mix = null; const c = { ...S.changes }; let hit = false; if (S.model.blocked[k]) for (const l of LEVERS) if (blockKey(l) === k && l.id in c) { delete c[l.id]; hit = true; } if (hit) change(c); else recalc(); },
  more() { more = !more; showMore(); if (more) recalc(); },
  undo() { if (!S.undo.length) return; S.changes = S.undo.pop(); recalc(); still('levTitle'); }, reset() { change({}); still('levTitle'); }, unchip(b) { change(without(b.dataset.id)); still('levTitle'); },
  async chip(b) {
    const id = b.dataset.id, g = gen, hold = () => { const x = $(`.chip[data-id="${id}"]`); if (x) x.focus({ preventScroll: true }); };
    if (S.chip && S.chip.id === id) { S.chip = null; paintLevers(); return hold(); }
    S.chip = { id, text: 'Working out the plan without this.' }; paintLevers(); hold();
    try {
      const r = await solve(withChanges(without(id)), S.model.line, { rank: 0, alive: () => g === gen }); if (g !== gen || !S.chip || S.chip.id !== id) return;
      S.chip.text = 'Without this, ' + (r.none ? 'the plan would work in ' + ofHundred(r) : steady(r) ? 'you\'d have about ' + usd(shown(r).amount) + ' a month to spare' : 'the gap would be ' + usd(shown(r).amount)) + '.'; paintLevers(); hold();
    } catch (e) { quiet(e); }
  },
  keep() {
    const from = base().plan, to = planNow(), edits = { ...S.model.edits }, words = stopTitle(from) + '. ' + short(S.start || S.now), typed = S.model.kind === 'typed';
    for (const k of Object.keys(to)) if (to[k] !== from[k] && !(typed && (k === 'ssBenefit' || k === 'spouseSS') && !(k in edits))) edits[k] = to[k];
    S.model.earlier = { edits: S.model.edits, words }; S.model.edits = edits; newGround(); S.said = 'Kept as your plan. The earlier one is under Answers.'; recalc(); still('levTitle');
  },
  earlier() { const e = S.model.earlier; S.model.earlier = { edits: S.model.edits, words: stopTitle(base().plan) + '. ' + (S.start ? short(S.start) : '') }; S.model.edits = e.edits; newGround(); go('answer'); recalc(); },
  mix() { findMix(); },
  try(b) { const m = S.mix, c = b.dataset.i === 'best' ? m.best : m.cards[Number(b.dataset.i)]; change({ ...c.changes }); const t = $('#levTitle'); still('levTitle'); if (t.scrollIntoView) t.scrollIntoView({ block: 'center' }); },
  numbers() { editing = null; go('numbers'); if (S.working || !S.table || !S.futures) recalc(); },
  edit(b) { const f = $('#setForm'); if (f) { f.remove(); $('#setList')._html = ''; } editing = b.dataset.id; paintSettings(); const i = $('#setBox'); i.focus(); if (i.select) i.select(); },
  canceledit() { closeEdit(editing); },
  unedit(b) { const s = settings(base().plan).find(x => x.id === b.dataset.id); if (s.line) S.model.line = 90; else Object.keys(s.patch(0)).forEach(k => delete S.model.edits[k]); newGround(); closeEdit(s.id); recalc(); },
  clearedits() { S.model.edits = {}; S.model.line = 90; newGround(); closeEdit(null); recalc(); $('h1').focus({ preventScroll: true }); },
  year(b) { const a = Number(b.dataset.age); openRow = openRow === a ? null : a; paintTable(); $(`.age-btn[data-age="${a}"]`).focus({ preventScroll: true }); },
  csv() { if (!S.table) return; const cols = [['age', 'Age'], ...COLS]; download('compass-years.csv', [cols.map(c => '"' + c[1] + '"').join(','), ...tableRows().map(r => cols.map(([k]) => whole(r[k])).join(','))].join('\r\n'), 'text/csv'); announce('The file is downloading.'); },
  copy() { download('compass-plan.json', JSON.stringify({ app: 'compass-gap', version: 1, seen: new Date().toISOString(), model: S.model, result: S.start }, null, 1), 'application/json'); announce('The copy is downloading.'); },
  print() { window.print(); },
  editq(b) { const i = Number(b.dataset.i), p = base().plan; A = JSON.parse(JSON.stringify(S.model.answers)); if (i === 3) { A.stop = p.retireAge; if (both()) A.stop2 = p.spouseRetireAge; } back = i; go('q' + i); },
  fresh() { if (S.model && S.model.kind === 'typed') shelf.clear(); S = { ...BLANK }; gen++; A = emptyAnswers(); walking = null; back = null; go('q1'); }
};
function showErrors(e) {                                                 // true when there are none
  $$('.err').forEach(x => { x.textContent = ''; }); $$('[aria-invalid]').forEach(x => x.removeAttribute('aria-invalid')); const ids = Object.keys(e); if (!ids.length) return true;
  for (const k of ids) { document.getElementById(k + 'Err').textContent = e[k]; const i = document.getElementById(k); if (i) i.setAttribute('aria-invalid', 'true'); }
  const f = document.getElementById(ids[0]) || $(`[name="${ids[0]}"]`); if (f) f.focus(); return false;
}
function sendQuestion(i) {
  const Q = QUESTIONS[i]; if (!showErrors(Q.check())) return; if (Q.leave) Q.leave();
  if (!back) { const n = nextQ(i); return n ? go('q' + n) : walking && JSON.stringify(A) === walkStart ? open(modelExample(walking)) : open(modelFrom(JSON.parse(JSON.stringify(A)))); }
  const need = QUESTIONS.findIndex((q, k) => k > 0 && asked(k) && Object.keys(q.check()).length); if (need > 0) { back = need; return go('q' + need); }   // a changed answer can open a question that wasn't asked
  S.model.answers = A; const keys = FROM_QUESTION[i]; if (keys) keys.forEach(k => delete S.model.edits[k]); else S.model.edits = {}; S.model.earlier = null; back = null; newGround(); go('answer'); recalc();
}
function sendWelcome() {
  const k = shelf.get(), m = k.model, p = baseOf(m).plan, a = m.answers, v = {}, bad = {}; for (const id of ['wSave', 'wPay', 'wPay2', 'wMonth']) if ($('#' + id)) { v[id] = num($('#' + id).value); if (v[id] === null || Number.isNaN(v[id])) bad[id] = 'Type an amount, or 0.'; }
  if (!bad.wMonth && !(v.wMonth > 0)) bad.wMonth = 'Type what a month costs you.'; else if (num(a.homeCost) > v.wMonth && a.home !== 'none') bad.wMonth = 'That\'s less than your housing, ' + usd(num(a.homeCost)) + ' a month.';
  if (!showErrors(bad)) return; const total = allSavings(p);
  if (whole(total) !== v.wSave) { if (total > 0) for (const x of ['userPreTax', 'userRoth', 'taxable', 'spousePreTax', 'spouseRoth']) m.edits[x] = whole(p[x] * v.wSave / total); else m.edits.userPreTax = v.wSave; }   // spread over the accounts as before
  for (const [id, key, unit, ek, pk] of [['wPay', 'pay', 'payUnit', 'salary', 'priorYearWages'], ['wPay2', 'pay2', 'payUnit2', 'spouseSalary', 'spousePriorYearWages']]) if (id in v && v[id] !== whole(p[ek])) { a[key] = v[id]; a[unit] = 'year'; delete m.edits[ek]; delete m.edits[pk]; }
  if (v.wMonth !== whole(num(a.month))) { a.month = v.wMonth; delete m.edits.spending; }
  open(m); S.last = { when: monthYear(k.seen), words: short(k.result) }; paint();
}
function sendFix(f) {
  const e = estimates(planNow()).find(x => x.id === f.dataset.fix), i = $('input', f), v = num(i.value); if (v === null || Number.isNaN(v) || v > (e.field.max || 100000)) return showErrors({ ['fix-' + e.id]: 'Type a number, like ' + (e.field.percent ? '4' : '1,800') + '.' });
  i.blur(); Object.assign(S.model.edits, e.field.patch(v)); newGround(); recalc(); $('#row3 summary').focus({ preventScroll: true });
}
function sendEdit() {
  const s = settings(base().plan).find(x => x.id === editing), raw = $('#setBox').value, v = s.options ? raw : num(raw), lo = s.min || 0, hi = s.max || 2e7;
  if (!s.options && (v === null || Number.isNaN(v) || v < lo || v > hi || (s.int && v % 1))) return showErrors({ setBox: 'Type a ' + (s.int ? 'whole ' : '') + 'number from ' + lo.toLocaleString('en-US') + ' to ' + hi.toLocaleString('en-US') + '.' });
  if (s.line) S.model.line = v; else Object.assign(S.model.edits, s.patch(v)); newGround(); closeEdit(s.id); recalc();
}
const cleanEdits = e => Object.fromEntries(Object.entries(e || {}).filter(([k, v]) => k in ZERO && (v === null ? ZERO[k] === null : ZERO[k] === null ? typeof v === 'number' : typeof v === typeof ZERO[k])));
async function openCopy(file) {
  try {
    const d = JSON.parse(await file.text()), m = d.model, ex = m.kind === 'example'; if (d.app !== 'compass-gap' || !(ex ? window.PEOPLE[m.who] : m.answers && m.answers.who)) throw 0;
    const clean = ex ? modelExample(m.who) : modelFrom({ ...emptyAnswers(), ...m.answers }); if (!ex) { A = clean.answers; if (QUESTIONS.some((q, i) => i && asked(i) && Object.keys(q.check()).length)) throw 0; }
    open(Object.assign(clean, { edits: cleanEdits(m.edits), blocked: m.blocked || {}, line: clamp(whole(Number(m.line)) || 90, 50, 99) }));
  } catch (e) { $('#fileErr').textContent = 'That file isn\'t a saved copy from this page.'; }
}

document.addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (b) { e.preventDefault(); pressed = b; ACTIONS[b.dataset.act](b); } });
document.addEventListener('submit', e => { e.preventDefault(); const d = e.target.dataset; if (d.q) sendQuestion(Number(d.q)); else if ('welcome' in d) sendWelcome(); else if (d.fix) sendFix(e.target); else if (d.edit) sendEdit(); });
document.addEventListener('input', e => {
  const t = e.target, d = t.dataset;
  if (d.a && t.type !== 'radio' && t.tagName !== 'SELECT') A[d.a] = t.value;
  else if (d.part) {                                                     // the five boxes fill the month, and housing carries over to the next question
    A.parts[Number(d.part)] = t.value; const s = A.parts.reduce((n, x) => n + (num(x) || 0), 0); A.month = s || ''; $('#month').value = s ? comma(s) : ''; A.homeCost = num(A.parts[0]) || ''; A.fromParts = !!A.homeCost; set('partsSum', 'Total: ' + usd(s) + ' a month. It\'s in the box above.');
  } else if (t.id === 'find') { find = t.value; if (editing) closeEdit(null); else paintSettings(); }
  else if (t.id === 'incomeAge') { pickIncome = Number(t.value); drawIncome(); } else if (t.id === 'savingsAge') { pickSavings = Number(t.value); drawSavings(); }
});
document.addEventListener('change', e => {
  const t = e.target, d = t.dataset;
  if (d.a && (t.type === 'radio' || t.tagName === 'SELECT')) {
    A[d.a] = t.value; if (d.a === 'home' && !A.fromParts) A.homeCost = '';
    if (/^(home|pen2?|add2?)$/.test(d.a)) { $('#qbody').innerHTML = QUESTIONS[Number(screen.slice(1))].body(); $(`[name="${d.a}"][value="${A[d.a]}"]`).focus({ preventScroll: true }); }   // more boxes may open
  } else if (t.id === 'view') { view = t.value; openRow = null; if (S.table) paintTable(); } else if ('file' in d && t.files && t.files[0]) openCopy(t.files[0]);
});
document.addEventListener('focusout', e => { const t = e.target; if (t.dataset && 'money' in t.dataset && t.value) t.value = comma(t.value); });
function chartPoint(e) {                                                 // point or drag along a chart
  const c = e.target.closest && e.target.closest('.chart'); if (!c || (e.type === 'pointermove' && e.pointerType !== 'mouse' && !e.buttons)) return;
  const r = c.getBoundingClientRect(), id = c.parentNode.id.replace('Chart', ''), age = document.getElementById(id + 'Age'); if (!age || !r.width) return;
  const lo = Number(age.min), n = Number(age.max) - lo + 1, v = lo + clamp(Math.floor((e.clientX - r.left - CHART.L) / (r.width - CHART.L - CHART.R) * n), 0, n - 1); if (Number(age.value) === v) return;
  age.value = v; if (id === 'income') { pickIncome = v; drawIncome(); } else { pickSavings = v; drawSavings(); }
}
document.addEventListener('pointermove', chartPoint); document.addEventListener('pointerdown', chartPoint);
document.addEventListener('toggle', e => { if (e.target.id === 'row2' && e.target.open) drawIncome(); }, true);
window.addEventListener('popstate', e => {
  let s = (e.state && e.state.screen) || 'start'; if (!/^q/.test(s)) back = null; if (/^(answer|levers|answers|numbers)$/.test(s) && !S.model) s = 'start'; if (s === 'welcome' && !shelf.get()) s = 'start';
  if (/^q/.test(s) && S.model) { if (S.model.answers) { A = JSON.parse(JSON.stringify(S.model.answers)); back = Number(s.slice(1)); if (!asked(back)) { back = null; s = 'answers'; } } else s = 'start'; }
  /* the Back button walks through the answers */ go(s, { quiet: true }); if (/^(answer|levers|numbers)$/.test(s)) recalc();
});
let resizing; window.addEventListener('resize', () => { clearTimeout(resizing); resizing = setTimeout(() => { drawIncome(); drawSavings(); }, 150); });

const asks = (/who=([\w-]+)/.exec(location.search + ' ' + location.hash + ' ' + window.name) || [])[1];
if (asks === 'couple' || asks === 'rosa') open(modelExample(asks), true); else if (asks === 'walk-rosa' || asks === 'walk-couple') { hideShelf = true; ACTIONS.walk({ dataset: { who: asks.slice(5) } }); } else { hideShelf = asks === 'new'; go('start', { first: true, replace: true }); }
window.GapTest = { state: () => S, plan: planNow, base, solve, planFrom, socialSecurity, estimates, settings, tableRows, withChanges, LEVERS, screen: () => screen };   // for the checks only
})();
