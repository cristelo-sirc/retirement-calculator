// compass-cover.jsx — 07 · Cover
// Compass sibling pushed toward a magazine COVER: the hero art IS the success
// number, set enormous. Low density, lots of air. DM Serif Display.
//
// This file holds the Results (cover), Try Changes, and Charts screens plus shared
// display primitives. The Input Data questionnaire lives in cover-inputs.jsx (loaded
// after this one) and reuses window.cvStyles / window.CoverChrome / window.cvTheme.
// V19.3: Income & Odds retired — its glide path lives on Charts, its comparison
// bars on Try Changes; tabs renamed (internal screen ids unchanged).

const cvStyles = {
  paper: '#f6f2ea',
  paperWarm: '#efe9dc',
  ink: '#1a1815',
  // V19.9 (A5): ink70 was 0x99 (60% opacity) = ~4.48:1 on cream / ~4.33:1 on warm cream — under
  // the 4.5:1 AA floor on the warm background (the V19.8 change improved it but still fell short).
  // 0xa6 (65%) measures 5.28:1 / 5.11:1 — clears AA with margin on both. Shared by all four files.
  ink70: '#1a1815a6',
  ink50: '#1a181580',
  ink20: '#1a181530',
  rule: '#d8cfbe',
  sage: '#5a7a5e',
  // V20.9: sage as small text was 4.3:1 on cream and 3.3:1 on its own light green, under the 4.5:1 line. This one is 5.9 and 4.5. Bars, big
  // numbers and switches keep sage.
  sageInk: '#45644a',
  sageSoft: '#cdd9ce',
  amber: '#b8843a',
  amberSoft: '#ead9bd',
  rust: '#a85c33',
  rustSoft: '#e6d0bd',
  clay: '#9c4b3e',
  claySoft: '#e6c7c0',
  display: '"DM Serif Display", Georgia, serif',
  body: 'Inter, -apple-system, system-ui, sans-serif',
};
window.cvStyles = cvStyles;

// V19.8: 10.5px/ink50 (~3.3:1 contrast) was too small/light for section labels;
// bumped to 12px and darkened to ink70 (~4.5:1).
const cvKicker = { fontFamily: cvStyles.body, fontSize: 12, letterSpacing: '0.18em',
  textTransform: 'uppercase', color: cvStyles.ink70 };

// V18.10/V18.11: the headline metric counts a path as success only if it stays solvent AND
// finishes at/above the legacy goal. When a goal is set, "never running out" alone would
// mislead (the score can drop while the money never runs out), so the label discloses the
// goal. At goal 0 the wording is unchanged, preserving the original copy.
// RC1 (brief section 05): the headline is the chance of covering all expenses (Success Option A).
function cvChanceLabel(params) {
  var g = (params && params.legacyGoal) || 0;
  if (g > 0) return 'How often your money lasts and leaves ' + window.MockEngine.formatCurrency(g, { compact: true });
  return 'How often your money lasts';
}
window.cvChanceLabel = cvChanceLabel;

// V19.6 (2c): the clarifier that rides in the headline metric's info tooltip. After the
// V19.6 scoring fix the headline literally counts only paths that never hit $0, so we
// explain that a mid-retirement dollar-zero event is a failure even if the plan recovers.
// RC1 (F1): a simulation fails only when some year's expenses go unpaid.
var CV_CHANCE_TOOLTIP = 'Compass runs your plan through thousands of simulations, with good markets and bad. This is the share where your money lasts: every bill gets paid, every year. If savings run out and a bill goes unpaid, that simulation doesn\u2019t count, even if savings recover later. Reaching $0 while income still pays every bill is fine. Rounded down.';
window.CV_CHANCE_TOOLTIP = CV_CHANCE_TOOLTIP;
// RC2 (RC1-05): with a legacy goal the score is a COMBINED result (expenses AND the goal), so every
// place that labels or explains it says so. Shared by desktop, mobile and Charts.
function cvChanceTooltip(params) {
  var g = (params && params.legacyGoal) || 0;
  if (!(g > 0)) return CV_CHANCE_TOOLTIP;
  return 'Compass runs your plan through thousands of simulations, with good markets and bad. This is the share where your money lasts (every bill gets paid, every year) AND you finish with at least ' +
    window.MockEngine.formatCurrency(g, { compact: true }) + ' left for your legacy goal. If savings run out and a bill goes unpaid, that simulation doesn\u2019t count, even if savings recover later, and neither does one that finishes below the goal. Reaching $0 while income still pays every bill is fine. Rounded down.';
}
window.cvChanceTooltip = cvChanceTooltip;
// RC2 (RC1-04, Cris 2026-12-12): safe-to-spend shows the EXACT confirmed amount, never rounded. A
// figure at the search cap is a lower bound and reads "at least".
function cvSafeAmt(v, capped) {
  if (v == null) return null;
  return (capped ? 'at least ' : '') + window.MockEngine.formatCurrency(v);
}
window.cvSafeAmt = cvSafeAmt;
// RC3 (RC1-04): when either limit stopped at the cap, the size of the change is unknown -- say so,
// never "barely changes". safeIndeterminate comes from MockEngine.safeChangeOf (one or both capped).
function cvCapNote() { return 'the check stops at ' + window.MockEngine.formatCurrency(window.MockEngine.SPEND_CAP); }
window.cvCapNote = cvCapNote;

// V19.6 (2d): plain-English "danger age" line from results.depletionSummary. Returns null
// when too few futures deplete to be worth surfacing, so it self-hides on healthy plans.
// RC1 (brief section 05): the ONE specific sentence under the verdict, always shown. Says how
// often expenses were covered, names the first unpaid year in the steady projection when there
// is one, and says plainly when retirement starts with no savings behind it.
// V20.13 (Cris: "the money runs out", simulations, percentages): when the money starts to run out, and what keeps coming when it has. How often
// it lasts is said by cvMeaning, right under the score. One share for both: every simulation with an unpaid bill is one where savings are gone (tested).
function cvDangerLine(results) {
  var c = results && results.outcomeCounts;
  if (!c || !c.n) return null;
  var ME = window.MockEngine, unpaid = c.n - c.funded, L = results.lasts, p = results.params || {}, none = c.startedAtZero === c.n;
  // RC2 (RC1-08): factual only -- a windfall or other cash may be what paid, so no attribution.
  if (unpaid === 0) return none ? 'You start retirement with no savings to fall back on.' : null;
  var at = function (a) { return cvAgeBoth(a, p); }, sims = ' of the simulations', gone = (ME.unpaidText || ME.shareText)(unpaid, c.n), s;
  if (none) s = 'You start retirement with no savings, so your income has to cover everything. It falls short in ' + (unpaid === c.n ? 'every simulation' : gone + sims) + (L && L.first != null ? ', from ' + at(L.first) + ' at the earliest' : '') + '.';
  else if (c.funded * 100 >= 90 * c.n) s = 'The money runs out in ' + gone + sims + (L && L.first != null ? ', at ' + at(L.first) + ' at the earliest' : '') + '.';
  else if (L && L.at90 != null && L.at90 > L.from) s = 'At ' + at(L.at90) + ', you still had enough money in ' + (L.share90 === 100 ? 'every simulation' : L.share90 + '%' + sims) + '. By ' + at(L.end) + ', ' + 'that\u2019s down to ' + ME.coveredText(c.funded, c.n) + (results.goal > 0 && c.success !== c.funded ? ', before counting the ' + ME.formatCurrency(results.goal, { compact: true }) + ' you want left.' : '.');
  else s = L && L.first != null ? 'The money starts running out at ' + at(L.first) + '.' : 'The money runs out in ' + gone + sims + '.';
  return (s + ' ' + cvStillComing(results, none)).trim();
}
// Someone read "expenses go unpaid" as "nothing is left". Social Security and most pensions don't stop.
function cvStillComing(results, none) {
  var p = results.params || {}, k = results.stillPaid, two = !!p.hasPartner, ss = p.ssBenefit > 0 || (two && p.spouseSS > 0), pen = p.pension > 0 || (two && p.spousePension > 0);
  if (results.outcomeCounts.funded * 100 >= 90 * results.outcomeCounts.n) return '';
  var lead = none || results.savingsLeft ? '' : 'Running out means your savings are gone.'; if (!ss && !pen) return lead;
  var what = [ss ? 'Social Security' : '', pen ? (p.pension > 0 && two && p.spousePension > 0 ? 'your pensions' : p.pension > 0 ? 'your pension' : 'your partner\u2019s pension') : ''].filter(Boolean).join(' and '), many = ss && pen || /pensions$/.test(what), cap = what.charAt(0).toUpperCase() + what.slice(1);
  // The ages are yours. An income that hasn't started when the money first runs out can't be said to keep coming.
  var theirs = function (a) { return p.currentAge + a - p.spouseAge; }, starts = [p.ssBenefit > 0 ? p.ssClaimAge : null, two && p.spouseSS > 0 ? theirs(p.spouseClaimAge) : null, p.pension > 0 ? p.pensionStartAge : null, two && p.spousePension > 0 ? theirs(p.spousePensionStartAge) : null].filter(function (a) { return typeof a === 'number' && isFinite(a); });
  var last = Math.max.apply(null, starts), first = results.lasts && results.lasts.first, wait = first != null && last > first, comes = cap + (many ? (wait ? ' still come' : ' keep coming') : wait ? ' still comes' : ' keeps coming');
  if (!k) return (lead + ' ' + (wait && last > results.planEndAge ? '' : comes + (wait ? (Math.min.apply(null, starts) === last ? ', from ' : ', all of it from ') + 'age ' + last + '.' : '.'))).trim();
  var share = k.share >= 98 ? 'all of your bills' : 'about ' + k.share + '% of your bills';
  // One year's share, so it says which year: a pension without raises shrinks, and a loan that ends lifts it.
  return (lead + ' ' + comes + '. At ' + cvAgeBoth(k.age, p) + ', ' + (many ? 'they pay ' : 'it pays ') + share + '.').trim();
}
// V20.13: what the score is, in one sentence, on the page and not behind an icon. The number in it is the score's own.
function cvMeaning(results) {
  var c = results && results.outcomeCounts, p = results && results.params; if (!c || !c.n || !p) return null;
  var end = results.planEndAge, g = results.goal || 0, rate = results.successRate, them = p.hasPartner ? p.spouseAge + end - p.currentAge : null;
  var until = p.hasPartner ? (them === end ? 'until you were both ' + end : 'until you were ' + end + ' and your partner was ' + them) : 'until you were ' + end;
  if (c.success === 0 && !g) return c.startedAtZero === c.n ? 'Your income didn\u2019t cover every bill in any of the simulations.' : 'Your money ran out before you were ' + (p.hasPartner && them === end ? 'both ' : '') + end + ' in every simulation.';
  var left = g > 0 ? ', with ' + window.MockEngine.formatCurrency(g, { compact: true }) + ' left' : '', often = c.success === c.n ? 'every simulation' : c.success === 0 ? 'none of the simulations' : (rate === 0 ? 'under 1' : rate) + '% of the simulations';
  return 'Your money lasted ' + until + left + (g > 0 ? ', in ' : ' in ') + often + '.';
}
window.cvMeaning = cvMeaning;
window.cvDangerLine = cvDangerLine;

// V19.21: the score can't show how much belt-tightening guardrails assumed, so say it.
// Shared by desktop and mobile. results.guardrailSummary is null when guardrails are off.
// RC1 (Cris, 2026-12-11): meaningful automatic cuts are named on the first view -- when they happen
// in at least 10% of simulations. Below that they appear in the details only. Exact figures
// (84.6%, median years, typical cut) are one tap away in What's behind this score?.
var CV_CUT_MENTION_RATE = 10;
function cvCutsMeaningful(results) {
  var g = results && results.guardrailSummary;
  return !!(g && g.cutCount && g.cutRate >= CV_CUT_MENTION_RATE);
}
function cvGuardrailLine(results) {
  if (!cvCutsMeaningful(results)) return null;
  return 'Automatic adjustments reduced spending in about ' + Math.round(results.guardrailSummary.cutRate) + '% of simulations.';
}
window.cvCutsMeaningful = cvCutsMeaningful;
window.cvGuardrailLine = cvGuardrailLine;

// V20.0 (S6): ONE alert under the score, chosen by priority so warnings never stack up. Material
// early-Roth uncertainty comes first (it sits beside the headline, per Cris), then a material Rule of
// 55 "not sure". Everything else lives in the collapsed details. sensitivity is null until the
// background checks finish (extrasAsync); then the alert appears.
function cvSensText(x) {
  var fmt = window.MockEngine.formatCurrency;
  var scorePart = x.alt !== x.base ? 'the score would be ' + x.alt + (x.verdictChanges ? ' (' + x.altVerdictWord + ')' : '') : 'the score would stay ' + x.alt;
  var safePart = '';
  if (x.reasons && x.reasons.indexOf('safe') >= 0) {
    safePart = x.safeAlt == null ? ' and no spending level would pass the 90% test'
      : ' and safe to spend would be ' + cvSafeAmt(x.safeAlt, x.safeAltCapped) + ' a year instead of ' + (x.safeBase == null ? 'none' : cvSafeAmt(x.safeBase, x.safeBaseCapped));
  }
  // RC2 (RC1-01): the entered budget uses no Roth money early, but the RECOMMENDED one does. Two
  // budgets, named apart, so the warning lands before anyone moves to the higher figure.
  if (x.kind === 'rothAtSafe') {
    var pct2 = function (k) { return (Math.round(k * 10000 / x.n) / 100) + '%'; };
    return { kicker: 'The recommended budget depends on Roth money before 59\u00bd',
      body: 'Your entered budget of ' + fmt(x.entered) + ' doesn\u2019t use Roth savings early. At the recommended ' + cvSafeAmt(x.safeBase, x.safeBaseCapped) +
        ', ' + x.pathShare + ' of simulations would. The figure assumes that money is what you put in, which comes out tax- and penalty-free. If it\u2019s growth or a recent conversion, taxes and a 10% penalty could apply: at ' +
        fmt(x.safeBase) + ' your money would last in ' + pct2(x.fundedAtSafeStressed) + ' of simulations instead of ' + pct2(x.fundedAtSafe) + ', and ' +
        (x.safeAlt == null ? 'no spending level would pass the 90% test.' : 'the highest spending passing the 90% test would be ' + cvSafeAmt(x.safeAlt, x.safeAltCapped) + '.') };
  }
  if (x.kind === 'roth') return { kicker: 'Depends on Roth money before 59\u00bd',
    body: 'In ' + x.pathShare + ' of simulations this plan uses Roth savings before 59\u00bd. The score assumes that money is what you put in, which comes out tax- and penalty-free. If it\u2019s growth or a recent conversion, taxes and a 10% penalty could apply: ' + scorePart + safePart + '.' };
  return { kicker: 'Worth checking: the Rule of 55',
    body: 'You said you\u2019re not sure your employer plan allows penalty-free withdrawals after you leave. The score assumes it doesn\u2019t. If it does, ' + scorePart + safePart + '. Ask your plan administrator whether you can take withdrawals after leaving at 55 or later, and how often.' };
}
// RC1 (F2c): ONE alert under the score -- the highest-priority material item (the adapter sorts
// results.sensitivity: verdict change, score change, safe-to-spend change, Rule of 55 before Roth).
// Every other material item is counted on the closed details control and listed inside.
function cvMaterialSens(results) { return ((results && results.sensitivity) || []).filter(function (x) { return x.material; }); }
function cvScoreAlert(results) {
  var top = cvMaterialSens(results)[0];
  return top ? cvSensText(top) : null;
}
window.cvMaterialSens = cvMaterialSens;
window.cvScoreAlert = cvScoreAlert;
function CoverScoreAlert({ results, compact }) {
  var n = cvScoreAlert(results);
  if (!n) return null;
  return (
    <div role="note" style={{ borderLeft: `3px solid ${cvStyles.clay}`, background: cvStyles.paperWarm,
      padding: compact ? '12px 14px' : '14px 18px', textAlign: 'left', margin: compact ? '0 0 14px' : '20px auto 0',
      maxWidth: compact ? 'none' : 520 }}>
      <div style={{ fontFamily: cvStyles.body, fontSize: 11, letterSpacing: '0.16em', textTransform: 'uppercase',
        color: cvStyles.clay, fontWeight: 600, marginBottom: 5 }}>{n.kicker}</div>
      <div style={{ fontFamily: cvStyles.body, fontSize: compact ? 13 : 14, lineHeight: 1.55, color: cvStyles.ink }}>{n.body}</div>
    </div>
  );
}
window.CoverScoreAlert = CoverScoreAlert;

// V20.0 (S6): "What's behind this score" -- collapsed by default. The separate counts the audit
// asked for, both safe-to-spend figures, early-withdrawal costs and any sensitivity that did NOT
// make the alert. Plain lines; shared by desktop and mobile.
function cvScoreDetails(results) {
  if (!results || !results.outcomeCounts) return [];
  var ME = window.MockEngine, c = results.outcomeCounts, n = c.n, fmt = ME.formatCurrency;
  var p = results.params || {}, goal = results.goal || 0, g = results.guardrailSummary;
  var of = function (k) { return k.toLocaleString() + ' of ' + n.toLocaleString(); };
  var pct2 = function (k) { var v = k * 100 / n; return (Math.round(v * 100) / 100) + '%'; };
  // RC2 (RC1-10): a failed check is a FINAL state ("Not available"), never an endless "Confirming".
  var failed = !!results.extrasError;
  var confirming = !results.sustainableChecked;
  var pendingWord = failed ? 'Not available' : 'Confirming\u2026';
  var limit = function (v, capped) { return confirming ? pendingWord : (v == null ? 'None reaches it' : cvSafeAmt(v, capped)); };
  var groups = [];
  var sec = { title: 'Financial security', rows: [] };
  sec.rows.push({ label: 'The money lasts in', value: of(c.funded) + ' simulations (' + pct2(c.funded) + ')' });
  if (goal > 0) sec.rows.push({ label: 'Also left at least ' + fmt(goal, { compact: true }), value: of(c.success) + ' (' + pct2(c.success) + ')' });
  if (results.firstShortfall) {
    var f = results.firstShortfall;
    sec.rows.push({ label: 'First year it runs out (average markets)', value: 'Age ' + cvAgeBoth(f.age, results.params) + ': ' + fmt(f.amount) + ' short' + (f.payroll > 0.5 ? ', including ' + fmt(f.payroll) + ' payroll tax' : '') });
  }
  if (c.startedAtZero === n) sec.rows.push({ label: 'Savings when retirement starts', value: '$0 \u2014 no reserve to draw on' });
  else if (c.startedAtZero > 0) sec.rows.push({ label: 'Started retirement with $0 saved', value: ME.shareText(c.startedAtZero, n) + ' of simulations' });
  sec.rows.push({ label: 'Used up savings after retirement began', value: c.depleted ? (ME.unpaidText || ME.shareText)(c.depleted, n) + ' of simulations' : 'No simulation' });
  var ea = results.earlyAccess;
  if (ea && ea.penaltyPaths > 0) sec.rows.push({ label: '10% early-withdrawal penalty (included)', value: ME.shareText(ea.penaltyPaths, n) + ' of simulations' + (ea.medianPenalty > 0 ? ', about ' + fmt(ea.medianPenalty, { compact: true }) + ' in a typical one' : '') });
  // V20.2: the extra tax on conversions made while everyone still works comes out of savings. Say how much.
  var ct = results.conversionTax;
  if (ct && ct.years > 0) sec.rows.push({ label: 'Tax on Roth conversions before you retire', value: 'About ' + fmt(ct.total / ct.years, { compact: true }) + ' a year, paid from savings (average markets, ' + ct.years + (ct.years === 1 ? ' year)' : ' years)') });
  var highest = 'Highest everyday spending passing the 90% test' + (cvPair(p) ? ' together' : '') + ' (housing and health are on top)';   // V20.10
  if (!p.enableGuardrails) sec.rows.push({ label: highest, value: limit(results.sustainableSpending, results.sustainableCapped) });
  var jd = cvJobDraw(results);   // V20.3
  if (jd) sec.rows.push({ label: jd.label, value: jd.text, warn: true });
  // RC3 (RC1-08): no "savings build" claim -- an ending balance doesn't show savings grew (a windfall
  // can be drawn down to it). The $0 starting row above and the coverage rows are the facts.
  groups.push(sec);
  if (p.enableGuardrails && g) {
    var flex = { title: 'Spending flexibility', rows: [] };
    var na = results.noAdjust;
    flex.rows.push({ label: 'Automatic cuts happened in', value: g.cutCount ? of(g.cutCount) + ' (' + (Math.round(g.cutRate * 10) / 10) + '%)' : 'No simulation' });
    if (g.cutCount) {
      flex.rows.push({ label: 'Time below plan, when cut', value: 'Median ' + g.typicalCutYears + (g.typicalCutYears === 1 ? ' year' : ' years') + ' (not always in a row)' });
      if (g.medianCutPct != null) flex.rows.push({ label: 'Typical cut in a cut year', value: g.medianCutPct + '% of planned everyday spending (about ' + fmt(g.medianCutDollars) + ' a year in today\u2019s dollars)' });
    }
    // RC2 (RC1-02): the same market paths with and without adjustments, side by side.
    flex.rows.push({ label: 'Your ' + fmt(p.spending) + ' budget, same markets', value: na
      ? 'Lasts in ' + of(c.funded) + ' (' + pct2(c.funded) + ') with adjustments \u00b7 ' + na.funded.toLocaleString() + ' (' + pct2(na.funded) + ') without'
      : ((results.sustainableChecked || failed) ? 'Not available' : 'Calculating\u2026') });
    flex.rows.push({ label: highest, value: confirming ? pendingWord : limit(results.sustainableSpending, results.sustainableCapped) + ' with adjustments \u00b7 ' + limit(results.sustainableSpendingNoCuts, results.sustainableNoCutsCapped) + ' without' });
    if (p.enableSpendingReduction && p.spendingReductionPercent > 0) flex.note = 'Your planned ' + Math.round(p.spendingReductionPercent) + '% reduction at ' + p.spendingReductionAge + ' happens in every simulation and is not counted as a cut. ';
    flex.note = (flex.note || '') + 'The gap between the two limits is not the size of a typical cut.';
    groups.push(flex);
  }
  var sens = results.sensitivity;
  var change = { title: 'What could change your result', rows: [] };
  // RC2 (RC1-01, RC1-10): every plan may get a check (the recommended budget can use Roth money early
  // even when the entered one doesn't), so the row shows until the checks end -- and ends in a final
  // state if they fail.
  if (sens == null) {
    change.rows.push({ label: 'Checking how much your answers matter', value: failed ? 'Not available \u2014 the check didn\u2019t finish' : 'Calculating\u2026' });
  }
  var material = (sens || []).filter(function (x) { return x.material; });
  (sens || []).forEach(function (x) {
    if (x === material[0]) return;                       // already the alert above
    var t = cvSensText(x);
    if (x.material) change.rows.push({ label: t.kicker, value: t.body, warn: true });
    else {
      var amts = cvSafeAmt(x.safeBase, x.safeBaseCapped) + ' vs ' + (x.safeAlt == null ? 'none' : cvSafeAmt(x.safeAlt, x.safeAltCapped));
      if (x.kind === 'rothAtSafe') change.rows.push({ label: 'Roth money before 59\u00bd at the recommended budget',
        value: x.safeIndeterminate ? 'Unknown effect on the recommended amount (' + amts + '): ' + cvCapNote() + '.'
          : 'Barely changes the recommended amount (' + amts + ').' });
      else change.rows.push({ label: x.kind === 'roth' ? 'Roth money before 59\u00bd' : 'Rule of 55',
        value: x.safeIndeterminate ? 'Score barely changes (' + x.base + ' vs ' + x.alt + '). Unknown effect on safe to spend (' + amts + '): ' + cvCapNote() + '.'
          : 'Barely changes your result (score ' + x.base + ' vs ' + x.alt + (x.safeChangePct != null && x.safeAlt != null ? '; safe to spend ' + (x.safeChangePct >= 0 ? '+' : '') + x.safeChangePct + '%' : '') + ').' });
    }
  });
  if (change.rows.length) { change.note = 'Each check changes one thing at a time.'; groups.push(change); }
  return groups;
}
window.cvScoreDetails = cvScoreDetails;
// V20.3: pre-tax money a plan takes before 59 1/2 from someone who still has a paying job. Compass can't tell
// whether it sits in that employer's 401(k), which usually can't pay it out, so the score doesn't change
// (blocking it was tried: one plan went from 91 to 11 over a two-year gap of $21,000). Shown when at least
// 5% of simulations do it. Counted on the closed details control like the other warnings inside.
function cvJobDraw(results) {
  var j = results && results.jobDraw;
  if (!j || j.paths * 20 < j.n) return null;
  var ME = window.MockEngine, you = j.who === 'user', ages = j.fromAge === j.toAge ? 'at ' + j.fromAge : 'from ' + j.fromAge + ' to ' + j.toAge;
  return { label: 'Savings used before 59\u00bd by someone still working',
    text: 'In ' + ME.shareText(j.paths, j.n) + ' of simulations, this plan takes money from ' + (you ? 'your' : 'your partner\u2019s') + ' pre-tax savings while ' +
      (you ? 'you still work' : 'they still work') + ': about ' + ME.formatCurrency(j.median, { compact: true }) + ' in a typical one, ' + ages +
      '. If that money is in a 401(k) at the current job, most plans won\u2019t pay it out yet, and you\u2019d need another way to cover those years. An IRA or an old 401(k) works; the 10% penalty is already counted.' };
}
window.cvJobDraw = cvJobDraw;
function CoverScoreDetails({ results, compact }) {
  var groups = cvScoreDetails(results);
  if (!groups.length) return null;
  var more = Math.max(0, cvMaterialSens(results).length - 1) + (cvJobDraw(results) ? 1 : 0);   // V20.3
  var body = { fontFamily: cvStyles.body, fontSize: compact ? 13 : 14, lineHeight: 1.5, color: cvStyles.ink };
  return (
    <details style={{ textAlign: 'left', margin: compact ? '4px 0 14px' : '18px auto 0', maxWidth: compact ? 'none' : 520,
      borderTop: `1px solid ${cvStyles.rule}` }}>
      <summary style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8,
        minHeight: 44, fontFamily: cvStyles.body, fontSize: 11.5, letterSpacing: '0.14em', textTransform: 'uppercase',
        color: cvStyles.ink, fontWeight: 600 }}>
        <span><span className="cv-chev" aria-hidden="true"></span> What’s behind this score?</span>
        {more > 0 && <span style={{ color: cvStyles.clay, letterSpacing: '0.04em', textTransform: 'none', fontSize: 12.5 }}>{more} more warning{more > 1 ? 's' : ''}</span>}
      </summary>
      {groups.map((gr) => (
        <div key={gr.title} style={{ borderTop: `1px solid ${cvStyles.rule}`, padding: '12px 0 6px' }}>
          <div style={{ fontFamily: cvStyles.body, fontSize: 11, letterSpacing: '0.16em', textTransform: 'uppercase', fontWeight: 600, marginBottom: 6 }}>{gr.title}</div>
          {gr.rows.map((r, i) => (
            <div key={i} style={{ ...body, display: 'flex', justifyContent: 'space-between', gap: 14, padding: '5px 0',
              flexDirection: r.warn ? 'column' : 'row' }}>
              <span style={{ color: r.warn ? cvStyles.clay : cvStyles.ink70, fontWeight: r.warn ? 600 : 400, flex: '1 1 50%' }}>{r.label}</span>
              <span style={{ textAlign: r.warn ? 'left' : 'right', flex: '1 1 50%', fontWeight: r.warn ? 400 : 500 }}>{r.value}</span>
            </div>
          ))}
          {gr.note && <div style={{ fontSize: 12.5, color: cvStyles.ink70, lineHeight: 1.5, marginTop: 4 }}>{gr.note}</div>}
        </div>
      ))}
    </details>
  );
}
window.CoverScoreDetails = CoverScoreDetails;

