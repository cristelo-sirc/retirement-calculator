/* Compass, rearranged: a working mockup. Read top to bottom:
   1 helpers   2 the calculator (workers)   3 a plan from answers   4 what the figures say
   5 the changes you can try   6 entering numbers   7 Results   8 Try changes   9 pages, painting, actions
   Every result comes from compass-worker.js. Nothing here invents or adjusts one. */
(function () {
'use strict';

/* ---------- 1. Helpers ---------- */
const $ = (s, r) => (r || document).querySelector(s);
const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const whole = x => Math.round(x) || 0;                                   // never "-0"
const usd = x => '$' + Math.abs(whole(x)).toLocaleString('en-US');
const to = (x, n) => whole(x / n) * n || 0;
const usd10 = x => usd(to(x, 10));
const bigDown = x => x >= 1e6 ? '$' + (Math.floor(x / 1e5) / 10) + ' million' : usd(Math.floor(x / 1e4) * 1e4);
const short = x => x >= 999500 ? '$' + (x / 1e6).toFixed(1) + 'M' : x >= 9950 ? '$' + Math.round(x / 1000) + 'k' : usd(x);
const num = s => { const t = String(s == null ? '' : s).replace(/[$,%\s]/g, ''); return t === '' ? null : /^(\d+\.?\d*|\.\d+)$/.test(t) ? Number(t) : NaN; };
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');
const list = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
const isWide = () => !!(window.matchMedia && window.matchMedia('(min-width: 1000px)').matches);
const FULL = 5000, QUICK = 1000, YEAR0 = 2027;

/* ---------- 2. The calculator ----------
   get(job, plan) gives the answer if it is known. If not, it asks a worker and gives undefined; the page is painted again
   when the answer arrives. Anything the newest painting no longer asks for is dropped from the queue. */
const pool = (() => {
  const known = new Map(), queue = [], team = []; let broken = false, wanted = new Set(), order = 0, failed = new Set();
  function start() {
    try {
      for (let i = 0; i < clamp((navigator.hardwareConcurrency || 4) - 1, 2, 3); i++) {
        const w = { box: new Worker('compass-worker.js'), job: null };
        w.box.onmessage = e => { const j = w.job; w.job = null; if (j) { if (e.data.error) { failed.add(j.key); console.error(e.data.error); } else known.set(j.key, e.data.result); } next(); paintSoon(); };
        w.box.onerror = e => { if (e.preventDefault) e.preventDefault(); broken = true; paintSoon(); };
        team.push(w);
      }
    } catch (err) { broken = true; paintSoon(); }
  }
  function next() {
    for (const w of team) if (!w.job && queue.length) {
      let b = 0; for (let i = 1; i < queue.length; i++) if (queue[i].rank < queue[b].rank) b = i;
      const j = queue.splice(b, 1)[0]; w.job = j; w.box.postMessage({ id: j.key, job: j.job, plan: j.plan, opts: j.opts });
    }
  }
  function get(job, plan, o) {                                           // o: { n: futures, rank: smaller goes first, opts }
    o = o || {}; const p = { ...plan, numPaths: o.n || FULL }, key = job + JSON.stringify(o.opts || 0) + JSON.stringify(p);
    if (known.has(key)) return known.get(key);
    wanted.add(key); if (broken || failed.has(key)) return undefined;
    const q = queue.find(j => j.key === key), rank = (o.rank || 0) * 1e4 + ++order;
    if (q) q.rank = rank; else if (!team.some(w => w.job && w.job.key === key)) queue.push({ key, job, plan: p, opts: o.opts, rank });
    return undefined;
  }
  return { get, before() { wanted = new Set(); order = 0; },
    after() { if (known.size > 2500) for (const k of known.keys()) { known.delete(k); if (known.size < 1800) break; }
      for (let i = queue.length; i--;) if (!wanted.has(queue[i].key)) queue.splice(i, 1);
      if (!broken && !team.length && queue.length) start(); next(); },
    broken: () => broken, busy: () => queue.length > 0 || team.some(w => w.job) };
})();
const harder = l => (l || []).reduce((a, x) => !a || x.exact < a.exact ? x : a, null);
// Both scores of a plan. { score, exact, alone, sure }: sure is false while the figures come from 1,000 futures.
function scores(p, rank, noQuick) {
  const at = n => { const s = pool.get('score', p, { n, rank: n === QUICK ? rank - 5 : rank }), l = p.hasPartner ? pool.get('left', p, { n, rank: n === QUICK ? rank - 5 : rank }) : [];
    return s && l ? { score: s.score, exact: s.exact, alone: harder(l), low: Math.min(s.exact, l.length ? harder(l).exact : 999), sure: n === FULL } : null; };
  return at(FULL) || (noQuick ? null : at(QUICK)) || null;
}
const futures = (p, rank) => pool.get('futures', p, { rank, opts: { today: true } });
const tables = (p, rank) => { const c = pool.get('compute', p, { rank }); return c && c.yearTables; };
const steady = (p, rank) => { const c = pool.get('compute', p, { rank, n: 500 }); return c && c.yearTables.average; };   // the calm run is the same whatever the count of futures

/* ---------- 3. A plan from answers ----------
   A holds the answers, under Compass's own setting names, plus a few of ours that start with "_".
   ZERO sets every key that matters, so that no sample figure of Compass's can slip in. */
const ZERO = { hasPartner: false, currentAge: 40, retireAge: 65, endAge: 92, spouseAge: 40, spouseRetireAge: 65, coverPartner: true,
  userPreTax: 0, userRoth: 0, spousePreTax: 0, spouseRoth: 0, taxable: 0,
  salary: 0, priorYearWages: 0, savingsRate: 0, employerContributionRate: 0, savingsDest: 'pretax', employerContributionDest: 'pretax',
  spouseSalary: 0, spousePriorYearWages: 0, spouseSavingsRate: 0, spouseEmployerContributionRate: 0, spouseSavingsDest: 'pretax', spouseEmployerContributionDest: 'pretax',
  salaryGrowth: 2.5, spouseSalaryGrowth: 2.5, spending: 0, inflation: 2.5, legacyGoal: 0,
  healthEach: true, healthPlan: 'unsure', spouseHealthPlan: 'unsure', health65Plan: 'auto', spouseHealth65Plan: 'auto', healthLevel: 'typical', spouseHealthLevel: 'typical',
  healthBefore: null, spouseHealthBefore: null, healthFrom65: null, spouseHealthFrom65: null, healthIncome: null, healthcareInflation: 5,
  enableSpendingReduction: false, spendingReductionAge: 75, spendingReductionPercent: 20, ssBenefit: 0, ssClaimAge: 67, spouseSS: 0, spouseClaimAge: 67,
  pension: 0, pensionStartAge: 65, enablePensionCOLA: false, spousePension: 0, spousePensionStartAge: 65, enableSpousePensionCOLA: false, pensionLeft: null, spousePensionLeft: null,
  enablePartTime: false, partTimeIncome: 0, partTimeStartAge: 65, partTimeEndAge: 69, partTimeType: 'work',
  spouseEnablePartTime: false, spousePartTimeIncome: 0, spousePartTimeStartAge: 65, spousePartTimeEndAge: 69, spousePartTimeType: 'work',
  jobNoSS: false, spouseJobNoSS: false, rule55: 'unsure', spouseRule55: 'unsure', enableWindfall: false, windfallAmount: 0, windfallAge: 70, enableRothConversion: false, rothConversionAmount: 0,
  housingType: 'rent', mortgagePayment: 0, paymentIncludes: 'no', mortgageLastAge: 0, propertyTax: 0, monthlyRent: 0,
  stockAllocation: 60, enableGlidePath: true, glidePathEndStock: 40, stockReturn: 7, bondReturn: 3.5, stockVol: 17, bondVol: 6,
  enableGuardrails: false, guardrailCeiling: 6, guardrailFloor: 4, guardrailAdjustment: 10, guardrailMinSpending: 75,
  bracketGrowth: 2.5, enableTCJASunset: false, stateTaxRate: 0, taxableGainRatio: 60, numPaths: FULL };
const emptyAnswers = () => ({ retireAge: 65, ssClaimAge: 67, spouseClaimAge: 67, _usual: { retireAge: 1, ssClaimAge: 1, spouseClaimAge: 1, spouseRetireAge: 1 }, spouseRetireAge: 65, _est: {} });
const val = (a, k) => a[k] === undefined || (a[k] === null && ZERO[k] !== null) ? ZERO[k] : a[k];
const two = a => a._who === 'both';
const pairedStop = a => (a.spouseAge || 0) + (a.retireAge || 0) - (a.currentAge || 0);      // a partner without pay "stops" the year you do
const theirStop = a => a.spouseSalary > 0 ? a.spouseRetireAge : pairedStop(a);
function planOf(a) {
  const p = {}; for (const k in ZERO) p[k] = val(a, k);
  p.hasPartner = two(a); p.priorYearWages = p.salary; p.spousePriorYearWages = p.spouseSalary;
  if (p.hasPartner) p.spouseRetireAge = Math.max(theirStop(a), p.spouseAge + 1); else for (const k in ZERO) if (/^spouse|^enableSpouse/.test(k)) p[k] = ZERO[k];
  if (!p.salary) p.savingsRate = p.employerContributionRate = 0;
  if (!p.spouseSalary) p.spouseSavingsRate = p.spouseEmployerContributionRate = 0;
  if (p.housingType === 'rent') Object.assign(p, { mortgagePayment: 0, propertyTax: 0, mortgageLastAge: 0, paymentIncludes: 'no' });
  else { p.monthlyRent = 0; if (!p.mortgagePayment) Object.assign(p, { paymentIncludes: 'no', mortgageLastAge: 0 }); }
  if (a._pen !== 'yes') p.pension = 0; if (a._pen2 !== 'yes') p.spousePension = 0; if (a._state !== 'yes') p.stateTaxRate = 0;
  // "My partner's plan" means nothing unless the other one has a plan to share.
  const has = k => /military|retiree/.test(k);
  if (p.hasPartner) {
    if (p.healthPlan === 'partner' && !has(p.spouseHealthPlan)) p.spouseHealthPlan = 'job';
    else if (p.spouseHealthPlan === 'partner' && !has(p.healthPlan)) p.healthPlan = 'job';
  }
  const later = age => Math.pow(1 + p.inflation / 100, Math.max(0, age - p.currentAge));     // these two are typed in today's money; Compass wants the money of that year
  if (a._lump > 0) Object.assign(p, { enableWindfall: true, windfallAmount: whole(a._lump * later(p.windfallAge)) });
  if (a._leave > 0) p.legacyGoal = whole(a._leave * later(endOf(p)));
  return p;
}
const endOf = p => p.endAge + (p.hasPartner && p.coverPartner && p.spouseAge < p.currentAge ? p.currentAge - p.spouseAge : 0);      // the last age, on your line
function exampleAnswers(who) { const p = window.PEOPLE[who].plan; return { ...ZERO, ...p, _who: p.hasPartner ? 'both' : 'me', _pen: p.pension > 0 ? 'yes' : 'no', _pen2: p.spousePension > 0 ? 'yes' : 'no', _state: p.stateTaxRate > 0 ? 'yes' : 'no', _usual: {}, _est: {} }; }
// Social Security's own formula at 67, as if today's pay had been earned for 35 years: 2027 bend points and top counted pay (ssa.gov).
function socialSecurity(pay) { const m = Math.min(pay, 192300) / 12; return Math.floor((0.9 * Math.min(m, 1340) + 0.32 * clamp(m - 1340, 0, 6737) + 0.15 * Math.max(0, m - 8077)) / 10) * 120; }
// What home costs a month in the first year anyone has stopped work, in the words of the step.
function homeParts(a) {
  if (a.housingType === 'rent') return a.monthlyRent == null ? null : [['Rent', a.monthlyRent]];
  if (a.housingType !== 'own' || a.mortgagePayment == null) return null;
  const tax = (a.propertyTax || 0) / 12, stop = two(a) ? Math.min(a.retireAge, a.currentAge + theirStop(a) - a.spouseAge) : a.retireAge, loan = a.mortgagePayment > 0 && a.mortgageLastAge >= stop;
  if (loan) return a.paymentIncludes === 'yes' ? [['House payment', a.mortgagePayment]] : [['House payment', a.mortgagePayment], ['tax and insurance', tax]];
  return [['Property tax and insurance', tax]];
}

/* ---------- 4. What the figures say ---------- */
const LOW = 20;                                                          // under this score the page leads with how long the money lasts (5 in the design; testers lost real progress at 6)
const WORDS = [[90, 'On Track', 'Your money lasts, even in rough markets.', 'on'], [80, 'Close', 'Your money lasts in most simulations, but a bad run of markets could still use it up.', 'close'],
  [65, 'Shaky', 'Your money lasts more often than not, but not safely.', 'shaky'], [50, 'Not enough yet', 'Your money lasts in a little over half the simulations.', 'not'], [LOW, 'Not enough yet', 'Your money runs out in most simulations.', 'not'], [-1, 'Not enough yet', 'Your savings run out early.', 'not']];
const wordOf = x => WORDS.find(w => x >= w[0]);
const whose = c => c.who === 'user' ? 'for your partner alone, if you died at ' + c.age : 'for you alone, if your partner died at ' + c.age;
const who2 = c => c.who === 'user' ? 'your partner alone, if you died at ' + c.age : 'you alone, if your partner died at ' + c.age;
// Under 5 the page leads with how long the money lasts. Not when the bills do get paid and only the amount to leave is missed.
const goalMissed = (p, s) => { const f = p.legacyGoal > 0 && s.exact < 80 ? futures(p, 1) : null; return !!f && f.paidButBelowGoal > f.someBillUnpaid; };
const lowMode = (p, s) => s.exact < LOW && !goalMissed(p, s);
const lifelong = p => p.ssBenefit > 0 || p.pension > 0 || (p.hasPartner && (p.spouseSS > 0 || p.spousePension > 0));
const endWords = p => { const e = endOf(p); if (!p.hasPartner) return 'you\'re ' + e; const q = p.spouseAge + e - p.currentAge; return q === e ? 'you\'re both ' + e : 'you\'re ' + e + ' and your partner is ' + q; };
// The age by which more than the given share of ALL futures have had an unpaid bill. null = never: that share makes it to the end.
function paidUntil(f, share) { let c = 0; for (const a of Object.keys(f.runsShort.ages).map(Number).sort((x, y) => x - y)) { c += f.runsShort.ages[a]; if (c > f.n * (1 - share) + 1e-9) return a; } return null; }
const untilWords = (age, p) => age === null ? 'all the way to ' + endOf(p) : 'until you\'re ' + age;
const onYours = (p, age) => age + p.currentAge - p.spouseAge;            // a partner's age, on your age line
// The first year everyone has stopped and every check has started.
function normalAge(p) {
  const a = [p.retireAge]; if (p.ssBenefit > 0) a.push(p.ssClaimAge); if (p.pension > 0) a.push(p.pensionStartAge); if (p.enablePartTime) a.push(p.partTimeEndAge);
  if (p.hasPartner) { a.push(onYours(p, p.spouseRetireAge)); if (p.spouseSS > 0 || p.ssBenefit > 0) a.push(onYours(p, p.spouseClaimAge)); if (p.spousePension > 0) a.push(onYours(p, p.spousePensionStartAge)); }
  return clamp(Math.max(...a), p.currentAge, endOf(p) - 1);
}
// One year of a table, a month, in today's dollars.
function monthOf(r) { const d = 12 * r.inflation, bills = (r.expenses + r.taxes + r.payrollTax) / d, checks = (r.ss + r.pensionOther) / d, pay = r.wages / d; return { age: r.age, bills, checks, pay, ss: r.ss / d, unpaid: r.unpaid / d, savings: Math.max(0, bills - checks - pay), left: r.endBalance / r.inflation }; }
const rowsOf = t => t.rows.filter(r => r.expenses > 0).map(monthOf);
const shareAge = p => clamp(Math.max(71, normalAge(p), p.enablePartTime ? p.partTimeEndAge + 1 : 0), p.currentAge, endOf(p) - 1);          // after 70 every check that waits has started
function checkShare(p, age, rank) { const t = steady(p, rank); if (!t) return undefined; const r = t.rows.find(x => x.age === age); if (!r) return 0; const m = monthOf(r); return m.bills ? Math.round(100 * Math.min(1, m.checks / m.bills)) : 100; }
function shareWords(s) {
  if (s >= 97) return 'all'; if (s < 6) return 'very little'; const F = [[10, 'a tenth'], [25, 'a quarter'], [33.3, 'a third'], [50, 'half'], [66.7, 'two thirds'], [75, 'three quarters'], [90, 'nine tenths']];
  const f = F.reduce((a, b) => Math.abs(b[0] - s) < Math.abs(a[0] - s) ? b : a), d = s - f[0], of = f[1] === 'half' ? 'half' : f[1] + ' of';
  return (d < -4 ? 'less than ' : d < -.8 ? 'a little under ' : d <= .8 ? 'about ' : d <= 4 ? 'a little over ' : 'more than ') + of;
}

/* ---------- 5. The changes you can try ----------
   get reads today's value from the answers, set gives new answers, sug is the amount Compass suggests (easy = a plan that already holds up). */
const patch = (a, o) => ({ ...a, ...o });
const stepMoney = x => x >= 1000 ? 100 : 50;
const LEVERS = [
  { id: 'stop', kind: 'stop', has: a => a.salary > 0, get: a => a.retireAge, set: (a, v) => patch(a, { retireAge: v }), step: () => 1, min: a => a.currentAge + 1, max: () => 80, sug: (a, easy) => a.retireAge + (easy ? -1 : 2),
    on: 'You stop at', show: v => v, add: (v, a) => `${two(a) ? 'You stop' : 'Stop'} at ${v}, not ${a.retireAge}` },
  { id: 'stop2', kind: 'stop', has: a => two(a) && a.spouseSalary > 0, get: a => a.spouseRetireAge, set: (a, v) => patch(a, { spouseRetireAge: v }), step: () => 1, min: a => a.spouseAge + 1, max: () => 80, sug: (a, easy) => a.spouseRetireAge + (easy ? -1 : 2),
    on: 'Your partner stops at', show: v => v, add: (v, a) => `Your partner stops at ${v}, not ${a.spouseRetireAge}` },
  { id: 'ss', kind: 'ss', has: a => a.ssBenefit > 0 && a.currentAge < a.ssClaimAge, get: a => a.ssClaimAge, set: (a, v) => patch(a, { ssClaimAge: v }), step: () => 1, min: a => Math.max(62, a.currentAge), max: () => 70, sug: a => 70,
    on: 'Your Social Security starts at', show: v => v, add: v => `Start your Social Security at ${v}` },
  { id: 'ss2', kind: 'ss', has: a => two(a) && a.spouseSS > 0 && a.spouseAge < a.spouseClaimAge, get: a => a.spouseClaimAge, set: (a, v) => patch(a, { spouseClaimAge: v }), step: () => 1, min: a => Math.max(62, a.spouseAge), max: () => 70, sug: a => 70,
    on: 'Your partner\'s Social Security starts at', show: v => v, add: v => `Your partner starts Social Security at ${v}` },
  { id: 'save', kind: 'save', has: a => a.salary > 0, get: a => val(a, 'savingsRate'), set: (a, v) => patch(a, { savingsRate: v }), step: () => 1, min: () => 0, max: () => 60, sug: a => val(a, 'savingsRate') + 3,
    on: 'Of your pay, you save', show: v => v + '%', add: (v, a) => `Save ${v - val(a, 'savingsRate')}% more of your pay (${usd10((v - val(a, 'savingsRate')) / 100 * a.salary / 12)} a month)`, note: () => 'That leaves less to live on until you stop. Compass doesn\'t check that.' },
  { id: 'save2', kind: 'save', has: a => two(a) && a.spouseSalary > 0, get: a => val(a, 'spouseSavingsRate'), set: (a, v) => patch(a, { spouseSavingsRate: v }), step: () => 1, min: () => 0, max: () => 60, sug: a => val(a, 'spouseSavingsRate') + 3,
    on: 'Of their pay, your partner saves', show: v => v + '%', add: (v, a) => `Your partner saves ${v - val(a, 'spouseSavingsRate')}% more of their pay (${usd10((v - val(a, 'spouseSavingsRate')) / 100 * a.spouseSalary / 12)} a month)`, note: () => 'That leaves less to live on until they stop. Compass doesn\'t check that.' },
  // spending and rent are a month here
  { id: 'spend', kind: 'spend', has: a => a.spending >= 1200, get: a => a.spending / 12, set: (a, v) => patch(a, { spending: v * 12 }), step: a => stepMoney(a.spending / 12), min: () => 50, max: () => 200000, sug: (a, easy) => a.spending / 12 + (easy ? 1 : -1) * Math.max(50, to(a.spending / 120, 50)),
    on: 'Spend a month', show: v => usd10(v), sub: 'besides home, health costs and tax', add: (v, a) => `Spend ${usd10(v - a.spending / 12)} a month ${v < a.spending / 12 ? 'less' : 'more'}` },
  { id: 'rent', kind: 'rent', has: a => a.housingType === 'rent' && a.monthlyRent >= 100, get: a => a.monthlyRent, set: (a, v) => patch(a, { monthlyRent: v }), step: () => 50, min: () => 0, max: () => 50000, sug: a => a.monthlyRent - Math.max(50, to(a.monthlyRent * .15, 50)),
    on: 'Rent a month', show: v => usd10(v), add: (v, a) => `Rent ${usd10(v - a.monthlyRent)} a month ${v < a.monthlyRent ? 'less' : 'more'}` },
  { id: 'slow', other: true, kind: 'slow', has: a => a.spending >= 1200 && a.currentAge < 75, get: a => val(a, 'enableSpendingReduction') ? val(a, 'spendingReductionPercent') : 0, set: (a, v) => patch(a, { enableSpendingReduction: v > 0, spendingReductionPercent: v, spendingReductionAge: val(a, 'enableSpendingReduction') ? val(a, 'spendingReductionAge') : 75 }), step: () => 5, min: () => 0, max: () => 60, sug: () => 20,
    on: 'From 75, spend less by', onOf: a => `From ${val(a, 'spendingReductionAge')}, spend less by`, show: v => v + '%', add: v => `Spend ${v}% less from 75` },
  { id: 'part', other: true, kind: 'part', has: a => a.retireAge < 80 && !(val(a, 'enablePartTime') && val(a, 'partTimeIncome') > 0), get: a => val(a, 'enablePartTime') ? val(a, 'partTimeIncome') : 0, set: (a, v) => patch(a, { enablePartTime: v > 0, partTimeIncome: v, partTimeStartAge: a.retireAge, partTimeEndAge: a.retireAge + 4 }), step: () => 5000, min: () => 0, max: () => 200000, sug: () => 20000,
    on: 'Part-time work a year', onOf: a => `Part-time work, ${a.retireAge} to ${a.retireAge + 4}, a year`, show: v => usd(v), add: (v, a) => `Part-time work, ${a.retireAge} to ${a.retireAge + 4}, ${usd(v)} a year` },
  { id: 'cuts', other: true, kind: 'cuts', has: () => true, get: a => val(a, 'enableGuardrails') ? 100 - val(a, 'guardrailMinSpending') : 0, set: (a, v) => patch(a, { enableGuardrails: v > 0, guardrailMinSpending: 100 - v }), step: () => 5, min: () => 0, max: () => 50, sug: () => 25,
    on: 'After bad years, cut back by up to', show: v => v + '%', add: () => 'Cut back only after bad years' }
];
const lever = id => LEVERS.find(l => l.id === id);
const sameNum = (a, b) => Math.abs(a - b) < .005;
// Two small extras that ride along: moving a pension's start to a later stop.
const PENS = { stop: ['pension', 'pensionStartAge', '_pen', 'retireAge', 'Your'], stop2: ['spousePension', 'spousePensionStartAge', '_pen2', 'spouseRetireAge', 'Their'] };
function withChanges(a, d) {
  let q = a; for (const l of LEVERS) if (l.id in d && l.has(a)) q = l.set(q, d[l.id]);
  for (const k in PENS) if (d['pen_' + k] && k in d) q = patch(q, { [PENS[k][1]]: d[k] });
  return q;
}
const suggested = (l, a, easy) => { const v = l.sug(a, easy); return v >= l.min(a) - .005 && v <= l.max(a) + .005 && !sameNum(v, l.get(a)) ? v : null; };

/* Results' "What would help most": every suggested change scored whole, the best of each kind, best three, then all together. */
function helpers(a, isLow) {
  const p0 = planOf(a), base = scores(p0, 0, true); if (!base) return null;
  const all = LEVERS.filter(l => l.has(a) && l.id !== 'cuts' && l.id !== 'slow').map(l => ({ l, v: suggested(l, a, false) })).filter(x => x.v !== null);
  let waiting = false; const sAge = Math.max(shareAge(p0), ...all.map(x => shareAge(planOf(withChanges(a, { [x.l.id]: x.v }))))), judge = q => {
    const p = planOf(q), s = scores(p, 20, true), f = isLow ? futures(p, 21) : null, sh = isLow ? checkShare(p, sAge, 22) : 0; if (!s || (isLow && (!f || sh === undefined))) { waiting = true; return null; }
    return { p, s, until: isLow ? paidUntil(f, .9) : 0, half: isLow ? paidUntil(f, .5) : 0, share: sh };
  };
  const was = judge(a), got = all.map(x => ({ ...x, r: judge(withChanges(a, { [x.l.id]: x.v })) }));
  if (waiting) return null;
  const years = r => r.until === null ? 999 : r.until, half = r => r.half === null ? 999 : r.half;
  const sort = (x, y) => isLow ? years(y.r) - years(x.r) || half(y.r) - half(x.r) || y.r.share - x.r.share : y.r.s.low - x.r.s.low;
  const good = got.filter(x => isLow ? years(x.r) > years(was) || (years(x.r) === years(was) && x.r.share > was.share) : x.r.s.low - was.s.low >= 1).sort(sort), kinds = {}, best = [];
  for (const x of good) if (!kinds[x.l.kind]) { kinds[x.l.kind] = 1; best.push(x); }
  // Part-time work starts where full work ends, so it is never put together with a later stop. Under 5 it may still be listed beside one.
  const noPart = best.some(x => x.l.kind === 'stop') ? best.filter(x => x.l.kind !== 'part') : best, top = (isLow ? best : noPart).slice(0, 3), joint = (top.some(x => x.l.kind === 'part') && !top.some(x => x.l.kind === 'stop') ? best : noPart).slice(0, 3), mix = {}; joint.forEach(x => { mix[x.l.id] = x.v; });
  const together = joint.length > 1 ? judge(withChanges(a, mix)) : null; if (joint.length > 1 && !together) return null;
  return { was, top, joint, together, mix: joint.length ? mix : null, sameThree: joint.length === top.length && joint.every(x => top.includes(x)) };
}

/* ---------- 6. Entering numbers ---------- */
const S = { screen: 'start', step: 1, A: emptyAnswers(), D: {}, done: false, seen: null, change: null, earlier: [], raw: {}, U: {}, errs: {}, tried: 0, open: new Set(['pic']), order: null, store: 'compass-rework-plan', said: '' };
const unit = k => S.U[k] || 'month';
const shown = (k, per) => { const v = S.A[k]; return v == null ? null : !per ? v : per === unit(k) ? v : per === 'year' ? v / 12 : v * 12; };
const fmt = v => v === null ? '' : (Math.round(v * 100) / 100 === Math.round(v) || v >= 100 ? whole(v) : Math.round(v * 100) / 100).toLocaleString('en-US');
const tag = t => `<span class="tag">${t}</span>`;
const errOf = k => S.errs[k] ? `<p class="err" id="e-${k}">${esc(S.errs[k])}</p>` : '';
// One number box. o: label (words, or a function of the unit), help, type usd|pct|age, per: how Compass stores it when it can be a month or a year, none: offer a None button.
function field(k, o) {
  const per = o.per, u = per && unit(k), label = typeof o.label === 'function' ? o.label(per ? 'a ' + u : '') : o.label, v = S.raw[k] !== undefined ? S.raw[k] : fmt(shown(k, per)), usual = S.A._usual[k], est = S.A._est[k];
  return `<div class="field" id="field-${k}"><label for="f-${k}">${esc(label)} ${usual ? tag('Usual') : ''}${est ? tag('Estimate') : ''}${o.tag ? tag(o.tag) : ''}</label>${o.help ? `<p class="help" id="h-${k}">${o.help}</p>` : ''}
    <div class="boxrow"><span class="box ${o.type}">${o.type === 'usd' ? '<b aria-hidden="true">$</b>' : ''}<input id="f-${k}" data-f="${k}" data-per="${per || ''}" data-type="${o.type}" inputmode="${o.type === 'age' ? 'numeric' : 'decimal'}" autocomplete="off" value="${esc(v)}" aria-describedby="${o.help ? 'h-' + k : ''} ${S.errs[k] ? 'e-' + k : ''}" ${S.errs[k] ? 'aria-invalid="true"' : ''}>${o.type === 'pct' ? '<b aria-hidden="true">%</b>' : ''}</span>
    ${per ? `<span class="units" role="group" aria-label="${esc(label)}: how you count it">${['month', 'year'].map(x => `<button type="button" data-act="unit" data-k="${k}" data-v="${x}" aria-pressed="${u === x}">a ${x}</button>`).join('')}</span>` : ''}
    ${o.none ? `<button type="button" class="none" data-act="none" data-k="${k}" aria-pressed="${S.A[k] === 0}">None</button>` : ''}</div>${errOf(k)}${o.after ? `<div class="after">${o.after}</div>` : ''}</div>`;
}
function pick(k, legend, opts, o) {
  o = o || {}; const v = o.value !== undefined ? o.value : S.A[k];
  return `<fieldset class="field pick" id="field-${k}"><legend>${esc(legend)}</legend>${o.help ? `<p class="help">${o.help}</p>` : ''}<div class="opts">${opts.map(([x, t, more]) => `<label class="opt"><input type="radio" name="${k}" data-pick="${k}" value="${esc(x)}" ${String(v) === String(x) ? 'checked' : ''}><span>${esc(t)}${more ? `<small>${esc(more)}</small>` : ''}</span></label>`).join('')}</div>${errOf(k)}${o.after ? `<div class="after">${o.after}</div>` : ''}</fieldset>`;
}
const fold = (id, title, body, n) => `<details class="fold" id="fold-${id}" data-open="${id}" ${S.open.has(id) ? 'open' : ''}><summary><span>${title}</span>${n ? `<em>${plural(n, 'detail')} set</em>` : ''}</summary><div class="fold-in">${body}</div></details>`;
const setCount = keys => keys.filter(k => k[0] === '_' ? S.A[k] > 0 : S.A[k] != null && S.A[k] !== '' && String(val(S.A, k)) !== String(ZERO[k])).length;

const STEPS = ['About you', 'Work and savings', 'Spending and home', 'Health costs', 'Income you can count on', 'What Compass assumes', 'Earlier versions'];
const need1 = 'This one is needed before you go on.', need0 = 'Type a number, or tap None.', needPick = 'Pick one to go on.';
// What a step still needs: { key: what to say }
function gaps(step, a) {
  const e = {}, n = (k, msg, lo, hi, say) => { if (S.raw[k] !== undefined) e[k] = 'Type a number, like 2,900.'; else if (a[k] == null) e[k] = msg; else if (lo !== undefined && (a[k] < lo || a[k] > hi)) e[k] = say || `This has to be from ${lo} to ${hi}.`; }, c = k => { if (a[k] == null) e[k] = needPick; };
  if (step === 1) {
    c('_who'); n('currentAge', need1, 18, 90); if (!e.currentAge) n('retireAge', need1, a.currentAge + 1, 80, `Compass counts from next year on. Use an age from ${a.currentAge + 1} to 80.`); else n('retireAge', need1, 19, 80);
    if (two(a)) n('spouseAge', need1, 18, 90);
  } else if (step === 2) {
    n('salary', need0); if (a.salary > 0) { n('savingsRate', need0, 0, 60); if (S.raw.employerContributionRate !== undefined || a.employerContributionRate != null) n('employerContributionRate', '', 0, 60); }
    ['userPreTax', 'userRoth', 'taxable'].forEach(k => n(k, need0));
    if (two(a)) { n('spouseSalary', need0); if (a.spouseSalary > 0) { n('spouseRetireAge', need1, a.spouseAge + 1, 80, `Compass counts from next year on. Use an age from ${a.spouseAge + 1} to 80.`); n('spouseSavingsRate', need0, 0, 60); if (S.raw.spouseEmployerContributionRate !== undefined || a.spouseEmployerContributionRate != null) n('spouseEmployerContributionRate', '', 0, 60); } n('spousePreTax', need0); n('spouseRoth', need0); }
  } else if (step === 3) {
    c('housingType'); if (a.housingType === 'rent') n('monthlyRent', need0);
    if (a.housingType === 'own') { n('mortgagePayment', need0); if (a.mortgagePayment > 0) { if (!/yes|no/.test(a.paymentIncludes)) e.paymentIncludes = needPick; n('mortgageLastAge', need1, a.currentAge, 110); } n('propertyTax', need0); }
    n('spending', need1, 1, 1e8, 'Type what you expect to spend.');
  } else if (step === 4) {
    if (a.retireAge < 65) c('healthPlan'); if (two(a) && theirStop(a) < 65) c('spouseHealthPlan');
  } else if (step === 5) {
    n('ssBenefit', need0); if (a.ssBenefit > 0) n('ssClaimAge', need1, 62, 70); if (two(a)) { n('spouseSS', need0); n('spouseClaimAge', need1, 62, 70); }
    c('_pen'); if (a._pen === 'yes') { n('pension', need1, 1, 1e8); n('pensionStartAge', need1, 40, 90); } if (two(a)) { c('_pen2'); if (a._pen2 === 'yes') { n('spousePension', need1, 1, 1e8); n('spousePensionStartAge', need1, 40, 90); } }
    c('_state'); if (a._state === 'yes') n('stateTaxRate', need1, 0, 15);
  }
  const extra = { 1: ['_leave'], 2: ['salaryGrowth', 'spouseSalaryGrowth', '_lump', 'windfallAge'], 3: ['spendingReductionPercent', 'spendingReductionAge'], 4: ['healthBefore', 'spouseHealthBefore', 'healthFrom65', 'spouseHealthFrom65', 'healthIncome'], 5: ['partTimeIncome', 'partTimeStartAge', 'partTimeEndAge'],
    6: ['inflation', 'stockReturn', 'bondReturn', 'stockAllocation', 'glidePathEndStock', 'healthcareInflation', 'endAge'] }[step] || [];
  extra.forEach(k => { if (S.raw[k] !== undefined) e[k] = 'Type a number, or leave it empty.'; });
  if (step === 2 && a._lump > 0 && a.windfallAge != null && a.windfallAge <= a.currentAge) e.windfallAge = 'Use an age you haven\'t reached yet.';
  if (step === 5 && a.enablePartTime && !e.partTimeEndAge && val(a, 'partTimeEndAge') <= val(a, 'partTimeStartAge')) e.partTimeEndAge = 'This has to be later than the start.';
  const R = { inflation: [0, 15], stockReturn: [0, 15], bondReturn: [0, 15], stockAllocation: [0, 100], glidePathEndStock: [0, 100], healthcareInflation: [0, 15], endAge: [Math.max(70, (a.retireAge || 65) + 2, (a.currentAge || 0) + 3), 110], salaryGrowth: [0, 10], spouseSalaryGrowth: [0, 10], spendingReductionPercent: [0, 60] };
  extra.forEach(k => { if (R[k] && a[k] != null && !e[k] && (a[k] < R[k][0] || a[k] > R[k][1])) e[k] = `This has to be from ${R[k][0]} to ${R[k][1]}.`; });
  return e;
}
const firstGap = a => [1, 2, 3, 4, 5, 6].find(s => Object.keys(gaps(s, a)).length) || 0;

function healthEstimate(a, mine) {                                       // Compass's own figures for one person, a year. The other one's are set to $0 so the averages it reports are this person's
  const p = planOf(a), early = [p.retireAge < 65, p.hasPartner && p.spouseRetireAge < 65];
  if (p.hasPartner) Object.assign(p, mine ? { spouseHealthBefore: 0, spouseHealthFrom65: 0 } : { healthBefore: 0, healthFrom65: 0 });
  const c = pool.get('compute', p, { n: 500, rank: 2 }); if (!c) return null;
  return { before: early[mine ? 0 : 1] ? c.params.healthcare * early.filter(Boolean).length : null, after: c.params.healthcare65 * (p.hasPartner ? 2 : 1) };
}
const PLANS = (a, mine) => [...(two(a) ? [['partner', mine ? 'My partner\'s plan' : 'My plan', 'Through a job, a past employer or the military']] : []), ['own', mine ? 'A plan I buy' : 'A plan they buy', 'From healthcare.gov or an insurer'], ['retiree', 'A teacher, government or past employer\'s plan', 'Like TRS-Care. For retirees'], ['military', 'Military (TRICARE)', 'From a military retirement'], ['unsure', 'Not sure yet', 'Compass uses the price of a plan you buy']];
const sums = parts => parts.map(([n, v]) => `${n} ${usd(v)}`).join(' + ');

const BODY = {
  1(a) {
    return pick('_who', 'Who is this plan for?', [['me', 'Just me'], ['both', 'Me and a partner']]) + field('currentAge', { label: 'Your age', type: 'age' }) + field('retireAge', { label: 'The age you\'ll stop working', type: 'age', help: 'Already stopped? Use the age you turn next.' }) + (two(a) ? field('spouseAge', { label: 'Your partner\'s age', type: 'age' }) : '')
      + fold('s1', 'More about your plan', field('_leave', { label: 'Money you want to leave to family', type: 'usd', help: 'In today\'s dollars. Blank counts as none. A simulation then counts only if this much is left at the end.' }), setCount(['_leave']));
  },
  2(a) {
    const person = mine => {
      const K = mine ? { pay: 'salary', rate: 'savingsRate', emp: 'employerContributionRate', pre: 'userPreTax', roth: 'userRoth' } : { pay: 'spouseSalary', rate: 'spouseSavingsRate', emp: 'spouseEmployerContributionRate', pre: 'spousePreTax', roth: 'spouseRoth' }, has = a[K.pay] > 0, aMonth = has && a[K.rate] > 0 ? `That's about ${usd10(a[K.pay] * a[K.rate] / 1200)} a month. ` : '';
      return field(K.pay, { label: mine ? 'Your pay a year, before tax' : 'Your partner\'s pay a year, before tax', type: 'usd', none: true }) + (!mine && has ? field('spouseRetireAge', { label: 'The age they\'ll stop working', type: 'age', help: 'Retirement spending starts when the first of you stops.' }) : '')
        + (has ? field(K.rate, { label: mine ? 'How much of that pay you save' : 'How much of that pay they save', type: 'pct', none: true, after: `<p id="permonth-${K.rate}">${aMonth}Leave out money taken for a pension.</p>` }) + field(K.emp, { label: mine ? 'What your employer adds' : 'What their employer adds', type: 'pct', help: `% of pay. The match, if ${mine ? 'you' : 'they'} get one. Blank counts as none.` }) : '')
        + field(K.pre, { label: `In ${mine ? 'your' : 'their'} 401(k)s, 403(b)s and traditional IRAs`, type: 'usd', none: true, help: mine ? 'Savings you haven\'t paid tax on yet.' : '' }) + field(K.roth, { label: `In ${mine ? 'your' : 'their'} Roth accounts`, type: 'usd', none: true, help: mine ? 'Usually has Roth in the name.' : '' });
    };
    const dest = (k, t) => pick(k, t, [['pretax', 'Before tax'], ['roth', 'Roth'], ['split', 'Half and half']], { value: val(a, k) }), early = (stop, pre) => stop >= 54 && stop <= 59 && pre > 0;
    const r55 = (k, t) => pick(k, t, [['all', 'Yes, all of it'], ['no', 'No'], ['unsure', 'Not sure']], { value: val(a, k), help: 'Some work plans let you take money out without the 10% charge if you leave that job at 55 or later. Not sure counts as no.' });
    const inFold = (a.salary > 0 ? field('salaryGrowth', { label: 'Your raise each year', type: 'pct', help: 'Compass uses 2.5% if you leave this empty.' }) + dest('savingsDest', 'New savings go in') : '') + (two(a) && a.spouseSalary > 0 ? field('spouseSalaryGrowth', { label: 'Your partner\'s raise each year', type: 'pct', help: 'Compass uses 2.5% if you leave this empty.' }) + dest('spouseSavingsDest', 'Your partner\'s new savings go in') : '')
      + field('_lump', { label: 'Money coming once', type: 'usd', help: 'A house sale or an inheritance, after tax, in today\'s dollars. Blank counts as none.' }) + (a._lump > 0 ? field('windfallAge', { label: 'Your age when it comes', type: 'age', help: 'Compass uses 70 if you leave this empty.' }) : '')
      + (early(a.retireAge, a.userPreTax) ? r55('rule55', 'Can you use your 401(k) before 59½?') : '') + (two(a) && early(theirStop(a), a.spousePreTax) ? r55('spouseRule55', 'Can your partner use their 401(k) before 59½?') : '');
    return person(true) + field('taxable', { label: two(a) ? 'Everything else you\'ve both saved' : 'Everything else you\'ve saved', type: 'usd', none: true, help: 'Bank savings and investments outside retirement accounts.' }) + (two(a) ? '<hr>' + person(false) : '') + fold('s2', 'More about your savings', inFold, setCount(['salaryGrowth', 'spouseSalaryGrowth', 'savingsDest', 'spouseSavingsDest', '_lump', 'rule55', 'spouseRule55']));
  },
  3(a) {
    const parts = homeParts(a), home = parts ? parts.reduce((t, x) => t + x[1], 0) : 0, per = a.spending / 12, rent = a.housingType === 'rent', it = rent ? 'the rent' : 'the home costs', u = unit('spending'), said = u === 'month' ? per : per * 12;
    const sum = parts && a.spending > 0 ? `<p class="sum" id="sum">${sums(parts)} + everything else ${usd(per)} = <b>${usd(to(home + per, 1))} a month</b>, before health costs and tax.</p>${a.housingType === 'own' && a.mortgagePayment > 0 && !parts.some(x => x[0] === 'House payment') ? '<p>The house is paid off before you stop, so its payment isn\'t in this.</p>' : ''}` : '';
    const btn = !parts || !(a.spending > 0) || home < 1 ? '' : a._took ? `<p>We took ${usd(a._took)} a month out for ${it}. <button type="button" class="link" data-act="putback">Put it back</button></p>` : per > home ? `<button type="button" class="soft" data-act="takeout">My ${usd(said)} already includes ${it}</button>` : '';
    return pick('housingType', 'Your home', [['own', two(a) ? 'We own it' : 'I own it'], ['rent', two(a) ? 'We rent' : 'I rent']])
      + (rent ? field('monthlyRent', { label: x => 'Rent ' + x, type: 'usd', per: 'month', none: true }) : '')
      + (a.housingType === 'own' ? field('mortgagePayment', { label: x => 'House payment ' + x, type: 'usd', per: 'month', none: true, help: 'The whole amount you pay. None if it\'s paid off.' })
        + (a.mortgagePayment > 0 ? pick('paymentIncludes', 'Does that include property tax and home insurance?', [['yes', 'Yes, both'], ['no', 'No, I pay them myself']], { help: 'It often does. Your mortgage statement shows it as escrow.' }) + field('mortgageLastAge', { label: 'Your age when the house is paid off', type: 'age' }) : '')
        + field('propertyTax', { label: x => 'Property tax and home insurance ' + x, type: 'usd', per: 'year', none: true, help: a.mortgagePayment > 0 ? 'These go on after the house is paid off.' : 'These don\'t end when the house is paid off.' }) : '')
      + field('spending', { label: x => 'Everything else you spend ' + x, type: 'usd', per: 'year', help: 'As you\'d live once you stop work: food, utilities, cars, travel, fun. Not your home, health costs or income tax. Compass adds those.', after: `<div id="spendsum">${sum}${btn}</div>` })
      + fold('s3', 'More about your spending', pick('enableSpendingReduction', 'Will you spend less later on?', [['false', 'No'], ['true', 'Yes']], { value: val(a, 'enableSpendingReduction') }) + (a.enableSpendingReduction ? field('spendingReductionPercent', { label: 'How much less', type: 'pct', help: 'Compass uses 20% if you leave this empty.' }) + field('spendingReductionAge', { label: 'From what age', type: 'age', help: 'Compass uses 75 if you leave this empty.' }) : '')
        + pick('enableGuardrails', 'Cut back after bad years?', [['false', 'No'], ['true', 'Yes']], { value: val(a, 'enableGuardrails'), help: `If savings fall far, spending drops a step at a time, by up to ${100 - val(a, 'guardrailMinSpending')}%. Count it only if you could live on that.` }), setCount(['enableSpendingReduction', 'enableGuardrails']));
  },
  4(a) {
    const T = 'Compass\'s estimate', one = mine => {
      const stop = mine ? a.retireAge : theirStop(a), K = mine ? 'healthPlan' : 'spouseHealthPlan', B = mine ? 'healthBefore' : 'spouseHealthBefore', F = mine ? 'healthFrom65' : 'spouseHealthFrom65', e = stop >= 65 || a[K] ? healthEstimate(a, mine) : null, who = mine ? 'you' : 'your partner', pay = mine ? a.salary > 0 : a.spouseSalary > 0;
      const line = (t, v, typed) => `<li>${t}: <b>about ${v == null ? '…' : usd10(v / 12)} a month</b> ${tag(typed ? 'Your figure' : T)}</li>`;
      return `<h3>${mine ? 'You' : 'Your partner'}</h3>` + (stop < 65 ? pick(K, `What covers ${who} from ${stop} until Medicare at 65?`, PLANS(a, mine)) : `<p>${mine ? 'You stop' : 'Your partner stops'} at ${stop}, when Medicare is already there. Nothing to choose.</p>`)
        + `<ul class="plain">${pay ? `<li>Until ${who} ${mine ? 'stop' : 'stops'} at ${stop}, Compass adds nothing for ${mine ? 'your' : 'their'} health costs.</li>` : ''}${stop < 65 && a[K] ? line(`From ${stop} to 65`, e && e.before, a[B] != null) : ''}${stop >= 65 || a[K] ? line(`From ${Math.max(65, stop)}`, e && e.after, a[F] != null) : ''}</ul>`;
    };
    const more = mine => { const s = mine ? '' : 'spouse', k = x => s ? s + x : x.charAt(0).toLowerCase() + x.slice(1), w = mine ? 'Your' : 'Your partner\'s';
      return pick(k('HealthLevel'), `${w} doctor bills`, [['less', 'Less than most'], ['typical', 'Typical'], ['more', 'More than most']], { value: val(a, k('HealthLevel')) }) + pick(k('Health65Plan'), `${w} cover from 65`, [['auto', 'Compass picks'], ['advantage', 'Medicare Advantage'], ['medigap', 'Medicare with Medigap'], ['military', 'TRICARE For Life'], ['retiree', 'A retiree plan']], { value: val(a, k('Health65Plan')) })
        + field(k('HealthBefore'), { label: x => `${w} own figure before 65, ${x}`, type: 'usd', per: 'year', help: 'Insurance and doctor bills together. Leave it empty to use the estimate.' }) + field(k('HealthFrom65'), { label: x => `${w} own figure from 65, ${x}`, type: 'usd', per: 'year', help: 'Leave it empty to use the estimate.' }); };
    return '<p>These are in today\'s dollars. Compass has them grow 5% a year, faster than other prices, unless you change that.</p>' + one(true) + (two(a) ? '<hr>' + one(false) : '')
      + fold('s4', 'More about your health costs', more(true) + (two(a) ? more(false) : '') + field('healthIncome', { label: 'Income a year, for help with a plan you buy', type: 'usd', help: 'What your tax return would show in the years before 65. If it\'s low enough, Compass takes help with the price off. Leave it empty for no help.' }), setCount(['healthLevel', 'spouseHealthLevel', 'health65Plan', 'spouseHealth65Plan', 'healthBefore', 'spouseHealthBefore', 'healthFrom65', 'spouseHealthFrom65', 'healthIncome']));
  },
  5(a) {
    const ss = mine => { const k = mine ? 'ssBenefit' : 'spouseSS', pay = mine ? a.salary : a.spouseSalary;
      return field(k, { label: x => mine ? `Your check ${x}, if you start at 67` : `Your partner's check ${x}, if they start at 67`, type: 'usd', per: 'year', none: true, help: mine ? 'Your statement at ssa.gov shows it, before Medicare is taken out.' : 'None if they have none of their own. Compass adds a partner\'s share if one is due.',
        after: (pay > 0 ? `<button type="button" class="soft" data-act="estimate" data-k="${k}">I don't have it. Estimate it from ${mine ? 'my' : 'their'} pay.</button>` : '') + (a._est[k] ? `<p>Social Security's own formula, as if ${mine ? 'you' : 'they'} had earned today's pay for 35 years. Fewer years, or lower pay before, means a smaller check.</p>` : '') })
        + (mine && a.ssBenefit === 0 ? '' : field(mine ? 'ssClaimAge' : 'spouseClaimAge', { label: mine ? 'The age you\'ll start it' : 'The age they\'ll start it', type: 'age', help: 'From 62 to 70. The check is bigger for life if you wait. Compass adjusts it from 67.' })); };
    const pen = mine => { const P = mine ? ['_pen', 'pension', 'pensionStartAge', 'enablePensionCOLA', 'pensionLeft'] : ['_pen2', 'spousePension', 'spousePensionStartAge', 'enableSpousePensionCOLA', 'spousePensionLeft'];
      return pick(P[0], mine ? 'Will you get a pension?' : 'Will your partner get a pension?', [['no', 'No'], ['yes', 'Yes'], ['unsure', 'Not sure']], { help: mine ? 'Monthly pay for life from an employer or the military. Social Security and 401(k)s don\'t count. Not sure counts as none.' : '' })
        + (a[P[0]] === 'yes' ? field(P[1], { label: x => (mine ? 'Your pension ' : 'Their pension ') + x, type: 'usd', per: 'year', help: 'Use the amount for the option you expect to choose. Leaving money to a partner usually makes it smaller. This is the dollar amount on the day it starts.' }) + field(P[2], { label: 'The age it starts', type: 'age' })
          + pick(P[3], 'Does it go up as prices rise?', [['false', 'No'], ['true', 'Yes']], { value: val(a, P[3]), help: 'Many military and government pensions do. Most company ones, and Texas teachers\', don\'t.' })
          + (two(a) ? pick(P[4], mine ? 'If you die first, how much of it goes on to your partner?' : 'If your partner dies first, how much of it goes on to you?', [['100', 'All of it'], ['75', 'Three quarters'], ['50', 'Half'], ['0', 'None'], ['null', 'Not sure']], { value: String(val(a, P[4])), help: 'Not sure counts as half.' }) : '') : ''); };
    return '<h3>Social Security</h3>' + ss(true) + (two(a) ? ss(false) : a._who === 'me' ? '<p class="note">Widowed, or divorced after 10 years of marriage? You may qualify on their record. Ask Social Security; Compass doesn\'t work it out.</p>' : '') + '<hr><h3>Pensions</h3>' + pen(true) + (two(a) ? pen(false) : '')
      + '<hr><h3>State tax</h3>' + pick('_state', 'Does your state tax retirement income?', [['no', 'No'], ['yes', 'Yes'], ['unsure', 'Not sure']], { help: 'No in states without an income tax, like Texas and Florida. Illinois, Pennsylvania, Mississippi and Iowa don\'t tax most of it either. Not sure counts as no.' }) + (a._state === 'yes' ? field('stateTaxRate', { label: 'Your state\'s income tax rate', type: 'pct', help: 'Compass takes off deductions and Social Security first.' }) : '')
      + fold('s5', 'More about your income', pick('enablePartTime', 'Part-time work after you stop?', [['false', 'No'], ['true', 'Yes']], { value: val(a, 'enablePartTime') }) + (a.enablePartTime ? field('partTimeIncome', { label: 'What it pays a year', type: 'usd' }) + field('partTimeStartAge', { label: 'From age', type: 'age' }) + field('partTimeEndAge', { label: 'Until age', type: 'age' }) : '')
        + (a.salary > 0 ? pick('jobNoSS', 'Does your job take out Social Security tax?', [['false', 'Yes, or not sure'], ['true', 'No']], { value: val(a, 'jobNoSS'), help: 'Many Texas teachers\' jobs don\'t.' }) : ''), setCount(['enablePartTime', 'jobNoSS']));
  },
  6(a) {
    const f = (k, label, type, help) => field(k, { label, type, help, tag: a[k] == null || a[k] === ZERO[k] ? 'Compass\'s figure' : 'Yours' });
    ASSUMED.forEach(k => { if (a[k] == null && S.raw[k] === undefined && document.activeElement !== $('#f-' + k)) a[k] = ZERO[k]; });
    return '<p>Nobody knows these. Change one if you have a reason to.</p><h3>Prices and returns</h3>' + f('inflation', 'Prices rise each year', 'pct') + f('healthcareInflation', 'Health costs rise each year', 'pct') + f('stockReturn', 'Stocks return each year, on average', 'pct', 'Before prices rise. Good and bad years swing widely around this.') + f('bondReturn', 'Bonds return each year, on average', 'pct')
      + '<h3>How your savings are invested</h3>' + f('stockAllocation', 'Share in stocks now', 'pct') + f('glidePathEndStock', 'Share in stocks at the end', 'pct', 'It moves there a little each year.')
      + '<h3>Plan length</h3>' + f('endAge', 'Plan to age', 'age', 'Everyone is counted as living this long.') + (two(a) && a.spouseAge < a.currentAge ? pick('coverPartner', 'Keep going until your partner gets there too?', [['true', 'Yes'], ['false', 'No']], { value: val(a, 'coverPartner') }) : '')
      + '<h3>Taxes</h3><p>Today\'s federal tax law, with brackets that rise 2.5% a year. Your state\'s rate is in step 5.</p><button type="button" class="soft" data-act="defaults">Use Compass\'s figures for all of these</button>';
  },
  7() {
    return S.earlier.length ? `<p>Your last ${S.earlier.length > 1 ? S.earlier.length + ' plans' : 'plan'} from before you tapped Keep. They stay in this browser.</p><ol class="earlier">${S.earlier.map((v, i) => { const s = scores(planOf(v.A), 5); return `<li><div><b>${s ? s.score + '%' : '…'}${s && s.alone ? `, alone ${s.alone.score}%` : ''}</b><span>${esc(new Date(v.t).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }))}. Then you kept: ${esc(v.what)}.</span></div><button type="button" class="soft" data-act="goback" data-i="${i}">Go back to this one</button></li>`; }).join('')}</ol>`
      : '<p>Nothing here yet. When you keep a change, the plan you had before goes on this list. It holds the last five.</p>';
  }
};
const ASSUMED = ['inflation', 'healthcareInflation', 'stockReturn', 'bondReturn', 'stockAllocation', 'glidePathEndStock', 'endAge'];
function numbersPage() {
  const a = S.A, k = S.step, gap = firstGap(a), top = S.done ? 7 : gap || 5, items = STEPS.map((t, i) => [i + 1, t]).filter(([n]) => S.done || n <= 5);
  const nav = `<ol class="steps">${items.map(([n, t]) => { const closed = !S.done && n > top; return `<li><button type="button" data-act="step" data-n="${n}" ${n === k ? 'aria-current="step"' : ''} ${closed ? 'disabled' : ''}><i aria-hidden="true">${n <= 5 ? n : '·'}</i>${t}</button></li>`; }).join('')}</ol>`;
  const err = Object.keys(S.errs).length;
  return `<div class="numbers"><nav class="stepnav" aria-label="Steps">${isWide() ? nav : fold('steps', k <= 5 ? `Step ${k} of 5: ${STEPS[k - 1]}` : STEPS[k - 1], nav)}</nav>
    <form class="stepbody" novalidate><h1 tabindex="-1" id="head">${STEPS[k - 1]}</h1>${BODY[k](a)}
    ${err ? `<p class="err big" role="alert">${err === 1 ? 'One box still needs you.' : err + ' boxes still need you.'}</p>` : ''}
    <div class="go">${k > 1 && k <= 5 ? '<button type="button" class="soft" data-act="prev">Back</button>' : ''}${k < 5 ? '<button type="submit" class="main">Next</button>' : k === 5 ? '<button type="submit" class="main">See my results</button>' : ''}${S.done && k !== 5 ? '<button type="button" class="soft" data-act="toresults">See my results</button>' : ''}</div>
    ${S.done ? '<p class="closed">Yearly update, and saving or loading a file: Not in this mockup.</p>' : ''}</form></div>`;
}

