// short-start.js — V20.7: the short first path, the details offered after the score, and what Compass filled in.
// Plain JS (no JSX), so the node test suite requires the same file the browser runs. The screens are in short-start.jsx.
//
// Nothing here is math. Every box writes a setting the eight chapters also write, with the same limits, and every score comes
// from MockEngine.scoreAsync. ScorePool runs it in background workers (score-worker.js), or in slices on the page without them.
(function (root, make) {
  var api = make(root);
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) { root.ShortStart = api.ShortStart; root.ScorePool = api.ScorePool; }
})(typeof window !== 'undefined' ? window : null, function (win) {
  function ME() { return api.engine || win.MockEngine; }
  function PR() { return api.refresh || win.PlanRefresh; }
  function usd(n) { return '$' + Math.round(n).toLocaleString('en-US'); }
  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
  function merge(a, b) { return Object.assign({}, a, b); }
  function norm(p) { return ME().normalizeParams(p).params; }
  function lastAge(p) { return ME().planEndAge(p); }
  function partnerLast(p) { return Math.max(p.endAge, PR().partnerAgeAtEnd(p)); }
  function paid(p, i) { return i ? !!p.hasPartner && p.spouseSalary > 0 : p.salary > 0; }
  function anyPay(p) { return paid(p, 0) || paid(p, 1); }

  // ---- boxes ------------------------------------------------------------------------
  // A box is data: num = a typed number, pick = two or more choices. Both layouts draw the same list.
  function num(k, label, help, o) { return merge({ t: 'num', k: k, label: label, help: help || '', f: 'usd', min: 0, max: 20000000, step: 1000 }, o); }
  function age(k, label, help, min, max, o) { return num(k, label, help, merge({ f: 'age', min: min, max: max, step: 1 }, o)); }
  function pct(k, label, help, min, max, step, o) { return num(k, label, help, merge({ f: 'pct', min: min, max: max, step: step }, o)); }
  function pick(k, label, help, list, o) { return merge({ t: 'pick', k: k, label: label, help: help || '', list: list }, o); }
  var YESNO = [[false, 'No'], [true, 'Yes']];

  // ---- the five steps ---------------------------------------------------------------
  // open(k) = the question k still needs an answer (index.html keeps the marks beside the plan, never in it).
  // `need` on a box = Next waits for it. `ask`, `hint` and `note` name the helpers that short-start.jsx shows under a box.
  // `first` (V20.13) = it waits only until the plan has been on Results once. After that Results asks, as it did before.
  var EMPLOYER = 'A match, or money a job puts in a 401(k) or 403(b). A pay stub shows it. For 5% of pay, type 5. Don\u2019t count a pension.';
  var STEPS = [
    { name: 'You', title: 'About you', fields: function (p) {
      return [
        pick('hasPartner', 'Who is this plan for?', '', [[false, 'Just me'], [true, 'Me and a partner']]),
        age('currentAge', 'Your age', '', 20, 85),
        age('retireAge', 'The age you\u2019ll stop working', '', p.currentAge + 1, 80, { low: 'If you\u2019ve already stopped, Compass can\u2019t plan for that yet.', note: 1 }),
        p.hasPartner && age('spouseAge', 'Your partner\u2019s age', '', 20, 85)
      ];
    } },
    { name: 'Savings', title: 'Work and savings', lead: 'Rough numbers are fine. You can fix them any time.', fields: function (p, open) {
      var t = p.hasPartner;
      return [
        t && { t: 'part', label: 'You' },
        num('salary', 'Your pay a year, before tax', t ? '$0 if you don\u2019t have a job.' : '', { max: 1000000, step: 5000, ask: 'pay', need: open('salary'), first: 1 }),
        paid(p, 0) && pct('savingsRate', 'How much of that pay you save', 'Your own part only. The next box is for what your employer adds.', 0, 60, 1, { precision: 2, high: 'share', need: open('savingsRate'), first: 1 }),
        paid(p, 0) && pct('employerContributionRate', 'What your employer adds', EMPLOYER + (p.employerContributionRate ? '' : ' Leave it at 0% if there\u2019s nothing.'), 0, 60, 1, { precision: 2, high: 'share' }),
        num('userPreTax', t ? 'In your 401(k)s, 403(b)s and traditional IRAs' : 'In 401(k)s, 403(b)s and traditional IRAs', 'Savings you haven\u2019t paid tax on yet.', { step: 10000, need: open('userPreTax'), first: 1 }),
        num('userRoth', t ? 'In your Roth accounts' : 'In Roth accounts', 'Usually has Roth in the name. $0 if you have none.', { step: 10000, need: open('userRoth'), first: 1 }),
        num('taxable', t ? 'Everything else you\u2019ve both saved' : 'Everything else you\u2019ve saved', 'Bank savings and investments outside retirement accounts.', { step: 10000, need: open('taxable'), first: 1 }),
        t && { t: 'part', label: 'Your partner' },
        t && num('spouseSalary', 'Your partner\u2019s pay a year, before tax', '$0 if they don\u2019t have a job.', { max: 1000000, step: 5000, ask: 'pay', need: open('spouseSalary'), first: 1 }),
        t && (paid(p, 1) || !inStep(p)) && age('spouseRetireAge', 'The age they\u2019ll stop working', 'Retirement spending starts when the first of you stops.', p.spouseAge + 1, 80, { low: 'If they\u2019ve already stopped, set their pay to $0.', note: 1 }),
        paid(p, 1) && pct('spouseSavingsRate', 'How much of that pay they save', '', 0, 60, 1, { precision: 2, high: 'share', need: open('spouseSavingsRate'), first: 1 }),
        paid(p, 1) && pct('spouseEmployerContributionRate', 'What their employer adds', EMPLOYER, 0, 60, 1, { precision: 2, high: 'share' }),
        t && num('spousePreTax', 'In their 401(k)s, 403(b)s and traditional IRAs', '', { step: 10000, need: open('spousePreTax'), first: 1 }),
        t && num('spouseRoth', 'In their Roth accounts', '', { step: 10000, need: open('spouseRoth'), first: 1 })
      ];
    } },
    { name: 'Spending', title: 'Spending and home', lead: 'What life costs once you stop work, at today\u2019s prices.', fields: function (p, open) {
      var own = p.housingType === 'own', pays = own && p.mortgagePayment > 0, we = p.hasPartner ? 'We ' : 'I ';
      return [
        num('spending', 'Everyday spending a year', 'Food, utilities, cars, travel, fun. Leave out home, health costs and income tax. Compass adds those.', { min: 500, max: 250000, step: 1000, ask: 'spending', need: open('spending') }),
        pick('housingType', 'Your home', '', [['own', we + 'own it'], ['rent', we + 'rent']]),
        own && num('mortgagePayment', 'House payment a month', 'The whole amount you pay. $0 if it\u2019s paid off.', { max: 20000, step: 50, ask: 'payment', high: 'year', need: open('mortgagePayment') }),
        pays && pick('paymentIncludes', 'Does that include property tax and home insurance?', 'It often does. Your mortgage statement shows it as escrow.', [['yes', 'Yes, both'], ['no', 'No, I pay them myself']], { need: p.paymentIncludes === 'ask' }),
        pays && age('mortgageLastAge', 'Your age when the house is paid off', '', p.currentAge, lastAge(p), { note: 1 }),
        own && num('propertyTax', 'Property tax and home insurance a year', pays ? 'These go on after the house is paid off.' : '', { max: 60000, step: 100, note: 1, ask: 'home', hint: 'home', need: open('propertyTax') }),
        !own && num('monthlyRent', 'Rent a month', '', { max: 20000, step: 50, ask: 'rent', high: 'rent', need: open('monthlyRent') })
      ];
    } },
    { name: 'Health', title: 'Health costs', fields: function (p) { return [{ t: 'health', k: 'healthAsk', label: healthLabel(p), need: healthOpen(p) }]; } },
    { name: 'Income', title: 'Income you can count on', lead: 'Money that keeps coming after you stop work.', fields: function (p, open) {
      var ss = function (i) { return [
        num(i ? 'spouseSS' : 'ssBenefit', i ? 'Your partner\u2019s Social Security a year' : 'Your Social Security a year', (i ? 'Their amount at 67. $0 if they have none of their own.' : 'The monthly amount at 67 on your ssa.gov statement, times 12.') + early(p, i), { max: 80000, step: 600, ask: 'ss', hint: 'topup', need: open(i ? 'spouseSS' : 'ssBenefit'), first: 1 }),
        age(i ? 'spouseClaimAge' : 'ssClaimAge', i ? 'The age they\u2019ll start it' : 'The age you\u2019ll start it', i ? '' : 'From 62 to 70. The check is bigger for life if you wait. Compass adjusts it from 67 for you.', 62, 70)]; };
      var pension = function (i) {
        var k = i ? 'spousePension' : 'pension', cola = i ? 'enableSpousePensionCOLA' : 'enablePensionCOLA', q = 'q:' + k, on = p[k] > 0;
        return [
          pick(q, i ? 'Will your partner get a pension?' : 'Will you get a pension?', i ? '' : 'Monthly pay for life from an employer or the military. Social Security and 401(k)s don\u2019t count.', [['no', 'No'], ['yes', 'Yes'], ['unsure', 'Not sure']], { need: !on && open(q), q: 1 }),
          on && num(k, i ? 'Their pension a year' : 'Your pension a year', 'What the statement says ' + (i ? 'they' : 'you') + '\u2019ll get when it starts.', { max: 200000, step: 1000, ask: 'pension' }),
          on && age(k + 'StartAge', i ? 'The age theirs starts' : 'The age it starts', '', 50, 75, { hint: 'early' }),
          on && pick(cola, 'Does it go up as prices rise?', 'Many military and government pensions do. Most company ones, and Texas teachers\u2019, don\u2019t.', YESNO),
          on && goesOn(p, i) && drawn() && { t: 'left', k: i ? 'spousePensionLeft' : 'pensionLeft', label: leftLabel(p, i) }];
      };
      return ss(0).concat(p.hasPartner ? ss(1) : [], pension(0), p.hasPartner ? pension(1) : [], [
        pick('q:tax', 'Does your state tax retirement income?', 'No in states without an income tax, like Texas and Florida. Illinois, Pennsylvania, Mississippi and Iowa don\u2019t tax most of it either.', [['no', 'No'], ['yes', 'Yes'], ['unsure', 'Not sure']], { need: !(p.stateTaxRate > 0) && open('q:tax'), q: 1 }),
        p.stateTaxRate > 0 && pct('stateTaxRate', 'About what share of your income will go to state tax?', 'Once you\u2019ve stopped work. A rough rate is fine: last year\u2019s state tax divided by your income, or less if your state goes easy on retirement income.', 0, 14, 0.5, { precision: 2 })]);
    } }];
  // V20.13: everyday spending and home added up, so nobody counts the same money twice. Home, health and tax come on top of the box above it,
  // and people typed one number for everything. The year = the first one after anyone stops, when the box starts to count. null = nothing to add.
  function spendTotal(p) {
    var own = p.housingType === 'own', stop = p.hasPartner ? Math.min(p.retireAge, p.currentAge + p.spouseRetireAge - p.spouseAge) : p.retireAge, bits = [], after = null;
    if (!own) { if (p.monthlyRent > 0) bits.push(['rent', p.monthlyRent * 12]); }
    else {
      var pays = p.mortgagePayment > 0 && p.mortgageLastAge >= stop, inside = pays && p.paymentIncludes === 'yes';
      if (pays) bits.push(['house payment', p.mortgagePayment * 12]);
      if (p.propertyTax > 0 && !inside) bits.push(['property tax and insurance', p.propertyTax]);
      if (pays) after = { age: p.mortgageLastAge, year: p.spending + p.propertyTax };      // the loan is the part that ends
    }
    if (!bits.length) return null;
    return { bits: [['everyday', p.spending]].concat(bits), year: bits.reduce(function (n, b) { return n + b[1]; }, p.spending), after: after, home: own ? 'home costs' : 'rent' };
  }
  // The statement counts on work right up to 67. Someone who stops well before that gets a smaller check than it says.
  function early(p, i) {
    var stop = i ? p.spouseRetireAge : p.retireAge; if (stop > 64 || !paid(p, i)) return '';
    return i ? ' Their statement counts on work until 67, so use a smaller number if they\u2019ll stop at ' + stop + '.' : ' It counts on you working until 67, so use a smaller number if you\u2019ll stop at ' + stop + '.';
  }
  function fields(i, p, open) { return STEPS[i].fields(p, open || function () { return false; }).filter(Boolean); }
  function missing(i, p, open) { return fields(i, p, open).filter(function (f) { return f.need; }); }
  function firstMissing(p, open) { for (var i = 0; i < STEPS.length; i++) if (missing(i, p, open).length) return i; return -1; }
  // Which step holds a box (null = only "Every setting" or a detail does).
  function stepFor(key, p) {
    for (var i = 0; i < STEPS.length; i++) if (fields(i, p).some(function (f) { return f.k === key; })) return i;
    return null;
  }

  // A partner with no paycheck has no date to stop work. Compass's own advice (PlanRefresh 'partnerNoPay') is their age the year you
  // stop, so the short path sets it instead of asking. A different age already in a saved plan is left alone, and shown.
  function partnerStop(p) { return p.spouseAge + p.retireAge - p.currentAge; }
  function inStep(p) { return p.spouseRetireAge === partnerStop(p); }
  function settle(before, after) {
    var want = partnerStop(after);
    if (!after.hasPartner || after.spouseSalary > 0 || inStep(after) || want <= after.spouseAge || want > 80) return after;
    return before.spouseSalary > 0 || !before.hasPartner || inStep(before) ? merge(after, { spouseRetireAge: want }) : after;
  }
  // The answer to one box. Yes to a pension or a state tax opens a box on an example amount, tagged as one.
  // `was` = what they had typed before they said No, if they did: Yes brings it back.
  function write(p, k, v, was) {
    var o = {};
    if (was && v === 'yes' && k.slice(0, 2) === 'q:') return settle(p, giveBack(p, k.slice(2), was));
    if (k === 'q:tax') o.stateTaxRate = v === 'yes' ? p.stateTaxRate || PR().SHORT_EX.stateTaxRate : 0;
    else if (k === 'q:pension' || k === 'q:spousePension') {
      var key = k.slice(2), mate = key !== 'pension';
      o[key] = v === 'yes' ? p[key] || PR().SHORT_EX[key] : 0;
      if (v === 'yes' && !(p[key] > 0)) o[key + 'StartAge'] = Math.max(50, Math.min(75, mate ? p.spouseRetireAge : p.retireAge));
    } else o[k] = v;
    return settle(p, merge(p, o));
  }
  // What goes on comes back with the pension only if it would still be about the same income: `was.kind` = what it was about (MockEngine.leftKind).
  function giveBack(p, name, was) {
    var set = merge(was.set || was, {}), k = name + 'Left';
    if (k in set && (!ME().leftKind || ME().leftKind(merge(p, set), name === 'spousePension') !== was.kind)) delete set[k];
    return merge(p, set);
  }
  // V20.11: how much of a pension goes on to the one left (the second score). Asked only where that death is one Compass tests. "Not sure"
  // is where it starts, and Next never waits for it. short-start.jsx draws it (PensionLeft), and the chapters use the same one.
  function drawn() { return !win || !win.React || !!win.PensionLeft; }      // an older short-start.jsx beside this file would draw it as a number box
  function goesOn(p, i) { return ME().goesOn ? ME().goesOn(p, i ? 'spouse' : 'user') : null; }
  function leftLabel(p, i) { var g = goesOn(p, i), what = g ? g.what : 'pension'; what = what.replace('other income', 'annuity or rent'); return i ? 'If your partner dies first, how much of their ' + what + ' goes on to you?' : 'If you die first, how much of your ' + what + ' goes on to your partner?'; }
  var LEFT = [[100, 'All of it'], [75, 'Three quarters'], [50, 'Half'], [0, 'None'], ['other', 'Another share'], [null, 'Not sure']];
  // The shares are of what's PAID once the choice is made, because that's the amount Compass asks for. The military and the federal
  // government name theirs before the cost comes out: 55% / (1 - 6.5%) = 59%, 50% / 90% = 56%, 25% / 95% = 26%, and CSRS 55% / about 90.6% = 61%.
  // Where people find their share. TRS: trs.texas.gov, annuity payment options. Military: militarypay.defense.gov, Survivor Benefit Plan.
  // Federal: opm.gov, survivor benefits. Company: 26 U.S.C. 417(b), and irs.gov on qualified joint and survivor annuities. Checked Dec 27, 2026.
  var LEFT_HELP = [['Texas teachers (TRS)', 'The standard payment stops when the teacher dies. Option 1 goes on in full, Option 5 at three quarters and Option 2 at half. Options 3 and 4 only promise the first 5 or 10 years, so choose None.'],
    ['Military', 'With full Survivor Benefit Plan coverage, choose Another share and type 59%. It\u2019s 55% of the pay before the plan\u2019s cost comes out, and the amount above is after it. If you\u2019ve finished paying for it (30 years of payments and age 70), type 55%. Without the plan, choose None.'],
    ['Federal', 'With the full survivor benefit, choose Another share and type 56%, or 61% under the older system (CSRS). A partial one can be 26%. With none, choose None.'],
    ['Company', 'For a married worker it\u2019s at least half, unless you chose something else and your spouse agreed in writing.'],
    ['State or city', 'The papers for the option chosen give the share, like 100%, 75% or 50%.']];
  function healthOpen(p) { return !!p.healthEach && ME().healthCosts(p).open.length > 0; }
  function healthLabel(p) { var e = ME().healthCosts(p).early; return e.length === 2 ? 'Who will cover you both until 65?' : e[0] ? 'Who will cover your partner until 65?' : 'Who will cover you until 65?'; }

  // ---- everything the short path doesn't ask ------------------------------------------
  // grp 'more' = a fact about someone's life, offered after the score with its points. grp 'assume' = a number Compass fills in.
  // keys = the settings it writes. eg / eg2 = the examples whose points are shown. say = the example in words. val = what the plan
  // holds. why = one plain sentence, usual = one more while the plan still holds Compass's own number. fields(d, p) = its boxes
  // (d = the plan with the change being tried, p = the plan). fix = keeps related settings together.
  var DEST = [['pretax', 'Pre-tax'], ['roth', 'Roth'], ['split', 'Half each']], DEST_NAME = { pretax: 'Pre-tax', roth: 'Roth', split: 'Half each' };
  // What each person has from 65: a kind of plan, or null for a number they typed or a plan that ends first.
  function kinds65(p) {
    if (!p.healthEach) return [];
    var c = ME().healthCosts(p);
    return [c.you, c.partner].slice(0, p.hasPartner ? 2 : 1).map(function (x) {
      var l = x.after.phases[x.after.phases.length - 1];
      return !l || l.kind === 'typed' ? null : /^spouse65/.test(l.kind) ? 'partner' : l.kind.replace('65', '');
    });
  }
  function each(p, you, them, text) {   // "4% a year, partner 3%" for whoever has pay
    return cap([paid(p, 0) ? text(you) : '', paid(p, 1) ? (p.hasPartner && paid(p, 0) ? 'partner ' : 'your partner\u2019s: ') + text(them) : ''].filter(Boolean).join(', '));
  }
  function forPaid(p, a, b, v) { var o = {}; if (paid(p, 0)) o[a] = v; if (paid(p, 1)) o[b] = v; return o; }
  var ITEMS = {
    slow: { grp: 'more', name: 'Spending less later in life', keys: ['enableSpendingReduction', 'spendingReductionAge', 'spendingReductionPercent'], on: function (p) { return p.enableSpendingReduction && p.spendingReductionPercent > 0; }, off: { enableSpendingReduction: false },
      eg: function (p) { return { enableSpendingReduction: true, spendingReductionAge: Math.min(Math.max(75, p.retireAge + 1), lastAge(p) - 1), spendingReductionPercent: 20 }; },
      say: function (d) { return 'If you spend ' + d.spendingReductionPercent + '% less from ' + d.spendingReductionAge; },
      val: function (p) { return p.enableSpendingReduction ? p.spendingReductionPercent + '% less from ' + p.spendingReductionAge : 'No change'; },
      why: 'Many people travel and shop less as they get older. Only count on it if that sounds like you. Your home and health costs stay as they are.',
      fields: function (d, p) { return [age('spendingReductionAge', 'The age you\u2019d slow down', '', p.retireAge, lastAge(p)), pct('spendingReductionPercent', 'How much less you\u2019d spend', '', 0, 60, 5, { precision: 0 })]; } },
    // A person's amount that is stored but switched off opens as $0, so that looking at the other one's never switches it on.
    part: { grp: 'more', start: function (p) { var o = {}; if (!p.enablePartTime) o.partTimeIncome = 0; if (!p.hasPartner || !p.spouseEnablePartTime) o.spousePartTimeIncome = 0; return o; }, name: 'Part-time work after you stop', keys: ['enablePartTime', 'partTimeIncome', 'partTimeStartAge', 'partTimeEndAge', 'partTimeType', 'spouseEnablePartTime', 'spousePartTimeIncome', 'spousePartTimeStartAge', 'spousePartTimeEndAge', 'spousePartTimeType'],
      on: function (p) { return (p.enablePartTime && p.partTimeIncome > 0) || (p.hasPartner && p.spouseEnablePartTime && p.spousePartTimeIncome > 0); }, off: { enablePartTime: false, spouseEnablePartTime: false },
      eg: function (p) { return merge({ enablePartTime: true, partTimeIncome: 20000, partTimeStartAge: p.retireAge, partTimeEndAge: Math.min(p.retireAge + 4, lastAge(p) - 1), partTimeType: 'work' },
        p.hasPartner ? { spouseEnablePartTime: false, spousePartTimeIncome: 0, spousePartTimeStartAge: p.spouseRetireAge, spousePartTimeEndAge: Math.min(p.spouseRetireAge + 4, partnerLast(p)), spousePartTimeType: 'work' } : {}); },
      say: function (d) { return 'If you earn ' + usd(d.partTimeIncome) + ' a year from ' + d.partTimeStartAge + ' to ' + d.partTimeEndAge; },
      val: function (p) { return cap([p.enablePartTime ? usd(p.partTimeIncome) + ' a year' : '', p.hasPartner && p.spouseEnablePartTime ? 'partner ' + usd(p.spousePartTimeIncome) : ''].filter(Boolean).join(', ')) || 'None'; },
      title: function (p) { return (p.enablePartTime && p.partTimeType === 'other') || (p.hasPartner && p.spouseEnablePartTime && p.spousePartTimeType === 'other') ? 'Part-time and other income' : 'Part-time work after you stop'; },
      why: 'Count it only if you really plan to do it. Health or the job market can end it early.',
      fix: function (d) { return merge(d, { enablePartTime: d.partTimeIncome > 0, spouseEnablePartTime: !!d.hasPartner && d.spousePartTimeIncome > 0, partTimeEndAge: Math.max(d.partTimeEndAge, d.partTimeStartAge), spousePartTimeEndAge: Math.max(d.spousePartTimeEndAge, d.spousePartTimeStartAge) }); },
      fields: function (d, p) { var mine = d.partTimeIncome > 0, theirs = p.hasPartner && d.spousePartTimeIncome > 0; return [
        num('partTimeIncome', p.hasPartner ? 'You\u2019d earn, a year' : 'What you\u2019d earn a year', p.hasPartner ? '$0 if you won\u2019t.' : '', { max: 200000 }),
        mine && age('partTimeStartAge', 'From your age', '', p.currentAge, lastAge(p)), mine && age('partTimeEndAge', 'To your age', '', d.partTimeStartAge, lastAge(p)),
        p.hasPartner && num('spousePartTimeIncome', 'Your partner would earn, a year', '$0 if they won\u2019t.', { max: 200000 }),
        theirs && age('spousePartTimeStartAge', 'From their age', '', p.spouseAge, partnerLast(p)), theirs && age('spousePartTimeEndAge', 'To their age', '', d.spousePartTimeStartAge, partnerLast(p))]; } },
    leave: { grp: 'more', name: 'Leaving money to family', keys: ['legacyGoal'], on: function (p) { return p.legacyGoal > 0; }, off: { legacyGoal: 0 }, eg: function () { return { legacyGoal: 100000 }; },
      say: function (d) { return 'If you want ' + usd(d.legacyGoal) + ' left at the end'; }, val: function (p) { return p.legacyGoal ? usd(p.legacyGoal) : 'No goal'; },
      why: 'With a goal set, a future only counts as a success if this much is left. Whatever is left over still goes to them without a goal.',
      fields: function () { return [num('legacyGoal', 'The amount you want to leave', 'Prices will have risen by then, so it will buy less than it would today.', { max: 3000000, step: 25000 })]; } },
    match: { grp: 'more', name: 'Money your employer adds', keys: ['employerContributionRate', 'spouseEmployerContributionRate'], rel: anyPay, off: { employerContributionRate: 0, spouseEmployerContributionRate: 0 },
      on: function (p) { return (paid(p, 0) && p.employerContributionRate > 0) || (paid(p, 1) && p.spouseEmployerContributionRate > 0); },
      eg: function (p) { return forPaid(p, 'employerContributionRate', 'spouseEmployerContributionRate', 4); },
      say: function (d) { return paid(d, 0) && paid(d, 1) ? 'If each of your employers adds 4% of pay' : 'If ' + (paid(d, 0) ? 'your' : 'your partner\u2019s') + ' employer adds 4% of pay'; },
      val: function (p) { return each(p, p.employerContributionRate, p.spouseEmployerContributionRate, function (v) { return v + '%'; }) || 'Nothing'; },
      why: function (p) { return 'The match or other money a job puts in a retirement plan. A pay stub or benefits page shows it. ' + (paid(p, 0) && paid(p, 1) ? 'If neither job adds anything, skip this.' : 'If the job adds nothing, skip this.'); },
      fields: function (d, p) { return [paid(p, 0) && pct('employerContributionRate', 'Your employer adds', 'As a share of your pay.', 0, 60, 1, { precision: 2 }), paid(p, 1) && pct('spouseEmployerContributionRate', 'Your partner\u2019s employer adds', 'As a share of their pay.', 0, 60, 1, { precision: 2 })]; } },
    lump: { grp: 'more', name: 'A one-time sum coming in', keys: ['enableWindfall', 'windfallAmount', 'windfallAge'], on: function (p) { return p.enableWindfall && p.windfallAmount > 0; }, off: { enableWindfall: false },
      eg: function (p) { return { enableWindfall: true, windfallAmount: 50000, windfallAge: Math.min(Math.max(70, p.currentAge), lastAge(p) - 1) }; },
      say: function (d) { return 'If ' + usd(d.windfallAmount) + ' comes in at ' + d.windfallAge; }, val: function (p) { return p.enableWindfall ? usd(p.windfallAmount) + ' at ' + p.windfallAge : 'None'; },
      why: 'Money from selling a home, or an inheritance. Leave it out unless you\u2019re fairly sure of it.',
      fields: function (d, p) { return [num('windfallAmount', 'How much', '', { max: 5000000, step: 10000 }), age('windfallAge', 'Your age when it comes', '', p.currentAge, lastAge(p) - 1)]; } },
    mix: { grp: 'more', name: 'How your savings are invested', keys: ['stockAllocation', 'enableGlidePath', 'glidePathEndStock'], off: { stockAllocation: 60, enableGlidePath: true, glidePathEndStock: 40 },
      eg: function () { return { stockAllocation: 40, enableGlidePath: false }; }, say: function (d) { return 'If you hold ' + d.stockAllocation + '% in stocks the whole way'; },
      val: function (p) { return p.stockAllocation + '% stocks' + (p.enableGlidePath ? ', moving to ' + p.glidePathEndStock + '%' : ''); },
      why: 'Stocks grow more on average and swing more.', usual: 'Compass assumes 60% in stocks now, moving slowly to 40%, with the rest in bonds.',
      fields: function (d) { return [pct('stockAllocation', 'In stocks today', '', 0, 100, 5, { precision: 0 }), pick('enableGlidePath', 'Will that change as you get older?', '', YESNO), d.enableGlidePath && pct('glidePathEndStock', 'In stocks by the end', '', 0, 100, 5, { precision: 0 })]; } },
    care: { grp: 'more', name: 'Needing more care, or less', keys: ['healthLevel', 'spouseHealthLevel'], off: { healthLevel: 'typical', spouseHealthLevel: 'typical' },
      rel: function (p) { return p.healthEach && (p.healthFrom65 === null || (p.hasPartner && p.spouseHealthFrom65 === null)); },
      eg: function (p) { return p.hasPartner ? { healthLevel: 'more', spouseHealthLevel: 'more' } : { healthLevel: 'more' }; }, say: function (d) { return 'If ' + (d.hasPartner ? 'you both need' : 'you need') + ' more care than most people'; },
      val: function (p) { var n = { less: 'less care', typical: 'typical', more: 'more care' }, a = n[p.healthLevel], b = n[p.spouseHealthLevel]; return cap(!p.hasPartner ? a : a === b ? (a === 'typical' ? a : a + ' for both') : 'you ' + a + ', partner ' + b); },
      why: 'An ongoing condition or costly medicines means more. Few visits and no regular medicines means less.', usual: 'We counted typical bills.',
      fields: function (d, p) { return [0, 1].slice(0, p.hasPartner ? 2 : 1).map(function (i) { return pick(i ? 'spouseHealthLevel' : 'healthLevel', i ? 'Compared with others their age, your partner needs' : 'Compared with others your age, you need', '', [['less', 'Less care'], ['typical', 'About the same'], ['more', 'More care']]); }); } },
    medi: { grp: 'more', name: 'A different Medicare plan', keys: ['health65Plan', 'spouseHealth65Plan'], off: { health65Plan: 'auto', spouseHealth65Plan: 'auto' }, rel: function (p) { return kinds65(p).some(Boolean); },
      eg: function (p) { var k = kinds65(p), all = k.filter(Boolean).every(function (x) { return x === 'advantage'; }), o = {}; k.forEach(function (x, i) { if (x && (all || x !== 'advantage')) o[i ? 'spouseHealth65Plan' : 'health65Plan'] = all ? 'medigap' : 'advantage'; }); return o; },
      say: function (d, p) { var k = kinds65(d), was = kinds65(p), who = d.hasPartner && k[0] !== was[0] && k[1] !== was[1] ? 'you both have' : k[0] !== was[0] ? 'you have' : 'your partner has', x = who === 'your partner has' ? k[1] : k[0]; return 'If ' + who + (x === 'medigap' ? ' Medigap from 65 instead' : ' Medicare Advantage from 65 instead'); },
      val: function (p) { var n = { advantage: 'Medicare Advantage', medigap: 'Medigap', military: 'TRICARE For Life', retiree: 'teacher or government plan', partner: 'on a partner\u2019s plan' }, k = kinds65(p); return cap(k[0] === k[1] || !k[1] ? n[k[0]] || '' : k[0] ? 'you ' + n[k[0]] + ', partner ' + n[k[1]] : 'partner ' + n[k[1]]); },
      why: 'What covers you from 65. We use a typical yearly cost for each kind of plan. The plans aren\u2019t equal, so compare what each one covers before you go by price.',
      fields: function (d, p) { return kinds65(d).map(function (now, i) { return now && pick(i ? 'spouseHealth65Plan' : 'health65Plan', i ? 'From 65 your partner has' : 'From 65 you have', '', [['advantage', 'Medicare Advantage', 'A private plan that replaces Original Medicare. ' + usd(PR().HEALTH65.typical) + ' a year in all with typical care'],
        ['medigap', 'Medicare with Medigap', 'Extra insurance that pays most of what Medicare doesn\u2019t. ' + usd(PR().HEALTH65.medigap) + ' a year in all with typical care'], ['military', 'TRICARE For Life', 'From a military retirement'], ['retiree', (i ? 'Their' : 'My') + ' teacher or government plan', 'From ' + (i ? 'their' : 'my') + ' own career']]
        .concat(p.hasPartner ? [['partner', (i ? 'My' : 'My partner\u2019s') + ' teacher or government plan', i ? 'They\u2019re added to mine' : 'I\u2019m added to theirs']] : []), { tall: 1, now: now }); }); } },
    trim: { grp: 'more', name: 'Cutting back when savings are stretched', keys: ['enableGuardrails'], on: function (p) { return p.enableGuardrails; }, off: { enableGuardrails: false }, eg: function () { return { enableGuardrails: true }; },
      say: function (d) { return 'If you\u2019d live on up to ' + (100 - d.guardrailMinSpending) + '% less when savings are stretched'; }, val: function (p) { return p.enableGuardrails ? 'Up to ' + (100 - p.guardrailMinSpending) + '% less' : 'Never'; },
      why: function (p) { return 'With this on, the plan trims everyday spending when a year\u2019s bills, after Social Security and other income, would take more than ' + p.guardrailCeiling + '% of your savings. It wins the trims back once savings recover. It never goes below ' + p.guardrailMinSpending + '% of what you planned, which is ' + usd(p.spending * p.guardrailMinSpending / 100) + ' a year for you. The score goes up only because you\u2019d be living on less, sometimes for years, so add it only if you really could.'; },
      fields: function () { return []; } },
    raise: { grp: 'more', name: 'Your pay raises', keys: ['salaryGrowth', 'spouseSalaryGrowth'], rel: anyPay, off: { salaryGrowth: 2.5, spouseSalaryGrowth: 2.5 }, eg: function (p) { return forPaid(p, 'salaryGrowth', 'spouseSalaryGrowth', 1); },
      on: function (p) { return (paid(p, 0) && p.salaryGrowth !== 2.5) || (paid(p, 1) && p.spouseSalaryGrowth !== 2.5); },
      title: function (p) { return paid(p, 0) || !paid(p, 1) ? 'Your pay raises' : 'Your partner\u2019s pay raises'; },
      say: function (d) { return 'If ' + (paid(d, 0) ? 'your' : 'their') + ' raises average 1% a year, not 2.5%'; }, val: function (p) { return each(p, p.salaryGrowth, p.spouseSalaryGrowth, function (v) { return v + '% a year'; }); },
      why: function (p) { return 'How much ' + (paid(p, 0) && paid(p, 1) ? 'each of you is paid goes up in an average year, until you stop.' : paid(p, 0) ? 'your pay goes up in an average year, until you stop.' : 'their pay goes up in an average year, until they stop.'); }, usual: 'We assumed 2.5%.',
      fields: function (d, p) { return [paid(p, 0) && pct('salaryGrowth', 'Your raises, a year on average', '', 0, 10, 0.5, { precision: 1 }), paid(p, 1) && pct('spouseSalaryGrowth', 'Your partner\u2019s raises, a year on average', '', 0, 10, 0.5, { precision: 1 })]; } },
    dest: { grp: 'more', name: 'Where new savings go', keys: ['savingsDest', 'spouseSavingsDest'], off: { savingsDest: 'pretax', spouseSavingsDest: 'pretax' }, rel: function (p) { return (paid(p, 0) && p.savingsRate > 0) || (paid(p, 1) && p.spouseSavingsRate > 0); },
      on: function (p) { return (paid(p, 0) && p.savingsDest !== 'pretax') || (paid(p, 1) && p.spouseSavingsDest !== 'pretax'); },
      eg: function (p) { return forPaid(p, 'savingsDest', 'spouseSavingsDest', 'roth'); }, say: function () { return 'If what you save goes into Roth accounts'; },
      val: function (p) { return each(p, p.savingsDest, p.spouseSavingsDest, function (v) { return DEST_NAME[v]; }); },
      why: 'Pre-tax savings are taxed when you take them out. Roth savings are taxed now instead.', usual: 'We assumed pre-tax.',
      fields: function (d, p) { return [paid(p, 0) && pick('savingsDest', 'Your savings go to', '', DEST), paid(p, 1) && pick('spouseSavingsDest', 'Your partner\u2019s savings go to', '', DEST)]; } },
    gain: { grp: 'more', name: 'Growth in your other savings', keys: ['taxableGainRatio'], off: { taxableGainRatio: 60 }, rel: function (p) { return p.taxable > 0; }, eg: function () { return { taxableGainRatio: 20 }; },
      say: function (d) { return 'If only ' + d.taxableGainRatio + '% of that money is growth'; }, val: function (p) { return p.taxableGainRatio + '% growth'; },
      why: 'Outside retirement accounts, only growth is taxed when you sell. Cash has almost none.', usual: 'We assumed 60%.', fields: function () { return [pct('taxableGainRatio', 'Share of that money that is growth', 'A bank account is close to 0%.', 0, 100, 5, { precision: 0 })]; } },
    r55: { grp: 'more', name: 'Using a 401(k) before 59\u00bd', keys: ['rule55', 'spouseRule55'], off: { rule55: 'unsure', spouseRule55: 'unsure' }, rel: function (p) { return ME().rule55Relevant(p, 'user') || ME().rule55Relevant(p, 'spouse'); },
      on: function (p) { return (ME().rule55Relevant(p, 'user') && p.rule55 !== 'unsure') || (ME().rule55Relevant(p, 'spouse') && p.spouseRule55 !== 'unsure'); },
      eg: function (p) { return merge(ME().rule55Relevant(p, 'user') ? { rule55: 'all' } : {}, ME().rule55Relevant(p, 'spouse') ? { spouseRule55: 'all' } : {}); }, say: function () { return 'If it\u2019s all in the plan of the job you leave'; },
      val: function (p) { var a = [ME().rule55Relevant(p, 'user') && p.rule55, ME().rule55Relevant(p, 'spouse') && p.spouseRule55]; return a.indexOf('part') !== -1 ? 'No extra 10% on part of it' : a.indexOf('all') !== -1 ? 'No extra 10%' : 'Extra 10% counted'; },
      why: 'Taking 401(k) money out before 59\u00bd usually costs an extra 10%. If you leave a job at 55 or later, that job\u2019s plan may waive it.', usual: 'We counted the 10%.',
      fields: function (d, p) { return ['user', 'spouse'].map(function (w) { var k = w === 'user' ? 'rule55' : 'spouseRule55'; return ME().rule55Relevant(p, w) && pick(k, w === 'user' ? 'Is all your pre-tax money in the plan of the job you\u2019ll leave?' : 'Is all your partner\u2019s pre-tax money in the plan of the job they\u2019ll leave?', '',
        [['all', 'Yes'], ['no', 'No'], ['unsure', 'Not sure']].concat(p[k] === 'part' ? [['part', 'Part of it']] : [])); }); } },
    help: { grp: 'more', name: 'Help paying for insurance before 65', keys: ['healthIncome'], on: function (p) { return p.healthIncome !== null; }, off: { healthIncome: null }, rel: function (p) { return ME().healthCosts(p).buying.length > 0; },
      eg: function (p) { return { healthIncome: p.hasPartner ? 60000 : 45000 }; }, say: function (d) { return 'If your income then is ' + usd(d.healthIncome) + ' a year'; }, val: function (p) { return p.healthIncome === null ? 'None counted' : 'At ' + usd(p.healthIncome); },
      why: function (p) { return 'There\u2019s help with the price of a plan you buy, up to an income of ' + usd(ME().healthHelpLimit(p)) + ' for ' + (p.hasPartner ? 'two people' : 'one person') + '. One dollar over ends all of it. Pay, pensions, Social Security, 401(k) withdrawals and gains all count, so be careful with this one.'; },
      fields: function (d, p) { return [num('healthIncome', p.hasPartner ? 'Your income together, a year' : 'Your income a year', 'In the years you\u2019re buying a plan.', { max: 1000000 })]; } },

    end: { grp: 'assume', name: 'How long the plan lasts', keys: ['endAge'], eg: function (p) { return { endAge: Math.min(110, p.endAge + 3) }; }, eg2: function (p) { return { endAge: Math.max(p.retireAge + 1, p.endAge - 3) }; }, say: function (d) { return 'To age ' + d.endAge; }, val: function (p) { return 'To age ' + p.endAge; },
      why: 'Nobody knows this one. A longer plan is a safer test, because running out late in life is the hardest time to fix it.', fields: function (d, p) { return [age('endAge', 'The age the plan should reach', '', p.retireAge + 1, 110)]; } },
    infl: rate('How fast prices rise', 'inflation', 0, 8, 0.5, 0.5, 'Prices rise, a year', 'Everyday prices. A higher number usually makes the test harder. It can go the other way if you live mostly on Social Security, because that rises with prices and health costs have a rate of their own.'),
    stock: rate('What stocks earn', 'stockReturn', 3, 12, 0.5, -1, 'Stocks earn, in an average year', 'The average year, before inflation. Real years swing a lot around it, and Compass counts those swings.'),
    hinfl: rate('How fast health costs rise', 'healthcareInflation', 0, 12, 0.5, 1, 'Health costs rise, a year', 'Health costs have usually risen faster than other prices.'),
    bond: rate('What bonds earn', 'bondReturn', 1, 7, 0.5, -1, 'Bonds earn, in an average year', 'The average year, before inflation.'),
    swing: { grp: 'assume', name: 'How much markets swing', keys: ['stockVol', 'bondVol'], eg: function (p) { return { stockVol: Math.min(30, p.stockVol + 3) }; }, eg2: function (p) { return { stockVol: Math.max(8, p.stockVol - 3) }; }, say: function (d) { return 'Stocks at ' + d.stockVol + '%'; },
      val: function (p) { return 'Stocks ' + p.stockVol + '%, bonds ' + p.bondVol + '%'; }, why: 'The size of a normal year\u2019s ups and downs. Bigger swings usually hurt a plan that works, and can help one that\u2019s already short of money.',
      fields: function () { return [pct('stockVol', 'Stocks swing by', '', 8, 30, 1, { precision: 0 }), pct('bondVol', 'Bonds swing by', '', 1, 15, 0.5, { precision: 1 })]; } },
    cover: { grp: 'assume', name: 'Covering your partner too', keys: ['coverPartner'], rel: function (p) { return p.hasPartner && p.spouseAge < p.currentAge; }, eg: function (p) { return { coverPartner: !p.coverPartner }; }, say: function (d) { return d.coverPartner ? 'Until they\u2019re ' + d.endAge : 'If you don\u2019t'; },
      val: function (p) { return p.coverPartner ? 'Until they\u2019re ' + p.endAge : 'No'; }, why: 'Your partner is younger, so the plan can keep going until they reach the same age.', fields: function (d, p) { return [pick('coverPartner', 'Keep going until your partner is ' + p.endAge + '?', '', YESNO)]; } },
    brack: rate('How fast tax brackets rise', 'bracketGrowth', 0, 5, 0.5, -0.5, 'Tax brackets rise, a year', 'The government raises tax brackets with prices each year.'),
    rates: { grp: 'assume', name: 'Future tax rates', keys: ['enableTCJASunset'], eg: function (p) { return { enableTCJASunset: !p.enableTCJASunset }; }, say: function (d) { return d.enableTCJASunset ? 'If taxes go up' : 'If they stay as they are'; }, val: function (p) { return p.enableTCJASunset ? 'Higher' : 'Same as today'; },
      why: 'Turn this on to test what happens if Congress raises income taxes.', fields: function () { return [pick('enableTCJASunset', 'Assume higher tax rates?', '', YESNO)]; } },
    ssjob: { grp: 'assume', name: 'Social Security tax on your pay', keys: ['jobNoSS', 'spouseJobNoSS'], rel: anyPay,
      eg: function (p) { return paid(p, 0) ? { jobNoSS: !p.jobNoSS } : { spouseJobNoSS: !p.spouseJobNoSS }; }, eg2: function (p) { return paid(p, 0) && paid(p, 1) ? { spouseJobNoSS: !p.spouseJobNoSS } : null; },
      say: function (d, p) { var mine = d.jobNoSS !== p.jobNoSS; return 'If ' + (mine ? 'your job ' : 'your partner\u2019s job ') + ((mine ? d.jobNoSS : d.spouseJobNoSS) ? 'skips it' : 'takes it out'); },
      val: function (p) { var a = paid(p, 0) && p.jobNoSS, b = paid(p, 1) && p.spouseJobNoSS; return !a && !b ? 'Paid, as in most jobs' : !p.hasPartner || !paid(p, 1) ? 'Not paid' : !paid(p, 0) ? 'Your partner doesn\u2019t pay it' : a && b ? 'Neither of you pays it' : a ? 'You don\u2019t pay it' : 'Your partner doesn\u2019t pay it'; },
      why: 'Some public jobs, including many Texas school districts, don\u2019t take it out of your pay.',
      fields: function (d, p) { return [paid(p, 0) && pick('jobNoSS', 'Does your job skip Social Security tax?', '', YESNO), paid(p, 1) && pick('spouseJobNoSS', 'Does your partner\u2019s job skip it?', '', YESNO)]; } },
    prior: { grp: 'assume', name: 'Last year\u2019s pay', keys: ['priorYearWages', 'spousePriorYearWages'], rel: function (p) { return (paid(p, 0) && p.currentAge >= 50) || (paid(p, 1) && p.spouseAge >= 50); },
      own: function (p) { return (paid(p, 0) && p.currentAge >= 50 && p.priorYearWages !== p.salary) || (paid(p, 1) && p.spouseAge >= 50 && p.spousePriorYearWages !== p.spouseSalary); }, reset: function (p) { return { priorYearWages: p.salary, spousePriorYearWages: p.spouseSalary }; },
      val: function (p) { return ITEMS.prior.own(p) ? 'Your number' : 'Same as this year'; }, why: 'Only used for a rule about extra 401(k) savings after 50.',
      fields: function (d, p) { return [paid(p, 0) && p.currentAge >= 50 && num('priorYearWages', 'Your pay last year', '', { max: 1000000, step: 5000 }), paid(p, 1) && p.spouseAge >= 50 && num('spousePriorYearWages', 'Your partner\u2019s pay last year', '', { max: 1000000, step: 5000 })]; } },
    conv: { grp: 'assume', name: 'Moving pre-tax money to Roth', keys: ['enableRothConversion', 'rothConversionAmount', 'rothConversionStartAge', 'rothConversionEndAge'], reset: function () { return { enableRothConversion: false }; }, own: function (p) { return p.enableRothConversion; },
      rel: function (p) { return p.userPreTax > 0 || p.spousePreTax > 0 || p.enableRothConversion; }, eg: function (p) { return p.enableRothConversion ? null : convEg(p); }, say: function (d) { return usd(d.rothConversionAmount) + ' a year until ' + d.rothConversionEndAge; },
      val: function (p) { return p.enableRothConversion ? usd(p.rothConversionAmount) + ' a year' : 'None'; }, why: 'Some people do this in low-tax years to pay less tax later.', fix: function (d) { return merge(d, { rothConversionEndAge: Math.max(d.rothConversionEndAge, d.rothConversionStartAge) }); },
      fields: function (d, p) { var on = d.enableRothConversion; return [pick('enableRothConversion', 'Count it?', '', YESNO), on && num('rothConversionAmount', 'How much a year', '', { max: 500000, step: 5000 }), on && age('rothConversionStartAge', 'From your age', '', p.currentAge, lastAge(p)), on && age('rothConversionEndAge', 'To your age', '', d.rothConversionStartAge, lastAge(p))]; } }
  };
  function convEg(p) { return { enableRothConversion: true, rothConversionAmount: 20000, rothConversionStartAge: p.retireAge, rothConversionEndAge: Math.min(Math.max(p.retireAge, 72), lastAge(p)) }; }
  // An assumption that is one percentage. by = how far the first example moves it; the second goes the other way.
  function rate(name, k, min, max, step, by, label, why) {
    var go = function (p, d) { var o = {}; o[k] = Math.round(Math.max(min, Math.min(max, p[k] + d)) * 100) / 100; return o; };
    return { grp: 'assume', name: name, keys: [k], eg: function (p) { return go(p, by); }, eg2: function (p) { return go(p, -by); }, say: function (d) { return 'At ' + d[k] + '%'; }, val: function (p) { return p[k] + '% a year'; }, why: why, fields: function () { return [pct(k, label, '', min, max, step, { precision: 1 })]; } };
  }
  var ORDER = ['end', 'infl', 'stock', 'hinfl', 'mix', 'bond', 'swing', 'cover', 'rates', 'brack', 'conv', 'raise', 'dest', 'gain', 'ssjob', 'prior'];
  // Settings that only the eight chapters write ("Every setting"): finer points of a detail, and two of the health boxes.
  var ELSEWHERE = ['employerContributionDest', 'spouseEmployerContributionDest', 'partTimeType', 'spousePartTimeType', 'rule55Amount', 'spouseRule55Amount', 'guardrailCeiling', 'guardrailFloor', 'guardrailAdjustment', 'guardrailMinSpending', 'numPaths'];

  function rel(id, p) { return !ITEMS[id].rel || !!ITEMS[id].rel(p); }
  // Is this detail in the plan already? (A detail with no switch of its own counts once it differs from Compass's number.)
  function isOn(id, p) { var it = ITEMS[id]; return it.on ? !!it.on(p) : it.off ? Object.keys(it.off).some(function (k) { return (!/^spouse/.test(k) || p.hasPartner) && p[k] !== it.off[k]; }) : false; }
  // Has the person changed an assumption?
  function isOwn(id, p) { var it = ITEMS[id], D = ME().DEFAULTS; return it.grp === 'more' ? isOn(id, p) : it.own ? !!it.own(p) : it.keys.some(function (k) { return (!/^spouse/.test(k) || p.hasPartner) && p[k] !== D[k]; }); }
  function resetPatch(id, p) { var it = ITEMS[id], D = ME().DEFAULTS, o = {}; if (it.reset) return it.reset(p); it.keys.forEach(function (k) { o[k] = D[k]; }); return o; }
  function details() { return Object.keys(ITEMS).filter(function (id) { return ITEMS[id].grp === 'more'; }); }
  function added(p) { return details().filter(function (id) { return rel(id, p) && isOn(id, p); }); }
  function left(p) { return details().filter(function (id) { return rel(id, p) && !isOn(id, p); }); }
  function filled(p) { return ORDER.filter(function (id) { return rel(id, p) && !(ITEMS[id].grp === 'more' && isOn(id, p)); }); }
  function title(id, p) { return ITEMS[id].title ? ITEMS[id].title(p) : ITEMS[id].name; }
  function why(id, p) { var it = ITEMS[id], w = typeof it.why === 'function' ? it.why(p) : it.why; return it.usual && !isOn(id, p) ? w + ' ' + it.usual : w; }
  // The plan with an example in it, exactly as adding it would store it. null = there is no such example.
  function withExample(id, p, second) { var it = ITEMS[id], f = second ? it.eg2 : it.eg, o = f && f(p); return o ? stored(p, merge(p, o)) : null; }
  // As adding it would store it: an answer about what goes on is dropped where the change makes it about other income (MockEngine.leftAfter).
  function stored(p, d) { return norm(ME().leftAfter ? ME().leftAfter(p, d) : d); }
  // What other values of one filled-in number are worth trying: [{ words, plan }]. plan null = the same plan, so no change.
  function examples(id, p) {
    if (ITEMS[id].grp === 'more' && isOn(id, p)) return [];
    return [false, true].map(function (x) { var d = withExample(id, p, x); return d && { words: ITEMS[id].say(d, p), plan: same(d, p) ? null : d }; }).filter(Boolean);
  }
  function same(a, b) { return JSON.stringify(a) === JSON.stringify(b); }
  // A detail being tried is only the settings it moved, laid over the plan as it is now: an answer that changes meanwhile, in another
  // tab, is kept. opening = where a detail starts: its example, or what the plan holds.
  function opening(id, p) { var it = ITEMS[id]; return it.grp === 'more' && !isOn(id, p) ? it.eg(p) : it.start ? it.start(p) : {}; }
  function trying(id, p, c) { var it = ITEMS[id], d = merge(p, c); return stored(p, it.fix ? it.fix(d) : d); }
  function change(id, p, c, k, v) {
    var it = ITEMS[id], o = merge(c, {}), d = merge(p, c); o[k] = v; d[k] = v;
    if (it.fix) { var f = it.fix(d); it.keys.forEach(function (x) { if (f[x] !== d[x]) o[x] = f[x]; }); }
    return o;
  }
  // Only the settings the change moved, so it can be laid over whatever the plan holds by then.
  function patchOf(p, d) { var o = {}; Object.keys(d).forEach(function (k) { if (d[k] !== p[k]) o[k] = d[k]; }); return o; }
  // Biggest first, whichever way it moves the score. Under 3 points is "you can skip these".
  function rank(list) { return list.slice().sort(function (a, b) { return Math.abs(b.m) - Math.abs(a.m); }); }

  // The count of questions a person meets, for the opening screen's promise (tested). Recaps and headings aren't questions.
  function count(p, open) { var n = 0; STEPS.forEach(function (s, i) { fields(i, p, open).forEach(function (f) { n += f.t === 'part' ? 0 : f.t === 'health' ? (p.hasPartner ? 2 : 1) : 1; }); }); return n; }
  // Notes written for the eight chapters name their boxes. The short path words two of those boxes differently.
  function relabel(text) { return text && text.replace(/\u201cPartner retires at\u201d/g, '\u201cThe age they\u2019ll stop working\u201d').replace(/\u201cYou retire at\u201d/g, '\u201cThe age you\u2019ll stop working\u201d')
    .replace(/in \u201c(Salary & contributions|Your home|Spending|Guaranteed income)\u201d/g, function (m, c) { return 'in \u201c' + STEPS[c === 'Salary & contributions' ? 1 : c === 'Guaranteed income' ? 4 : 2].title + '\u201d'; }); }   // V20.8
  var CHAPTER_OF = [0, 1, 3, 3, 4], STEP_OF = [0, 1, 1, 2, 4, 2, 0, 0];   // switching between the two views keeps your place

  // ---- scores in the background --------------------------------------------------------
  // The same scoreAsync the opening screen uses, in up to three workers, so a phone never freezes while it works through the list.
  var Pool = (function () {
    var done = new Map(), queue = [], pool = [], small = null, mode = 'off', heard = [], src = '', stopSlow = null, KEEP = 600;
    // V20.10: kind 'left' = the list of scores for one of a couple alone (MockEngine.survivorAsync); anything else is the plan's own score.
    // V20.18: 'split' = how its simulations end, with and without automatic cuts (MockEngine.outcomesAsync).
    var OTHER = { left: 1, split: 1 };
    function key(p, kind) { return (OTHER[kind] ? kind + ':' : '') + JSON.stringify(p); }
    function tell() { heard.slice().forEach(function (f) { f(); }); }
    // The oldest scores go first; anything on screen was asked for more recently (see want).
    function land(k, r) { if (k.slice(0, 5) === 'left:' && !Array.isArray(r)) r = null;      // an older worker file answers with one score
      if (k.slice(0, 6) === 'split:' && !(r && r.plan && r.out)) r = null;
      done.delete(k); done.set(k, r || { failed: true }); while (done.size > KEEP) done.delete(done.keys().next().value); pump(); tell(); }
    function give(r) { return r && { score: r.successRate, exact: r.successExact, verdict: r.verdict, word: r.verdictWord, lasts: r.lasts }; }
    function boot() {
      mode = 'start';
      try {
        var n = Math.max(1, Math.min(3, ((win.navigator || {}).hardwareConcurrency || 2) - 1));
        for (var i = 0; i < n; i++) (function () {
          var w = { w: new win.Worker(src), busy: null, ok: false, late: 0 }; pool.push(w);
          w.w.onmessage = function (e) {
            if (e.data.ready !== undefined) { if (!e.data.ready || !e.data.shares) return fail();      // V20.11: an older copy would score every pension at half
              w.ok = true; mode = 'fast'; pump(); return; }
            win.clearTimeout(w.late); w.busy = null; land(e.data.key, e.data.r);
          };
          w.w.onerror = fail; w.w.postMessage('hello');
        })();
        win.setTimeout(function () { if (mode === 'start') fail(); }, 9000);
      } catch (e) { fail(); }
    }
    // No workers here (an old browser, a file that didn't load, or one that stopped answering): the page works through the list
    // itself, a slice at a time.
    function fail() {
      if (mode === 'slow') return;
      pool.forEach(function (w) { win.clearTimeout(w.late); if (w.busy) queue.unshift(w.busy); try { w.w.terminate(); } catch (e) {} });
      pool = []; mode = 'slow'; pump();
    }
    function pump() {
      if (mode === 'fast') pool.forEach(function (w) {
        if (!w.ok || w.busy || !queue.length) return;
        w.busy = queue.shift(); w.late = win.setTimeout(fail, OTHER[w.busy.kind] ? 120000 : 60000); w.w.postMessage({ key: w.busy.key, plan: w.busy.plan, kind: w.busy.kind });
      });
      if (mode === 'slow' && !small && queue.length) {
        var q = small = queue.shift();
        try { stopSlow = OTHER[q.kind] ? ME()[q.kind === 'left' ? 'survivorAsync' : 'outcomesAsync'](q.plan, function (r) { small = null; land(q.key, r); }) : ME().scoreAsync(q.plan, function (r) { small = null; land(q.key, give(r)); }); } catch (e) { small = null; land(q.key, null); }
      }
    }
    return {
      split: true,                                        // V20.18: understands kind 'split'. results-page.jsx asks for a reload beside an older copy.
      kinds: true,                                        // V20.10: understands `kind`. two-scores.jsx stays out of the way of an older copy of this file.
      setup: function (url) { src = url; },
      on: function (f) { heard.push(f); return function () { heard = heard.filter(function (g) { return g !== f; }); }; },
      peek: function (p, kind) { return done.get(key(p, kind)) || null; },
      // The answer if it's known, otherwise null, and everyone listening hears when it lands. who = the part of the page asking.
      want: function (p, who, first, kind) {
        var k = key(p, kind), r = done.get(k); if (r) { done.delete(k); done.set(k, r); return r; }
        if (mode === 'off') boot();
        var q = queue.concat(small || [], pool.map(function (w) { return w.busy; })).filter(function (x) { return x && x.key === k; })[0];
        // Only a new asker moves it up: the couple's list asks again on every redraw, and used to push ahead of a detail someone had open.
        if (q) { var had = q.who.indexOf(who) !== -1; if (!had) q.who.push(who); if (first && !had && queue.indexOf(q) > 0) { queue.splice(queue.indexOf(q), 1); queue.unshift(q); } }
        else { q = { key: k, plan: p, kind: kind, who: [who] }; if (first) queue.unshift(q); else queue.push(q); pump(); }
        return null;
      },
      // This part of the page no longer needs its scores: the plan changed, or a detail closed. What others asked for stays.
      drop: function (who) {
        var on = function (q) { q.who = q.who.filter(function (x) { return x !== who; }); return q.who.length > 0; };
        queue = queue.filter(on);
        if (small && !on(small)) { if (stopSlow) stopSlow(); small = null; pump(); }
      },
      mode: function () { return mode; }
    };
  })();

  var api = { engine: null, refresh: null, ScorePool: Pool, ShortStart: {
    STEPS: STEPS, ITEMS: ITEMS, ORDER: ORDER, ELSEWHERE: ELSEWHERE, CHAPTER_OF: CHAPTER_OF, STEP_OF: STEP_OF,
    fields: fields, spendTotal: spendTotal, missing: missing, firstMissing: firstMissing, stepFor: stepFor, write: write, settle: settle, healthOpen: healthOpen, count: count, relabel: relabel, leftLabel: leftLabel, LEFT: LEFT, LEFT_HELP: LEFT_HELP,
    rel: rel, isOn: isOn, isOwn: isOwn, resetPatch: resetPatch, added: added, left: left, filled: filled, title: title, why: why, withExample: withExample, examples: examples,
    opening: opening, trying: trying, change: change, patchOf: patchOf, rank: rank, same: same, norm: norm, usd: usd } };
  return api;
});