// V20.0 (S6): merges the background checks (extrasAsync) into a results object once they finish.
// Until then the fast results show, with safe-to-spend labeled an estimate.
// RC1 (F3f): background results are TAGGED with the results object they were computed for and merged
// only when that tag matches the results on screen. The first render after any input change shows
// no old figure (the merge is decided during render, not in a later effect), and a late answer for
// an earlier plan is ignored. A failed check retries once, then shows extrasError.
function cvMergeExtras(results, state) {
  if (!results) return results;
  if (!state || state.forResults !== results) return results;               // stale or none: never merged
  // RC2 (RC1-10): a failure AFTER the confirmed figures arrived keeps them; only the unfinished parts
  // turn into final "Not available" states.
  if (state.error) return Object.assign({}, results, state.data || {}, { extrasError: true });
  return state.data ? Object.assign({}, results, state.data) : results;
}
window.cvMergeExtras = cvMergeExtras;
// RC2 (RC1-10): the hook's state step as a pure function (tested). A delivery replaces the data; a
// final failure (after the one retry) ends in error, keeping confirmed figures for THIS plan only --
// never a stale plan's.
function cvExtrasNext(prev, results, ex) {
  if (ex) return { forResults: results, data: ex };
  var mine = prev && prev.forResults === results ? prev : null;
  return { forResults: results, data: mine ? mine.data : null, error: true };
}
window.cvExtrasNext = cvExtrasNext;
function useResultsExtras(params, results) {
  const [state, setState] = React.useState(null);
  React.useEffect(() => {
    if (!results || !window.MockEngine.extrasAsync) return undefined;
    let cancel = null, live = true, tries = 0;
    const start = () => {
      tries++;
      cancel = window.MockEngine.extrasAsync(params, results, (ex) => {
        if (!live) return;                                                  // late answer: ignore
        if (!ex && tries < 2) { start(); return; }                         // one retry
        setState((prev) => cvExtrasNext(prev, results, ex));
      }, { progressive: true, noSurvivor: !!window.useTwoScores });         // RC1: confirmed figures first. V20.10: that score is at the top already
    };
    start();
    return () => { live = false; if (cancel) cancel(); };
  }, [results]);
  return React.useMemo(() => cvMergeExtras(results, state), [results, state]);
}
window.useResultsExtras = useResultsExtras;

// V19.20 (F1): the persistent Cover note for a retirement age the APP moved because the
// person's age reached it. Shared by desktop and mobile (same discipline as cvDangerLine).
// warnings come from PlanRefresh.retireMoveWarnings — empty means no note. Disclosure only:
// the engine cannot model someone already retired (BACKLOG), so the score stays optimistic.
function cvRetireMoveNote(warnings) {
  if (!warnings || !warnings.length) return null;
  var parts = warnings.map(function (w) {
    return w.who === 'spouse'
      ? 'Your partner’s retirement age was moved from ' + w.from + ' to ' + w.to + ' because they’ve reached ' + w.from + '.'
      : 'Your retirement age was moved from ' + w.from + ' to ' + w.to + ' because you’ve reached ' + w.from + '.';
  });
  return {
    kicker: 'Check your retirement age',
    body: parts.join(' ') + ' Compass can only plan a retirement that’s still ahead, so this plan assumes ' +
      (warnings.length > 1 ? 'more working and saving years' : 'more working and saving') +
      ' than you may have. The score may look better than your situation. If you’ve already retired, ' +
      'Compass can’t model that yet. Set the retirement age yourself in My numbers to clear this note.'
  };
}
window.cvRetireMoveNote = cvRetireMoveNote;

// The note as rendered on either layout. Clay rule on the left, warm paper — reads as a
// caution without competing with the score.
function CoverRetireNote({ warnings, compact }) {
  var n = cvRetireMoveNote(warnings);
  if (!n) return null;
  return (
    <div role="note" style={{ borderLeft: `3px solid ${cvStyles.clay}`, background: cvStyles.paperWarm,
      padding: compact ? '12px 14px' : '14px 18px', textAlign: 'left', margin: compact ? '0 0 14px' : '20px auto 0',
      maxWidth: compact ? 'none' : 520 }}>
      <div style={{ fontFamily: cvStyles.body, fontSize: 11, letterSpacing: '0.16em', textTransform: 'uppercase',
        color: cvStyles.clay, fontWeight: 600, marginBottom: 5 }}>{n.kicker}</div>
      <div style={{ fontFamily: cvStyles.body, fontSize: compact ? 13 : 14, lineHeight: 1.55, color: cvStyles.ink }}>{n.body}</div>
    </div>
  );
}
window.CoverRetireNote = CoverRetireNote;

// V19.22 (F9): linked settings that contradict each other (PlanRefresh.findConflicts), shown
// on Results on both layouts. Same text as the inline note under the box in Input Data.
// Disclosure only: the score is computed from the settings as entered.
function cvConflictNote(params, kept, plan) {
  var PR = window.PlanRefresh, list = PR ? (PR.openConflicts || PR.findConflicts)(params, kept, plan) : [];   // the second one: an old plan-refresh.js during a release
  if (!list.length) return null;
  return { health: list.some(function (c) { return c.id === 'healthOld'; }), kicker: list.length > 1 ? 'Check these settings' : 'Check this setting',
    items: list.map(function (c) { return c.text; }),
    footer: 'The score uses these settings as entered. Fix or confirm them in My numbers to clear this note.' };
}
window.cvConflictNote = cvConflictNote;

function CoverConflictNote({ params, compact, onFill }) {
  var plan = React.useContext(window.CvPlan), n = cvConflictNote(params, plan && plan.kept, plan);
  if (!n) return null;
  if (plan && plan.view === 'short' && window.ShortStart) n.items = n.items.map(window.ShortStart.relabel);   // V20.7: the box names of the view they'll open
  var body = { fontFamily: cvStyles.body, fontSize: compact ? 13 : 14, lineHeight: 1.55, color: cvStyles.ink };
  return (
    <div role="note" style={{ borderLeft: `3px solid ${cvStyles.clay}`, background: cvStyles.paperWarm,
      padding: compact ? '12px 14px' : '14px 18px', textAlign: 'left', margin: compact ? '0 0 14px' : '20px auto 0',
      maxWidth: compact ? 'none' : 520 }}>
      <div style={{ fontFamily: cvStyles.body, fontSize: 11, letterSpacing: '0.16em', textTransform: 'uppercase',
        color: cvStyles.clay, fontWeight: 600, marginBottom: 5 }}>{n.kicker}</div>
      {n.items.length === 1
        ? <div style={body}>{n.items[0]}</div>
        : <ul style={{ ...body, margin: 0, paddingLeft: 18 }}>{n.items.map((t, i) => <li key={i} style={{ marginBottom: 4 }}>{t}</li>)}</ul>}
      {n.health && <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: 10 }}>
        <button type="button" onClick={function () { cvGoHealth(onFill); }} style={cvNoteBtn(true)}>Say who covers {params.hasPartner ? 'us' : 'me'}</button>
        {plan && plan.keep && <button type="button" onClick={function () { plan.keep('healthcare', params.healthcare); }} style={cvNoteBtn(false)}>{window.MockEngine.formatCurrency(params.healthcare)} is right for {params.hasPartner ? 'us' : 'me'}</button>}
      </div>}
      <div style={{ ...body, color: cvStyles.ink70, fontSize: compact ? 12 : 13, marginTop: 6 }}>{n.footer}</div>
    </div>
  );
}
window.CoverConflictNote = CoverConflictNote;

// V19.1 (fixed post-audit): results.paycheck.atAge is the age the WHOLE household has
// stopped working — real-engine.js picks whichever partner's retirement lands LATER ON THE
// CALENDAR, using each partner's own current age as the clock. Two partners can both have
// "retire at 65" and still produce an atAge later than 65: if the partner is younger, her
// 65th birthday simply falls in a later calendar year than the user's own. Comparing the
// two retireAge NUMBERS (as the first cut of this fix did) misses that case entirely —
// live-tested on the shipped DEFAULTS scenario (65/65, atAge 67) and confirmed the note was
// silently blank. Comparing atAge itself against the user's own retireAge is what actually
// tracks the discrepancy, regardless of why it happened.
function cvPaycheckNote(params, atAge) {
  if (!params || !params.hasPartner || atAge == null) return '';
  if (atAge === params.retireAge) return '';
  // V19.9 (A6): a standalone sentence, not a mid-sentence em-dash interruption. Callers render
  // it as its own trailing sentence so the main line reads cleanly on a narrow phone column.
  return 'That’s when your partner also stops working — not your own retirement age.';
}
window.cvPaycheckNote = cvPaycheckNote;

// V19.9 (B3): friendly wording for the "we adjusted these to stay consistent" note the shell
// raises when normalizing an edit changed a dependent field (age ordering / out-of-range).
function cvAdjustMessage(notes) {
  if (!notes || !notes.length) return '';
  var labels = {
    currentAge: 'your age', retireAge: 'your retirement age', endAge: 'the plan-to age',
    spouseAge: "your partner's age", spouseRetireAge: "your partner's retirement age",
    ssClaimAge: 'your Social Security claim age', spouseClaimAge: "your partner's claim age",
    numPaths: 'the number of simulations', stockAllocation: 'your stock allocation',
    glidePathEndStock: 'your ending stock allocation',
  };
  var seen = [], out = [];
  notes.forEach(function (k) { if (seen.indexOf(k) === -1) { seen.push(k); out.push(labels[k] || k); } });
  return 'We adjusted ' + out.join(', ') + ' to keep your entries in order and within range.';
}
window.cvAdjustMessage = cvAdjustMessage;

// V19.7: shared data builders for the "Your Plan at a Glance" and "How It Could Play
// Out" blocks. Desktop (compass-cover.jsx) and mobile (cover-mobile.jsx) render these
// with their own styling but read the SAME derived strings here, so the two layouts
// can never disagree on a number or label (same discipline as cvChanceLabel/cvDangerLine).
// Everything comes straight from params + the compute() result — no recomputation.
function cvGlanceFacts(params, results) {
  var p = params || {}, r = results || {};
  var fmt = window.MockEngine.formatCurrency;
  var couple = !!p.hasPartner;
  var pc = r.paycheck || {};
  var facts = [
    { label: 'Retirement age',
      value: couple ? ('You ' + p.retireAge + ' · Spouse ' + p.spouseRetireAge) : ('Age ' + p.retireAge) },
    { label: 'Social Security',
      value: couple ? ('You at ' + p.ssClaimAge + ' · Spouse ' + p.spouseClaimAge) : ('Claim at ' + p.ssClaimAge),
      sub: 'claim age' },
    { label: 'Everyday spending', value: fmt(p.spending, { compact: true }) + '/yr',
      sub: 'excl. housing & healthcare' },
    // RC1 (F2b; Cris, 2026-12-11): only the CONFIRMED amount is ever shown. Until the full-count
    // check finishes the entry reads "Confirming\u2026" with no number, so an estimate (or an old
    // plan's figure) can never be read as the real one. With adjustments on, the amount without
    // them follows in smaller type.
    cvSafeFact(p, r),
    { label: 'Legacy goal',
      value: (p.legacyGoal || 0) > 0 ? fmt(p.legacyGoal, { compact: true }) : 'None set',
      sub: (p.legacyGoal || 0) > 0 ? 'target left at the end (future $)' : 'no target set' },
    cvHorizonFact(p),   // V20.3
    cvPaycheckFact(pc),   // V20.2: names the age, the kind of dollars, and any shortfall
    // V19.16: the key assumptions driving the Monte Carlo, grouped together at the end so
    // the score above is interpretable. Params here are whole-number percentages (inflation
    // 2.5, stockReturn 7.0, bondReturn 3.5, guardrailAdjustment 10) — the /100 conversion is
    // the adapter's job (mapToReal). Guardrail adjustment only bites when enableGuardrails is
    // on, so it reads "Off" otherwise rather than showing an inert 10%.
    { label: 'Inflation', value: (p.inflation != null ? Number(p.inflation).toFixed(1) : '0.0') + '%/yr',
      sub: 'assumed' },
    // V19.18: pay increases are their own assumption now (no longer welded to inflation),
    // so they earn a row here like the others. Whole-number % at this layer, same as inflation.
    { label: 'Pay increase',
      value: couple
        ? ('You ' + Number(p.salaryGrowth || 0).toFixed(1) + '% · Spouse ' + Number(p.spouseSalaryGrowth || 0).toFixed(1) + '%')
        : (Number(p.salaryGrowth || 0).toFixed(1) + '%/yr'),
      sub: 'until retirement' },
    { label: 'Stock return', value: (p.stockReturn != null ? Number(p.stockReturn).toFixed(1) : '0.0') + '%/yr',
      sub: 'average, before inflation' },
    { label: 'Bond return', value: (p.bondReturn != null ? Number(p.bondReturn).toFixed(1) : '0.0') + '%/yr',
      sub: 'average, before inflation' },
    cvStateTaxFact(p),   // V20.6
    { label: 'Guardrail adjustment',
      value: p.enableGuardrails ? (Number(p.guardrailAdjustment || 0)).toFixed(0) + '%' : 'Off',
      sub: p.enableGuardrails ? 'spending change when markets swing; never below ' + Number(p.guardrailMinSpending != null ? p.guardrailMinSpending : 75).toFixed(0) + '% of plan' : 'spending guardrails off' }
  ];
  return facts;
}
window.cvGlanceFacts = cvGlanceFacts;
// V20.6: a new plan starts at 0% state tax, and nothing on Results said so. Right in Texas, too rosy where a state taxes this income.
// Information, not a warning: no question, and it never changes the plan. It says "taxes retirement income" because the engine taxes
// withdrawals and pensions at this rate, and some states with an income tax leave those alone.
function cvStateTaxFact(p) {
  var rate = Number(p.stateTaxRate) || 0;
  return { label: 'State income tax', value: rate > 0 ? Number(rate.toFixed(2)) + '%' : 'None',
    sub: rate > 0 ? 'one flat rate on income and gains' : (window.CompassIO || {})._tax === 'no' ? 'you said your state doesn\u2019t tax retirement income' : (window.CompassIO || {})._tax === 'unsure' ? 'you weren\u2019t sure, so none is counted. If your state taxes retirement income, the real score is lower' : 'right for states without one, like Texas. If your state taxes retirement income, add a rate in My numbers, under ' + ((window.CompassIO || {})._short ? 'Income' : 'Fine-tuning') };
}
window.cvStateTaxFact = cvStateTaxFact;
// V20.3: how long the plan runs, and the assumption nothing on screen used to mention: both people live to
// the end of it.
// An age past the plan-to age is one the older person may not expect to see ("I won't be 101, so we're fine"), so
// it always comes with the younger partner's age that year.
function cvAgeBoth(age, p) {
  return p && p.hasPartner && age > p.endAge ? age + ', when your partner is ' + (p.spouseAge + age - p.currentAge) : String(age);
}
window.cvAgeBoth = cvAgeBoth;
function cvHorizonFact(p) {
  var end = window.MockEngine.planEndAge(p), years = end - p.currentAge;
  var partner = p.hasPartner ? p.spouseAge + years : null;
  return { label: 'Plan horizon', value: 'Ages ' + p.currentAge + '\u2013' + end,
    sub: years + ' years' + (p.hasPartner ? ', until your partner is ' + partner + '. Assumes you both live that long' : '') };
}
window.cvHorizonFact = cvHorizonFact;

// V20.2: the paycheck, in words. The figures are that year's (future) dollars, which nothing on screen said:
// the sample's $14,791 at 67 is about $11,000 today. And in a plan that can't cover its first retired year,
// the sources add up to what the plan CAN pay, so "you'll need $2,540/mo" sat beside "$10,299/mo is what
// you spend". Shared by desktop and phone.
// What the plan can pay that year. A windfall that lands in a year with bills left over pays them first.
// V20.13: the same figures in today's dollars, which is how people think of a bill. "Monthly paycheck $14,791" read as money coming in, and scared people.
function cvInToday(pc) {
  var f = pc && pc.needed > 0 && pc.neededToday > 0 ? pc.neededToday / pc.needed : pc && pc.total > 0 && pc.today > 0 ? pc.today / pc.total : 1, out = Object.assign({}, pc);
  ['total', 'needed', 'unpaid', 'windfall', 'ss', 'pension', 'wages', 'portfolio', 'taxes', 'spending', 'saved'].forEach(function (k) { if (typeof out[k] === 'number') out[k] = out[k] * f; });
  return out;
}
window.cvInToday = cvInToday;
function cvPaid(pc) { return ((pc && pc.total) || 0) + ((pc && pc.windfall) || 0); }
window.cvPaid = cvPaid;
function cvPaycheckFact(pc) {
  var fmt = window.MockEngine.formatCurrency, near = function (n) { return fmt(Math.round((n || 0) / 100) * 100); }, t = cvInToday(pc || {});
  pc = pc || {};
  var when = pc.fullyRetired === false ? 'in the plan\u2019s last year' : 'at ' + pc.atAge + ', once fully retired', what = when + ', with home, health and tax';
  if ((pc.unpaid || 0) > 0.5) return { label: 'Monthly bills', value: near(t.needed) + '/mo', sub: what + ' \u00b7 your plan can pay ' + near(cvPaid(t)) + ' of it, both in today\u2019s dollars' };
  return { label: 'Monthly bills', value: near(t.needed) + '/mo', sub: what + ' \u00b7 in today\u2019s dollars' };
}
window.cvPaycheckFact = cvPaycheckFact;
function cvPaycheckStory(params, pc) {
  var fmt = window.MockEngine.formatCurrency, near = function (n) { return fmt(Math.round((n || 0) / 100) * 100); };
  params = params || {}; var then = pc || {}; pc = cvInToday(then);      // V20.13: every figure below is in today's dollars
  var short = (pc.unpaid || 0) > 0.5, paid = cvPaid(pc), fromSavings = (pc.portfolio || 0) > 0.5;
  var lump = !short && (pc.windfall || 0) > 0.5;
  var hasSS = (params.ssBenefit || 0) > 0 || (params.hasPartner && (params.spouseSS || 0) > 0);
  var out = { short: short };
  out.headline = short ? 'At ' + pc.atAge + ', your bills come to about ' + near(pc.needed) + ' a month. Your plan can pay ' + near(paid) + ' of it.'
    : 'At ' + pc.atAge + ', your bills come to about ' + near(pc.needed) + ' a month' + (lump ? (paid - pc.windfall > 0.5 ? ', part of it paid by your windfall.' : ', paid by your windfall.') : fromSavings ? '.' : ', with nothing sold from savings.');
  out.dollars = 'In today\u2019s dollars, with home, health costs and tax. Prices will have risen by then, so in that year\u2019s dollars it\u2019s about ' + near(then.needed) + '.';
  var ss = (pc.ss || 0) > 0.5 ? 'Social Security comes first and rises with inflation.'
    : hasSS ? 'Social Security hasn\u2019t started yet at that age.' : 'This plan has no Social Security in it.';
  out.story = ss + (lump ? (fromSavings ? ' That year uses up the savings you had, and' : ' With no savings left to draw on,') + ' the windfall pays ' + fmt(pc.windfall) + '/mo of the bills. The rest of it goes into savings.' : short && fromSavings ? ' That year uses up the last of your savings, and it still isn\u2019t enough.' : fromSavings ? ' ' + ((pc.ss || 0) > 0.5 ? 'The rest' : 'What income doesn\u2019t cover') + ' comes out of your savings each year, the part a run of bad markets can squeeze.'
    : short ? ' There are no savings left to fill the gap.' : ' Income covers that year without selling investments.');
  // Under the bar: where the money goes. Taxes here are income tax plus any payroll tax.
  var taxes = (pc.needed || 0) - (pc.spending || 0);
  out.uses = short
    ? 'You\u2019d need ' + fmt(pc.spending) + '/mo to spend' + (taxes > 0.5 ? ' and ' + fmt(taxes) + '/mo for taxes' : '') + '. ' + fmt(pc.unpaid) + '/mo of that isn\u2019t covered.'
    : taxes > 0.5 || (pc.saved || 0) > 0.5
    ? 'Includes ' + fmt(taxes) + '/mo for taxes; ' + fmt(pc.spending) + '/mo is what you spend' + ((pc.saved || 0) > 0.5 ? '; ' + fmt(pc.saved) + '/mo of leftover income is saved' : '') + '.'
    : '';
  return out;
}
window.cvPaycheckStory = cvPaycheckStory;
function cvSafeFact(p, r) {
  // V20.10: the figure is about the first score, and one of a couple alone can need to spend less.
  var f = cvSafeOf(p, r); return cvPair(p) ? { label: 'Safe to spend together', value: f.value, sub: f.sub + (r.sustainableChecked ? ' \u00b7 one of you alone may need to spend less' : '') } : f;
}
function cvSafeOf(p, r) {
  var fmt = window.MockEngine.formatCurrency, g = (p && p.legacyGoal) || 0;
  // RC2 (RC1-05): with a legacy goal the 90% test also requires the goal, so say so.
  var goalPart = g > 0 ? ', with ' + fmt(g, { compact: true }) + ' left,' : '';
  // V20.4: it is everyday spending only. $21,000 read as the whole budget and scared people.
  var leaves = 'not counting housing and health costs, which are on top \u00b7 ';
  var plain = leaves + 'most you can spend each year and still have the money last' + goalPart + ' in at least 90% of simulations';
  // RC2 (RC1-10): a figure confirmed before a later check failed still shows.
  if (!r.sustainableChecked) {
    if (r.extrasError) return { label: 'Safe to spend', value: 'Not confirmed', sub: 'the check didn\u2019t finish \u00b7 change any input or reload to try again' };
    return { label: 'Safe to spend', value: 'Confirming\u2026', sub: plain };
  }
  // RC2 (RC1-04): exact confirmed amounts; a capped figure reads "at least".
  var v = r.sustainableSpending != null ? cvSafeAmt(r.sustainableSpending, r.sustainableCapped) + '/yr' : 'None';
  var alt = p.enableGuardrails ? (r.sustainableSpendingNoCuts != null ? cvSafeAmt(r.sustainableSpendingNoCuts, r.sustainableNoCutsCapped) + '/yr' : 'none') + ' without automatic adjustments \u00b7 ' : '';
  var none = g > 0 ? 'no spending level lasts and leaves ' + fmt(g, { compact: true }) + ' in 90% of simulations' : 'no spending level passes the 90% test';
  // RC3 (RC1-04): a figure at the cap is a lower bound, not "the most you can spend".
  var anyCap = r.sustainableCapped || (p.enableGuardrails && r.sustainableNoCutsCapped);
  if (anyCap) plain = leaves + 'the money still lasts' + goalPart + ' in at least 90% of simulations; ' + cvCapNote() + ', so an \u201cat least\u201d figure may go higher';
  return { label: 'Safe to spend', value: v, sub: alt + (r.sustainableSpending == null ? none : plain) };
}
window.cvSafeFact = cvSafeFact;

