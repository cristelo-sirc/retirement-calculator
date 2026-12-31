// real-engine.js — V19.21 adapter
// Drop-in replacement for mock-engine.js: exposes the SAME window.MockEngine API
// the mockup screens read, but compute() runs the app's REAL Monte Carlo
// (window.simulatePath from engine.js) and reshapes the output into the §12 shape.
//
// engine.js is injected AFTER DOMContentLoaded so its two DOM-init listeners never
// fire (they would error against the mockup DOM). Its math functions are global and
// pure, so simulatePath / calculateSustainableSpending are callable directly.

(function () {
  // ---- Load the real engine's math (no DOM init) -------------------------------
  window._engineReady = new Promise(function (resolve) {
    document.addEventListener('DOMContentLoaded', function () {
      var s = document.createElement('script');
      s.src = 'engine.js?v=20.19';
      // V19.20 (F5): a script with a syntax error, or one that throws at top level, still
      // fires 'load'. Ready means the math actually arrived, not merely that a file did.
      s.onload = function () {
        var ok = typeof window.simulatePath === 'function';
        if (!ok) console.error('real-engine: engine.js loaded but simulatePath is missing');
        resolve(ok);
      };
      s.onerror = function () { console.error('real-engine: failed to load engine.js'); resolve(false); };
      document.head.appendChild(s);
    });
  });

  // ---- Defaults (mock param shape) ---------------------------------------------
  // Conventions: $ amounts are ANNUAL except mortgagePayment + monthlyRent (MONTHLY,
  // engine multiplies these by 12). Percentages are WHOLE NUMBERS (e.g. 12 = 12%);
  // the adapter divides them by 100. Every value below mirrors the verified engine
  // default so an untouched questionnaire reproduces the legacy baseline exactly.
  // V20.1: the standard Medicare Part B premium (CMS, 2027), the ONE place the sample plan and the
  // after-65 health note read it from. Must be for the same year as engine.js (tested).
  var PART_B = { year: 2027, monthly: 209.40, annual: 2513 };   // 209.40 x 12 = 2,512.80
  // V20.4 (Cris, 2026-12-25): what a typical person pays a year from 65, in PART_B's year. Both are worked out the same way: the
  // Part B premium (2,513) + average plan premiums at today's prices + 900 of copays, drugs and dental. That 900 is the MEDIAN,
  // because a few very large bills pull an average up: $800 in 2024 dollars for both kinds of coverage (Wharton WP2025-10,
  // Table 1), brought forward by our own estimate.
  //   typical = Medicare Advantage, the commonest coverage: + 144 plan premium (CMS, $12 a month for 2027) = 3,557.
  //   medigap = a Plan G supplement: + 2,966 (KFF, $194 a month in 2025, up 13% a year since) + 432 drug plan (CMS, $36) = 6,811.
  // The study's own totals ($4,400 and $6,400 in 2024 dollars) rest on premiums people reported in 2020, so they aren't used.
  // Yearly refresh: rework both, and see SAMPLE_MARK. plan-refresh.js holds the same numbers (tested).
  var HEALTH65 = { typical: 3600, medigap: 6800 };
  // V20.5 (Cris, 2026-12-26): prices for a health cost of each person's own, by the plan that covers them. One person, one year,
  // in PART_B's year. Read by healthCosts below. Yearly refresh: rework every line from the source it names.
  var HEALTH = {
    // What a person pays for care on top of premiums. typical is the 900 above. less (about 1 in 4 pay this little), more (1 in 4)
    // and most (1 in 10) are OUR estimates, stretched from the study's median and 1-in-10 totals. TRICARE limits what a family pays.
    bills: { less: 400, typical: 900, more: 2000, most: 4500 }, militaryBills: { less: 200, typical: 400, more: 900, most: 1500 },
    military: 396,                               // TRICARE Prime, retired, for each of a couple (TRICARE 2027 costs sheet)
    // TRS-Care 2027 premiums x 12. "The TRS retiree's Medicare eligibility status determines premiums, regardless of their dependents'
    // Medicare eligibility status": BOTH prices follow the teacher's own age, never the spouse's. Under 65: 200 alone, 689 with a
    // spouse. From 65: 50 alone, 230 with a spouse. The spouse's part is the difference.
    teacher: 2400, teacherSpouse: 5868, teacher65: 600, teacherSpouse65: 2160,
    job: 3600,                                   // adding a spouse to a job plan: our estimate for 2027 (MEPS employer survey 2024, brought forward)
    // Adding a spouse to a Texas teacher's plan while the teacher still works: TRS-ActiveCare Primary 2026-27, San Antonio region, 1,348 a
    // month with a spouse less 499 alone. Houston's and Wichita Falls's regions: 968 and 966. Districts pay the same for every tier (417 there), so a spouse is all extra.
    school: 10188,
    buyAt40: 703,                                // a month: KFF's 2027 national average for the benchmark plan at 40, priced at other ages by AGE_CURVE
    advantage: 144, medigap: 3398,               // the plan premiums in HEALTH65 above (2,966 + 432)
    poverty: [15960, 21640],                     // 2026 poverty line for one and two people, which 2027 premium help is based on
    // Share of income a household is expected to pay (IRS Rev. Proc. 2026-26): [from, to, % at from, % at to], in poverty lines.
    helpBands: [[1, 1.33, 2.15, 2.15], [1.33, 1.5, 3.23, 4.3], [1.5, 2, 4.3, 6.78], [2, 2.5, 6.78, 8.66], [2.5, 3, 8.66, 10.22], [3, 4, 10.22, 10.22]]
  };
  // The federal age curve marketplace plans must use, from 21 (1.000) to 64 (3.000).
  var AGE_CURVE = [1, 1, 1, 1, 1.004, 1.024, 1.048, 1.087, 1.119, 1.135, 1.159, 1.183, 1.198, 1.214, 1.222, 1.23, 1.238, 1.246, 1.262, 1.278, 1.302, 1.325,
    1.357, 1.397, 1.444, 1.5, 1.563, 1.635, 1.706, 1.786, 1.865, 1.952, 2.04, 2.135, 2.23, 2.333, 2.437, 2.548, 2.603, 2.714, 2.81, 2.873, 2.952, 3];
  var DEFAULTS = {
    hasPartner: true,
    currentAge: 55, retireAge: 65, endAge: 92, spouseAge: 53, spouseRetireAge: 65,
    // V20.3: a plan for two runs until the YOUNGER partner reaches the plan-to age (planEndAge). On for
    // new plans. A plan saved before V20.3 has no such key and reads as off (normalizeParams), so its
    // length never changes by itself; Results offers to turn it on.
    coverPartner: true,

    userPreTax: 520000, userRoth: 120000, spousePreTax: 180000, spouseRoth: 40000, taxable: 90000,

    salary: 145000, priorYearWages: 145000, savingsRate: 12, employerContributionRate: 0,
    savingsDest: 'pretax', employerContributionDest: 'pretax',
    spouseSalary: 78000, spousePriorYearWages: 78000, spouseSavingsRate: 6, spouseEmployerContributionRate: 0,
    spouseSavingsDest: 'pretax', spouseEmployerContributionDest: 'pretax',
    // V19.18: per-person expected annual pay increase (whole-number %). Salaries used to
    // compound at the plan's inflation rate; DEFAULTS inflation is 2.5, so 2.5 here keeps
    // an untouched plan's math byte-identical (regression gate 64 holds by construction).
    salaryGrowth: 2.5, spouseSalaryGrowth: 2.5,

    spending: 115000, inflation: 2.5, legacyGoal: 0,
    // V20.4: health costs after 65 start at what a typical person pays, marked as an example. From V20.0 to V20.3 it was the
    // Part B premium ALONE, and most people left it there.
    healthcare: 8000, healthcare65: HEALTH65.typical, healthcareInflation: 5.0,         // healthcare = pre-65, annual/person
    // V20.5: a cost for each person, from the plan that covers them. healthEach false = the two amounts above, for both people:
    // every plan from before V20.5 until its owner answers, and the sample. While it's true those two only mirror the averages, so
    // that V20.4 would open the plan close to where it was. null = Compass's estimate; a number is the person's own.
    healthEach: false, healthPlan: 'ask', spouseHealthPlan: 'ask', health65Plan: 'auto', spouseHealth65Plan: 'auto',
    healthLevel: 'typical', spouseHealthLevel: 'typical', healthBefore: null, spouseHealthBefore: null,
    healthFrom65: null, spouseHealthFrom65: null, healthIncome: null,
    enableSpendingReduction: false, spendingReductionAge: 75, spendingReductionPercent: 20,

    ssBenefit: 33600, ssClaimAge: 67, spouseSS: 22800, spouseClaimAge: 67,  // annual
    // V20.3: RETIRED. The spousal top-up is Social Security's rule, not a choice, so every couple gets it
    // (mapToReal) and nothing reads this. The key stays so that a V20.2 rollback finds the old setting.
    enableSpousalBenefit: false,

    pension: 0, pensionStartAge: 65, enablePensionCOLA: false,              // annual
    spousePension: 0, spousePensionStartAge: 65, enableSpousePensionCOLA: false,
    // V20.11: the share (%) of each person's pension, and of any annuity or rent, that goes on to the one left. null = not
    // answered, or "Not sure": the second score counts SURVIVOR.pension and says it's a guess. The first score never reads these.
    pensionLeft: null, spousePensionLeft: null,

    enablePartTime: false, partTimeIncome: 0, partTimeStartAge: 65, partTimeEndAge: 70,  // annual — YOUR part-time channel
    // V19.10: second, independent part-time channel for the partner (supersedes V19.9's
    // partTimeOwner selector — old plans with partTimeOwner:'spouse' are migrated in normalizeParams).
    spouseEnablePartTime: false, spousePartTimeIncome: 0, spousePartTimeStartAge: 65, spousePartTimeEndAge: 70,  // annual
    // V20.0 (S2): what the other-income channel is. 'work' = job/consulting pay (counts toward the
    // Social Security earnings test and payroll tax); 'other' = pension, annuity or rental income
    // (does not). Absent in older plans -> 'work', which is exactly how they were modeled before.
    partTimeType: 'work', spousePartTimeType: 'work',
    // V20.0 (S3): a job that does NOT pay Social Security tax (Medicare only). Off = covered,
    // the usual case; older plans have no key -> off.
    jobNoSS: false, spouseJobNoSS: false,
    // V20.0 (S4): Rule of 55 answer per person, asked only when they retire at 54-59 with pre-tax
    // savings. 'all' | 'part' (rule55Amount = how much) | 'no' | 'unsure'. 'unsure' (the default,
    // and every older plan) is modeled cautiously as 'no' -- the 10% applies -- and Results shows
    // how much the answer matters.
    rule55: 'unsure', rule55Amount: 0, spouseRule55: 'unsure', spouseRule55Amount: 0,

    enableWindfall: false, windfallAmount: 0, windfallAge: 70,
    enableRothConversion: false, rothConversionAmount: 0, rothConversionStartAge: 65, rothConversionEndAge: 72,

    // V20.4: mortgagePayment is the WHOLE house payment. paymentIncludes says whether property tax and insurance are inside
    // it: 'yes' | 'no' | 'ask' (not answered yet, counted like 'no', and Results asks). See loanPart.
    housingType: 'own', mortgagePayment: 0, paymentIncludes: 'ask', mortgageLastAge: 70, propertyTax: 0, monthlyRent: 0,  // mortgage/rent MONTHLY, propertyTax annual

    stockAllocation: 60, enableGlidePath: true, glidePathEndStock: 40,
    stockReturn: 7.0, bondReturn: 3.5, stockVol: 17, bondVol: 6.0,

    enableGuardrails: false, guardrailCeiling: 6.0, guardrailFloor: 4.0, guardrailAdjustment: 10,
    guardrailMinSpending: 75,  // V19.21: % of planned spending guardrail cuts may never go below

    bracketGrowth: 2.5, enableTCJASunset: false, stateTaxRate: 0, taxableGainRatio: 60,

    numPaths: 5000            // Monte Carlo paths — SINGLE SOURCE for every screen's odds (user-editable in Advanced)
  };

  // ---- Validation / normalization (V18.10, extended V18.11) -------------------
  // Defends every entry point (loaded files, localStorage, live params) against bad
  // types, out-of-range values, contradictory ages, and a runaway path count that
  // could freeze the browser. Coerces each known field by its DEFAULT's type, clamps
  // numerics (RANGES where an upper bound matters), validates string enums, and fixes
  // age ordering. Unknown keys are dropped. Idempotent: in-range params pass through
  // unchanged, so an untouched DEFAULTS plan reproduces the prior baseline exactly.
  var RANGES = {
    currentAge: [18, 100], retireAge: [19, 101], endAge: [20, 110],
    spouseAge: [0, 100], spouseRetireAge: [0, 101],
    ssClaimAge: [62, 70], spouseClaimAge: [62, 70],
    pensionStartAge: [40, 100], spousePensionStartAge: [40, 100],
    partTimeStartAge: [40, 100], partTimeEndAge: [40, 110],
    spousePartTimeStartAge: [40, 100], spousePartTimeEndAge: [40, 110],
    windfallAge: [0, 110], rothConversionStartAge: [0, 110], rothConversionEndAge: [0, 110],
    spendingReductionAge: [0, 110], mortgageLastAge: [0, 110],
    inflation: [0, 20], healthcareInflation: [0, 30],
    savingsRate: [0, 100], employerContributionRate: [0, 100],
    spouseSavingsRate: [0, 100], spouseEmployerContributionRate: [0, 100],
    priorYearWages: [0, 5000000], spousePriorYearWages: [0, 5000000],
    salaryGrowth: [0, 10], spouseSalaryGrowth: [0, 10],
    stockAllocation: [0, 100], glidePathEndStock: [0, 100],
    stockReturn: [0, 30], bondReturn: [0, 30], stockVol: [0, 60], bondVol: [0, 40],
    bracketGrowth: [0, 20], stateTaxRate: [0, 60], taxableGainRatio: [0, 100],
    guardrailCeiling: [0, 30], guardrailFloor: [0, 30], guardrailAdjustment: [0, 100],
    guardrailMinSpending: [50, 100],
    spendingReductionPercent: [0, 100], numPaths: [500, 10000],
    healthBefore: [0, 60000], spouseHealthBefore: [0, 60000], healthFrom65: [0, 60000], spouseHealthFrom65: [0, 60000], healthIncome: [0, 1000000],   // V20.5
    pensionLeft: [0, 100], spousePensionLeft: [0, 100]   // V20.11
  };
  var ENUMS = {
    savingsDest: ['pretax', 'roth', 'split'], spouseSavingsDest: ['pretax', 'roth', 'split'],
    employerContributionDest: ['pretax', 'roth'], spouseEmployerContributionDest: ['pretax', 'roth'],
    housingType: ['own', 'rent'], paymentIncludes: ['yes', 'no', 'ask'],   // V20.4
    partTimeType: ['work', 'other'], spousePartTimeType: ['work', 'other'],   // V20.0 (S2)
    rule55: ['all', 'part', 'no', 'unsure'], spouseRule55: ['all', 'part', 'no', 'unsure'],   // V20.0 (S4)
    // V20.5: whose plan covers a person until 65. 'partner' = the other person's plan; 'own' = one they buy.
    healthPlan: ['ask', 'military', 'retiree', 'job', 'partner', 'own', 'unsure'], spouseHealthPlan: ['ask', 'military', 'retiree', 'job', 'partner', 'own', 'unsure'],
    health65Plan: ['auto', 'advantage', 'medigap', 'military', 'retiree', 'partner'], spouseHealth65Plan: ['auto', 'advantage', 'medigap', 'military', 'retiree', 'partner'],
    healthLevel: ['less', 'typical', 'more'], spouseHealthLevel: ['less', 'typical', 'more']
  };
  var V20_ADDED_KEYS = ['partTimeType', 'spousePartTimeType', 'jobNoSS', 'spouseJobNoSS',
    'rule55', 'rule55Amount', 'spouseRule55', 'spouseRule55Amount'];
  // RC2 (RC1-03): only a POSITIVELY identified V19.22 sample migrates. V19.22 never wrote any of the
  // V20-added keys, so a plan that has even one of them (a 20.x save, file or stored plan) is not an
  // old sample, and an explicit $0 post-65 health cost on it is the user's own value.
  // V20.3: settings added after a sample could already be stored. The sample checks below skip one that is missing; a
  // stored sample is still the sample, and normalizeParams gives it the new setting's sample value.
  var HEALTH_KEYS = ['healthEach', 'healthPlan', 'spouseHealthPlan', 'health65Plan', 'spouseHealth65Plan', 'healthLevel', 'spouseHealthLevel',
    'healthBefore', 'spouseHealthBefore', 'healthFrom65', 'spouseHealthFrom65', 'healthIncome'];   // V20.5
  var LATER_KEYS = ['coverPartner', 'paymentIncludes', 'pensionLeft', 'spousePensionLeft'].concat(HEALTH_KEYS);
  function laterAndAbsent(raw, k) { return LATER_KEYS.indexOf(k) !== -1 && raw[k] === undefined; }
  // An untouched V20.1/V20.2 sample: every setting present and equal to the sample's, except those.
  function isStoredSample(raw) {
    return Object.keys(DEFAULTS).every(function (k) { return laterAndAbsent(raw, k) || raw[k] === DEFAULTS[k]; });
  }
  function isLegacySampleV1922(raw) {
    for (var a = 0; a < V20_ADDED_KEYS.length; a++) if (raw[V20_ADDED_KEYS[a]] !== undefined) return false;
    var keys = Object.keys(DEFAULTS);
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i];
      if (k === 'healthcare65' || V20_ADDED_KEYS.indexOf(k) !== -1 || laterAndAbsent(raw, k)) continue;
      if (raw[k] !== DEFAULTS[k]) return false;
    }
    return true;
  }
  // V20.1: changing the sample's after-65 health cost would relabel every stored sample as a personal plan.
  // An older sample nobody edited -- EVERY current setting present and equal to DEFAULTS except that
  // one figure, which holds an earlier sample's premium -- moves to this year's. A plan missing any
  // setting is not one (V19.22 with a typed $2,435 lacks the V20 keys), so it keeps the user's value.
  // Called ONCE per browser and year, by PlanRefresh.readStoredPlan. Never from normalizeParams: that
  // runs on every edit and again on every calculation, where the same amount can only have been typed.
  // When the sample's figure changes: add the outgoing one to this list AND change SAMPLE_MARK, which is what tells a browser
  // that already did an earlier move that there is a new one. (Until V20.4 the mark was the Part B year alone.)
  var EARLIER_SAMPLE_HEALTH65 = [2435, 2513];   // the Part B premium for 2026 and 2027
  var SAMPLE_MARK = '2027-typical';
  function isUntouchedEarlierSample(raw) {
    if (EARLIER_SAMPLE_HEALTH65.indexOf(raw.healthcare65) === -1) return false;
    var keys = Object.keys(DEFAULTS);
    for (var i = 0; i < keys.length; i++) {
      if (keys[i] !== 'healthcare65' && !laterAndAbsent(raw, keys[i]) && raw[keys[i]] !== DEFAULTS[keys[i]]) return false;
    }
    return true;
  }
  function upgradeEarlierSample(raw) {
    if (!raw || typeof raw !== 'object' || !isUntouchedEarlierSample(raw)) return raw;
    return Object.assign({}, raw, { healthcare65: DEFAULTS.healthcare65 });
  }
  function normalizeParams(raw) {
    raw = (raw && typeof raw === 'object') ? raw : {};
    // V19.10 migration: plans saved under V19.9's single-channel model with
    // partTimeOwner:'spouse' meant "this income is the PARTNER's job". Move those
    // values onto the new partner channel (unless the plan already uses it) so the
    // household keeps the identical income stream and earnings-test attribution.
    // (Trigger: owner says spouse AND the new spouse channel isn't actively in use. partTimeOwner
    // only exists in V19.9-era plans, which predate the spouse channel, so a truthy
    // spouseEnablePartTime alongside it can only mean the migration already ran.)
    if (raw.partTimeOwner === 'spouse' && !raw.spouseEnablePartTime) {
      raw = Object.assign({}, raw, {
        spouseEnablePartTime: raw.enablePartTime, spousePartTimeIncome: raw.partTimeIncome,
        spousePartTimeStartAge: raw.partTimeStartAge, spousePartTimeEndAge: raw.partTimeEndAge,
        enablePartTime: false, partTimeIncome: 0
      });
    }
    var out = {}, notes = [];
    Object.keys(DEFAULTS).forEach(function (k) {
      var dv = DEFAULTS[k], v = raw[k];
      if (v === undefined) { out[k] = dv; return; }
      if (typeof dv === 'number') {
        var n = Number(v);
        if (!isFinite(n)) { out[k] = dv; notes.push(k); return; }
        if (n < 0) { n = 0; notes.push(k); }
        var r = RANGES[k];
        if (r) {
          if (n < r[0]) { n = r[0]; notes.push(k); }
          else if (n > r[1]) { n = r[1]; notes.push(k); }
        }
        out[k] = n;
      } else if (typeof dv === 'boolean') {
        out[k] = (v === true || v === 'true' || v === 1 || v === '1');
      } else if (typeof dv === 'string') {
        var allowed = ENUMS[k];
        if (allowed && allowed.indexOf(v) === -1) { out[k] = dv; notes.push(k); }
        else out[k] = String(v);
      } else {                                                    // V20.5: null, or an amount of the person's own
        var own = typeof v === 'number' || (typeof v === 'string' && v.trim()) ? Number(v) : NaN;
        out[k] = isFinite(own) ? Math.max(RANGES[k][0], Math.min(RANGES[k][1], own)) : null;
        if (v !== null && out[k] !== v) notes.push(k);
      }
    });
    // V20.0 (S7): an UNTOUCHED V19.22 sample (every pre-V20 setting equal to the old sample, with
    // the old $0 post-65 health cost) is upgraded to the new sample, so it is still recognized as the
    // sample rather than relabeled as a personal plan. Checked on RAW (migration rule). Idempotent.
    var legacySample = raw.healthcare65 === 0 && isLegacySampleV1922(raw);
    if (legacySample) { out.healthcare65 = DEFAULTS.healthcare65; }
    // V20.3: checked on RAW (migration rule). A plan without the key was saved before V20.3, so it keeps
    // its length, unless it is the untouched sample. Idempotent: afterwards the key exists.
    // A plan for one person gets it on: it changes nothing until a partner is added, and then they are covered.
    if (raw.coverPartner === undefined) out.coverPartner = legacySample || isStoredSample(raw) || !out.hasPartner;
    // V20.4: checked on RAW. Until V20.4 the box asked for principal and interest only, so a stored payment is the loan
    // and scores exactly as it did. With no payment there is nothing to protect: one typed later gets the question.
    if (raw.paymentIncludes === undefined) out.paymentIncludes = out.mortgagePayment > 0 ? 'no' : 'ask';
    // Cross-field rules: ages must strictly increase.
    if (out.retireAge <= out.currentAge) { out.retireAge = Math.min(101, out.currentAge + 1); notes.push('retireAge'); }
    if (out.endAge <= out.retireAge) { out.endAge = Math.min(110, out.retireAge + 1); notes.push('endAge'); }
    if (out.hasPartner) {
      if (out.spouseAge < 18) { out.spouseAge = 18; notes.push('spouseAge'); }
      if (out.spouseRetireAge <= out.spouseAge) { out.spouseRetireAge = Math.min(101, out.spouseAge + 1); notes.push('spouseRetireAge'); }
    }
    // Older plans predate explicit prior-year wages. Preserve their former behavior
    // by starting these new visible fields from each saved current salary.
    if (raw.priorYearWages === undefined) out.priorYearWages = out.salary;
    if (raw.spousePriorYearWages === undefined) out.spousePriorYearWages = out.spouseSalary;
    // V19.18 migration: pay increases used to be welded to inflation. Plans saved before
    // these fields exist (checked on RAW — merged plans arrive with the key filled) are
    // seeded from the plan's own saved inflation rate so their results are unchanged.
    // Min(…,10) mirrors RANGES; only a saved inflation above 10% (unrealistic) is clamped
    // — a disclosed edge, approved 2026-07-17. Idempotent: once seeded, the key exists.
    if (raw.salaryGrowth === undefined) out.salaryGrowth = Math.min(out.inflation, 10);
    if (raw.spouseSalaryGrowth === undefined) out.spouseSalaryGrowth = Math.min(out.inflation, 10);
    out.numPaths = Math.round(out.numPaths);   // hard path-count ceiling lives in RANGES above
    // V20.5: V20.4 reads only these two, for both people. Worked out from the settings above every time, so this is idempotent.
    if (out.healthEach) {
      var hc = healthCosts(out), sides = [hc.you, hc.partner].filter(Boolean), early = sides.filter(function (x) { return x.before; });
      out.healthcare = early.length ? Math.round(early.reduce(function (t, x) { return t + x.before.average; }, 0) / early.length)
        : out.healthBefore !== null ? out.healthBefore : DEFAULTS.healthcare;      // nobody pays it, so nothing moves
      out.healthcare65 = Math.round(sides.reduce(function (t, x) { return t + x.after.average; }, 0) / sides.length);
    }
    return { params: out, changed: notes.length > 0, notes: notes };
  }

  // V20.0 (S4): the Rule of 55 question applies to a person who retires at 54-59 (54 only if they
  // turn 55 later that calendar year, which their answer confirms) and has pre-tax savings now or
  // pre-tax contributions going in. Shared by desktop, mobile and mapToReal so they cannot drift.
  // RC2 (RC1-09): employer pre-tax deposits count too -- an employer-only contribution still builds
  // a pre-tax balance the question applies to. Asking never presumes eligibility.
  function rule55Relevant(m, who) {
    if (!m) return false;
    if (who === 'spouse') {
      if (!m.hasPartner) return false;
      var sPay = (m.spouseSalary || 0) > 0;
      return m.spouseRetireAge >= 54 && m.spouseRetireAge <= 59 &&
        ((m.spousePreTax || 0) > 0 ||
         (sPay && (m.spouseSavingsRate || 0) > 0 && m.spouseSavingsDest !== 'roth') ||
         (sPay && (m.spouseEmployerContributionRate || 0) > 0 && m.spouseEmployerContributionDest !== 'roth'));
    }
    var uPay = (m.salary || 0) > 0;
    return m.retireAge >= 54 && m.retireAge <= 59 &&
      ((m.userPreTax || 0) > 0 ||
       (uPay && (m.savingsRate || 0) > 0 && m.savingsDest !== 'roth') ||
       (uPay && (m.employerContributionRate || 0) > 0 && m.employerContributionDest !== 'roth'));
  }

  // V20.3: pension, annuity or rental income entered as lasting to the end of the plan lasts for life, so it goes on
  // when a run is longer than the plan-to age (a younger partner is covered, or the "if one of you died" row).
  // In a plan that ends at the plan-to age this changes nothing: the last year counted is the one before it.
  // Only an age that IS an end of the plan counts as "for life" (it, or the year before). Income to 95 in a plan
  // that runs from 92 to 104 stops at 95: an annuity with a fixed term, or a rental to be sold.
  var FOR_LIFE = 999;
  function lifelongIncome(m, partner) {
    var end = planEndAge(m), to = partner ? m.spousePartTimeEndAge : m.partTimeEndAge;
    if ((partner ? m.spousePartTimeType : m.partTimeType) !== 'other') return false;
    var early = partner ? m.spouseAge + end - m.currentAge : m.endAge, last = partner ? Math.max(early, m.endAge) : end;
    return to === early || to === early - 1 || to >= Math.min(last, 110) - 1;
  }

  // V20.3: the last age of the plan on YOUR timeline. With coverPartner on and a younger partner, the plan
  // runs until THEY reach the plan-to age, so it ends when you are older than that. Both are assumed to live
  // that long. plan-refresh.js holds the same rule for its checks (a test keeps the two equal).
  function planEndAge(m) {
    var gap = m.hasPartner && m.coverPartner ? (m.currentAge || 0) - (m.spouseAge || 0) : 0;
    return m.endAge + Math.max(0, gap);
  }

  // V20.3: the spousal top-up in words' terms, for the inputs and the note on saved plans. Same rule as
  // engine.js determineSpousalBenefitRecipient: half the higher earner's benefit at 67, minus the lower
  // earner's own. In today's dollars, before any cut for starting early. null when there is none.
  function spousalTopUp(m) {
    if (!m || !m.hasPartner) return null;
    var u = m.ssBenefit || 0, s = m.spouseSS || 0;
    if (u / 2 > s) return { who: 'spouse', amount: u / 2 - s };
    if (s / 2 > u) return { who: 'user', amount: s / 2 - u };
    return null;
  }

  // V20.4: the part of the monthly house payment that is the loan. It is fixed and ends at the payoff age; property tax and
  // insurance rise with inflation and never end, so when they are inside the payment they come out of it here.
  function loanPart(m) {
    var pay = (m && m.mortgagePayment) || 0;
    return m && m.paymentIncludes === 'yes' ? Math.max(0, pay - (m.propertyTax || 0) / 12) : pay;
  }

  // ---- V20.5: a health cost for each person, year by year ------------------------------------------------
  // healthCosts(m) works out what each person pays in every year of the plan, in today's dollars. It is worked out again whenever
  // anything changes (a later retirement age, a partner who keeps working), so no screen ever holds a stale amount.
  //   { you, partner: { before, after, byYear, add }, early, open, unsure, buying }
  // before is null for someone who retires at 65 or later. before / after: { average, typed, phases: [{ from, to, kind, amount, first, last }] },
  // ages from..to of that person, `to` not included. byYear has one amount for each year of the plan (engine.js healthByYear).
  // high = the "if your health costs run high" amounts.
  var HEALTH_YEARS = 95;                         // from anyone's current age to past the oldest age a plan can reach
  function healthPeople(m) {
    var mine = { age: m.currentAge, retire: m.retireAge, plan: m.healthPlan, plan65: m.health65Plan, level: m.healthLevel, before: m.healthBefore, from65: m.healthFrom65 };
    return m.hasPartner ? [mine, { age: m.spouseAge, retire: m.spouseRetireAge, plan: m.spouseHealthPlan, plan65: m.spouseHealth65Plan, level: m.spouseHealthLevel,
      before: m.spouseHealthBefore, from65: m.spouseHealthFrom65 }] : [mine];
  }
  // Who stops work before 65 and needs cover until then: a list of 0 (you) and 1 (your partner).
  // Someone the plan ends for before they stop never pays anything, so they aren't asked.
  function healthEarly(m) {
    var years = planEndAge(m) - m.currentAge;
    return healthPeople(m).map(function (p, i) { return p.retire < 65 && p.retire - p.age < years ? i : -1; }).filter(function (i) { return i !== -1; });
  }
  function buyPremium(age) { return HEALTH.buyAt40 / 1.278 * AGE_CURVE[Math.max(0, Math.min(43, age - 21))] * 12; }
  // What covers person i in year y of the plan.
  function healthKind(ppl, i, y) {
    var p = ppl[i], q = ppl[1 - i], age = p.age + y, qAge = q ? q.age + y : 0, qWorks = !!q && qAge < q.retire;
    if (age >= 65) {
      if (p.from65 !== null) return 'typed';
      var pick = p.plan65;
      if (pick === 'auto') pick = p.plan === 'military' || p.plan === 'retiree' ? p.plan : p.plan === 'partner' && q && (q.plan === 'military' || q.plan === 'retiree') ? (q.plan === 'military' ? 'military' : 'partner') : 'advantage';
      if (pick === 'partner' && !q) pick = 'advantage';
      if (pick !== 'partner') return pick + '65';
      // A teacher's retiree plan can't cover a spouse until the teacher has retired. Medicare can.
      return qWorks ? 'advantage65' : qAge >= 65 ? 'spouse65' : 'spouse65early';
    }
    if (p.before !== null) return 'typed';
    if (p.plan === 'military') return 'military';
    if (p.plan === 'retiree') return 'retiree';
    if (p.plan === 'job') return 'ended';                            // a job's plan stops when they do
    if (p.plan === 'own') return 'own';
    if (p.plan !== 'partner' || !q) return 'guess';
    if (q.plan === 'military') return 'military';
    if (q.plan === 'retiree') return qWorks ? 'school' : qAge >= 65 ? 'spouseLate' : 'spouse';
    if (q.plan === 'job') return qWorks ? 'job' : 'ended';
    return 'guess';
  }
  function healthPremium(kind, age) {
    var H = HEALTH, B = PART_B.annual;
    return kind === 'military' ? H.military : kind === 'retiree' ? H.teacher : kind === 'spouse' ? H.teacherSpouse : kind === 'spouseLate' ? H.teacherSpouse65 : kind === 'job' ? H.job : kind === 'school' ? H.school
      : kind === 'military65' ? B : kind === 'medigap65' ? B + H.medigap : kind === 'retiree65' ? B + H.teacher65 : kind === 'spouse65' ? B + H.teacherSpouse65
      : kind === 'spouse65early' ? B + H.teacherSpouse : kind === 'advantage65' ? B + H.advantage : buyPremium(age);
  }
  // What a household with this income is expected to pay a year for the benchmark plan, or null when there is no help.
  function helpShare(income, size) {
    var x = income / HEALTH.poverty[size - 1];
    for (var i = 0; i < HEALTH.helpBands.length; i++) {
      var b = HEALTH.helpBands[i];
      if (x >= b[0] && (x < b[1] || (b[1] === 4 && x === 4))) return income * (b[2] + (b[3] - b[2]) * (x - b[0]) / (b[1] - b[0])) / 100;
    }
    return null;
  }
  function healthHelpLimit(m) { return HEALTH.poverty[m.hasPartner ? 1 : 0] * 4; }
  function healthCosts(m, high) {
    var ppl = healthPeople(m), end = planEndAge(m), cap = m.healthEach && m.healthIncome !== null ? helpShare(m.healthIncome, ppl.length) : null;
    var bump = function (p, military) { var b = military ? HEALTH.militaryBills : HEALTH.bills, level = m.healthEach ? p.level : 'typical'; return level === 'more' ? b.most - b.more : b.more - b[level]; };
    var out = ppl.map(function (p, i) {
      var byYear = [], rows = [];
      for (var y = 0; y < HEALTH_YEARS; y++) {
        var age = p.age + y, kind, amount;
        if (!m.healthEach) { kind = 'plan'; amount = age < 65 ? m.healthcare : m.healthcare65; }
        else {
          kind = healthKind(ppl, i, y);
          if (kind === 'typed') amount = age < 65 ? p.before : p.from65;
          else {
            var premium = healthPremium(kind, age);
            if (cap !== null && age < 65 && (kind === 'own' || kind === 'ended')) {      // help covers the household's plans together
              var all = 0;
              for (var k = 0; k < ppl.length; k++) if (ppl[k].age + y < 65 && ppl[k].age + y >= ppl[k].retire && /^(own|ended)$/.test(healthKind(ppl, k, y))) all += buyPremium(ppl[k].age + y);
              if (all > cap) premium = premium * cap / all;
            }
            amount = Math.round((premium + (/^military/.test(kind) ? HEALTH.militaryBills : HEALTH.bills)[p.level]) / 100) * 100;
          }
        }
        if (high) amount += bump(p, /^military/.test(kind));
        byYear.push(age < p.retire ? 0 : amount);                    // nobody pays while they still work: their job's plan does
        if (age >= p.retire && y < end - m.currentAge) rows.push({ age: age, kind: kind, amount: amount });
      }
      var part = function (from65) {
        var list = rows.filter(function (r) { return (r.age >= 65) === from65; }), phases = [];
        if (!list.length) return null;
        list.forEach(function (r) {
          var last = phases[phases.length - 1];
          if (last && last.kind === r.kind) { last.to = r.age + 1; last.last = r.amount; last.sum += r.amount; } else phases.push({ from: r.age, to: r.age + 1, kind: r.kind, first: r.amount, last: r.amount, sum: r.amount });
        });
        phases.forEach(function (f) { f.amount = Math.round(f.sum / (f.to - f.from) / 100) * 100; if (f.first === f.last) f.amount = f.first; delete f.sum; });
        return { average: Math.round(list.reduce(function (t, r) { return t + r.amount; }, 0) / list.length), typed: list[0].kind === 'typed', phases: phases };
      };
      var after = part(true) || { average: byYear[HEALTH_YEARS - 1], typed: p.from65 !== null, phases: [] };
      return { before: part(false), after: after, byYear: byYear, add: { before: bump(p, !!m.healthEach && /^military/.test(p.before === null ? healthKind(ppl, i, Math.max(0, p.retire - p.age)) : '')),
        after: bump(p, !!m.healthEach && /^military/.test(healthKind(ppl, i, HEALTH_YEARS - 1))) } };
    });
    var early = healthEarly(m), guess = m.healthEach ? early.filter(function (i) { return healthKind(ppl, i, ppl[i].retire - ppl[i].age) === 'guess'; }) : [];
    var said = function (i) { return ppl[i].plan === 'unsure' || (ppl[i].plan === 'partner' && !!ppl[1 - i] && ppl[1 - i].plan === 'unsure'); };
    return { you: out[0], partner: out[1] || null, early: early,
      open: guess.filter(function (i) { return !said(i); }), unsure: guess.filter(said),        // no answer yet; answered "not sure yet"
      buying: early.filter(function (i) { var b = out[i].before; return !!m.healthEach && !!b && b.phases.some(function (f) { return f.kind === 'own' || f.kind === 'ended'; }); }) };
  }
  // When help with the premium is counted: the income the plan itself makes in the years someone buys a plan, from its middle
  // outcome, in today's dollars, with the taxed part of what is sold from a taxable account (as the engine taxes it). It leaves out
  // the untaxed part of Social Security. { typical: the middle year, years, over: how many are past the line }, or null.
  function healthHelpPlan(m, log) {
    var inc = m.healthEach ? m.healthIncome : null, ppl = healthPeople(m), limit = healthHelpLimit(m);
    if (inc === null || inc < HEALTH.poverty[ppl.length - 1] || inc > limit) return null;
    var list = log.map(function (r, y) {
      return ppl.some(function (p, i) { return p.age + y >= p.retire && p.age + y < 65 && /^(own|ended)$/.test(healthKind(ppl, i, y)); })
        ? ((r.ordIncome || 0) + (r.wdTaxable || 0) * m.taxableGainRatio / 100) / (r.inflation || 1) : null;
    }).filter(function (v) { return v !== null; }).sort(function (a, b) { return a - b; });
    return list.length ? { typical: Math.round(list[Math.floor(list.length / 2)] / 1000) * 1000, years: list.length, over: list.filter(function (v) { return v > limit; }).length } : null;
  }
  // The two amounts of a plan from before V20.5, moved into the settings for each person without changing one of them.
  function healthSplit(p, fresh) {
    if (p.healthEach) return p;
    var same = p.healthcare65 === HEALTH65.typical || p.healthcare65 === HEALTH65.medigap, after = same ? null : p.healthcare65, plan65 = p.healthcare65 === HEALTH65.medigap ? 'medigap' : 'auto';
    var before = fresh && p.healthcare === DEFAULTS.healthcare ? null : p.healthcare;                       // a new plan's example, not a number of theirs
    return Object.assign({}, p, { healthEach: true, healthPlan: 'ask', spouseHealthPlan: 'ask', health65Plan: plan65, spouseHealth65Plan: plan65, healthBefore: before, spouseHealthBefore: before,
      healthFrom65: after, spouseHealthFrom65: after });
  }
  // The answer to "Will one plan cover you both until 65?", as the questions give it: who = 'me' | 'partner' (whose plan it is), 'buy',
  // 'sep' (a plan each) or 'unsure'; kinds = the kind of plan each person holds. healthAsked reads it back from a plan (null = not answered).
  function healthAsked(m) {
    var early = healthEarly(m), ppl = healthPeople(m), c = healthCosts(m);
    if (!m.healthEach || !early.length || c.open.length || early.every(function (i) { return ppl[i].before !== null && ppl[i].plan === 'ask'; })) return null;
    var kinds = ppl.map(function (p) { return p.plan === 'partner' || p.plan === 'ask' ? null : p.plan; }), i = early[0], p = ppl[i].plan;
    if (ppl.length === 1) return { who: 'sep', kinds: kinds };
    if (early.length === 1) return { who: p === 'partner' ? (i ? 'me' : 'partner') : p === 'own' ? 'buy' : p === 'unsure' ? 'unsure' : i ? 'partner' : 'me', kinds: kinds };
    if (ppl[1].plan === 'partner') return { who: 'me', kinds: kinds };
    if (ppl[0].plan === 'partner') return { who: 'partner', kinds: kinds };
    return { who: ppl[0].plan === ppl[1].plan && (p === 'own' || p === 'unsure') ? (p === 'own' ? 'buy' : 'unsure') : 'sep', kinds: kinds };
  }
  function healthAnswer(m, who, kinds) {
    var early = healthEarly(m), was = healthSplit(m), out = Object.assign({}, was), names = ['healthPlan', 'spouseHealthPlan'], two = !!m.hasPartner;
    var plans = [0, 1].map(function (i) {
      var on = early.indexOf(i) !== -1;
      return who === 'sep' ? (on ? kinds[i] : null) || 'ask' : who === 'buy' || who === 'unsure' ? (on ? (who === 'buy' ? 'own' : 'unsure') : 'ask') : (who === 'me' ? 0 : 1) === i ? kinds[i] : on ? 'partner' : 'ask';
    });
    out.healthPlan = plans[0]; if (two) out.spouseHealthPlan = plans[1];
    [['healthBefore', 'healthFrom65', 'health65Plan'], ['spouseHealthBefore', 'spouseHealthFrom65', 'spouseHealth65Plan']].slice(0, two ? 2 : 1).forEach(function (k, i) {
      // Someone's own numbers stay unless the plan they were for has changed. The two amounts of an older plan make way for the new costs.
      if (!m.healthEach || out[names[i]] !== was[names[i]]) out[k[0]] = null;
      var auto = function (p) { return healthKind(healthPeople(Object.assign({}, p, { healthFrom65: null, spouseHealthFrom65: null, health65Plan: 'auto', spouseHealth65Plan: 'auto' })), i, HEALTH_YEARS - 1); };
      if (!m.healthEach) { out[k[1]] = null; if (auto(out) !== 'advantage65') out[k[2]] = 'auto'; }
      else if (auto(out) !== auto(was)) { out[k[1]] = null; out[k[2]] = 'auto'; }
    });
    // Answered alone: a partner added later is asked, instead of inheriting this person's old amount as a number "of their own".
    if (!two && !m.healthEach) Object.assign(out, { spouseHealthPlan: 'ask', spouseHealthBefore: null, spouseHealthFrom65: null, spouseHealth65Plan: 'auto' });
    if (!m.healthEach || !healthCosts(out).buying.length) out.healthIncome = null;
    return out;
  }
  // A plan being entered for the first time gets a cost for each person from its first edit on, so someone who then types 60 is asked
  // who covers them instead of being given $8,000. Only while nobody stopped before 65 (prev), when it can't move the score.
  // Try Changes starts from the same plan (healthNewBase), so what it shows is what using it gives.
  // kept = the amount before 65 the person has said is right ("$8,000 is right for us"), which stays theirs.
  function healthNewBase(p, kept) { return healthEarly(p).length ? p : healthSplit(p, kept !== p.healthcare); }
  function healthForNew(prev, next, kept) {
    if (next.healthEach && !prev.healthEach) return next;                          // they asked for a cost each
    var out = healthEarly(prev).length ? next : healthSplit(next, kept !== next.healthcare);
    if (!out.healthEach) return out;                                               // edited back to the sample: it is the sample again
    var plain = normalizeParams(out).params, sample = Object.keys(DEFAULTS).every(function (k) { return k === 'healthEach' || plain[k] === DEFAULTS[k]; });
    return sample ? Object.assign({}, out, { healthEach: false }) : out;
  }

  // ---- Map mockup params -> real engine params (collectInputs() shape) ----------
  // Real engine stores rates/allocations as FRACTIONS and income as ANNUAL dollars.
  function mapToReal(m, numPaths) {
    var partner = !!m.hasPartner;
    var inflFrac = (m.inflation || 0) / 100;
    var costs = m.healthEach ? healthCosts(m) : null;                              // V20.5
    return {
      numPaths: numPaths,
      currentAge: m.currentAge, retireAge: m.retireAge, endAge: planEndAge(m),   // V20.3
      spouseAge: partner ? m.spouseAge : 0,
      spouseRetireAge: partner ? m.spouseRetireAge : 0,

      userSS: m.ssBenefit || 0, userClaimAge: m.ssClaimAge || 67,
      spouseSS: partner ? (m.spouseSS || 0) : 0, spouseClaimAge: m.spouseClaimAge || 67,
      enableSpousalBenefit: partner,   // V20.3: automatic, as Social Security pays it

      // Part-time / other steady income — V19.10: one channel PER PARTNER. Each gates on its
      // earner's age and the SS earnings test hits only that person's benefit.
      enablePartTime: !!m.enablePartTime,
      partTimeIncome: m.enablePartTime ? (m.partTimeIncome || 0) : 0,
      partTimeStartAge: m.partTimeStartAge || m.retireAge,
      partTimeEndAge: lifelongIncome(m, false) ? FOR_LIFE : (m.partTimeEndAge || m.endAge),   // V20.3
      spouseEnablePartTime: partner ? !!m.spouseEnablePartTime : false,
      spousePartTimeIncome: (partner && m.spouseEnablePartTime) ? (m.spousePartTimeIncome || 0) : 0,
      spousePartTimeStartAge: m.spousePartTimeStartAge || m.spouseRetireAge || m.retireAge,
      spousePartTimeEndAge: m.spousePartTimeEndAge || m.endAge,
      partTimeType: m.partTimeType === 'other' ? 'other' : 'work',                          // V20.0 (S2)
      userSSCovered: !m.jobNoSS,                                                            // V20.0 (S3)
      // V20.0 (S4): Rule of 55 -- only when the person said yes AND the question applies to them.
      userRule55On: rule55Relevant(m, 'user') && (m.rule55 === 'all' || m.rule55 === 'part'),
      userRule55Balance: m.rule55 === 'part' ? Math.min(m.rule55Amount || 0, m.userPreTax || 0) : (m.userPreTax || 0),
      spouseRule55On: partner && rule55Relevant(m, 'spouse') && (m.spouseRule55 === 'all' || m.spouseRule55 === 'part'),
      spouseRule55Balance: m.spouseRule55 === 'part' ? Math.min(m.spouseRule55Amount || 0, m.spousePreTax || 0) : (partner ? (m.spousePreTax || 0) : 0),
      spouseSSCovered: partner ? !m.spouseJobNoSS : true,                                   // V20.0 (S3)
      spousePartTimeType: (partner && m.spousePartTimeType === 'other') ? 'other' : 'work',  // V20.0 (S2)

      enableWindfall: !!m.enableWindfall,
      windfallAmount: m.enableWindfall ? (m.windfallAmount || 0) : 0,
      windfallAge: m.windfallAge || 0,

      userPreTaxBalance: m.userPreTax || 0, userRothBalance: m.userRoth || 0,
      spousePreTaxBalance: partner ? (m.spousePreTax || 0) : 0,
      spouseRothBalance: partner ? (m.spouseRoth || 0) : 0,
      taxableBalance: m.taxable || 0,

      currentSalary: m.salary || 0, userSavingsRate: (m.savingsRate || 0) / 100,
      userSalaryGrowth: (m.salaryGrowth || 0) / 100,                        // V19.18: fraction, per person
      spouseSalaryGrowth: partner ? (m.spouseSalaryGrowth || 0) / 100 : 0,  // V19.18
      userEmployerContributionRate: (m.employerContributionRate || 0) / 100,
      userPriorYearWages: m.priorYearWages || 0,
      userSavingsDest: m.savingsDest || 'pretax',
      userEmployerContributionDest: m.employerContributionDest || 'pretax',
      spouseCurrentSalary: partner ? (m.spouseSalary || 0) : 0,
      spouseSavingsRate: partner ? (m.spouseSavingsRate || 0) / 100 : 0,
      spouseEmployerContributionRate: partner ? (m.spouseEmployerContributionRate || 0) / 100 : 0,
      spousePriorYearWages: partner ? (m.spousePriorYearWages || 0) : 0,
      spouseSavingsDest: partner ? (m.spouseSavingsDest || 'pretax') : 'pretax',
      spouseEmployerContributionDest: partner ? (m.spouseEmployerContributionDest || 'pretax') : 'pretax',

      pension: m.pension || 0, pensionAge: m.pensionStartAge || 65,
      enablePensionCOLA: !!m.enablePensionCOLA,
      spousePension: partner ? (m.spousePension || 0) : 0,
      spousePensionAge: partner ? (m.spousePensionStartAge || 65) : 65,
      enableSpousePensionCOLA: partner ? !!m.enableSpousePensionCOLA : false,

      enableRothConversion: !!m.enableRothConversion,
      rothConversionAmount: m.enableRothConversion ? (m.rothConversionAmount || 0) : 0,
      rothConversionStartAge: m.rothConversionStartAge || 0,
      rothConversionEndAge: m.rothConversionEndAge || 0,

      lifestyleSpending: m.spending || 0, lifestyleInflation: inflFrac,
      enableSpendingReduction: !!m.enableSpendingReduction,
      spendingReductionAge: m.spendingReductionAge || 0,
      spendingReductionPercent: (m.spendingReductionPercent || 0) / 100,

      enableGuardrails: !!m.enableGuardrails,
      guardrailCeiling: (m.guardrailCeiling != null ? m.guardrailCeiling : 6) / 100,
      guardrailFloor: (m.guardrailFloor != null ? m.guardrailFloor : 4) / 100,
      guardrailAdjustment: (m.guardrailAdjustment != null ? m.guardrailAdjustment : 10) / 100,
      guardrailMinSpending: (m.guardrailMinSpending != null ? m.guardrailMinSpending : 75) / 100,

      housingType: m.housingType || 'own',
      mortgagePrincipal: (m.housingType === 'own') ? loanPart(m) : 0,  // engine ×12 (monthly payment)
      mortgageLastAge: m.mortgageLastAge || 0,
      propertyTax: (m.housingType === 'own') ? (m.propertyTax || 0) : 0,            // annual
      monthlyRent: (m.housingType === 'rent') ? (m.monthlyRent || 0) : 0,           // engine ×12

      healthcarePre65: m.healthcare || 0, healthcare65: m.healthcare65 || 0,
      healthcareInflation: (m.healthcareInflation != null ? m.healthcareInflation : 5) / 100,
      healthByYear: costs ? costs.you.byYear : null, spouseHealthByYear: costs && costs.partner ? costs.partner.byYear : null,   // V20.5

      stockAllocation: (m.stockAllocation || 0) / 100,
      enableGlidePath: !!m.enableGlidePath,
      endingStockAllocation: (m.glidePathEndStock || 0) / 100,
      stockReturn: (m.stockReturn || 0) / 100, stockVol: (m.stockVol || 0) / 100,
      bondReturn: (m.bondReturn || 0) / 100,
      bondVol: (m.bondVol != null ? m.bondVol : 6) / 100,
      bracketGrowth: (m.bracketGrowth != null ? m.bracketGrowth : 2.5) / 100,
      enableTCJASunset: !!m.enableTCJASunset,
      stateTaxRate: (m.stateTaxRate || 0) / 100,
      taxableGainRatio: (m.taxableGainRatio != null ? m.taxableGainRatio : 60) / 100
    };
  }

  // Fixed seed base => the SAME plan produces the SAME set of paths on every screen
  // (Results, Charts, Try Changes, Input Data, mobile). Reuses
  // engine.js's existing deterministic solver RNG via solverPathIndex; engine.js
  // itself is UNCHANGED. Without this each screen re-rolled Math.random(), so the
  // identical plan showed slightly different odds (V18.5 cross-screen-drift fix).
  var SEED_BASE = 0x5f3759df;
  function runPaths(real) {
    real._solverDeterministic = true;
    real._solverSeedBase = SEED_BASE;
    var results = [];
    for (var i = 0; i < real.numPaths; i++) results.push(window.simulatePath(real, i));
    return results;
  }

  // V19.21: the score alone can't show how much belt-tightening guardrails assumed, so this
  // reports it. cutShare = % of ALL paths whose lifestyle spending was ever trimmed below plan (RC2: any trim, see isCutYear)
  // (by at least half a percent, so the line never says "bottoms out at 100%");
  // typicalLow = the median, over those trimmed paths, of each one's lowest spending level (% of
  // plan). Reads the engine's logged guardrailMult. null when guardrails are off.
  // RC1 (Stage 2, brief section 04) adds, over the SAME paths:
  //   cutRate          -- exact % of all simulations with at least one year cut below that year's plan
  //   typicalCutYears  -- median TOTAL years below plan among affected simulations (need not be consecutive)
  //   medianCutPct     -- size of a cut (Cris's measure): for each affected simulation, the median cut
  //                       across its cut years as a share of that year's planned everyday spending; then
  //                       the median across affected simulations. A share of 1 - multiplier, so
  //                       inflation cannot distort it.
  //   medianCutDollars -- the same, in today's dollars (planned everyday spending in today's dollars x cut).
  // Planned = after any scheduled reduction (the slow-go plan), so a scheduled reduction is never
  // counted as a cut. Years with $0 planned everyday spending can't be cut and are skipped.
  // Medians: lower middle value (same convention as typicalLow).
  // RC2 (RC1-06, Cris 2026-12-12): ONE definition of a year below plan, used by the summary, the
  // Welcome score (scoreAsync) and the verdict wording: the multiplier is below 1 -- however small the
  // trim -- in a year with positive planned everyday spending. (RC1 rounded to a whole percent first,
  // which hid trims under 0.5% and could count $0-planned years.)
  function isCutYear(y) {
    return !!y && typeof y.guardrailMult === 'number' && y.guardrailMult < 1 &&
      typeof y.lifestylePlanned === 'number' && y.lifestylePlanned > 0;
  }
  function medianLow(arr) { arr.sort(function (a, b) { return a - b; }); return arr.length ? arr[Math.floor((arr.length - 1) / 2)] : null; }
  function guardrailSummaryOf(results, m) {
    if (!m || !m.enableGuardrails || !results.length) return null;
    var lows = [], years = [], pathPct = [], pathDollars = [];
    for (var i = 0; i < results.length; i++) {
      var log = results[i].log || [], low = 1, cutYears = 0, pcts = [], dollars = [];
      for (var j = 0; j < log.length; j++) {
        if (!isCutYear(log[j])) continue;                   // RC2 (RC1-06): every year below plan
        var g = log[j].guardrailMult, planned = log[j].lifestylePlanned;
        if (g < low) low = g;
        cutYears++;
        pcts.push(1 - g); dollars.push(planned * (1 - g));
      }
      if (cutYears > 0) {
        lows.push(low); years.push(cutYears);
        pathPct.push(medianLow(pcts)); pathDollars.push(medianLow(dollars));
      }
    }
    var mp = medianLow(pathPct), md = medianLow(pathDollars);
    return {
      cutShare: Math.round((lows.length / results.length) * 100),
      cutCount: lows.length,
      cutRate: 100 * lows.length / results.length,          // RC1: exact
      typicalLow: lows.length ? Math.round(medianLow(lows) * 100) : null,
      typicalCutYears: medianLow(years),                    // V20.0 (S6)
      medianCutPct: mp == null ? null : Math.round(mp * 1000) / 10,          // RC1: one decimal
      medianCutDollars: md == null ? null : Math.round(md / 100) * 100       // RC1: nearest $100, today's dollars
    };
  }

  // V20.18: the bar under the score on Results. One simulation, boiled down to what the bar needs. Counting only: nothing here scores
  // anything, it reads failedOf and the goal the way successOf does.
  // lean = the smallest share of a year's planned bills (housing, health and everyday spending before any automatic cut) that was paid.
  function leanestOf(log) {
    var low = 1;
    for (var i = 0; i < (log || []).length; i++) {
      var y = log[i]; if (!y.retired) continue;
      var plan = y.spending + (isCutYear(y) ? y.lifestylePlanned * (1 - y.guardrailMult) * y.inflation : 0); if (!(plan > 1)) continue;
      low = Math.min(low, Math.max(0, (y.spending - (y.unfundedNeed || 0)) / plan));
    }
    return low;
  }
  function pieceOf(r, goal) {
    var cuts = (r.log || []).filter(isCutYear), failed = failedOf(r);
    return { paid: !failed, ok: !failed && r.finalBalance >= goal, age: firstFailAgeOf(r), lean: leanestOf(r.log), years: cuts.length,
      less: cuts.length ? medianLow(cuts.map(function (y) { return y.lifestylePlanned * (1 - y.guardrailMult); })) : null,
      part: cuts.length ? medianLow(cuts.map(function (y) { return 1 - y.guardrailMult; })) : null };      // V20.19: the same cut as a share of what was planned for that year
  }
  // The four ways a simulation can end, which add up to all of them. plan = it lasts on the spending in the plan. cuts = it lasts only because of
  // automatic cuts: the same markets without them fall short. goal = every bill is paid, but less is left than the plan asks for. out = the money
  // runs out. alone(i) = does simulation i last without automatic cuts? null when the plan had none. Figures are typical ones inside each group.
  function outcomesOf(pieces, alone) {
    var g = { plan: [], cuts: [], goal: [], out: [] };
    pieces.forEach(function (x, i) { g[x.ok ? (!alone || alone(i) ? 'plan' : 'cuts') : x.paid ? 'goal' : 'out'].push(x); });
    var mid = function (list, k) { return medianLow(list.map(function (x) { return x[k]; })); }, less = mid(g.cuts, 'less');
    var ages = g.out.map(function (x) { return x.age; }).filter(function (a) { return a != null; }).sort(function (a, b) { return a - b; });
    return { n: pieces.length,
      plan: { count: g.plan.length, lean: 1 },
      cuts: { count: g.cuts.length, lean: mid(g.cuts, 'lean'), years: mid(g.cuts, 'years'), less: less == null ? null : Math.round(less / 100) * 100, part: mid(g.cuts, 'part') },     // to the $100 a year, as guardrailSummaryOf does
      goal: { count: g.goal.length, lean: mid(g.goal, 'lean') },
      out: { count: g.out.length, lean: mid(g.out, 'lean'), age: ages.length ? ages[Math.floor(ages.length / 2)] : null } };                              // the same middle as depletionSummaryOf
  }

  // A path "succeeds" if it NEVER went broke AND finishes with at least the legacy goal
  // left over. The goal is a FLAT future-dollar amount (no inflation growth).
  //
  // [History -- superseded by the RC1 rule below; kept for context.]
  // V19.6 (honest scoring): we grade on `everDepleted` (the latching "ever hit $0" flag),
  // NOT the end-state `solvent` flag. After V19.5's F-DEPLETED-WINDFALL fix, `solvent` is
  // re-evaluated every year and CLEARS when new money (a windfall or banked surplus) revives
  // a broke balance -- so a path that spent a decade at $0 mid-retirement and later recovered
  // was scored `solvent = true` and counted as a success. That is "chance of FINISHING with
  // money," not "chance of NEVER running out," which is what the headline claims. Grading on
  // `everDepleted` makes the headline literally true: a single dollar-zero event is a plan
  // failure regardless of later recovery (the standard Monte Carlo retirement definition).
  // The V19.5 recovery DISPLAY (charts/tables still show the windfall landing) is untouched.
  // Legacy safety: at goal 0, a path that never depleted always ends >= 0, so goal 0 remains
  // a pure "never went broke" test -- and a plan that never goes broke scores identically to
  // before (everDepleted false == solvent true when there was never a dip).
  // V20.0 (S1): a path FAILS if it ever hit $0 OR ever had a year whose bills the available cash
  // could not cover (engine `everShortfall`) -- the second case used to hide behind a same-year
  // contribution or windfall that kept the balance above $1. firstFailAgeOf is the earliest age
  // either happened (shortfall ages are the cash-flow year; depletion ages are the birthday the
  // balance hit $0, i.e. the first year the bills could no longer be paid -- the same moment).
  // RC1 (F1, brief section 02; Cris decision "Success Option A"): a path FAILS only when some year
  // had an obligation no cash covered (engine `everShortfall`, more than $1 short). A $0 balance
  // alone is NOT a failure: a pension that pays every bill with no savings behind it succeeds.
  // Running out of savings while bills go unpaid is still caught, because those years are
  // shortfalls. Reserves are reported separately (outcomeCountsOf: startedAtZero / depleted).
  // This is the ONE scoring rule: headline, verdict, safe-to-spend search, sensitivity runs,
  // moves, charts and narrative all call failedOf / firstFailAgeOf.
  function failedOf(r) { return !!(r && r.everShortfall); }
  function firstFailAgeOf(r) {
    return (r && r.everShortfall && r.firstShortfallAge != null) ? r.firstShortfallAge : null;
  }
  function successOf(results, goal) {
    goal = goal || 0;
    var solved = 0;
    for (var i = 0; i < results.length; i++) {
      if (!failedOf(results[i]) && results[i].finalBalance >= goal) solved++;
    }
    // RC1 (F3g; Cris decision "Score display"): the headline ROUNDS DOWN, so a failing rate can
    // never display as a pass (89.54% shows 89) and only a perfect run shows 100. Integer
    // arithmetic (solved*100/n) keeps exact boundaries exact (4,500 of 5,000 -> 90). Under 1%
    // shows 0; details say "under 1%". Decisions and verdicts use successExactOf, never this.
    return results.length ? Math.floor(solved * 100 / results.length) : 0;
  }
  // V20.0 (S6): unrounded success share (0-100), for decisions that must not ride on rounding
  // (the safe-to-spend 90% target).
  function successExactOf(results, goal) {
    goal = goal || 0;
    var solved = 0;
    for (var i = 0; i < results.length; i++) if (!failedOf(results[i]) && results[i].finalBalance >= goal) solved++;
    return results.length ? (solved * 100) / results.length : 0;   // RC1: exact at 90 (4,500 of 5,000)
  }
  // V20.0 (S6, audit section 04): the score combines two goals -- bills always paid and the
  // legacy target -- so report them separately, plus how many ever hit $0.
  function outcomeCountsOf(results, goal) {
    goal = goal || 0;
    // RC1 (F1): depleted = used up savings it had during retirement; startedAtZero = began
    // retirement with under $1 saved (not a depletion); everZero = the raw "balance ever under $1".
    var c = { n: results.length, success: 0, funded: 0, depleted: 0, startedAtZero: 0, everZero: 0, shortfall: 0, legacyMet: 0, legacyMissedOnly: 0 };
    for (var i = 0; i < results.length; i++) {
      var r = results[i], failed = failedOf(r);
      if (!failed) c.funded++;
      if (r.reserveDepleted) c.depleted++;
      if (r.retireStartBalance != null && r.retireStartBalance < 1) c.startedAtZero++;
      if (r.everDepleted) c.everZero++;
      if (r.everShortfall) c.shortfall++;
      if (r.finalBalance >= goal) c.legacyMet++;
      if (!failed && r.finalBalance >= goal) c.success++;
      if (!failed && r.finalBalance < goal) c.legacyMissedOnly++;
    }
    return c;
  }
  // V20.0 (S6): plain share wording that never says 0% or 100% when that would be false.
  function shareText(count, n) {
    if (!n) return '0%';
    if (count === 0) return '0%';
    if (count === n) return '100%';
    var p = Math.round(count / n * 100);
    if (p === 0) return 'under 1%';
    if (p === 100) return 'over 99%';
    return p + '%';
  }

  // V20.9: the same shares beside the score. The score rounds down (successOf), so 68.62% is 68, and a sentence that said 69% looked like
  // a mistake. coveredText rounds a share that worked the way the score does; unpaidText is what's left of 100, so the two always add up.
  function coveredText(count, n) {
    if (!n || count === 0) return '0%';
    if (count === n) return '100%';
    return count * 100 < n ? 'under 1%' : Math.floor(count * 100 / n) + '%';
  }
  function unpaidText(count, n) {
    if (!n || count === 0) return '0%';
    if (count === n) return '100%';
    if (count * 100 < n) return 'under 1%';
    var left = 100 - Math.floor((n - count) * 100 / n);
    return left === 100 ? 'over 99%' : left + '%';
  }

  // V19.6 (2d): plain-English "danger age" summary derived from the sorted results.
  // everDepletedShare = share of paths that ever hit $0 (== 100 - successRate at goal 0,
  // but computed directly so it's robust to a nonzero legacy goal). firstDepletionMedianAge
  // = the median age-of-first-depletion AMONG the paths that deplete -- i.e. "in the harder
  // futures, the money first runs low around age X." Null when nothing depletes.
  function depletionSummaryOf(results) {
    var ages = [];
    for (var i = 0; i < results.length; i++) {
      if (failedOf(results[i]) && firstFailAgeOf(results[i]) != null) {   // V20.0 (S1): includes unpaid-bill years
        ages.push(firstFailAgeOf(results[i]));
      }
    }
    var share = Math.round((ages.length / results.length) * 100);
    if (share === 0 && ages.length > 0) share = 0.5;   // V20.0 (S6): "some, under 1%" -- never reads as none
    var medianAge = null;
    if (ages.length) {
      ages.sort(function (a, b) { return a - b; });
      medianAge = ages[Math.floor(ages.length / 2)];
    }
    return { everDepletedShare: share, firstDepletionMedianAge: medianAge, failedCount: ages.length, n: results.length };
  }

  // V20.13: how the money holds up by age, for the sentence under the score. Read from the same runs as the score, never scored again.
  // share(a) = the simulations, in %, with every bill paid up to birthday a. at90 = the last birthday it is 90 or more, from the first year
  // anyone stops work on. null = it is under 90 right from there, or never falls below it (then `end` holds the whole answer).
  function lastsOf(results, m, endAge) {
    var stop = m.hasPartner ? Math.min(m.retireAge, m.currentAge + m.spouseRetireAge - m.spouseAge) : m.retireAge, from = Math.max(m.currentAge, Math.min(stop, endAge - 1)), by = {}, n = results.length;
    results.forEach(function (r) { var a = failedOf(r) ? firstFailAgeOf(r) : null; if (a != null) by[a] = (by[a] || 0) + 1; });
    var bad = 0, at90 = null, share90 = null, first = null, at50 = null, curve = [];      // V20.14: curve = [age, share still paid up, unrounded] for the picture; at50 = the last age with at least half
    for (var a = m.currentAge; a <= endAge; a++) {
      if (by[a - 1]) { bad += by[a - 1]; if (first === null) first = a - 1; }
      if (a >= from && (n - bad) * 100 >= 90 * n) { at90 = a; share90 = Math.floor((n - bad) * 100 / n); }
      if (a >= from) { curve.push([a, (n - bad) * 100 / n]); if ((n - bad) * 2 >= n) at50 = a; }
    }
    return { from: from, first: first, at90: at90, share90: share90, end: endAge, endCount: n - bad, n: n, curve: curve, at50: at50 };
  }
  // true when 1 in 100 or more of the simulations that fall short still had savings in that first year.
  function someLeftOf(results) {
    var short = 0, left = 0;
    results.forEach(function (r) { if (!r.everShortfall || !r.log) return; short++; for (var i = 0; i < r.log.length; i++) if (r.log[i].age === r.firstShortfallAge) { if (r.log[i].totalBal >= 1) left++; break; } });
    return left > 0 && left * 100 >= short;
  }
  // V20.13: what keeps coming once savings are gone, from the year-by-year rows (average markets, or rough ones when average markets never run out): the first year after the shortfall in which every lifelong
  // income has started. share = the part of that year's bills and tax it pays, 0 to 100. null = no such income, or no shortfall.
  function stillPaidOf(view, m) {
    if (!view || view.firstShortfallAge == null || !view.rows) return null;
    var rows = view.rows, shortAge = view.firstShortfallAge;
    var theirs = function (age) { return m.currentAge + age - m.spouseAge; }, starts = [], bits = [], two = m.hasPartner;
    if (m.ssBenefit > 0 || (two && m.spouseSS > 0)) { bits.push('ss'); if (m.ssBenefit > 0) starts.push(m.ssClaimAge); if (two && m.spouseSS > 0) starts.push(theirs(m.spouseClaimAge)); }
    if (m.pension > 0 || (two && m.spousePension > 0)) { bits.push('pension'); if (m.pension > 0) starts.push(m.pensionStartAge); if (two && m.spousePension > 0) starts.push(theirs(m.spousePensionStartAge)); }
    if (!bits.length) return null;
    var at = Math.max.apply(null, [shortAge + 1].concat(starts)), row = rows.filter(function (r) { return r.age === at; })[0];
    if (!row || row.wages > 0.5) return null;
    var need = row.expenses + row.taxes + row.payrollTax, got = row.ss + (row.pension || 0);      // never part-time pay or rent: they have an end of their own, and the sentence doesn't name them
    return !(got > 0.5) || !(need > 0) ? null : { age: at, later: at > shortAge + 1, share: Math.min(100, Math.round(got * 100 / need)), bits: bits };
  }

  // V19.3: exact move deltas at the FULL path count (Cris: accuracy over speed).
  // Replaces both the old proportional buildLevers (cover cards) and the old
  // quickSuccess-based ScenarioCompareChart (Income & Odds bars) with ONE computation,
  // so a move can never show two different point values on two screens. Called only by
  // the screens that display moves (Results cards, Try Changes bars, mobile Results) —
  // Input Data and Charts don't show moves, so their recomputes no longer pay for them.
  // baseRate: pass the already-computed headline successRate; the deterministic solver
  // RNG makes a re-run identical, so reusing it saves one full run. includeCombined
  // adds the "all three together" run (only the Try Changes bars show it).
  // V20.2: who can still choose to wait until 70 for Social Security. Someone whose age has reached their
  // claim age is modeled as already collecting, so "wait until 70" is not something they can do -- a
  // couple aged 68 and 72 was once offered it for +29 points. Same rule as PlanRefresh.stepsFor. Shared
  // by the move cards, the suggested moves and the Try Changes dials so they cannot disagree.
  function ssWaitable(m) {
    return {
      user: m.currentAge < m.ssClaimAge && m.ssClaimAge < 70,
      spouse: !!m.hasPartner && m.spouseAge < m.spouseClaimAge && m.spouseClaimAge < 70,
      userCollecting: m.currentAge >= m.ssClaimAge,
      spouseCollecting: !!m.hasPartner && m.spouseAge >= m.spouseClaimAge
    };
  }

  // V20.9: what changes when you retire at `age`. A partner with no pay has no date of their own: theirs is the year you stop
  // (PlanRefresh 'partnerNoPay'; the short path sets it the same way). So when the two dates match now, theirs moves with yours. Without
  // this, taking Compass's own "retire 2 years later" brought up a warning about the partner's date. A date that didn't match stays put,
  // and so does one in a plan where nobody has pay. The move cards, the suggested moves and the Try Changes dial all use it.
  function retirePatch(m, age) {
    var at = function (stop) { return m.spouseAge + stop - m.currentAge; }, was = at(m.retireAge), theirs = at(age);
    if (theirs > 80) theirs = Math.max(80, m.spouseRetireAge);        // 80 is as far as the box goes, and past it no date is asked for
    return m.hasPartner && m.salary > 0 && !(m.spouseSalary > 0) && (m.spouseRetireAge === was || (was > 80 && m.spouseRetireAge === 80)) && theirs > m.spouseAge
      ? { retireAge: age, spouseRetireAge: theirs } : { retireAge: age };
  }

  function computeMoves(params, baseRate, opts) {
    opts = opts || {};
    if (!window.simulatePath) return { base: baseRate || 0, moves: [], combined: null };
    var m = normalizeParams(params).params;
    var real = mapToReal(m, m.numPaths || 5000);
    var goal = m.legacyGoal || 0;
    var base = (baseRate != null) ? baseRate : successOf(runPaths(real), goal);
    var moves = [];
    // V19.9 (A3): accumulate ONLY the patches we actually show, so "all together" can never
    // include a change no card lists (previously it always moved BOTH claim ages to 70 even
    // when the SS card was hidden or applied to only one partner).
    var combinedPatch = {};

    // Delay retirement — capped at the Try Changes dial max (80). Measure and label at the
    // SAME capped age the lever applies, and hide entirely when no delay is possible
    // (previously it advertised "retire at 82" on an already-80 plan the UI could not move).
    var RETIRE_CAP = 80;
    var delayedRet = Math.min(RETIRE_CAP, m.retireAge + 2);
    if (delayedRet > m.retireAge) {
      // V20.0 (S6, audit case 04): score the delay through the SAME normalizer that applying it
      // uses, so the card can't promise a result the applied plan won't deliver. If applying it
      // also moves the plan's end age, the card says so.
      var mDelay = normalizeParams(Object.assign({}, m, retirePatch(m, delayedRet))).params;
      var realDelay = mapToReal(mDelay, real.numPaths);
      var r1 = successOf(runPaths(realDelay), goal);
      var delayYrs = delayedRet - m.retireAge;
      var endMoved = mDelay.endAge !== m.endAge;
      moves.push({ id: 'delay', title: 'Delay retirement ' + delayYrs + (delayYrs === 1 ? ' year' : ' years'),
        detail: 'Retire at ' + delayedRet + ' instead of ' + m.retireAge + (mDelay.spouseRetireAge !== m.spouseRetireAge ? ', and your partner at ' + mDelay.spouseRetireAge : '') + (endMoved ? ' (also extends the plan to age ' + planEndAge(mDelay) + ')' : ''),
        note: 'at ' + delayedRet, rate: r1, delta: r1 - base, endAgeMovedTo: endMoved ? mDelay.endAge : null });
      combinedPatch.retireAge = delayedRet;
      if (mDelay.spouseRetireAge !== m.spouseRetireAge) ['spouseRetireAge', 'spouseRule55On', 'spouseRule55Balance'].forEach(function (k) { combinedPatch[k] = realDelay[k]; });   // V20.9
      combinedPatch.healthByYear = realDelay.healthByYear; combinedPatch.spouseHealthByYear = realDelay.spouseHealthByYear;   // V20.5: two more years on a job's plan
      if (endMoved) combinedPatch.endAge = planEndAge(mDelay);   // V20.3
    }

    // Cut spending 10% (always available)
    var newSpend = Math.round(real.lifestyleSpending * 0.9 / 1000) * 1000;
    var r2 = successOf(runPaths(Object.assign({}, real, { lifestyleSpending: newSpend })), goal);
    moves.push({ id: 'spend', title: 'Cut spending 10%',
      detail: '$' + Math.round(newSpend / 1000) + 'k/yr instead of $' + Math.round(real.lifestyleSpending / 1000) + 'k',
      note: '$' + Math.round(newSpend / 1000) + 'k/yr', rate: r2, delta: r2 - base });
    combinedPatch.lifestyleSpending = newSpend;

    // Wait until 70 for SS — eligible if EITHER existing partner claims before 70 AND isn't collecting
    // yet (V20.2: ssWaitable).
    // V20.3: when both can wait, test you alone, your partner alone, and both, and suggest whichever helps
    // most. Someone whose check is mostly a spousal top-up gains nothing after 67, so "both of you" could
    // cost a couple points it called a gain. A quick sample picks; the card's number is a full run. A tie
    // goes to one person waiting. `claim` is what the card stages on Try Changes.
    var wait = ssWaitable(m), userEarly = wait.user, spouseEarly = wait.spouse;
    if (userEarly || spouseEarly) {
      var you = { userClaimAge: 70 }, them = { spouseClaimAge: 70 }, both = { userClaimAge: 70, spouseClaimAge: 70 };
      var ssPatch = userEarly ? you : them;
      if (userEarly && spouseEarly) {
        var quick = function (patch) { return successExactOf(runPaths(Object.assign({}, real, patch, { numPaths: Math.min(real.numPaths, 400) })), goal); };
        var qYou = quick(you), qThem = quick(them), qBoth = quick(both);
        ssPatch = qBoth > Math.max(qYou, qThem) ? both : (qThem > qYou ? them : you);
      }
      var youWait = !!ssPatch.userClaimAge, themWait = !!ssPatch.spouseClaimAge;
      var r3 = successOf(runPaths(Object.assign({}, real, ssPatch)), goal);
      var ssDetail;
      if (youWait && themWait) ssDetail = 'Claim at 70 instead of ' + m.ssClaimAge + '/' + m.spouseClaimAge + ' (both of you)';
      else if (youWait) ssDetail = 'You claim at 70 instead of ' + m.ssClaimAge + (spouseEarly ? '; your partner stays at ' + m.spouseClaimAge : '');
      else ssDetail = 'Spouse claims at 70 instead of ' + m.spouseClaimAge + (userEarly ? '; you stay at ' + m.ssClaimAge : '');
      moves.push({ id: 'ss', title: 'Wait until 70 for Social Security',
        detail: ssDetail, note: 'delayed', rate: r3, delta: r3 - base,
        claim: Object.assign({}, youWait ? { ssClaimAge: 70 } : {}, themWait ? { spouseClaimAge: 70 } : {}) });
      if (r3 >= base) Object.assign(combinedPatch, ssPatch);   // V20.3: "All together" leaves out a wait that would cost points
    }

    var combined = null;
    if (opts.includeCombined) {
      var rc = successOf(runPaths(Object.assign({}, real, combinedPatch)), goal);
      combined = { rate: rc, delta: rc - base };
    }
    return { base: base, moves: moves, combined: combined };
  }

  // V19.8: four tiers, replacing the old flat 90/70 split. The old 70-89 "Tight" band
  // covered both an 89 (arguably fine) and a 70 (1-in-3 chance of running dry) under one
  // word, which read as more reassuring than a 70 deserves. Now: 90+ On Track, 80-89
  // Tight, 65-79 Shaky (new), under 65 At Risk. Wording/thresholds only — successOf()'s
  // definition of a "successful" path is set by failedOf (RC1: unpaid obligations only).
  // V20.0 (S6, audit section 04): when most failing futures paid every bill but ended below the
  // legacy target, the verdict says so instead of warning about running out of money.
  function verdictFor(rate, counts, goal) {
    var v = verdictForRate(rate);
    if (counts && goal > 0 && rate < 90) {
      var billFails = counts.n - counts.funded;
      if (counts.legacyMissedOnly > billFails) {
        var fmtG = formatCurrency(goal, { compact: true });
        v = Object.assign({}, v, { failCause: 'legacy',
          verdictBlurb: 'Your money lasts in ' + coveredText(counts.funded, counts.n) + ' of simulations. What falls short is the ' +
            fmtG + ' you want to leave: ' + coveredText(counts.success, counts.n) + ' of simulations get there.' });
      } else if (counts.legacyMissedOnly > 0 && rate < 80) {
        // V20.2: the score is low for BOTH reasons, so the stock sentence ("More than 1 in 5 simulations
        // leave some expenses unpaid") overstated the unpaid share: 17% in the case that exposed it.
        v = Object.assign({}, v, { failCause: 'both',
          verdictBlurb: 'Your money lasts in ' + coveredText(counts.funded, counts.n) + ' of simulations, and ' +
            coveredText(counts.success, counts.n) + ' also leave the ' + formatCurrency(goal, { compact: true }) + ' you want. ' +
            (rate >= 65 ? 'Worth strengthening before you count on this.' : 'Changes are needed.') });
      }
    }
    // V20.13: with no savings to begin with, no money runs out. Income falls short.
    if (counts && counts.n && counts.startedAtZero === counts.n && v.verdict !== 'green') return Object.assign({}, v, { verdictBlurb:
      'Your income doesn\u2019t cover every bill in ' + (v.verdict === 'yellow' ? 'some' : v.verdict === 'orange' ? 'more than 1 in 5' : 'too many') + ' simulations.' + (v.verdict === 'red' ? ' Changes are needed.' : ' Worth strengthening before you count on this.') });
    return v;
  }
  function verdictForRate(rate) {
    if (rate >= 90) return { verdict: 'green', verdictWord: 'On Track',
      verdictBlurb: 'Your plan has strong odds. You can likely retire as planned without changes.' };
    if (rate >= 80) return { verdict: 'yellow', verdictWord: 'Tight',
      verdictBlurb: 'Your money lasts in most simulations, but a bad run of markets could still use it up.' };
    if (rate >= 65) return { verdict: 'orange', verdictWord: 'Shaky',
      verdictBlurb: 'Your money runs out in more than 1 in 5 simulations. Worth strengthening before you count on this.' };
    return { verdict: 'red', verdictWord: 'At Risk',
      verdictBlurb: 'Your money runs out in too many simulations. Changes are needed.' };
  }

  // RC1 (F3d): the green verdict used to say "retire as planned without changes" even when the
  // score relied on automatic spending cuts. The wording now follows whether cuts happened; a
  // scheduled (planned) reduction is part of the plan and is named separately, never as a cut.
  // cutCount: simulations with an automatic cut (null when adjustments are off).
  function verdictWithCuts(v, m, cutCount, n) {
    if (!v || v.failCause === 'legacy' || !m || !m.enableGuardrails || cutCount == null) return v;
    var slow = m.enableSpendingReduction && m.spendingReductionPercent > 0
      ? ' Your planned ' + Math.round(m.spendingReductionPercent) + '% reduction at ' + m.spendingReductionAge + ' is separate and already counted.' : '';
    var blurb;
    if (cutCount === 0) {
      blurb = v.verdict === 'green' ? 'Your plan has strong odds, and it never needed an automatic spending cut.'
        : v.verdictBlurb + ' Automatic spending cuts never triggered.';
    } else {
      var share = shareText(cutCount, n);
      // RC2 (RC1-02): a cut HAPPENING is not a cut being NEEDED -- most cut paths are funded either
      // way. Say what occurred; the same-markets comparison with adjustments off is in the details.
      blurb = v.verdict === 'green' ? 'Your plan has strong odds. Automatic adjustments reduced spending in ' + share + ' of simulations.' + slow
        : v.verdictBlurb + ' Automatic adjustments reduced spending in ' + share + ' of simulations.' + slow;
    }
    return Object.assign({}, v, { verdictBlurb: blurb });
  }

  function initialPortfolioBalance(m) {
    return (m.userPreTax || 0) + (m.userRoth || 0)
      + (m.hasPartner ? (m.spousePreTax || 0) + (m.spouseRoth || 0) : 0)
      + (m.taxable || 0);
  }

  function buildBalancePath(log, m) {
    return [{ age: m.currentAge, balance: initialPortfolioBalance(m) }].concat(
      log.map(function (y) { return { age: y.balanceAge, balance: y.totalBal }; })
    );
  }

  // ---- V19.2: year-by-year table — three "storyline" views over the same plan ----
  // Average markets: ONE extra run through the untouched engine with stock/bond
  // volatility set to zero. The engine's random draws are multiplied by the vol
  // (stockR = stockReturn + stockVol*z), so vol=0 makes them inert and every year
  // earns exactly the long-run average — fully deterministic, engine.js unchanged.
  // Rough/Strong markets: ACTUAL simulated paths taken at the 10th / 90th percentile
  // rank of final outcome (the results array compute() already sorts that way for the
  // median) — coherent single stories whose rows reconcile, NOT per-year percentile
  // collages. Deterministic solver RNG => the same plan shows the same rows every time.
  // Rows carry contributions + stockAlloc (not displayed) so the reconciliation
  // identity is checkable from the exposed rows alone:
  //   end = start*(1 + stockAlloc*stockReturn + (1-stockAlloc)*bondReturn)
  //         + contributions - withdrawals + windfall(that age)     [while solvent]
  function tableRowsOf(log) {
    return log.map(function (y) {
      return {
        age: y.age, balanceAge: y.balanceAge,
        startBalance: y.startingBalance,
        wages: y.wages || 0,
        ss: y.ssIncome || 0,
        pensionOther: (y.pensionIncome || 0) + (y.partTimeIncome || 0), pension: y.pensionIncome || 0,      // V20.13: pension alone, for stillPaidOf
        // NOTE (verified V19.2): the engine's logged totalWithdrawal is DISCRETIONARY
        // only — RMDs are withdrawn first and logged separately in `rmd` (same reason
        // the paycheck sums rmd + wd*). Total portfolio outflow is the sum of both.
        // V19.5 (F-SURPLUS fix): net out surplusBanked -- money the engine deposited
        // BACK into taxable this year (leftover guaranteed income) never actually left
        // the portfolio to fund spending, so it shouldn't count as a withdrawal here.
        withdrawals: (y.totalWithdrawal || 0) + (y.rmd || 0) - (y.surplusBanked || 0),
        expenses: y.spending || 0,
        taxes: y.taxBill || 0,
        endBalance: y.totalBal,
        inflation: y.inflation || 1,          // cumulative (1+infl)^i for this row's cash flows
        stockAlloc: y.stockAlloc,
        contributions: (y.employeeContribution || 0) + (y.employerContribution || 0),
        solvent: y.isSolvent !== false,
        // RC1 (F3e): the full year, so every row reconciles on screen.
        //   cash:    wages + SS + pension/other + grossWithdrawals + windfallToBills + unpaid
        //            = expenses + taxes + payrollTax + savedBack - windfallBanked     (retired years)
        //   balance: startBalance + growth + contributions - grossWithdrawals + savedBack = endBalance
        // payrollTax is its own column and is NOT inside taxes (counted once).
        retired: !!y.retired,
        grossWithdrawals: (y.totalWithdrawal || 0) + (y.rmd || 0),
        rmd: y.rmd || 0,                               // V20.2: tells a required withdrawal from a needed one
        windfallToBills: y.windfallToBills || 0,
        payrollTax: y.payrollTax || 0,
        unpaid: y.unfundedNeed || 0,
        savedBack: (y.surplusBanked || 0) + (y.windfallBanked || 0),
        windfallBanked: y.windfallBanked || 0,
        conversionTaxPaid: y.conversionTaxPaid || 0,   // V20.2: savings used for a working-year Roth conversion's tax
        growth: y.investmentReturn || 0
      };
    });
  }
  function tableViewOf(result) {
    // V19.9 (A2): carry the latching everDepleted / firstDepletionAge so the table banner can
    // state "ran out at age X" even when a later recovery cleared depletionAge (V19.5 semantics).
    return { rows: tableRowsOf(result.log), depletionAge: result.depletionAge,
      everDepleted: failedOf(result), firstDepletionAge: firstFailAgeOf(result),   // V20.0 (S1): failure = $0 OR unpaid bills
      firstShortfallAge: result.firstShortfallAge, firstShortfallAmount: result.firstShortfallAmount || 0,
      // RC1 (F3e): payroll tax inside that first unpaid amount (counted once, in the same year)
      firstShortfallPayroll: (function () {
        if (!result.everShortfall) return 0;
        for (var i = 0; i < result.log.length; i++) if (result.log[i].age === result.firstShortfallAge) return result.log[i].payrollTax || 0;
        return 0;
      })(),
      solvent: !!result.solvent, finalBalance: result.finalBalance };
  }
  function buildYearTables(real, sortedResults) {
    var steadyReal = Object.assign({}, real, { stockVol: 0, bondVol: 0, numPaths: 1 });
    var steady = window.simulatePath(steadyReal, 0);
    var n = sortedResults.length;
    return {
      average: tableViewOf(steady),
      rough: tableViewOf(sortedResults[Math.floor(n * 0.10)]),
      strong: tableViewOf(sortedResults[Math.floor(n * 0.90)])
    };
  }

  // V19.19: score ONLY, computed in slices so the page stays usable while it runs.
  //
  // Why this exists: compute() is synchronous and measured at ~7s at 5,000 paths (~2.4s of
  // scoring plus ~4.4s of safe-to-spend bisection). Calling it to put a number on the Welcome
  // screen would freeze the main thread for those seconds — the buttons would be painted but
  // dead, which is worse than showing no score at all. This runs the same paths in ~40ms
  // slices, yielding to the browser between them.
  //
  // Determinism is preserved BY CONSTRUCTION, not by luck: every path is seeded from
  // SEED_BASE plus its own index, so a path's result cannot depend on when it was run or on
  // what ran alongside it. The scoring predicate is successOf() itself, not a copy of it, so
  // the two can never drift. Asserted against compute() in tests/score-async.test.js.
  //
  // Returns a cancel function; call it if the caller unmounts mid-run.
  function scoreAsync(params, onDone) {
    var m = normalizeParams(params).params;
    if (!window.simulatePath) { setTimeout(function () { onDone(null); }, 0); return function () {}; }
    var real = mapToReal(m, m.numPaths || 5000);
    real._solverDeterministic = true;
    real._solverSeedBase = SEED_BASE;
    var goal = m.legacyGoal || 0;
    var total = real.numPaths, i = 0, cancelled = false;
    // Only the fields successOf reads (V20.0: plus everShortfall) are kept, so a 10,000-path run doesn't hold
    // 10,000 full year-by-year logs alive just to count them.
    var slim = [];
    var SLICE_MS = 40;
    function step() {
      if (cancelled) return;
      var t0 = Date.now();
      while (i < total) {
        var r = window.simulatePath(real, i);
        slim.push({ everDepleted: r.everDepleted, everShortfall: r.everShortfall, finalBalance: r.finalBalance, firstShortfallAge: r.firstShortfallAge,   // V20.14: when, for lastsOf
          reserveDepleted: r.reserveDepleted, retireStartBalance: r.retireStartBalance,   // RC1 (F1)
          cut: r.log.some(isCutYear) });   // RC1 (F3d); RC2 (RC1-06): same definition as the summary
        i++;
        if ((i & 15) === 0 && (Date.now() - t0) >= SLICE_MS) break;
      }
      if (i < total) { setTimeout(step, 0); return; }
      var rate = successOf(slim, goal), exact = successExactOf(slim, goal);
      var cuts = m.enableGuardrails ? slim.filter(function (x) { return x.cut; }).length : null;
      var v = verdictWithCuts(verdictFor(exact, outcomeCountsOf(slim, goal), goal), m, cuts, total);   // RC1 (F3g, F3d): exact rate
      onDone({ params: m, successRate: rate, successExact: exact, numPaths: total, verdict: v.verdict,
        verdictWord: v.verdictWord, verdictBlurb: v.verdictBlurb, lasts: lastsOf(slim, m, real.endAge) });   // V20.14: the same shares by age that compute() gives
    }
    setTimeout(step, 0);
    return function () { cancelled = true; };
  }

  // V20.18: outcomesOf for a plan that uses automatic cuts. Every simulation runs twice, with the cuts and without, on the same markets (the same
  // seed), so each one can say whether the cuts made the difference. In slices, like scoreAsync. onDone gets null if it can't be worked out.
  function outcomesAsync(params, onDone) {
    var m = normalizeParams(params).params, stop = false;
    if (!window.simulatePath) { setTimeout(function () { onDone(null); }, 0); return function () {}; }
    var goal = m.legacyGoal || 0, run = function (p) { return Object.assign(mapToReal(p, p.numPaths || 5000), { _solverDeterministic: true, _solverSeedBase: SEED_BASE }); };
    var real = run(m), bare = run(normalizeParams(Object.assign({}, m, { enableGuardrails: false })).params), pieces = [], alone = [], i = 0;
    function step() {
      if (stop) return;
      try {
        for (var t0 = Date.now(); i < real.numPaths;) {
          var b = window.simulatePath(bare, i); alone.push(!failedOf(b) && b.finalBalance >= goal);
          pieces.push(pieceOf(window.simulatePath(real, i), goal)); i++;
          if ((i & 7) === 0 && Date.now() - t0 >= 40) break;
        }
      } catch (e) { console.error('outcomesAsync', e); onDone(null); return; }
      if (i < real.numPaths) { setTimeout(step, 0); return; }
      onDone(outcomesOf(pieces, function (k) { return alone[k]; }));
    }
    setTimeout(step, 0);
    return function () { stop = true; };
  }

  // V20.3: how often, how much and when a plan takes pre-tax money before 59 1/2 from someone who still has a
  // paying job. The money is real, but a current employer's 401(k) usually can't pay it out, and Compass
  // can't tell which account it is in. Disclosure only. Ages are that person's own.
  function jobDrawOf(results, m) {
    var hits = [];
    for (var i = 0; i < results.length; i++) {
      var log = results[i].log, u = 0, s = 0, from = null, to = null;
      for (var j = 0; j < log.length; j++) {
        var a = log[j].userJobDraw || 0, b = log[j].spouseJobDraw || 0;
        if (a > 1 || b > 1) { u += a; s += b; if (from === null) from = j; to = j; }
      }
      if (from !== null) hits.push({ total: u + s, user: u, spouse: s, from: from, to: to });
    }
    if (!hits.length) return null;
    hits.sort(function (x, y) { return x.total - y.total; });
    var mid = hits[Math.floor((hits.length - 1) / 2)], mine = mid.user >= mid.spouse;
    var age0 = mine ? m.currentAge : m.spouseAge;
    return { paths: hits.length, n: results.length, median: mid.total, who: mine ? 'user' : 'spouse', fromAge: age0 + mid.from, toAge: age0 + mid.to };
  }

  // V20.3: the two "what if" checks on Results. Each changes one thing and never touches the main score.
  // Social Security: the 2026 Trustees Report projects the retirement fund running out in late 2032, with
  // income covering 78% of benefits. Recheck when a new report comes out (each spring or summer).
  var SS_CUT = { percent: 22, year: 2033 };
  // One of you dies: at 80, or at the next step up for someone already near it. The one left keeps the
  // bigger Social Security check, spends 20% less, and gets the share of the other's pension that goes on: the
  // person's own answer (goesOn), or half until there is one. The check follows
  // that person to the plan-to age, whatever the main score covers: ending it with the couple's plan left a
  // younger widow's last 12 years out, and ran an older widower past 100.
  var SURVIVOR = { age: 80, spending: 80, pension: 50 };
  function survivorCases(m) {
    if (!m.hasPartner) return [];
    return [['user', m.currentAge, m.spouseAge], ['spouse', m.spouseAge, m.currentAge]].map(function (w) {
      for (var a = SURVIVOR.age; a < 111; a += 5) if (a > w[1] + 1) {
        var other = w[2] + a - w[1];              // the age of the one left, that year
        return other < m.endAge ? { who: w[0], age: a, otherAge: other, endAge: m.endAge + (w[0] === 'user' ? m.currentAge - m.spouseAge : 0) } : null;
      }
      return null;
    }).filter(Boolean);
  }
  function survivorReal(real, c, m) {
    return Object.assign({}, real, lifelongIncome(m, true) ? { spousePartTimeEndAge: FOR_LIFE } : {}, { endAge: c.endAge, survivorWho: c.who, survivorAge: c.age, survivorSpending: SURVIVOR.spending / 100, survivorPension: leftShare(m, c.who) / 100 });
  }
  // V20.11: what goes on to the one left when `who` ('user' | 'spouse') dies. engine.js runs one death at a time, so each of the two
  // can have a share of their own; it takes one share for that person's pension and any annuity or rent together.
  function leftAnswer(m, who) { return who === 'spouse' ? m.spousePensionLeft : m.pensionLeft; }
  function leftShare(m, who) { var v = leftAnswer(m, who); return typeof v === 'number' ? v : SURVIVOR.pension; }
  // An answer is about the income it was given for. When that changes kind (rent added to a pension, or the pension taken out), the old one is
  // dropped, so "None" said of a pension never counts for rent. For the setParams boundary in index.html, on edits only, and for the preview of one.
  // 'p' = a pension, 'o' = annuity or rent that is still paid at the age the check has that person die. Rent that stops before then was never
  // part of the question. A plan-to age or "Just me" can take the question away for a while: that alone drops nothing.
  // near = by its ages alone. Rent that ends with the plan counts as paid for life, so a shorter plan would otherwise turn a pension's answer into one about both.
  function leftKind(m, mate, near) {
    var at = SURVIVOR.age, last = mate ? m.spouseAge : m.currentAge, from = mate ? m.spousePartTimeStartAge : m.partTimeStartAge, to = mate ? m.spousePartTimeEndAge : m.partTimeEndAge; while (at <= last + 1) at += 5;
    var other = mate ? m.spouseEnablePartTime && m.spousePartTimeIncome > 0 && m.spousePartTimeType === 'other' : m.enablePartTime && m.partTimeIncome > 0 && m.partTimeType === 'other';
    return ((mate ? m.spousePension : m.pension) > 0 ? 'p' : '') + (other && from <= to && (to >= at || (!near && lifelongIncome(m, mate))) ? 'o' : '');
  }
  function leftAfter(prev, next) {
    var o = null; ['pensionLeft', 'spousePensionLeft'].forEach(function (k, i) {
      if (typeof next[k] !== 'number' || next[k] !== prev[k]) return;
      var who = i ? 'spouse' : 'user', a = goesOn(prev, who), b = goesOn(next, who);
      if (a && b ? a.what !== b.what : leftKind(prev, i, true) !== leftKind(next, i, true)) (o = o || {})[k] = null;
    });
    return o ? Object.assign({}, next, o) : next;
  }
  // null = there is nothing to ask: no such income in the years tested, or that death isn't one of the cases tested. Otherwise
  // { what: 'pension' | 'other income' | 'pension and other income', share, known: whether the share is their own answer }.
  function goesOn(m, who) {
    var c = survivorCases(m).filter(function (x) { return x.who === who; })[0], mate = who === 'spouse'; if (!c) return null;
    var kind = leftKind(m, mate), end = mate ? c.endAge + m.spouseAge - m.currentAge : c.endAge;      // the age that person would be when the check ends
    var pen = kind.indexOf('p') !== -1 && (mate ? m.spousePensionStartAge : m.pensionStartAge) < end;
    var other = kind.indexOf('o') !== -1 && (mate ? m.spousePartTimeStartAge : m.partTimeStartAge) < end;
    return pen || other ? { what: pen && other ? 'pension and other income' : pen ? 'pension' : 'other income', share: leftShare(m, who), known: typeof leftAnswer(m, who) === 'number' } : null;
  }
  // "all", "three quarters", "55%": reads before "of your pension".
  // V20.13: a rough Social Security amount at 67, for someone who doesn't have their statement. Never used unless they ask for it.
  // Built the way Social Security's own Quick Calculator does it: work from 22 until they stop (67 at the latest), today's pay from now on, and
  // pay that was 2% a year smaller for each year back, next to average wages. The 35 best years count (ssa.gov/oact/quickcalc/faqs.html).
  // bend, top: ssa.gov/oact/cola/piaformula.html and cbb.html for 2027. Part of the yearly refresh. Checked against the Quick Calculator
  // on Dec 28, 2026, with its 2026 figures: $75,000 at 50, 2,574 to its 2,568; the same stopping at 56, 2,305 to 2,286; the top pay at 38,
  // 4,369 to 4,451; $35,000 at 61, 1,488 to 1,494. So it is within 2% of theirs, which is itself called rough.
  var SS_EST = { year: 2027, bend: [1340, 8077], top: 192300, back: 0.02, from: 22, last: 67, years: 35 };
  function ssEstimate(m, who, f) {
    f = f || SS_EST;
    var mate = who === 'spouse', pay = mate ? m.spouseSalary : m.salary, now = mate ? m.spouseAge : m.currentAge, stop = mate ? m.spouseRetireAge : m.retireAge;
    if (!(pay > 0) || (mate && !m.hasPartner) || (mate ? m.spouseJobNoSS : m.jobNoSS)) return null;
    var list = []; for (var a = f.from; a < Math.min(stop, f.last); a++) list.push(Math.min(f.top, pay * Math.pow(1 + f.back, Math.min(0, a - now))));
    var sum = list.sort(function (x, y) { return y - x; }).slice(0, f.years).reduce(function (x, y) { return x + y; }, 0), avg = Math.floor(sum / f.years / 12);
    var month = 0.9 * Math.min(avg, f.bend[0]) + 0.32 * Math.max(0, Math.min(avg, f.bend[1]) - f.bend[0]) + 0.15 * Math.max(0, avg - f.bend[1]);
    month = Math.floor(month / 10) * 10;                       // to the ten dollars below: more digits would look like more than it is
    return month > 0 ? { month: month, year: month * 12, pay: pay, stop: stop } : null;
  }
  function shareWords(n) { return { 0: 'none', 25: 'a quarter', 50: 'half', 75: 'three quarters', 100: 'all' }[n] || Math.round(n * 100) / 100 + '%'; }
  // V20.10: every case of one of them dying, in the order survivorCases gives them, each with its own score and verdict.
  async function survivorRuns(m, real, tok) {
    var goal = m.legacyGoal || 0, cases = survivorCases(m), out = [];
    for (var i = 0; i < cases.length; i++) {
      var res = await runPathsAsync(survivorReal(real, cases[i], m), tok), exact = successExactOf(res, goal), v = verdictFor(exact, outcomeCountsOf(res, goal), goal);
      out.push({ who: cases[i].who, age: cases[i].age, otherAge: cases[i].otherAge, endAge: cases[i].endAge, score: successOf(res, goal), exact: exact, verdict: v.verdict, word: v.verdictWord });
      if (goal > 0) Object.assign(out[i], { goal: goal, cause: v.failCause || null });      // what falls short may be the money to leave, not the bills
    }
    return out;
  }
  // The same, on its own and in slices, for two-scores.js. onDone gets the list, or null if it can't be worked out. Returns a cancel function.
  function survivorAsync(params, onDone) {
    var tok = { cancelled: false }, m = normalizeParams(params).params;
    if (!window.simulatePath) { setTimeout(function () { onDone(null); }, 0); return function () {}; }
    survivorRuns(m, mapToReal(m, m.numPaths || 5000), tok).then(function (list) { if (!tok.cancelled) onDone(list); },
      function (e) { if (e !== CANCELLED && !tok.cancelled) { console.error('survivorAsync', e); onDone(null); } });
    return function () { tok.cancelled = true; };
  }
  // V20.5: the same plan with the bills that people with a lot of care pay, every year, for each person.
  function healthHighReal(real, m) {
    var c = healthCosts(m, true);
    return Object.assign({}, real, { healthByYear: c.you.byYear, spouseHealthByYear: c.partner ? c.partner.byYear : null });
  }
  function ssCutReal(real) { return Object.assign({}, real, { ssCutPercent: SS_CUT.percent / 100, ssCutYear: SS_CUT.year }); }
  function hasSocialSecurity(m) { return (m.ssBenefit || 0) > 0 || (!!m.hasPartner && (m.spouseSS || 0) > 0); }

  function compute(params) {
    var m = normalizeParams(params).params;   // validate + clamp every entry point (incl. numPaths)
    if (!window.simulatePath) {            // engine not loaded yet — safe placeholder
      return { params: m, successRate: 0, numPaths: m.numPaths || 5000, verdict: 'yellow', verdictWord: '…', verdictBlurb: 'Calculating…',
        medianLegacy: 0, roughLegacy: 0, strongLegacy: 0, sustainableSpending: 0, runwayYears: 0,
        paycheck: { total: 0, ss: 0, pension: 0, portfolio: 0 },
        path: [], incomeByYear: [], allocByYear: [], paths: [], totalSavings: 0, yearTables: null,
        depletionSummary: { everDepletedShare: 0, firstDepletionMedianAge: null },
        planEndAge: planEndAge(m),
        medianDepletion: { everDepleted: false, firstDepletionAge: null, recovered: false, endAge: planEndAge(m) } };
    }
    var real = mapToReal(m, m.numPaths || 5000);
    var goal = m.legacyGoal || 0;            // flat future-dollar target the plan must end at/above
    var results = runPaths(real);

    // Sort by final balance, then depletion age (matches initiateSimulation)
    results.sort(function (a, b) {
      if (a.finalBalance !== b.finalBalance) return a.finalBalance - b.finalBalance;
      var ad = a.depletionAge === null ? Infinity : a.depletionAge;
      var bd = b.depletionAge === null ? Infinity : b.depletionAge;
      return ad - bd;
    });
    var n = results.length;
    var p50 = results[Math.floor(n * 0.50)];
    var medianLog = p50.log;
    var successRate = successOf(results, goal);
    var depletionSummary = depletionSummaryOf(results);  // V19.6 (2d): danger-age insight
    var guardrailSummary = guardrailSummaryOf(results, m); // V19.21: how deep guardrail cuts went

    // Paycheck (monthly) from the median path. V18.11 (item 7): feature the HOUSEHOLD'S fully-retired
    // year (both partners have stopped working) so the breakdown matches the "once you both stop working"
    // copy, and include wages + taxes so the source bars reconcile to spending + taxes exactly.
    var userRetIdx = Math.max(0, m.retireAge - m.currentAge);
    var spouseRetIdx = m.hasPartner ? Math.max(0, (m.spouseRetireAge || 0) - (m.spouseAge || 0)) : 0;
    var retIdxRaw = Math.max(userRetIdx, spouseRetIdx);
    // V19.9 (B4): if the later partner's retirement falls BEYOND the plan horizon, there is no
    // fully-retired year to feature — the capped row still contains wages. Flag that so the UI
    // says the fully-retired paycheck is unavailable instead of labeling a still-working year
    // "once fully retired".
    var fullyRetired = retIdxRaw <= (medianLog.length - 1);
    var retIdx = Math.min(retIdxRaw, medianLog.length - 1);
    var ry = medianLog[retIdx] || {};
    // V19.9 (B4): present the paycheck as GROSS sources vs EXPLICIT uses (the V19.5 fix had netted
    // banked surplus INTO the portfolio segment, which went negative in surplus years and broke the
    // bar — positive segments then summed past 100%). Gross portfolio outflow = RMD + discretionary
    // withdrawals; leftover guaranteed income is a separate "saved back to portfolio" USE. By the
    // V19.9 (B1) household-cash identity, gross sources == spending + taxes + saved exactly.
    var grossPortfolio = (ry.rmd || 0) + (ry.wdTaxable || 0) + (ry.wdPreTax || 0) + (ry.wdRoth || 0);
    var surplusSaved = (ry.surplusBanked || 0);
    var srcTotal = (ry.ssIncome || 0) + (ry.pensionIncome || 0) + (ry.partTimeIncome || 0) + (ry.wages || 0) + grossPortfolio;
    var taxesMo = (ry.taxBill || 0) / 12;
    var spendingMo = (ry.spending || 0) / 12;
    // V20.2: when that year's bills aren't fully covered, the sources add up to what the plan CAN pay, not
    // what the household needs. `unpaid` and `needed` let the screens say so instead of calling the
    // smaller figure "what you'll need". `today` restates the total in today's dollars.
    var unpaidMo = (ry.unfundedNeed || 0) / 12, infl = ry.inflation || 1;
    var paycheck = {
      unpaid: unpaidMo,
      needed: ((ry.spending || 0) + (ry.taxBill || 0) + (ry.payrollTax || 0)) / 12,
      windfall: (ry.windfallToBills || 0) / 12,
      today: srcTotal / 12 / infl, neededToday: ((ry.spending || 0) + (ry.taxBill || 0) + (ry.payrollTax || 0)) / 12 / infl,
      total: srcTotal / 12,                        // gross monthly sources = spending + taxes + saved
      ss: (ry.ssIncome || 0) / 12,
      pension: ((ry.pensionIncome || 0) + (ry.partTimeIncome || 0)) / 12,
      wages: (ry.wages || 0) / 12,
      portfolio: grossPortfolio / 12,
      taxes: taxesMo,
      spending: spendingMo,
      saved: surplusSaved / 12,                    // leftover guaranteed income saved back (a USE)
      fullyRetired: fullyRetired,
      atAge: (ry.age != null ? ry.age : m.retireAge)
    };

    // Median legacy + runway
    var medianLegacy = Math.max(0, p50.finalBalance);
    // V19.7: rough/strong end balances for the "How It Could Play Out" outcomes strip.
    // Same percentile indices (P10/P90) and same sorted results array that buildYearTables
    // uses for its rough/strong table views, so the strip headline figures equal the
    // rough/strong final rows of the year-by-year table exactly. Purely additive — no
    // effect on successRate or any existing field.
    var roughLegacy = Math.max(0, results[Math.floor(n * 0.10)].finalBalance);
    var strongLegacy = Math.max(0, results[Math.floor(n * 0.90)].finalBalance);
    // V19.9 (A2, recovery-semantics): the runway and "lasts the full plan" claims must use the
    // LATCHING everDepleted / firstDepletionAge facts, not the end-state depletionAge — which
    // V19.5 clears when a windfall or banked surplus revives a broke balance. A median path that
    // hit $0 at 61 and recovered by 65 has depletionAge === null; reading that alone reported a
    // full-plan runway for a plan that plainly ran out. Base the runway on the FIRST time the
    // median path ran dry, and carry a recovered flag so displays can state both facts.
    var mFirstDep = failedOf(p50) ? firstFailAgeOf(p50) : null;   // V20.0 (S1): $0 or unpaid bills
    var mRunwayEndAge = (mFirstDep != null) ? mFirstDep
      : (p50.depletionAge !== null ? p50.depletionAge : real.endAge);
    // V20.2: never below 0. When a partner retires first, bills can go unpaid before YOUR retirement age, and
    // the subtraction alone put "-16 yrs" on Charts.
    var runwayYears = Math.max(0, mRunwayEndAge - m.retireAge);
    var medianDepletion = {
      everDepleted: failedOf(p50),
      firstDepletionAge: mFirstDep,
      recovered: !!(failedOf(p50) && p50.depletionAge === null && p50.finalBalance >= 1),
      endAge: real.endAge   // V20.3: planEndAge
    };

    // Sustainable spending (V19.9, B2): the highest everyday-spending level whose success stays
    // at/above the target. Success decreases monotonically in spending, so this is a clean
    // bisection — but the old version had three honesty bugs the audit caught:
    //   (1) it ASSUMED $20k was a feasible floor and never checked, so a plan that scores 0/100
    //       even at $20k still displayed "$20,000 safe";
    //   (2) it capped the ceiling at max($80k, 2×spending) and never expanded it, understating
    //       plans that stay safe well above that;
    //   (3) it reported the figure with no honesty about precision.
    // Fix: bracket adaptively (walk the floor DOWN toward $0 when even $20k fails; expand the
    // ceiling UP while it still passes) and bisect — all at the FAST sample so live recompute
    // stays ~1s (per Cris's V19.9 decision: a fast, clearly-labeled ESTIMATE rather than a slow
    // full-count verification that tripled recompute time). If no level — down to $0 — reaches
    // the target, report unavailable (null) rather than a false floor. The figure is labeled an
    // estimate in the UI (a "~" prefix and "estimate" wording) so it's never read as exact.
    // Safe-to-spend, fast sample estimate (V19.9 B2 logic). V20.0 (S6): the target test is now the
    // UNROUNDED 90%; the full-count check, the no-cuts figure and the sensitivity runs happen in
    // extrasAsync() after the score is on screen (compute stays as fast as V19.22).
    var sustainableSpending = sustainableSampleEstimate(real, goal);
    var outcomeCounts = outcomeCountsOf(results, goal);
    var earlyPenaltyPaths = 0, rothEarlyPaths = 0;
    for (var ep = 0; ep < results.length; ep++) {
      if (results[ep].earlyPenaltyTotal > 1) earlyPenaltyPaths++;
      if (results[ep].rothEarlyTotal > 1) rothEarlyPaths++;
    }
    var medianEarlyPenalty = Math.round(p50.earlyPenaltyTotal || 0);
    var successExact = successExactOf(results, goal);                     // RC1 (F3g): thresholds read the exact rate
    var vBase = verdictWithCuts(verdictFor(successExact, outcomeCounts, goal), m,
      guardrailSummary ? guardrailSummary.cutCount : null, results.length);  // RC1 (F3d)

    // Per-year series from the median path
    var path = buildBalancePath(medianLog, m);
    var incomeByYear = medianLog.filter(function (y) { return y.age >= m.retireAge; }).map(function (y) {
      return { age: y.age, ss: y.ssIncome || 0, pension: y.pensionIncome || 0, other: y.partTimeIncome || 0,
        wages: y.wages || 0,
        // V19.5 (F-SURPLUS fix): net out banked surplus -- see the paycheck note above.
        portfolio: (y.rmd || 0) + (y.wdTaxable || 0) + (y.wdPreTax || 0) + (y.wdRoth || 0) - (y.surplusBanked || 0),
        // V20.2: what the income chart needs to tell the truth. The chart used to paint everything above
        // guaranteed income as "drawn from your portfolio", even in years the portfolio was empty, and left
        // out the withdrawals that pay taxes.
        windfall: y.windfallToBills || 0, unpaid: y.unfundedNeed || 0,
        taxes: (y.taxBill || 0) + (y.payrollTax || 0),
        need: y.spending || 0 };
    });
    var allocByYear = medianLog.map(function (y) {
      var stock = Math.round((y.stockAlloc != null ? y.stockAlloc : real.stockAllocation) * 100);
      return { age: y.age, stock: stock, bond: 100 - stock };
    });
    if (allocByYear.length) {
      var endStock = m.enableGlidePath ? Math.round(m.glidePathEndStock) : allocByYear[allocByYear.length - 1].stock;
      allocByYear.push({ age: real.endAge, stock: endStock, bond: 100 - endStock });
    }
    var paths = results.map(function (r) { return { path: buildBalancePath(r.log, m) }; });

    // V19.2: year-by-year table views (one extra 1-path steady run + two already-simulated paths)
    var yearTables = buildYearTables(real, results);

    var totalSavings = initialPortfolioBalance(m);
    // RC1 (F3e): the first unpaid year in the steady (average-markets) projection, for the sentence
    // under the verdict and the link to that row of the year table.
    var av = yearTables && yearTables.average;
    var firstShortfall = (av && av.firstShortfallAge != null)
      ? { age: av.firstShortfallAge, amount: Math.round(av.firstShortfallAmount), payroll: Math.round(av.firstShortfallPayroll), view: 'average' } : null;

    // V20.2: savings used to pay the extra tax on Roth conversions while everyone still works, in the
    // average-markets projection. Shown in "What's behind this score?" so the cost is never invisible.
    var conversionTax = { total: 0, years: 0 };
    if (av) av.rows.forEach(function (row) { if (row.conversionTaxPaid > 0.5) { conversionTax.total += row.conversionTaxPaid; conversionTax.years++; } });

    var v = vBase;
    return Object.assign({
      planEndAge: real.endAge, jobDraw: jobDrawOf(results, m), whatIf: null,   // V20.3 (whatIf: filled by extrasAsync)
      conversionTax: conversionTax,
      params: m, successRate: successRate, successExact: successExact, numPaths: real.numPaths,
      sustainableSpending: sustainableSpending, runwayYears: runwayYears, medianLegacy: medianLegacy,
      sustainableSpendingNoCuts: null, sustainableChecked: false,           // V20.0 (S6): filled by extrasAsync
      outcomeCounts: outcomeCounts, sensitivity: null,                      // V20.0 (S6): null = not run yet
      earlyAccess: { penaltyPaths: earlyPenaltyPaths, medianPenalty: medianEarlyPenalty, rothEarlyPaths: rothEarlyPaths },
      goal: goal,
      roughLegacy: roughLegacy, strongLegacy: strongLegacy,
      paycheck: paycheck,
      path: path, incomeByYear: incomeByYear, allocByYear: allocByYear, paths: paths, totalSavings: totalSavings,
      yearTables: yearTables, depletionSummary: depletionSummary, medianDepletion: medianDepletion,
      firstShortfall: firstShortfall,                                        // RC1 (F3e)
      // One person still at work and saving can leave a little when a bill goes unpaid. Then nobody says that savings are gone.
      savingsLeft: someLeftOf(results),
      lasts: lastsOf(results, m, real.endAge), stillPaid: stillPaidOf(av, m) || stillPaidOf(yearTables && yearTables.rough, m),      // V20.13
      guardrailSummary: guardrailSummary,
      // V20.18: the bar under the score. null = the plan had automatic cuts, and whether they made the difference takes a second run (outcomesAsync).
      outcomes: guardrailSummary && guardrailSummary.cutCount ? null : outcomesOf(results.map(function (r) { return pieceOf(r, goal); }), null),
      helpPlan: healthHelpPlan(m, medianLog)                                  // V20.5
    }, v);
  }


  // ---- V20.0 (S6): safe-to-spend search, shared by compute (sample) and extrasAsync (full) ----
  var SUSTAIN_TARGET = 90;          // percent, compared UNROUNDED
  var SPEND_CAP = 2000000;          // sane upper bound for the ceiling walk
  function samplePathsFor(full) { return Math.max(50, Math.round(full * 250 / 1500)); }
  // Bracket + bisect on the fast sample. Returns the rounded-down estimate, or null if nothing
  // down to $0 reaches the target. evalAt(spend) -> unrounded success %.
  function* sustainableSearch(baseReal) {
    var lo = 20000, hi = Math.max(80000, Math.round(baseReal.lifestyleSpending * 2));
    if ((yield lo) < SUSTAIN_TARGET) {
      var downs = [10000, 5000, 2000, 0], placed = false;
      for (var di = 0; di < downs.length; di++) {
        if ((yield downs[di]) >= SUSTAIN_TARGET) { hi = (di === 0 ? lo : downs[di - 1]); lo = downs[di]; placed = true; break; }
      }
      if (!placed) return null;
    } else {
      while (hi < SPEND_CAP && (yield hi) >= SUSTAIN_TARGET) { lo = hi; hi = Math.min(SPEND_CAP, hi * 2); }
    }
    for (var k = 0; k < 9; k++) {
      var mid = (lo + hi) / 2;
      if ((yield mid) >= SUSTAIN_TARGET) lo = mid; else hi = mid;
    }
    return Math.floor(lo / 1000) * 1000;   // round down so the estimate leans safe
  }
  function sustainableSampleEstimate(baseReal, goal) {
    var bp = samplePathsFor(baseReal.numPaths || 5000);
    var it = sustainableSearch(baseReal), step = it.next();
    while (!step.done) {
      step = it.next(successExactOf(runPaths(Object.assign({}, baseReal, { lifestyleSpending: step.value, numPaths: bp })), goal));
    }
    return step.value;
  }

  // Runs one set of paths in ~40ms slices so the page stays responsive (same seeds as runPaths,
  // so results are identical to the synchronous run -- determinism by construction, as scoreAsync).
  var CANCELLED = { cancelled: true };
  function tick() { return new Promise(function (res) { setTimeout(res, 0); }); }
  async function runPathsAsync(real, tok) {
    real = Object.assign({}, real, { _solverDeterministic: true, _solverSeedBase: SEED_BASE });
    var out = [], t0 = Date.now();
    for (var i = 0; i < real.numPaths; i++) {
      var r = window.simulatePath(real, i);
      out.push({ everDepleted: r.everDepleted, everShortfall: r.everShortfall, finalBalance: r.finalBalance, firstShortfallAge: r.firstShortfallAge,   // V20.14: when, for lastsOf
          reserveDepleted: r.reserveDepleted, retireStartBalance: r.retireStartBalance,   // RC1 (F1)
          rothEarly: r.rothEarlyTotal > 1 });                                               // RC2 (RC1-01)
      if ((i & 15) === 15 && Date.now() - t0 >= 40) {
        await tick(); if (tok.cancelled) throw CANCELLED; t0 = Date.now();
      }
    }
    return out;
  }

  // V20.0 (S6): the slower checks, after the score is on screen. Delivers once:
  //   sustainableSpending      -- the sample estimate CONFIRMED at the full path count against the
  //                               unrounded 90% (lowered until it truly passes)
  //   sustainableSpendingNoCuts -- with guardrails on: the level that works with no automatic cuts
  //   sensitivity              -- [{kind:'rule55'|'roth', base, alt, delta, verdictChanges, material}]
  //                               material = 3+ points OR a different verdict (Cris, 2026-12-11)
  // `base` is compute()'s result for the same params. Returns a cancel function.
  // RC1 (performance): opts.progressive delivers twice -- first the confirmed safe-to-spend figures
  // (sensitivity: null = still checking), then the full result with the "what if" checks, which
  // now confirm their own safe-to-spend and take longer. Without it, one final delivery (tests).
  function extrasAsync(params, base, onDone, opts) {
    var progressive = !!(opts && opts.progressive);
    var tok = { cancelled: false };
    if (!window.simulatePath || !base) { setTimeout(function () { onDone(null); }, 0); return function () {}; }
    var m = normalizeParams(params).params;
    var goal = m.legacyGoal || 0;
    var real = mapToReal(m, m.numPaths || 5000);
    var full = real.numPaths;
    async function exactAt(baseReal, spend, n) {
      return successExactOf(await runPathsAsync(Object.assign({}, baseReal, { lifestyleSpending: spend, numPaths: n }), tok), goal);
    }
    async function confirm(baseReal, cand) {
      if (cand == null) return (await exactAt(baseReal, 0, full)) >= SUSTAIN_TARGET ? 0 : null;
      if ((await exactAt(baseReal, cand, full)) >= SUSTAIN_TARGET) return cand;
      for (var st = 1; st <= 3; st++) {       // usually one or two $1k steps
        var c2 = cand - st * 1000;
        if (c2 < 0) return null;
        if ((await exactAt(baseReal, c2, full)) >= SUSTAIN_TARGET) return c2;
      }
      var hiF = cand - 3000, loF = Math.floor(hiF * 0.8 / 1000) * 1000;
      while (loF > 0 && (await exactAt(baseReal, loF, full)) < SUSTAIN_TARGET) { hiF = loF; loF = Math.floor(loF * 0.8 / 1000) * 1000; }
      if (loF <= 0 && (await exactAt(baseReal, 0, full)) < SUSTAIN_TARGET) return null;
      while (hiF - loF > 1000) {
        var midF = Math.floor((loF + hiF) / 2000) * 1000;
        if (midF <= loF) break;
        if ((await exactAt(baseReal, midF, full)) >= SUSTAIN_TARGET) loF = midF; else hiF = midF;
      }
      return loF;
    }
    // RC1 (F2b): a confirmed limit must pass at the full path count AND $1,000 more must fail.
    // confirm() only steps down; climb() checks the next step up and keeps going if it passes.
    // RC2 (RC1-04): a step that would overshoot the cap tests the CAP ITSELF first. If the cap passes,
    // the result is the cap and reads "at least" (capped); if it fails, the bracket ends at the cap.
    // RC1 returned the last passing step, so the same plan could show $2,000,000 or $1,999,000.
    async function climb(baseReal, v) {
      if (v == null) return v;
      var lo = v, hi = null, stepUp = 1000;
      while (hi == null) {
        if (lo >= SPEND_CAP) return SPEND_CAP;
        var t = Math.min(lo + stepUp, SPEND_CAP);
        if ((await exactAt(baseReal, t, full)) >= SUSTAIN_TARGET) { lo = t; stepUp *= 2; } else hi = t;
      }
      while (hi - lo > 1000) {
        var mid = lo + Math.floor((hi - lo) / 2000) * 1000;
        if (mid <= lo) break;
        if ((await exactAt(baseReal, mid, full)) >= SUSTAIN_TARGET) lo = mid; else hi = mid;
      }
      return lo;
    }
    async function confirmedLimit(baseReal, cand) { return climb(baseReal, await confirm(baseReal, cand)); }
    async function searchAsync(baseReal) {
      var bp = samplePathsFor(full), it = sustainableSearch(baseReal), step = it.next();
      while (!step.done) step = it.next(await exactAt(baseReal, step.value, bp));
      return confirmedLimit(baseReal, step.value);
    }
    (async function () {
      var out = { sustainableChecked: true };
      out.sustainableSpending = await confirmedLimit(real, base.sustainableSpending);
      out.sustainableSpendingNoCuts = m.enableGuardrails
        ? await searchAsync(Object.assign({}, real, { enableGuardrails: false })) : null;
      out.sustainableCapped = isCapped(out.sustainableSpending);                 // RC2 (RC1-04)
      out.sustainableNoCutsCapped = isCapped(out.sustainableSpendingNoCuts);
      // RC1 (Stage 2): the entered budget with automatic adjustments OFF, on the SAME market paths
      // (paths are seeded by index, so path i sees identical returns in both runs). Everything else,
      // including scheduled reductions, is held fixed. Never touches the saved plan.
      if (m.enableGuardrails) {
        var noAdj = await runPathsAsync(Object.assign({}, real, { enableGuardrails: false }), tok);
        var cNo = outcomeCountsOf(noAdj, goal);
        out.noAdjust = { n: cNo.n, funded: cNo.funded, success: cNo.success };
      } else out.noAdjust = null;
      if (progressive && !tok.cancelled) onDone(Object.assign({}, out, { sensitivity: null, whatIf: null, partial: true }));
      // V20.3: the "what if" rows, on the same market paths as the score. The harder of the two deaths shows.
      var whatIf = { base: base.successRate, survivor: null, ssCut: null, health: null };
      // V20.10: opts.noSurvivor when the page already shows that score at the top (two-scores.js works it out).
      (opts && opts.noSurvivor ? [] : await survivorRuns(m, real, tok)).forEach(function (c) {
        if (!whatIf.survivor || c.exact < whatIf.survivor.exact) whatIf.survivor = { who: c.who, age: c.age, otherAge: c.otherAge, endAge: c.endAge, rate: c.score, exact: c.exact, spending: SURVIVOR.spending, pension: leftShare(m, c.who) };
      });
      if (hasSocialSecurity(m)) {
        var cRes = await runPathsAsync(ssCutReal(real), tok);
        whatIf.ssCut = { percent: SS_CUT.percent, year: SS_CUT.year, rate: successOf(cRes, goal), exact: successExactOf(cRes, goal) };
      }
      var hRes = await runPathsAsync(healthHighReal(real, m), tok);                 // V20.5
      whatIf.health = { rate: successOf(hRes, goal), exact: successExactOf(hRes, goal) };
      out.whatIf = whatIf;
      if (progressive && !tok.cancelled) onDone(Object.assign({}, out, { sensitivity: null, partial: true }));
      // RC1 (F2a, F2c): each "what if" changes ONE assumption from the current plan. Material when the
      // score moves 3+ points, the verdict changes (exact rates), OR the confirmed safe-to-spend moves
      // 5%+ of the current plan's confirmed amount, either direction. $0 vs a positive amount flags
      // without dividing by zero; two zeros don't. "No amount works" (null) compares as $0. All
      // material items are kept, sorted by priority: verdict change, then larger score change, then
      // larger safe-to-spend change, then Rule of 55 before Roth. Results shows the first; details
      // list the rest.
      // RC2 (RC1-13, Cris 2026-12-12): the 3-point trigger and the priority use the EXACT difference
      // (integer arithmetic on simulation counts, so exactly 3.00 points qualifies and 2.6 doesn't).
      var baseCounts = base.outcomeCounts || { n: full, success: Math.round((base.successExact || 0) * full / 100) };
      var vBase = verdictForRate(base.successExact != null ? base.successExact : base.successRate);
      var safeBase = out.sustainableSpending, safeBaseCap = out.sustainableCapped;
      async function sens(kind, altReal, extra) {
        var altRes = await runPathsAsync(altReal, tok);
        var altRate = successOf(altRes, goal), altExact = successExactOf(altRes, goal);
        var altSucc = outcomeCountsOf(altRes, goal).success, nA = altRes.length, nB = baseCounts.n;
        var vAlt = verdictForRate(altExact);
        var safeAlt = await searchAsync(altReal);                       // async: never blocks the page
        var sc = safeChangeOf(safeBase, safeAlt, safeBaseCap, isCapped(safeAlt));
        var deltaExact = altExact - (base.successExact != null ? base.successExact : base.successRate);
        var reasons = [];
        if (scoreMovedExact(baseCounts.success, nB, altSucc, nA)) reasons.push('score');
        if (vAlt.verdict !== vBase.verdict) reasons.push('verdict');
        if (sc.material) reasons.push('safe');
        return Object.assign({ kind: kind, base: base.successRate, alt: altRate, delta: altRate - base.successRate,
          deltaExact: deltaExact, verdictChanges: vAlt.verdict !== vBase.verdict, altVerdictWord: vAlt.verdictWord,
          safeBase: safeBase, safeAlt: safeAlt, safeBaseCapped: safeBaseCap, safeAltCapped: isCapped(safeAlt),
          safeChangePct: sc.pct, safeIndeterminate: sc.indeterminate,
          material: reasons.length > 0, reasons: reasons }, extra || {});
      }
      var list = [];
      var unsureUser = rule55Relevant(m, 'user') && m.rule55 === 'unsure';
      var unsureSpouse = rule55Relevant(m, 'spouse') && m.spouseRule55 === 'unsure';
      if (unsureUser || unsureSpouse) {
        var mYes = Object.assign({}, m, unsureUser ? { rule55: 'all' } : {}, unsureSpouse ? { spouseRule55: 'all' } : {});
        list.push(await sens('rule55', mapToReal(mYes, full),
          { who: unsureUser && unsureSpouse ? 'both' : (unsureUser ? 'user' : 'spouse') }));
      }
      if (base.earlyAccess && base.earlyAccess.rothEarlyPaths > 0) {
        list.push(await sens('roth', Object.assign({}, real, { _rothEarlyWorstCase: true }),
          { pathShare: shareText(base.earlyAccess.rothEarlyPaths, full) }));
      } else if (safeBase != null && safeBase > 0) {
        // RC2 (RC1-01): the entered budget uses no Roth money before 59 1/2, but the RECOMMENDED
        // budget (the confirmed safe-to-spend) might. Check there, and say so before the user moves to
        // it. Compared on safe-to-spend only: the entered budget's score is unaffected by definition.
        var atSafe = Object.assign({}, real, { lifestyleSpending: safeBase });
        var safeRes = await runPathsAsync(atSafe, tok);
        var rothAtSafe = safeRes.filter(function (x) { return x.rothEarly; }).length;
        if (rothAtSafe > 0) {
          var stressed = Object.assign({}, atSafe, { _rothEarlyWorstCase: true });
          var stRes = await runPathsAsync(stressed, tok);
          var safeSt = await searchAsync(Object.assign({}, real, { _rothEarlyWorstCase: true }));
          var sc2 = safeChangeOf(safeBase, safeSt, safeBaseCap, isCapped(safeSt));
          list.push({ kind: 'rothAtSafe', base: base.successRate, alt: base.successRate, delta: 0, deltaExact: 0,
            verdictChanges: false, safeBase: safeBase, safeAlt: safeSt, safeBaseCapped: safeBaseCap, safeAltCapped: isCapped(safeSt),
            safeChangePct: sc2.pct, safeIndeterminate: sc2.indeterminate, material: sc2.material, reasons: sc2.material ? ['safe'] : [],
            pathShare: shareText(rothAtSafe, full), entered: m.spending,
            fundedAtSafe: outcomeCountsOf(safeRes, goal).funded, fundedAtSafeStressed: outcomeCountsOf(stRes, goal).funded, n: full });
        }
      }
      out.sensitivity = sortSensitivity(list);
      if (!tok.cancelled) onDone(out);
    })().catch(function (e) { if (e !== CANCELLED) { console.error('extrasAsync', e); if (!tok.cancelled) onDone(null); } });
    return function () { tok.cancelled = true; };
  }

  // RC1 (F2a): change in CONFIRMED safe-to-spend vs the current plan's confirmed amount.
  // null ("no amount works") compares as $0. Pending figures must never reach here.
  // RC2 (RC1-04): a capped figure is only a LOWER bound ("at least"). No percentage is ever computed
  // from a lower bound. Material only when the bound alone proves a 5%+ change: base capped and alt
  // >= 5% below the cap (the true drop can only be larger), or alt capped and the cap >= 5% above base.
  // Otherwise (incl. both capped) the change is indeterminate and not flagged on safe-to-spend.
  // RC2 (RC1-13): "the score moved 3+ points" on the EXACT rates, in integer arithmetic on the
  // simulation counts, so exactly 3.00 points qualifies and 2.99 doesn't (no floating-point edge).
  function scoreMovedExact(baseSucc, nB, altSucc, nA) {
    return Math.abs(altSucc * nB - baseSucc * nA) * 100 >= 3 * nA * nB;
  }
  function isCapped(v) { return v != null && v >= SPEND_CAP; }
  function safeChangeOf(b, a, bCap, aCap) {
    var B = b == null ? 0 : b, Aa = a == null ? 0 : a;
    if (bCap || aCap) {
      if (bCap && aCap) return { pct: null, material: false, indeterminate: true };
      if (bCap) return (SPEND_CAP - Aa) * 20 >= SPEND_CAP ? { pct: null, material: true, indeterminate: false } : { pct: null, material: false, indeterminate: true };
      return (B === 0 || (SPEND_CAP - B) * 20 >= B) ? { pct: null, material: true, indeterminate: false } : { pct: null, material: false, indeterminate: true };
    }
    if (B === 0 && Aa === 0) return { pct: 0, material: false };
    if (B === 0) return { pct: null, material: true };                   // $0 -> positive: flag, no division
    return { pct: Math.round(1000 * (Aa - B) / B) / 10, material: Math.abs(Aa - B) * 20 >= B };   // |change| >= 5%, exact for whole dollars
  }
  // RC1 (F2c): priority order for "what could change your result" items (material first).
  var SENS_ORDER = { rule55: 0, roth: 1, rothAtSafe: 2 };
  function sortSensitivity(list) {
    return list.slice().sort(function (a, b) {
      if (a.material !== b.material) return a.material ? -1 : 1;
      if (a.verdictChanges !== b.verdictChanges) return a.verdictChanges ? -1 : 1;
      var d = Math.abs(b.deltaExact != null ? b.deltaExact : b.delta) - Math.abs(a.deltaExact != null ? a.deltaExact : a.delta); if (d) return d;   // RC2 (RC1-13): exact
      var pa = a.safeChangePct == null ? Infinity : Math.abs(a.safeChangePct), pb = b.safeChangePct == null ? Infinity : Math.abs(b.safeChangePct);
      if (pa !== pb) return pb - pa;
      var oa = a.kind in SENS_ORDER ? SENS_ORDER[a.kind] : 9, ob = b.kind in SENS_ORDER ? SENS_ORDER[b.kind] : 9;   // 0 is a real rank
      return oa - ob;
    });
  }

  // ---- formatting helpers (same as mock-engine) --------------------------------
  function formatCurrency(num, opts) {
    opts = opts || {};
    if (num == null || isNaN(num)) return '—';
    var abs = Math.abs(num);
    if (opts.compact && abs >= 1000000) return '$' + (num / 1000000).toFixed(abs >= 10000000 ? 1 : 2) + 'M';
    if (opts.compact && abs >= 1000) return '$' + Math.round(num / 1000) + 'k';
    return '$' + Math.round(num).toLocaleString();
  }
  function formatPct(num) { return (num == null || isNaN(num)) ? '—' : Math.round(num) + '%'; }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function ssFactor(claimAge) {
    var fra = 67;
    if (claimAge >= fra) return 1 + (claimAge - fra) * 0.08;
    return Math.max(0.6, 1 - (fra - claimAge) * 0.06);
  }

  window.MockEngine = {
    DEFAULTS: DEFAULTS, compute: compute, scoreAsync: scoreAsync, computeMoves: computeMoves,
    normalizeParams: normalizeParams, rule55Relevant: rule55Relevant,   // V20.0 (S4)
    ssWaitable: ssWaitable,                                              // V20.2
    extrasAsync: extrasAsync,                                            // V20.0 (S6)
    formatCurrency: formatCurrency, formatPct: formatPct, clone: clone, ssFactor: ssFactor,
    shareText: shareText,   // V20.0 (S6)
    coveredText: coveredText, unpaidText: unpaidText, retirePatch: retirePatch,   // V20.9
    safeChangeOf: safeChangeOf, sortSensitivity: sortSensitivity,   // RC1 (F2a, F2c)
    isCapped: isCapped, SPEND_CAP: SPEND_CAP, isCutYear: isCutYear,   // RC2 (RC1-04, RC1-06)
    scoreMovedExact: scoreMovedExact,                                 // RC2 (RC1-13)
    PART_B: PART_B, upgradeEarlierSample: upgradeEarlierSample,       // V20.1
    loanPart: loanPart, HEALTH65: HEALTH65, SAMPLE_MARK: SAMPLE_MARK, EARLIER_SAMPLE_HEALTH65: EARLIER_SAMPLE_HEALTH65,   // V20.4
    planEndAge: planEndAge, lifelongIncome: lifelongIncome, spousalTopUp: spousalTopUp,               // V20.3
    SS_CUT: SS_CUT, SURVIVOR: SURVIVOR, survivorCases: survivorCases,  // V20.3
    survivorAsync: survivorAsync,   // V20.10
    outcomesAsync: outcomesAsync,   // V20.18
    goesOn: goesOn, leftAfter: leftAfter, leftKind: leftKind, shareWords: shareWords,   // V20.11
    SS_EST: SS_EST, ssEstimate: ssEstimate,   // V20.13
    HEALTH: HEALTH, HEALTH_KEYS: HEALTH_KEYS, healthCosts: healthCosts, healthSplit: healthSplit, healthForNew: healthForNew, healthNewBase: healthNewBase, healthAsked: healthAsked, healthAnswer: healthAnswer, healthHelpLimit: healthHelpLimit   // V20.5
  };
})();
