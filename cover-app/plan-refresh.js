// cover-app/plan-refresh.js — V20.1 (V19.19 origin)
// The two stateful bits of the Welcome/update work, extracted as PURE functions so they
// can be proven in node rather than reasoned about in a browser.
//
// Why this file exists: both pieces below have silent failure modes. A wrong stamp decision
// destroys the one fact the Welcome screen reports. A wrong field decision turns "I left this
// alone" into "$0", which produces a plausible-looking catastrophic plan rather than an
// obvious crash. Neither is safe to verify by reading.
//
// No DOM, no React, no localStorage — callers own all of that.

(function (root) {
  'use strict';

  // ---- Staleness stamp ----------------------------------------------------------

  // What should be written to the stamp key on this params change, if anything?
  //   isFirstPersist  the mount write — the app re-saves a migrated plan on first load,
  //                   and stamping there would mark an old plan as edited today.
  //   pendingSavedAt  a just-loaded file's own savedAt, consumed once (CompassIO.parsePlan).
  //   nowISO          caller-supplied clock, so tests are deterministic.
  // Returns an ISO string to write, or null to write nothing.
  //
  // V19.20 (F8): returns { write: iso } | { clear: true } | null. A loaded file whose edit date
  // is unknown (UNKNOWN_STAMP) CLEARS the stamp — "we don't know" — rather than stamping today.
  var UNKNOWN_STAMP = '__unknown__';
  function decideStamp(isFirstPersist, pendingSavedAt, nowISO) {
    if (isFirstPersist) return null;
    if (pendingSavedAt === UNKNOWN_STAMP) return { clear: true };
    if (typeof pendingSavedAt === 'string' && pendingSavedAt) return { write: pendingSavedAt };
    return { write: nowISO };
  }

  function validISO(v) {
    return typeof v === 'string' && v !== '' && v !== UNKNOWN_STAMP && isFinite(Date.parse(v));
  }

  // V19.20 (F8): the two dates a saved file carries. savedAt is when the plan's NUMBERS were last
  // edited (the stored stamp, or null when nobody knows); exportedAt is when the file was made.
  // Before V19.20 savedAt was the save time, so save→load reset the staleness clock to today.
  function fileStamps(storedStampISO, nowISO) {
    return { savedAt: validISO(storedStampISO) ? storedStampISO : null, exportedAt: nowISO };
  }

  // V19.20 (F8): the edit date to adopt from a parsed file. Only a file that also carries
  // exportedAt was written by V19.20+, so only then is savedAt really an edit date. A V19.19
  // file's savedAt is its SAVE time and must not be trusted as one.
  function fileEditStamp(obj) {
    if (!obj || typeof obj !== 'object') return UNKNOWN_STAMP;
    if (!validISO(obj.exportedAt)) return UNKNOWN_STAMP;
    return validISO(obj.savedAt) ? obj.savedAt : UNKNOWN_STAMP;
  }

  var MS_PER_DAY = 86400000;
  // Months old, and whether that is old enough to prompt a refresh.
  // STALE_MONTHS is the threshold: below it the Welcome screen greets, above it it nudges.
  var STALE_MONTHS = 3;

  function describeStaleness(savedAtISO, nowISO) {
    if (typeof savedAtISO !== 'string' || !savedAtISO) {
      return { known: false, months: null, phrase: null, stale: true };
    }
    var then = Date.parse(savedAtISO), now = Date.parse(nowISO);
    if (!isFinite(then) || !isFinite(now)) {
      return { known: false, months: null, phrase: null, stale: true };
    }
    var days = Math.floor((now - then) / MS_PER_DAY);
    if (days < 0) days = 0;                       // a clock skew must not read as the future
    // Calendar months, not days/30.4375 — averaging undercounts, so a plan last touched on
    // 10 June 2025 read as "13 months ago" on 10 August 2026 when any human would say 14.
    var months = 0;
    if (days > 0) {
      var a = new Date(then), b = new Date(now);
      months = (b.getUTCFullYear() - a.getUTCFullYear()) * 12 + (b.getUTCMonth() - a.getUTCMonth());
      if (b.getUTCDate() < a.getUTCDate()) months -= 1;
      if (months < 0) months = 0;
    }
    var phrase;
    if (days < 1) phrase = 'today';
    else if (days === 1) phrase = 'yesterday';
    else if (days < 30) phrase = days + ' days ago';
    else if (months < 24) phrase = months + ' month' + (months === 1 ? '' : 's') + ' ago';
    else phrase = Math.floor(months / 12) + ' years ago';
    return { known: true, months: months, phrase: phrase, stale: months >= STALE_MONTHS };
  }

  // ---- V20.1: reading the stored plan ---------------------------------------------

  // The plan this browser stored, normalized; null when there is none. An untouched older sample moves
  // to this year's Part B premium, but only the first time a browser opens it with this year's figures.
  // `movedYear` is the year already applied here (compassSampleYear). Once it matches, last year's
  // amount in that box is something a person typed, and it stays. Throws on unreadable text, as
  // JSON.parse always did here; the app shell falls back to the sample.
  // V20.4: `askAgain` = this browser held a V20.4 plan whose house payment wasn't the loan alone. If the answer is gone from the
  // stored plan, V20.3 saved over it (a rollback, or an old tab), so ask again instead of taking the payment for the loan.
  // V20.5: `answers` = the health answers kept beside the plan (healthAnswers). They come back only when an older version dropped them:
  // the plan has no such setting, and still holds the two amounts those answers gave.
  // V20.11: `left` = the same for what share of a pension goes on (leftAnswers): an older version drops those two.
  function readStoredPlan(text, movedYear, ME, askAgain, answers, left) {
    if (!text) return null;
    var raw = JSON.parse(text);
    if (answers && raw.healthEach === undefined) {
      try {
        var h = JSON.parse(answers);
        if (h && h.healthEach === true && ['healthcare', 'healthcare65', 'hasPartner', 'currentAge', 'spouseAge'].every(function (k) { return raw[k] === h[k]; })) raw = Object.assign({}, raw, h);
      } catch (e) {}
    }
    if (left && raw.pensionLeft === undefined && raw.spousePensionLeft === undefined) {
      try {
        var s = JSON.parse(left);
        // Each person's answer on its own, so a change to one pension in an old tab doesn't cost the other one its answer.
        if (s) Object.keys(LEFT_SAME).forEach(function (a) {
          if (typeof s[a] === 'number' && LEFT_WHO.concat(LEFT_SAME[a]).every(function (k) { return raw[k] === s[k]; })) { raw = Object.assign({}, raw); raw[a] = s[a]; }
        });
      } catch (e) {}
    }
    if (askAgain && raw.paymentIncludes === undefined) raw.paymentIncludes = 'ask';
    if (movedYear !== ME.SAMPLE_MARK) raw = ME.upgradeEarlierSample(raw);
    return ME.normalizeParams(raw).params;
  }

  // The settings that tell this plan, and the income the answers are about, from another one.
  var LEFT_WHO = ['hasPartner', 'currentAge', 'spouseAge'], LEFT_SAME = {
    pensionLeft: ['pension', 'enablePartTime', 'partTimeIncome', 'partTimeType', 'partTimeStartAge', 'partTimeEndAge'],
    spousePensionLeft: ['spousePension', 'spouseEnablePartTime', 'spousePartTimeIncome', 'spousePartTimeType', 'spousePartTimeStartAge', 'spousePartTimeEndAge'] };
  function leftAnswers(p) {
    if (typeof p.pensionLeft !== 'number' && typeof p.spousePensionLeft !== 'number') return null;
    var out = {}; LEFT_WHO.concat(LEFT_SAME.pensionLeft, LEFT_SAME.spousePensionLeft, 'pensionLeft', 'spousePensionLeft').forEach(function (k) { out[k] = p[k]; }); return out;
  }
  // null when there is nothing worth keeping: no cost for each person, or nobody who stops before 65 and no answer or amount of theirs. The ages tell this plan from
  // another one with the same amounts.
  function healthAnswers(p, ME) {
    if (!p.healthEach || !(ME.healthCosts(p).early.length || ME.HEALTH_KEYS.some(function (k) { return k !== 'healthEach' && p[k] !== ME.DEFAULTS[k]; }))) return null;
    var out = {};
    ME.HEALTH_KEYS.concat('healthcare', 'healthcare65', 'hasPartner', 'currentAge', 'spouseAge').forEach(function (k) { out[k] = p[k]; });
    return out;
  }

  // ---- V20.1: the yearly update reminder ------------------------------------------

  // The opening screen asks for a yearly update from January 1 until it is done for that year. "Done"
  // is a year kept in its own browser key (compassYearlyDone), never in the plan or a saved file, and
  // is NOT the edit stamp above: any single edit moves that stamp, so it can't prove a real refresh.
  // Years are the DEVICE'S LOCAL years. In UTC, December 31 evening in Texas is already January 1.
  //
  // Reads the stored value. Anything that isn't a year or the 0 marker means "no note yet" (null). So does
  // a year later than this one: it was written while the clock was ahead (previewing the reminder, say),
  // and trusting it would switch the reminder off when that January really comes.
  function readYearlyNote(text, now) {
    if (typeof text !== 'string' || !/^(0|\d{4})$/.test(text)) return null;
    return Number(text) > now.getFullYear() ? null : Number(text);
  }
  // The note for a plan that has none: an existing plan the first time V20.1 runs, or a file just
  // loaded (a different plan). It is the year those numbers were last edited; 0 when nobody knows (or the
  // date is in the future, which can't be right), so it is due. In December nothing new falls due -- the
  // reminder starts January 1 -- so it reads as done. Never a year beyond this one.
  function yearlyNoteFor(editedISO, now) {
    var year = now.getFullYear();
    if (now.getMonth() === 11) return year;
    var edited = validISO(editedISO) ? new Date(editedISO).getFullYear() : 0;
    return edited > year ? 0 : edited;
  }
  function yearlyReminder(now, doneYear) {
    var year = now.getFullYear();
    return { year: year, due: !(typeof doneYear === 'number' && doneYear >= year) };
  }
  // Has the calendar passed the year of the tax, Social Security and Medicare figures in engine.js?
  // An unknown figures year says nothing rather than guessing.
  function figuresBehind(now, figuresYear) {
    return typeof figuresYear === 'number' && isFinite(figuresYear) && now.getFullYear() > figuresYear;
  }

  // ---- Field write-back ---------------------------------------------------------

  // Parse one money/number entry. Returns a finite number, or null meaning "no usable
  // entry — keep what was stored".
  //
  // The whole risk of the update flow lives in this function: '' must NOT become 0, while
  // '0' MUST become 0 (a genuinely empty Roth is a real answer). Anything that cannot be
  // read as a number keeps the stored value rather than guessing.
  function parseEntry(raw) {
    if (raw === null || raw === undefined) return null;
    if (typeof raw === 'number') return isFinite(raw) ? raw : null;
    if (typeof raw !== 'string') return null;
    var s = raw.replace(/[$,\s]/g, '');
    if (s === '') return null;                    // untouched / cleared — never zero
    if (!/^-?\d*\.?\d+$/.test(s)) return null;    // garbage — keep what was stored
    var n = Number(s);
    return isFinite(n) ? n : null;
  }

  // Apply a map of raw entries onto stored params.
  //   stored  the params object as currently saved
  //   edits   { fieldName: rawEntry } — missing, null, '' all mean "unchanged"
  // Returns { params, changed: [names], kept: [names] }.
  // params is a NEW object; stored is never mutated. Fields absent from edits are copied
  // through untouched, so this can never drop a field it was not asked about.
  function applyFieldEdits(stored, edits) {
    var out = {}, changed = [], kept = [];
    var k;
    for (k in stored) if (Object.prototype.hasOwnProperty.call(stored, k)) out[k] = stored[k];
    if (!edits || typeof edits !== 'object') return { params: out, changed: changed, kept: kept };
    for (k in edits) {
      if (!Object.prototype.hasOwnProperty.call(edits, k)) continue;
      if (!Object.prototype.hasOwnProperty.call(stored, k)) continue;  // unknown key — ignore
      var v = parseEntry(edits[k]);
      if (v === null) { kept.push(k); continue; }
      if (v === stored[k]) { kept.push(k); continue; }                 // retyped the same number
      out[k] = v;
      changed.push(k);
    }
    return { params: out, changed: changed, kept: kept };
  }

  // ---- Which steps apply --------------------------------------------------------

  // Bucket 1 only. Each step is skipped when it cannot apply to this household, so a
  // retired single person with no pension sees two steps rather than five.
  function stepsFor(params) {
    var p = params || {};
    var couple = !!p.hasPartner;
    var working = p.currentAge < p.retireAge;
    var spouseWorking = couple && p.spouseAge < p.spouseRetireAge;
    var claiming = p.currentAge >= p.ssClaimAge;
    var spouseClaiming = couple && p.spouseAge >= p.spouseClaimAge;
    var hasPension = (p.pension || 0) > 0 || (couple && (p.spousePension || 0) > 0);
    var steps = [];
    steps.push({ id: 'ages', fields: couple ? ['currentAge', 'spouseAge'] : ['currentAge'] });
    steps.push({ id: 'balances', fields: couple
      ? ['userPreTax', 'userRoth', 'spousePreTax', 'spouseRoth', 'taxable']
      : ['userPreTax', 'userRoth', 'taxable'] });
    if (working || spouseWorking) {
      var sal = [];
      if (working) sal.push('salary');
      if (spouseWorking) sal.push('spouseSalary');
      steps.push({ id: 'salaries', fields: sal });
    }
    if (!claiming || !spouseClaiming) {
      var ss = [];
      if (!claiming) ss.push('ssBenefit');
      if (couple && !spouseClaiming) ss.push('spouseSS');
      if (ss.length) steps.push({ id: 'socialSecurity', fields: ss });
    }
    if (hasPension) {
      var pen = [];
      if ((p.pension || 0) > 0) pen.push('pension');
      if (couple && (p.spousePension || 0) > 0) pen.push('spousePension');
      steps.push({ id: 'pension', fields: pen });
    }
    return steps;
  }

  // Prior-year wages shadow salary and feed the SS earnings test. When someone updates a
  // salary the matching wages figure must move with it, or the two silently diverge — but
  // only when they were in step to begin with. If the user had deliberately set them apart,
  // that intent is preserved.
  function syncPriorWages(before, after) {
    var out = {}, k;
    for (k in after) if (Object.prototype.hasOwnProperty.call(after, k)) out[k] = after[k];
    if (after.salary !== before.salary && before.priorYearWages === before.salary) {
      out.priorYearWages = after.salary;
    }
    if (after.spouseSalary !== before.spouseSalary && before.spousePriorYearWages === before.spouseSalary) {
      out.spousePriorYearWages = after.spouseSalary;
    }
    return out;
  }

  // ---- V19.20 (F4): checking one update box ------------------------------------

  // Same parser and rules as the questionnaire's entry boxes (NumericEntry.validateDraft),
  // so the two ways of entering a number agree. Whole numbers only; ages 18–100 (the
  // engine's own currentAge range); money zero or more with no cap.
  var ENTRY_RULES = {
    age:   { precision: 0, min: 18, max: 100 },
    money: { precision: 0, min: 0, max: Infinity }
  };
  function numericEntry() {
    if (root && root.NumericEntry) return root.NumericEntry;
    if (typeof require === 'function') return require('./numeric-entry.js');
    return null;
  }
  // Returns { status: 'unchanged' } | { status: 'changed', value } |
  //         { status: 'invalid', reason: 'number'|'precision'|'range' }.
  // A blank box is 'unchanged' (keeps the stored value) — never zero.
  function checkEntry(kind, raw, stored) {
    var text = (raw === null || raw === undefined) ? '' : String(raw);
    if (text.trim() === '') return { status: 'unchanged' };
    var r = numericEntry().validateDraft(text, ENTRY_RULES[kind] || ENTRY_RULES.money);
    if (!r.ok) return { status: 'invalid', reason: r.reason };
    if (r.value === stored) return { status: 'unchanged' };
    return { status: 'changed', value: r.value };
  }
  function entryMessage(kind, reason) {
    if (kind === 'age') {
      if (reason === 'precision') return 'Use whole years, like 64.';
      if (reason === 'range') return 'Enter an age from 18 to 100.';
      return 'Type your age in digits, like 64.';
    }
    if (reason === 'precision') return 'Use whole dollars, without cents.';
    if (reason === 'range') return 'This can’t be negative.';
    return 'Type the full amount in digits, like 600000 — not 600k.';
  }

  // ---- V19.20 (F1): retirement age moved by the app, not the user -------------------

  // normalizeParams forces retirement age to come after current age. When an age update
  // crosses the retirement age, the app moves it silently and models another working year.
  // This tracks that move so the Cover can keep saying so until the user picks an age.
  //   record      the stored record, or null: { user?: {from,to}, spouse?: {from,to} }
  //   prev        params before this write
  //   requested   what the caller asked to store (pre-normalization)
  //   normalized  what was actually stored
  // Returns the new record, or null when nothing is outstanding.
  function trackOne(rec, prevR, reqR, normR) {
    reqR = Number(reqR);
    if (isFinite(reqR) && normR !== reqR) {
      return { from: (rec && rec.to === reqR) ? rec.from : reqR, to: normR };
    }
    if (prevDiffers(prevR, reqR)) return null;     // the user chose a retirement age
    if (rec && normR !== rec.to) return null;        // no longer true
    return rec || null;
  }
  function prevDiffers(a, b) { return Number(a) !== Number(b); }
  function trackRetireMove(record, prev, requested, normalized) {
    var r = record || {}, p = prev || {}, q = requested || {}, n = normalized || {};
    var out = {};
    var u = trackOne(r.user, p.retireAge, q.retireAge, n.retireAge);
    if (u) out.user = u;
    if (n.hasPartner) {
      var s = trackOne(r.spouse, p.spouseRetireAge, q.spouseRetireAge, n.spouseRetireAge);
      if (s) out.spouse = s;
    }
    return (out.user || out.spouse) ? out : null;
  }
  function retireMoveWarnings(record, params) {
    var w = [];
    if (!record || !params) return w;
    if (record.user && params.retireAge === record.user.to) {
      w.push({ who: 'user', from: record.user.from, to: record.user.to });
    }
    if (params.hasPartner && record.spouse && params.spouseRetireAge === record.spouse.to) {
      w.push({ who: 'spouse', from: record.spouse.from, to: record.spouse.to });
    }
    return w;
  }
  // Fields normalization moved on a write, excluding the ones the user typed themselves.
  function adjustedFields(before, normalizedAfter, notes, typed) {
    var out = [], seen = {};
    (notes || []).forEach(function (f) {
      if (seen[f] || (typed && typed.indexOf(f) !== -1)) return;
      seen[f] = true;
      if (before && normalizedAfter && before[f] !== normalizedAfter[f]) {
        out.push({ field: f, from: before[f], to: normalizedAfter[f] });
      }
    });
    return out;
  }

  // ---- V19.20 (F2): the update summary's headline ------------------------------------
  function updateHeadline(before, after) {
    if (after == null) return 'Working out where that leaves you…';
    if (before == null) return 'Here’s where you stand.';
    if (after > before) return 'Better than you left it.';
    if (after < before) return 'Worth a closer look.';
    return 'Right where you left it.';
  }

  // ---- V19.22 (F9): linked settings that contradict each other --------------------
  // Input Data enforces each linked rule only on the box being edited, so changing the OTHER
  // box (or a stored plan, a loaded file, the update flow) can leave a pair that silently
  // drops income or moves a cut. Disclosure only: nothing here changes params or math.
  // Reads UI-level params (whole-number percents). Each conflict names the box to fix
  // (`field`, a param key) so the same text appears inline and on Results.
  // Rule 6 (stocks by end above stocks now) is deliberately absent: a rising glide path is
  // allowed on purpose (Cris, 2026-11-10). Rules 8-13 are sensible engine readings.
  function num(v) { return typeof v === 'number' && isFinite(v); }
  function pct(v) { return Number(v).toFixed(1) + '%'; }
  function findConflicts(p) {
    // Someone the plan ends for before they stop work pays nothing before 65 (real-engine.js healthEarly).
    function paysBefore65(stop, age) { return num(stop) && stop < 65 && !(num(age) && num(p.endAge) && num(p.currentAge) && stop - age >= planEndAge(p) - p.currentAge); }
    var out = [];
    if (!p || typeof p !== 'object') return out;
    if (p.enablePartTime && num(p.partTimeStartAge) && num(p.partTimeEndAge) &&
        p.partTimeEndAge < p.partTimeStartAge) {
      out.push({ id: 'partTimeEnd', field: 'partTimeEndAge',
        text: 'Your part-time income is set to stop at ' + p.partTimeEndAge + ', before it starts at ' +
          p.partTimeStartAge + ', so the plan counts none of it. Set “To your age” to ' +
          p.partTimeStartAge + ' or later.' });
    }
    if (p.hasPartner && p.spouseEnablePartTime && num(p.spousePartTimeStartAge) && num(p.spousePartTimeEndAge) &&
        p.spousePartTimeEndAge < p.spousePartTimeStartAge) {
      out.push({ id: 'spousePartTimeEnd', field: 'spousePartTimeEndAge',
        text: 'Your partner’s part-time income is set to stop at ' + p.spousePartTimeEndAge +
          ', before it starts at ' + p.spousePartTimeStartAge + ', so the plan counts none of it. Set “To partner’s age” to ' +
          p.spousePartTimeStartAge + ' or later.' });
    }
    if (p.enableRothConversion && num(p.rothConversionStartAge) && num(p.rothConversionEndAge) &&
        p.rothConversionEndAge < p.rothConversionStartAge) {
      out.push({ id: 'rothEnd', field: 'rothConversionEndAge',
        text: 'Roth conversions are set to stop at ' + p.rothConversionEndAge + ', before they start at ' +
          p.rothConversionStartAge + ', so the plan converts nothing. Set the conversions’ “To age” to ' +
          p.rothConversionStartAge + ' or later.' });
    }
    if (p.enableWindfall && num(p.windfallAge) && num(p.currentAge) && p.windfallAge < p.currentAge) {
      out.push({ id: 'windfallPast', field: 'windfallAge',
        text: 'Your windfall is set for age ' + p.windfallAge + ', but you’re ' + p.currentAge +
          ' now, so the plan leaves it out. Already received it? Then it belongs in your balances. ' +
          'Still coming? Update the age.' });
    }
    // V20.0 (S6, audit case 03): the plan's last year is the one before its end age, so a windfall at
    // or after the end age never reaches the math. Say so instead of letting a chart mention it.
    if (p.enableWindfall && num(p.windfallAge) && num(p.endAge) && p.windfallAge >= planEndAge(p)) {
      out.push({ id: 'windfallAfterEnd', field: 'windfallAge',
        text: 'Your windfall is set for age ' + p.windfallAge + ', but the plan ends at ' + planEndAge(p) +
          ', so it isn’t counted. Set it to age ' + (planEndAge(p) - 1) + ' or earlier, or extend the plan.' });
    }
    if (p.enableSpendingReduction && num(p.spendingReductionAge) && num(p.retireAge) &&
        p.spendingReductionAge < p.retireAge) {
      out.push({ id: 'slowDownEarly', field: 'spendingReductionAge',
        text: 'Your spending slow-down age (' + p.spendingReductionAge + ') comes before you retire (' +
          p.retireAge + '), so the cut applies from your first year of retirement. If you meant that, set it to ' +
          p.retireAge + '. If not, choose a later age.' });
    }
    if (p.enableGuardrails && num(p.guardrailCeiling) && num(p.guardrailFloor) &&
        p.guardrailFloor >= p.guardrailCeiling) {
      out.push({ id: 'guardrailOrder', field: 'guardrailFloor',
        text: '“Win back trims below” (' + pct(p.guardrailFloor) + ') is set at or above “Ceiling (cut above)” (' +
          pct(p.guardrailCeiling) + '). It should be the lower of the two, so there’s a range where spending holds steady. ' +
          'Set it below ' + pct(p.guardrailCeiling) + '.' });
    }
    // V20.2: settings whose whole window is already behind the person. The boxes start at the sample's ages
    // (income 65 to 70, conversions 65 to 72, mortgage paid off at 70), so anyone older who turned one on
    // got $0 of it with no word on screen. A $3,000 mortgage left a 72-year-old's score at 97, not 74.
    if (p.enablePartTime && p.partTimeIncome > 0 && num(p.partTimeEndAge) && p.partTimeEndAge >= p.partTimeStartAge) {
      if (p.partTimeEndAge < p.currentAge) out.push({ id: 'partTimePast', field: 'partTimeEndAge',
        text: 'Your part-time / other income is set to stop at ' + p.partTimeEndAge + ', but you’re ' + p.currentAge +
          ' now, so the plan counts none of it. Set “To your age” to the last age you expect it.' });
      else if (p.partTimeStartAge >= planEndAge(p)) out.push({ id: 'partTimeAfterEnd', field: 'partTimeEndAge',
        text: 'Your part-time / other income starts at ' + p.partTimeStartAge + ', but the plan ends at ' + planEndAge(p) +
          ', so the plan counts none of it.' });
    }
    if (p.hasPartner && p.spouseEnablePartTime && p.spousePartTimeIncome > 0 && num(p.spousePartTimeEndAge) &&
        p.spousePartTimeEndAge >= p.spousePartTimeStartAge) {
      var partnerEnd = partnerAgeAtEnd(p), oldEnd = p.spouseAge + p.endAge - p.currentAge;
      if (p.spousePartTimeEndAge < p.spouseAge) out.push({ id: 'spousePartTimePast', field: 'spousePartTimeEndAge',
        text: 'Your partner’s part-time income is set to stop at ' + p.spousePartTimeEndAge + ', but they’re ' + p.spouseAge +
          ' now, so the plan counts none of it. Set “To partner’s age” to the last age they expect it.' });
      else if (p.spousePartTimeStartAge >= partnerEnd) out.push({ id: 'spousePartTimeAfterEnd', field: 'spousePartTimeEndAge',
        text: 'Your partner’s part-time income starts at ' + p.spousePartTimeStartAge + ', but they’ll be ' + partnerEnd +
          ' when the plan ends, so the plan counts none of it.' });
      // V20.3: a younger partner's income, entered as lasting to where the plan used to end, stops short once they
      // are covered. (Your own needs no note: real-engine.js lifelongIncome carries it on.)
      else if (p.coverPartner && p.spousePartTimeType === 'other' && partnerEnd === p.endAge && oldEnd < p.endAge &&
        (p.spousePartTimeEndAge === oldEnd || p.spousePartTimeEndAge === oldEnd - 1)) out.push({ id: 'spouseIncomeStopsShort', field: 'spousePartTimeEndAge',
        text: 'Your partner’s other income stops at ' + p.spousePartTimeEndAge + ', but the plan runs until they’re ' + p.endAge +
          '. If it lasts for life, set “To partner’s age” to ' + p.endAge + '.' });
    }
    if (p.enableRothConversion && p.rothConversionAmount > 0 && num(p.rothConversionEndAge) &&
        p.rothConversionEndAge >= p.rothConversionStartAge) {
      if (p.rothConversionEndAge < p.currentAge) out.push({ id: 'rothPast', field: 'rothConversionEndAge',
        text: 'Roth conversions are set to stop at ' + p.rothConversionEndAge + ', but you’re ' + p.currentAge +
          ' now, so the plan converts nothing. Set the conversions’ “To age” later, or turn them off.' });
      else if (p.rothConversionStartAge >= planEndAge(p)) out.push({ id: 'rothAfterEnd', field: 'rothConversionEndAge',
        text: 'Roth conversions start at ' + p.rothConversionStartAge + ', but the plan ends at ' + planEndAge(p) +
          ', so the plan converts nothing.' });
    }
    if (p.housingType === 'own' && p.mortgagePayment > 0 && num(p.mortgageLastAge) && p.mortgageLastAge < p.currentAge) {
      out.push({ id: 'mortgagePast', field: 'mortgageLastAge',
        text: 'Your mortgage is set to be paid off at ' + p.mortgageLastAge + ', but you’re ' + p.currentAge +
          ' now, so the plan leaves the payment out. Set the age of your last payment. If it’s already paid off, set the payment to $0.' });
    }
    // V20.4: what the house payment covers. The loan ends; property tax and insurance don't. $890 a month entered as all loan
    // scored 92 for a plan that is 72 with the $300 of tax and insurance split out. One note at a time.
    if (p.housingType === 'own' && p.mortgagePayment > 0) {
      var payment = usd(p.mortgagePayment), monthly = (p.propertyTax || 0) / 12;
      // Past its payoff age the payment isn't counted at all, and the note above says so: ask once that is fixed.
      var over = num(p.mortgageLastAge) && p.mortgageLastAge < p.currentAge;
      if (p.paymentIncludes === 'ask') { if (!over) out.push({ id: 'paymentAsk', field: 'paymentIncludes',
        text: 'Does your ' + payment + ' house payment include property tax and insurance? Until you say, Compass counts all of it as the loan, which ends at ' + p.mortgageLastAge + '.' }); }
      else if (!(p.propertyTax > 0)) out.push({ id: 'homeCostZero', field: 'propertyTax',
        text: p.paymentIncludes === 'yes'
          ? 'Your ' + payment + ' payment includes property tax and insurance, but their yearly cost is still $0. Enter it, because they go on after the mortgage ends. Your mortgage statement lists them as escrow: multiply the monthly amount by 12.'
          : 'This plan counts $0 for property tax and home insurance. If your ' + payment + ' house payment covers them, say so under the payment and enter their yearly cost, because they go on after the mortgage ends.' });
      else if (p.paymentIncludes === 'yes' && monthly > p.mortgagePayment) out.push({ id: 'escrowTooBig', field: 'propertyTax',
        text: usd(p.propertyTax) + ' a year is ' + usd(monthly) + ' a month, more than your whole ' + payment + ' payment. Check both amounts.' });
    }
    // V20.2: a monthly figure in the yearly home-cost box (see homeCostNote). On Results only when it is far
    // too low to be likely; the box itself carries the note up to a higher figure.
    if (p.housingType === 'own' && p.propertyTax > 0 && p.propertyTax < VERY_LOW_HOME_COST) {
      out.push({ id: 'homeCostLow', field: 'propertyTax', text: homeCostNote(p.propertyTax) });
    }
    // V20.2 (Cris, 2026-12-24): a partner with no pay still needs a "retires at" age, and household
    // retirement spending starts when EITHER person retires. Typed too early it starts the whole budget years
    // too soon (one test plan scored 21 to 36 depending on that age alone). Say which age to use.
    if (p.hasPartner && num(p.spouseRetireAge) && num(p.retireAge)) {
      var theirs = partnerAgeWhenYouRetire(p), mine = yourAgeWhenPartnerRetires(p);
      if (!(p.spouseSalary > 0) && p.salary > 0 && p.spouseRetireAge !== theirs && theirs > p.spouseAge && theirs <= 80) {
        out.push({ id: 'partnerNoPay', field: 'spouseRetireAge',
          text: 'Your partner has no pay in this plan, so set “Partner retires at” to ' + theirs + ', their age the year you retire. ' +
            'Retirement spending starts when either of you retires, so ' + (p.spouseRetireAge < theirs ? 'an earlier age starts it too soon.' : 'their age should match your date.') });
      } else if (!(p.salary > 0) && p.spouseSalary > 0 && p.retireAge !== mine && mine > p.currentAge && mine <= 80) {
        out.push({ id: 'youNoPay', field: 'retireAge',
          text: 'You have no pay in this plan, so set “You retire at” to ' + mine + ', your age the year your partner retires. ' +
            'Retirement spending starts when either of you retires, so ' + (p.retireAge < mine ? 'an earlier age starts it too soon.' : 'your age should match their date.') });
      }
    }
    // V20.3: a monthly Social Security amount in the yearly box (see monthlySSNote).
    // `keep`: V20.4: the person can say the amount is right, once, and the note stays away until it changes (see keptAdd).
    [['ssBenefit', 'Your'], ['spouseSS', 'Your partner’s']].forEach(function (w) {
      if (w[0] === 'spouseSS' && !p.hasPartner) return;
      if (monthlySSNote(p[w[0]])) out.push({ id: w[0] + 'Monthly', field: w[0],
        text: w[1] + ' Social Security is set to ' + usd(p[w[0]]) + ' a year, about ' + usd(p[w[0]] / 12) + ' a month. The box is yearly, so if ' +
          usd(p[w[0]]) + ' is the monthly amount, enter ' + usd(p[w[0]] * 12) + '. If it’s right, ' + saySo(w[0]), keep: true });
    });
    // V20.4: a plan still holding the after-65 figure Compass used to fill in, the Medicare premium alone. The plan keeps it.
    // (V20.5: once each person has a cost of their own, that amount is only a mirror, unless it was carried over as theirs.)
    if (OLD_HEALTH65.indexOf(p.healthcare65) !== -1 && (!p.healthEach || p.healthFrom65 === p.healthcare65)) out.push({ id: 'health65Old', field: 'healthcare65',
      text: 'Health costs after 65 are ' + usd(p.healthcare65) + ' a person a year. That’s the basic Medicare premium alone, which Compass used to fill in. A typical person pays about ' +
        usd(HEALTH65.typical) + ' in all, or ' + usd(HEALTH65.medigap) + ' with a Medigap supplement.', keep: true });
    // V20.5: and the example before 65, which was never marked as one. Only someone who stops work before 65 pays it.
    if (!p.healthEach && p.healthcare === OLD_HEALTH && (paysBefore65(p.retireAge, p.currentAge) || (p.hasPartner && paysBefore65(p.spouseRetireAge, p.spouseAge))))
      out.push({ id: 'healthOld', field: 'healthcare',
        text: 'Health costs before 65 are ' + usd(OLD_HEALTH) + ' a person a year, an example Compass used to fill in. The real cost can be under $1,000 or close to $20,000, depending on who covers you. Say whose plan it will be' +
          (p.hasPartner ? ' and each of you gets a cost that fits.' : ' and you get a cost that fits.'), keep: true });
    // V20.4: the same for a pension.
    [['pension', 'Your'], ['spousePension', 'Your partner’s']].forEach(function (w) {
      if (w[0] === 'spousePension' && !p.hasPartner) return;
      if (monthlyPensionNote(p[w[0]], p, w[0])) out.push({ id: w[0] + 'Monthly', field: w[0],
        text: w[1] + ' pension is set to ' + usd(p[w[0]]) + ' a year, about ' + usd(p[w[0]] / 12) + ' a month. The box is yearly, so if ' +
          usd(p[w[0]]) + ' is the monthly amount, enter ' + usd(p[w[0]] * 12) + '. If it’s right, ' + saySo(w[0]), keep: true });
    });
    // V20.8: and a month's pay. The short path has asked since V20.7; the chapters and saved plans didn't.
    [['salary', 'Your'], ['spouseSalary', 'Your partner’s']].forEach(function (w) {
      if (w[0] === 'spouseSalary' && !p.hasPartner) return;
      if (monthlyYearNote(p[w[0]], PAY_MONTHLY_MIN)) out.push({ id: w[0] + 'Monthly', field: w[0],
        text: w[1] + ' pay is set to ' + usd(p[w[0]]) + ' a year, about ' + usd(p[w[0]] / 12) + ' a month. The box is yearly, so if ' + usd(p[w[0]]) + ' is the monthly amount, enter ' +
          usd(p[w[0]] * 12) + '. If it’s right, ' + saySo(w[0]), keep: true });
    });
    // V20.8: a year's house payment in the monthly box (see yearlyPaymentNote).
    var pay = yearlyPaymentNote(p);
    if (pay) out.push({ id: 'mortgagePaymentYearly', field: 'mortgagePayment',
      text: 'Your house payment is set to ' + usd(p.mortgagePayment) + ' a month, which is ' + usd(p.mortgagePayment * 12) + ' a year. If ' + usd(p.mortgagePayment) + ' is the yearly amount, enter ' +
        usd(pay.monthly) + '. If it’s right, ' + saySo('mortgagePayment'), keep: true });
    // V20.6: and a yearly rent in the monthly box (see yearlyRentNote).
    var rent = p.housingType === 'rent' ? yearlyRentNote(p.monthlyRent) : null;
    // V20.7: and a month's everyday spending in the yearly box. $4,000 a year scored 100 with nothing said about it.
    if (monthlyYearNote(p.spending, 500)) out.push({ id: 'spendingMonthly', field: 'spending',
      text: 'Your everyday spending is set to ' + usd(p.spending) + ' a year, about ' + usd(p.spending / 12) + ' a month. The box is yearly, so if ' + usd(p.spending) + ' is the monthly amount, enter ' +
        usd(p.spending * 12) + '. If it’s right, ' + saySo('spending'), keep: true });
    if (rent) out.push({ id: 'monthlyRentYearly', field: 'monthlyRent',
      text: 'Your rent is set to ' + usd(p.monthlyRent) + ' a month, which is ' + usd(p.monthlyRent * 12) + ' a year. If ' + usd(p.monthlyRent) + ' is the yearly amount, enter ' +
        usd(rent.monthly) + '. If it’s right, ' + saySo('monthlyRent'), keep: true });
    return out;
  }
  // V20.4: amounts a person has said are right, as { setting: amount }. An amount that changes is asked about again. Kept in its
  // own browser key, never in the plan or a file.
  function readKept(text) {
    try { var v = JSON.parse(text); return v && typeof v === 'object' && !Array.isArray(v) ? v : {}; } catch (e) { return {}; }
  }
  // V20.6: rent is the exception to "asked again when it changes". $6,500 a month is an ordinary rent in some cities, and + or - on it
  // asked again at every tap. A yes covers amounts within a quarter of it; a yearly figure typed later is further off than that.
  // V20.8: the same for a house payment, for pay (a raise each year), and for a pension above the old limit.
  var KEPT_NEARBY = ['monthlyRent', 'mortgagePayment', 'salary', 'spouseSalary'];
  function isKept(kept, field, value) {
    if (!kept) return false;
    var was = kept[field];
    if (was === value) return true;
    if (!num(was) || !num(value)) return false;
    return (KEPT_NEARBY.indexOf(field) !== -1 || (/ension$/.test(field) && was > SS_MONTHLY_MAX)) && Math.abs(value - was) <= was * 0.25;
  }
  // V20.8: where the box is, in the chapters' own titles (a test compares them). ShortStart.relabel turns them into the short path's.
  var BOX_CHAPTER = { salary: 'Salary & contributions', spouseSalary: 'Salary & contributions', spending: 'Spending', ssBenefit: 'Guaranteed income', spouseSS: 'Guaranteed income', pension: 'Guaranteed income', spousePension: 'Guaranteed income',
    mortgagePayment: 'Your home', propertyTax: 'Your home', monthlyRent: 'Your home' };
  function saySo(field) { return 'say so under the box, in “' + BOX_CHAPTER[field] + '”.'; }
  // What Results lists. `plan` = what the screens share. V20.8: with it, a home with no costs at all is questioned too (see zeroHomeCostNote). It isn't in
  // findConflicts because the sample, and every new plan, starts that way: only the marks beside the plan tell our $0 from theirs.
  function openConflicts(p, kept, plan) {
    var list = findConflicts(p);
    if (plan && !plan.isSample && !plan.isExample('propertyTax') && zeroHomeCostNote(p)) list.push({ id: 'homeCostNone', field: 'propertyTax',
      text: 'This plan has no house payment and $0 a year for property tax and home insurance. Most owners still pay those after the house is paid off. ' +
        'Enter their yearly cost, and take them out of everyday spending if you counted them there. If it’s really $0, ' + saySo('propertyTax'), keep: true });
    return list.filter(function (c) { return !(c.keep && (isKept(kept, c.field, p[c.field]) || (plan && plan.isExample(c.field)))); });
  }
  function usd(n) { return '$' + Math.round(n).toLocaleString('en-US'); }

  // ---- V20.3: how long the plan runs ------------------------------------------------
  // The same rule as MockEngine.planEndAge (a test keeps them equal): with coverPartner on, a plan for two
  // runs until the younger partner reaches the plan-to age. On your timeline, so it can pass that age.
  function planEndAge(p) {
    return p.endAge + (p.hasPartner && p.coverPartner ? Math.max(0, p.currentAge - p.spouseAge) : 0);
  }
  function partnerAgeAtEnd(p) { return p.spouseAge + planEndAge(p) - p.currentAge; }

  // ---- V20.3: monthly Social Security in the yearly box ------------------------------
  // Statements lead with a monthly figure, and $2,100 typed as a year's benefit took a test plan from 48 to
  // 6. No monthly benefit is above about $5,500, and few yearly ones are below it, so this asks and never
  // changes anything by itself. Returns { text, yearly } or null.
  var SS_MONTHLY_MIN = 200, SS_MONTHLY_MAX = 5500;
  function monthlySSNote(value) {
    return num(value) && value >= SS_MONTHLY_MIN && value <= SS_MONTHLY_MAX ? yearlyNote(value) : null;
  }
  function yearlyNote(value) {
    return { yearly: value * 12, text: usd(value) + ' a year is only about ' + usd(value / 12) + ' a month. This box is yearly. Is ' + usd(value) + ' the monthly amount?' };
  }

  // V20.4: the same figures as real-engine.js, which this file can't load (a test keeps them equal).
  var HEALTH65 = { typical: 3600, medigap: 6800 }, OLD_HEALTH65 = [2435, 2513];
  var OLD_HEALTH = 8000;   // V20.5: the example before 65 (DEFAULTS.healthcare; a test keeps them equal)

  // V20.8: PAY_MONTHLY_MIN = the smallest pay worth asking about, on every screen.
  var PAY_MONTHLY_MIN = 200;
  // V20.7: the short path asks for a year's pay and a year's spending, and people think of both by the month. Same idea: it only asks.
  function monthlyYearNote(value, min) {
    if (!num(value) || value < min || value >= 10000) return null;
    return yearlyNote(value);
  }

  // V20.4: a pension is quoted by the month too, and $1,100 typed as a year's worth took a test plan from 90 to 39. Same
  // range and same words. A small yearly pension is real, so this only ever asks.
  // V20.8: above that range the amount alone can't tell: about 3 in 10 real pensions are $5,500 to $16,666 a YEAR (SSA, Income of the Population 55
  // or Older, table 6.A1). So a larger one is questioned only when the plan shows a career that pays one that size (careerPension).
  function monthlyPensionNote(value, p, key) {
    var small = monthlySSNote(value);
    return small || (p && num(value) && value > SS_MONTHLY_MAX && value * 12 <= PENSION_MAX && careerPension(value, p, key === 'spousePension') ? yearlyNote(value) : null);
  }
  // With no sign there is no question, only the amount by the month, so that someone can see a slip for themselves.
  function pensionHint(value, p, key) {
    return num(value) && value > SS_MONTHLY_MAX && value * 12 <= PENSION_MAX && !monthlyPensionNote(value, p, key) ? usd(value) + ' a year is about ' + usd(value / 12) + ' a month.' : null;
  }
  // PENSION_MAX is the box's own limit (a test compares them). The signs: health cover from a military, teacher or government career, a job outside
  // Social Security, or no Social Security of their own. Twelve times the amount must also not pass their pay: a pension rarely does. A military
  // one comes from an earlier career, so today's pay says nothing about it.
  var PENSION_MAX = 200000;
  function careerPension(value, p, mate) {
    var covers = p.healthEach ? mate ? [p.spouseHealthPlan, p.spouseHealth65Plan] : [p.healthPlan, p.health65Plan] : [], pay = mate ? p.spouseSalary : p.salary;
    if (covers.indexOf('military') !== -1) return true;
    if (pay >= 10000 && value * 12 > pay) return false;
    return covers.indexOf('retiree') !== -1 || (pay > 0 && !!(mate ? p.spouseJobNoSS : p.jobNoSS)) || (mate ? p.spouseSS : p.ssBenefit) === 0;
  }

  // V20.6: the other way round: a year's rent in the monthly box. $18,000 typed there is $216,000 a year. The box stops at $20,000, so
  // that is the top of the range; few monthly rents reach $5,000, and few yearly ones are under it. Returns { text, monthly } or null.
  var RENT_YEARLY_MIN = 5000;
  function yearlyRentNote(value) {
    if (!num(value) || value < RENT_YEARLY_MIN) return null;
    return { monthly: Math.round(value / 12), text: usd(value) + ' a month is ' + usd(value * 12) + ' a year. This box is monthly. Is ' + usd(value) + ' your yearly rent?' };
  }

  // V20.8: the same for a house payment. Not once its last payment is behind them: it isn't counted then, and findConflicts says so.
  function yearlyPaymentNote(p) {
    var v = p.mortgagePayment;
    if (p.housingType !== 'own' || !num(v) || v < RENT_YEARLY_MIN || (num(p.mortgageLastAge) && p.mortgageLastAge < p.currentAge)) return null;
    return { monthly: Math.round(v / 12), text: usd(v) + ' a month is ' + usd(v * 12) + ' a year. This box is monthly. Is ' + usd(v) + ' what you pay in a year?' };
  }
  // V20.8: a home with no house payment and no property tax or insurance. The house gets paid off; those go on. Returns { text } or null.
  function zeroHomeCostNote(p) {
    if (p.housingType !== 'own' || p.mortgagePayment > 0 || p.propertyTax > 0) return null;
    return { text: 'Most owners still pay property tax and insurance after the house is paid off. If yours is in your everyday spending, move it here. Is it really $0 a year?' };
  }

  // ---- V20.3: a pension that starts while everyone still works ------------------------
  // Compass doesn't model spending until someone retires: pay, and any income beside it, is taken to cover
  // life. So those early checks add nothing to savings. Say so under the box (who = 'user' | 'spouse').
  function earlyPensionNote(p, who) {
    var mine = who !== 'spouse';
    if (!mine && !p.hasPartner) return null;
    if (!((mine ? p.pension : p.spousePension) > 0)) return null;
    var starts = Math.max(0, mine ? p.pensionStartAge - p.currentAge : p.spousePensionStartAge - p.spouseAge);
    var stops = Math.min(p.retireAge - p.currentAge, p.hasPartner ? p.spouseRetireAge - p.spouseAge : Infinity);
    if (starts >= stops) return null;
    return 'This pension starts before ' + (p.hasPartner ? 'either of you retires' : 'you retire') +
      '. Compass assumes you spend those early checks, so they don’t add to your savings.';
  }

  // ---- V20.3: example numbers in a new plan ------------------------------------------
  // A new plan opens on the sample household's numbers. The "Sample" label went away after ONE edit, and
  // then a skipped box scored as the person's own ($210,000 of Roth and taxable savings nobody typed: 98,
  // not 83). `touched` lists the boxes a person has set or confirmed since starting; null means this plan
  // isn't tracked (every plan from before V20.3, and any loaded file). Kept in its own browser key,
  // never in the plan or a file. Only personal facts are listed, not settings most people leave alone.
  var EXAMPLES = [
    ['currentAge', 'your age', 0], ['retireAge', 'when you retire', 0], ['spouseAge', 'partner’s age', 0, 'two'], ['spouseRetireAge', 'when your partner retires', 0, 'two'],
    ['userPreTax', 'your pre-tax savings', 1], ['userRoth', 'your Roth savings', 1], ['taxable', 'taxable savings', 1],
    ['spousePreTax', 'partner’s pre-tax savings', 1, 'two'], ['spouseRoth', 'partner’s Roth savings', 1, 'two'],
    ['salary', 'your salary', 2], ['savingsRate', 'your contribution rate', 2], ['spouseSalary', 'partner’s salary', 2, 'two'], ['spouseSavingsRate', 'partner’s contribution rate', 2, 'two'],
    ['spending', 'everyday spending', 3], ['healthcare65', 'health costs after 65', 3], ['ssBenefit', 'your Social Security', 4], ['spouseSS', 'partner’s Social Security', 4, 'two'],
    ['mortgageLastAge', 'when your mortgage is paid off', 5, 'mortgage'],   // V20.4
    ['propertyTax', 'property tax and home insurance', 5, 'own'], ['monthlyRent', 'rent', 5, 'rent']];
  // V20.7: the short first path (short-start.js) asks about these too, so it marks them the same way. Only for a plan started there: its
  // list holds the mark 'short'. [box, label, step of the short path, whose, the example it holds, when it shows, the words for "nothing yet"].
  // A 'q:' box is a yes-or-no question; it is open until someone answers, and its answer is a mark in the list, never a setting.
  var SHORT_EX = { pension: 12000, spousePension: 12000, stateTaxRate: 4 };
  var SHORT = [
    ['mortgagePayment', 'your house payment', 2, 'own', 0, function (p) { return p.housingType === 'own'; }],
    ['ssClaimAge', 'when you start Social Security', 4, null, 67], ['spouseClaimAge', 'when your partner starts Social Security', 4, 'two', 67, function (p) { return p.hasPartner; }],
    ['q:pension', 'whether you\u2019ll get a pension', 4, null, null, function (p) { return !(p.pension > 0); }], ['pension', 'your pension', 4, null, SHORT_EX.pension],
    ['pensionStartAge', 'when your pension starts', 4, null, 'age', function (p) { return p.pension > 0; }],   // 'age' = whatever it holds, until someone sets it
    ['q:spousePension', 'whether your partner will get a pension', 4, 'two', null, function (p) { return p.hasPartner && !(p.spousePension > 0); }], ['spousePension', 'your partner\u2019s pension', 4, 'two', SHORT_EX.spousePension, function (p) { return p.hasPartner; }],
    ['spousePensionStartAge', 'when your partner\u2019s pension starts', 4, 'two', 'age', function (p) { return p.hasPartner && p.spousePension > 0; }],
    ['q:tax', 'whether your state taxes retirement income', 4, null, null, function (p) { return !(p.stateTaxRate > 0); }], ['stateTaxRate', 'your state tax rate', 4, null, SHORT_EX.stateTaxRate]];
  var UNSURE = ['u:pension', 'u:spousePension', 'u:tax', 'u:ssBenefit', 'u:spouseSS'];                           // "Not sure": counted as none, and remembered as that. V20.13: on Social Security, the amount is our rough estimate
  var SHORT_CHAPTER = { mortgagePayment: 5, 'q:tax': 7, stateTaxRate: 7 };          // where the eight chapters keep them; the rest are in chapter 5 (index 4)
  var SHORT_STEP = { currentAge: 0, retireAge: 0, spouseAge: 0, spending: 2, mortgageLastAge: 2, propertyTax: 2, monthlyRent: 2, healthcare65: 3, ssBenefit: 4, spouseSS: 4 };   // everything else is on step 1
  function questionOf(k) { return k === 'stateTaxRate' ? 'q:tax' : k === 'pension' || k === 'spousePension' ? 'q:' + k : null; }
  function isShort(touched) { return Array.isArray(touched) && touched.indexOf('short') !== -1; }
  function shortLeft(p, touched) {
    return SHORT.filter(function (e) {
      return touched.indexOf(e[0]) === -1 && (!e[5] || e[5](p)) && (e[4] === null || e[4] === 'age' || p[e[0]] === e[4]);
    }).map(function (e) {
      return { key: e[0], label: e[1], chapter: e[0] in SHORT_CHAPTER ? SHORT_CHAPTER[e[0]] : 4, step: e[2], added: e[3], typical: false,
        value: e[4] === null ? 'not answered yet' : /Age$/.test(e[0]) ? String(p[e[0]]) : /Rate$/.test(e[0]) ? e[4] + '%' : usd(e[4]) };
    });
  }
  // The order they appear on the short path, for "Next: ..." and "Enter mine".
  var SHORT_ORDER = ['currentAge', 'retireAge', 'spouseAge', 'salary', 'savingsRate', 'userPreTax', 'userRoth', 'taxable', 'spouseSalary', 'spouseRetireAge', 'spouseSavingsRate', 'spousePreTax', 'spouseRoth', 'spending', 'mortgagePayment',
    'mortgageLastAge', 'propertyTax', 'monthlyRent', 'healthcare65', 'ssBenefit', 'ssClaimAge', 'spouseSS', 'spouseClaimAge', 'q:pension', 'pension', 'pensionStartAge', 'q:spousePension', 'spousePension', 'spousePensionStartAge', 'q:tax', 'stateTaxRate'];
  function shownBox(e, p) {
    if (e[3] === 'mortgage') return p.housingType === 'own' && p.mortgagePayment > 0;
    return e[3] === 'two' ? !!p.hasPartner : (e[3] === 'own' || e[3] === 'rent') ? p.housingType === e[3] : true;
  }
  function examplesLeft(p, touched, defaults) {
    if (!Array.isArray(touched) || !p || !defaults) return [];
    var list = examplesIn(p, touched, defaults);
    if (!isShort(touched)) return list;
    // A partner with no pay isn't asked when they stop work: the short path uses their age the year you stop.
    return list.filter(function (e) { return e.key !== 'spouseRetireAge' || p.spouseSalary > 0; }).map(function (e) { e.step = e.key in SHORT_STEP ? SHORT_STEP[e.key] : 1; return e; })
      .concat(shortLeft(p, touched)).sort(function (a, b) { return SHORT_ORDER.indexOf(a.key) - SHORT_ORDER.indexOf(b.key); });
  }
  function examplesIn(p, touched, defaults) {
    return EXAMPLES.filter(function (e) {
      if (!shownBox(e, p)) return false;
      // A contribution rate means nothing without pay.
      if ((e[0] === 'savingsRate' && !(p.salary > 0)) || (e[0] === 'spouseSavingsRate' && !(p.spouseSalary > 0))) return false;
      return touched.indexOf(e[0]) === -1 && p[e[0]] === defaults[e[0]];
    }).map(function (e) {
      var v = p[e[0]], text = /Rate$/.test(e[0]) ? v + '%' : /Age$/.test(e[0]) ? String(v) : usd(v);
      // `typical`: a fair figure to leave alone, unlike the rest, which belong to a made-up household. The box still says Example,
      // but it never makes a finished plan look unfinished (Cris's rule: a typical plan gets no new required questions).
      return { key: e[0], label: e[1], chapter: e[2], value: text, added: e[3] || null, typical: e[0] === 'healthcare65' };
    });
  }
  // The boxes a write changed join the list. Returns the same array when nothing new was touched.
  // Tracking also starts by itself in two cases, because boxes appear that hold numbers nobody typed: someone
  // edits the built-in sample, and someone adds a partner (or switches to rent or own) in a plan that isn't
  // tracked. A saved plan scoring 14 went to 99 on the example partner's savings, pay and Social Security.
  function touch(touched, before, after, defaults, filled) {          // filled = the amount the short path's "Yes" just put in (V20.7)
    if (!Array.isArray(touched)) {
      if (!defaults || !before || !after) return touched;
      if (Object.keys(defaults).every(function (k) { return before[k] === defaults[k]; })) touched = [];
      else {
        // Every box that was on screen is theirs, so "Just me" and back doesn't mark a real partner's numbers.
        if (EXAMPLES.every(function (e) { return shownBox(e, after) === shownBox(e, before); })) return touched;
        return EXAMPLES.filter(function (e) { return shownBox(e, before) || after[e[0]] !== defaults[e[0]]; }).map(function (e) { return e[0]; });
      }
    }
    var add = EXAMPLES.map(function (e) { return e[0]; }).filter(function (k) { return before[k] !== after[k] && touched.indexOf(k) === -1; });
    // V20.7: while a partner has no pay, the date they stop follows yours. That isn't a date anyone gave.
    if (isShort(touched) && !(before.spouseSalary > 0 && after.spouseSalary > 0)) add = add.filter(function (k) { return k !== 'spouseRetireAge' || before.spouseSalary === after.spouseSalary && before.retireAge === after.retireAge && before.currentAge === after.currentAge && before.spouseAge === after.spouseAge && before.hasPartner === after.hasPartner; });
    // V20.7: "Yes" to a pension or a state tax fills in our example amount, and "No" takes it out. Neither is a number of theirs.
    if (isShort(touched)) SHORT.forEach(function (e) {
      var k = e[0], b = before[k], a = after[k]; if (e[4] === null || a === b) return;
      var q = questionOf(k); if (q && touched.indexOf(q) === -1) add.push(q);        // an amount typed anywhere answers the question too
      if (touched.indexOf(k) !== -1) return;
      if (e[4] === 'age') { if (before[k.replace('StartAge', '')] > 0) add.push(k); return; }     // "Yes" sets the age too, as an example
      // The same amount typed by the person, in the chapters, is theirs.
      if (!(k in SHORT_EX) || (a > 0 && filled !== k)) add.push(k);
    });
    // V20.13: an estimate of Social Security stops being one as soon as another amount goes in, wherever it's typed.
    var est = ['ssBenefit', 'spouseSS'].filter(function (k) { return before[k] !== after[k] && filled !== k && touched.indexOf('u:' + k) !== -1; }).map(function (k) { return 'u:' + k; });
    if (est.length) touched = touched.filter(function (k) { return est.indexOf(k) === -1; });
    return add.length ? touched.concat(add) : touched;
  }
  // A plan file carries the boxes that still held examples (never inside the plan itself). Read back, everything else
  // is the person's, except boxes their plan wasn't showing (a partner's, rent or own) that still equal the example.
  // null = nothing to track.
  function touchedFromFile(list, p, defaults) {
    if (!Array.isArray(list) || !p || !defaults) return null;
    // V20.7: a plan from the short path carries the mark 'short', and any question still open.
    // Only what was on screen counts as answered: a partner added later is still asked, and so is an amount that was never typed.
    var mine = isShort(list) ? ['short'].concat(SHORT.filter(function (e) {
      var k = e[0], q = /^q:/.test(k) ? (k === 'q:tax' ? 'stateTaxRate' : k.slice(2)) : null;
      if (list.indexOf(k) !== -1 || (e[3] === 'two' && !p.hasPartner)) return false;
      return q ? true : k in SHORT_EX ? p[k] > 0 : e[4] === 'age' ? e[5](p) : !e[5] || e[5](p) || p[k] !== e[4];
    }).map(function (e) { return e[0]; })).concat(list.filter(function (k) { return UNSURE.indexOf(k) !== -1; })) : list.filter(function (k) { return k === 'u:ssBenefit' || k === 'u:spouseSS'; });      // V20.13: an estimate stays one in any plan
    if (!mine.length && !EXAMPLES.some(function (e) { return list.indexOf(e[0]) !== -1; })) return null;
    return mine.concat(EXAMPLES.filter(function (e) { return list.indexOf(e[0]) === -1 && (shownBox(e, p) || p[e[0]] !== defaults[e[0]]); }).map(function (e) { return e[0]; }));
  }
  function readTouched(text) {
    try { var v = JSON.parse(text); return Array.isArray(v) ? v.filter(function (k) { return typeof k === 'string'; }) : null; } catch (e) { return null; }
  }

  // ---- V20.3: what this release changed for a plan saved before it --------------------
  // Read from the RAW stored plan or file (a plan without coverPartner predates V20.3), once. Each id has a
  // sentence in changeText. An empty list means nothing in this plan moved.
  var SHORT_PARTNER_AGE = 90;
  function whatChanged(raw, ME) {
    if (!raw || typeof raw !== 'object' || raw.coverPartner !== undefined) return [];
    var p = ME.normalizeParams(raw).params, ids = [];
    if (p.hasPartner && p.coverPartner) return [];                     // the untouched sample
    if (p.hasPartner && !p.enableSpousalBenefit && ME.spousalTopUp(p)) ids.push('spousal');
    if (partnerCutShort(p)) ids.push('partner');
    if (worksPast75(p)) ids.push('withdrawals');
    if (p.enableTCJASunset) ids.push('taxes');
    return ids;
  }
  // Someone who already typed a later plan-to age for a younger partner is not nagged: 90 is far enough.
  function partnerCutShort(p) {
    return !!p.hasPartner && !p.coverPartner && partnerAgeAtEnd(p) < Math.min(p.endAge, SHORT_PARTNER_AGE);
  }
  function worksPast75(p) {
    var last = Math.max(p.retireAge - p.currentAge, p.hasPartner ? p.spouseRetireAge - p.spouseAge : 0);   // years until nobody works
    return (hasPreTax(p, false) && p.currentAge + last > 75) || (!!p.hasPartner && hasPreTax(p, true) && p.spouseAge + last > 75);
  }
  // Pre-tax savings now, or on the way from a paycheck.
  function hasPreTax(p, partner) {
    var k = partner ? ['spousePreTax', 'spouseSalary', 'spouseSavingsRate', 'spouseSavingsDest', 'spouseEmployerContributionRate', 'spouseEmployerContributionDest']
      : ['userPreTax', 'salary', 'savingsRate', 'savingsDest', 'employerContributionRate', 'employerContributionDest'];
    return p[k[0]] > 0 || (p[k[1]] > 0 && ((p[k[2]] > 0 && p[k[3]] !== 'roth') || (p[k[4]] > 0 && p[k[5]] !== 'roth')));
  }
  function changeText(id, p, ME) {
    var t = p.hasPartner ? ME.spousalTopUp(p) : null;
    if (id === 'spousal') return t ? 'Social Security’s spousal benefit is now counted automatically: up to ' + usd(t.amount) + ' a year more for ' + (t.who === 'user' ? 'you' : 'your partner') + ', if you’re married. That can raise the score.' : null;
    if (id === 'partner') return partnerCutShort(p) ? 'Your plan ends when your partner is ' + partnerAgeAtEnd(p) + '. It can keep going until they’re ' + p.endAge + '. That usually lowers the score.' : null;
    if (id === 'partnerOn') return p.hasPartner && p.coverPartner && planEndAge(p) > p.endAge ? 'Your plan now runs until your partner is ' + p.endAge + ', ' + (planEndAge(p) - p.endAge) + (planEndAge(p) - p.endAge === 1 ? ' year' : ' years') + ' longer.' : null;
    if (id === 'withdrawals') return 'Required withdrawals you don’t need while someone still works now go back into savings.';
    if (id === 'taxes') return '“Assume higher future tax rates” now uses up-to-date figures. It was charging too much.';
    return null;
  }

  // V20.2: "Tax + home insurance" is a yearly box beside a monthly mortgage box, and a monthly figure typed
  // there hides most of the cost ($1,400 a month entered as $1,400 a year moved a test plan from 25 to
  // 46). A note, never a block: some homes really are this cheap. Null when the figure looks plausible.
  var LOW_HOME_COST = 3000, VERY_LOW_HOME_COST = 1800;
  function homeCostNote(value) {
    if (!num(value) || value <= 0 || value >= LOW_HOME_COST) return null;
    return usd(value) + ' a year is only about ' + usd(value / 12) + ' a month for property tax and home insurance together. ' +
      'This box is yearly. If ' + usd(value) + ' is what you pay each month, enter ' + usd(value * 12) + '.';
  }
  // V20.2: the partner's age in the year you retire (and yours in the year they do).
  function partnerAgeWhenYouRetire(p) { return p.spouseAge + (p.retireAge - p.currentAge); }
  function yourAgeWhenPartnerRetires(p) { return p.currentAge + (p.spouseRetireAge - p.spouseAge); }

  // The inline note for one box, or null. V20.8: a question (keep) has its own words and buttons under the box.
  function conflictNote(conflicts, field) {
    if (!conflicts || !conflicts.length) return null;
    for (var i = 0; i < conflicts.length; i++) if (conflicts[i].field === field && !conflicts[i].keep) return conflicts[i].text;
    return null;
  }

  // V20.0 (S7, audit section 04): what a plan file must contain before it may replace the plan in
  // this browser. A file with ONE recognizable field used to load and fill the rest with the
  // sample household ($950,000 of invented balances), which auto-save then made permanent.
  // Required: ages, the spending target and at least one savings/salary figure. Settings that
  // older Compass versions never wrote are not "missing" -- they get their standard values, as
  // they always have. Returns { ok, error } or { ok: true, missing: [keys] } for the preview.
  var PLAN_KEYS_ADDED_LATER = ['partTimeType', 'spousePartTimeType', 'jobNoSS', 'spouseJobNoSS',
    'rule55', 'rule55Amount', 'spouseRule55', 'spouseRule55Amount', 'guardrailMinSpending',
    'salaryGrowth', 'spouseSalaryGrowth', 'priorYearWages', 'spousePriorYearWages',
    'employerContributionRate', 'spouseEmployerContributionRate', 'employerContributionDest',
    'spouseEmployerContributionDest', 'spouseEnablePartTime', 'spousePartTimeIncome',
    'spousePartTimeStartAge', 'spousePartTimeEndAge', 'numPaths', 'coverPartner', 'paymentIncludes',
    'healthEach', 'healthPlan', 'spouseHealthPlan', 'health65Plan', 'spouseHealth65Plan', 'healthLevel', 'spouseHealthLevel',
    'healthBefore', 'spouseHealthBefore', 'healthFrom65', 'spouseHealthFrom65', 'healthIncome',   // V20.5
    'pensionLeft', 'spousePensionLeft'];   // V20.11
  var PLAN_REQUIRED = ['currentAge', 'retireAge', 'spending'];
  var PLAN_MONEY = ['userPreTax', 'userRoth', 'taxable', 'salary', 'spousePreTax', 'spouseRoth'];
  function checkPlanFile(raw, defaults) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return { ok: false, error: 'That doesn’t look like a Compass plan file.' };
    var absent = PLAN_REQUIRED.filter(function (k) { return raw[k] === undefined; });
    var hasMoney = PLAN_MONEY.some(function (k) { return raw[k] !== undefined; });
    if (absent.length || !hasMoney) {
      return { ok: false, error: 'That file is missing basic plan numbers (ages, spending or savings), so Compass didn’t load it. Your current plan is unchanged.' };
    }
    var missing = Object.keys(defaults || {}).filter(function (k) {
      if (raw[k] !== undefined) return false;
      if (PLAN_KEYS_ADDED_LATER.indexOf(k) !== -1) return false;
      if (raw.hasPartner === false && /^spouse/.test(k)) return false;
      return true;
    });
    return { ok: true, missing: missing };
  }

  var api = {
    decideStamp: decideStamp,
    describeStaleness: describeStaleness,
    readStoredPlan: readStoredPlan, healthAnswers: healthAnswers, leftAnswers: leftAnswers,          // V20.1
    readYearlyNote: readYearlyNote,
    yearlyNoteFor: yearlyNoteFor,
    yearlyReminder: yearlyReminder,
    figuresBehind: figuresBehind,
    parseEntry: parseEntry,
    applyFieldEdits: applyFieldEdits,
    stepsFor: stepsFor,
    syncPriorWages: syncPriorWages,
    STALE_MONTHS: STALE_MONTHS,
    UNKNOWN_STAMP: UNKNOWN_STAMP,
    fileStamps: fileStamps,
    fileEditStamp: fileEditStamp,
    checkEntry: checkEntry,
    entryMessage: entryMessage,
    trackRetireMove: trackRetireMove,
    retireMoveWarnings: retireMoveWarnings,
    adjustedFields: adjustedFields,
    updateHeadline: updateHeadline,
    findConflicts: findConflicts, openConflicts: openConflicts, readKept: readKept, isKept: isKept,
    conflictNote: conflictNote,
    homeCostNote: homeCostNote,              // V20.2
    planEndAge: planEndAge, partnerAgeAtEnd: partnerAgeAtEnd, monthlySSNote: monthlySSNote,   // V20.3
    monthlyPensionNote: monthlyPensionNote, yearlyRentNote: yearlyRentNote, yearlyPaymentNote: yearlyPaymentNote, zeroHomeCostNote: zeroHomeCostNote, pensionHint: pensionHint, BOX_CHAPTER: BOX_CHAPTER, PENSION_MAX: PENSION_MAX, PAY_MONTHLY_MIN: PAY_MONTHLY_MIN, HEALTH65: HEALTH65, OLD_HEALTH65: OLD_HEALTH65, OLD_HEALTH: OLD_HEALTH,   // V20.4, V20.5
    earlyPensionNote: earlyPensionNote, examplesLeft: examplesLeft, touch: touch, readTouched: readTouched, touchedFromFile: touchedFromFile,
    isShort: isShort, questionOf: questionOf, UNSURE: UNSURE, SHORT_EX: SHORT_EX, monthlyYearNote: monthlyYearNote,   // V20.7
    whatChanged: whatChanged, changeText: changeText,
    checkPlanFile: checkPlanFile,
    PLAN_KEYS_ADDED_LATER: PLAN_KEYS_ADDED_LATER
  };

  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.PlanRefresh = api;
})(typeof window !== 'undefined' ? window : null);
