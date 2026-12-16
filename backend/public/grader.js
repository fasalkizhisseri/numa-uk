/* NUMA UK – deterministic quiz grader.
 * The SAME file is used by the backend (backend/lib/grader.cjs) and by the app
 * (offline grading). No network, no AI call, no cost. Keep both copies identical;
 * backend/test checks this.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.NumaGrader = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var STOP = { a: 1, an: 1, the: 1, of: 1, to: 1, in: 1, is: 1, are: 1, and: 1, or: 1, it: 1, by: 1, for: 1, on: 1, at: 1, be: 1, was: 1, were: 1, its: 1, as: 1, with: 1 };
  var TRUE_WORDS = { 'true': 1, t: 1, yes: 1, y: 1, correct: 1, 'ശരി': 1 };
  var FALSE_WORDS = { 'false': 1, f: 1, no: 1, n: 1, incorrect: 1, wrong: 1, 'തെറ്റ്': 1, 'തെറ്റ': 1 };

  function norm(s) {
    s = String(s == null ? '' : s);
    if (s.normalize) s = s.normalize('NFKC');
    s = s.toLowerCase();
    try { s = s.replace(/[^\p{L}\p{N}\p{M}\s.]/gu, ' '); } catch (e) { s = s.replace(/[^\w\s.ഀ-ൿ]/g, ' '); }
    s = s.replace(/\.(?!\d)/g, ' ');
    return s.replace(/\s+/g, ' ').trim();
  }
  function optText(o) {
    if (o == null) return '';
    if (typeof o === 'string' || typeof o === 'number') return String(o);
    return String(o.text || o.label || o.value || '');
  }
  function stripLetter(s) { // "B. Photosynthesis" -> "Photosynthesis"
    return String(s).replace(/^\s*\(?([A-Ha-h])[).:\-]\s+/, '');
  }
  function qType(q) {
    var t = norm(q && (q.type || q.question_type)).replace(/[\s\-]/g, '_');
    if (/^(mcq|multiple|multiple_choice|choice)/.test(t)) return 'mcq';
    if (/^(tf|true_false|truefalse|true_or_false|boolean)/.test(t)) return 'true_false';
    if (/short|answer|fill|one_word/.test(t)) return 'short_answer';
    var opts = Array.isArray(q && q.options) ? q.options : [];
    if (opts.length >= 3) return 'mcq';
    if (opts.length === 2 && toBool(optText(opts[0])) !== null && toBool(optText(opts[1])) !== null) return 'true_false';
    if (toBool(q && q.answer) !== null && opts.length === 0) return 'true_false';
    return opts.length ? 'mcq' : 'short_answer';
  }
  function toBool(v) {
    if (v === true || v === false) return v;
    var n = norm(v);
    if (TRUE_WORDS[n]) return true;
    if (FALSE_WORDS[n]) return false;
    return null;
  }
  function optionIndex(opts, v) {
    if (v == null || v === '') return -1;
    if (typeof v === 'number' && opts[v] !== undefined) return v;
    var raw = String(v).trim();
    var m = raw.match(/^\(?([A-Ha-h])\)?[.):]?$/);
    if (m) { var k = m[1].toUpperCase().charCodeAt(0) - 65; if (k < opts.length) return k; }
    var target = norm(stripLetter(raw));
    for (var i = 0; i < opts.length; i++) if (norm(stripLetter(optText(opts[i]))) === target) return i;
    return -1;
  }
  function tokens(s) {
    return norm(s).split(' ').filter(function (w) { return w && !STOP[w]; });
  }
  function shortMatch(expected, given) {
    var e = norm(expected), g = norm(given);
    if (!g) return { ok: false, overlap: 0 };
    if (e === g) return { ok: true, overlap: 1 };
    var et = tokens(expected), gt = tokens(given);
    if (!et.length) return { ok: false, overlap: 0 };
    var gset = {}; gt.forEach(function (w) { gset[w] = 1; });
    var hit = et.filter(function (w) { return gset[w]; }).length;
    var overlap = hit / et.length;
    // Correct when every key word of the expected answer is present (short answers are
    // usually a few words). Long answers need 80% of key words.
    var ok = et.length <= 3 ? hit === et.length : overlap >= 0.8;
    return { ok: ok, overlap: overlap };
  }
  function gradeOne(q, given) {
    var type = qType(q), opts = Array.isArray(q.options) ? q.options : [];
    var res = { id: q.id, type: type, correct: false, partial: false, given: given == null ? '' : String(given), expected: '', explanation: q.explanation || '', source_note: q.source_note || '' };
    if (type === 'mcq') {
      var ei = optionIndex(opts, q.answer), gi = optionIndex(opts, given);
      res.expected = ei >= 0 ? optText(opts[ei]) : String(q.answer == null ? '' : q.answer);
      if (gi >= 0) res.given = optText(opts[gi]);
      res.correct = ei >= 0 ? ei === gi : norm(res.expected) === norm(res.given);
    } else if (type === 'true_false') {
      var eb = toBool(q.answer), gb = toBool(given);
      res.expected = eb === null ? String(q.answer) : (eb ? 'True' : 'False');
      res.correct = eb !== null && eb === gb;
    } else {
      var m = shortMatch(q.answer, given);
      res.expected = String(q.answer == null ? '' : q.answer);
      res.correct = m.ok;
      res.partial = !m.ok && m.overlap >= 0.5;
    }
    return res;
  }
  function grade(questions, answers, threshold) {
    if (!Array.isArray(questions) || !Array.isArray(answers) || questions.length !== answers.length) throw new Error('Questions and answers must match.');
    var fb = questions.map(function (q, i) { return gradeOne(q || {}, answers[i]); });
    var score = fb.filter(function (x) { return x.correct; }).length;
    var total = questions.length;
    var pct = total ? Math.round(score / total * 100) : 0;
    var th = Math.max(50, Math.min(100, Number(threshold) || 80));
    return { ok: true, score: score, total: total, percentage: pct, passed: pct >= th, threshold: th, feedback: fb };
  }
  return { grade: grade, gradeOne: gradeOne, questionType: qType, normalize: norm, toBool: toBool, optionIndex: optionIndex };
});