// V20.1: the note under "Healthcare / yr from 65". One builder for both layouts (they held two typed
// copies). The premium and its year come from the adapter's PART_B, so the note and
// the engine's figures year can't drift apart (tested). A cost below the premium alone is flagged too;
// before V20.1 only exactly $0 was. A note only: nothing here changes the plan.
function cvHealth65Note(value) {
  var b = window.MockEngine.PART_B;
  var premium = '$' + b.annual.toLocaleString('en-US');
  if (value === 0) return '$0 means no health costs after 65. Even the standard Medicare Part B premium alone is about ' + premium + ' a person a year (' + b.year + ').';
  if (value > 0 && value < b.annual) return 'This is less than the standard Medicare Part B premium alone, about ' + premium + ' a person a year (' + b.year + ').';
  if (value === b.annual) return 'This is the ' + b.year + ' standard Medicare Part B premium alone. It leaves out drug coverage, supplements, dental and out-of-pocket costs.';
  return undefined;
}
window.cvHealth65Note = cvHealth65Note;

// V19.19: the "what's likely moved since" rows on the Welcome screen. Bucket 1 only —
// figures somebody else authored and restates, which drift whether or not the app is opened.
// Deliberately mirrors PlanRefresh.stepsFor's conditions so the list you are shown and the
// steps you are then walked through cannot disagree: a single person is never told their
// spouse's salary has moved, and someone already claiming is not told SSA has restated an
// estimate they are already collecting on.
function cvStaleRows(params) {
  var p = params || {};
  var fmt = window.MockEngine.formatCurrency;
  var couple = !!p.hasPartner;
  var pair = function (a, b) { return couple ? (a + ' · ' + b) : String(a); };
  var rows = [];
  rows.push({ label: couple ? 'Your age and your spouse’s' : 'Your age',
    why: 'Moves whether or not you open this',
    value: pair(p.currentAge, p.spouseAge) });
  var invested = (p.userPreTax || 0) + (p.userRoth || 0) + (p.taxable || 0)
    + (couple ? (p.spousePreTax || 0) + (p.spouseRoth || 0) : 0);
  rows.push({ label: 'Invested balances',
    why: (couple ? 'Five accounts' : 'Three accounts') + ' — contributions and markets',
    value: fmt(invested, { compact: true }) });
  var working = p.currentAge < p.retireAge;
  var spouseWorking = couple && p.spouseAge < p.spouseRetireAge;
  if (working || spouseWorking) {
    rows.push({ label: (working && spouseWorking) ? 'Salaries' : 'Salary',
      why: 'Raises since you last looked',
      value: (working && spouseWorking) ? (fmt(p.salary, { compact: true }) + ' · ' + fmt(p.spouseSalary, { compact: true }))
        : fmt(working ? p.salary : p.spouseSalary, { compact: true }) });
  }
  var claiming = p.currentAge >= p.ssClaimAge;
  var spouseClaiming = couple && p.spouseAge >= p.spouseClaimAge;
  if (!claiming || (couple && !spouseClaiming)) {
    rows.push({ label: 'Social Security estimates',
      why: 'ssa.gov restates these yearly',
      value: (!claiming && couple && !spouseClaiming)
        ? (fmt(p.ssBenefit, { compact: true }) + ' · ' + fmt(p.spouseSS, { compact: true }))
        : fmt(!claiming ? p.ssBenefit : p.spouseSS, { compact: true }) });
  }
  var mine = (p.pension || 0) > 0, theirs = couple && (p.spousePension || 0) > 0;
  if (mine || theirs) {
    rows.push({ label: 'Pension', why: 'Restated on your annual statement',
      value: (mine && theirs) ? (fmt(p.pension, { compact: true }) + ' · ' + fmt(p.spousePension, { compact: true }))
        : fmt(mine ? p.pension : p.spousePension, { compact: true }) });
  }
  return rows;
}
window.cvStaleRows = cvStaleRows;

// V19.7: the "How It Could Play Out" outcomes strip — the RANGE the Monte Carlo produces.
// rough/middle/strong are the P10/P50/P90 end balances (same percentiles the year-by-year
// table uses); longevity is the middle path's runway and the share of futures that ever ran
// low. Note (disclosed): at legacy-goal 0, everShare == 100 - successRate by definition; it's
// still worth stating plainly and diverges once a legacy goal is set.
function cvOutcomes(results) {
  var r = results || {};
  var fmt = window.MockEngine.formatCurrency;
  var d = r.depletionSummary || {};
  var endAge = r.planEndAge != null ? r.planEndAge : (r.params ? r.params.endAge : null);   // V20.3
  var everShare = d.everDepletedShare || 0;
  var noneSaved = !!(r.outcomeCounts && r.outcomeCounts.n && r.outcomeCounts.startedAtZero === r.outcomeCounts.n);   // V20.13: nothing to run out of
  var everText = (window.MockEngine.unpaidText || window.MockEngine.shareText)(d.failedCount != null ? d.failedCount : Math.round(everShare), d.n || 100);   // V20.0 (S6)
  // V19.9 (A2): base the longevity claim on the median path's LATCHING depletion facts, not on
  // runwayYears derived from the end-state depletionAge (which V19.5 clears on recovery). Reserve
  // "lasts the full plan" for a median path that never hit $0; if it depleted then recovered, say
  // BOTH facts instead of falsely claiming it lasted.
  var md = r.medianDepletion || {};
  var longevityLine;
  if (!md.everDepleted) {
    longevityLine = 'In the middle outcome, the money lasts the full plan' +
      (endAge != null ? ' (through age ' + cvAgeBoth(endAge, r.params) + ')' : '') + '.';
  } else if (md.recovered && md.firstDepletionAge != null) {
    longevityLine = 'In the middle outcome, ' + (noneSaved ? 'income stops covering the bills around age ' : 'the money runs out around age ') + cvAgeBoth(md.firstDepletionAge, r.params) +
      ', then savings later recover on new income (a windfall or leftover guaranteed income).';
  } else if (md.firstDepletionAge != null) {
    longevityLine = 'In the middle outcome, ' + (noneSaved ? 'income stops covering the bills around age ' : 'the money runs out around age ') + cvAgeBoth(md.firstDepletionAge, r.params) + '.';
  } else {
    longevityLine = 'In the middle outcome, the money lasts the full plan' +
      (endAge != null ? ' (through age ' + cvAgeBoth(endAge, r.params) + ')' : '') + '.';
  }
  var riskLine;
  // RC1 (F1): "unpaid" only when a shortfall exists; reserves reported apart from funding.
  var oc = r.outcomeCounts || {};
  if (!(d.failedCount > 0)) {
    riskLine = 'The money lasted in every simulation.';
    // RC2 (RC1-08): no "guaranteed income" or "balances build" claim unless the results show it.
    // RC3 (RC1-08): starting reserve and coverage only; no "savings build" claim.
    if (oc.n && oc.startedAtZero === oc.n) riskLine = 'Savings start at $0. ' + riskLine;
    else if (oc.depleted > 0) riskLine += ' Savings ran down to $0 in ' + (window.MockEngine.unpaidText || window.MockEngine.shareText)(oc.depleted, oc.n) + ' of simulations while income still covered the bills.';
  } else {
    riskLine = (noneSaved ? 'Income fell short of the bills in ' : 'The money ran out in ') + everText + ' of simulations' +
      (d.firstDepletionMedianAge && everShare >= 10 ? ', typically around age ' + cvAgeBoth(d.firstDepletionMedianAge, r.params) : '') + '.';
  }
  var g = r.guardrailSummary;
  if (g && g.cutCount) riskLine += ' Automatic adjustments cut everyday spending in ' + window.MockEngine.shareText(g.cutCount, oc.n || r.numPaths || 1) + ' of simulations' + (g.typicalCutYears ? ', for a median ' + g.typicalCutYears + (g.typicalCutYears === 1 ? ' year' : ' years') + ' among those' : '') + '.';
  return {
    cards: [
      { key: 'rough', label: 'Rough markets', tag: 'Bottom 10%',
        value: fmt(r.roughLegacy || 0, { compact: true }),
        body: 'A poor run of returns leaves about this at the end.' },
      { key: 'middle', label: 'Middle', tag: 'Median',
        value: fmt(r.medianLegacy || 0, { compact: true }),
        body: 'The most typical outcome — for heirs or late-life care.' },
      { key: 'strong', label: 'Strong markets', tag: 'Top 10%',
        value: fmt(r.strongLegacy || 0, { compact: true }),
        body: 'A favorable run of returns leaves about this.' }
    ],
    longevityLine: longevityLine,
    riskLine: riskLine,
    // V19.9 (A4): these end balances are NOMINAL future dollars — not inflation-adjusted, so
    // they look larger than their real spending power. Disclose it and point to the Charts
    // table's today's-dollars toggle rather than silently letting them read as today's money.
    basisNote: 'These ending balances are in future dollars (the actual amount that year, not adjusted for inflation) — so they buy less than the same number today. The year-by-year table on Charts has a today’s-dollars toggle.'
  };
}
window.cvOutcomes = cvOutcomes;

// V19.7: desktop "Your Plan at a Glance" — replaces the old paycheck teaser beside the
// score. Compact 2-column fact grid; the monthly paycheck survives as one of the facts.
function CoverGlance({ params, results }) {
  const facts = window.cvGlanceFacts(params, results);
  return (
    <div style={{ borderLeft: `3px solid ${cvStyles.ink}`, paddingLeft: 16 }}>
      <div style={{ ...cvKicker, marginBottom: 12 }}>Your Plan at a Glance</div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '13px 24px' }}>
        {facts.map(f => (
          <div key={f.label}>
            <div style={{ ...cvKicker, fontSize: 10.5, marginBottom: 3 }}>{f.label}</div>
            <div style={{ fontFamily: cvStyles.display, fontSize: 18, lineHeight: 1.12,
              letterSpacing: '-0.01em' }}>{f.value}</div>
            {f.sub && <div style={{ fontSize: 11.5, color: cvStyles.ink70, marginTop: 1 }}>{f.sub}</div>}
          </div>
        ))}
      </div>
    </div>
  );
}
window.CoverGlance = CoverGlance;

// V19.7: desktop "How It Could Play Out" — replaces the redundant "Why the Verdict Reads
// That Way" band. Three range cards (P10/P50/P90 end balances) + a longevity/risk footer.
function CoverOutcomes({ results }) {
  const o = window.cvOutcomes(results);
  return (
    <div>
      <div style={{ ...cvKicker, marginBottom: 18 }}>How It Could Play Out</div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 36, marginBottom: 26 }}>
        {o.cards.map(c => (
          <div key={c.key}>
            <div style={{ ...cvKicker, fontSize: 11, marginBottom: 6 }}>{c.label}
              <span style={{ color: cvStyles.ink70, marginLeft: 6 }}>· {c.tag}</span></div>
            <div style={{ fontFamily: cvStyles.display, fontSize: 46, lineHeight: 1,
              letterSpacing: '-0.02em' }}>{c.value}</div>
            <div style={{ ...cvKicker, fontSize: 10.5, marginTop: 6 }}>at plan's end</div>
            <div style={{ fontSize: 13, color: cvStyles.ink70, lineHeight: 1.5, marginTop: 10 }}>{c.body}</div>
          </div>
        ))}
      </div>
      <div style={{ borderTop: `1px solid ${cvStyles.rule}`, paddingTop: 16, fontSize: 14,
        color: cvStyles.ink70, lineHeight: 1.6 }}>
        {o.longevityLine} {o.riskLine}
      </div>
      <div style={{ fontSize: 12, color: cvStyles.ink70, lineHeight: 1.55, marginTop: 10, fontStyle: 'italic' }}>
        {o.basisNote}
      </div>
    </div>
  );
}
window.CoverOutcomes = CoverOutcomes;

// V20.3: the two "what if" checks (extrasAsync's whatIf). They answer a question the score can't, and they
// never change it. One builder for both layouts. A row that doesn't apply (no partner, no Social Security)
// is left out; until the check finishes a row says so, and it ends as "Not available" if it fails.
function cvWhatIfRows(results) {
  var r = results || {}, p = r.params || {}, ME = window.MockEngine, w = r.whatIf, rows = [];
  var pending = r.extrasError ? 'Not available' : 'Checking\u2026';
  var cases = ME.survivorCases(p), hasSS = (p.ssBenefit || 0) > 0 || (p.hasPartner && (p.spouseSS || 0) > 0);
  // V20.11: their own answer about what goes on, or the half we count until there is one.
  var goes = function (who) { var g = ME.goesOn && ME.goesOn(p, who); return !g || !g.known ? ' and half of any pension' : g.share ? ' and ' + ME.shareWords(g.share) + ' of the ' + g.what : ' but none of the ' + g.what; };
  var side = function (x) { return x ? { value: String(x.rate), vs: x.rate === w.base ? 'no change' : 'instead of ' + w.base + '%' } : { value: pending, vs: '' }; };
  if (cases.length && !(w && !w.survivor) && !window.useTwoScores) {       // V20.10: at the top of the page now (two-scores.jsx)
    // The finished row names who dies, how old the other is then, and how long the money has to last. A score that
    // doesn't fall is explained, so it can't read as "better off alone".
    var s = w && w.survivor, one = s || (cases.length === 1 ? cases[0] : null), you = one && one.who === 'spouse', less = 100 - ME.SURVIVOR.spending;
    var longer = one ? one.endAge - ME.planEndAge(p) : 0, many = Math.abs(longer) + (Math.abs(longer) === 1 ? ' year' : ' years');   // both are ages of yours
    rows.push(Object.assign({ key: 'survivor', label: !one ? 'If one of you died at ' + Math.min.apply(null, cases.map(function (c) { return c.age; })) : (you ? 'If your partner died at ' : 'If you died at ') + one.age,
      body: (!one ? 'The other keeps the bigger Social Security check' + (cases.some(function (c) { var g = ME.goesOn && ME.goesOn(p, c.who); return g && g.known; }) ? ' and the share of any pension that goes on' : ' and half of any pension') + ', and spends ' + less + '% less.'
        : (you ? 'You, then ' : 'Your partner, then ') + one.otherAge + (you ? ', keep' : ', keeps') + ' the bigger Social Security check' + goes(one.who) + ', ' +
          (you ? 'spend ' : 'spends ') + less + '% less, and ' + (you ? 'need' : 'needs') + ' the money to last to ' + p.endAge + '.') +
        (s && cases.length > 1 ? ' This is the harder of the two cases.' : '') +
        // Years only one of the two scores covers would read as the effect of the death, so that comparison isn't made.
        (longer > 0 ? ' Your main score stops ' + many + ' sooner, when your partner is ' + (p.endAge - longer) + ', so don\u2019t compare it with this one.' : '') +
        (longer < 0 ? ' Your main score covers ' + many + ' more, so don\u2019t compare it with this one.' : '') +
        (s && longer === 0 && s.rate > w.base ? ' It\u2019s higher because one person spends less.' : '') }, s && longer !== 0 ? { value: String(s.rate), vs: 'to age ' + p.endAge } : side(s)));
  }
  if (hasSS && !(w && !w.ssCut)) {
    rows.push(Object.assign({ key: 'ssCut', label: 'If Social Security is cut',
      body: 'Checks are ' + ME.SS_CUT.percent + '% smaller from ' + ME.SS_CUT.year + ', about what its trustees expect if Congress does nothing. Later cuts could be deeper.' }, side(w && w.ssCut)));
  }
  // V20.5: a typical year is not a bad one, and nothing on this screen said so.
  if (!(w && !w.health) && ME.healthCosts) {                      // without it: one old file during a release
    var c = ME.healthCosts(p), sides = [c.you, c.partner].filter(Boolean), more = sides.map(function (x) { return Math.max(x.before ? x.add.before : 0, x.add.after); });
    var upTo = sides.some(function (x) { return x.before && x.add.before !== x.add.after; }) ? 'up to ' : '';      // military care costs less, before 65 or after
    var tops = [p.healthLevel, p.spouseHealthLevel].slice(0, sides.length).filter(function (l) { return p.healthEach && l === 'more'; }).length;
    var pays = function (n) { return upTo + ME.formatCurrency(n) + ' more'; };
    rows.push(Object.assign({ key: 'health', label: 'If your health costs run high',
      body: (more.length === 1 ? 'You pay ' + pays(more[0]) : more[0] === more[1] ? 'Each of you pays ' + pays(more[0]) : 'You pay ' + pays(more[0]) + ' and your partner ' + pays(more[1])) +
        ' every year of retirement, in today\u2019s dollars. ' + (!tops ? 'That\u2019s our estimate of what the highest 1 in 4 people pay.' : tops === sides.length ? 'That\u2019s our estimate of what the costliest 1 in 10 people pay.'
          : 'By our estimate, that\u2019s the costliest 1 in 10 people for ' + (p.healthLevel === 'more' ? 'you' : 'your partner') + ', set to \u201cMore\u201d, and the highest 1 in 4 for ' + (p.healthLevel === 'more' ? 'your partner' : 'you') + '.') + ' It doesn\u2019t cover a nursing home.' }, side(w && w.health)));
  }
  return rows;
}
window.cvWhatIfRows = cvWhatIfRows;
function CoverWhatIf({ results, compact }) {
  var rows = cvWhatIfRows(results);
  if (!rows.length) return null;
  return (
    <div style={compact ? { marginBottom: 26 } : { marginTop: 34 }}>
      <div style={{ ...cvKicker, marginBottom: compact ? 8 : 10 }}>What if&hellip;</div>
      <div style={{ fontFamily: cvStyles.body, fontSize: compact ? 13 : 14, lineHeight: 1.5, color: cvStyles.ink70, marginBottom: 10 }}>{cvPair(results.params) ? 'Your score together if one of these happened. Neither score at the top includes them.' : <>Your score if one of these happened. The main score doesn&rsquo;t include them.</>}</div>
      {rows.map(function (r) {
        return (
          <div key={r.key} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 18,
            borderTop: `1px solid ${cvStyles.rule}`, padding: compact ? '12px 0' : '14px 0' }}>
            <div style={{ flex: '1 1 auto', minWidth: 0, maxWidth: 620 }}>
              <div style={{ fontFamily: cvStyles.display, fontSize: compact ? 18 : 21, lineHeight: 1.2 }}>{r.label}</div>
              <div style={{ fontFamily: cvStyles.body, fontSize: compact ? 13 : 14, lineHeight: 1.5, color: cvStyles.ink70, marginTop: 3, textWrap: 'pretty' }}>{r.body}</div>
            </div>
            <div style={{ flex: '0 0 auto', textAlign: 'right' }}>
              <div style={{ fontFamily: cvStyles.display, fontSize: r.vs ? (compact ? 28 : 34) : 15, lineHeight: 1, color: r.vs ? cvStyles.ink : cvStyles.ink70 }}>{r.value}{r.vs ? '%' : ''}</div>
              {r.vs && <div style={{ fontFamily: cvStyles.body, fontSize: 12.5, color: cvStyles.ink70, marginTop: 4, whiteSpace: 'nowrap' }}>{r.vs}</div>}
            </div>
          </div>
        );
      })}
      <div style={{ borderTop: `1px solid ${cvStyles.rule}` }} />
    </div>
  );
}
window.CoverWhatIf = CoverWhatIf;