/* ---------- 7. Results: always the saved plan, in today's dollars ---------- */
const wait = (h, t) => `<div class="wait" style="min-height:${h}px">${t || 'Working it out'}</div>`;
const about = s => s.sure ? s.score + '%' : `<span class="about">about ${s.score}%</span>`;
const sec = (t, body, id) => `<section class="sec" ${id ? `id="${id}"` : ''}><h2>${t}</h2>${body}</section>`;
const kv = rows => `<dl class="kv">${rows.map(([k, v, c]) => `<div${c ? ` class="${c}"` : ''}><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>`;
const ends = p => p.legacyGoal ? `, and ${usd(to(p.legacyGoal / Math.pow(1 + p.inflation / 100, endOf(p) - p.currentAge), 100))} is left` : '';

// One measure for everything on this page: the share of simulations in which the money lasts. The goal is 90%.
function scoreBlock(p, s, f) {
  const w = wordOf(s.exact);
  return `<div class="scores"><div class="big"><b>${about(s)}</b><span>of the simulations: you have enough money until ${endWords(p)}${ends(p)}. <strong>The goal is 90%.</strong>${p.enableGuardrails ? ' In some of them you cut back.' : ''}</span></div>${curve(p, f)}</div>`;
}
/* The share of simulations with enough money so far, birthday by birthday. It starts at 100 and ends at the score. f2 is the same plan with changes. */
const madeIt = (p, f) => { const first = Math.min(p.retireAge, p.hasPartner ? onYours(p, p.spouseRetireAge) : 999), end = endOf(p), from = clamp(first, p.currentAge, end - 1), pts = []; let bad = 0; for (let a = p.currentAge; a <= end; a++) { if (a > p.currentAge) bad += f.runsShort.ages[a - 1] || 0; if (a >= from) pts.push([a, 100 - 100 * bad / f.n]); } return pts; };
function curve(p, f, q, g) {
  if (!f || (q && !g)) return wait(230, 'Drawing the picture'); const A = madeIt(p, f), B = q ? madeIt(q, g) : null, W = 340, H = 178, L = 44, R = 52, T = 16, lo = Math.min(A[0][0], B ? B[0][0] : 999), hi = endOf(p), x = a => L + (a - lo) / (hi - lo) * (W - L - R), y = v => T + (100 - v) / 100 * (H - T);
  const path = P => P.map(([a, v], i) => (i ? 'L' : 'M') + x(a).toFixed(1) + ' ' + y(v).toFixed(1)).join(''), last = P => P[P.length - 1][1], n0 = a => Math.floor(a + 1e-9), main = B || A, end = n0(last(main)), was = n0(last(A)), nine = paidUntil(B ? g : f, .9), every = hi - lo > 34 ? 10 : 5;
  const fixed = [lo, hi].concat(nine !== null && nine > lo ? nine : []), room = Math.max(3, (hi - lo) * .1), ticks = fixed.filter(a => a === nine || nine === null || Math.abs(a - nine) >= room || a === hi && hi - nine >= room);   // no tick at the age of 90: the goal is also 90
  for (let a = Math.ceil(lo / every) * every; a < hi; a += every) if (a !== 90 && ticks.every(b => Math.abs(a - b) >= room)) ticks.push(a);
  let t = ''; for (const a of ticks) t += `<text ${a === nine ? 'class="nine"' : ''} x="${x(a).toFixed(1)}" y="${H + 18}" text-anchor="middle">${a}</text>`;
  for (const v of [0, 50, 100]) t += `<text x="${L - 6}" y="${y(v) + 5}" text-anchor="end">${v}%</text><line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}"/>`;
  const e = clamp(y(last(main)), T + 6, H - 4), goalLow = Math.abs(e - y(90)) < 17 ? (e <= y(90) ? y(90) + 19 : y(90) - 5) : y(90) + 5;
  const mark = nine !== null && nine > lo ? `<line class="drop" x1="${x(nine)}" x2="${x(nine)}" y1="${y(90)}" y2="${H}"/><circle class="dot9" cx="${x(nine)}" cy="${y(90)}" r="4.5"/>` : '';
  const area = path(main) + `L${x(hi).toFixed(1)} ${H}L${x(main[0][0]).toFixed(1)} ${H}Z`, v9 = nine === null ? 0 : n0(main.find(m => m[0] === nine)[1]), say = nine === null ? `You have enough money in at least 90% of the simulations at every age. At ${hi} it's ${end}%.` : nine <= lo + 1 ? `The money starts running out almost at once. At ${hi}, you still have enough in ${end}% of the simulations.` : `At ${nine}, you still have enough money in ${v9}% of the simulations. At ${hi}, that's down to ${end}%.`;
  return `<figure class="curve"><figcaption>How often you still have enough money, by age</figcaption><svg class="chart" viewBox="0 0 ${W} ${H + 40}" role="img" aria-label="A line by your age, ${lo} to ${hi}. ${B ? `Your plan ends at ${was}%. With these changes it ends at ${end}%.` : `It ends at ${end}%.`} ${say} The goal is 90% or more at the end.">${t}<path class="area" d="${area}"/><line class="goal" x1="${L}" x2="${W - R}" y1="${y(90)}" y2="${y(90)}"/>${mark}${B ? `<path class="line old" d="${path(A)}"/>${Math.abs(y(last(A)) - e) > 18 ? `<text class="olds" x="${x(hi) + 7}" y="${clamp(y(last(A)) + 5, T + 5, H)}">${was}%</text>` : ''}` : ''}<path class="line" d="${path(main)}"/><circle class="end" cx="${x(hi)}" cy="${y(last(main))}" r="5.5"/><text class="endn" x="${x(hi) + 9}" y="${e + 7}">${end}%</text>${Math.abs(goalLow - y(90) - 5) < 1 ? `<text class="goalt" x="${x(hi) + 7}" y="${y(90) + 5}">90%</text>` : ''}<text x="${(L + W - R) / 2}" y="${H + 37}" text-anchor="middle">Your age</text></svg>
    <p class="key2"><span class="k-goal">The goal: 90%</span>${B ? '<span class="k-old">Your plan now</span><span class="k-new">With these changes</span>' : ''}</p>${`<p>${say}</p>`}</figure>`;
}
const gauge = (a, b) => `<span class="gauge" aria-hidden="true"><i class="g0" style="width:${Math.min(a, b)}%"></i>${b > a ? `<i class="g1" style="width:${b - a}%"></i>` : ''}<u></u></span>`;
function aloneBlock(p, s) {
  if (!s.alone) return ''; const c = s.alone, n = s.sure ? c.score : c.score;
  return `<div class="scores2"><div class="big second"><b>${s.sure ? n + '%' : `<span class="about">about ${n}%</span>`}</b><span>for ${who2(c)}. The same simulations, and the same goal.</span></div>${gauge(n, n)}</div>`
    + fold('second', 'What changes for the one left', `<p>The same plan and the same simulations, except that one of you dies at ${c.age} and the other carries on alone. The one left keeps the bigger Social Security check, spends 20% less, and pays for one person's health. ${(c.who === 'user' ? p.pension : p.spousePension) > 0 ? 'Of the pension, ' + ((c.who === 'user' ? p.pensionLeft : p.spousePensionLeft) === null ? 'half goes on, because the plan doesn\'t say' : (c.who === 'user' ? p.pensionLeft : p.spousePensionLeft) + '% goes on') + '. ' : ''}It counts every year, including those before the death. Compass tests both deaths and shows the weaker one.</p>`);
}
const keepsComing = p => { const ss = p.ssBenefit > 0 || (p.hasPartner && p.spouseSS > 0), pen = p.pension > 0 || (p.hasPartner && p.spousePension > 0), c = ss && pen ? 'Social Security and pensions keep' : ss ? 'Social Security keeps' : pen ? 'Pensions keep' : ''; return c ? `<p>Running out means your savings are gone. ${c} coming.</p>` : ''; };
function month(p, isLow, t) {
  const n = normalAge(p); if (!t) return sec('A normal month, at ' + n, wait(150));
  const rows = rowsOf(t), m = rows.find(r => r.age === n); if (!m) return '';
  const one = !p.hasPartner && !(p.pension > 0), name = one ? 'Your check' : 'Your checks', gap = Math.max(0, m.bills - m.checks - m.pay), firstOut = t.firstShortfallAge, before = rows.filter(r => r.age < n).sort((x, y) => y.savings - x.savings)[0];
  const over = m.checks + m.pay >= m.bills, gone = firstOut != null && firstOut <= n;
  let more = ''; if (firstOut != null && (isLow || gone)) more = `<p>At this pace savings are used up at ${firstOut}.</p>`;
  else if (before && before.savings > gap * 1.1 && before.savings - gap > 100) more = `<p>Hardest at ${before.age}, ${before.checks < 1 ? 'before your checks start' : 'before every check has started'}: savings pay about ${usd10(before.savings)}.</p>`;
  return sec('A normal month, at ' + n, kv([['Bills, tax included', usd10(m.bills)], [name, usd10(m.checks)], ...(m.pay > 5 ? [['Pay', usd10(m.pay)]] : []), over ? ['Left over', usd10(m.checks + m.pay - m.bills)] : [gone ? 'Left for savings to pay' : 'From savings', usd10(to(m.bills, 10) - to(m.checks, 10) - to(m.pay, 10)), 'total']]) + more + '<p class="fine">In a steady run of markets, with no good or bad years.</p>', 'month');
}
/* The picture: a rough run of markets, year by year. Each bar is one year's bills, cut by what pays them. */
function picture(p, t, f, id, floor) {
  const head = 'Your money, year by year'; if (!t || !f) return sec(head, wait(300));
  const rows = rowsOf(t.rough), top = Math.max(floor || 0, ...rows.map(r => r.bills)), n = rows.length, W = 340, H = 190, L = 56, bw = (W - L) / n, y = v => H - v / top * (H - 14), red = (rows.find(r => r.unpaid > .5) || {}).age, nine = paidUntil(f, .9);
  const G = [['checks', r => Math.min(r.bills, r.checks)], ['pay', r => Math.min(Math.max(0, r.bills - r.checks), r.pay)], ['savings', r => Math.max(0, r.savings - r.unpaid)], ['unpaid', r => Math.min(r.unpaid, r.savings)]];
  let svg = ''; rows.forEach((r, i) => { let at = 0; for (const [c, g] of G) { const v = g(r); if (v < top * .002) continue; svg += `<rect class="c-${c}" ${c === 'unpaid' ? `fill="url(#hatch-${id})"` : ''} x="${(L + i * bw + bw * .1).toFixed(1)}" y="${y(at + v).toFixed(1)}" width="${(bw * .8).toFixed(1)}" height="${(y(at) - y(at + v)).toFixed(1)}"/>`; at += v; } });
  const every = n > 34 ? 10 : 5; rows.forEach((r, i) => { if (r.age % every === 0) svg += `<text x="${(L + (i + .5) * bw).toFixed(1)}" y="${H + 17}" text-anchor="middle">${r.age}</text>`; });
  const nice = to(top / 2, 1000) || to(top / 2, 500) || top / 2; for (const v of [nice, nice * 2]) if (v <= top) svg += `<line x1="${L}" x2="${W}" y1="${y(v)}" y2="${y(v)}"/><text x="${L - 5}" y="${y(v) + 5}" text-anchor="end">${short(v)}</text>`;
  const usePay = rows.some(r => r.pay > 5), short1 = rows.filter(r => r.unpaid > .5), part = short1.length ? Math.round(100 * short1.reduce((q, r) => q + (1 - r.unpaid / r.bills), 0) / short1.length) : 0;
  const say = red == null ? 'The money lasts every year.' : red === nine ? `The money runs out at ${red}. From then on, your checks still pay about ${part}% of the bills.` : 'The money runs out in the later years.';
  return sec(head, `<svg class="chart" viewBox="0 0 ${W} ${H + 24}" role="img" aria-label="Bars by your age, ${rows[0].age} to ${rows[n - 1].age}, showing what pays each year's bills in a rough run of markets. ${say}"><defs><pattern id="hatch-${id}" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="5" height="5" fill="#9c4b3e"/><line x1="0" y1="0" x2="0" y2="5" stroke="#f6f2ea" stroke-width="1.6"/></pattern></defs>${svg}</svg>
    <p class="key"><span class="k-checks">Checks</span>${usePay ? '<span class="k-pay">Pay</span>' : ''}<span class="k-savings">Savings</span>${red != null ? '<span class="k-unpaid">Not covered</span>' : ''}<span class="k-none">Bills a month, by your age</span></p><p>A rough run of markets: 90% of the simulations do better. ${say}</p>`);
}
function effectWords(h, x) {                                              // for a score under 5: how far the money goes, not the score
  const w = h.was, r = x.r || x, out = [], y = a => a === null ? 'the end' : a;
  if (r.until !== w.until) out.push(['money lasts until', y(w.until), y(r.until)]); if (r.share !== w.share && (!out.length || !x.r)) out.push(['check pays', w.share + '%', r.share + '%']);
  if (r.s.score >= LOW) out.push(['score', w.s.score + '%', r.s.score + '%']);
  return out;
}
const of100 = '<b>%</b>';      // follows a bare number
const arrow = (a, b, unit = '') => `<span class="arrow"><span>${a}</span> <span aria-hidden="true">→</span><span class="sr"> to </span> <b>${b}</b>${unit}</span>`;
function helpBlock(a, isLow, h, extra) {
  const t = isLow ? 'What would help most' : 'What gets you closer to 90%'; if (!h) return sec(t, wait(300, 'Working out what each change would do'));
  if (!h.top.length) return sec(t, '<p>None of the changes Compass tries would add a point.</p><button type="button" class="soft" data-act="toall">See all changes</button>');
  const pair = r => `<span><span class="sr">${h.was.s.score}% to </span><b>${r.s.score}</b>${of100}</span>`, low = x => effectWords(h, x).map(([k, u, v, n]) => `<span class="al"><small>${k}</small> ${arrow(u, v, n || '')}</span>`).join('');
  const li = (title, x) => { const r = x.r || x; return `<li><span class="t">${title}</span><span class="fx">${isLow ? low(x) : pair(r)}</span>${isLow ? '' : gauge(h.was.s.score, r.s.score)}</li>`; };
  const ssNote = h.top.filter(x => x.l.kind === 'ss' && !isLow).map(x => ssShorter(planOf(a), x.r.p)).join('');
  const name = x => ({ stop: 'stopping at ' + x.v, stop2: 'your partner stopping at ' + x.v, part: 'the part-time work', rent: `paying ${usd10(a.monthlyRent - x.v)} a month less rent`, spend: `spending ${usd10(a.spending / 12 - x.v)} a month less`, ss: 'your Social Security at 70', ss2: 'their Social Security at 70', save: 'saving ' + x.v + '% of your pay', save2: 'your partner saving ' + x.v + '%' }[x.l.id]);
  const both = h.together ? li(h.sameThree ? `All ${h.joint.length === 2 ? 'two' : 'three'} together` : cap(list(h.joint.map(name))) + ', together', h.together) : '';
  return sec(t, (isLow && h.top.every(x => x.r.s.score < LOW) ? `<p>None of these is enough on its own, but each makes your money last longer. The ages are how long it lasts in 90% of the simulations.</p>` : '') + (isLow ? '' : `<p class="key3"><span class="k-now">Now, ${h.was.s.score}%</span><span class="k-then">With the change</span><span class="k-90">The goal, 90%</span></p>`) + `<ul class="moves">${h.top.map(x => li(x.l.add(x.v, a), x)).join('')}${both ? both.replace('<li>', '<li class="all">') : ''}</ul>${!isLow && h.together && h.together.s.alone ? `<p>${h.joint.length === 2 ? 'Both' : 'All three'} would take ${h.together.s.alone.who === 'user' ? 'your partner' : 'you'} alone from ${h.was.s.alone.score}% to ${h.together.s.alone.score}%.</p>` : ''}${extra || ''}${ssNote}<div class="go"><button type="button" class="main" data-act="trythese">Try these</button><button type="button" class="soft" data-act="toall">See all changes</button></div>`, 'help');
}
// Waiting for Social Security spends savings sooner. Say so when it shortens the 9-in-10 age.
function ssShorter(p, q) { const f = futures(p, 30), g = futures(q, 31); if (!f || !g) return ''; const a = paidUntil(f, .9), b = paidUntil(g, .9); return b !== null && (a === null || b < a) ? `<p class="fine">Waiting for Social Security has a catch. Savings drop faster at first, so a bad run of markets can hurt sooner.</p>` : ''; }
function estimateLine(a, p, s) {
  const ks = ['ssBenefit', 'spouseSS'].filter(k => a._est[k] && p[k] > 0); if (!ks.length) return a._ask && a[a._ask] === 'unsure' ? `<p class="guess">Built on an estimate: ${a._ask === 'healthPlan' ? 'your' : 'your partner\'s'} health insurance before 65. Compass uses the price of a plan you buy. <button type="button" class="link" data-act="step" data-n="4">Put in the real one</button></p>` : '';
  const q = { ...p }; ks.forEach(k => { q[k] = p[k] * .8; }); const r = scores(q, 12), n = ks.length === 2 ? 'your Social Security and your partner\'s' : ks[0] === 'ssBenefit' ? 'your Social Security' : 'your partner\'s Social Security';
  return `<p class="guess">Built on an estimate: ${n}. ${r ? s.score === r.score ? `If the check is 20% smaller, your score stays ${s.score}%.` : `If the check is 20% smaller, ${s.score}% becomes ${about(r)}.` : 'Working out what a smaller check would do.'} <button type="button" class="link" data-act="step" data-n="5">Put in the real one</button></p>`;
}
function changeLine() {
  const c = S.change; if (!c) return ''; const p = planOf(c.from), q = planOf(S.A), x = scores(p, 1), y = scores(q, 0); let move = '…';
  if (x && y) { if (x.exact < LOW && y.exact < LOW) { const f = futures(p, 2), g = futures(q, 2); if (f && g) { const u = paidUntil(f, .9), v = paidUntil(g, .9); move = u === v ? `Your score stays ${y.score}%.` : `Money lasts until ${u === null ? 'the end' : u} → ${v === null ? 'the end' : v}.`; } } else move = c.kind === 'edit' ? x.score === y.score ? `Your score stays ${y.score}%.` : `Your score went from ${about(x)} to ${about(y)}.` : `${about(x)} → ${about(y)}.`; }
  return `<div class="changed">${{ kept: '<b>Kept.</b> ', undone: '<b>Undone.</b> ', back: '<b>Back to an earlier plan.</b> ', edit: '' }[c.kind]}<span>${move}</span> <button type="button" class="link" data-act="undo">${c.kind === 'undone' ? 'Put it back' : 'Undo'}</button></div>`;
}
function resultsPage() {
  const a = S.A, p = planOf(a), s = scores(p, 0); let h = `<p class="kicker">Your saved plan, in today's dollars</p>` + changeLine();
  if (!s) return h + `<h1 id="head" tabindex="-1">Working out your plan</h1>` + wait(420, 'Running 5,000 simulations');
  if (!s.sure) return h + `<h1 id="head" tabindex="-1">Working out your plan</h1>` + scoreBlock(p, s, futures(p, 1)) + aloneBlock(p, s) + wait(300, 'Still working. The score settles in a moment');
  const isLow = lowMode(p, s), w = wordOf(s.exact), strong = s.exact >= 90, solid = strong && (!s.alone || s.alone.exact >= 90), f = futures(p, 1), safe = pool.get('safe', p, { rank: 4 }), t = tables(p, 3), weak = s.alone && WORDS.indexOf(wordOf(s.alone.exact)) > WORDS.indexOf(w) && wordOf(s.alone.exact)[1] !== w[1];
  const checks = p.hasPartner || p.pension > 0 ? 'checks pay' : 'check pays', n = normalAge(p), st = isLow ? steady(p, 2) : null, share = isLow ? checkShare(p, n, 2) : 0, helps = solid ? null : helpers(a, isLow);
  let line = w[2]; if (isLow && lifelong(p)) line += p.ssBenefit > 0 || (p.hasPartner && p.spouseSS > 0) ? ' Your Social Security doesn\'t.' : ' Your pension doesn\'t.'; if (solid) line += ' You can stop here.';
  if (goalMissed(p, s)) line = 'In most simulations that miss the goal, the money lasts, but you leave less than you want to.';
  if (weak) line += s.alone.who === 'user' ? ' The weaker case is your partner on their own.' : ' The weaker case is you on your own.';
  h += estimateLine(a, p, s) + `<h1 id="head" tabindex="-1">${line}</h1><p>Compass ran your plan through 5,000 simulations, with good markets and bad.</p>`;
  const far = () => {
    const title = strong && solid ? 'Room to spare' : 'How far off', E = p.spending; if (!safe) return strong ? sec(title, wait(96)) : '<p class="fine">Working out what spending alone would take.</p>';
    if (!safe.sustainableChecked) return ''; const S1 = safe.sustainableSpending;
    if (strong) {
      const more = Math.floor((S1 - E) / 120) * 10, e = f && f.balances[f.balances.length - 1], left = e && e.middle >= 10000 ? `<p>Left at ${endOf(p)}: ${e.low >= 10000 ? `more than ${bigDown(e.low)} in 90% of the simulations, more than ${bigDown(e.middle)} in half.` : `more than ${bigDown(e.middle)} in half of the simulations.`}</p>` : '';
      return sec(title, (solid ? '' : `<p>${s.alone.who === 'user' ? 'Your partner' : 'You'} alone would be at ${s.alone.score}%, not 90%.</p>`) + (more >= 10 ? `<p>You could spend ${safe.sustainableCapped ? 'at least' : 'about'} <b>${usd(more)} a month more</b> and ${p.hasPartner ? 'the two of you would still be at 90%' : 'still be at 90%'}.</p>` : `<p>There's no room to spend more and stay at 90%.</p>`) + left);
    }
    const cut = E - S1; if (!S1 || cut > E * .4) return `<p>Spending cuts alone can't get ${p.hasPartner ? 'the two of you' : 'you'} to 90%.</p>`;
    return `<p>On spending alone, about <b>${usd10(cut / 12)}</b> a month less would get ${p.hasPartner ? 'the two of you' : 'you'} to 90%.</p>`;
  };
  const could = () => {
    const l1 = lever('stop'), l2 = lever('stop2'), d = {}; for (const l of [l1, l2]) if (l.has(a)) { const v = suggested(l, a, true); if (v !== null) d[l.id] = v; }
    const ks = Object.keys(d); if (!ks.length) return `<section class="sec"><button type="button" class="soft" data-act="toall">Try something else</button></section>`;
    const r = scores(planOf(withChanges(a, d)), 6), title = ks.length === 2 ? d.stop === d.stop2 ? `Both stop at ${d.stop}?` : `Both stop a year earlier, at ${d.stop} and ${d.stop2}?` : d.stop ? `Stop at ${d.stop}?` : `Your partner stops at ${d.stop2}?`;
    return sec('Could you…', `<ul class="moves"><li><span class="t">${title}</span><span class="fx">${r ? `<span>${arrow(s.score + '%', about(r))}</span>${r.alone ? `<span class="al"><small>alone</small> ${arrow(s.alone.score + '%', (r.sure ? '' : 'about ') + r.alone.score + '%')}</span>` : ''}` : '…'}</span></li></ul><button type="button" class="soft" data-act="trysooner">Try something else</button>`);
  };
  const what = () => { if (!safe) return sec('What could change this', wait(90)); const x = safe.whatIf || {}, rows = []; if (x.ssCut) rows.push([`Social Security cut ${x.ssCut.percent}% from ${x.ssCut.year}`, x.ssCut.rate + '%']); if (x.health) rows.push(['Health costs run high', x.health.rate + '%']); return rows.length ? sec('What could change this', kv(rows) + `<p class="fine">Your score in each case, instead of ${s.score}%.</p>`) : '<p>Nothing else tested for this plan.</p>'; };
  const more = fold('money', 'Your money, year by year', S.open.has('money') ? picture(p, t, f, 'r') : '') + fold('monthly', 'A normal month', S.open.has('monthly') ? month(p, isLow, t && t.average) : '') + fold('could', 'What could lower your score', S.open.has('could') ? what() : '');
  h += scoreBlock(p, s, f);
  if (isLow) h += (st && lifelong(p) ? `<p class="lead">From ${n} on, your ${checks.split(' ')[0]} ${p.hasPartner || p.pension > 0 ? 'pay' : 'pays'} ${shareWords(share)} your bills, for life, even with savings gone.</p>` : st ? '' : wait(50)) + aloneBlock(p, s) + helpBlock(a, true, helps, far())
      + sec('Outside Compass', `<ul class="plain">${!p.hasPartner ? '<li>Widowed, or divorced after 10 years of marriage? Ask Social Security about their record.</li>' : ''}<li>Your Area Agency on Aging can help you look for help with rent, food and Medicare.</li></ul>`);
  else h += (strong ? '' : keepsComing(p)) + aloneBlock(p, s) + (strong ? far() : '') + (solid ? could() : helpBlock(a, false, helps, strong ? '' : far()));
  h += folds(a, p, s, t, more);
  return h + '<p class="closed">Save and Load: Not in this mockup. Your plan stays in this browser.</p>';
}
function folds(a, p, s, t, more) {
  const eff = (label, o) => { const r = S.open.has('assumed') && scores({ ...p, ...o }, 40, true); return `<li>${label}: <b>${r ? r.score + '%' : '…'}</b></li>`; }, H = S.open.has('health') ? [healthEstimate(a, true), p.hasPartner ? healthEstimate(a, false) : null] : [];
  const who = (n, stop, e, B, F) => `<li><b>${n}</b>. ${!e ? '…' : (stop < 65 ? `From ${stop} to 65: about ${usd10(e.before / 12)} a month${a[B] != null ? ', your figure' : ''}. ` : '') + `From ${Math.max(65, stop)}: about ${usd10(e.after / 12)} a month${a[F] != null ? ', your figure' : ''}.`}</li>`;
  return '<div class="folds">' + more + fold('assumed', 'What Compass assumed', `<ul class="plain"><li>Prices rise ${p.inflation}% a year. Health costs rise ${p.healthcareInflation}%.</li><li>Stocks return ${p.stockReturn}% a year on average, bonds ${p.bondReturn}%, with good and bad years.</li><li>Savings are ${p.stockAllocation}% in stocks now, moving to ${p.glidePathEndStock}%.</li><li>${p.hasPartner ? 'You both live' : 'You live'} until ${endWords(p)}.</li><li>Pay rises ${p.salaryGrowth}% a year until you stop. Today's tax law stays.</li><li>While you work, pay covers life. Compass counts spending from the year ${p.hasPartner ? 'the first of you stops' : 'you stop'}.</li><li>Money runs out in the first year when savings and checks can't cover every bill, tax included.</li><li>Care in a nursing home isn't counted.</li></ul><p>What a different guess would do to your score of ${s.score}%:</p><ul class="plain">${eff(`Prices rise ${p.inflation + 1}% a year`, { inflation: p.inflation + 1 })}${eff(`Stocks return ${p.stockReturn - 1}% a year`, { stockReturn: p.stockReturn - 1 })}${eff(`Health costs rise ${p.healthcareInflation + 1}% a year`, { healthcareInflation: p.healthcareInflation + 1 })}${eff(`${p.hasPartner ? 'You both live' : 'You live'} 3 years less`, { endAge: p.endAge - 3 })}</ul><button type="button" class="soft" data-act="step" data-n="6">Change these</button>`)
    + fold('health', 'Your health costs', `<ul class="plain">${who('You', p.retireAge, H[0], 'healthBefore', 'healthFrom65')}${p.hasPartner ? who('Your partner', p.spouseRetireAge, H[1], 'spouseHealthBefore', 'spouseHealthFrom65') : ''}</ul><p>In today's prices. Compass has them grow ${p.healthcareInflation}% a year.</p><button type="button" class="soft" data-act="step" data-n="4">Change these</button>`)
    + fold('table', 'Every year in a table', S.open.has('table') ? t ? yearTable(t) : wait(300) : '') + '</div>';
}
function yearTable(t) {
  const v = S.view || 'rough', all = S.allCols, d = r => r.inflation, C = all ? [['Age', r => r.age], ['Savings at start', r => r.startBalance / d(r)], ['Pay', r => r.wages / d(r)], ['Social Security', r => r.ss / d(r)], ['Pension and other', r => r.pensionOther / d(r)], ['Taken from savings', r => r.withdrawals / d(r)], ['Required by law', r => r.rmd / d(r)], ['Living, home, health', r => r.expenses / d(r)], ['Income tax', r => r.taxes / d(r)], ['Payroll tax', r => r.payrollTax / d(r)], ['Unpaid', r => r.unpaid / d(r)], ['Added while working', r => r.contributions / d(r)], ['Left over, saved', r => r.savedBack / d(r)], ['Gain or loss', r => r.growth / d(r)], ['Savings at end', r => r.endBalance / d(r)], ['Share in stocks', r => Math.round(r.stockAlloc * 100) + '%']]
    : [['Age', r => r.age], ['Bills', r => (r.expenses + r.taxes + r.payrollTax) / d(r)], ['Checks', r => (r.ss + r.pensionOther) / d(r)], ['Pay', r => r.wages / d(r)], ['Unpaid', r => r.unpaid / d(r)], ['Savings left', r => r.endBalance / d(r)]];
  const cell = (x, i) => i === 0 || typeof x === 'string' ? x : whole(x) === 0 ? '0' : (x < 0 ? '−' : '') + (all ? usd(to(x, 100)) : short(x)), rows = t[v].rows.filter(r => all || r.expenses > 0);
  return `<label class="sel">Run of markets <select data-view="1">${[['rough', 'Rough'], ['average', 'Steady'], ['strong', 'Strong']].map(([x, n]) => `<option value="${x}" ${x === v ? 'selected' : ''}>${n}</option>`).join('')}</select></label><p class="fine">A year, in today's dollars. Bills include tax.</p><div class="tablebox" tabindex="0" role="region" aria-label="Every year in a table"><table><thead><tr>${C.map(c => `<th scope="col">${c[0]}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${C.map((c, i) => i ? `<td>${cell(c[1](r), i)}</td>` : `<th scope="row">${c[1](r)}</th>`).join('')}</tr>`).join('')}</tbody></table></div><button type="button" class="soft" data-act="cols">${all ? 'Show 6 columns' : 'Show all 16 columns'}</button>`;
}

