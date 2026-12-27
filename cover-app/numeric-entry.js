// numeric-entry.js — V19.1 shared parsing and stepping rules for questionnaire inputs.
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.NumericEntry = api;
})(typeof window !== 'undefined' ? window : null, function () {
  // V20.3: a number a box refused. Tapping Next used to move on at once, so the message vanished with the
  // screen and the old number stayed ($32,000 typed, $115,000 kept, no word). A box notes the refusal;
  // whatever is about to change the screen asks takeRejection() first and stays put once when it is true.
  // A second tap goes on, with the previous number, which the message has said is still there. The box is
  // brought back into view when someone is held, and nobody is held for a box that is no longer on the page.
  var rejected = false, rejectedBox = null, lastBox = null;       // V20.7: lastBox = the one that said no most recently, so its words can be repeated beside Next
  function noteRejection(box) { rejected = true; rejectedBox = lastBox = box || null; }
  function clearRejection() { rejected = false; rejectedBox = null; }
  function takeRejection() {
    var was = rejected, box = rejectedBox;
    clearRejection();
    if (was && box && box.isConnected === false) return false;
    if (was && box && box.scrollIntoView) box.scrollIntoView({ block: 'center' });
    return was;
  }

  function stepPrecision(step) {
    var text = String(step == null ? 1 : step).toLowerCase();
    if (text.indexOf('e-') !== -1) return Number(text.split('e-')[1]) || 0;
    var point = text.indexOf('.');
    return point === -1 ? 0 : text.length - point - 1;
  }

  function decimalPlaces(text) {
    var point = text.indexOf('.');
    return point === -1 ? 0 : text.length - point - 1;
  }

  function parseDraft(raw, precision) {
    var cleaned = String(raw == null ? '' : raw)
      .trim()
      .replace(/\u2212/g, '-')
      .replace(/[$,%\s]/g, '');

    if (!cleaned) return { ok: false, reason: 'empty' };
    if (!/^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(cleaned)) {
      return { ok: false, reason: 'number' };
    }
    if (precision != null && decimalPlaces(cleaned) > precision) {
      return { ok: false, reason: 'precision' };
    }

    var value = Number(cleaned);
    return isFinite(value) ? { ok: true, value: value } : { ok: false, reason: 'number' };
  }

  function validateDraft(raw, options) {
    options = options || {};
    var parsed = parseDraft(raw, options.precision);
    if (!parsed.ok) return parsed;
    if (parsed.value < options.min || parsed.value > options.max) {
      return { ok: false, reason: 'range', value: parsed.value };
    }
    return parsed;
  }

  function adjustedValue(value, change, options) {
    options = options || {};
    var precision = options.precision == null ? 0 : options.precision;
    var next = Number((Number(value) + Number(change)).toFixed(precision));
    return Math.min(options.max, Math.max(options.min, next));
  }

  return {
    adjustedValue: adjustedValue,
    parseDraft: parseDraft,
    stepPrecision: stepPrecision,
    validateDraft: validateDraft,
    lastRejected: function () { return lastBox; },
    noteRejection: noteRejection, clearRejection: clearRejection, takeRejection: takeRejection   // V20.3
  };
});