// V20.5: each person's health costs on Results, so a cost that differs between two people, or changes with the years, is seen.
// Only for a plan with a cost for each person. One builder for both layouts.
function cvHealthRows(params) {
  var ME = window.MockEngine;
  if (!params.healthEach || !ME.healthCosts) return [];
  var c = ME.healthCosts(params);
  return [c.you, c.partner].filter(Boolean).map(function (side, i) {
    var list = [];
    [side.before, side.after].forEach(function (part, from65) { if (part) part.phases.forEach(function (f, n) {
      list.push({ label: from65 && n === part.phases.length - 1 ? 'From ' + f.from : f.to - f.from === 1 ? 'At ' + f.from : f.from + ' to ' + f.to, amount: f.amount, early: !from65 }); }); });
    var late = side.after.phases.some(function (f) { return f.kind === 'spouse65early'; });
    return { who: i ? 'Your partner' : 'You', list: list, late: late };
  }).filter(function (x) { return x.list.length; });
}
window.cvHealthRows = cvHealthRows;
function CoverHealthCosts({ params, compact, onFill }) {
  var people = cvHealthRows(params);
  if (!people.length) return null;
  var max = Math.max.apply(null, people.reduce(function (t, x) { return t.concat(x.list.map(function (r) { return r.amount; })); }, [1]));
  return (
    <div style={compact ? { marginBottom: 26 } : { marginTop: 34 }}>
      <div style={{ ...cvKicker, marginBottom: compact ? 8 : 10 }}>Your health costs</div>
      <div style={{ fontFamily: cvStyles.body, fontSize: compact ? 13 : 14, lineHeight: 1.5, color: cvStyles.ink70, marginBottom: 10 }}>A year{people.length > 1 ? ', for each of you' : ''}, in today&rsquo;s dollars, at the age shown. The score already counts them.</div>
      <div style={compact || people.length < 2 ? {} : { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0 48px' }}>
        {people.map(function (x) { return (
          <div key={x.who} style={{ marginBottom: 12 }}>
            {people.length > 1 && <div style={{ fontFamily: cvStyles.display, fontSize: compact ? 18 : 20, marginBottom: 2 }}>{x.who}</div>}
            {x.list.map(function (r) { return (
              <div key={r.label} style={{ display: 'flex', alignItems: 'center', gap: 12, fontFamily: cvStyles.body, fontSize: compact ? 13 : 14, minHeight: 28, color: cvStyles.ink }}>
                <span style={{ flex: '0 0 76px' }}>{r.label}</span>
                <span aria-hidden="true" style={{ flex: '1 1 0', minWidth: 0, height: 10 }}><span style={{ display: 'block', height: 10, width: Math.max(1, Math.round(r.amount / max * 100)) + '%', background: r.early ? cvStyles.amber : cvStyles.sage }} /></span>
                <span style={{ flex: '0 0 64px', textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>{window.MockEngine.formatCurrency(r.amount)}</span>
              </div>); })}
          </div>); })}
      </div>
      {cvHealthNotes(params).map(function (t) { return <div key={t} style={{ fontFamily: cvStyles.body, fontSize: compact ? 13 : 14, lineHeight: 1.5, color: cvStyles.ink70, marginTop: 4, maxWidth: 680 }}>{t}</div>; })}
      <button type="button" onClick={function () { cvGoHealth(onFill); }} style={{ fontFamily: cvStyles.body, fontSize: compact ? 13 : 14, minHeight: 44, padding: 0, border: 'none', background: 'transparent', color: cvStyles.ink, cursor: 'pointer', textDecoration: 'underline', textUnderlineOffset: 3 }}>Change these</button>
    </div>
  );
}
// Under the bars: what a reader would otherwise get wrong.
function cvHealthNotes(params) {
  var ME = window.MockEngine, c = ME.healthCosts(params), out = [], inc = params.healthIncome;
  cvHealthRows(params).forEach(function (x) { if (x.late) out.push((x.who === 'You' ? 'Your' : 'Your partner\u2019s') + ' cost stays higher until ' + (x.who === 'You' ? 'your partner turns' : 'you turn') + ' 65, because the teacher\u2019s age sets the price.'); });
  if (c.buying.length && inc !== null && inc <= ME.healthHelpLimit(params) && inc >= ME.HEALTH.poverty[params.hasPartner ? 1 : 0])
    out.push('This counts help with the premium, at the income you entered (' + ME.formatCurrency(inc) + ' a year). Over ' + ME.formatCurrency(ME.healthHelpLimit(params)) + ', all of it goes away.');
  else if (c.buying.length) out.push('Buying a plan is counted at its full price. There can be help at incomes up to ' + ME.formatCurrency(ME.healthHelpLimit(params)) + ' a year. You can count it ' + ((window.CompassIO || {})._short ? 'with the details under your score.' : 'under Spending.'));
  return out;
}
window.cvHealthNotes = cvHealthNotes;
window.CoverHealthCosts = CoverHealthCosts;
// The note at the top of Results while nobody has said who covers someone before 65. The full price is counted, so the score
// errs low, and the note says so. Never blocks anything.
function cvHealthOpenText(params) {
  if (!params.healthEach || !window.MockEngine.healthCosts) return null;
  var c = window.MockEngine.healthCosts(params), who = c.open.concat(c.unsure);
  if (!who.length) return null;
  var both = who.length === 2, you = who.indexOf(0) !== -1, name = both ? 'both of you' : you ? 'you' : 'your partner';
  return { kicker: c.open.length ? 'One question is still open' : 'You\u2019re not sure about coverage before 65', button: c.open.length ? 'Answer it' : 'Change my answer',
    text: 'Whose plan will cover ' + (both ? 'you both' : name) + ' until Medicare starts at 65? For now this score counts the full price of buying a plan for ' + name + '. Most other plans cost less, so the score may be higher once you know.' +
      (c.open.length ? '' : ' To find out, ask the employer whether the plan can go on after work stops. If it can\u2019t, most people buy one at HealthCare.gov.') + ' If you do buy one, there can be help with the price at incomes up to ' + window.MockEngine.formatCurrency(window.MockEngine.healthHelpLimit(params)) + ' a year.' };
}
window.cvHealthOpenText = cvHealthOpenText;
// Try Changes: an earlier age brings in the price of buying a plan, and the score alone wouldn't say why it fell so far.
function cvHealthTryText(draft, kept) {
  if (!draft.healthEach && window.PlanRefresh && window.PlanRefresh.openConflicts(draft, kept).some(function (x) { return x.id === 'healthOld'; }))
    return 'Counts the ' + window.MockEngine.formatCurrency(draft.healthcare) + ' a year already in your plan for health costs before 65, for each person. The real cost can be under $1,000 or close to $20,000. You can say who covers you under ' + ((window.CompassIO || {})._short ? 'Health costs' : 'Spending') + '.';
  if (!cvHealthOpenText(draft)) return null;
  var ME = window.MockEngine, c = ME.healthCosts(draft), i = c.open.concat(c.unsure)[0], cost = (i ? c.partner : c.you).before;
  return 'Counts about ' + ME.formatCurrency(Math.round(cost.average / 100) * 100) + ' a year' + (c.open.concat(c.unsure).length > 1 ? ' for each of you' : i ? ' for your partner' : '') + ' for health insurance and care until 65, the full price. You can say who covers you under ' + ((window.CompassIO || {})._short ? 'Health costs' : 'Spending') + '.';
}
window.cvHealthTryText = cvHealthTryText;
function cvGoHealth(onFill, box, reask) {
  try { sessionStorage.setItem('compassChapter', '3'); sessionStorage.setItem('compassFocusBox', box || 'healthAsk'); if (reask) sessionStorage.setItem('compassHealthReask', '1'); } catch (e) {}
  if (onFill) onFill(); else if (window._coverNav) window._coverNav('quiz');
}
function CoverHealthOpenNote({ params, compact, onFill }) {
  var t = cvHealthOpenText(params);
  if (!t) return null;
  return <CvTopNote compact={compact} kicker={t.kicker}>{t.text}<div style={{ marginTop: 10 }}><button type="button" onClick={function () { cvGoHealth(onFill, null, t.button !== 'Answer it'); }} style={cvNoteBtn(true)}>{t.button}</button></div></CvTopNote>;
}
window.CoverHealthOpenNote = CoverHealthOpenNote;
// Help with the premium is counted at the income someone typed. The plan's own withdrawals can say otherwise, and then the score is
// too high (real-engine.js healthHelpPlan).
function cvHelpNote(results) {
  var ME = window.MockEngine, p = results && results.params, plan = results && results.helpPlan;
  if (!p || !plan || !ME.healthHelpLimit) return null;
  var usd = ME.formatCurrency, limit = usd(ME.healthHelpLimit(p)), all = plan.over === plan.years, most = plan.over * 2 > plan.years;
  if (!plan.over && plan.typical <= p.healthIncome * 1.1) return null;
  return { kicker: most ? 'This score counts help you may not get' : 'This score may count too much help',
    text: 'You entered an income of ' + usd(p.healthIncome) + ' a year for help with the health premium. ' +
      (most || !plan.over ? 'But in a typical year of buying a plan, yours makes about ' + usd(plan.typical) + ' of taxable income, counting pay, pensions, withdrawals and gains. ' : '') +
      (all ? 'Help ends above ' + limit + ', so the score is likely too high.'
        : plan.over ? (most ? 'It' : 'But your plan') + ' goes over the ' + limit + ' limit in ' + plan.over + ' of those ' + plan.years + ' years, when there would be no help, so the score is likely too high.'
        : 'The help would be smaller, so the score is likely too high.') };
}
window.cvHelpNote = cvHelpNote;
function CoverHelpNote({ results, compact, onFill }) {
  var t = cvHelpNote(results);
  return t ? <CvTopNote compact={compact} kicker={t.kicker}>{t.text}<div style={{ marginTop: 10 }}><button type="button" onClick={function () { cvGoHealth(onFill, 'healthHelp'); }} style={cvNoteBtn(true)}>Change the income</button></div></CvTopNote> : null;
}
window.CoverHelpNote = CoverHelpNote;

// V20.3: the note at the top of Results while a new plan still holds example numbers, and the one-time note on
// what this release changed for a plan saved before it. Both read the shell's shared state (CvPlan).
function CvTopNote({ kicker, compact, children, above }) {
  return (
    <div role="note" data-note="" style={{ borderLeft: `3px solid ${cvStyles.clay}`, background: cvStyles.paperWarm, padding: compact ? '12px 14px' : '14px 18px',
      position: 'relative', zIndex: 1,          // V20.7: the big score below is taller than its own line, and took the taps meant for a note above it
      textAlign: 'left', margin: compact ? '0 0 14px' : above ? '0 auto 26px' : '20px auto 0', maxWidth: compact ? 'none' : 520,
      fontFamily: cvStyles.body, fontSize: compact ? 13 : 14, lineHeight: 1.55, color: cvStyles.ink }}>
      <div style={{ fontSize: 13, color: cvStyles.clay, fontWeight: 600, marginBottom: 4 }}>{kicker}</div>
      {children}
    </div>
  );
}
const cvNoteBtn = (filled) => ({ minHeight: 44, padding: '0 14px', cursor: 'pointer', border: `1px solid ${cvStyles.ink}`, fontFamily: cvStyles.body,
  fontSize: 13, fontWeight: 600, background: filled ? cvStyles.ink : 'transparent', color: filled ? cvStyles.paper : cvStyles.ink });
function cvExamplesText(left) {
  var shown = left.slice(0, 5).map(function (e) { return e.label + ' (' + e.value + ')'; });
  if (left.length > 5) shown.push((left.length - 5) + ' more');
  return 'This score still uses our example for ' + (shown.length > 1 ? shown.slice(0, -1).join(', ') + ' and ' + shown[shown.length - 1] : shown[0]) + '.';
}
window.cvExamplesText = cvExamplesText;
// The verdict sentence, held back while the score still leans on examples ("You can likely retire as planned").
// V20.10: two = a couple's two scores. With both, the sentence speaks for both (TwoScores.blurb).
// Does this plan show a couple's two scores? For the lines that are about the first one only.
function cvPair(p) { return !!(window.useTwoScores && window.TwoScores && window.TwoScores.applies(p)); }
window.cvPair = cvPair;
function cvBlurb(plan, results, two) {
  if (plan && !plan.isSample && plan.left.length && plan.left.every(function (e) { return e.key.slice(0, 2) === 'q:'; })) return 'There\u2019s still something to answer, so don\u2019t lean on the score yet.';   // V20.7
  return plan && plan.left.length && !plan.isSample ? 'Part of this plan is still our example, so don\u2019t lean on ' + (two && two.on ? 'either' : 'the') + ' score yet.' : two && two.on ? window.TwoScores.blurb(two.first, two.second, results.verdictBlurb) : results.verdictBlurb;
}
window.cvBlurb = cvBlurb;
// Under "To your age" for pension-type income that lasts to the end: a longer plan carries it on.
function cvLifelongHint(p) {
  var end = window.MockEngine.planEndAge(p);
  return window.MockEngine.lifelongIncome(p, false) && end > p.endAge ? 'Counted for life: it goes on to the end of the plan, when you\u2019re ' + end + '.' : null;
}
window.cvLifelongHint = cvLifelongHint;
// V20.7: the short path's open yes-or-no questions aren't numbers, so they're named on their own, every one of them.
function cvOpenText(open) {
  var w = open.map(function (e) { return e.label; });
  return 'You haven\u2019t said ' + (w.length > 1 ? w.slice(0, -1).join(', ') + ' or ' + w[w.length - 1] : w[0]) + ', so ' + (w.length > 2 ? 'none of them is counted.' : w.length > 1 ? 'neither is counted.' : 'none is counted.');
}
window.cvOpenText = cvOpenText;
// The opening screen's line about an unfinished plan: numbers that are still ours, and questions nobody answered.
function cvLeftText(left) {
  var nums = left.filter(function (e) { return e.key.slice(0, 2) !== 'q:'; }), open = left.filter(function (e) { return e.key.slice(0, 2) === 'q:'; });
  var a = !nums.length ? '' : nums.length === 1 ? 'One number is still our example: ' + nums[0].label + '.' : nums.length + ' numbers are still our examples' + (nums.length < 4 ? ': ' + nums.map(function (e) { return e.label; }).join(', ') + '.' : '.');
  var b = !open.length ? '' : nums.length > 3 ? (open.length === 1 ? 'One question isn\u2019t answered.' : open.length + ' questions aren\u2019t answered.') : cvOpenText(open);
  return [a, b].filter(Boolean).join(' ');
}
window.cvLeftText = cvLeftText;
// `above` = the copy over the score, for a new plan that still leans on our numbers: a big score from an example comes with its warning first.
function CoverExamplesNote({ compact, onFill, above }) {
  const plan = React.useContext(window.CvPlan), all = plan ? plan.left : [], left = all.filter(e => e.key.slice(0, 2) !== 'q:'), open = all.filter(e => e.key.slice(0, 2) === 'q:');
  if (!all.length || plan.isSample || !!above !== !!(plan.short && left.length)) return null;
  const fill = () => {
    window.cvAimAtExample(all);
    if (onFill) onFill(); else if (window._coverNav) window._coverNav('quiz');
  };
  return (
    <CvTopNote compact={compact} above={above} kicker={!left.length ? (open.length === 1 ? 'One question isn\u2019t answered yet' : open.length + ' questions aren\u2019t answered yet')
      : (above ? 'Not your score yet: ' : '') + (left.length === 1 ? (above ? 'one number isn\u2019t yours' : 'One number isn\u2019t yours yet') : left.length + (above ? ' numbers aren\u2019t yours' : ' numbers aren\u2019t yours yet'))}>
      {left.length > 0 && cvExamplesText(left)}{open.length > 0 && (left.length ? ' ' : '') + cvOpenText(open)}
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 10 }}>
        <button type="button" onClick={fill} style={cvNoteBtn(true)}>{left.length ? 'Enter mine' : open.length === 1 ? 'Answer it' : 'Answer them'}</button>
        {left.length ? <button type="button" onClick={() => { window.cvFocus(document.querySelector('[data-score]')); plan.confirmAll(); }} style={cvNoteBtn(false)}>{left.length === 1 ? 'It\u2019s right for me' : 'They\u2019re right for me'}</button>
          : <button type="button" onClick={() => { window.cvFocus(document.querySelector('[data-score]')); plan.mark(open.map(e => e.key), []); }} style={cvNoteBtn(false)}>{open.length === 1 ? 'The answer is no' : 'No to all of them'}</button>}
      </div>
    </CvTopNote>
  );
}
window.CoverExamplesNote = CoverExamplesNote;
function CoverChangedNote({ params, setParams, compact }) {
  const plan = React.useContext(window.CvPlan);
  const items = plan ? plan.changed.map(id => ({ id: id, text: window.PlanRefresh.changeText(id, params, window.MockEngine) })).filter(x => x.text) : [];
  if (!items.length) return null;
  // The note says what the button did and offers the way back; it used to vanish while the score fell.
  const cover = (on, e) => { window.cvFocus(e.currentTarget.closest('[data-note]')); setParams(p => ({ ...p, coverPartner: on })); plan.swapChanged(on ? 'partner' : 'partnerOn', on ? 'partnerOn' : 'partner'); };
  return (
    <CvTopNote compact={compact} kicker={'New in this version of Compass'}>
      {items.map(x => (
        <div key={x.id} style={{ marginBottom: 8 }}>{x.text}
          {x.id === 'partner' && <button type="button" onClick={(e) => cover(true, e)} style={{ ...cvNoteBtn(true), display: 'block', marginTop: 6 }}>Cover my partner to {params.endAge}</button>}
          {x.id === 'partnerOn' && <button type="button" onClick={(e) => cover(false, e)} style={{ ...cvNoteBtn(false), display: 'block', marginTop: 6 }}>Undo</button>}
        </div>
      ))}
      <button type="button" onClick={() => { window.cvFocus(document.querySelector('[data-score]')); plan.dismissChanged(); }} style={cvNoteBtn(!items.some(x => x.id === 'partner'))}>Got it</button>
    </CvTopNote>
  );
}
window.CoverChangedNote = CoverChangedNote;

// V19.13 (UX-FIX-PLAN Release 2, item 2a): the >=1-point rule. A move only "counts" as
// improving your odds if its measured delta clears a full point — a card reading "+0" can be
// hiding a real but sub-point delta (e.g. +0.4), and "must buy a whole point" is the honest
// bar. This is the SINGLE source every surface that lists moves reads from (Results cards, the
// Cover teaser, Try Changes suggested-move buttons, the Try Changes comparison bars, and the
// mobile Results cards) so none of them can ever disagree about which moves qualify.
function cvQualifyingMoves(moves) {
  return (moves || []).filter(function (m) { return m.delta >= 1; })
    .sort(function (a, b) { return b.delta - a.delta; });
}
window.cvQualifyingMoves = cvQualifyingMoves;

var CV_MOVE_WORDS = { 1: 'One move', 2: 'Two moves', 3: 'Three moves' };
var CV_MOVE_VERB = { 1: 'buys', 2: 'buy', 3: 'buy' };
// "Three moves that buy better odds" / "One move that buys better odds" — the same sentence
// used as the desktop Cover teaser title and the mobile Results section heading, so the two
// layouts never disagree on wording (same discipline as cvChanceLabel/cvDangerLine).
function cvMovesTeaserTitle(count) {
  var words = CV_MOVE_WORDS[count] || (count + ' moves');
  var verb = CV_MOVE_VERB[count] || 'buy';
  return words + ' that ' + verb + ' better odds';
}
window.cvMovesTeaserTitle = cvMovesTeaserTitle;

// V20.2: what to say when NO move adds a full point. "You're already at the top of the range" was written
// for plans near 100, but it also greeted a plan scoring 0 that nothing could rescue. The words now depend on
// the score. Shared by the Results cards, the phone cards and the Try Changes bars.
function cvNoMoves(rate) {
  if (rate >= 95) return { kicker: 'Already at the Top', message: CV_NO_MOVES_MESSAGE };
  if (rate >= 90) return { kicker: 'No Move Adds a Point', message: 'No move we test adds a full point, but your plan is already on track.' };
  return { kicker: 'No Single Move Is Enough', message: 'None of the moves we test adds a full point on its own. This plan needs a bigger change, or several changes together. Start with the largest numbers: when you retire, what you spend, and what you\u2019ve saved.' };
}
window.cvNoMoves = cvNoMoves;

// Small-caps kicker above the desktop "ranked" card list — same count, label-style casing.
function cvMovesRankedKicker(count, rate) {
  if (count === 0) return cvNoMoves(rate).kicker;
  var n = { 1: 'One Move', 2: 'Two Moves', 3: 'Three Moves' }[count] || (count + ' Moves');
  return n + ', Ranked';
}
window.cvMovesRankedKicker = cvMovesRankedKicker;

// V19.13 (2a): the message for a plan at the ceiling. Decided with
// Cris 2026-07-10: keep it plain, no pointer to Safe-to-spend. V20.2: only for scores of 95+ (cvNoMoves).
var CV_NO_MOVES_MESSAGE = 'No move we test improves your odds — you’re already at the top of the range.';
window.CV_NO_MOVES_MESSAGE = CV_NO_MOVES_MESSAGE;

// V19.13 (2a): shown wherever per-move deltas appear alongside a combined "all together"
// figure, so a 98–99 reading (say +1/+2/+1 that can't sum past 100) doesn't look like
// broken math.
var CV_OVERLAP_FOOTNOTE = 'Moves overlap — together they can’t push past 100.';
window.CV_OVERLAP_FOOTNOTE = CV_OVERLAP_FOOTNOTE;

function cvVerdictColor(v) {
  return v === 'green' ? cvStyles.sage : v === 'yellow' ? cvStyles.amber
    : v === 'orange' ? cvStyles.rust : cvStyles.clay;
}
// Theme object handed to the shared charts + ui helpers.
function cvTheme(accent) { return { ...cvStyles, accent: accent || cvStyles.ink }; }
window.cvTheme = cvTheme;

// ============================================================================
// CompassIO — file Save / Load (V18.2). Pure-validate path merges over the
// engine DEFAULTS using only known keys, so a foreign or partial file can
// never feed unknown/garbage fields into the engine.
// ============================================================================
window.CompassIO = {
  SCHEMA: 'compass-retirement-plan',
  // V19.20 (F8): savedAt is when the plan's numbers were last EDITED (the stored stamp, or
  // null if nobody knows); exportedAt is when this file was made. Before V19.20 savedAt was the
  // save time, so save → load — the advertised way to move devices — reset the clock to today.
  // V20.4: `editedNow` is for changes still being tried (Try Changes): the file's numbers are from today, not the stored date.
  buildPlanJSON: function (params, editedNow) {
    var stored = null;
    try { stored = editedNow ? new Date().toISOString() : localStorage.getItem('compassParamsSavedAt'); } catch (e) {}
    var st = window.PlanRefresh.fileStamps(stored, new Date().toISOString());
    return JSON.stringify({
      schema: this.SCHEMA, version: '20.13',   // V20.0: keep in step with <title> (tests/v20-data-safety.test.js)
      savedAt: st.savedAt, exportedAt: st.exportedAt,
      // V20.3: boxes that still hold Compass's example, so a plan begun on a phone isn't taken as finished on a computer.
      examples: this._examples && this._examples.length ? this._examples : undefined,
      params: params || {}
    }, null, 2);
  },
  savePlan: function (params, editedNow) {
    try {
      var blob = new Blob([this.buildPlanJSON(params, editedNow)], { type: 'application/json' });
      var url = URL.createObjectURL(blob);
      var d = new Date();
      var stamp = d.getFullYear() + '-' +
        String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
      var a = document.createElement('a');
      a.href = url; a.download = 'compass-plan-' + (editedNow ? 'with-changes-' : '') + stamp + '.json';
      document.body.appendChild(a); a.click(); document.body.removeChild(a);
      setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
      cvRememberFile(params, editedNow);   // V20.2: every Save button, not only the one on Results
      return { ok: true };
    } catch (e) { return { ok: false, error: 'Could not save: ' + e }; }
  },
  parsePlan: function (text) {
    var ME = window.MockEngine || {};
    var DEF = ME.DEFAULTS || {};
    var obj;
    try { obj = JSON.parse(text); }
    catch (e) { return { ok: false, error: 'That file isn’t valid JSON.' }; }
    var raw = (obj && obj.params && typeof obj.params === 'object') ? obj.params : obj;
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
      return { ok: false, error: 'That doesn’t look like a Compass plan file.' };
    }
    var keys = Object.keys(DEF), hit = 0;
    for (var i = 0; i < keys.length; i++) if (raw[keys[i]] !== undefined) hit++;
    if (hit === 0) return { ok: false, error: 'No recognizable plan settings in that file.' };
    // V20.0 (S7): an incomplete file is refused; one with gaps or adjusted values is previewed first.
    var check = window.PlanRefresh.checkPlanFile(raw, DEF);
    if (!check.ok) return { ok: false, error: check.error };
    // Validate + clamp through the engine's normalizer (V18.10+) so an out-of-range or
    // wrong-typed file can never reach the simulation; missing fields fall back to DEFAULTS.
    var norm = ME.normalizeParams ? ME.normalizeParams(raw)
      : { params: Object.assign({}, DEF, raw), changed: false };
    var res = { ok: true, params: norm.params };
    if (norm.changed) res.note = 'Plan loaded. Some values were out of range and were adjusted to safe limits.';
    if (check.missing.length || norm.changed) res.preview = { missing: check.missing, adjusted: norm.notes || [] };
    // V19.19: hand the file's own savedAt to the app shell so loading a 2025 plan does NOT
    // reset the staleness clock to today. The numbers in that file are as old as the file;
    // the Welcome screen should still say so. Set here rather than threaded through props
    // because BOTH load paths (Welcome's pickPlanFile and CoverSaveLoad's mid-session load)
    // run through parsePlan, so this is the one place that covers both.
    // Only set on the ok path — a rejected file must not leave a stale value behind for the
    // next unrelated edit to consume.
    // V19.20 (F8): only a file that also carries exportedAt (V19.20+) has a real edit date in
    // savedAt; anything else hands over UNKNOWN_STAMP, which clears the clock to "we don't know".
    // V20.0 (S7): these hand-offs now happen only when the load is actually COMMITTED (after the
    // preview's "Load it", or straight away when no preview is needed) -- a cancelled load must
    // leave the current plan and its records exactly as they were.
    var self = this;
    res.commit = function () {
      self._pendingSavedAt = window.PlanRefresh.fileEditStamp(obj);
      self._pendingChanged = window.PlanRefresh.whatChanged(raw, ME);   // V20.3: a file from before it
      self._pendingTouched = window.PlanRefresh.touchedFromFile(obj.examples, norm.params, DEF);
      // V19.20 (F1, F6): tells the app shell's setParams boundary that the next write is a
      // DIFFERENT plan, so the old plan's retirement-age record and wizard position are dropped.
      self._justLoaded = true;
      cvRememberFile(norm.params);   // V20.2: every Load button
    };
    return res;
  },
  // V20.4: would loading this replace a plan of the person's own? The app shell keeps _current and _own up to date
  // (index.html). The same plan again, or the untouched sample, needs no question.
  replacesPlan: function (next) { return !!this._own && JSON.stringify(this._current) !== JSON.stringify(next); },
  // `draft`: the plan with the changes being tried (Try Changes), or null.
  pickPlanFile: function (onResult, draft) {
    try {
      var self = this;
      self._opener = document.activeElement;            // V20.4: where the keyboard goes back to
      var input = document.createElement('input');
      input.type = 'file'; input.accept = 'application/json,.json';
      // V20.4: on the page and held on to. Loose, the browser could throw it away, and now and then Load did nothing.
      if (self._input) self._input.remove();
      self._input = input; input.style.display = 'none'; document.body.appendChild(input);
      input.onchange = function (e) {
        var f = e.target.files && e.target.files[0];
        if (!f) { onResult({ ok: false, error: 'No file selected.' }); return; }
        var reader = new FileReader();
        reader.onload = function () {
          var res = self.parsePlan(String(reader.result));
          if (!res.ok) { onResult(res); return; }
          // V20.0 (S7): gaps or adjusted values -> show what will change and ask first.
          // V20.4: and always ask before a plan of the person's own is replaced. It used to go without a word.
          var replaces = self.replacesPlan(res.params);
          if ((res.preview || replaces || draft) && typeof window.dispatchEvent === 'function' && typeof CustomEvent === 'function') {
            window.dispatchEvent(new CustomEvent('compass-load-preview', { detail: {
              preview: Object.assign({ missing: [], adjusted: [] }, res.preview, { replaces: replaces, draft: draft || null }),
              confirm: function () { res.commit(); onResult(res); },
              cancel: function () { onResult({ ok: false, cancelled: true, error: 'Load cancelled. Your current plan is unchanged.' }); }
            } }));
            return;
          }
          res.commit(); onResult(res);
        };
        reader.onerror = function () { onResult({ ok: false, error: 'Could not read that file.' }); };
        reader.readAsText(f);
      };
      input.click();
    } catch (e) { onResult({ ok: false, error: 'Could not open the file picker.' }); }
  }
};

// V20.0 (S7): the load preview, mounted once at the app root. Lists what a file leaves out (filled
// with Compass's sample values) and what was adjusted, and asks before anything is replaced.
var CV_PLAN_LABELS = { hasPartner: 'whether you have a partner', spouseAge: 'partner’s age', spouseRetireAge: 'partner’s retirement age',
  endAge: 'plan end age', coverPartner: 'whether the plan covers a younger partner', userPreTax: 'your pre-tax savings', userRoth: 'your Roth savings', spousePreTax: 'partner’s pre-tax savings',
  spouseRoth: 'partner’s Roth savings', taxable: 'taxable savings', salary: 'your salary', spouseSalary: 'partner’s salary',
  savingsRate: 'your savings rate', spouseSavingsRate: 'partner’s savings rate', ssBenefit: 'your Social Security',
  spouseSS: 'partner’s Social Security', ssClaimAge: 'your Social Security age', spouseClaimAge: 'partner’s Social Security age',
  pension: 'your pension', spousePension: 'partner’s pension', healthcare: 'health costs before 65', healthcare65: 'health costs after 65', healthPlan: 'who covers you before 65', spouseHealthPlan: 'who covers your partner before 65',
  inflation: 'inflation', stockReturn: 'stock returns', bondReturn: 'bond returns', mortgagePayment: 'house payment', propertyTax: 'property tax' };
function cvLoadPreviewText(preview) {
  var miss = (preview.missing || []).map(function (k) { return CV_PLAN_LABELS[k] || null; }).filter(Boolean);
  var otherMissing = (preview.missing || []).length - miss.length;
  var lines = [];
  if ((preview.missing || []).length) {
    lines.push('This file leaves out ' + (miss.length ? miss.slice(0, 8).join(', ') : 'some settings') +
      (miss.length > 8 || otherMissing > 0 ? ' and ' + (Math.max(0, miss.length - 8) + otherMissing) + ' other settings' : '') +
      '. Compass would fill those with its sample values, which are not yours.');
  }
  if ((preview.adjusted || []).length) lines.push('Some values were outside Compass’s limits and would be adjusted.');
  if (preview.replaces !== false) lines.push('Loading replaces the plan in this browser' + (preview.draft ? ' and clears the changes you\u2019re trying' : '') + '. ' + (preview.draft ? 'Want to keep either one? Save it to a file first.' : 'Want to keep yours? Save it to a file first.'));
  else if (preview.draft) lines.push('Loading clears the changes you\u2019re trying on this screen.');
  return lines;
}
window.cvLoadPreviewText = cvLoadPreviewText;
function PlanLoadPreview() {
  const [req, setReq] = React.useState(null);
  React.useEffect(() => {
    const on = (e) => setReq(e.detail);
    window.addEventListener('compass-load-preview', on);
    return () => window.removeEventListener('compass-load-preview', on);
  }, []);
  // V20.4: people now meet this on every load, so the keyboard starts on the safe answer and Escape means the same.
  const keepRef = React.useRef(null);
  const [saved, setSaved] = React.useState('');
  // Everything outside the box waits: Tab goes round inside it and Escape works wherever the focus is.
  const boxRef = React.useRef(null);
  React.useEffect(() => {
    if (!req) return undefined;
    const back = window.CompassIO._opener;
    if (keepRef.current) keepRef.current.focus({ preventScroll: true });   // a tall box opens at its first line
    const onKey = (e) => {
      if (e.key === 'Escape') { e.preventDefault(); close(req.cancel); return; }
      if (e.key !== 'Tab' || !boxRef.current) return;
      const all = Array.from(boxRef.current.querySelectorAll('button')), at = all.indexOf(document.activeElement);
      const to = at === -1 ? 0 : (at + (e.shiftKey ? -1 : 1) + all.length) % all.length;
      e.preventDefault(); all[to].focus();
    };
    document.addEventListener('keydown', onKey, true);
    return () => {
      document.removeEventListener('keydown', onKey, true);
      if (back && back.isConnected && back.focus) back.focus({ preventScroll: true });
    };
  }, [req]);
  if (!req) return null;
  const close = (fn) => { setReq(null); setSaved(''); fn(); };
  // The opening screen has no Save button, so the way to keep the current plan is right here.
  // With changes being tried there are two things to lose, so each has its own button and its own file name.
  const keep = (plan, tried) => { const r = window.CompassIO.savePlan(plan, tried); setSaved(!r.ok ? (r.error || 'Could not save.')
    : tried ? 'Your plan with the changes is in your downloads.' : 'Your current plan is in your downloads.'); };
  const draft = req.preview.draft;
  const gaps = req.preview.missing.length > 0 || req.preview.adjusted.length > 0;
  const title = gaps ? 'Check this file before loading' : req.preview.replaces ? 'Replace your current plan?' : 'Clear your changes?';
  const btn = (primary) => ({ minHeight: 44, padding: '10px 18px', cursor: 'pointer', fontFamily: cvStyles.body, fontSize: 12,
    letterSpacing: '0.1em', textTransform: 'uppercase', fontWeight: 600, border: `1px solid ${cvStyles.ink}`,
    background: primary ? cvStyles.ink : 'transparent', color: primary ? cvStyles.paper : cvStyles.ink });
  return (
    <div role="dialog" aria-modal="true" aria-label={title} style={{ position: 'fixed', inset: 0, zIndex: 1000,
      background: 'rgba(26,24,21,0.45)', display: 'flex', overflowY: 'auto', padding: 16 }}>
      {/* margin auto, not centering: a box taller than the screen stays reachable by scrolling. */}
      <div ref={boxRef} style={{ background: cvStyles.paper, margin: 'auto', maxWidth: 460, width: '100%', padding: '22px 22px 18px', boxSizing: 'border-box',
        borderLeft: `3px solid ${cvStyles.clay}` }}>
        <div style={{ fontFamily: cvStyles.body, fontSize: 11, letterSpacing: '0.16em', textTransform: 'uppercase',
          color: cvStyles.clay, fontWeight: 600, marginBottom: 8 }}>{title}</div>
        {cvLoadPreviewText(req.preview).map((t, i) => (
          <p key={i} style={{ fontFamily: cvStyles.body, fontSize: 14, lineHeight: 1.55, color: cvStyles.ink, margin: '0 0 10px' }}>{t}</p>
        ))}
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 14 }}>
          <button ref={keepRef} onClick={() => close(req.cancel)} style={btn(true)}>Keep my current plan</button>
          {req.preview.replaces && <button onClick={() => keep(window.CompassIO._current)} style={btn(false)}>{draft ? 'Save my plan' : 'Save mine to a file'}</button>}
          {draft && <button onClick={() => keep(draft, true)} style={btn(false)}>{req.preview.replaces ? 'Save it with my changes' : 'Save my changes to a file'}</button>}
          <button onClick={() => close(req.confirm)} style={btn(false)}>{gaps ? 'Load it anyway' : 'Load the file'}</button>
        </div>
        <div role="status" style={{ fontFamily: cvStyles.body, fontSize: 13, fontWeight: 600, color: cvStyles.ink, marginTop: saved ? 10 : 0 }}>{saved}</div>
      </div>
    </div>
  );
}
window.PlanLoadPreview = PlanLoadPreview;