/* ---------- 8. Try changes ---------- */
const drafts = () => LEVERS.filter(l => l.id in S.D && l.has(S.A) && !sameNum(S.D[l.id], l.get(S.A)));
function tryPage() {
  const tagName = isWide() ? 'h2' : 'h1', title = `<${tagName} class="trytitle" id="tryhead" tabindex="-1">Try changes</${tagName}>`;
  const a = S.A, p = planOf(a), s = scores(p, 0); if (!s || !s.sure) return title + wait(300);
  const isLow = lowMode(p, s), easy = s.exact >= 90, on = drafts(), b = withChanges(a, S.D), q = planOf(b), any = on.length > 0, n = any ? scores(q, 7) : s;
  const f = futures(p, 6), g = futures(q, 8), un = x => { if (!x) return '…'; const u = paidUntil(x, .9); return u === null ? 'In 90% of simulations, the money lasts to the end' : `In 90% of simulations, the money lasts until you're ${u}`; }, sAge = Math.max(shareAge(p), shareAge(q)), sh = x => { const v = checkShare(x, sAge, 8); return v === undefined ? '…' : v + '%'; };
  const col = (t, x, fut, pl, c) => `<div class="col ${c}"><h3>${t}</h3>${x ? `<p class="n"><b>${about(x)}</b> <em>${wordOf(x.exact)[1]}</em></p>${x.alone ? `<p class="n2"><b>${x.sure ? x.alone.score + '%' : `<span class="about">about ${x.alone.score}%</span>`}</b> ${whose(x.alone)} <em>${wordOf(x.alone.exact)[1]}</em></p>` : ''}` : '<p class="n"><b>…</b></p>' + (s.alone ? '<p class="n2"><b>…</b> ' + whose(s.alone) + '</p>' : '')}${c === 'new' && on.some(l => l.id === 'cuts') && S.D.cuts > 0 ? `<p class="catch">Only if you could live on up to ${S.D.cuts}% less, sometimes for years</p>` : ''}${isLow ? `<p>${un(fut)}</p>` : ''}${isLow && lifelong(p) ? `<p>Checks for life pay ${sh(pl)} of the bills</p>` : ''}</div>`;
  let h = `${title}<div class="panel">${col('Your plan', s, f, p, 'was')}${any ? col('With these', n, g, q, 'new') : '<div class="col new empty"><h3>With these</h3><p>Nothing on yet. Add a change below.</p></div>'}<p class="goalline">The goal is 90%${s.alone ? ' for both scores' : ''}.</p></div>`;
  if (any) h += `<details class="fold" id="fold-pic" data-open="pic" ${S.open.has('pic') ? 'open' : ''}><summary><span>${any ? 'Picture with these changes' : 'Picture of your plan'}</span></summary><div class="fold-in">${S.open.has('pic') ? any ? curve(p, f, q, g) : curve(p, f) : ''}</div></details>`;
  if (any) h += `<h3 class="cap">On</h3><ul class="on">${on.map(l => {
    const v = S.D[l.id], dn = v - l.step(a) < l.min(a) - .005, up = v + l.step(a) > l.max(a) + .005, name = l.onOf ? l.onOf(l.set(b, v)) : l.on, zero = sameNum(l.get(a), 0) && l.other;
    const rest = { ...S.D }; delete rest[l.id]; delete rest['pen_' + l.id]; const w = n && n.sure ? scores(planOf(withChanges(a, rest)), 30, true) : null, lowNow = isLow && n && n.exact < LOW, gw = w && lowNow ? futures(planOf(withChanges(a, rest)), 31) : null, cw = gw ? checkShare(planOf(withChanges(a, rest)), sAge, 32) : 0, cn = gw ? checkShare(q, sAge, 32) : 0,
      none = w && w.score === n.score && (!w.alone || w.alone.score === n.alone.score) && (!lowNow || (gw && g && cw !== undefined && cn !== undefined && paidUntil(gw, .9) === paidUntil(g, .9) && cw === cn));
    const notes = [l.note && v > l.get(a) ? l.note() : '', l.id === 'cuts' && n && n.sure && w ? `${w.score}% → ${n.score}%, because you'd be living on up to ${v}% less, sometimes for years. Count it only if you could.` : '', none ? whyNothing(l, a, q, n) : '', l.kind === 'ss' && w && !isLow ? ssShorter(planOf(withChanges(a, rest)), q).replace(/<\/?p[^>]*>/g, '') : ''].filter(Boolean);
    const K = PENS[l.id], pen = K && a[K[2]] === 'yes' && a[K[0]] > 0 && v > a[K[1]] ? `<p class="fine">${S.D['pen_' + l.id] ? `${K[4]} pension now starts at ${v}. Ask what the new amount would be.` : `${K[4]} pension still starts at ${a[K[1]]}.`} <button type="button" class="link" data-act="pen" data-id="${l.id}">${S.D['pen_' + l.id] ? `Keep it at ${a[K[1]]}` : `Start it at ${v}?`}</button>${S.D['pen_' + l.id] ? '' : ' Ask what the new amount would be.'}</p>` : '';
    return `<li id="on-${l.id}"><div class="row"><span class="t">${name}${l.sub ? `<small>${l.sub}</small>` : ''}</span><span class="step"><button type="button" data-act="turn" data-id="${l.id}" data-by="-1" aria-label="${name}: less" ${dn ? 'aria-disabled="true"' : ''}>−</button><output id="v-${l.id}">${l.show(v)}</output><button type="button" data-act="turn" data-id="${l.id}" data-by="1" aria-label="${name}: more" ${up ? 'aria-disabled="true"' : ''}>+</button></span></div><div class="sub"><span>(plan: ${zero ? 'none' : l.show(l.get(a))})</span><button type="button" class="link" data-act="off" data-id="${l.id}" aria-label="Turn off: ${name}">Turn off</button></div>${notes.map(x => `<p class="fine">${x}</p>`).join('')}${pen}</li>`;
  }).join('')}</ul>`;
  if (any) h += `<div class="go keepbar"><button type="button" class="main" data-act="keep">Keep these</button><button type="button" class="soft" data-act="alloff">Turn all off</button></div><p class="fine">Nothing changes until you tap Keep.</p>`;
  if (any && n && n.sure && n.exact < 90) {
    const x = pool.get('safe', q, { rank: 60 }), far = x && x.sustainableChecked ? !x.sustainableSpending ? `These make the money last longer, but not to 90%.${lifelong(q) ? ` Your check${p.hasPartner || p.pension > 0 ? 's' : ''} would pay about ${sh(q)} of the bills after ${sAge - 1}.` : ''}` : `With these on, spending would still need to be ${usd10((q.spending - x.sustainableSpending) / 12)} a month lower to reach 90%.` : x ? '' : 'Working out what would still be missing.';
    if (far) h += `<p class="farline">${far}</p>`;
  }
  // The rest, in an order set once on opening, so rows never jump.
  const row = l => {
    const v = suggested(l, b, easy); if (v === null || !l.has(b)) return ''; const r = planOf(l.set(b, v)), x = scores(r, 40), base = n; let fx = '…', note = l.note && v > l.get(b) ? l.note() : '';
    if (x && base) {
      const g2 = isLow && x.exact < LOW ? futures(r, 41) : null, cs = g2 ? checkShare(r, sAge, 42) : 0, bs = isLow ? checkShare(q, sAge, 42) : 0;
      if (isLow && x.exact < LOW) { if (g2 && g && cs !== undefined && bs !== undefined) { const u = paidUntil(g, .9), w = paidUntil(g2, .9); fx = w !== u ? `<small>money lasts until</small> <b>${w === null ? 'the end' : 'you\'re ' + w}</b>` : cs !== bs ? `<small>checks pay</small> <b>${cs}%</b>` : 'No change'; if (fx === 'No change') note = whyNothing(l, a, r, x) || note; } }
      else { const da = x.alone ? x.alone.score - base.alone.score : 0, d = x.score - base.score; fx = `<span aria-hidden="true">→</span> <b>${about(x)}</b>${x.alone ? `<small class="al">${x.alone.who === 'user' ? 'partner' : 'you'} alone → <b>${x.alone.score}%</b></small>` : ''}`; if (x.sure && base.sure && !d && !da) { fx = 'No change'; note = whyNothing(l, a, r, x) || note; }
        if (l.id === 'cuts' && x.sure) note = `${base.score}% → ${x.score}%, because you'd be living on up to ${v}% less, sometimes for years. Count it only if you could.`; if (l.kind === 'ss' && x.sure) note = ssShorter(q, r).replace(/<\/?p[^>]*>/g, '') || note; }
    }
    return `<li id="add-${l.id}"><button type="button" data-act="add" data-id="${l.id}"><span class="t">${l.add(v, b)}</span><span class="fx">${fx}</span><span class="plus" aria-hidden="true">+</span></button>${note ? `<p class="fine">${note}</p>` : ''}</li>`;
  };
  const off = LEVERS.filter(l => l.has(a) && !on.includes(l)), main = off.filter(l => !l.other), other = off.filter(l => l.other);
  if (!S.order) S.order = orderOf(a, main.concat(on.filter(l => !l.other)), isLow, easy, f);
  const mains = S.order ? S.order.map(id => main.find(l => l.id === id)).filter(Boolean).map(row).join('') : '';
  h += `<h3 class="cap">${any ? 'Add one, on top of those' : 'Add one'}</h3>` + (S.order ? mains ? `<ul class="adds">${mains}</ul>` : '<p>Nothing more to add here.</p>' : wait(380, 'Working out what each change would do'));
  const others = other.map(row).join(''); if (S.order && others) h += `<h3 class="cap">Other ways</h3><ul class="adds">${others}</ul>`;
  return h + `<p class="fine">${any ? 'Each number is the score with that change on top of the ones that are on.' : 'Each number is your score with that one change.'}</p>`;
}
function orderOf(a, ls, isLow, easy, f) {
  let ok = true; const got = ls.map((l, i) => { const v = suggested(l, a, easy); if (v === null) return { l, k: [-1, 0, 0], i }; const p = planOf(l.set(a, v)); if (easy) return { l, k: [0, 0, 0], i };
    if (isLow) { const g = futures(p, 20), sh = checkShare(p, shareAge(planOf(a)), 21); if (!g || sh === undefined) { ok = false; return null; } const u = paidUntil(g, .9), w = paidUntil(g, .5); return { l, k: [u === null ? 999 : u, w === null ? 999 : w, sh], i }; }
    const s = scores(p, 20); if (!s) { ok = false; return null; } return { l, k: [s.low, 0, 0], i }; });
  return ok ? got.sort((x, y) => y.k[0] - x.k[0] || y.k[1] - x.k[1] || y.k[2] - x.k[2] || x.i - y.i).map(x => x.l.id) : null;
}
function whyNothing(l, a, p, n) {
  if (n.score >= 100 && (!n.alone || n.alone.score >= 100)) return 'No change. Your money already lasts in every simulation.';
  if (l.kind === 'stop') {                                               // say why only where the steady run shows it: pay covers every bill in the added years
    const t = steady(p, 43), mine = l.id === 'stop', was = mine ? a.retireAge : onYours(p, a.spouseRetireAge), now = mine ? p.retireAge : onYours(p, p.spouseRetireAge), ys = t ? rowsOf(t).filter(r => r.age >= was && r.age < now) : [];
    return ys.length && ys.every(r => r.pay >= r.bills) ? 'No change. The pay already covers the bills in those years, and Compass doesn\'t add leftover pay to savings.' : n.exact < LOW ? 'No change. The money lasts about as long as before.' : 'No change. The score moves by less than 1%.';
  }
  return n.exact < LOW ? 'No change. The money lasts about as long as before.' : 'No change. The score moves by less than 1%.';
}

