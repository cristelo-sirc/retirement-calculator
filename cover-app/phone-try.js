// phone-try.js — V20.12: trying a suggested change on a phone. Rules and words only, no screen (phone-try.jsx draws them) and no math:
// every score is MockEngine.scoreAsync or survivorAsync, worked out through ScorePool. What's being tried is the record a laptop's Try Changes
// uses (index.html's `tried`, read by cvTriedNow): the dials moved, never a copy of the plan. Here `dials` is always what cvTriedNow answers.
(function (root, make) {
  var api = make(root);
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.PhoneTry = api;
})(typeof window !== 'undefined' ? window : null, function (win) {
  function ME() { return api.engine || win.MockEngine; }
  function T() { return api.scores || win.TwoScores; }
  var GROUP = { delay: ['retireAge'], spend: ['spending'], ss: ['ssClaimAge', 'spouseClaimAge'] };
  function groupOf(k) { return Object.keys(GROUP).filter(function (id) { return GROUP[id].indexOf(k) !== -1; })[0]; }

  // The changes being tried, oldest first: 'delay', 'spend', 'ss'.
  function ids(dials) { return Object.keys(dials).map(groupOf).filter(function (id, n, all) { return id && all.indexOf(id) === n; }); }
  // What a suggestion moves. A couple's (two-scores.js) carry it; one person's (computeMoves) are the same three.
  function patchOf(m, p) {
    return m.patch || (m.id === 'delay' ? { retireAge: Math.min(80, p.retireAge + 2) } : m.id === 'spend' ? { spending: Math.round((p.spending || 0) * 0.9 / 1000) * 1000 } : m.claim || {});
  }
  function without(dials, id) { var out = {}; Object.keys(dials).forEach(function (k) { if (groupOf(k) !== id) out[k] = dials[k]; }); return out; }
  // Adding a suggestion replaces any other value of the same dial, so what's tried is exactly what its card scored.
  function add(dials, m, p) { return Object.assign(without(dials, m.id), patchOf(m, p)); }
  function isOn(dials, m, p) {
    var patch = patchOf(m, p), mine = Object.keys(dials).filter(function (k) { return groupOf(k) === m.id; });
    return mine.length > 0 && mine.length === Object.keys(patch).length && mine.every(function (k) { return dials[k] === patch[k]; });
  }

  // What Keep lays over the plan, and the plan it gives: exactly what the setParams boundary will store, so the score shown is the one they get.
  // shell = CvPlan. In a plan begun here an edit also gives each person a health cost of their own (healthForNew, V20.5).
  function toStore(p, dials) { return Object.assign({}, dials, dials.retireAge !== undefined && ME().retirePatch ? ME().retirePatch(p, dials.retireAge) : {}); }
  function planOf(p, dials, shell) {
    var next = Object.assign({}, p, toStore(p, dials));
    if (shell && shell.isNew && ME().healthForNew) next = ME().healthForNew(p, next, (shell.kept || {}).healthcare);
    return ME().normalizeParams(next).params;
  }

  // ---- words --------------------------------------------------------------------------------
  function k(n) { return '$' + Math.round(n / 1000) + 'k'; }
  function many(n) { return n + (n === 1 ? ' change' : ' changes'); }
  function quote(list) { var a = list.map(function (x) { return '\u201c' + x + '\u201d'; }); return a.length < 3 ? a.join(' and ') : a.slice(0, -1).join(', ') + ', and ' + a[a.length - 1]; }
  // One change in words. A dial set on a laptop can hold any value, so the words come from the numbers, not from the suggestion.
  // again = this very change was kept already, and it is being offered once more on top.
  function words(id, p, dials, again) {
    if (id === 'spend') {
      var to = dials.spending, ten = to === Math.round((p.spending || 0) * 0.9 / 1000) * 1000;
      return { title: ten ? 'Cut spending ' + (again ? 'another ' : '') + '10%' : 'Spend ' + ME().formatCurrency(to) + ' a year', detail: ten ? k(to) + '/yr instead of ' + k(p.spending) : 'Instead of ' + ME().formatCurrency(p.spending) };
    }
    if (id === 'delay') {
      var at = dials.retireAge, n = Math.abs(at - p.retireAge), later = planOf(p, { retireAge: at }), mate = later.spouseRetireAge !== p.spouseRetireAge, span = later.endAge !== p.endAge;
      var years = n + (again ? ' more' : '') + (n === 1 ? ' year' : ' years');
      return { title: at > p.retireAge ? 'Delay retirement ' + years : 'Retire ' + years + ' earlier',
        // A partner's own date says nothing here: it only moves because they have no pay (retirePatch). Two new testers read "and your partner at 54" as a suggestion for them.
        detail: 'Retire at ' + at + ' instead of ' + p.retireAge + (mate || span ? '.' : '') + (mate ? ' Your partner has no pay, so their date just follows yours.' : '') + (span ? ' The plan would then run to age ' + ME().planEndAge(later) + '.' : '') };
    }
    var you = dials.ssClaimAge, them = dials.spouseClaimAge, all = [you, them].filter(function (x) { return x !== undefined; }), wait = ME().ssWaitable(p);
    var title = all.every(function (x) { return x === 70; }) ? 'Wait until 70 for Social Security' : 'Change when Social Security starts';
    if (!p.hasPartner) return { title: title, detail: 'Start at ' + you + ' instead of ' + p.ssClaimAge };
    var one = you !== undefined && them !== undefined && you === them && p.ssClaimAge === p.spouseClaimAge;
    return { title: title, detail: one ? 'You both start at ' + you + ' instead of ' + p.ssClaimAge
      : you !== undefined && them !== undefined ? 'You start at ' + you + ' instead of ' + p.ssClaimAge + ', and your partner at ' + them + ' instead of ' + p.spouseClaimAge
      : you !== undefined ? 'You start at ' + you + ' instead of ' + p.ssClaimAge + (wait.spouse ? '. Your partner still starts at ' + p.spouseClaimAge + '.' : '')
      : 'Your partner starts at ' + them + ' instead of ' + p.spouseClaimAge + (wait.user ? '. You still start at ' + p.ssClaimAge + '.' : '') };
  }
  function named(p, dials, had) { return ids(dials).map(function (id) { return words(id, p, dials, again(id, p, had)).title; }); }
  // had = the dials of the last Keep. The suggestion is the next step of the same kind while the plan still holds that value.
  function again(id, p, had) { return !!had && GROUP[id].some(function (x) { return had[x] !== undefined && had[x] === p[x]; }); }
  // What Keep did that a list could offer once more: 10% less spending, or a later date. A dial moved some other way isn't a step of that kind.
  function steps(p, dials) {
    var out = {}; if (dials.spending !== undefined && dials.spending === Math.round((p.spending || 0) * 0.9 / 1000) * 1000) out.spending = dials.spending; if (dials.retireAge > p.retireAge) out.retireAge = dials.retireAge; return out;
  }
  // A change that went because the plan it was measured from is different now. same = still about the same people.
  function gone(titles, same) {
    var it = titles.length > 1;
    return (same ? 'You changed ' + (it ? 'numbers' : 'a number') + ' that ' + quote(titles) + (it ? ' start' : ' starts') + ' from' : 'Your plan changed') + ', so ' + (same ? (it ? 'they are' : 'it is') : quote(titles) + (it ? ' are' : ' is')) + ' no longer being tried.';
  }

  // ---- the scores ---------------------------------------------------------------------------
  // What the page shows. first = the saved plan's score on Results; two = both scores of a couple (TwoScores.read), or null; a = the tried
  // plan's own score from ScorePool, left = its scores for one of them alone ([] = no such death is tested in it). null = still being worked out.
  // Without two, left can still hold scores: a later date can stretch a plan that was too short to test one of them alone.
  // rows: { name, was, is }: was and is are { score, word } or null, and is is false when that death isn't tested any more.
  function result(first, two, a, left) {
    var pair = !!(two && two.on && two.second !== false), out = { wait: false, failed: false, rows: [], note: '', first: a };
    var names = function (c) { return T().label(c).replace('Your partner', 'Partner'); };
    var fresh = !two && (left === null || (left && (left.failed || left.length > 0))), both = pair || fresh;
    out.failed = !!((a && a.failed) || (both && left && left.failed)); out.wait = !out.failed && (!a || (pair && !two.second) || (both && !left));
    var known = !out.wait && !out.failed;
    out.rows.push({ name: two || fresh ? 'Together' : '', was: { score: first.score, word: first.word }, is: known ? { score: a.score, word: a.word } : null });
    if (!pair) { if (fresh) { var n = known && T().harder(left); out.rows.push({ name: n ? names(n) : 'One of you alone', was: null, is: n || null }); } return out; }
    if (!known) { out.rows.push({ name: names(two.second), was: two.second, is: null }); return out; }
    T().sides(two, left).forEach(function (x) { out.rows.push({ name: names(x), who: x.who, was: x.was, is: x.is || false }); });
    var h = T().harder(left); if (!h) return out;
    var m = { d1: a.score - first.score, d2: h.score - two.second.score, both: a, second: h, cases: left }, low = Math.min(first.score, two.second.score), now = Math.min(a.score, h.score);
    out.second = h;
    out.note = [T().trade(m, two), left.length > 1 && h.who !== two.second.who ? 'The lower of the last two would then be ' + T().who(h) + ' alone.' : '',
      now < low ? 'Your lowest score would go from ' + low + '% to ' + now + '%.' : ''].filter(Boolean).join(' ');
    return out;
  }
  // A change that does nothing, or does harm, on top of the others. a0 and left0 = the scores without it, if they're known.
  function extra(title, rest, now, a0, left0, pair) {
    if (!now.first || now.wait || now.failed || !a0 || a0.failed || (pair && !Array.isArray(left0))) return '';
    var x = now.first.score - a0.score, h = pair && T().harder(left0), y = pair && h && now.second ? now.second.score - h.score : 0;
    return x > 0 || y > 0 ? '' : '\u201c' + title + '\u201d ' + (x < 0 || y < 0 ? 'takes points away' : 'adds nothing') + ' on top of ' + (rest > 1 ? 'the others' : 'the other one') + '.';
  }
  // The same in one sentence, for a screen reader.
  function said(s) {
    if (s.failed) return 'We couldn\u2019t work this one out here.';
    if (s.wait) return 'Working out the score.';
    return s.rows.map(function (r) { return (r.name || 'Your score') + ': ' + (r.is ? r.is.score + '%' : 'not tested any more') + (r.was ? ', now ' + r.was.score + '%' : '') + '.'; }).join(' ') + ' Not in your plan yet.';
  }

  var api = { engine: null, scores: null, GROUP: GROUP, ids: ids, patchOf: patchOf, without: without, add: add, isOn: isOn, toStore: toStore, planOf: planOf, words: words, named: named, again: again, steps: steps, gone: gone, many: many, quote: quote, result: result, extra: extra, said: said };
  return api;
});
