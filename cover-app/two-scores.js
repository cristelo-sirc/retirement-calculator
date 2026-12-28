// two-scores.js — V20.10: the second score a couple sees, for one of them alone, and what each suggested change does to both.
// Plain data and rules, no screen (two-scores.jsx draws them) and no math: every score is MockEngine.scoreAsync or
// MockEngine.survivorAsync, worked out through ScorePool. `peek(plan, kind)` answers with a score if it's known: kind 'both' is a
// plan's own score, kind 'left' the list of cases where one of the two dies. An unknown one goes on `want`, and the page asks again.
(function (root, make) {
  var api = make(root);
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.TwoScores = api;
})(typeof window !== 'undefined' ? window : null, function (win) {
  function ME() { return api.engine || win.MockEngine; }
  function norm(p) { return ME().normalizeParams(p).params; }
  var QUICK = 500;                                        // futures in the sample that picks who waits for Social Security (the fewest a plan may have)

  // Is there a second score at all? Not for one person, nor for a plan too short to reach the check.
  function applies(p) { return !!(p && p.hasPartner && ME().survivorAsync && ME().survivorCases(p).length); }
  // The harder of the two cases, by the unrounded rate; the first one on a tie. The rule extrasAsync has used since V20.3.
  function harder(list) { return (list || []).reduce(function (a, x) { return !a || x.exact < a.exact ? x : a; }, null); }

  // The changes computeMoves tests, as whole plans, so that both scores can be worked out for each. Same words, same amounts
  // (tests/v20-10.test.js compares them). `patch` holds only the Try Changes dials.
  function changes(p) {
    var out = [], k = function (n) { return '$' + Math.round(n / 1000) + 'k'; }, m = ME();
    var at = Math.min(80, p.retireAge + 2), yrs = at - p.retireAge;
    if (yrs > 0) {
      var later = norm(Object.assign({}, p, m.retirePatch(p, at)));
      out.push({ id: 'delay', title: 'Delay retirement ' + yrs + (yrs === 1 ? ' year' : ' years'), patch: { retireAge: at }, plan: later,
        detail: 'Retire at ' + at + ' instead of ' + p.retireAge + (later.spouseRetireAge !== p.spouseRetireAge ? ', and your partner at ' + later.spouseRetireAge : '') +
          (later.endAge !== p.endAge ? ' (also extends the plan to age ' + m.planEndAge(later) + ')' : '') });
    }
    var cut = Math.round((p.spending || 0) * 0.9 / 1000) * 1000;
    if (cut !== p.spending) out.push({ id: 'spend', title: 'Cut spending 10%', patch: { spending: cut }, plan: norm(Object.assign({}, p, { spending: cut })), detail: k(cut) + '/yr instead of ' + k(p.spending) });
    var w = m.ssWaitable(p), ways = [], add = function (patch, detail) { ways.push({ patch: patch, detail: detail, plan: norm(Object.assign({}, p, patch)) }); };
    if (w.user) add({ ssClaimAge: 70 }, 'You claim at 70 instead of ' + p.ssClaimAge + (w.spouse ? '; your partner stays at ' + p.spouseClaimAge : ''));
    if (w.spouse) add({ spouseClaimAge: 70 }, 'Spouse claims at 70 instead of ' + p.spouseClaimAge + (w.user ? '; you stay at ' + p.ssClaimAge : ''));
    if (w.user && w.spouse) add({ ssClaimAge: 70, spouseClaimAge: 70 }, 'Claim at 70 instead of ' + p.ssClaimAge + '/' + p.spouseClaimAge + ' (both of you)');
    if (ways.length) out.push({ id: 'ss', title: 'Wait until 70 for Social Security', ways: ways });
    return out;
  }

  // Everything the screens show for plan p, from what is known so far. first = its own score { score, exact, verdict, word }.
  // second: null while it's being worked out, false if it can't be. moves: null until every change has both its scores, so the order never
  // jumps. opts.all adds `all`, every listed change together (Try Changes); opts.list = false asks for the second score only.
  function read(p, first, peek, opts) {
    opts = opts || {};
    var r = { on: applies(p), first: first, second: null, cases: [], moves: null, all: null, done: 0, of: 0, lost: false, want: [] };
    if (!r.on) return r;
    function get(plan, kind) { var x = peek(plan, kind); if (!x) r.want.push({ plan: plan, kind: kind }); return x || null; }
    function pair(plan) {
      var b = get(plan, 'both'), l = get(plan, 'left');
      if (!b || !l) return null;
      return b.failed || l.failed || !harder(l) ? { failed: true } : { both: b, second: harder(l), cases: l, low: Math.min(b.exact, harder(l).exact) };
    }
    var left = get(p, 'left');
    if (!left) return r;
    if (left.failed || !harder(left)) { r.second = false; return r; }
    r.cases = left; r.second = harder(left); r.half = halved(p, r.second) || left.map(function (x) { return halved(p, x); }).filter(Boolean)[0] || '';
    if (opts.list === false || !first) return r;
    var list = api.changesOf(p), got = []; r.of = list.length;
    list.forEach(function (c) {
      if (c.ways) {                                       // a quick sample picks who waits, by the LOWER of the two scores, then by both together. A tie goes to one person waiting.
        var way = c.ways[0];
        if (c.ways.length > 1) {
          var tried = c.ways.map(function (x) { return pair(api.quickOf(x.plan)); });
          if (tried.some(function (x) { return !x; })) return;
          var top = null;
          tried.forEach(function (x, i) {
            if (x.failed) return;
            var sum = x.both.exact + x.second.exact;
            if (!top || x.low > top.low || (x.low === top.low && sum > top.sum)) { top = { low: x.low, sum: sum }; way = c.ways[i]; }
          });
        }
        c = Object.assign({}, c, way);
      }
      var x = pair(c.plan);
      if (!x) return;
      r.done++;
      if (x.failed) { r.lost = true; return; }
      got.push({ id: c.id, title: c.title, detail: c.detail, patch: c.patch, plan: c.plan, both: x.both, second: x.second, cases: x.cases, low: x.low, least: Math.min(x.both.score, x.second.score), d1: x.both.score - first.score, d2: x.second.score - r.second.score });
    });
    if (r.done < r.of) return r;
    r.moves = rank(got, Math.min(first.score, r.second.score)); r.guessed = guessed(p, [r.second].concat(r.moves.map(function (m) { return m.second; }))); r.held = got.filter(gains).length > r.moves.length;
    if (opts.all && r.moves.length > 1) {
      var together = r.moves.reduce(function (q, m) { return Object.assign(q, m.id === 'delay' ? ME().retirePatch(p, m.patch.retireAge) : m.patch); }, Object.assign({}, p)), y = pair(api.normOf(together));
      if (y && !y.failed) r.all = { both: y.both, second: y.second, cases: y.cases, d1: y.both.score - first.score, d2: y.second.score - r.second.score };
      else if (y) r.all = false;
    }
    return r;
  }
  // A change earns a place by adding a full point to either score, and the one that leaves the LOWER score highest comes first. Ranked on
  // the first score alone, a change worth 28 points to the person left was never shown because it cost 2 on the other. One that leaves
  // the lower score lower than `now` isn't help, whatever it adds to the other, so it isn't listed or counted in "all together".
  function gains(m) { return m.d1 >= 1 || m.d2 >= 1; }
  function rank(list, now) {
    return list.filter(function (m) { return gains(m) && !(m.least < now); })
      .sort(function (a, b) { return b.low - a.low || (b.d1 + b.d2) - (a.d1 + a.d2); }).slice(0, 3);
  }

  // ---- the optional details (V20.11) ---------------------------------------------------------
  // What each optional detail would do to both scores, from what is known so far. r = read()'s answer for the plan, list = [{ id, plan }].
  // rows: null until every one has its scores. d1 = points together. alone = points for each person, compared with their own score today:
  // the one whose score Results shows, and the other one too if this detail makes theirs the lower. most = the biggest move of any of them.
  // Order as for the changes: what it does to the LOWER of the two scores first, then to both. But a detail is a fact about someone's life and
  // can take a score down, so the size counts whichever way it goes, and nothing is left out.
  function details(r, list, peek) {
    var out = { rows: null, done: 0, of: list.length, want: [] }, base = r.first && r.second ? Math.min(r.first.score, r.second.score) : 0;
    var rows = list.map(function (x) {
      var b = peek(x.plan, 'both'), l = peek(x.plan, 'left');
      if (!b) out.want.push({ plan: x.plan, kind: 'both' }); if (!l) out.want.push({ plan: x.plan, kind: 'left' });
      if (!b || !l || !r.first || !r.second) return null;
      out.done++;
      return Object.assign({ id: x.id }, effect(r, b, l));
    });
    if (out.done === out.of && r.first && r.second) out.rows = rows.sort(function (a, b) { return Math.abs(b.low) - Math.abs(a.low) || b.sum - a.sum; });
    return out;
    function effect(r, b, l) {
      if (b.failed || l.failed || !harder(l)) return { failed: true, d1: 0, alone: [], low: 0, sum: 0, most: 0 };
      var h = harder(l), alone = sides(r, l).filter(function (x) { return x.d !== null; }).map(function (x) { return { who: x.who, d: x.d }; }), all = [b.score - r.first.score].concat(alone.map(function (x) { return x.d; })).map(Math.abs);
      return { both: b, second: h, d1: b.score - r.first.score, alone: alone, low: Math.min(b.score, h.score) - base, sum: all[0] + (all[1] || 0), most: Math.max.apply(null, all) };
    }
  }
  // A row of the list for a screen reader.
  function moved(x) {
    var say = function (n, d) { return n + (d ? (d > 0 ? ' up ' : ' down ') + pts(d) : ' the same'); };
    return [say('together', x.d1)].concat(x.alone.map(function (a) { return say(youLeft(a) ? 'you alone' : 'your partner alone', a.d); })).join(', ');
  }
  // Each person alone, before and after: the one Results shows today, then the other if they become the harder case. was or is null = that
  // death isn't tested in that version of the plan (a plan-to age can add one or end one), so there is no difference to give either.
  function sides(r, l) {
    var h = harder(l), names = [r.second.who].concat(h && h.who !== r.second.who ? [h.who] : []);
    return names.map(function (w) {
      var was = now(r, { who: w }), is = now({ cases: l }, { who: w });
      return { who: w, was: was, is: is, d: was && is ? is.score - was.score : null };
    });
  }

  // ---- words --------------------------------------------------------------------------------
  var WORD = { green: 'On track', yellow: 'Tight', orange: 'Shaky', red: 'At risk' }, STEP = { green: 3, yellow: 2, orange: 1, red: 0 };
  function pts(n) { n = Math.abs(n); return n + (n === 1 ? ' point' : ' points'); }
  function youLeft(c) { return c.who === 'spouse'; }       // the partner died, so you are the one left
  function who(c) { return youLeft(c) ? 'you' : 'your partner'; }
  var LONG = 'if you both live long lives';
  function label(c) { return c ? (youLeft(c) ? 'You alone' : 'Your partner alone') : 'One of you alone'; }
  function when(c) { return c ? (youLeft(c) ? 'if your partner died at ' : 'if you died at ') + c.age : 'if one of you died first'; }
  function spoken(c) { return label(c) + ', ' + when(c) + ': ' + c.score + '%, ' + c.word; }
  // The one sentence that names both. It never says "on track" and stops there while the second score is still coming.
  // cuts = the first score leans on automatic spending cuts often enough to say so (cvCutsMeaningful).
  function headline(first, second, cuts) {
    var by = cuts ? ', with spending cuts.' : '.';
    if (!second) return WORD[first.verdict] + ' together' + by;
    return first.verdict === second.verdict ? WORD[first.verdict] + ' either way' + by : WORD[first.verdict] + ' together' + by + ' ' + WORD[second.verdict] + ' for ' + who(second) + ' alone.';
  }
  // What stands in for the verdict's own sentence. "You can likely retire as planned without changes" is only said when both scores allow it.
  // With money to leave behind, a miss can be that money and not a bill, so the sentence says which (V20.0 fixed the same for the first score).
  function blurb(first, second, own) {
    if (second === null) return 'We’re still working out the score for one of you alone.';
    var ours = own.replace(/^Your plan has/, 'Together, your plan has').replace(' You can likely retire as planned without changes.', '');      // keeps what it says about automatic cuts
    if (second === false) return first.verdict === 'green' ? ours + ' We couldn’t work out the score for one of you alone.' : own;
    if (STEP[second.verdict] === 3 || STEP[second.verdict] > STEP[first.verdict]) return own;
    var n = 100 - second.score, often = n >= 99 ? 'almost every simulation' : 'about ' + n + '% of simulations', to = second.goal ? ME().formatCurrency(second.goal, { compact: true }) : '';
    var short = to ? 'In ' + often + ', ' + who(second) + ' alone would run out of money or leave less than ' + to + '.' + (second.cause === 'legacy' ? ' Mostly it’s the ' + to + ' that falls short, not the bills.' : '')
      : cap(who(second)) + ' alone would run out of money in ' + often + '.';
    return first.verdict === 'green' ? ours + ' ' + short + (second.verdict === 'red' ? ' Strengthen that before you count on this plan.' : ' That part is worth strengthening.') : own + ' ' + short;
  }
  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
  function lines(list) { return list.length < 3 ? list.join(' and ') : list.slice(0, -1).join(', ') + ', and ' + list[list.length - 1]; }
  // What goes on of the pension of the person who died, and of any annuity or rent still coming in then (MockEngine.goesOn, V20.11).
  // halved = its name while the share is still our guess, '' once they've said, or when there is none.
  // An older real-engine.js beside this file doesn't know the question: then nothing is said of a pension, and the page shows one score.
  function goes(p, c) { return ME().goesOn ? ME().goesOn(p, c.who) : null; }
  function halved(p, c) { var g = goes(p, c); return g && !g.known ? g.what : ''; }
  // The money by name, as the question calls it.
  function named(what) { return what.replace('other income', 'annuity or rent'); }
  // Whose shares are still our guess among the scores on screen: "your partner’s pension".
  function guessed(p, list) {
    var seen = {}; return lines(list.filter(function (c) { var first = !seen[c.who]; seen[c.who] = 1; return first && halved(p, c); }).map(function (c) { return whose(c) + named(halved(p, c)); }));
  }
  function whose(c) { return youLeft(c) ? 'your partner\u2019s ' : 'your '; }
  // The one left's Social Security, in words. Before 60 there is no check on the record of the person who died.
  function check(p, c) {
    var you = youLeft(c), gone = (you ? p.spouseSS : p.ssBenefit) || 0, mine = (you ? p.ssBenefit : p.spouseSS) || 0, from = you ? p.ssClaimAge : p.spouseClaimAge;
    if (!gone) return !mine ? null : c.otherAge < from ? { get: 'get ' + (you ? 'your' : 'their') + ' own Social Security from ' + from } : { keep: (you ? 'your' : 'their') + ' own Social Security check' };
    return c.otherAge < 60 ? { get: 'get no Social Security check until 60 at the earliest' } : { keep: 'the bigger Social Security check' };
  }
  // Why the second score isn't the first: what the one left lives on, and for how long. cases = every case tested: the other one's score is named too.
  function why(p, c, first, cases) {
    var you = youLeft(c), g = goes(p, c), ss = check(p, c), other = (cases || []).filter(function (x) { return x.who !== c.who; })[0];
    var keep = (ss && ss.keep ? [ss.keep] : []).concat(g && g.share > 0 ? [ME().shareWords(g.share) + ' of ' + whose(c) + named(g.what)] : []), bits = (ss && ss.get ? [ss.get] : []).concat(keep.length ? ['keep ' + lines(keep)] : [], g && !g.share ? ['lose ' + whose(c) + named(g.what)] : []);
    return cap(who(c)) + ', then ' + c.otherAge + ', would ' + lines(bits.concat(['spend ' + (100 - ME().SURVIVOR.spending) + '% less day to day', 'need the money to last to age ' + p.endAge])) + '.' +
      (other ? ' If ' + (you ? 'you' : 'your partner') + ' died at ' + other.age + ' instead, ' + who(other) + ' alone would score ' + (other.score === c.score ? 'the same.' : other.score + '%.') : '') +
      (first && c.score > first.score && !years(p, c) ? ' This score is higher than the one together because one person costs less to support.' : '');
  }
  // Until they say what goes on (V20.11 asks), half is a guess that can move this score by dozens of points, so it's said beside it.
  function guess(p, c, cases) {
    var half = halved(p, c), you = youLeft(c), other = (cases || []).filter(function (x) { return x.who !== c.who && halved(p, x); })[0];
    // Theirs is answered, or there is none: the other one of the two can still rest on our guess, and it can be the lower score in truth.
    if (!half) return other ? 'For ' + who(other) + ' alone, we count half of ' + whose(other) + named(halved(p, other)) + ' until you say. It could be all or none.' : '';
    return 'We assume half of ' + whose(c) + named(half) + (/ and /.test(half) ? ' go' : ' goes') + ' on to ' + (you ? 'you' : 'them') + ' until you say. ' + (/pension/.test(half) ? 'It could be all or none, which would change this score. The pension papers say which, once it\u2019s chosen.' : 'Rent usually all goes on, which would raise this score.');
  }
  // The way from Results to the question: the first share still open, or the one just answered, to change it. null = nothing to ask.
  function askAbout(p, c, cases) {
    var all = [c].concat((cases || []).filter(function (x) { return x.who !== c.who; })), open = all.filter(function (x) { return halved(p, x); })[0], any = open || all.filter(function (x) { return goes(p, x); })[0];
    return !any ? null : { key: youLeft(any) ? 'spousePensionLeft' : 'pensionLeft', text: !open ? all.filter(function (x) { return goes(p, x); }).length > 1 ? 'Change how much goes on for each of you' : 'Change how much of ' + whose(any) + named(goes(p, any).what) + (/ and /.test(goes(p, any).what) ? ' go' : ' goes') + ' on' : 'Say how much of ' + whose(open) + named(goes(p, open).what) + (/ and /.test(goes(p, open).what) ? ' go' : ' goes') + ' on' };
  }
  // What a change did to the second score, for the note above the first one. The person shown can be the other one now, so nobody is compared with someone else.
  function since(was, is, before, after) {
    if (!was || !is) return '';
    var moved = [was].concat((before || []).filter(function (x) { return x.who !== was.who; })).map(function (a) { return { a: a, b: now({ cases: after }, a) }; }).filter(function (x) { return x.b && x.a.score !== x.b.score; });
    // The one in the box first, moved or not: a note about the other person alone reads as if the number above were wrong.
    var same = was.who === is.who, list = same && !moved.some(function (x) { return x.a.who === was.who; }) ? [{ a: was, b: is }].concat(moved) : moved, said = list.some(function (x) { return x.a.who === is.who; });
    return list.map(function (x) { return label(x.a) + ': ' + (x.a.score === x.b.score ? 'still ' + x.b.score + '%' : x.a.score + '% to ' + x.b.score + '%') + '.'; }).concat(ended(before, after) || [], same ? [] : [(after || []).length > 1 ? after[0].score === after[1].score ? 'Either of you alone would score ' + is.score + '%.' : 'The lower of the two is now ' + who(is) + ' alone, at ' + is.score + '%.' : said ? '' : 'That leaves ' + who(is) + ' alone, at ' + is.score + '%.']).filter(Boolean).join(' ');
  }
  // A death tested before and not any more, because a plan-to age or an age changed. Without a word its score just vanished.
  function ended(before, after) {
    var gone = (before || []).filter(function (x) { return !now({ cases: after }, x); });
    return !gone.length ? '' : gone.length > 1 ? 'The score for one of you alone isn\u2019t shown any more, because this plan ends too soon to test it.' : 'The score for ' + who(gone[0]) + ' alone isn\u2019t shown any more, because this plan ends too soon to test it.';
  }
  // What someone just said about what goes on, when that's all that changed: "You said all of your partner’s pension goes on." '' = something else changed.
  function said(before, after) {
    var K = ['pensionLeft', 'spousePensionLeft'], keys = Object.keys(after).filter(function (k) { return JSON.stringify(after[k]) !== JSON.stringify(before[k]); });
    if (!keys.length || keys.some(function (k) { return K.indexOf(k) === -1; })) return '';
    return keys.map(function (k) {
      var c = { who: k === K[0] ? 'user' : 'spouse' }, g = goes(after, c); if (!g) return '';
      return (g.known ? 'You said ' + ME().shareWords(g.share) : 'We count half') + ' of ' + whose(c) + named(g.what) + (g.known ? (/ and /.test(g.what) ? ' go' : ' goes') + ' on.' : ' until you say.');
    }).filter(Boolean).join(' ');
  }
  // A plan that stops at your own plan-to age, whatever your partner's, covers other years than the second score does.
  function years(p, c) {
    var d = c.endAge - ME().planEndAge(p), y = Math.abs(d) + (Math.abs(d) === 1 ? ' year' : ' years');
    return !d ? '' : d > 0 ? 'The first score stops when your partner is ' + (p.endAge - d) + '. This one goes on until they’re ' + p.endAge + ', so it has ' + y + ' more to cover.' : 'The first score covers ' + y + ' more than this one, which stops when ' + (youLeft(c) ? 'you’re ' : 'your partner is ') + p.endAge + '.';
  }
  // Under the big score: how long the two of you are in it.
  function span(p) {
    var at = p.spouseAge + ME().planEndAge(p) - p.currentAge;
    return at < p.endAge ? 'until your partner is ' + at : LONG;
  }
  // The heading and first line of the list. kind 'none' = no list.
  function movesTitle(r) {
    var base = Math.min(r.first.exact, r.second.exact), n = r.moves.length, fix = r.moves.filter(function (m) { return m.low >= 90; }).length;
    if (base >= 95) return { none: true, title: 'Nothing to fix', lead: 'Both scores are near the top already' + (n ? '. The changes we test would add ' + pts(Math.max.apply(null, r.moves.map(function (m) { return Math.max(m.d1, m.d2); }))) + ' at most.' : r.held ? '. No change we test is worth making.' : ', and no change we test adds a point.') };
    if (!n) return base >= 90 ? { none: true, title: 'Nothing to fix', lead: 'Both scores are on track, and no change we test ' + (r.held ? 'helps one without taking the other lower.' : 'adds a point.') }
      : { none: true, title: 'No single change is enough', lead: (r.held ? 'No change we test helps without taking your lower score down.' : 'No change we test adds a point to either score.') + ' Start with the largest numbers: when you retire, what you spend, and what you’ve saved.' };
    if (base >= 90) return { title: 'Both are on track already', lead: 'You don’t need these, but here’s what each would add.' };
    return { title: !fix ? 'What would help most' : n === 1 ? 'One change gets both on track' : fix === n ? 'Any one of these gets both on track' : fix === 1 ? 'The first one gets both on track' : 'Either of the first two gets both on track',
      lead: (n > 1 && r.moves[0].least > Math.min(r.first.score, r.second.score) ? 'The one that helps your lower score most comes first.' : '') + (fix ? '' : ' None of the changes we test gets both on track alone.' + (n < 2 ? '' : r.all ? Math.min(r.all.both.exact, r.all.second.exact) >= 90 ? ' ' + (n === 2 ? 'Both' : 'All three') + ' together would.' : ' Even ' + (n === 2 ? 'both' : 'all three') + ' together wouldn’t, so you’d need bigger steps too.' : ' You’d likely need more than one.')) + (r.guessed ? ' These count on half of ' + r.guessed + ' going on.' : '') };
  }
  // The harder case can change hands: then the second number is about the other person, and only their own score today says what it did for them.
  function now(r, c) { return (r.cases || []).filter(function (x) { return x.who === c.who; })[0] || null; }
  function change(m, r) { var was = now(r, m.second); return was ? m.second.score - was.score : null; }
  function swapped(m, r) { return !!(r && r.second && m.second && m.second.who !== r.second.who); }
  // A change that helps one score and costs the other says so in words, and says when the one it costs drops to a lower verdict.
  function trade(m, r) {
    var name = m.second && youLeft(m.second) ? 'you alone' : 'your partner alone';
    var drop = function (label, was, is) { return STEP[is.verdict] < STEP[was.verdict] ? ' ' + label + ' would go from ' + was.word + ' to ' + is.word + '.' : ''; };
    if (swapped(m, r)) return m.d1 < 0 ? 'A trade: ' + pts(m.d1) + ' less together.' + drop('Together', r.first, m.both) : '';      // turned() says what happens to each of them
    return m.d1 < 0 && m.d2 > 0 ? 'A trade: ' + pts(m.d1) + ' less together, ' + m.d2 + ' more for ' + name + '.' + (r ? drop('Together', r.first, m.both) : '')
      : m.d2 < 0 && m.d1 > 0 ? 'A trade: ' + pts(m.d1) + ' more together, ' + -m.d2 + ' less for ' + name + '.' + (r ? drop(cap(name), r.second, m.second) : '') : '';
  }
  function turned(m, r) {
    if (!swapped(m, r)) return '';
    var was = now(r, m.second), then = (m.cases || []).filter(function (x) { return x.who === r.second.who; })[0];
    return 'After this, the harder case is ' + who(m.second) + ' alone, at ' + m.second.score + (was && was.score !== m.second.score ? ' instead of ' + was.score : '') + '.' +
      (then ? ' ' + cap(who(then)) + ' alone would go from ' + r.second.score + ' to ' + then.score + '.' : '');
  }
  // One person's share in words, once at least one of the two has been answered.
  function share(x) {
    var g = x.g, mine = !youLeft(x.c), of = whose(x.c) + named(g.what);
    return (mine ? 'If you died, ' : 'If your partner died, ') + (!g.known ? 'we count half of ' + of + '. That\u2019s our guess until you say.' + (/pension/.test(g.what) ? '' : ' Rent usually all goes on.') : !g.share ? of + (g.what === 'pension and other income' ? ' stop' : ' stops') + ', as you told us.' : ME().shareWords(g.share) + ' of ' + of + (/ and /.test(g.what) ? ' go on' : ' goes on') + ', as you told us.');
  }
  // Why the death of one of them isn't tested: the other has reached the last age of the plan by the age we'd test.
  function untested(p, dead) {
    var mine = dead === 'user', a = mine ? p.currentAge : p.spouseAge, b = mine ? p.spouseAge : p.currentAge, at = ME().SURVIVOR.age; while (at <= a + 1) at += 5;
    return (mine ? 'Your partner' : 'You') + ' would be ' + (b + at - a) + ' when ' + (mine ? 'you' : 'your partner') + ' reached ' + at + ', and we test the one left only to age ' + p.endAge + '.';
  }
  // What the second score counts, for its own page.
  function about(p, r) {
    var c = r.second, you = youLeft(c), S = ME().SURVIVOR, other = r.cases.some(function (x) { return x.who !== c.who; }), on = r.cases.map(function (x) { return { c: x, g: goes(p, x) }; }).filter(function (x) { return x.g; }), names = on.map(function (x) { return x.g.what; }).join(), young = r.cases.some(function (x) { return x.otherAge < 60; });
    return {
      cases: r.cases.map(function (x) { return { title: (x.who === 'user' ? 'If you died at ' : 'If your partner died at ') + x.age, body: (x.who === 'user' ? 'Your partner' : 'You') + ' would be ' + x.otherAge + ', carrying on alone', score: x.score, word: x.word, verdict: x.verdict }; }),
      pick: other ? 'Results shows the lower of the two.' : 'We test only this one. We don’t test ' + (you ? 'you' : 'your partner') + ' dying first. ' + untested(p, you ? 'user' : 'spouse'),
      facts: ((p.ssBenefit || 0) > 0 || (p.spouseSS || 0) > 0 ? [['Social Security', 'The one left keeps the bigger of the two checks. The other one stops.' + (young ? ' Before 60, there’s no check at all.' : '')]] : [])
        .concat(on.length ? [[/other/.test(names) ? /pension/.test(names) ? 'Pension, annuity or rent' : 'Annuity or rent' : 'Pension', on.some(function (x) { return x.g.known; }) ? on.map(share).join(' ')
          : 'Half of what the one who died was getting goes on. That\u2019s our guess until you say. ' + (/pension/.test(names) ? 'The real share could be all or nothing, depending on what was chosen when the pension started.' : 'Rent usually all goes on. For an annuity, the contract says.')]] : [])
        .concat([['Spending', 'Everyday spending drops ' + (100 - S.spending) + '%. House costs stay the same.' + (p.enableGuardrails ? ' Your automatic cuts after bad years still come on top.' : '')], ['Health and taxes', 'Counted for one person instead of two.'],
          ['How long', 'The money has to last until ' + (you ? 'you’re ' : 'your partner is ') + p.endAge + '.']]).concat(c.goal ? [['Money to leave', 'Ending with less than ' + ME().formatCurrency(c.goal, { compact: true }) + ' counts as falling short, as it does in the first score.']] : []),
      out: (/pension/.test(names) ? 'Life insurance, selling the house, or a pension that goes up when the partner dies first.' : 'Life insurance or selling the house.') + ' Those could make things better than this score. It leaves out a nursing home too, which could make them worse.' };
  }

  // The same plan gives the same changes, and the screens ask again every time a score lands.
  function once(f) { var k = null, v = null; return function (p) { if (p !== k) { v = f(p); k = p; } return v; }; }
  function memo(f, n) { var m = new Map(); return function (p) { var v = m.get(p); if (!v) { v = f(p); m.set(p, v); if (m.size > n) m.delete(m.keys().next().value); } return v; }; }
  var api = { engine: null, applies: applies, harder: harder, changes: changes, changesOf: once(changes), details: details, sides: sides, moved: moved, askAbout: askAbout, since: since, ended: ended, said: said, untested: untested, guessed: guessed, quickOf: memo(function (p) { return Object.assign({}, p, { numPaths: Math.min(p.numPaths || QUICK, QUICK) }); }, 40), normOf: norm, rank: rank, read: read,
    LONG: LONG, span: span, spoken: spoken, halved: halved, label: label, when: when, who: who, headline: headline, blurb: blurb, why: why, guess: guess, now: now, change: change, years: years, movesTitle: movesTitle, trade: trade, turned: turned, about: about, pts: pts };
  return api;
});