/* ---------- 9. Pages, painting, actions ---------- */
function startPage() {
  const has = S.done || S.A._who;
  return `<main class="start"><p class="brand">Compass</p><h1 id="head" tabindex="-1">Will your money last as long as you do?</h1><p class="lead">Five short steps. Then Compass takes your plan through 5,000 simulations and shows how often your money lasts, how long, and what would help most.</p>
    <ul class="plain"><li>Bring your pay, your savings, what you spend in a month, and your Social Security estimate if you have it.</li><li>Your numbers stay in this browser. Nothing is sent anywhere.</li><li>It's a calculator, not advice.</li></ul>
    <div class="go">${has ? `<button type="button" class="main" data-act="resume">${S.done ? 'Open my plan' : 'Carry on'}</button><button type="button" class="soft" data-act="fresh">Start over</button>` : '<button type="button" class="main" data-act="fresh">Start with my numbers</button>'}</div>
    <p class="see"><b>See an example result.</b> Or look at a made-up example: <button type="button" class="link" data-act="example" data-who="couple">Sam and Jo</button> / <button type="button" class="link" data-act="example" data-who="rosa">Rosa</button></p>
    <p class="see">Or walk through the five steps with their answers filled in: <button type="button" class="link" data-act="walk" data-who="couple">Sam and Jo</button> / <button type="button" class="link" data-act="walk" data-who="rosa">Rosa</button></p></main>`;
}
function page() {
  if (S.screen === 'start') return startPage();
  const ready = S.done && !firstGap(S.A), wide = isWide(), scr = S.screen, who = S.store.split('-').pop(), ex = window.PEOPLE[who], tab = (id, t) => `<button type="button" data-act="tab" data-v="${id}" ${scr === id || (wide && id === 'results' && scr === 'try') ? 'aria-current="page"' : ''} ${id !== 'numbers' && !ready ? 'aria-disabled="true"' : ''}>${t}</button>`;
  const n = ready ? drafts().length : 0, strip = n && !(scr === 'try' || (wide && scr === 'results')) ? `<button type="button" class="strip" data-act="tab" data-v="try"><span>Trying ${plural(n, 'change')}. Not in your plan.</span><b>Look</b></button>` : '';
  let body = '';
  if (scr === 'numbers') body = `<main>${numbersPage()}</main>`;
  else if (wide) body = `<main class="split"><div class="left"><p class="saved">Your saved plan</p>${resultsPage()}</div><aside class="right" aria-label="Try changes">${tryPage()}</aside></main>`;
  else body = scr === 'results' ? `<main class="one">${resultsPage()}</main>` : `<main class="one tryone">${tryPage()}</main>`;
  return `<header><button type="button" class="brand" data-act="home" aria-label="Compass, start page">Compass</button><nav aria-label="Pages">${tab('numbers', 'My numbers')}${tab('results', 'Results')}${wide ? '' : tab('try', 'Try changes')}</nav></header>${strip}${S.shut ? `<p class="shut" role="alert">${S.shut}</p>` : ''}${ex ? `<p class="ex">A made-up example: ${esc(ex.note)} <button type="button" class="link" data-act="home">Use my own numbers</button></p>` : ''}${body}`;
}
// Patch the page in place, so a box being typed in, a button being pressed and the scroll position all survive.
function morph(from, next) {
  if (from.nodeType === 3) { if (from.data !== next.data) from.data = next.data; return; } if (from.nodeType !== 1) return;
  for (const x of [...from.attributes]) if (!next.hasAttribute(x.name) && x.name !== 'open') from.removeAttribute(x.name);
  for (const x of next.attributes) if (from.getAttribute(x.name) !== x.value && x.name !== 'open') from.setAttribute(x.name, x.value);
  if (from.nodeName === 'DETAILS') from.open = next.hasAttribute('open');
  if (from.nodeName === 'INPUT') { if (from.type === 'radio') from.checked = next.hasAttribute('checked'); else if (from !== document.activeElement && from.value !== next.getAttribute('value')) from.value = next.getAttribute('value'); return; }
  const kids = [...next.childNodes]; let at = from.firstChild;
  for (const k of kids) {
    if (k.id) { const same = [...from.children].find(x => x.id === k.id); if (same) { if (same !== at) from.insertBefore(same, at); else at = at.nextSibling; morph(same, k); continue; } }
    if (at && !k.id && !at.id && at.nodeName === k.nodeName) { const here = at; at = at.nextSibling; morph(here, k); } else from.insertBefore(k, at);
  }
  while (at) { const gone = at; at = at.nextSibling; gone.remove(); }
}
let timer = 0; const paintSoon = () => { if (!timer) timer = setTimeout(() => { timer = 0; paint(); }, 25); };
function paint() {
  pool.before();
  const ready = S.done && !firstGap(S.A);
  if (ready && (S.screen === 'results' || (S.screen === 'try' && isWide()))) { const now = JSON.stringify(planOf(S.A)); if (S.seen && JSON.stringify(planOf(S.seen)) !== now) S.change = { from: S.seen, kind: 'edit' }; S.seen = S.A; }
  if (!ready && S.screen !== 'start') S.screen = 'numbers';
  const t = document.createElement('div'); t.innerHTML = (pool.broken() ? '<p class="shut" role="alert">The calculator couldn\'t start in this browser, so this page can\'t show results. Try another browser, or open the page from a web address.</p>' : '') + page(); const app = $('#app'); app.className = 's-' + S.screen;
  morph(app, (t.id = 'app', t.className = app.className, t)); pool.after(); announce(); keep();
}
function announce() {                                                    // one polite line when a settled score is new
  let s = ''; if (S.done && S.screen !== 'numbers' && S.screen !== 'start') { const on = drafts().length && (S.screen === 'try' || isWide()), x = scores(planOf(on ? withChanges(S.A, S.D) : S.A), 0); if (x && x.sure) s = (on ? 'With these changes: ' : 'Your plan: ') + `${x.score}%${x.alone ? `, alone ${x.alone.score}%` : ''}. ${wordOf(x.exact)[1]}.`; }
  if (s && s !== S.said) { S.said = s; $('#live').textContent = s; }
}
const box = () => /couple$|rosa$/.test(S.store) ? sessionStorage : localStorage;      // an example lasts until the tab closes; your own plan stays
function keep() { if (S.screen === 'start') return; const { A, D, U, done, seen, change, earlier, screen, step } = S; try { box().setItem(S.store, JSON.stringify({ A, D, U, done, seen, change, earlier, screen, step })); } catch (e) { /* private window: nothing is kept */ } }
function recall(store) { S.store = store; try { const x = JSON.parse(box().getItem(store) || 'null'); if (x) { Object.assign(S, x); return true; } } catch (e) { /* nothing kept */ } return false; }
const blank = () => Object.assign(S, { step: 1, A: emptyAnswers(), D: {}, done: false, seen: null, change: null, earlier: [], raw: {}, U: {}, errs: {}, order: null, shut: '', said: '', open: new Set(['pic']) });

