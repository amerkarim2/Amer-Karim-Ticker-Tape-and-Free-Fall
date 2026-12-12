(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Ticker = factory();
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  function num(v, name) {
    if (typeof v !== 'number' || !isFinite(v)) throw new Error('قيمة غير صالحة: ' + name);
    return v;
  }

  function positive(v, name, msg) {
    if (v === undefined || v === null) throw new Error(msg);
    num(v, name);
    if (v <= 0) throw new Error(msg);
    return v;
  }

  // the tape is written as spacings in millimetres, e.g. "12, 16, 20, 24"
  function parseTape(text) {
    if (typeof text !== 'string') throw new Error('اكتب المسافات كنص مفصول بفواصل');
    var parts = text.replace(/،/g, ',').split(',');
    var out = [];
    for (var i = 0; i < parts.length; i++) {
      var t = parts[i].trim();
      if (t === '') continue;
      var v = Number(t);
      if (!isFinite(v)) throw new Error('قيمة غير صالحة في المسافات: ' + t);
      if (v <= 0) throw new Error('كل مسافة لازم تكون أكبر من صفر');
      out.push(v);
    }
    if (out.length < 3) throw new Error('لازم ثلاث مسافات على الأقل عشان نحسب تسارع');
    return out;
  }

  // velocities at the dots between the spacings: v = (s1 + s2) / (2T)
  function fromTape(spacings, frequency) {
    var s = Array.isArray(spacings) ? spacings.slice() : parseTape(spacings);
    if (s.length < 3) throw new Error('لازم ثلاث مسافات على الأقل عشان نحسب تسارع');
    var i;
    for (i = 0; i < s.length; i++) positive(s[i], 'مسافة رقم ' + (i + 1), 'كل مسافة لازم تكون أكبر من صفر');
    var f = frequency === undefined ? 50 : positive(frequency, 'تردد المؤقت', 'تردد المؤقت لازم يكون أكبر من صفر');
    var T = 1 / f;
    var velocities = [];
    for (i = 1; i < s.length; i++) velocities.push((s[i - 1] + s[i]) / 2 / T / 1000);
    var accelerations = [];
    for (i = 1; i < velocities.length; i++) accelerations.push((velocities[i] - velocities[i - 1]) / T);
    var mean = accelerations.reduce(function (a, b) { return a + b; }, 0) / accelerations.length;
    var steps = [];
    for (i = 1; i < s.length; i++) steps.push(s[i] - s[i - 1]);
    var spread = Math.max.apply(null, steps) - Math.min.apply(null, steps);
    return {
      count: s.length,
      interval: T,
      spacings: s,
      velocities: velocities,
      accelerations: accelerations,
      acceleration: mean,
      steps: steps,
      stepSpread: spread,
      expectedStep: mean * T * T * 1000,
      constant: spread <= 0.1 * Math.max.apply(null, steps)
    };
  }

  // free fall from a height: t = sqrt(2h/g) and v = sqrt(2gh)
  function freeFall(opts) {
    opts = opts || {};
    var g = opts.g === undefined ? 10 : positive(opts.g, 'عجلة الجذب', 'عجلة الجذب لازم تكون أكبر من صفر');
    var h = opts.h;
    var t = opts.t;
    if (h === undefined && t === undefined) throw new Error('ادخل الارتفاع أو الزمن');
    if (h === undefined && t !== undefined) throw new Error('عشان نحسب عجلة الجذب لازم ندخل الارتفاع والزمن');
    var out = { g: g };
    h = positive(h, 'الارتفاع', 'الارتفاع لازم يكون أكبر من صفر');
    out.height = h;
    out.time = Math.sqrt(2 * h / g);
    out.velocity = Math.sqrt(2 * g * h);
    out.timeCheck = out.velocity / g;
    if (t !== undefined) {
      t = positive(t, 'الزمن', 'الزمن لازم يكون أكبر من صفر');
      out.measuredTime = t;
      out.gFromTime = 2 * h / (t * t);
      out.velocityFromTime = out.gFromTime * t;
    }
    return out;
  }

  return { parseTape: parseTape, fromTape: fromTape, freeFall: freeFall };
}));