// Small shared Save/Load control row used on the cover + questionnaire.
function CoverSaveLoad({ params, setParams, align }) {
  const [msg, setMsg] = React.useState('');
  const link = { background: 'none', border: 'none', cursor: 'pointer', padding: 0,
    fontFamily: cvStyles.body, fontSize: 12, letterSpacing: '0.1em', textTransform: 'uppercase',
    color: cvStyles.ink70, textDecoration: 'underline', textUnderlineOffset: 3 };
  const save = () => { const r = window.CompassIO.savePlan(params); setMsg(r.ok ? 'Plan saved to your downloads.' : r.error); };
  const load = () => { setMsg(''); window.CompassIO.pickPlanFile(r => {
    if (r && r.ok) { setParams(r.params); setMsg(r.note || 'Plan loaded.'); } else { setMsg((r && r.error) || 'Could not load that file.'); }
  }); };
  return (
    <div style={{ textAlign: align || 'center' }}>
      <div style={{ display: 'flex', gap: 22, justifyContent: align === 'left' ? 'flex-start' : 'center', flexWrap: 'wrap' }}>
        <button onClick={save} style={link}>Save plan to a file ↓</button>
        <button onClick={load} style={link}>Load a saved plan ↑</button>
      </div>
      <div style={{ fontSize: 12, color: cvStyles.ink70, marginTop: 8 }}>
        {msg || 'Your plan auto-saves in this browser. Save to a file to keep a copy or move it between devices.'}
      </div>
    </div>
  );
}
window.CoverSaveLoad = CoverSaveLoad;

// Prominent Save/Load callout (V18.4) — sits at the TOP of the cover and the
// questionnaire so a returning user sees Load before re-entering anything.
function CoverSaveLoadCallout({ params, setParams, prompt, primary, compact }) {
  const [msg, setMsg] = React.useState(null); // { text, ok }
  const save = () => { const r = window.CompassIO.savePlan(params); setMsg({ text: r.ok ? 'Saved to your downloads.' : (r.error || 'Could not save.'), ok: r.ok }); };
  const load = () => { setMsg(null); window.CompassIO.pickPlanFile(r => {
    if (r && r.ok) { setParams(r.params); setMsg({ text: r.note || 'Plan loaded.', ok: true }); }
    else { setMsg({ text: (r && r.error) || 'Could not load that file.', ok: false }); }
  }); };
  const loadPrimary = primary !== 'save';
  const btn = (filled) => ({ padding: compact ? '10px 16px' : '13px 22px', cursor: 'pointer',
    border: `1px solid ${cvStyles.ink}`, background: filled ? cvStyles.ink : 'transparent',
    color: filled ? cvStyles.paper : cvStyles.ink, fontFamily: cvStyles.body, fontSize: 11.5,
    letterSpacing: '0.12em', textTransform: 'uppercase', fontWeight: 600, whiteSpace: 'nowrap' });
  return (
    <div style={{ border: `1px solid ${cvStyles.ink}`, background: cvStyles.paperWarm,
      padding: compact ? '12px 16px' : '16px 22px', display: 'flex', alignItems: 'center',
      justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
      <div style={{ flex: '1 1 240px', minWidth: 200 }}>
        <div style={{ ...cvKicker, marginBottom: 4 }}>Saved plan</div>
        <div style={{ fontFamily: cvStyles.display, fontSize: compact ? 16 : 18, lineHeight: 1.25,
          letterSpacing: '-0.01em' }}>{prompt}</div>
        {msg && <div style={{ fontSize: 11.5, color: msg.ok ? cvStyles.sageInk : cvStyles.clay, marginTop: 5, fontWeight: 600 }}>{msg.text}</div>}
      </div>
      {/* V20.0 (S8, audit UI finding): the row may shrink to the card's width so the two buttons
          wrap onto separate lines on narrow phones (was clipped at 320px). */}
      <div style={{ display: 'flex', gap: 10, flex: '0 1 auto', minWidth: 0, maxWidth: '100%', flexWrap: 'wrap' }}>
        <button onClick={load} style={btn(loadPrimary)}>Load a saved plan ↑</button>
        <button onClick={save} style={btn(!loadPrimary)}>Save plan ↓</button>
      </div>
    </div>
  );
}
window.CoverSaveLoadCallout = CoverSaveLoadCallout;

// RC1 (brief section 05): compact Save / Load for the Results masthead, replacing the large saved-plan
// box that interrupted reading. Same actions and feedback; a status line says whether the plan on
// screen differs from the last file saved or loaded in this browser session.
// V20.2: recorded inside CompassIO, so a save or load made anywhere counts. Only the Results buttons used to
// record it, so a plan just saved from the questions read "Changes not saved to a file".
var CV_FILE_KEY = 'compassLastFileJSON';   // sessionStorage: the params last saved to / loaded from a file
// V20.4: a file of changes being tried is remembered beside the plan's own, or Results would say the untouched plan isn't saved.
var CV_TRIED_KEY = 'compassLastTriedJSON';
function cvRememberFile(p, tried) { try { sessionStorage.setItem(tried ? CV_TRIED_KEY : CV_FILE_KEY, JSON.stringify(p)); } catch (e) {} }
function cvForgetFile() { try { sessionStorage.removeItem(CV_FILE_KEY); sessionStorage.removeItem(CV_TRIED_KEY); } catch (e) {} }
window.cvForgetFile = cvForgetFile;
// V20.3: `saveOk` is false when the browser refused the last save (full or blocked storage). It used to say
// "Auto-saved" regardless, while the stored plan stayed at the old numbers.
function cvFileStatus(params, saveOk) {
  var last = null, tried = null, now = JSON.stringify(params);
  try { last = sessionStorage.getItem(CV_FILE_KEY); tried = sessionStorage.getItem(CV_TRIED_KEY); } catch (e) {}
  var inFile = last === now || tried === now;
  if (saveOk === false && !inFile) return { text: 'Not saved in this browser. Tap Save to keep a file.', warn: true };
  if (last == null && !inFile) return { text: 'Auto-saved in this browser', warn: false };
  return inFile ? { text: 'Saved to a file', warn: false } : { text: 'Changes not saved to a file', warn: true };
}
window.cvFileStatus = cvFileStatus;
// V20.2: `saveOnly` is the version in the questionnaire's header (its first chapter has its own Load).
// V20.4: `draft` is the plan with the changes on screen (Try Changes), or null. Save keeps what is on screen. It used to
// write the old plan while the page showed the new score.
function CoverSaveCompact({ params: filed, setParams, compact, saveOnly, draft }) {
  const params = draft ? window.MockEngine.normalizeParams(draft).params : filed;
  const [note, setNote] = React.useState(null);
  // A message belongs to the plan it was about, so the next edit goes back to the live status.
  // V20.4: and to whether it was still being tried, or "your plan here is still the old one" would stay up after "Use this as my plan".
  const say = (text, ok, plan, trying) => setNote({ text: text, ok: ok, plan: JSON.stringify(plan), trying: !!trying });
  const msg = note && note.plan === JSON.stringify(params) && note.trying === !!draft ? note : null;
  const save = () => { const r = window.CompassIO.savePlan(params, !!draft); say(r.ok ? (draft ? 'Saved with these changes. Your plan here is still the old one.' : 'Saved to your downloads.') : (r.error || 'Could not save.'), r.ok, params, draft); };
  const load = () => { setNote(null); window.CompassIO.pickPlanFile(r => {
    if (r && r.ok) { setParams(r.params); say(r.note || 'Plan loaded.', true, r.params); }
    else say((r && r.error) || 'Could not load that file.', false, params, draft);
  }, draft ? params : null); };
  const plan = React.useContext(window.CvPlan);
  const st = draft ? { text: 'Trying changes. Save keeps them in a file.', warn: true } : cvFileStatus(params, plan ? plan.saveOk : true);
  const btn = (filled) => ({ minHeight: 44, padding: compact ? '0 12px' : '0 16px', cursor: 'pointer',
    border: `1px solid ${cvStyles.ink}`, background: filled ? cvStyles.ink : 'transparent', color: filled ? cvStyles.paper : cvStyles.ink,
    fontFamily: cvStyles.body, fontSize: 11.5, letterSpacing: '0.12em', textTransform: 'uppercase', fontWeight: 600, whiteSpace: 'nowrap' });
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: saveOnly ? 'nowrap' : 'wrap',
      justifyContent: compact && !saveOnly ? 'space-between' : 'flex-end', textAlign: saveOnly ? 'right' : 'left' }}>
      {/* The resting line ("Auto-saved in this browser") steps aside where the header is tight (index.html); a
          result or an unsaved-changes warning always shows. */}
      <span role="status" className={msg || st.warn || (compact && !saveOnly) ? undefined : (compact ? 'cv-quiet-phone' : 'cv-quiet')} style={{ fontFamily: cvStyles.body, fontSize: 12.5, color: msg ? (msg.ok ? cvStyles.sageInk : cvStyles.clay) : (st.warn ? cvStyles.clay : cvStyles.ink70),
        fontWeight: (msg || st.warn) ? 600 : 400, flex: compact && !saveOnly ? '1 1 140px' : '0 1 auto', maxWidth: compact ? 'none' : 190, lineHeight: 1.35 }}>{msg ? msg.text : st.text}</span>
      <span style={{ display: 'flex', gap: 8 }}>
        {!saveOnly && <button type="button" onClick={load} style={btn(false)}>Load ↑</button>}
        <button type="button" onClick={save} style={btn(!saveOnly)}>Save ↓</button>
      </span>
    </div>
  );
}
window.CoverSaveCompact = CoverSaveCompact;

// RC1 (F3e): desktop link from the unpaid-year sentence to that exact row of the year table. Shown
// only when the sentence's figure comes from the table's own steady projection (results.firstShortfall).
function CoverShortfallLink({ results }) {
  var f = results && results.firstShortfall;
  if (!f || !window._coverNav) return null;
  var go = () => { window.__cvYearFocus = { view: f.view, age: f.age }; window._coverNav('chart'); };
  return (
    <button type="button" onClick={go} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '10px 0',
      minHeight: 44, fontFamily: cvStyles.body, fontSize: 14, fontWeight: 600, color: cvStyles.ink,
      textDecoration: 'underline', textUnderlineOffset: 3 }}>See it year by year →</button>
  );
}
window.CoverShortfallLink = CoverShortfallLink;

