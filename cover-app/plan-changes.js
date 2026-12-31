// plan-changes.js — V20.14 to V20.18: the one place to try changes. Which changes there are, what each does to a plan, which ones help most, and the words.
// Rules and words only, no screen (results-page.jsx draws them) and no math: every score is MockEngine.scoreAsync or survivorAsync, worked out
// through ScorePool. What's being tried is index.html's `tried` record: { change: amount }, never a copy of the plan.
(function (root, make) {
  var api = make(root);
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.PlanChanges = api;
})(typeof window !== 'undefined' ? window : null, function (win) {
  function ME() { return api.engine || win.MockEngine; }
  function T() { return api.scores || win.TwoScores; }
  function usd(n) { return '$' + Math.abs(Math.round(n)).toLocaleString('en-US'); }
  function usd10(n) { return usd(Math.round(n / 10) * 10); }
  function same(a, b) { return Math.abs(a - b) < 0.005; }
  function two(p) { return !!p.hasPartner; }
  function set(k) { return function (p, v) { var o = {}; o[k] = v; return o; }; }
  function month(p) { return p.spending / 12; }
  function step50(x) { return Math.max(50, Math.round(x / 50) * 50); }
  var LEAVES = 'That leaves less to live on until the paychecks stop. Compass doesn\u2019t check that.';
  // Social Security that can still be put off: ssWaitable's rule, for a dial that also goes earlier.
  function ssOpen(p, mine) { return (p.ssBenefit > 0 || (two(p) && p.spouseSS > 0)) && (mine ? p.currentAge < p.ssClaimAge : two(p) && p.spouseAge < p.spouseClaimAge); }

  // id: the name in the record. has: is it a real choice in this plan? get: what the plan holds now, in the change's own unit. put: the settings it
  // moves. idea: the amount Compass suggests, or null (easy = a plan that already holds up). on: its name once it's on. add: its name in a list.
  // Money is a month here, the way people think of it; the plan keeps spending a year.
  var LIST = [
    { id: 'stop', kind: 'stop', has: function (p) { return p.salary > 0; }, get: function (p) { return p.retireAge; }, put: function (p, v) { return ME().retirePatch(p, v); }, step: function () { return 1; },
      min: function (p) { return p.currentAge + 1; }, max: function () { return 80; }, idea: function (p, easy) { return p.retireAge + (easy ? -1 : 2); }, on: function (p) { return two(p) ? 'You stop work at' : 'Stop work at'; }, show: String,
      add: function (p, v) { return (two(p) ? 'You stop' : 'Stop') + ' work at ' + v + ', not ' + p.retireAge; }, brief: function (p, v) { return 'stopping work at ' + v; } },
    { id: 'stop2', kind: 'stop', has: function (p) { return two(p) && p.spouseSalary > 0; }, get: function (p) { return p.spouseRetireAge; }, put: set('spouseRetireAge'), step: function () { return 1; },
      min: function (p) { return p.spouseAge + 1; }, max: function () { return 80; }, idea: function (p, easy) { return p.spouseRetireAge + (easy ? -1 : 2); }, on: function () { return 'Your partner stops work at'; }, show: String,
      add: function (p, v) { return 'Your partner stops work at ' + v + ', not ' + p.spouseRetireAge; }, brief: function (p, v) { return 'your partner stopping work at ' + v; } },
    { id: 'ss', kind: 'ss', has: function (p) { return ssOpen(p, true); }, get: function (p) { return p.ssClaimAge; }, put: set('ssClaimAge'), step: function () { return 1; },
      min: function (p) { return Math.max(62, p.currentAge); }, max: function () { return 70; }, idea: function (p) { return p.ssBenefit > 0 ? 70 : 67; }, on: function () { return 'Your Social Security starts at'; }, show: String,
      add: function (p, v) { return 'Start your Social Security at ' + v + ', not ' + p.ssClaimAge; }, brief: function (p, v) { return 'your Social Security at ' + v; } },
    { id: 'ss2', kind: 'ss', has: function (p) { return ssOpen(p, false); }, get: function (p) { return p.spouseClaimAge; }, put: set('spouseClaimAge'), step: function () { return 1; },
      min: function (p) { return Math.max(62, p.spouseAge); }, max: function () { return 70; }, idea: function (p) { return p.spouseSS > 0 ? 70 : 67; }, on: function () { return 'Your partner\u2019s Social Security starts at'; }, show: String,
      add: function (p, v) { return 'Your partner starts Social Security at ' + v + ', not ' + p.spouseClaimAge; }, brief: function (p, v) { return 'your partner\u2019s Social Security at ' + v; } },
    { id: 'spend', kind: 'spend', has: function (p) { return p.spending >= 1200; }, get: month, put: function (p, v) { return { spending: Math.round(v * 12) }; }, step: function (p) { return month(p) >= 1000 ? 100 : 50; },
      min: function () { return 50; }, max: function () { return 200000; }, idea: function (p, easy) { return month(p) + (easy ? 1 : -1) * step50(month(p) / 10); }, on: function () { return 'Spending a month'; }, sub: 'besides home, health costs and tax', show: usd10,
      add: function (p, v) { return 'Spend ' + usd10(v - month(p)) + ' a month ' + (v < month(p) ? 'less' : 'more'); }, brief: function (p, v) { return 'spending ' + usd10(v - month(p)) + ' a month ' + (v < month(p) ? 'less' : 'more'); } },
    { id: 'rent', kind: 'rent', has: function (p) { return p.housingType === 'rent' && p.monthlyRent >= 100; }, get: function (p) { return p.monthlyRent; }, put: set('monthlyRent'), step: function () { return 50; },
      min: function () { return 0; }, max: function () { return 50000; }, idea: function (p, easy) { return p.monthlyRent + (easy ? 1 : -1) * step50(p.monthlyRent * 0.15); }, on: function () { return 'Rent a month'; }, show: usd,
      add: function (p, v) { return 'Pay ' + usd(v - p.monthlyRent) + ' a month ' + (v < p.monthlyRent ? 'less' : 'more') + ' in rent'; }, brief: function (p, v) { return 'paying ' + usd(v - p.monthlyRent) + ' a month ' + (v < p.monthlyRent ? 'less' : 'more') + ' in rent'; } },
    { id: 'save', kind: 'save', has: function (p) { return p.salary > 0; }, get: function (p) { return p.savingsRate; }, put: set('savingsRate'), step: function () { return 1; },
      min: function () { return 0; }, max: function (p) { return Math.max(60, p.savingsRate); }, idea: function (p, easy) { return p.savingsRate + (easy ? -3 : 3); }, on: function () { return 'Of your pay, you save'; }, show: pct, note: LEAVES,
      add: function (p, v) { return 'Save ' + pct(Math.abs(v - p.savingsRate)) + (v < p.savingsRate ? ' less' : ' more') + ' of your pay (' + usd10((v - p.savingsRate) / 100 * p.salary / 12) + ' a month)'; }, brief: function (p, v) { return 'saving ' + pct(v) + ' of your pay'; } },
    { id: 'save2', kind: 'save', has: function (p) { return two(p) && p.spouseSalary > 0; }, get: function (p) { return p.spouseSavingsRate; }, put: set('spouseSavingsRate'), step: function () { return 1; },
      min: function () { return 0; }, max: function (p) { return Math.max(60, p.spouseSavingsRate); }, idea: function (p, easy) { return p.spouseSavingsRate + (easy ? -3 : 3); }, on: function () { return 'Of their pay, your partner saves'; }, show: pct, note: LEAVES,
      add: function (p, v) { return 'Your partner saves ' + pct(Math.abs(v - p.spouseSavingsRate)) + (v < p.spouseSavingsRate ? ' less' : ' more') + ' of their pay (' + usd10((v - p.spouseSavingsRate) / 100 * p.spouseSalary / 12) + ' a month)'; }, brief: function (p, v) { return 'your partner saving ' + pct(v) + ' of their pay'; } },
    // Ways that ask something else of someone than a number they gave. They get a heading of their own.
    { id: 'slow', kind: 'slow', other: true, has: function (p) { return p.spending >= 1200 && p.currentAge < 75; }, get: function (p) { return p.enableSpendingReduction ? p.spendingReductionPercent : 0; }, step: function () { return 5; },
      put: function (p, v) { return { enableSpendingReduction: v > 0, spendingReductionPercent: v > 0 ? v : p.spendingReductionPercent, spendingReductionAge: p.enableSpendingReduction ? p.spendingReductionAge : 75 }; },
      min: function () { return 0; }, max: function () { return 60; }, idea: function (p) { return p.enableSpendingReduction && p.spendingReductionPercent > 0 ? p.spendingReductionPercent + 10 : 20; }, on: function (p) { return 'From ' + (p.enableSpendingReduction ? p.spendingReductionAge : 75) + ', spend less by'; }, show: pct,
      add: function (p, v) { var had = p.enableSpendingReduction ? p.spendingReductionPercent : 0; return (v > 0 ? 'Spend ' + pct(v) + ' less from ' : 'Keep spending the same from ') + (p.enableSpendingReduction ? p.spendingReductionAge : 75) + (had > 0 ? ', not ' + pct(had) + (v > 0 ? '' : ' less') : ''); }, brief: function (p, v) { return 'spending ' + v + '% less later in life'; } },
    { id: 'part', kind: 'part', other: true, has: function (p) { return p.salary > 0 && p.retireAge < 76 && !(p.enablePartTime && p.partTimeIncome > 0); }, get: function () { return 0; }, step: function () { return 5000; },
      put: function (p, v) { return v > 0 ? { enablePartTime: true, partTimeIncome: v, partTimeType: 'work', partTimeStartAge: p.retireAge, partTimeEndAge: p.retireAge + 4 } : {}; },
      min: function () { return 0; }, max: function () { return 200000; }, idea: function () { return 20000; }, on: function (p, now) { return 'Part-time work from ' + now.retireAge + ' to ' + (now.retireAge + 4) + ', pay a year'; }, show: usd,
      add: function (p, v, now) { now = now || p; return 'Part-time work from ' + now.retireAge + ' to ' + (now.retireAge + 4) + ', for ' + usd(v) + ' a year'; }, brief: function () { return 'part-time work'; } },
    { id: 'cuts', kind: 'cuts', other: true, has: function (p) { return p.spending >= 1200; }, get: function (p) { return p.enableGuardrails ? 100 - p.guardrailMinSpending : 0; }, step: function () { return 5; },
      put: function (p, v) { return { enableGuardrails: v > 0, guardrailMinSpending: v > 0 ? 100 - v : p.guardrailMinSpending }; },
      min: function () { return 0; }, max: function () { return 50; }, idea: function (p) { return p.enableGuardrails && p.guardrailMinSpending < 100 ? 110 - p.guardrailMinSpending : 25; }, on: function () { return 'When savings are stretched, cut back by up to'; }, show: pct,
      add: function (p, v) { var had = p.enableGuardrails ? 100 - p.guardrailMinSpending : 0; return v > 0 ? 'Cut back by up to ' + pct(v) + ' when savings are stretched' + (had > 0 ? ', not ' + pct(had) : '') : 'Never cut back, even when savings are stretched'; }, brief: function () { return 'cutting back when savings are stretched'; } }
  ];
  function pct(n) { return Math.round(n * 100) / 100 + '%'; }
  function get(id) { return LIST.filter(function (x) { return x.id === id; })[0]; }
  function fits(l, p, v) { return typeof v === 'number' && v >= l.min(p) - 0.005 && v <= l.max(p) + 0.005; }
  // Every real choice gets a row: when the usual step isn't there (Social Security already set to 70), the other way is.
  function offer(l, p, easy) {
    var v = idea(l, p, easy); if (v !== null || !l.has(p)) return v; if ((v = idea(l, p, !easy)) !== null) return v;
    var g = l.get(p), s = l.step(p); if (l.kind === 'ss') v = g > 67 ? 67 : g - s; else v = g - s; if (fits(l, p, v)) return v; return fits(l, p, g + s) ? g + s : null;
  }
  // One tap of minus (by = -1) or plus, on round amounts, stepping over the plan's own number so that both sides of it can be tried. null = no further.
  function turn(l, p, v, by) {
    var s = l.step(p), next = function (x) { return by > 0 ? Math.floor(x / s + 1e-6) * s + s : Math.ceil(x / s - 1e-6) * s - s; }, to = next(v);
    if (same(to, l.get(p))) to = next(to); return fits(l, p, to) ? to : null;
  }
  function idea(l, p, easy) { var v = l.has(p) ? l.idea(p, easy) : null; return v !== null && fits(l, p, v) && !same(v, l.get(p)) ? v : null; }

  // ---- the record ---------------------------------------------------------------------------
  // Whose plan it is. A change is dropped once the plan itself says something else for it, and all of them once the plan is about someone else.
  function whose(p) { return [two(p), p.currentAge, two(p) ? p.spouseAge : null, JSON.stringify(p) === JSON.stringify(ME().DEFAULTS)].join(); }
  function keep(d, p) {
    var out = { on: whose(p), from: {}, set: {} }, n = 0;
    LIST.forEach(function (l) { var v = d[l.id]; if (v === undefined || !l.has(p) || !fits(l, p, v) || same(v, l.get(p))) return; n++; });
    Object.keys(d).forEach(function (id) { var l = get(id); if (l && l.has(p) && fits(l, p, d[id]) && !same(d[id], l.get(p))) { out.from[id] = l.get(p); out.set[id] = d[id]; } });      // in the order they were turned on
    return n ? out : null;
  }
  function now(kept, p) {
    var out = {};
    if (kept && kept.on === whose(p)) Object.keys(kept.set).forEach(function (id) { var l = get(id); if (l && l.has(p) && same(kept.from[id], l.get(p)) && !same(kept.set[id], l.get(p)) && fits(l, p, kept.set[id])) out[id] = kept.set[id]; });
    return out;
  }
  // Run whenever the plan changes, so a dropped change can't come back if the plan later says the old number again.
  function prune(kept, p) { if (!kept) return kept; var left = now(kept, p); return Object.keys(left).length === Object.keys(kept.set).length ? kept : keep(left, p); }
  function ids(d) { return Object.keys(d); }
  function without(d, id) { var out = {}; Object.keys(d).forEach(function (k) { if (k !== id) out[k] = d[k]; }); return out; }
  function plus(d, id, v) { var o = {}; o[id] = v; return Object.assign({}, d, o); }

  // What Keep lays over the plan. One order whatever they tapped first: part-time work starts at the stop being tried.
  function toStore(p, d) {
    var out = {};
    LIST.forEach(function (l) { if (d[l.id] !== undefined && l.has(p)) Object.assign(out, l.put(Object.assign({}, p, out), d[l.id])); });
    return out;
  }
  // The plan it gives: exactly what the setParams boundary will store, so the score shown is the one they get. shell = CvPlan. In a plan begun
  // here an edit also gives each person a health cost of their own (healthForNew, V20.5).
  function planOf(p, d, shell) {
    var next = Object.assign({}, p, toStore(p, d));
    if (shell && shell.isNew && ME().healthForNew) next = ME().healthForNew(p, next, (shell.kept || {}).healthcare);
    return ME().normalizeParams(next).params;
  }

  // V20.16: the same plan with cutting back turned off, every other choice as it is. A plan that never cuts back is its own answer.
  function bare(p) { return p.enableGuardrails ? ME().normalizeParams(Object.assign({}, p, { enableGuardrails: false })).params : p; }

  // ---- the scores ---------------------------------------------------------------------------
  // Both scores of a plan, from what is known. peek(plan, kind) answers null for one still to come, and `ask` hears about it. alone = the
  // harder case of a couple, null for one person. low = the lower of the two.
  function judge(plan, peek, ask, pair) {
    var wants = pair && T().applies(plan), b = peek(plan, 'both'), l = wants ? peek(plan, 'left') : [];
    if (!b) ask(plan, 'both'); if (!l) ask(plan, 'left');
    if (!b || !l) return null;
    var h = wants ? T().harder(Array.isArray(l) ? l : null) : null;
    if (b.failed || (wants && !h)) return { failed: true };
    return { score: b.score, exact: b.exact, verdict: b.verdict, word: b.word, lasts: b.lasts || null, alone: h, cases: h ? l : [], low: h ? Math.min(b.exact, h.exact) : b.exact };
  }
  // V20.15: a change is ranked and shown by the score together. The one left alone counts only once the two of you are at 90% and they aren't: `weak`.
  // main = the one score a list speaks of ({ score, exact }), null when this version of the plan has no such test.
  function weak(x) { return !!(x && x.alone && x.exact >= 90 && x.alone.exact < 90); }
  function main(x, was) { return !weak(was) ? x : x.exact >= 90 ? x.alone : null; }
  function gain(x, was) { var a = main(x, was), b = main(was, was); return a ? a.exact - b.exact : -1e9; }
  // Would the one left alone do worse? By the lower of the two cases, the one Results shows. Staying at 90% or more isn't hurt.
  function hurts(x, was) { return !!(x.alone && was.alone && x.alone.exact < 90 && x.alone.score < was.alone.score && was.alone.exact - x.alone.exact >= 1); }
  // Under this score a point says little, so the page counts the age the money lasts to.
  var LOW = 20;
  // Low = the money itself runs out in nearly all of them. A score held down by an amount to leave behind isn't told in ages: they couldn't move.
  function isLow(x) { var L = x.lasts, c = L && L.curve; return x.exact < LOW && !!L && (!c || !c.length || c[c.length - 1][1] < LOW); }
  function until(x) { return x.lasts ? x.lasts.at90 : null; }      // null: it's under 90% from the first year
  function at(x, share) { var L = x.lasts, a = share === 50 ? L.at50 : L.at90; return a === null ? L.from - 1 : a; }
  function years(x) { var L = x.lasts; return !L ? 0 : (L.at90 === null ? L.from - 1 : L.at90) * 1000 + (L.at50 === null ? L.from - 1 : L.at50); }

  // "What would help most": each suggestion scored whole, the best one of each kind, the best three, then those together.
  // null until every score is in, so nothing jumps. easy: never asked for a plan that holds up.
  function help(p, peek, ask, pair, shell) {
    var was = judge(p, peek, ask, pair), list = LIST.filter(function (l) { return l.id !== 'cuts' && l.id !== 'slow'; }).map(function (l) { return { l: l, v: idea(l, p, false) }; }).filter(function (x) { return x.v !== null; });
    list.forEach(function (x) { var d = {}; d[x.l.id] = x.v; x.d = d; x.plan = planOf(p, d, shell); x.r = judge(x.plan, peek, ask, pair); });
    var out = { ready: false, done: list.filter(function (x) { return x.r; }).length, of: list.length, was: was, top: [], joint: [], together: null, mix: null, low: false, weak: weak(was) };
    if (!was || was.failed || list.some(function (x) { return !x.r; })) return out;
    var low = out.low = isLow(was);
    out.lost = list.some(function (x) { return x.r.failed; });
    // Low: every age on the list answers one question. The age it lasts to in 90% of the simulations, the same as the picture and Try changes. Half only when nothing moves that age.
    var ok = list.filter(function (x) { return !x.r.failed; }), longer = function (n) { return ok.filter(function (x) { return x.r.lasts && was.lasts && at(x.r, n) > at(was, n); }); };
    // The best of each kind. Part-time work starts where full work ends, so beside a later stop it reads as the same step twice.
    var pick = function (good, n) {
      good = good.slice().sort(function (a, b) { return low ? at(b.r, n) - at(a.r, n) || years(b.r) - years(a.r) : gain(b.r, was) - gain(a.r, was) || b.r.exact - a.r.exact; });
      var seen = {}, best = good.filter(function (x) { var first = !seen[x.l.kind]; seen[x.l.kind] = 1; return first; });
      if (best.some(function (x) { return x.l.kind === 'stop'; })) best = best.filter(function (x) { return x.l.kind !== 'part'; });
      // Few things move a very low plan, so the other partner's version of the same change gets a free place.
      if (low) best = best.concat(good.filter(function (x) { return best.indexOf(x) < 0 && x.l.kind !== 'part'; }).slice(0, Math.max(0, 3 - best.length)));
      return best;
    };
    var noPart;
    if (low) {
      var by90 = pick(longer(90), 90);
      out.share = by90.length ? 90 : 50; noPart = by90.length ? by90 : pick(longer(50), 50);
    } else {
      // Results doesn't give the second score beside a change, so it never suggests one that lowers it. Try changes has it, with a warning.
      var good = ok.filter(function (x) { return gain(x.r, was) >= 1; }), safe = good.filter(function (x) { return !hurts(x.r, was); });
      out.held = good.length > safe.length; noPart = pick(safe);
    }
    out.top = noPart.slice(0, 3); out.joint = out.top;
    if (out.top.length > 1) {
      out.mix = {}; out.top.forEach(function (x) { out.mix[x.l.id] = x.v; });
      out.together = judge(planOf(p, out.mix, shell), peek, ask, pair);
      if (!out.together) return out;
      if (out.together.failed || !main(out.together, was)) out.together = false;
    } else if (out.top.length) out.mix = out.top[0].d;
    out.ready = true;
    // V20.16: what the button turns on, when it gets to 90%, is tried without cutting back too. The rows don't wait for it. '' = nothing to say.
    var set = out.together ? { x: out.together, d: out.mix } : out.top.length === 1 ? { x: out.top[0].r, d: out.mix } : null, q = set && planOf(p, set.d, shell);
    out.bare = set && counts(p, q, set.x) ? (out.weak ? bareAlone(set.x, judge(bare(q), peek, ask, pair)) : bareLine(set.x, bareScores(q, peek, ask, pair))) : '';
    return out;
  }
  // The rows of Try changes, best first, set once on opening so they never jump. null while scores are on their way.
  function order(p, peek, ask, pair, shell, easy) {
    var was = judge(p, peek, ask, pair), low = was && isLow(was), wait = !was;
    var rows = LIST.filter(function (l) { return !l.other && l.has(p); }).map(function (l, i) {
      var v = offer(l, p, easy), d = {}, r; if (v === null) return { id: l.id, k: -1e9, i: i };
      if (easy) return { id: l.id, k: 0, i: i };
      d[l.id] = v; r = judge(planOf(p, d, shell), peek, ask, pair); if (!r) { wait = true; return null; }
      return { id: l.id, k: r.failed || was && was.failed ? -1e8 : low ? years(r) : weak(was) ? r.low : r.exact, i: i };
    });
    return wait ? null : rows.sort(function (a, b) { return b.k - a.k || a.i - b.i; }).map(function (x) { return x.id; });
  }

  // ---- words --------------------------------------------------------------------------------
  function many(n) { return n + (n === 1 ? ' change' : ' changes'); }
  function lines(a) { return a.length < 3 ? a.join(' and ') : a.slice(0, -1).join(', ') + ', and ' + a[a.length - 1]; }
  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
  function names(p, d) { return ids(d).filter(function (id) { return get(id).has(p); }).map(function (id) { return get(id).add(p, d[id], Object.assign({}, p, toStore(p, d))); }); }
  function quote(list) { return lines(list.map(function (x) { return '\u201c' + x + '\u201d'; })); }
  // A change that went because the plan it was measured from is different now. same = still about the same people.
  function gone(list, same) {
    var it = list.length > 1;
    return (same ? 'You changed ' + (it ? 'numbers' : 'a number') + ' that ' + quote(list) + (it ? ' start' : ' starts') + ' from' : 'Your plan changed') + ', so ' + (same ? (it ? 'they are' : 'it is') : quote(list) + (it ? ' are' : ' is')) + ' no longer being tried.';
  }
  // The one left alone, in words that say who died: "if you died at 80, your partner would". Never a bare "you alone" beside a change.
  function ifDied(c) { return T().when(c) + ', ' + T().who(c) + ' would '; }
  function sameCase(x, c) { return (x && x.cases || []).filter(function (y) { return y.who === c.who; })[0]; }
  function nowFor(was, c) { var b = sameCase(was, c); return b ? ', now ' + b.score + '%' : ''; }
  // The warning on a change. Said when it hurts them and the score together doesn't show it: that one holds or rises, stays at 90% while theirs
  // drops under, or falls by far less.
  function hurtLine(x, from) {
    if (!hurts(x, from) || !sameCase(from, x.alone) || !(x.score >= from.score || x.exact >= 90 || from.alone.exact - x.alone.exact >= from.exact - x.exact + 10)) return '';
    return cap(ifDied(x.alone)) + 'do worse: ' + x.alone.score + '%' + nowFor(from, x.alone) + '.';
  }
  // The same for a change that helps them, while they're the ones it's about: the score together may hardly move, and "no change" would be wrong.
  function helpLine(x, from) { return weak(from) && x.alone && x.alone.score > from.alone.score && sameCase(from, x.alone) ? cap(ifDied(x.alone)) + 'be at ' + x.alone.score + '%' + nowFor(from, x.alone) + '.' : ''; }
  // The two of you are at 90% and the one left isn't. was = the plan without the changes, null when nothing is on.
  function leftLine(x, was) {
    if (!weak(x)) return ''; var b = was && sameCase(was, x.alone), still = b && b.score === x.alone.score;
    return 'The two of you ' + (was && was.exact < 90 ? 'reach 90%' : 'are at 90% or more') + ', but ' + ifDied(x.alone) + (still ? 'still ' : '') + 'be at ' + x.alone.score + '%' + (still ? '' : was ? nowFor(was, x.alone) : '') + '.';
  }
  // Why the changes together give less than their gains added up. '' when they don't, as shown and in truth. Not for a list told in ages.
  function overlap(H) {
    if (!H.together || H.share || H.top.length < 2) return '';
    var b = main(H.was, H.was), t = main(H.together, H.was), n = H.top.length, sum = function (k) { return H.top.reduce(function (s, x) { return s + main(x.r, H.was)[k] - b[k]; }, 0); };
    if (!t || !(t.score - b.score < sum('score') && t.exact - b.exact < sum('exact'))) return '';
    return 'This is less than the ' + (n === 2 ? 'two' : 'three') + ' gains added up, because they overlap. Once one change makes the money last in a simulation, the other' + (n === 2 ? '' : 's') + ' can\u2019t add to that.';
  }
  // An age the money lasts to in 90% of the simulations.
  function age(x, share) { var L = x.lasts, a = L ? (share === 50 ? L.at50 : L.at90) : null; return !L ? '\u2026' : a === null ? 'not at any age' : a >= L.end ? 'the end' : String(a); }
  // What a change does, for a row. from = the scores without it. kind: 'score', 'age' (same = it doesn't move that age) or 'none'. share = tell it in
  // ages whatever the score, for a list that has to speak of one thing.
  function effect(x, from, share) {
    if (!x || !from) return null;
    if (x.failed || from.failed) return { kind: 'failed' };
    if (x.lasts && from.lasts && (share || isLow(from) && isLow(x))) return { kind: 'age', was: age(from, share), is: age(x, share), same: age(from, share) === age(x, share), share: share || 90 };
    if (x.score === from.score && !helpLine(x, from)) return { kind: 'none' };
    return { kind: 'score' };
  }
  // What someone should know before counting on a change. l, v = the change; p = the plan, now = the plan with everything on; x, from = with and without it.
  function notes(l, v, p, next, x, from, shell) {
    var out = [], ok = x && from && !x.failed && !from.failed;
    if (l.note && v > l.get(p)) out.push(l.note);
    // V20.17: what sets a cut off is the share of savings a year's bills would take, not a bad year. Steady markets set it off too.
    if (l.id === 'cuts' && v > 0) out.push('Savings are stretched when a year\u2019s bills would take more than ' + pct(next.guardrailCeiling) + ' of them.');
    if (l.id === 'cuts' && ok && x.score > from.score) out.push(from.score + '% to ' + x.score + '%, because you\u2019d be living on up to ' + v + '% less, sometimes for years. Count it only if you could.');
    if (l.id === 'stop' && next.spouseRetireAge !== p.spouseRetireAge && two(p) && !(p.spouseSalary > 0)) out.push('Your partner has no pay, so their date follows yours, to ' + next.spouseRetireAge + '.');
    if (l.kind === 'stop' && ME().planEndAge(next) !== ME().planEndAge(p)) out.push('The plan would then run to age ' + ME().planEndAge(next) + '.');
    if (l.id === 'stop' && p.pension > 0 && v > p.pensionStartAge) out.push('Your pension still starts at ' + p.pensionStartAge + '.');
    if (l.id === 'stop2' && p.spousePension > 0 && v > p.spousePensionStartAge) out.push('Their pension still starts at ' + p.spousePensionStartAge + '.');
    if (l.kind === 'ss' && v > l.get(p) && ok && until(x) !== null && until(from) !== null && until(x) < until(from)) out.push('Waiting has a catch. Savings drop faster at first, so a bad run of markets can hurt sooner.');
    if (ok) out = out.concat(hurtLine(x, from) || helpLine(x, from) || []);
    if (ok && effect(x, from).kind === 'none' && !isLow(x) && !hurtLine(x, from)) out.push(from.score >= 100 ? 'Your money already lasts in every simulation.' : 'It moves your score by less than 1 point.');
    return out;
  }
  // The one sentence at the top of Results. first, second = the two scores ({ score, exact, verdict }); second null = still to come, false = can't be had.
  // c = outcomeCounts. The words follow the exact score, never the rounded one.
  function headline(first, second, c, p, opts) {
    opts = opts || {}; var x = first.exact, s, n = c && c.n || 0, unpaid = n - (c ? c.funded : 0), noSavings = !!(c && n && c.startedAtZero === n), g = !!(c && opts.goal > 0 && c.funded > c.success), goalOnly = g && x < 90 && c.funded - c.success > unpaid;
    var pays = c && n ? c.funded * 100 / n : x;                                      // with an amount to leave behind, a miss isn't always the money running out
    var ss = p.ssBenefit > 0 || (two(p) && p.spouseSS > 0), pen = p.pension > 0 || (two(p) && p.spousePension > 0);
    if (goalOnly) s = x >= 80 ? 'Your money lasts, but in some simulations you leave less than you want to.' : 'Your money usually lasts, but you often leave less than you want to.';
    else if (noSavings && x < 90) s = 'Your income doesn\u2019t cover every bill.';
    else if (g && x < 90 && pays >= 50) s = 'Your money runs out in some simulations, and in others you leave less than you want to.';
    // V20.17: at 90% only because of automatic cuts, the sentence says so. Until that's known, or when it can't be checked, it claims only the score.
    else if (x >= 90 && opts.lean !== undefined && (!opts.lean || opts.lean.failed)) s = 'Your money lasts in at least 90% of the simulations.';
    else if (x >= 90 && opts.lean && opts.lean.on) s = opts.goal > 0 && opts.lean.funded >= 90 ? 'Your money lasts, but leaving what you want to depends on living on less than you planned.' : 'Your money lasts if you can live on less than you planned.';
    else if (x >= 90) s = 'Your money lasts, even in rough markets.';
    else if (x >= 80) s = 'Your money lasts in most simulations, but a bad run of markets could still use it up.';
    else if (x >= 65) s = 'Your money lasts more often than not, but not safely.';
    else if (x >= 50) s = 'Your money lasts in at least half the simulations, but that\u2019s far from safe.';
    else s = 'Your money runs out in ' + (pays <= 0 ? 'every simulation.' : pays < 5 ? 'almost every simulation.' : 'most simulations.');
    if (pays < LOW && !goalOnly && !noSavings && (ss || pen)) s += ' ' + (ss ? 'Your Social Security doesn\u2019t.' : 'Your pension doesn\u2019t.');
    // Never "it lasts" and nothing more while the one left isn't at 90%.
    if (second && x >= 90 && second.exact < 90) s += second.cause === 'legacy' ? ' But you might leave less than you want to ' + T().when(second) + '.' : ' But it might not ' + T().when(second) + '.';
    return s;
  }
  // ---- a plan at 90% only because of automatic cuts (V20.17) ---------------------------------
  // x = the score together. null = still to come, failed = couldn't be checked, on = under 90% without them. never = no simulation had a cut, so
  // there is nothing to check. funded = how often the money itself lasts without them (a score can also ask for money left at the end).
  function leans(p, x, peek, ask, never) {
    if (!p.enableGuardrails || never || !(x.exact >= 90)) return { on: false };
    var q = bare(p), b = peek(q, 'both'); if (!b) { ask(q, 'both'); return null; } if (b.failed) return { failed: true };
    var c = b.lasts && b.lasts.curve;
    return b.exact < 90 ? { on: true, score: b.score, exact: b.exact, funded: c && c.length ? c[c.length - 1][1] : b.exact } : { on: false, score: b.score, exact: b.exact };
  }
  // The same for the one left alone. c = the case that's harder without cuts, cases = both of them.
  function leansAlone(p, second, peek, ask) {
    if (!p.enableGuardrails || !second || !(second.exact >= 90)) return { on: false };
    var q = bare(p), l = peek(q, 'left'); if (!l) { ask(q, 'left'); return null; }
    var h = Array.isArray(l) ? T().harder(l) : null; return !h ? { failed: true } : { on: h.exact < 90, c: h, cases: l };
  }
  var DEPENDS = 'Depends on cutting back';
  // What stands for a score in place of On Track. '' in word = nothing can be claimed yet, and note says why. null = its own word is right.
  function status(L) { return !L ? { word: '', note: 'Checking this without automatic cuts\u2026' } : L.failed ? { word: '', note: 'We couldn\u2019t check this without automatic cuts.' } : L.on ? { word: DEPENDS, note: '' } : null; }
  // Under the second score. The case that's harder without cuts can be the other person, so the sentence says who.
  function aloneLine(second, L) {
    if (!L || !L.on) return ''; return L.c.who === second.who ? 'Without automatic cuts, this would be ' + L.c.score + '%.' : 'Without automatic cuts, ' + ifDied(L.c) + 'be at ' + L.c.score + '%.';
  }
  // Each death on the page about the second score has a word of its own, also when the harder one is under 90%. list = the cases with cuts.
  // One word for each, in order; null = its own is right, '' = not known yet, or it couldn't be checked.
  function deathWords(p, list, peek, ask) {
    var need = p.enableGuardrails && (list || []).some(function (x) { return x.exact >= 90; }), q = need && bare(p), l = need ? peek(q, 'left') : null; if (need && !l) ask(q, 'left');
    return (list || []).map(function (x) { if (!need || x.exact < 90) return null; var b = Array.isArray(l) ? l.filter(function (y) { return y.who === x.who; })[0] : null; return !b ? '' : b.exact < 90 ? DEPENDS : null; });
  }
  // The word under a score on Try changes, where the scores count cuts. q = the plan the score x is for.
  function wordFor(q, x, peek, ask) {
    var L = leans(q, x, peek, ask, false), s = status(L); return !s ? x.word : s.word || (L ? 'Not checked without cuts' : 'Checking\u2026');
  }
  // The plan's own cuts, in a sentence. How many simulations had one, then the typical one among those: its size, and its years in all.
  function cutsLine(p, results) {
    var g = results.guardrailSummary; if (!g || !g.cutCount || !(g.medianCutDollars > 0)) return '';
    var end = results.planEndAge, start = Math.max(p.currentAge, two(p) ? Math.min(p.retireAge, p.currentAge + p.spouseRetireAge - p.spouseAge) : p.retireAge), n = g.typicalCutYears, less = g.medianCutDollars / 12;
    return (g.cutRate > 50 ? 'In most simulations' : 'In about ' + Math.max(1, Math.round(g.cutRate)) + '% of the simulations') + ', everyday spending ' +
      // A plan that already spends less later has two planned amounts, so one "from" would be wrong.
      (p.enableSpendingReduction && p.spendingReductionPercent > 0 ? 'was about ' + usd10(less) + ' a month less than planned' : 'fell from ' + usd10(month(p)) + ' to about ' + usd10(month(p) - less) + ' a month') +
      ', typically for ' + (n > (end - start + 1) / 2 ? 'most of retirement.' : 'about ' + n + (n === 1 ? ' year' : ' years') + ' in all.');
  }
  // ---- the bar under the score (V20.18) -------------------------------------------------------
  // Can you spend what you planned? s = MockEngine's outcomes: the ways a simulation can end, which add up to all of them. Every share is said the way
  // the score is (rounded down, the last one is what's left of 100), so the parts that last add up to the score exactly.
  // null = the counts aren't the ones the score rests on, so nothing may be said beside it. at(age) = an age in words (cvAgeBoth).
  // Each row: ticks = its lines out of 100, share = the number said, high = how high its lines stand, words = [text or { b: bold text }].
  function bar(p, results, s, at) {
    var c = results.outcomeCounts, g = results.goal || 0, n = s && s.n; if (!n || !c || n !== c.n || s.plan.count + s.cuts.count !== c.success || s.out.count !== n - c.funded) return null;
    var down = function (k) { return Math.floor(k * 100 / n); }, A = down(s.plan.count), S = down(c.success), F = down(c.funded), ticks = { plan: A, cuts: S - A, goal: F - S, out: 100 - F };
    var pay = c.startedAtZero === n, later = p.enableSpendingReduction && p.spendingReductionPercent > 0, m = month(p), per = function (x) { return { b: usd10(x) + ' a month' }; }, had = !!(p.enableGuardrails && results.guardrailSummary && results.guardrailSummary.cutCount), left = g > 0 ? ME().formatCurrency(g, { compact: true }) : '';
    // V20.19 (Cris): the size of the cut as a share of the plan. Each year's cut is measured against that year's own planned amount, so it holds where
    // spending drops later too. There the share leads and the dollars are "around": they are of two amounts, so they needn't divide into the first one.
    var part = Math.round((s.cuts.part || 0) * 100), less = Math.max(10, (s.cuts.less || 0) / 12), end = results.planEndAge, start = Math.max(p.currentAge, two(p) ? Math.min(p.retireAge, p.currentAge + p.spouseRetireAge - p.spouseAge) : p.retireAge), y = s.cuts.years;
    var last = (had ? 'would ' : '') + (pay ? 'cover' : 'last on'), only = pay ? 'cover every bill only if you ' : left ? 'get there only if you ' : 'last only if you ', where = at || String;
    var words = {
      plan: (later || !(m >= 5) ? [last + ' the spending you planned'] : [last + ' the everyday spending you planned, ', per(m)]).concat(left ? [', and leave ' + left] : [], had ? [', without automatic cuts'] : []),
      // A plan that already spends less later has two planned amounts, so one "to about" would be wrong.
      cuts: (later ? part ? [only + 'spend ', { b: 'about ' + part + '% less' }, ' than planned, a cut of around ' + usd10(less) + ' a month'] : [only + 'spend about ', per(less), ' less than planned'] : [only + 'cut ' + (s.plan.count ? 'back' : 'everyday spending') + ' to about ', per(Math.max(0, m - less))].concat(part ? [', ' + part + '% less than planned'] : [])).concat([', typically for ' + (y > (end - start + 1) / 2 ? 'most of retirement' : 'about ' + y + (y === 1 ? ' year' : ' years') + ' in all')]),
      goal: [(pay ? 'cover every bill' : 'last') + ', but leave less than ' + left],
      out: [(pay ? 'don\u2019t cover every bill' : 'run out of money') + (s.cuts.count && !s.goal.count ? ' even so' : had ? ' even with automatic cuts' : '')].concat(s.out.age != null && s.out.count * 100 >= n ? [', typically ', { b: 'around age ' + where(s.out.age) }] : [])
    };
    var rows = ['plan', 'cuts', 'goal', 'out'].filter(function (k) { return s[k].count > 0; }).map(function (k) {
      return { id: k, ticks: ticks[k], share: s[k].count === n ? '100%' : s[k].count * 100 < n ? 'under 1%' : ticks[k] === 100 ? 'over 99%' : ticks[k] + '%', high: Math.max(0.12, s[k].lean), words: words[k] };
    });
    var G = results.guardrailSummary, rate = G ? Math.round(G.cutRate) : 0, lower = rows.some(function (r) { return r.ticks > 0 && r.high < 0.995; });
    // Green means it would have lasted without cuts, not that there were none: with them on, most simulations can have one while few need it. So how
    // often they came stands on the page, in words, whenever it's more than the amber part says.
    var often = !had ? '' : G.cutCount === n ? 'every simulation' : rate > 99 ? 'almost every simulation' : 'about ' + rate + '% of the simulations';
    return { rows: rows, often: had && rate > ticks.cuts ? 'Nobody can tell ahead of time which ones need cuts, so spending was lowered in ' + often + '.' : '', note: 'Each line is 1% of the simulations.' + (lower ? ' Shorter lines had less to live on.' : ''),
      tip: (lower ? (s.plan.count ? 'Green stands at full height, because ' + (had ? 'it lasts without a single cut' : 'every planned bill gets paid') + '. The others stand' : 'A line stands') + ' at the share of planned bills that got paid in the leanest year, typical for the color. ' : '') + 'Everyday spending leaves out housing and health care, which Compass counts on top.' };
  }
  // Which scores Try changes speaks in. true = without automatic cuts: the plan is at 90%, together or for the one left alone, only because of
  // them, so with them every change would read "No change". null = still to come. was = the plan's scores with cuts.
  function plain(p, was, peek, ask, pair) {
    if (!p.enableGuardrails) return false; if (!was) return null; if (was.failed || was.exact < 90) return false;
    var b = bareScores(p, peek, ask, pair); return !b ? null : b.failed ? false : b.exact < 90 || (was.low >= 90 && b.low < 90);
  }
  // After the big number. The end ages are the ones the simulations ran to.
  function scoreLine(results) {
    var p = results.params, end = results.planEndAge, g = results.goal || 0, c = results.outcomeCounts || {}, them = two(p) ? p.spouseAge + end - p.currentAge : null;
    return 'of the simulations had enough ' + (c.n && c.startedAtZero === c.n ? 'income' : 'money') + ' until ' + (!two(p) ? 'you\u2019re ' + end : them === end ? 'you\u2019re both ' + end : 'you\u2019re ' + end + ' and your partner is ' + them) + (g > 0 ? ', with ' + ME().formatCurrency(g, { compact: true }) + ' left' : '') + '.';
  }
  // V20.16: Compass never suggests spending more or stopping sooner on the strength of cutting back. Does a plan stay at 90% without it, for both
  // of a couple? null = still to come. One that couldn't be worked out doesn't hold. A plan that never cuts back is judged as it always was.
  function holds(plan, peek, ask, pair) {
    if (!plan.enableGuardrails) return true;
    var b = bareScores(plan, peek, ask, pair); return b ? !b.failed && b.low >= 90 : null;
  }
  // The plan's scores without cutting back. The one together comes first, and under 90% it is the whole answer: the one left alone isn't worked out.
  function bareScores(plan, peek, ask, pair) {
    var q = bare(plan), b = peek(q, 'both'); if (!b) { ask(q, 'both'); return null; }
    return !b.failed && b.exact < 90 ? { score: b.score, exact: b.exact, alone: null, cases: [], low: b.exact } : judge(q, peek, ask, pair);
  }
  // On Try changes, for a plan at 90% that needs cutting back to be there. b = the same plan without it. '' when there is nothing to say.
  // Is there anything to check? p = the saved plan, q = with changes, x = q's scores. Not when cutting back is itself what's new: its own note says it.
  function counts(p, q, x) { return !!(p.enableGuardrails && q.enableGuardrails && x && !x.failed && x.exact >= 90); }
  // Can what's being tried be kept? Once its own score is in, and it's known what it would be without cutting back, or that this can't be worked out:
  // the page says so then, the score is still real, and a failed check is only tried again on a reload, so waiting for it would be for good.
  function canKeep(p, q, x, b) { return !!x && !x.failed && !(counts(p, q, x) && !b); }
  // named = a sentence about the one left alone stands beside it, so the line says whose score this is.
  function bareLine(x, b, named) {
    if (!x || x.failed || x.exact < 90) return ''; if (!b) return 'Checking this without automatic cuts\u2026'; if (b.failed) return 'We couldn\u2019t check this without automatic cuts.';
    if (b.exact < 90) return 'Without automatic cuts, ' + (named ? 'the two of you would be at ' : 'this would be ') + b.score + '%.';
    return b.alone && b.alone.exact < 90 && x.alone && x.alone.exact >= 90 ? 'Without automatic cuts, ' + ifDied(b.alone) + 'be at ' + b.alone.score + '%.' : '';
  }
  // Where the scores around it are for the one left alone, "this" is that person's score too. b = both scores without cutting back.
  function bareAlone(x, b) {
    return b && !b.failed && b.alone && b.alone.exact < 90 ? 'Without automatic cuts, this would be ' + b.alone.score + '%.' : bareLine(x, b, true);
  }
  // Does the page speak of the one left alone beside x?
  function speaksOfOne(x, from) { return weak(x) || !!(x && from && !x.failed && !from.failed && (hurtLine(x, from) || helpLine(x, from))); }
  // A change that asks more of the plan: more spending or rent, work or saving that stops or shrinks, Social Security sooner.
  function asksMore(l, p, v) { var g = l.get(p); return l.kind === 'cuts' ? false : l.kind === 'spend' || l.kind === 'rent' ? v > g : v < g; }
  function goal(word) { return word === 'On Track' ? '90% or more is On Track.' : 'The goal is 90%, which is On Track.'; }
  // How much more a plan at 90% could spend. For a couple the confirmed amount is about both of them alive, so it's tried on the one left too, then
  // half of it, then a quarter. null = still working it out. V20.16: all of it with cutting back turned off, when the plan has it on. cuts = the plan
  // itself needs cutting back to be at 90%, so there is nothing to add.
  // Under $1,200 a year, spending isn't among the changes, and planOf would hand back the plan as it was, untested.
  function spendOf(p, v, shell) { return get('spend').has(p) ? planOf(p, { spend: v }, shell) : ME().normalizeParams(Object.assign({}, p, { spending: Math.round(v * 12) })).params; }
  function room(p, results, peek, ask, pair, shell) {
    var on = !!p.enableGuardrails;
    // Asked before the slow search for the amount: a plan that needs cutting back has its answer already.
    if (on) { var b = bareScores(p, peek, ask, pair); if (b && b.failed) return { failed: true }; if (b && b.low < 90) return { more: 0, cuts: true }; if (!b) return null; }
    if (!results.sustainableChecked) return null;
    var S = on ? results.sustainableSpendingNoCuts : results.sustainableSpending, cap = !!(on ? results.sustainableNoCutsCapped : results.sustainableCapped), more = S == null ? 0 : Math.floor((S - p.spending) / 120) * 10, own = on ? { on: true } : {};
    if (more < 10) return Object.assign({ more: 0 }, own);
    if (!pair) return Object.assign({ more: more, capped: cap }, own);
    for (var i = 0, m = more; i < 4 && m >= 10; i++, m = Math.floor(m / 20) * 10) {
      var r = judge(bare(spendOf(p, month(p) + m, shell)), peek, ask, pair); if (!r) return null; if (r.failed) return { failed: true };
      if (r.low >= 90) return Object.assign({ more: m, both: !!r.alone, capped: i === 0 && cap }, own);
    }
    return Object.assign({ more: 0, both: true }, own);
  }
  function roomLine(r) {
    if (r.failed) return ''; if (r.cuts) return 'There\u2019s no room to spend more. This plan already counts on automatic cuts.';
    return r.more ? 'You could spend ' + (r.capped ? 'at least ' : 'about ') + usd(r.more) + ' a month more and ' + (r.both ? 'both scores would still be 90% or more' : 'still be at 90%') + (r.on ? ', even without automatic cuts.' : '.')
      : 'There\u2019s no room to spend more and ' + (r.both ? 'keep both scores' : 'stay') + ' at 90%' + (r.on ? ' without automatic cuts.' : '.');
  }
  // What spending alone would take, from the confirmed safe-to-spend figure. null = nothing to say yet, or it couldn't be checked.
  function far(p, results, first) {
    if (!results.sustainableChecked) return null;
    // V20.16: for a plan with automatic cuts, the amount that gets there without them, the same standard as room.
    var on = !!p.enableGuardrails, S = on ? results.sustainableSpendingNoCuts : results.sustainableSpending, E = p.spending, you = two(p) ? 'the two of you' : 'you';
    if (first.exact >= 90) return null;                                           // see room
    if (S == null || S <= 0) return 'Spending less can\u2019t get ' + you + ' to 90% by itself.';
    var cut = E - S; if (cut <= 0) return null;
    return 'On spending alone, it would take about ' + usd10(Math.ceil(cut / 120) * 10) + ' a month less to get ' + you + ' to 90%' + (on ? ' without automatic cuts.' : '.') + (cut > E * 0.4 ? ' That\u2019s a lot to cut, so look at several changes together.' : '');
  }

  var api = { engine: null, scores: null, LIST: LIST, LOW: LOW, isLow: isLow, offer: offer, turn: turn, room: room, roomLine: roomLine, bare: bare, bareScores: bareScores, holds: holds, leans: leans, leansAlone: leansAlone, status: status, deathWords: deathWords, wordFor: wordFor, aloneLine: aloneLine, cutsLine: cutsLine, bar: bar, plain: plain, counts: counts, canKeep: canKeep, bareLine: bareLine, speaksOfOne: speaksOfOne, asksMore: asksMore, get: get, idea: idea, fits: fits, same: same, whose: whose, keep: keep, now: now, prune: prune, ids: ids, without: without, plus: plus, toStore: toStore, planOf: planOf,
    judge: judge, gain: gain, weak: weak, main: main, hurts: hurts, hurtLine: hurtLine, helpLine: helpLine, leftLine: leftLine, overlap: overlap, until: until, years: years, help: help, order: order, many: many, lines: lines, cap: cap, names: names, quote: quote, gone: gone, age: age, effect: effect, notes: notes, headline: headline, scoreLine: scoreLine, goal: goal, far: far, usd: usd, usd10: usd10 };
  return api;
});