function go(screen, step, quiet) {
  if (screen === 'try' && isWide()) screen = 'results'; const moved = S.screen !== screen || (step && step !== S.step);
  if (screen === 'try' && S.screen !== 'try') S.order = null; S.screen = screen; if (step) S.step = step; S.shut = ''; S.errs = {}; paint();
  if (moved && !quiet) { try { history.pushState({ screen, step: S.step }, ''); } catch (e) { /* fine without */ } }
  if (moved) { window.scrollTo(0, 0); const h = $(screen === 'try' ? '#tryhead' : '#head'); if (h) h.focus({ preventScroll: true }); }
}
const setA = o => { S.A = { ...S.A, ...o }; };
function finish(step) {                                                  // the step's boxes are checked; true if it may go on
  S.errs = gaps(step, S.A); const bad = Object.keys(S.errs); paint();
  if (bad.length) { const e = $('#field-' + bad[0]), i = e && e.querySelector('input'); if (i) i.focus(); if (e && e.scrollIntoView) e.scrollIntoView({ block: 'center' }); } return !bad.length;
}
function results() { const g = firstGap(S.A); if (g) { if (g !== S.step) go('numbers', g); return finish(g); } S.done = true; S.order = null; go('results'); return true; }
function commit(A, kind) { const from = S.A; S.A = A; S.raw = {}; S.seen = A; S.change = { from, kind }; S.order = null; S.screen === 'results' ? (paint(), window.scrollTo(0, 0)) : go('results'); }