function CoverDesktop(props) {
  props = props || {}; const [localParams, setLocalParams] = React.useState(window.MockEngine.DEFAULTS); const params = props.params || localParams; const setParams = props.setParams || setLocalParams;
  const baseResults = React.useMemo(() => window.MockEngine.compute(params), [params]);
  const results = useResultsExtras(params, baseResults);   // V20.0 (S6)
  // V19.3: exact move deltas at the FULL path count, from the single computeMoves
  // source the Try Changes bars also read — the cards and the bars can never disagree.
  // The headline successRate is passed in so the base run isn't repeated.
  // V20.10: a couple sees two scores, and changes ranked by both (two-scores.jsx). computeMoves is for everyone else.
  const two = window.useTwoScores ? window.useTwoScores(params, window.cvFirstOf(baseResults), { all: true }) : null, pair = !!(two && two.on), listed = pair && two.second !== false;   // no second score: the list from before
  const did = window.ShortDidNote && <window.ShortDidNote params={params} setParams={setParams} results={results} two={pair ? two : null} />;      // V20.11: right under the scores it's about
  const moves = React.useMemo(() => (listed ? { moves: [] } : window.MockEngine.computeMoves(params, baseResults.successRate)), [params, baseResults, listed]);
  // V19.13 (Release 2a): >=1-point rule, replacing the old >=0 filter — see cvQualifyingMoves.
  const moveCards = window.cvQualifyingMoves(moves.moves).slice(0, 3);
  const fmt = window.MockEngine.formatCurrency;
  const vc = cvVerdictColor(results.verdict);
  const dirty = JSON.stringify(params) !== JSON.stringify(window.MockEngine.DEFAULTS);
  const plan = React.useContext(window.CvPlan);   // V20.3
  // V19.1: Cover is read-only — tapping a move card opens Try Changes with that exact
  // move staged as a draft (props.onOpenRework, wired in the app shell).
  // Falls back to a plain nav if the shell didn't wire staging.
  const openMove = (leverId) => { if (props.onOpenRework) props.onOpenRework(leverId); else if (window._coverNav) window._coverNav('rework'); };

  return (
    <div style={{
      width: '100%', height: '100%', background: cvStyles.paper, color: cvStyles.ink,
      fontFamily: cvStyles.body, overflowY: 'auto', overflowX: 'hidden',
    }}>
      {/* V19.9 (A5): the masthead+nav is now a DIRECT child of the scroll container. It used to
          be nested inside the 900px hero <section>, so position:sticky only held WITHIN that
          section — once the reader scrolled into the Results article below, the nav scrolled off
          (contradicting the V19.1 "stays in view" note). Lifted out, its containing block is the
          full page, so it stays pinned the whole way down Results. */}
      <CoverHeader active="cover" sticky right={<CoverSaveCompact params={params} setParams={setParams} />} />
      {/* ===== COVER ===== */}
      <section style={{ minHeight: 780, padding: '28px clamp(20px, 5vw, 64px) 40px', boxSizing: 'border-box',
        display: 'flex', flexDirection: 'column', position: 'relative' }}>

        <div style={{ flex: 1, display: 'grid', gridTemplateColumns: '0.85fr 1.15fr',
          alignItems: 'center', gap: 40 }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 34 }}>
            <CoverLine kicker={dirty ? 'The Verdict' : 'Sample Verdict'}
              title={pair ? window.TwoScores.headline(two.first, two.second, cvCutsMeaningful(results)) : `${dirty ? 'Your plan' : 'This sample plan'} is ${results.verdictWord.toLowerCase()}${cvCutsMeaningful(results) ? ', with spending cuts' : ''}.`}
              body={dirty ? cvBlurb(plan, results, two) : 'These are example numbers, not yours yet. Enter your data and these results fill in with your real plan.'}
              accent={pair && !two.second ? cvStyles.ink : pair && two.second.exact < two.first.exact ? window.cvSecondInk[two.second.verdict] : vc} big />
            <CoverGlance params={params} results={results} />
            {/* V19.13 (Release 2a): the teaser hides entirely when no move clears the
                >=1-point bar — a ceiling plan has nothing to tease here. */}
            {moveCards.length > 0 && (
              <CoverLine kicker="Inside"
                title={window.cvMovesTeaserTitle(moveCards.length)}
                body="Small, specific changes — and exactly how many points each is worth." />
            )}
            {pair && two.second && two.moves && !window.TwoScores.movesTitle(two).none && (
              <CoverLine kicker="Below" title={window.TwoScores.movesTitle(two).title + '.'} body="Each change shows what it does to both scores." />
            )}
            {!dirty && (
              <button onClick={() => window._coverNav && window._coverNav('quiz')}
                style={{ alignSelf: 'flex-start', padding: '14px 26px', background: cvStyles.ink, color: cvStyles.paper,
                  border: 'none', cursor: 'pointer', fontFamily: cvStyles.body, fontSize: 12, letterSpacing: '0.14em',
                  textTransform: 'uppercase', fontWeight: 600 }}>
                Enter your data →</button>
            )}
          </div>

          <div style={{ textAlign: 'center', position: 'relative' }}>
            {!dirty && (
              <div style={{ display: 'table', margin: '0 auto 14px', padding: '5px 12px',
                border: `1px solid ${cvStyles.clay}`, color: cvStyles.clay, background: cvStyles.claySoft,
                fontFamily: cvStyles.body, fontSize: 10, letterSpacing: '0.16em', textTransform: 'uppercase' }}>
                Sample plan · not your numbers yet</div>
            )}
            <CoverExamplesNote above />
            <div style={{ ...cvKicker, marginBottom: -6, display: 'inline-flex', alignItems: 'center',
              gap: 6, justifyContent: 'center' }}>
              {cvChanceLabel(params)}
              {window.InfoTip && <window.InfoTip text={cvChanceTooltip(params)} label="how the score counts" theme={cvStyles} />}
            </div>
            {pair && <div style={{ fontSize: 16, lineHeight: 1.4, color: cvStyles.ink70, margin: '12px 0 10px' }}>Together, {window.TwoScores.span(params)}</div>}
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'center' }}>
              {/* V19.9 (A6): clamp the giant score so it scales down toward the 769px breakpoint
                  (where a fixed 360px dominated the two-column layout) but still reads 360px on a
                  wide desktop. */}
              <div data-score="" style={{ pointerEvents: 'none', fontFamily: cvStyles.display, fontSize: pair ? 'clamp(180px, 20vw, 280px)' : 'clamp(200px, 26vw, 360px)', lineHeight: 0.82,
                color: cvStyles.ink, letterSpacing: '-0.03em', fontVariantNumeric: 'tabular-nums',
                transition: 'color 300ms' }}>{results.successRate}</div>
              <div style={{ fontFamily: cvStyles.display, fontSize: 'clamp(40px, 5vw, 64px)', color: cvStyles.ink50,
                marginTop: 36 }}>%</div>
            </div>
            <div style={{ width: 220, height: 5, background: vc, margin: '4px auto 14px',
              transition: 'background 300ms' }} />
            <div style={{ fontFamily: cvStyles.display, fontSize: 56, color: vc, lineHeight: 1,
              transition: 'color 300ms' }}>{results.verdictWord}.</div>
            <CoverMeaning results={results} />
            {pair && <window.SecondBlock two={two} params={params} did={did} />}
            {cvDangerLine(results) && (
              <div style={{ fontFamily: cvStyles.body, fontSize: 14, color: cvStyles.ink70,
                marginTop: 16, maxWidth: 440, marginLeft: 'auto', marginRight: 'auto', lineHeight: 1.5 }}>
                {pair && <strong style={{ color: cvStyles.ink, fontWeight: 600 }}>Together: </strong>}{cvDangerLine(results)}
              </div>
            )}
            {cvGuardrailLine(results) && (
              <div style={{ fontFamily: cvStyles.body, fontSize: 14, color: cvStyles.ink70,
                marginTop: 10, maxWidth: 440, marginLeft: 'auto', marginRight: 'auto', lineHeight: 1.5 }}>
                {cvGuardrailLine(results)}
              </div>
            )}
            <CoverShortfallLink results={results} />
            {!(pair && window.cvNoteInside) && did}
            <CoverExamplesNote />
            <CoverHealthOpenNote params={params} />
            <CoverHelpNote results={results} />
            <CoverChangedNote params={params} setParams={setParams} />
            <CoverScoreAlert results={results} />
            <CoverRetireNote warnings={props.retireWarnings} />
            <CoverConflictNote params={params} />
            <CoverScoreDetails results={results} />
          </div>
        </div>

        <div style={{ ...cvKicker, textAlign: 'center', paddingTop: 8 }}>The full plan, below ↓</div>
      </section>

      {/* ===== ARTICLE ===== */}
      <section style={{ background: cvStyles.paperWarm, borderTop: `1px solid ${cvStyles.ink}`,
        padding: '56px 64px 64px' }}>
        <div style={{ maxWidth: 940, margin: '0 auto' }}>
          {listed && <div data-moves="" style={{ paddingBottom: 48, marginBottom: 48, borderBottom: `1px solid ${cvStyles.rule}` }}><div style={{ maxWidth: 620 }}><window.TwoMoves two={two} onTry={openMove} all /></div></div>}
          {/* V20.7: details worth adding, by points, and what Compass filled in (short-start.jsx) */}
          {window.ShortResults && <window.ShortResults params={params} setParams={setParams} results={results} two={pair ? two : null} />}
          <div style={{ ...cvKicker, marginBottom: 18 }}>Feature · Who pays your bills</div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 48, alignItems: 'center',
            marginBottom: 64 }}>
            <h2 style={{ fontFamily: cvStyles.display, fontSize: 40, lineHeight: 1.12, margin: 0,
              letterSpacing: '-0.01em' }}>
              {cvPaycheckStory(params, results.paycheck).headline}
              <span style={{ display: 'block', fontFamily: cvStyles.body, fontSize: 14, lineHeight: 1.55, letterSpacing: 0,
                color: cvStyles.ink70, marginTop: 12 }}>{cvPaycheckStory(params, results.paycheck).dollars}</span>
            </h2>
            <div>
              <CoverPaycheck paycheck={cvInToday(results.paycheck)} uses={cvPaycheckStory(params, results.paycheck).uses} />
              {results.paycheck.fullyRetired === false && (
                <p style={{ fontSize: 13, lineHeight: 1.55, color: cvStyles.clay, marginTop: 12,
                  border: `1px solid ${cvStyles.clay}`, background: cvStyles.claySoft, padding: '8px 12px' }}>
                  Heads up: one of you is still working at the end of this plan, so there isn’t a
                  fully-retired year to show here — this snapshot still includes wages. Extend the plan
                  horizon past both retirement ages to see your bills once you&rsquo;ve both stopped.
                </p>
              )}
              <p style={{ fontSize: 15, lineHeight: 1.6, color: cvStyles.ink70, marginTop: 18 }}>
                {cvPaycheckStory(params, results.paycheck).story}
              </p>
            </div>
          </div>

          <div style={{ paddingBottom: 56, borderBottom: `1px solid ${cvStyles.rule}`, marginBottom: 56 }}>
            <CoverOutcomes results={results} />
            <CoverHealthCosts params={params} />
            <CoverWhatIf results={results} />
          </div>

          <div data-moves={listed ? undefined : ''} style={{ display: 'grid', gridTemplateColumns: listed ? 'minmax(0, 520px)' : '1.2fr 1fr', gap: 56,
            alignItems: 'start' }}>
            {!listed && <div>
              <div style={{ ...cvKicker, marginBottom: 18 }}>{window.cvMovesRankedKicker(moveCards.length, results.successRate)}</div>
              {/* V19.13 (Release 2a): honest empty state when no move clears +1 — replaces the
                  ranked cards + footer instead of showing three "+0" cards. */}
              {moveCards.length === 0 ? (
                <div style={{ border: `1px solid ${cvStyles.rule}`, background: cvStyles.paper,
                  padding: '18px 20px', fontSize: 14, lineHeight: 1.6, color: cvStyles.ink70 }}>
                  {cvNoMoves(results.successRate).message}
                </div>
              ) : (
                <>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                    {moveCards.map(l => (
                      <div key={l.id} role="button" tabIndex={0} onClick={() => openMove(l.id)}
                        onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openMove(l.id); } }}
                        style={{
                        display: 'grid', gridTemplateColumns: '1fr auto', gap: 18, alignItems: 'center',
                        background: cvStyles.paper, width: '100%', cursor: 'pointer',
                        border: `1px solid ${cvStyles.ink}`, padding: '16px 20px' }}>
                        <div>
                          <div style={{ fontFamily: cvStyles.display, fontSize: 21, lineHeight: 1.15 }}>{l.title}</div>
                          <div style={{ fontSize: 12.5, color: cvStyles.ink70, marginTop: 3 }}>{l.detail}</div>
                          <div style={{ fontSize: 10.5, color: cvStyles.sageInk, marginTop: 7, fontWeight: 600,
                            letterSpacing: '0.08em', textTransform: 'uppercase' }}>Draft this on Try Changes →</div>
                        </div>
                        <div style={{ textAlign: 'right' }}>
                          <div style={{ fontFamily: cvStyles.display, fontSize: 30, color: cvStyles.sage,
                            lineHeight: 1 }}>+{l.delta}</div>
                          <div style={{ ...cvKicker, fontSize: 10.5 }}>{l.delta === 1 ? 'point' : 'points'}</div>
                        </div>
                      </div>
                    ))}
                    {window.AllTogether && <window.AllTogether params={params} cards={moveCards} base={results.successRate} />}
                  </div>
                  <div style={{ fontSize: 12.5, color: cvStyles.ink70, marginTop: 14 }}>
                    Tap a move to draft it on <strong style={{ color: cvStyles.ink70 }}>Try Changes</strong> —
                    nothing changes here until you choose to use it as your plan.
                  </div>
                </>
              )}
            </div>}
            <div style={{ border: `1px solid ${cvStyles.ink}`, padding: '22px 24px',
              background: cvStyles.paper, display: 'flex', flexDirection: 'column',
              justifyContent: 'center', gap: 14 }}>
              <div style={{ ...cvKicker }}>Want to try something else?</div>
              {/* V19.14 (Release 3, item 1): "Every dial lives on Try Changes" overclaimed —
                  Try Changes has a curated handful of levers (four for a couple, three solo),
                  not every possible dial. Reworded to say what it actually is, and made the
                  count conditional so it's never wrong for either household type. */}
              <div style={{ fontFamily: cvStyles.display, fontSize: 22, lineHeight: 1.3 }}>
                {params.hasPartner ? 'Four' : 'Three'} of your biggest levers live on Try Changes.
              </div>
              <div style={{ fontSize: 13, color: cvStyles.ink70, lineHeight: 1.6 }}>
                Retirement age, spending{params.hasPartner ? ', and both Social Security claim ages' : ', and your Social Security claim age'} —
                draft any of them there and watch the odds move. Nothing here changes until you choose to use it as your plan.
              </div>
              <button onClick={() => window._coverNav && window._coverNav('rework')}
                style={{ alignSelf: 'flex-start', padding: '12px 22px', background: cvStyles.ink,
                  color: cvStyles.paper, border: 'none', cursor: 'pointer', fontFamily: cvStyles.body,
                  fontSize: 11.5, letterSpacing: '0.12em', textTransform: 'uppercase', fontWeight: 600 }}>
                Open Try Changes →</button>
            </div>
          </div>

          <div style={{ ...cvKicker, textAlign: 'center', marginTop: 48 }}>V20.13</div>
        </div>
      </section>
    </div>
  );
}

// V20.13: what the number means and what the four words stand for, right under it. People understood the score only after finding the small icon.
function CoverMeaning({ results, compact }) {
  var said = cvMeaning(results); if (!said) return null;
  var key = [['On Track', '90% and up'], ['Tight', '80 to 89%'], ['Shaky', '65 to 79%'], ['At Risk', 'under 65%']];
  return (
    <div data-meaning="" style={{ fontFamily: cvStyles.body, maxWidth: compact ? 330 : 520, margin: compact ? '0 auto 14px' : '14px auto 0' }}>
      <p style={{ fontSize: compact ? 16 : 17, lineHeight: 1.45, color: cvStyles.ink, margin: '0 0 8px', textWrap: 'balance' }}>{said}</p>
      <ul aria-label="What the four words mean" style={{ fontSize: 13, lineHeight: 1.55, color: cvStyles.ink70, margin: '0 auto', padding: 0, listStyle: 'none', display: 'grid', gridTemplateColumns: compact ? 'auto auto' : 'repeat(4, auto)', justifyContent: 'center', gap: compact ? '2px 22px' : '0 18px', textAlign: 'left' }}>{key.map(function (k) { return <li key={k[0]} style={{ whiteSpace: 'nowrap', fontWeight: k[0] === results.verdictWord ? 600 : 400, color: k[0] === results.verdictWord ? cvStyles.ink : undefined }}>{k[0]}: {k[1]}</li>; })}</ul>
    </div>
  );
}
window.CoverMeaning = CoverMeaning;
function CoverLine({ kicker, title, body, accent, big }) {
  return (
    <div style={{ borderLeft: `3px solid ${accent || cvStyles.ink}`, paddingLeft: 16 }}>
      <div style={{ fontFamily: cvStyles.body, fontSize: 12, letterSpacing: '0.16em',
        textTransform: 'uppercase', color: cvStyles.ink70, marginBottom: 6 }}>{kicker}</div>
      <div style={{ fontFamily: cvStyles.display, fontSize: big ? 30 : 23, lineHeight: 1.1,
        marginBottom: 6, letterSpacing: '-0.01em', color: accent || cvStyles.ink }}>{title}</div>
      <div style={{ fontSize: 13.5, lineHeight: 1.5, color: cvStyles.ink70, maxWidth: 320 }}>{body}</div>
    </div>
  );
}

// V20.4: an amount inside a bar shows whole or not at all ("$3,7" read as a real figure). The full-height strut fills the
// first line; an amount that doesn't fit beside it wraps onto a second line, which the bar hides. The key below has them all.
function CvBarAmount({ text, pad }) {
  return <React.Fragment><span style={{ width: pad, height: '100%' }} /><span data-bar-amount="">{text}</span></React.Fragment>;
}
window.CvBarAmount = CvBarAmount;
function CoverPaycheck({ paycheck, uses }) {
  const fmt = window.MockEngine.formatCurrency;
  const total = cvPaid(paycheck) || 1;
  const segs = [
    { key: 'ss', label: 'Social Security', val: paycheck.ss, bg: cvStyles.sage, fg: cvStyles.paper },
    { key: 'pension', label: 'Pension & other', val: paycheck.pension, bg: cvStyles.amber, fg: cvStyles.paper },
    { key: 'wages', label: 'Wages', val: paycheck.wages, bg: cvStyles.clay, fg: cvStyles.paper },
    { key: 'port', label: 'From savings', val: paycheck.portfolio, bg: cvStyles.paperWarm, fg: cvStyles.ink },
    { key: 'windfall', label: 'Windfall', val: paycheck.windfall, bg: cvStyles.rust, fg: cvStyles.paper },   // V20.2
  ].filter(s => s.val > 0.5);
  return (
    <div>
      <div style={{ display: 'flex', height: 54, border: `1px solid ${cvStyles.ink}` }}>
        {segs.map((s, i) => (
          <div key={s.key} style={{ width: `${(s.val / total) * 100}%`, background: s.bg, color: s.fg,
            borderLeft: i ? `1px solid ${cvStyles.ink}` : 'none', display: 'flex', alignItems: 'center',
            flexWrap: 'wrap', fontFamily: cvStyles.display, fontSize: 18, overflow: 'hidden',
            whiteSpace: 'nowrap' }}><CvBarAmount text={fmt(s.val)} pad={12} /></div>
        ))}
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 8, fontSize: 11.5,
        letterSpacing: '0.06em', textTransform: 'uppercase', color: cvStyles.ink70, flexWrap: 'wrap', gap: 8 }}>
        {segs.map(s => <span key={s.key}>{s.label} {fmt(s.val)} &middot; {Math.round((s.val / total) * 100)}%</span>)}
      </div>
      {uses && <div style={{ fontSize: 12, color: cvStyles.ink70, marginTop: 8 }}>{uses}</div>}
    </div>
  );
}

// (CoverReason removed in V19.7 — the "Why the Verdict Reads That Way" band it fed was
//  replaced by CoverOutcomes / "How It Could Play Out".)

// V19.13 (UX-FIX-PLAN Release 2, item 2b): tick-mark intervals per field type — SS claim ages
// get a tick every year (the whole 62-70 range is meaningful one year at a time), the spending
// dial ticks every $25k, and the retire-at dial scales its interval to how wide its range is
// (2 years on a short runway, 5+ on a long one) so the ticks stay legible instead of a wall of
// hairlines. "kind" is caller-supplied since the same min/max span means different things for
// different fields (SS's 8-year span wants yearly ticks; retire-at's rarely does).
function cvSliderTicks(min, max, kind) {
  var span = max - min;
  var step = kind === 'money' ? 25000
    : kind === 'ss' ? 1
    : (span <= 10 ? 2 : span <= 30 ? 5 : 10);
  var ticks = [];
  for (var v = min; v <= max; v += step) ticks.push(v);
  if (ticks[ticks.length - 1] !== max) ticks.push(max);
  return ticks;
}

function cvSliderEndLabel(val, kind) {
  return kind === 'money' ? window.MockEngine.formatCurrency(val, { compact: true }) : String(val);
}

// V19.13 (Release 2b): the bare track had no min/max labels, no tick marks, and a static
// readout while the questionnaire's identical-looking big numbers are click-to-type — an
// inconsistency Cris flagged. Fix: end labels under the track, tick marks via the native
// <input list=datalist> mechanism, and the readout is now a real text input reusing
// numeric-entry.js's parse/validate/clamp rules (same commit-on-Enter-or-blur behavior as the
// questionnaire's NumericStepper, minus the +/- buttons a drag control doesn't need).
function CoverSlider({ label, value, onChange, min, max, step = 1, display, accent, last, kind }) {
  // V19.11: aria-labelledby ties the range input to the visible label text; aria-valuetext
  // substitutes the already-formatted display string (e.g. "$120,000") for the raw numeric
  // value a screen reader would otherwise read out. Both kept intact below.
  const labelId = React.useId();
  const listId = React.useId();
  const precision = window.NumericEntry ? window.NumericEntry.stepPrecision(step) : 0;
  const [editing, setEditing] = React.useState(false);
  const [draft, setDraft] = React.useState(String(value));
  const ignoreBlurRef = React.useRef(false);
  const [refused, setRefused] = React.useState(false);
  const ticks = React.useMemo(() => cvSliderTicks(min, max, kind), [min, max, kind]);

  const commit = () => {
    const parsed = window.NumericEntry.validateDraft(draft, { min, max, precision });
    setEditing(false);
    // V20.3: say why, as the boxes in My numbers do. It used to snap back without a word.
    if (!parsed.ok) { setDraft(String(value)); setRefused(true); return; }
    setRefused(false);
    setDraft(String(parsed.value));
    if (parsed.value !== value) onChange(parsed.value);
  };

  const beginEditing = (input) => {
    if (editing) return;
    ignoreBlurRef.current = false;
    setEditing(true);
    setDraft(String(value));
    window.requestAnimationFrame(() => input.select());
  };

  return (
    <div style={{ marginBottom: last ? 0 : 20 }}>
      <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between',
        marginBottom: 8 }}>
        <span id={labelId} style={{ fontSize: 12, letterSpacing: '0.1em', textTransform: 'uppercase',
          color: cvStyles.ink70 }}>{label}</span>
        <input type="text" inputMode={precision > 0 ? 'decimal' : 'numeric'}
          aria-label={`${label}, type an exact value`} title="Click or tap to type an exact value"
          value={editing ? draft : String(display)}
          onFocus={e => beginEditing(e.currentTarget)}
          onClick={e => beginEditing(e.currentTarget)}
          onChange={e => { setEditing(true); setDraft(e.target.value); }}
          onBlur={() => {
            if (ignoreBlurRef.current) { ignoreBlurRef.current = false; return; }
            commit();
          }}
          onKeyDown={e => {
            if (e.key === 'Enter') { e.preventDefault(); ignoreBlurRef.current = true; commit(); e.currentTarget.blur(); }
            if (e.key === 'Escape') {
              ignoreBlurRef.current = true; setEditing(false); setDraft(String(value)); e.currentTarget.blur();
            }
          }}
          style={{ fontFamily: cvStyles.display, fontSize: 24, color: cvStyles.ink,
            fontVariantNumeric: 'tabular-nums', textAlign: 'right', border: 'none',
            borderBottom: editing ? `1px solid ${cvStyles.ink}` : '1px solid transparent',
            background: editing ? 'rgba(26,24,21,0.045)' : 'transparent', outline: 'none',
            width: '9ch', padding: '0 2px', cursor: 'text' }} />
      </div>
      {refused && <div role="alert" style={{ fontSize: 13, fontWeight: 600, color: cvStyles.clay, marginBottom: 6 }}>Enter a value from {min.toLocaleString()} to {max.toLocaleString()}. The previous one was kept.</div>}
      <input type="range" min={min} max={max} step={step} value={value}
        onChange={e => { setRefused(false); onChange(Number(e.target.value)); }}
        aria-labelledby={labelId} aria-valuetext={String(display)} list={listId}
        style={{ width: '100%', accentColor: accent, color: accent }} />
      <datalist id={listId}>{ticks.map(t => <option key={t} value={t} />)}</datalist>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 4, fontSize: 10.5,
        color: cvStyles.ink50 }}>
        <span>{cvSliderEndLabel(min, kind)}</span>
        <span>{cvSliderEndLabel(max, kind)}</span>
      </div>
    </div>
  );
}

// ============================================================================
// SHARED CHROME + NAV
// ============================================================================
// V20.2 (Cris, 2026-12-24): real tabs. The V19.15 "Step 1 · Enter / Step 2 · Your plan" labels were
// 10-11px text, 24px tall, in the same style as the captions around them, so they didn't read as buttons.
// "Step" also only fits a first visit; after that people go back and forth. The tabs reuse the "Just me /
// Me + partner" switch: outlined, the current one filled, 44px tall. Names are the same on the phone.
// Internal ids are unchanged so window._coverNav routing keeps working. Real <button>s with aria-current.
const CV_TABS = [{ id: 'quiz', label: 'My numbers' }, { id: 'cover', label: 'Results' },
  { id: 'rework', label: 'Try Changes' }, { id: 'chart', label: 'Charts' }];
window.CV_TABS = CV_TABS;
function CoverTabs({ tabs, active, onSelect, stretch }) {
  return (
    <nav aria-label="Main" style={{ display: 'flex', border: `1px solid ${cvStyles.ink}`, background: cvStyles.paper,
      width: stretch ? '100%' : 'auto', boxSizing: 'border-box' }}>
      {tabs.map((t, i) => {
        const on = active === t.id;
        return (
          <button key={t.id} type="button" onClick={() => { if (!window.NumericEntry.takeRejection()) onSelect(t.id); }} aria-current={on ? 'page' : undefined}
            style={{ flex: stretch ? '1 1 0' : '0 0 auto', minHeight: 44, minWidth: 0, padding: stretch ? '0 4px' : '0 clamp(12px, 1.6vw, 22px)',
              cursor: 'pointer', border: 'none', borderLeft: i ? `1px solid ${cvStyles.ink}` : 'none', borderRadius: 0,
              fontFamily: cvStyles.body, fontSize: stretch ? 'min(15px, 5.8vw)' : 15, fontWeight: 600, whiteSpace: 'nowrap',
              background: on ? cvStyles.ink : 'transparent', color: on ? cvStyles.paper : cvStyles.ink }}>{t.label}</button>
        );
      })}
    </nav>
  );
}
window.CoverTabs = CoverTabs;
// One header for all four desktop screens: wordmark, tabs, Save. It wraps rather than clips on a narrow
// window, and is about half the old height, which matters on a phone held sideways.
function CoverHeader({ active, right, sticky }) {
  return (
    <header style={{ background: cvStyles.paper, borderBottom: `1px solid ${cvStyles.ink}`,
      padding: '14px clamp(20px, 5vw, 64px)', display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      flexWrap: 'wrap', gap: '10px 24px', ...(sticky ? { position: 'sticky', top: 0, zIndex: 10 } : { flex: '0 0 auto' }) }}>
      <div style={{ fontFamily: cvStyles.display, fontSize: 30, lineHeight: 1 }}>Compass</div>
      <CoverTabs tabs={CV_TABS} active={active} onSelect={(id) => window._coverNav && window._coverNav(id)} />
      {right}
    </header>
  );
}

// V19.15: `fill` mode for the chapter wizard — a fixed-viewport flex column (header on
// top, children own the remaining height with their internal scroll + pinned footer). The
// other screens keep the default page-scroll behavior. In fill mode
// the bottom version-tag strip is omitted (the wizard shows its version in the chapter
// rail instead, keeping an on-screen stamp for cache verification during live tests).
function CoverChrome({ active, children, bg, tag, right, fill }) {
  return (
    <div style={fill
      ? { width: '100%', height: '100%', background: bg || cvStyles.paper, color: cvStyles.ink,
          fontFamily: cvStyles.body, display: 'flex', flexDirection: 'column', overflow: 'hidden' }
      : { width: '100%', height: '100%', background: bg || cvStyles.paper, color: cvStyles.ink,
          fontFamily: cvStyles.body, overflowY: 'auto', overflowX: 'hidden' }}>
      <CoverHeader active={active} right={right} sticky={!fill} />
      {fill
        ? <div style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' }}>{children}</div>
        : children}
      {!fill && <div style={{ ...cvKicker, textAlign: 'center', padding: '36px 0 48px' }}>The Retirement Issue · January 2027 · No. 6 · {tag}</div>}
    </div>
  );
}
window.CoverChrome = CoverChrome;
window.CoverSlider = CoverSlider;

// ============================================================================
// ③ REWORK — what-if with diff chips + per-field reset + idempotent levers
// ============================================================================
// V20.9: what someone is trying is kept while they look at another page (index.html holds it, in memory only). What's kept is the dials they
// moved, never a copy of the plan (see V20.2 below), with what the plan said for each one then. A dial is dropped once the plan itself says
// something else for it, and all of them once the plan is about someone else: another age, one person or two, or no longer the sample.
// Loading a file, starting over, "Use this as my plan" and "Reset all" clear it.
function cvTriedOn(p) { return [!!p.hasPartner, p.currentAge, p.hasPartner ? p.spouseAge : null, JSON.stringify(p) === JSON.stringify(window.MockEngine.DEFAULTS)].join(); }
// `card`: the dial a card on Results moved, and `held`: the ones already moved by then (the note under "The dials"). Either goes once it is
// moved again or put back, and one without the other says nothing.
function cvTriedKeep(draft, p, was) {
  var keys = Object.keys(draft), from = {};
  keys.forEach(function (k) { from[k] = p[k]; });
  var left = function (list) { return (list || []).filter(function (k) { return draft[k] !== undefined && draft[k] === was.set[k]; }); }, held = left(was && was.held), card = left(was && was.card);
  if (!held.length || !card.length) held = card = [];
  return keys.length ? { on: cvTriedOn(p), from: from, set: draft, held: held, card: card } : null;
}
function cvTriedNow(kept, p) {
  var out = {};
  if (kept && kept.on === cvTriedOn(p)) Object.keys(kept.set).forEach(function (k) { if (kept.from[k] === p[k] && kept.set[k] !== p[k]) out[k] = kept.set[k]; });
  return out;
}
// Run whenever the plan changes, so a dropped dial is gone for good: it can't come back if the plan later says the old number again.
function cvTriedPrune(kept, p) {
  if (!kept) return kept;
  var now = cvTriedNow(kept, p);
  return Object.keys(now).length === Object.keys(kept.set).length ? kept : cvTriedKeep(now, p, kept);
}
window.cvTriedKeep = cvTriedKeep; window.cvTriedNow = cvTriedNow; window.cvTriedPrune = cvTriedPrune;

function CoverAdjust(props) {
  props = props || {}; const [localParams, setLocalParams] = React.useState(window.MockEngine.DEFAULTS); const filed = props.params || localParams; const setParams = props.setParams || setLocalParams;
  const shell = React.useContext(window.CvPlan), fresh = !!(shell && shell.isNew);
  // V20.5: a new plan's health costs start here the way an edit would leave them, so the score shown while trying is the one the plan gets.
  const params = React.useMemo(() => (fresh && window.MockEngine.healthNewBase ? window.MockEngine.normalizeParams(window.MockEngine.healthNewBase(filed, shell.kept && shell.kept.healthcare)).params : filed), [filed, fresh]);
  const base = React.useMemo(() => window.MockEngine.compute(params), [params]);
  // scenario (uncommitted) overrides
  // V20.2: only the dials moved HERE. It used to copy all four from the plan once, so when a different plan
  // arrived (Load on this screen, or another tab) the old plan's figures looked like a draft and could be taken as the plan.
  // V20.9: kept by index.html between visits (cvTriedNow).
  const own = React.useState(null), kept = props.onTry ? props.tried : own[0], setKept = props.onTry || own[1];
  const draft = React.useMemo(() => cvTriedNow(kept, filed), [kept, filed]);
  const setDraft = (next) => setKept(was => cvTriedKeep(typeof next === 'function' ? next(cvTriedNow(was, filed)) : next, filed, was));
  const sc = React.useMemo(() => {
    const at = {};
    ['retireAge', 'spending', 'ssClaimAge', 'spouseClaimAge'].forEach(k => { at[k] = draft[k] !== undefined ? draft[k] : params[k]; });
    // V20.9: a partner with no pay stops when you do, so their date is part of what's being tried.
    if (draft.retireAge !== undefined && window.MockEngine.retirePatch) Object.assign(at, window.MockEngine.retirePatch(params, draft.retireAge));
    return at;
  }, [params, draft]);
  const mateMoves = sc.spouseRetireAge !== undefined;
  const proposed = React.useMemo(() => window.MockEngine.compute({ ...params, ...sc }), [params, sc]);
  const fmt = window.MockEngine.formatCurrency;
  const delta = proposed.successRate - base.successRate;
  const vc = cvVerdictColor(proposed.verdict);
  const theme = cvTheme(vc);
  // A dial put back where the plan has it is no draft at all.
  const stage = (patch) => setDraft(d => {
    const n = { ...d, ...patch };
    Object.keys(patch).forEach(k => { if (n[k] === params[k]) delete n[k]; });
    return n;
  });
  const setField = (k, v) => stage({ [k]: v });
  const resetField = (k) => setDraft(d => { const n = { ...d }; delete n[k]; return n; });
  const resetAll = () => setDraft({});
  const commit = () => { const mine = mateMoves ? { ...draft, spouseRetireAge: sc.spouseRetireAge } : draft; setParams(p => ({ ...p, ...mine })); setDraft({}); };
  const loadPlan = (next) => { setDraft({}); setParams(next); };   // a file is a different plan: no draft carries over
  const anyChange = sc.retireAge !== params.retireAge || sc.spending !== params.spending || sc.ssClaimAge !== params.ssClaimAge || sc.spouseClaimAge !== params.spouseClaimAge;
  // V19.3: the comparison bars (formerly Income & Odds) live here now, fed by the same
  // full-path-count computeMoves source as the Results cards. They compare the FILED
  // plan's moves (params), not the draft above — the draft has its own score at left.
  // V20.10: for a couple, both scores for the plan and its changes, and the second score for what's being tried (two-scores.jsx).
  const two = window.useTwoScores ? window.useTwoScores(params, window.cvFirstOf(base), { all: true }) : null, pair = !!(two && two.on && two.second !== false);
  const tryTwo = window.useTwoScores ? window.useTwoScores(proposed.params, window.cvFirstOf(proposed), { list: false }) : null;
  const movesData = React.useMemo(() => (pair ? { base: base.successRate, moves: [], combined: null } : window.MockEngine.computeMoves(params, base.successRate, { includeCombined: true })), [params, base, pair]);
  // V19.1: honest sample-state labeling, matching Cover/Questionnaire.
  const dirty = JSON.stringify(filed) !== JSON.stringify(window.MockEngine.DEFAULTS);
  const filedNoun = dirty ? 'filed plan' : 'sample plan';
  const filedShort = dirty ? 'as filed' : 'as sample';

  // Idempotent lever targets — pressing again just re-sets the same value.
  // V19.9 (A3): match the Results/Try-Changes cards exactly — hide the delay lever when the
  // 80-cap leaves no room to move, and move ONLY the partner(s) actually claiming before 70
  // (a spouse already at 70 is never silently touched). Same applicability as computeMoves().
  const _delayedRet = Math.min(80, params.retireAge + 2);
  const _wait = window.MockEngine.ssWaitable(params);   // V20.2: never someone already collecting
  const collecting = (who, age, benefit) => (
    <div style={{ marginBottom: 4 }}>
      <div style={{ fontSize: 12, letterSpacing: '0.1em', textTransform: 'uppercase', color: cvStyles.ink70 }}>{who}</div>
      <div style={{ fontSize: 14, lineHeight: 1.5, marginTop: 6 }}>{benefit > 0 ? 'Already started, at ' + age + '. If that’s wrong, change it in My numbers.' : 'None in this plan. To add it, go to My numbers.'}</div>
    </div>
  );
  // V20.3: whoever the moves found is worth waiting (computeMoves), so this button, the card and the bar agree.
  const _listed = pair ? (two.second && two.moves && !window.TwoScores.movesTitle(two).none ? two.moves : []) : movesData.moves;      // V20.10
  const _ssMove = _listed.find(function (m) { return m.id === 'ss'; });
  const _claim = (_ssMove && (_ssMove.claim || _ssMove.patch)) || {};
  const _ssTitle = (_claim.ssClaimAge && _claim.spouseClaimAge) ? 'Claim SS at 70 (both of you)'
    : _claim.ssClaimAge ? 'You claim SS at 70' : 'Spouse claims SS at 70';
  const _possibleLevers = [
    ...(_delayedRet > params.retireAge ? [{ id: 'delay',
      title: 'Retire ' + (_delayedRet - params.retireAge) + (_delayedRet - params.retireAge === 1 ? ' year later' : ' years later'),
      apply: () => setField('retireAge', _delayedRet), active: sc.retireAge === _delayedRet }] : []),
    { id: 'spend', title: 'Spend 10% less', apply: () => setField('spending', Math.round(params.spending * 0.9 / 1000) * 1000), active: sc.spending === Math.round(params.spending * 0.9 / 1000) * 1000 },
    ...(_ssMove ? [{ id: 'ss', title: _ssTitle,
      // The other partner goes back to the plan's own age, so what is staged is exactly what was scored.
      apply: () => stage({ ssClaimAge: _claim.ssClaimAge || params.ssClaimAge, spouseClaimAge: _claim.spouseClaimAge || params.spouseClaimAge }),
      active: sc.ssClaimAge === (_claim.ssClaimAge || params.ssClaimAge) && sc.spouseClaimAge === (_claim.spouseClaimAge || params.spouseClaimAge) }] : []),
  ];
  // V19.13 (Release 2a): "possible" isn't the same bar as "worth showing" — a lever that's
  // applicable but buys under a point (e.g. a plan already near 100) shouldn't be offered as
  // if it helps. Filter to the same >=1-point set the cards and bars use, keyed off the
  // FILED plan's own move deltas (movesData, computed above) so id-for-id this always matches.
  const _qualifyingIds = (pair ? _listed : window.cvQualifyingMoves(movesData.moves)).map(function (m) { return m.id; });
  const levers = _possibleLevers.filter(function (l) { return _qualifyingIds.indexOf(l.id) !== -1; }).sort(function (a, b) { return pair ? _qualifyingIds.indexOf(a.id) - _qualifyingIds.indexOf(b.id) : 0; });

  // V19.1: a move card tapped on Cover arrives here with props.stageLever set to that
  // card's id. Reuse the exact same "apply" a Rework suggested-move button would run, so
  // staging is always identical to tapping the button by hand. The parent clears the
  // one-shot flag afterward so a later visit to Rework doesn't re-stage it.
  const carried = !!(kept && kept.held && kept.held.some(k => draft[k] !== undefined) && kept.card.some(k => draft[k] !== undefined));   // V20.9: the card promised its own points, so say it when something else was already being tried
  React.useEffect(() => {
    if (!props.stageLever) return;
    // V20.10: a couple's card carries the very change it scored, since the list here may still be on its way.
    const card = typeof props.stageLever === 'object' ? props.stageLever : null, lever = card ? card.id : props.stageLever;
    const match = card || levers.find(l => l.id === lever);
    if (card) stage(card.id === 'ss' ? { ssClaimAge: params.ssClaimAge, spouseClaimAge: params.spouseClaimAge, ...card.patch } : card.patch); else if (match) match.apply();
    const its = lever === 'delay' ? ['retireAge'] : lever === 'spend' ? ['spending'] : ['ssClaimAge', 'spouseClaimAge'];
    if (match) setKept(was => was && { ...was, held: Object.keys(was.set).filter(k => !its.includes(k)), card: its.filter(k => was.set[k] !== undefined) });
    if (props.onLeverStaged) props.onLeverStaged();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [props.stageLever]);

  const Chip = ({ k, fromTxt, toTxt }) => (sc[k] !== params[k]
    ? <div style={{ marginTop: 8 }}><DiffChip from={fromTxt} to={toTxt} onReset={() => resetField(k)} theme={theme} /></div>
    : null);

  return (
    <CoverChrome active="rework" tag="V20.13" right={<CoverSaveCompact params={filed} setParams={loadPlan} draft={anyChange ? { ...params, ...sc } : null} />}>
      <div style={{ maxWidth: 1000, margin: '0 auto', padding: '48px 32px 0' }}>
        <div style={{ ...cvKicker, textAlign: 'center', marginBottom: 10 }}>Try Changes · live</div>
        <h1 style={{ fontFamily: cvStyles.display, fontSize: 44, textAlign: 'center', margin: '0 0 8px',
          letterSpacing: '-0.01em' }}>Move a dial. Watch the number.</h1>
        {!dirty && (
          <div style={{ textAlign: 'center', marginBottom: 10 }}>
            <span style={{ display: 'inline-block', padding: '5px 12px',
              border: `1px solid ${cvStyles.clay}`, color: cvStyles.clay, background: cvStyles.claySoft,
              fontFamily: cvStyles.body, fontSize: 10, letterSpacing: '0.16em', textTransform: 'uppercase' }}>
              Sample plan · not your numbers yet</span>
          </div>
        )}
        <p style={{ textAlign: 'center', fontSize: 14, color: cvStyles.ink70, margin: '0 auto 36px', maxWidth: 520, lineHeight: 1.6 }}>
          Every change is just a draft — this {filedNoun} ({pair && two.second ? `${two.first.score}% together, ${two.second.score}% for ${window.TwoScores.who(two.second)} alone` : `${base.successRate}%`}) stays as it is until you tap &ldquo;Use this as my plan.&rdquo;
          A tag shows exactly what you've changed, and resets it in one click.
          {!dirty && ' These are example numbers — enter your data for your real plan.'}
        </p>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 56, alignItems: 'start' }}>
          <div style={{ textAlign: 'center', paddingTop: 8 }}>
            <div style={{ ...cvKicker, marginBottom: tryTwo && tryTwo.on ? 8 : -4 }}>As proposed</div>
            {tryTwo && tryTwo.on && <div style={{ fontSize: 15, lineHeight: 1.4, color: cvStyles.ink70, marginBottom: 10 }}>Together, {window.TwoScores.span(params)}</div>}
            <div style={{ fontFamily: cvStyles.display, fontSize: 200, lineHeight: 0.85, color: cvStyles.ink,
              letterSpacing: '-0.03em', transition: 'color 300ms' }}>{proposed.successRate}<span style={{ fontSize: 60, color: cvStyles.ink50, letterSpacing: 0, verticalAlign: 'top' }}>%</span></div>
            <div style={{ width: 160, height: 4, background: vc, margin: '6px auto 12px', transition: 'background 300ms' }} />
            <div style={{ fontFamily: cvStyles.display, fontSize: 40, color: vc, lineHeight: 1 }}>{proposed.verdictWord}.</div>
            <div style={{ fontSize: 14, marginTop: 14, color: delta >= 0 ? cvStyles.sageInk : cvStyles.clay,
              fontWeight: 600 }}>
              {delta > 0 ? `↑ ${delta} better than ${filedShort} (${base.successRate}%)`
                : delta < 0 ? `↓ ${Math.abs(delta)} worse than ${filedShort} (${base.successRate}%)`
                : `Same ${filedShort} (${base.successRate}%)`}
            </div>
            {tryTwo && tryTwo.on && <window.SecondScore c={tryTwo.second} note={(() => {
              if (!tryTwo.second || !pair || !two.second) return null; const was = window.TwoScores.now(two, tryTwo.second), line = { fontFamily: cvStyles.body, fontSize: 14, fontWeight: 600, marginTop: 6 };
              if (!was) return null; const d = tryTwo.second.score - was.score;                    // the same person as filed, even when the harder case changes hands
              return <div style={{ ...line, color: d >= 0 ? window.cvSecondInk.green : window.cvSecondInk.red }}>{d > 0 ? `\u2191 ${d} better than ${filedShort} (${was.score}%)` : d < 0 ? `\u2193 ${-d} worse than ${filedShort} (${was.score}%)` : `Same ${filedShort} (${was.score}%)`}
                {was.who !== two.second.who && <span style={{ display: 'block', fontWeight: 400, color: cvStyles.ink70 }}>Before this, the lower one was {window.TwoScores.who(two.second)} alone ({two.second.score}%).</span>}</div>;
            })()} />}
          </div>

          <div>
            <div style={{ border: `1px solid ${cvStyles.ink}`, padding: '24px 26px', marginBottom: 18 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 16 }}>
                <div style={{ ...cvKicker }}>The dials</div>
                {anyChange && (
                  <button onClick={resetAll} style={{ background: 'none', border: 'none', cursor: 'pointer',
                    fontFamily: cvStyles.body, fontSize: 11, color: cvStyles.clay, padding: 0, textDecoration: 'underline' }}>
                    Reset all
                  </button>
                )}
              </div>
              {carried && anyChange && <div role="status" style={{ fontSize: 13, lineHeight: 1.5, margin: '-6px 0 14px' }}>What you were already trying is still on, so the score counts that too. &ldquo;Reset all&rdquo; clears it.</div>}
              <CoverSlider label="Retire at" value={sc.retireAge} onChange={v => setField('retireAge', v)}
                min={params.currentAge + 1} max={80} display={sc.retireAge} accent={vc} kind="retire" />
              <Chip k="retireAge" fromTxt={params.retireAge} toTxt={sc.retireAge} />
              {mateMoves && sc.spouseRetireAge !== params.spouseRetireAge && <div style={{ fontSize: 13, lineHeight: 1.5, color: cvStyles.ink70, marginTop: 10 }}>Your partner has no pay in this plan, so their retirement age moves with yours, to {sc.spouseRetireAge}.</div>}
              {cvHealthTryText({ ...params, ...sc }, shell && shell.kept) && <div style={{ fontSize: 13, lineHeight: 1.5, color: cvStyles.ink70, marginTop: 10 }}>{cvHealthTryText({ ...params, ...sc }, shell && shell.kept)}</div>}
              <div style={{ height: 16 }} />
              <CoverSlider label="Other spending / yr" value={sc.spending} onChange={v => setField('spending', v)}
                min={10000} max={250000} step={5000} display={fmt(sc.spending)} accent={vc} kind="money" />
              <Chip k="spending" fromTxt={fmt(params.spending)} toTxt={fmt(sc.spending)} />
              <div style={{ height: 16 }} />
              {_wait.userCollecting ? collecting(params.hasPartner ? 'Your Social Security' : 'Social Security', params.ssClaimAge, (params.ssBenefit || 0) + (params.hasPartner ? params.spouseSS || 0 : 0)) : <CoverSlider label={params.hasPartner ? 'You claim SS at' : 'Claim SS at'} value={sc.ssClaimAge} onChange={v => setField('ssClaimAge', v)}
                min={62} max={70} display={sc.ssClaimAge} accent={vc} last={!params.hasPartner} kind="ss" />}
              <Chip k="ssClaimAge" fromTxt={params.ssClaimAge} toTxt={sc.ssClaimAge} />
              {params.hasPartner && <>
                <div style={{ height: 16 }} />
                {_wait.spouseCollecting ? collecting('Spouse’s Social Security', params.spouseClaimAge, (params.spouseSS || 0) + (params.ssBenefit || 0)) : <CoverSlider label="Spouse claims SS at" value={sc.spouseClaimAge} onChange={v => setField('spouseClaimAge', v)}
                  min={62} max={70} display={sc.spouseClaimAge} accent={vc} last kind="ss" />}
                <Chip k="spouseClaimAge" fromTxt={params.spouseClaimAge} toTxt={sc.spouseClaimAge} />
              </>}
              <button onClick={commit} disabled={!anyChange} style={{ width: '100%', marginTop: 22, padding: '14px',
                background: anyChange ? cvStyles.ink : cvStyles.ink20, color: cvStyles.paper, border: 'none',
                fontFamily: cvStyles.body, fontSize: 12, letterSpacing: '0.14em', textTransform: 'uppercase',
                cursor: anyChange ? 'pointer' : 'default', fontWeight: 600 }}>Use this as my plan</button>
            </div>
            {/* V19.13 (Release 2a): a lever that's applicable but buys under a point is filtered
                out above (levers); when NONE qualify, hide the whole block instead of offering
                buttons that don't move the number — same "hide when empty" treatment as the
                Cover teaser. */}
            {levers.length > 0 && (
              <>
                <div style={{ ...cvKicker, marginBottom: 12 }}>Suggested moves · tap to set</div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {levers.map(l => (
                    <button key={l.id} onClick={l.apply} style={{ display: 'flex', alignItems: 'center',
                      justifyContent: 'space-between', gap: 14, textAlign: 'left',
                      background: l.active ? cvStyles.sageSoft : cvStyles.paperWarm,
                      border: `1px solid ${l.active ? cvStyles.sage : cvStyles.rule}`, cursor: 'pointer',
                      padding: '12px 16px', transition: 'background 150ms' }}>
                      <span style={{ fontFamily: cvStyles.display, fontSize: 18 }}>{l.title}</span>
                      <span style={{ fontSize: 12, letterSpacing: '0.08em', textTransform: 'uppercase',
                        color: l.active ? cvStyles.sageInk : cvStyles.ink70, fontWeight: 600 }}>
                        {l.active ? '✓ Applied' : 'Set'}</span>
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>

        {/* V19.3: the moves, side by side — moved here from the retired Income & Odds
            screen, so the place you compare moves is the place you try them. */}
        <div style={{ marginTop: 56, paddingTop: 40, borderTop: `1px solid ${cvStyles.rule}` }}>
          <div style={{ ...cvKicker, marginBottom: 10 }}>The moves, side by side</div>
          <h2 style={{ fontFamily: cvStyles.display, fontSize: 36, margin: '0 0 8px', letterSpacing: '-0.01em', lineHeight: 1.05 }}>
            What each change is worth.
          </h2>
          <p style={{ fontSize: 14.5, lineHeight: 1.6, color: cvStyles.ink70, maxWidth: 620, margin: '0 0 28px' }}>
            {pair ? 'Each change is measured against this ' + filedNoun + ', one at a time and then all together. These are the same numbers as on Results.' : <>Every bar is measured against this {filedNoun} with every simulation counted — the exact same
            numbers as the move cards on Results. Tap a suggested move above to draft one.</>}
          </p>
          {pair ? <div style={{ maxWidth: 620 }}><window.TwoMoves two={two} all /></div> : <ScenarioCompareChart data={movesData} theme={theme} labelWidth={176}
            baseLabel={dirty ? 'Your plan today' : 'This sample plan'} />}
        </div>
      </div>
    </CoverChrome>
  );
}

// ============================================================================
// ④ CHARTS — balance fan + income by source + glide path + year-by-year table
// ============================================================================
function CoverCharts(props) {
  props = props || {}; const [localParams] = React.useState(window.MockEngine.DEFAULTS); const params = props.params || localParams;
  const baseResults = React.useMemo(() => window.MockEngine.compute(params), [params]);
  const results = useResultsExtras(params, baseResults);   // V20.0 (S6)
  const fmt = window.MockEngine.formatCurrency;
  const theme = cvTheme(cvVerdictColor(results.verdict));
  // V19.1: honest sample-state labeling, matching Cover/Questionnaire/Rework.
  const dirty = JSON.stringify(params) !== JSON.stringify(window.MockEngine.DEFAULTS);
  return (
    <CoverChrome active="chart" bg={cvStyles.paperWarm} tag="V20.13" right={<CoverSaveCompact params={params} setParams={props.setParams || (() => {})} />}>
      <div style={{ maxWidth: 1040, margin: '0 auto', padding: '48px 32px 0' }}>
        <div style={{ ...cvKicker, marginBottom: 10 }}>The Charts · {(results.numPaths || 0).toLocaleString()} simulations</div>
        {!dirty && (
          <div style={{ display: 'inline-block', marginBottom: 14, padding: '5px 12px',
            border: `1px solid ${cvStyles.clay}`, color: cvStyles.clay, background: cvStyles.claySoft,
            fontFamily: cvStyles.body, fontSize: 10, letterSpacing: '0.16em', textTransform: 'uppercase' }}>
            Sample plan · not your numbers yet</div>
        )}
        <h1 style={{ fontFamily: cvStyles.display, fontSize: 52, margin: '0 0 8px',
          letterSpacing: '-0.01em', lineHeight: 1.05 }}>Where the money goes,<br />year by year.</h1>
        <p style={{ fontSize: 15, lineHeight: 1.6, color: cvStyles.ink70, maxWidth: 600, margin: '0 0 32px' }}>
          The bold line is the median outcome — half of simulations finish above it, half below. The band
          around it spans the 10th to 90th percentile: a lucky run of markets versus an unlucky one.
        </p>
        <BalanceFanChart results={results} theme={theme} width={960} height={360} />

        <div style={{ marginTop: 56 }}>
          <div style={{ ...cvKicker, marginBottom: 8 }}>Who pays your bills, year by year</div>
          <h2 style={{ fontFamily: cvStyles.display, fontSize: 34, margin: '0 0 8px', letterSpacing: '-0.01em' }}>
            Guaranteed income on the bottom. The portfolio fills the gap while it lasts.
          </h2>
          <p style={{ fontSize: 14.5, lineHeight: 1.6, color: cvStyles.ink70, maxWidth: 620, margin: '0 0 24px' }}>
            Social Security rises with inflation. The hatched band is what you sell from investments, including
            what goes to taxes. A red band means the money has run out, and that part of the bills isn&rsquo;t covered.
          </p>
          <IncomeSourceChart results={results} theme={theme} width={960} height={300} />
        </div>

        {/* V19.3: glide path — moved here from the retired Income & Odds screen
            (per Cris: after the paycheck chart, before the summary stats). */}
        <div style={{ marginTop: 56 }}>
          <div style={{ ...cvKicker, marginBottom: 8 }}>How your mix shifts</div>
          <h2 style={{ fontFamily: cvStyles.display, fontSize: 34, margin: '0 0 8px', letterSpacing: '-0.01em' }}>
            Stocks now, steadier later.
          </h2>
          {/* V19.14 (Release 3, item 2): this used to always claim "your glide path eases out
              of stocks," even with the glide-path toggle off — when the chart actually draws a
              flat line. Copy now describes whichever is true. */}
          <p style={{ fontSize: 14.5, lineHeight: 1.6, color: cvStyles.ink70, maxWidth: 620, margin: '0 0 24px' }}>
            {/* V19.22 (F9 rule 6): a rising glide path is allowed, so say which way it moves. */}
            {params.enableGlidePath && params.glidePathEndStock < params.stockAllocation
              ? 'Your glide path eases out of stocks as you age, so a crash late in retirement does less damage when you can least afford it.'
              : params.enableGlidePath && params.glidePathEndStock > params.stockAllocation
              ? `Your glide path moves into stocks as you age, from ${params.stockAllocation}% to ${params.glidePathEndStock}%. That aims for more growth later, but a crash late in retirement would hit a bigger share of your money.`
              : params.enableGlidePath
              ? `Your glide path starts and ends at ${params.stockAllocation}% stocks, so your mix stays flat for the whole plan.`
              : `Your mix stays flat at ${params.stockAllocation}% stocks for the whole plan. Turn on the glide path in My numbers if you'd rather ease out of stocks as you age.`}
          </p>
          <GlidePathChart results={results} theme={theme} width={960} height={240} />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 32, marginTop: 48,
          paddingTop: 32, borderTop: `1px solid ${cvStyles.rule}` }}>
          {/* RC2 (RC1-05): the same label as Results -- names the legacy goal when there is one */}
          <CoverBigStat big={`${results.successRate}`} unit="%" label={cvChanceLabel(params)} />
          <CoverBigStat big={fmt(results.medianLegacy, { compact: true })} label={`Median legacy at ${results.planEndAge}` + (results.planEndAge > params.endAge ? ` (partner ${params.endAge})` : '')} />
          {/* RC1 (F2b): confirmed figure only; "Confirming..." holds the space until then */}
          <CoverBigStat big={!results.sustainableChecked ? (results.extrasError ? 'Not confirmed' : 'Confirming…') : (results.sustainableSpending != null ? cvSafeAmt(results.sustainableSpending, results.sustainableCapped) : 'None')}
            label={'Safe to spend / yr, not counting housing and health' + (params.enableGuardrails ? ' (with automatic adjustments)' : '')} />
          <CoverBigStat big={`${results.runwayYears}`} unit="yrs" label="Runway in retirement" />
        </div>

        {/* V19.2: year-by-year table — collapsed expander at the bottom (per Cris).
            Three storyline views (Average / Rough / Strong markets) + dollars toggle. */}
        <div style={{ marginTop: 48, paddingTop: 36, borderTop: `1px solid ${cvStyles.rule}` }}>
          <div style={{ ...cvKicker, marginBottom: 14 }}>The year-by-year numbers</div>
        </div>
      </div>
      {/* V19.14 (Release 3, item 4): the table clipped its own END BALANCE column — its most
          important one — even at 1901px, because it inherited this screen's 1040px reading-
          column cap while there was real headroom outside it. Cris's decision: no column drops.
          Break just the table out to its own wider 1280px cap (same centering, own wrapper) so
          all 9 columns fit; verified comfortable at 1280px too. The table's own horizontal
          scroll (inside YearByYearTable) remains the fallback below that width. Charts is
          desktop-only (V19.4), so this breakout has no mobile-width concern. */}
      <div style={{ maxWidth: 1280, margin: '0 auto', padding: '0 32px 64px' }}>
        <YearByYearTable results={results} theme={theme} />
      </div>
    </CoverChrome>
  );
}

function CoverBigStat({ big, unit, label }) {
  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 3 }}>
        <span style={{ fontFamily: cvStyles.display, fontSize: 46, lineHeight: 1,
          letterSpacing: '-0.02em' }}>{big}</span>
        {unit && <span style={{ fontFamily: cvStyles.display, fontSize: 20, color: cvStyles.ink50 }}>{unit}</span>}
      </div>
      <div style={{ fontFamily: cvStyles.body, fontSize: 12, letterSpacing: '0.08em',
        textTransform: 'uppercase', color: cvStyles.ink70, marginTop: 8 }}>{label}</div>
    </div>
  );
}