const ACTS = {
  fresh(b) { if ((S.done || S.A._who) && S.store === 'compass-rework-plan' && b && !b.dataset.sure) { b.dataset.sure = '1'; b.textContent = 'Tap again to clear your numbers'; return; } S.store = 'compass-rework-plan'; blank(); go('numbers', 1); },
  resume() { go(S.done ? 'results' : 'numbers', S.done ? 0 : firstGap(S.A) || S.step); },
  example(b) { openExample(b.dataset.who); go('results'); }, walk(b) { walkExample(b.dataset.who); go('numbers', 1); },
  home() { if (/couple$|rosa$/.test(S.store)) { blank(); recall('compass-rework-plan') || (S.store = 'compass-rework-plan'); } S.raw = {}; go('start'); },
  tab(b) {
    const v = b.dataset.v; if (v === 'numbers') return go('numbers', S.done ? 1 : S.step);
    if (!S.done || firstGap(S.A)) { S.shut = S.done ? 'A box in My numbers still needs you before results can show.' : 'Results open once the five steps are done.'; if (S.done) { S.step = firstGap(S.A); S.errs = gaps(S.step, S.A); } return paint(); } go(v);
  },
  step(b) { S.open.delete('steps'); go('numbers', Number(b.dataset.n)); }, prev() { go('numbers', S.step - 1); }, toresults: results,
  unit(b) { S.U[b.dataset.k] = b.dataset.v; paint(); },
  none(b) { const k = b.dataset.k; delete S.raw[k]; delete S.errs[k]; const { [k]: x, ...est } = S.A._est; setA({ [k]: 0, _est: est }); paint(); },
  takeout() { const h = homeParts(S.A).reduce((t, x) => t + x[1], 0); setA({ spending: S.A.spending - h * 12, _took: h }); paint(); },
  putback() { setA({ spending: S.A.spending + S.A._took * 12, _took: 0 }); paint(); },
  estimate(b) { const k = b.dataset.k; delete S.raw[k]; delete S.errs[k]; setA({ [k]: socialSecurity(k === 'ssBenefit' ? S.A.salary : S.A.spouseSalary), _est: { ...S.A._est, [k]: 1 } }); paint(); },
  defaults() { ASSUMED.forEach(k => { delete S.raw[k]; }); setA(Object.fromEntries(ASSUMED.concat('coverPartner').map(k => [k, ZERO[k]]))); S.errs = {}; paint(); },
  goback(b) { commit(S.earlier[Number(b.dataset.i)].A, 'back'); },
  undo() { const c = S.change; if (c) commit(c.from, c.kind === 'undone' ? 'back' : 'undone'); },
  trythese() { const h = helpers(S.A, lowMode(planOf(S.A), scores(planOf(S.A), 0))); if (h && h.mix) { S.D = { ...h.mix }; S.order = null; openTry(); } },
  trysooner() { openTry(); }, toall() { openTry(); },
  add(b) { const l = lever(b.dataset.id), a = withChanges(S.A, S.D), v = suggested(l, a, scores(planOf(S.A), 0).exact >= 90); if (v === null) return; S.D = { ...S.D, [l.id]: v }; paint(); const e = $('#on-' + l.id + ' [data-by="1"]'); if (e) e.focus({ preventScroll: true }); },
  turn(b) { const l = lever(b.dataset.id), v = whole((S.D[l.id] + l.step(S.A) * Number(b.dataset.by)) * 1e4) / 1e4; if (b.getAttribute('aria-disabled') === 'true') return;
    S.D = { ...S.D, [l.id]: sameNum(v, l.get(S.A)) ? v + 0 : v }; if (sameNum(v, l.get(S.A))) S.D = { ...S.D, [l.id]: v + l.step(S.A) * Number(b.dataset.by) }; if (S.D[l.id] < l.min(S.A) || S.D[l.id] > l.max(S.A)) return ACTS.off(b); paint(); $('#live').textContent = `${l.on} ${l.show(S.D[l.id])}`; },
  off(b) { const d = { ...S.D }; delete d[b.dataset.id]; delete d['pen_' + b.dataset.id]; S.D = d; paint(); const t = $('#tryhead'); if (t) t.focus({ preventScroll: true }); },
  alloff() { S.D = {}; paint(); const t = $('#tryhead'); if (t) t.focus({ preventScroll: true }); },
  pen(b) { const k = 'pen_' + b.dataset.id; S.D = { ...S.D, [k]: !S.D[k] }; paint(); },
  keep() { const on = drafts(); if (!on.length) return; S.earlier = [{ A: S.A, t: Date.now(), what: on.map(l => `${l.onOf ? l.onOf(l.set(S.A, S.D[l.id])) : l.on} ${l.show(S.D[l.id])}`).join(', ').toLowerCase().replace(/social security/g, 'Social Security') }, ...S.earlier].slice(0, 5); const A = withChanges(S.A, S.D); S.D = {};
    // Stopping before 65 opens a question that was never asked. Compass counts it as "not sure"; Results asks for the answer.
    [['healthPlan', A.retireAge], ['spouseHealthPlan', two(A) ? theirStop(A) : 65]].forEach(([k, stop]) => { if (stop < 65 && A[k] == null) { A[k] = 'unsure'; A._ask = k; } }); commit(A, 'kept'); },
  cols() { S.allCols = !S.allCols; paint(); }
};
function openTry() { if (isWide()) { S.order = null; paint(); const t = $('#tryhead'); if (t) { t.scrollIntoView && t.scrollIntoView({ block: 'nearest' }); t.focus({ preventScroll: true }); } } else go('try'); }
function openExample(who) { blank(); if (recall('compass-rework-' + who) && S.done) return; S.store = 'compass-rework-' + who; S.A = exampleAnswers(who); S.done = true; S.seen = S.A; }