// ============================================================================
// WELCOME — launch screen shown on every load (Continue / Start new / Load).
// Responsive: same component renders at desktop and 375px.
// ============================================================================
// V20.4: said before anyone answers a question. It used to come after all of them, under a green 99. (A couple with one
// of them still working can be modeled, so this is for people with no paycheck left in the plan.)
var CV_RETIRED_NOTE = 'Already retired? Compass can\u2019t model that yet. It needs a retirement that\u2019s still ahead, for you or your partner.';
window.CV_RETIRED_NOTE = CV_RETIRED_NOTE;
function CoverWelcome({ params, savedAt, hasSession, score, onScore, yearlyDone, onYearlyDone,
                        onContinue, onUpdate, onStartNew, onLoaded, onResume, resultsReady }) {
  const PR = window.PlanRefresh;
  // V20.3: a plan someone began and left. Greeting it with a score and "as you last saved it" passed Compass's
  // example numbers off as theirs.
  const plan = React.useContext(window.CvPlan), left = plan ? plan.left : [];
  const unfinished = hasSession && left.length > 0;
  // Nearly there: a few boxes, or only the ones a new partner (or rent/own) brought. The rest is a real plan.
  const partnerOnly = left.length > 0 && left.every(e => e.added === 'two'), nearly = left.length < 4 || left.every(e => e.added);
  const ME = window.MockEngine;
  const fmt = ME.formatCurrency;
  const [err, setErr] = React.useState('');
  const [isMobile, setIsMobile] = React.useState(window.innerWidth < 769);
  React.useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth < 769);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // The score is fetched with scoreAsync, NOT compute(). compute() is ~7s and synchronous:
  // the buttons would be painted but dead for those seconds, which is worse than no score.
  // scoreAsync runs the same seeded paths in slices, so the screen is usable throughout and
  // the number it lands on is exactly what the Cover will show.
  React.useEffect(() => {
    if (!hasSession || score || unfinished) return;
    const cancel = ME.scoreAsync(params, (r) => { if (r) onScore(r); });
    return cancel;
  }, [hasSession, params]);   // V20.2: params too, for a plan picked up from another tab while this screen is open

  const doLoad = () => {
    setErr('');
    window.CompassIO.pickPlanFile(res => {
      if (res && res.ok) onLoaded(res.params);
      else setErr((res && res.error) || 'Could not load that file.');
    });
  };

  const age = PR.describeStaleness(savedAt, new Date().toISOString());
  const rows = window.cvStaleRows(params);
  // V20.1: the yearly reminder (from January 1 until done) and the falls-behind notice. Rules and
  // reasons live in plan-refresh.js; this screen only words them.
  const yearly = PR.yearlyReminder(new Date(), yearlyDone);
  const behind = PR.figuresBehind(new Date(), window.COMPASS_FIGURES_YEAR);

  const btn = (primary) => ({
    width: '100%', padding: isMobile ? '14px 16px' : '15px 20px', textAlign: 'left', cursor: 'pointer',
    fontFamily: cvStyles.body, border: `1px solid ${cvStyles.ink}`,
    background: primary ? cvStyles.ink : 'transparent',
    color: primary ? cvStyles.paper : cvStyles.ink,
    display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16 });
  const sub = { display: 'block', fontSize: 12, marginTop: 3, opacity: 0.7,
    letterSpacing: 0, textTransform: 'none', fontWeight: 400 };
  const ActionButton = ({ primary, onClick, title, note, glyph }) => (
    <button onClick={onClick} style={btn(primary)}>
      <span style={{ display: 'block' }}>
        <span style={{ fontFamily: cvStyles.display, fontSize: isMobile ? 16 : 18, display: 'block' }}>{title}</span>
        <span style={sub}>{note}</span>
      </span>
      <span style={{ flex: '0 0 auto', fontSize: 18 }}>{glyph}</span>
    </button>
  );

  const chrome = (children) => (
    <div style={{ width: '100%', height: '100%', background: cvStyles.paper, color: cvStyles.ink,
      fontFamily: cvStyles.body, overflowY: 'auto', overflowX: 'hidden' }}>
      <div style={{ maxWidth: hasSession && !isMobile ? 1180 : 560, width: '100%', margin: '0 auto',
        minHeight: '100%', padding: isMobile ? 'clamp(26px,6vw,32px) 22px 34px' : '44px 56px 48px',
        display: 'flex', flexDirection: 'column', boxSizing: 'border-box' }}>
        <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between',
          gap: 16, borderBottom: `1px solid ${cvStyles.ink}`, paddingBottom: 14 }}>
          {/* V19.9 (A6): keep the wordmark from butting into the issue label at ~390px, and stop
              the issue number wrapping — the gap plus a shrink-to-fit, nowrap issue label fixes both. */}
          <div style={{ fontFamily: cvStyles.display, fontSize: 'clamp(28px,7vw,34px)', lineHeight: 1, flex: '0 0 auto' }}>Compass</div>
          <div style={{ ...cvKicker, fontSize: 'clamp(9px,2.4vw,12px)', letterSpacing: '0.12em',
            textAlign: 'right', whiteSpace: 'nowrap', flex: '0 1 auto' }} className="cv-roomy">The Retirement Issue &middot; No. 6</div>
        </div>
        {behind && (
          <div role="note" style={{ marginTop: 18, padding: isMobile ? '12px 14px' : '13px 18px',
            background: cvStyles.amberSoft, borderLeft: `3px solid ${cvStyles.amber}`,
            fontSize: isMobile ? 13 : 14, lineHeight: 1.55 }}>
            Compass still uses {window.COMPASS_FIGURES_YEAR} tax, Social Security and Medicare figures, so
            scores may be slightly off until it&rsquo;s updated.
          </div>
        )}
        {children}
      </div>
    </div>
  );

  const privacy = (
    /* V19.17: privacy blurb — verified 2026-07-16: no network calls, no analytics, no
       backend anywhere in the app; inputs live only in this browser's localStorage and
       in save-files the user downloads themselves. Keep this copy in sync with that fact. */
    <div style={{ maxWidth: 520 }}>
      <div style={{ ...cvKicker, marginBottom: 8 }}>Private by design</div>
      <p style={{ fontSize: 13, lineHeight: 1.6, color: cvStyles.ink70, margin: 0 }}>
        Everything you enter stays on this device. There&rsquo;s no server, no account, and no
        tracking &mdash; nothing you type can be seen by anyone else, including the person who
        shared this with you.</p>
    </div>
  );

  // ---- First visit: nothing to recap, nothing to score. -------------------------------
  if (!hasSession) {
    return chrome(
      <div style={{ flex: 1, marginTop: 'clamp(28px,6vw,52px)' }}>
        <div style={{ ...cvKicker, marginBottom: 14 }}>Welcome</div>
        <h1 style={{ fontFamily: cvStyles.display, fontSize: 'clamp(34px,8vw,54px)', lineHeight: 1.05,
          letterSpacing: '-0.01em', margin: '0 0 16px' }}>Let&rsquo;s build your plan.</h1>
        <p style={{ fontSize: 15, lineHeight: 1.6, color: cvStyles.ink70, maxWidth: 430, margin: '0 0 32px' }}>
          Answer about 20 questions, or about 30 if you&rsquo;re planning with a partner, and see how often your money would last. Then Compass shows which
          extra details could move your score, and by how much, so you can stop there or go on.
        </p>
        <p style={{ fontSize: 15, lineHeight: 1.6, color: cvStyles.ink70, maxWidth: 430, margin: '-18px 0 32px' }}>
          It helps to have your latest account balances and your Social Security statement handy. Your best guess works too, and Compass can start you off with a rough Social Security estimate.
        </p>
        <div role="note" style={{ borderLeft: `3px solid ${cvStyles.clay}`, paddingLeft: 12, fontSize: 15, lineHeight: 1.55,
          maxWidth: 430, margin: '-12px 0 28px' }}>{CV_RETIRED_NOTE}</div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12, maxWidth: 430 }}>
          <ActionButton primary onClick={onStartNew}
            title="Start a new plan" note="Enter your details from scratch" glyph="&rarr;" />
          <ActionButton primary={false} onClick={doLoad}
            title="Load a saved plan" note="Open a .json file you saved before" glyph="&uarr;" />
        </div>
        {err && <div style={{ color: cvStyles.clay, fontSize: 13, marginTop: 16, maxWidth: 430 }}>{err}</div>}
        <div style={{ marginTop: 32 }}>{privacy}</div>
        <div style={{ ...cvKicker, marginTop: 'clamp(28px,6vw,48px)' }}>V20.13</div>
      </div>
    );
  }

  // ---- Started, not finished (V20.3). --------------------------------------------------
  if (unfinished) {
    return chrome(
      <div style={{ flex: 1, marginTop: 'clamp(28px,6vw,52px)' }}>
        <div style={{ ...cvKicker, marginBottom: 14 }}>Welcome back</div>
        <h1 style={{ fontFamily: cvStyles.display, fontSize: 'clamp(34px,8vw,54px)', lineHeight: 1.05,
          letterSpacing: '-0.01em', margin: '0 0 16px' }}>{nearly ? 'Your plan is nearly done.' : 'You\u2019ve started a plan.'}</h1>
        <p style={{ fontSize: 15, lineHeight: 1.6, color: cvStyles.ink70, maxWidth: 430, margin: '0 0 32px' }}>
          {partnerOnly && left.length > 3 ? left.length + ' of your partner\u2019s numbers are still our examples.'
            : cvLeftText(left)}
          {nearly ? ' Everything else is as you left it.' : ' Add yours and the score will be about you.'}
        </p>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12, maxWidth: 430 }}>
          <ActionButton primary onClick={onResume} title="Keep going" note={'Next: ' + left[0].label} glyph="&rarr;" />
          <ActionButton primary={false} onClick={onContinue} title="See results anyway" note={left.every(e => e.key.slice(0, 2) === 'q:') ? 'Counts what you haven\u2019t answered as none' : 'Uses our examples for the rest'} glyph="&rarr;" />
        </div>
        <div style={{ marginTop: 16, display: 'flex', gap: 20, flexWrap: 'wrap' }}>
          {nearly && resultsReady && <button onClick={onUpdate} style={cvWelcomeLink}>Update my numbers</button>}
          <button onClick={doLoad} style={cvWelcomeLink}>Load a saved file</button>
          <button onClick={onStartNew} style={cvWelcomeLink}>Start over</button>
        </div>
        {err && <div style={{ color: cvStyles.clay, fontSize: 13, marginTop: 16, maxWidth: 430 }}>{err}</div>}
        <div style={{ marginTop: 32 }}>{privacy}</div>
        <div style={{ ...cvKicker, marginTop: 'clamp(28px,6vw,48px)' }}>V20.13</div>
      </div>
    );
  }

  // ---- Returning: recap first, score when it lands. -----------------------------------
  // Three copy states, driven by what we actually know. A plan stored before V19.19 has no
  // stamp and cannot be given one retroactively, so that case says so rather than guessing.
  // V20.1: while this year's update is still to do, that message comes first.
  const headline = yearly.due
    ? 'It\u2019s ' + yearly.year + '. Time for your yearly update.'
    : age.known
    ? (age.stale ? 'It’s been ' + age.phrase.replace(' ago', '') + '.' : 'Welcome back.')
    : 'Welcome back.';
  const standfirst = yearly.due
    ? 'Balances, pay, benefits and prices have all moved since last year. A few minutes puts your plan right.'
    : !age.known
    ? 'We don’t know when you last updated this. Worth a look at your numbers before you lean on the score.'
    : age.stale
      ? 'Your plan still says what it said ' + age.phrase + '. These numbers move on their own — a couple of minutes puts them right.'
      : 'Picking up where you left off. Everything below is as you last saved it.';

  const scoreBlock = (
    <div>
      <div style={{ ...cvKicker, marginBottom: 14 }}>
        {age.known ? 'Your plan · last updated ' + age.phrase : 'Your plan'}
      </div>
      {/* The slot is sized for the final number so nothing jumps when the score lands. */}
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 12,
        minHeight: isMobile ? 62 : 92 }}>
        <span style={{ fontFamily: cvStyles.display, fontSize: isMobile ? 68 : 104, lineHeight: .86,
          letterSpacing: '-0.03em', color: score ? cvStyles.ink : cvStyles.ink20 }}>
          {score ? score.successRate : '—'}
        </span>
        <span style={{ fontFamily: cvStyles.display, fontSize: isMobile ? 23 : 34, color: cvStyles.ink50 }}>%</span>
        {score && <span style={{ fontFamily: cvStyles.display, fontSize: isMobile ? 24 : 34,
          color: cvVerdictColor(score.verdict), marginLeft: 4 }}>{score.verdictWord}</span>}
      </div>
      {score && cvPair(params) && <div style={{ fontSize: isMobile ? 14 : 15, lineHeight: 1.5, color: cvStyles.ink70, marginTop: 10, maxWidth: 440 }}>That&rsquo;s the two of you together. Results also has a score for one of you alone.</div>}
      <h1 style={{ fontFamily: cvStyles.display, fontSize: isMobile ? 32 : 44, lineHeight: 1.05,
        letterSpacing: '-0.01em', margin: isMobile ? '16px 0 10px' : '22px 0 14px' }}>{headline}</h1>
      <p style={{ fontSize: isMobile ? 14 : 15, lineHeight: 1.65, color: cvStyles.ink70,
        maxWidth: 440, margin: 0 }}>{standfirst}</p>
      {/* V20.1: for someone who updated by hand in Input Data. Opening the plan does not count. */}
      {yearly.due && (
        <button onClick={onYearlyDone} style={{ ...cvWelcomeLink, marginTop: 12 }}>Already done this year</button>
      )}

      <div style={{ marginTop: isMobile ? 22 : 32, display: 'grid',
        gridTemplateColumns: '1fr 1fr 1fr', gap: isMobile ? 12 : 26, maxWidth: 470 }}>
        <div>
          <div style={{ ...cvKicker, fontSize: isMobile ? 10.5 : 11.5, letterSpacing: '0.09em' }}>Retiring at</div>
          <div style={{ fontFamily: cvStyles.display, fontSize: isMobile ? 21 : 26, marginTop: 6 }}>{params.retireAge}</div>
        </div>
        <div>
          <div style={{ ...cvKicker, fontSize: isMobile ? 10.5 : 11.5, letterSpacing: '0.09em' }}>Spending</div>
          <div style={{ fontFamily: cvStyles.display, fontSize: isMobile ? 21 : 26, marginTop: 6 }}>{fmt(params.spending, { compact: true })}</div>
        </div>
        <div>
          <div style={{ ...cvKicker, fontSize: isMobile ? 10.5 : 11.5, letterSpacing: '0.09em' }}>Horizon</div>
          <div style={{ fontFamily: cvStyles.display, fontSize: isMobile ? 21 : 26, marginTop: 6 }}>{params.currentAge}&ndash;{ME.planEndAge(params)}</div>
          {ME.planEndAge(params) > params.endAge && <div style={{ fontSize: 12, color: cvStyles.ink70, marginTop: 3 }}>partner to {params.endAge}</div>}
        </div>
      </div>
    </div>
  );

  const actionBlock = (
    <div>
      <div style={{ ...cvKicker, marginBottom: 4, fontSize: isMobile ? 11 : 12 }}>What&rsquo;s likely moved since</div>
      <div style={{ borderTop: `1px solid ${cvStyles.ink}`, marginTop: 8 }}>
        {rows.map(r => (
          <div key={r.label} style={{ display: 'flex', alignItems: 'baseline', gap: 12,
            padding: isMobile ? '9px 0' : '11px 0', borderBottom: `1px solid ${cvStyles.rule}` }}>
            <span style={{ flex: '1 1 auto', fontSize: isMobile ? 13.5 : 14 }}>
              {r.label}
              <em style={{ fontStyle: 'normal', color: cvStyles.ink70, fontSize: isMobile ? 12 : 12.5,
                display: 'block', marginTop: 2 }}>{r.why}</em>
            </span>
            <span style={{ fontFamily: cvStyles.display, fontSize: isMobile ? 16 : 18,
              color: cvStyles.ink70, whiteSpace: 'nowrap' }}>{r.value}</span>
          </div>
        ))}
      </div>
      <div style={{ marginTop: isMobile ? 22 : 26, display: 'flex', flexDirection: 'column', gap: 12 }}>
        <ActionButton primary onClick={onUpdate}
          title="Update my numbers" note="A few minutes &mdash; then I&rsquo;ll re-score your plan" glyph="&rarr;" />
        <ActionButton primary={false} onClick={onContinue}
          title="They&rsquo;re still right &mdash; open my plan" note="Go straight to results" glyph="&rarr;" />
      </div>
      <div style={{ marginTop: 16, display: 'flex', gap: 20, flexWrap: 'wrap' }}>
        <button onClick={doLoad} style={cvWelcomeLink}>Load a saved file</button>
        <button onClick={onStartNew} style={cvWelcomeLink}>Start over</button>
      </div>
      {err && <div style={{ color: cvStyles.clay, fontSize: 13, marginTop: 16 }}>{err}</div>}
    </div>
  );

  return chrome(
    <div style={{ flex: 1 }}>
      {isMobile
        ? <div style={{ marginTop: 24 }}>{scoreBlock}<div style={{ marginTop: 26 }}>{actionBlock}</div></div>
        : <div style={{ display: 'grid', gridTemplateColumns: '1.3fr 1fr', gap: 64,
            marginTop: 44, alignItems: 'start' }}>{scoreBlock}{actionBlock}</div>}
      <hr style={{ border: 0, borderTop: `1px solid ${cvStyles.rule}`, margin: isMobile ? '28px 0 16px' : '40px 0 18px' }} />
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 24, flexWrap: 'wrap' }}>
        {privacy}
        <span style={{ ...cvKicker }}>V20.13</span>
      </div>
    </div>
  );
}
const cvWelcomeLink = { background: 'none', border: 'none', padding: 0, cursor: 'pointer',
  fontFamily: cvStyles.body, fontSize: 13.5, color: cvStyles.ink,
  textDecoration: 'underline', textUnderlineOffset: 3 };

Object.assign(window, { CoverDesktop, CoverAdjust, CoverCharts, CoverWelcome });