document.addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (b && ACTS[b.dataset.act]) { e.preventDefault(); ACTS[b.dataset.act](b); } });
document.addEventListener('submit', e => { e.preventDefault(); if (S.step >= 5) results(); else if (finish(S.step)) go('numbers', S.step + 1); });
document.addEventListener('input', e => {
  const k = e.target.dataset.f; if (!k) return; const n = num(e.target.value), per = e.target.dataset.per; delete S.errs[k];
  if (Number.isNaN(n)) { S.raw[k] = e.target.value; setA({ [k]: null }); }
  else { delete S.raw[k]; const u = per && unit(k), o = { [k]: n === null ? null : !per || per === u ? n : per === 'year' ? n * 12 : n / 12 }; if (S.A._usual[k]) o._usual = { ...S.A._usual, [k]: 0 }; if (S.A._est[k]) o._est = { ...S.A._est, [k]: 0 }; if (k === 'spending') o._took = 0; setA(o); }
  paintSoon();
});
document.addEventListener('change', e => {
  const k = e.target.dataset.pick; if (e.target.dataset.view) { S.view = e.target.value; return paint(); }
  if (k) { const v = e.target.value; delete S.errs[k]; setA({ ...(k === S.A._ask ? { _ask: '' } : {}), [k]: v === 'true' ? true : v === 'false' ? false : v === 'null' ? null : /Left$/.test(k) ? Number(v) : v }); return paint(); }
});
document.addEventListener('focusout', e => {                              // leaving a box: tidy its number, or say what's wrong with it
  const k = e.target.dataset && e.target.dataset.f; if (!k) return; const g = S.A[k] != null || S.raw[k] !== undefined ? gaps(S.step, S.A)[k] : ''; if (g) S.errs = { ...S.errs, [k]: g }; paintSoon();
});
document.addEventListener('toggle', e => { const id = e.target.dataset && e.target.dataset.open; if (!id || e.target.open === S.open.has(id)) return; e.target.open ? S.open.add(id) : S.open.delete(id); paint(); }, true);
window.addEventListener('popstate', e => { const s = e.state; if (!s) return; if (S.screen === 'start' && !S.done && !S.A._who) return; go(s.screen, s.step, true); });
if (window.matchMedia) { const m = window.matchMedia('(min-width: 1000px)'); if (m.addEventListener) m.addEventListener('change', () => paint()); }

const walkExample = w => { openExample(w); S.done = false; S.screen = 'numbers'; S.step = 1; };       // the five steps with an example's answers already in the boxes
const who = (/who=([\w-]+)/.exec(location.search + ' ' + location.hash + ' ' + window.name) || [])[1], walk = (/^walk-(\w+)$/.exec(who) || [])[1];
if (window.PEOPLE[who]) { openExample(who); S.screen = 'results'; } else if (window.PEOPLE[walk]) walkExample(walk); else { if (who === 'new') S.store = 'compass-rework-plan'; else recall('compass-rework-plan'); S.screen = 'start'; }
try { history.replaceState({ screen: S.screen, step: S.step }, ''); } catch (e) { /* fine without */ }
paint();
window.CompassTest = { S, planOf, withChanges, scores, helpers, pool, paint, gaps, firstGap, paidUntil, normalAge };
})();
