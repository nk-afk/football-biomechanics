/* ============================================================================
   Skeleton replay · SAMPLE
   ----------------------------------------------------------------------------
   No footage exists yet, so a replay is drawn: a 2-D stick figure posed from
   the measures of ONE cut / hard stop / landing / run. Poses are keyframes of
   joint angles; the measures (knee bend, rear hip, side-bend …) are written
   straight into the keyframe at their moment, so the figure shows the number.

   window.Skeleton
     .actions[area]                 → { duration, views, moments[] }
     .draw(svg, area, view, t, vals, opts)   t = 0…1 of the clip
     .overlays[key]                 → how each measure is shown on the figure
     .fakeVideo(videoEl, seconds, onFrame)   lets the design-system clip player
                                    drive the drawing as if it were a video
   Coordinates: viewBox 0 0 640 360, ground at y 318.
   ============================================================================ */
(function () {
  var GROUND = 318;
  var L = { thigh: 56, shin: 56, foot: 18, trunk: 78, neck: 22, headR: 12, upper: 40, fore: 36, bat: 74, hipHalf: 14, shHalf: 22 };
  var PX_PER_CM = 1.24;                         // ≈ 224 px figure for a 180 cm player
  var rad = function (d) { return d * Math.PI / 180; };
  var deg = function (r) { return r * 180 / Math.PI; };
  function down(a) { return [Math.sin(rad(a)), Math.cos(rad(a))]; }      // 0 = straight down, + toward +x
  function up(a)   { return [Math.sin(rad(a)), -Math.cos(rad(a))]; }     // 0 = straight up,   + toward +x
  function add(p, v, s) { return [p[0] + v[0] * s, p[1] + v[1] * s]; }
  function ease(x) { return x * x * (3 - 2 * x); }
  function lerp(a, b, f) { return a + (b - a) * f; }

  var BASE = { px: 320, air: 0, t: 0, nk: 0, pt: 0, st: 0,
               L: { h: 0, k: 0, v: 0 }, R: { h: 0, k: 0, v: 0 }, aL: { a: 0, e: 0 }, aR: { a: 0, e: 0 }, bat: null, hx: 0, hs: 0 };
  function fill(p) {
    var o = JSON.parse(JSON.stringify(BASE));
    Object.keys(p).forEach(function (k) {
      if (p[k] && typeof p[k] === 'object') o[k] = Object.assign({}, o[k] || {}, p[k]); else o[k] = p[k];
    });
    return o;
  }
  function mix(a, b, f) {
    var o = {};
    Object.keys(a).forEach(function (k) {
      if (a[k] === null || b[k] === null) o[k] = f < 0.5 ? a[k] : b[k];
      else if (typeof a[k] === 'object') o[k] = mix(a[k], b[k], f);
      else o[k] = lerp(a[k], b[k], f);
    });
    return o;
  }

  /* ---- Forward kinematics: pose → joint positions ----------------------- */
  function fk(p, view) {
    var front = view === 'front';
    var P = [p.px, 200];
    var N = add(P, up(p.t), L.trunk);
    var H = add(N, up(p.t + p.nk), L.neck);
    var hipL = P.slice(), hipR = P.slice(), shL = N.slice(), shR = N.slice();
    if (front) {
      var hv = [Math.cos(rad(p.pt)), Math.sin(rad(p.pt))], sv = [Math.cos(rad(p.st)), Math.sin(rad(p.st))];
      hipL = add(P, hv, -L.hipHalf); hipR = add(P, hv, L.hipHalf);
      shL = add(N, sv, -L.shHalf); shR = add(N, sv, L.shHalf);
    } else { hipR = add(P, [-1, 0], 3); shL = add(N, [-1, 0], 3); shR = N.slice(); }
    function leg(hip, g, side) {
      var cf = front ? Math.cos(rad(g.k / 2)) : 1;
      var K = add(hip, down(front ? g.h - side * g.v / 2 : g.h), L.thigh * cf);             // v = knee inward: the knee drops inside the hip-to-ankle line
      var A = add(K, down(front ? g.h + side * g.v / 2 : g.h - g.k), L.shin * cf);
      var T = front ? add(A, [side, 0], 7) : add(A, [1, 0.12], L.foot);
      return { hip: hip, knee: K, ankle: A, toe: T };
    }
    function arm(sh, g) {
      var E = add(sh, down(g.a), L.upper);
      var W = add(E, down(g.a + g.e), L.fore);
      return { sh: sh, elbow: E, wrist: W };
    }
    var legL = leg(hipL, p.L, -1), legR = leg(hipR, p.R, 1);
    var j = { pelvis: P, neck: N, head: H, legL: legL, legR: legR, armL: arm(shL, p.aL), armR: arm(shR, p.aR), front: front };
    if (p.bat !== null && p.bat !== undefined) {
      var hand = [(j.armL.wrist[0] + j.armR.wrist[0]) / 2, (j.armL.wrist[1] + j.armR.wrist[1]) / 2];
      j.bat = { hand: hand, toe: add(hand, down(p.bat), L.bat) };
    }
    // stand on the ground: the lowest foot touches it, unless the pose is airborne
    var low = Math.max(j.legL.ankle[1], j.legL.toe[1], j.legR.ankle[1], j.legR.toe[1]);
    var dy = GROUND - low - p.air;
    walk(j, function (pt) { pt[1] += dy; });
    return j;
  }
  function walk(o, fn) {
    Object.keys(o).forEach(function (k) {
      var v = o[k];
      if (Array.isArray(v) && typeof v[0] === 'number') fn(v); else if (v && typeof v === 'object') walk(v, fn);
    });
  }

  /* rear hip angle M (between trunk and back thigh) → back-thigh angle, given trunk lean τ */
  function hipFor(M, tau) { return -(180 - M) - tau; }
  /* stride length in cm → front / back thigh angles */
  function strideAngle(cm, reach) { var s = Math.min(0.92, cm * PX_PER_CM / (reach || 2 * (L.thigh + L.shin) * 0.9)); return deg(Math.asin(s)); }

  /* ---- Actions: keyframes per area and view ------------------------------- *
     Each key: t (0–1 of the clip) and a pose built from this event's values (v). */
  var actions = {
    /* a cut: run in, plant the outside foot, sink, push off the other way (the planted leg is always the near one side-on) */
    cut: {
      duration: 4.2, views: ['side', 'front'],
      moments: [{ key: 'app', label: 'Approach', t: 0.06 }, { key: 'plant', label: 'Foot plant', t: 0.40 },
                { key: 'deep', label: 'Deepest knee bend', t: 0.60 }, { key: 'exit', label: 'Exit', t: 0.92 }],
      side: function (v) { var h1 = v.hip - 14; return [
        { t: 0.00, p: { px: 120, air: 10, t: 12, L: { h: -28, k: 70 }, R: { h: 40, k: 70 }, aL: { a: 45, e: 85 }, aR: { a: -45, e: 85 } } },
        { t: 0.20, p: { px: 205, air: 8, t: 10, L: { h: 44, k: 70 }, R: { h: -30, k: 40 }, aL: { a: -45, e: 85 }, aR: { a: 45, e: 85 } } },
        { t: 0.40, p: { px: 275, t: 2, L: { h: 34, k: v.knee0 }, R: { h: -18, k: 72 }, aL: { a: -50, e: 70 }, aR: { a: 40, e: 80 } } },
        { t: 0.60, p: { px: 306, t: 14, L: { h: h1, k: v.knee1 }, R: { h: -6, k: 80 }, aL: { a: -30, e: 75 }, aR: { a: 25, e: 85 } } },
        { t: 0.78, p: { px: 342, t: 20, L: { h: -18, k: 18 }, R: { h: 46, k: 82 }, aL: { a: 40, e: 85 }, aR: { a: -45, e: 85 } } },
        { t: 1.00, p: { px: 430, air: 8, t: 14, L: { h: -30, k: 72 }, R: { h: 30, k: 30 }, aL: { a: 45, e: 85 }, aR: { a: -40, e: 85 } } }
      ]; },
      front: function (v) { return [
        { t: 0.00, p: { px: 250, air: 6, t: 0, L: { h: -4, k: 50 }, R: { h: 6, k: 30 }, aL: { a: -24, e: -20 }, aR: { a: 24, e: 20 } } },
        { t: 0.20, p: { px: 262, t: 2, L: { h: -14, k: 40 }, R: { h: 4, k: 24 }, aL: { a: -30, e: -20 }, aR: { a: 26, e: 20 } } },
        { t: 0.40, p: { px: 282, t: v.trunk, st: v.trunk * 0.5, pt: 4, L: { h: -32, k: v.knee0, v: v.inward }, R: { h: 8, k: 60 }, aL: { a: -48, e: -18 }, aR: { a: 40, e: 24 } } },
        { t: 0.60, p: { px: 300, t: v.trunk * 1.1, st: v.trunk * 0.5, pt: 4, L: { h: -34, k: v.knee1, v: v.inward }, R: { h: 16, k: 66 }, aL: { a: -46, e: -24 }, aR: { a: 42, e: 24 } } },
        { t: 0.80, p: { px: 350, t: v.trunk * 0.9, L: { h: -26, k: 16 }, R: { h: 24, k: 40 }, aL: { a: -30, e: -20 }, aR: { a: 34, e: 20 } } },
        { t: 1.00, p: { px: 420, air: 6, t: 6, L: { h: -6, k: 50 }, R: { h: 10, k: 24 }, aL: { a: -24, e: -20 }, aR: { a: 26, e: 20 } } }
      ]; }
    },
    /* a hard stop: full speed to standing, the near leg out in front taking the braking */
    decel: {
      duration: 4.6, views: ['side'],
      moments: [{ key: 'app', label: 'Approach', t: 0.06 }, { key: 'plant', label: 'Braking step', t: 0.40 },
                { key: 'deep', label: 'Deepest knee bend', t: 0.62 }, { key: 'exit', label: 'Stopped', t: 0.94 }],
      side: function (v) { return [
        { t: 0.00, p: { px: 110, air: 12, t: 14, L: { h: -30, k: 80 }, R: { h: 46, k: 75 }, aL: { a: 50, e: 85 }, aR: { a: -50, e: 85 } } },
        { t: 0.20, p: { px: 205, air: 10, t: 10, L: { h: 48, k: 70 }, R: { h: -32, k: 35 }, aL: { a: -50, e: 85 }, aR: { a: 50, e: 85 } } },
        { t: 0.40, p: { px: 285, t: -4, L: { h: 42, k: v.knee0 }, R: { h: -8, k: 70 }, aL: { a: 20, e: 60 }, aR: { a: 50, e: 60 } } },
        { t: 0.62, p: { px: 322, t: v.trunk, L: { h: v.hip - v.trunk + 6, k: v.knee1 }, R: { h: 8, k: 78 }, aL: { a: 35, e: 60 }, aR: { a: -10, e: 70 } } },
        { t: 0.80, p: { px: 338, t: 14, L: { h: 22, k: 38 }, R: { h: -8, k: 34 }, aL: { a: 20, e: 40 }, aR: { a: -10, e: 45 } } },
        { t: 1.00, p: { px: 342, t: 6, L: { h: 14, k: 20 }, R: { h: -10, k: 14 }, aL: { a: 14, e: 30 }, aR: { a: -8, e: 35 } } }
      ]; }
    },
    /* a landing: top of the jump, first contact, sink, back up */
    landing: {
      duration: 3.8, views: ['side', 'front'],
      moments: [{ key: 'air', label: 'In the air', t: 0.16 }, { key: 'contact', label: 'Foot contact', t: 0.42 },
                { key: 'deep', label: 'Deepest knee bend', t: 0.62 }, { key: 'up', label: 'Back up', t: 0.94 }],
      side: function (v) { var air = Math.min(78, v.height * PX_PER_CM * 1.4), h1 = v.hip - v.trunk; return [
        { t: 0.00, p: { px: 296, air: air * 0.7, t: 6, L: { h: 10, k: 40 }, R: { h: -8, k: 60 }, aL: { a: 120, e: 30 }, aR: { a: 100, e: 40 } } },
        { t: 0.16, p: { px: 306, air: air, t: -4, L: { h: 4, k: 28 }, R: { h: -10, k: 46 }, aL: { a: 100, e: 40 }, aR: { a: 80, e: 50 } } },
        { t: 0.42, p: { px: 320, t: 10, L: { h: 16, k: v.kneeL }, R: { h: 8, k: v.kneeR }, aL: { a: 60, e: 40 }, aR: { a: -30, e: 40 } } },
        { t: 0.62, p: { px: 322, t: v.trunk, L: { h: h1 + 6, k: v.knee1 }, R: { h: h1 - 4, k: v.knee1 + 4 }, aL: { a: 40, e: 50 }, aR: { a: -40, e: 40 } } },
        { t: 0.84, p: { px: 324, t: 10, L: { h: 14, k: 26 }, R: { h: 6, k: 24 }, aL: { a: 15, e: 30 }, aR: { a: -15, e: 30 } } },
        { t: 1.00, p: { px: 326, t: 4, L: { h: 6, k: 10 }, R: { h: -2, k: 8 }, aL: { a: 8, e: 20 }, aR: { a: -8, e: 20 } } }
      ]; },
      front: function (v) { return [
        { t: 0.00, p: { px: 320, air: 34, L: { h: -4, k: 40 }, R: { h: 4, k: 40 }, aL: { a: -60, e: -30 }, aR: { a: 60, e: 30 } } },
        { t: 0.16, p: { px: 320, air: 46, L: { h: -5, k: 30 }, R: { h: 5, k: 30 }, aL: { a: -70, e: -30 }, aR: { a: 70, e: 30 } } },
        { t: 0.42, p: { px: 320, L: { h: -7, k: v.kneeL, v: v.inL }, R: { h: 7, k: v.kneeR, v: v.inR }, aL: { a: -50, e: -24 }, aR: { a: 50, e: 24 } } },
        { t: 0.62, p: { px: 320, L: { h: -8, k: v.knee1, v: v.inL }, R: { h: 8, k: v.knee1, v: v.inR }, aL: { a: -40, e: -24 }, aR: { a: 40, e: 24 } } },
        { t: 1.00, p: { px: 320, L: { h: -5, k: 10 }, R: { h: 5, k: 10 }, aL: { a: -14, e: -8 }, aR: { a: 14, e: 8 } } }
      ]; }
    },
    /* a strike: step in, stand on the support leg (the near one), swing the other through the ball */
    strike: {
      duration: 3.6, views: ['side'], ball: 0.50,
      moments: [{ key: 'app', label: 'Approach', t: 0.06 }, { key: 'support', label: 'Support foot down', t: 0.34 },
                { key: 'contact', label: 'Ball contact', t: 0.50 }, { key: 'through', label: 'Follow-through', t: 0.80 }],
      side: function (v) { return [
        { t: 0.00, p: { px: 170, air: 6, t: 10, L: { h: -28, k: 60 }, R: { h: 34, k: 45 }, aL: { a: 40, e: 60 }, aR: { a: -40, e: 60 } } },
        { t: 0.34, p: { px: 284, t: v.trunk * 0.4, L: { h: 26, k: v.knee0 * 0.7 }, R: { h: -40, k: 92 }, aL: { a: 62, e: 24 }, aR: { a: -60, e: 24 } } },
        { t: 0.50, p: { px: 306, t: v.trunk, L: { h: v.knee0 * 0.55, k: v.knee0 }, R: { h: 18, k: 10 }, aL: { a: 20, e: 34 }, aR: { a: -48, e: 24 } } },
        { t: 0.66, p: { px: 318, t: v.trunk * 0.7, L: { h: 10, k: v.knee0 * 0.7 }, R: { h: 62, k: 12 }, aL: { a: -36, e: 30 }, aR: { a: 44, e: 30 } } },
        { t: 0.82, p: { px: 336, t: 8, L: { h: -8, k: 18 }, R: { h: 48, k: 40 }, aL: { a: -34, e: 40 }, aR: { a: 40, e: 40 } } },
        { t: 1.00, p: { px: 372, t: 8, L: { h: -20, k: 40 }, R: { h: 22, k: 20 }, aL: { a: 24, e: 50 }, aR: { a: -24, e: 50 } } }
      ]; }
    },
    running: {
      duration: 4.8, views: ['side'],
      moments: [{ key: 'ldown', label: 'Left foot down', t: 0.08 }, { key: 'rdown', label: 'Right foot down', t: 0.33 },
                { key: 'ldown2', label: 'Left foot down', t: 0.58 }, { key: 'rdown2', label: 'Right foot down', t: 0.83 }],
      side: function (v) {
        // two strides at top speed, the trunk leaning by the measured angle
        var cl = 0.10, cr = 0.10, lean = v.trunk;
        var cyc = function (o) { return [
          { t: o + 0.00, p: { px: 320, t: lean, L: { h: 12, k: 18 }, R: { h: -30, k: 95 }, aL: { a: -45, e: 85 }, aR: { a: 45, e: 85 } } },
          { t: o + cl,   p: { px: 320, t: lean, L: { h: -32, k: 16 }, R: { h: 48, k: 75 }, aL: { a: 40, e: 85 }, aR: { a: -40, e: 85 } } },
          { t: o + 0.25, p: { px: 320, t: lean, R: { h: 12, k: 18 }, L: { h: -30, k: 95 }, aR: { a: -45, e: 85 }, aL: { a: 45, e: 85 } } },
          { t: o + 0.25 + cr, p: { px: 320, t: lean, R: { h: -32, k: 16 }, L: { h: 48, k: 75 }, aR: { a: 40, e: 85 }, aL: { a: -40, e: 85 } } }
        ]; };
        var keys = cyc(0).concat(cyc(0.5));
        keys.push({ t: 1.0, p: keys[0].p });
        return keys;
      },
      contacts: function (v) {
        var cl = 0.10, cr = 0.10;
        return { L: [[0.0, cl], [0.5, 0.5 + cl]], R: [[0.25, 0.25 + cr], [0.75, 0.75 + cr]] };
      }
    }
  };

  /* the measures → the pose's joint angles (missing values fall back to a typical rep) */
  function toPose(area, v) {
    v = v || {};
    var n = function (k, typical) { return v[k] === null || v[k] === undefined || !isFinite(v[k]) ? typical : v[k]; }, o;
    if (area === 'cut') o = { knee0: n('cut_knee', 28), inward: n('cut_in_knee', 12), trunk: n('cut_trunk', 10), hip: 48 };
    else if (area === 'decel') o = { knee0: n('dec_knee', 45), trunk: 22, hip: 58 };
    else if (area === 'landing') o = { knee0: n('lan_kneeL', 41), kneeL: n('lan_kneeL', 41), kneeR: n('lan_kneeR', 41), inL: n('lan_inL', 8), inR: n('lan_inR', 8), trunk: 24, hip: 60, height: 26 };
    else if (area === 'strike') o = { knee0: n('str_knee', 38), trunk: n('str_trunk', 12) };
    else o = { trunk: n('run_trunk', 9) };
    if (o.knee0) o.knee1 = Math.max(o.knee0 + 16, 56);                                // only the key position is measured: the rest of the movement is typical
    return o;
  }
  /* front-on, a right-foot plant is the mirror image of a left-foot plant */
  function mirror(p) {
    var o = fill(p), neg = function (g, k1) { return Object.assign({}, g, k1 === 'h' ? { h: -g.h } : { a: -g.a, e: -g.e }); };
    return Object.assign(o, { px: 640 - o.px, t: -o.t, pt: -o.pt, st: -o.st, L: neg(o.R, 'h'), R: neg(o.L, 'h'), aL: neg(o.aR, 'a'), aR: neg(o.aL, 'a') });
  }
  function poseAt(area, view, t, v) {
    var keys = actions[area][view](toPose(area, v)), flip = view === 'front' && v && v._foot === 'R' ? mirror : fill;
    if (t <= keys[0].t) return flip(keys[0].p);
    for (var i = 0; i < keys.length - 1; i++) {
      var a = keys[i], b = keys[i + 1];
      if (t <= b.t) return mix(flip(a.p), flip(b.p), ease((t - a.t) / (b.t - a.t)));
    }
    return flip(keys[keys.length - 1].p);
  }

  /* ---- How each measure is shown on the figure ---------------------------- *
     type: angle (arc at a joint) · guide (angle to a vertical / horizontal line) ·
     stride (bracket between the feet) · head (offset from the front foot) ·
     inset (top-down view of hip + shoulder lines) · lanes (running contacts) ·
     chip (a number with no geometry, e.g. a speed)                                  */
  var overlays = {
    cut_in:      { view: 'side', moment: 'app', type: 'chip' },
    cut_in_knee: { view: 'front', moment: 'plant', type: 'angle', at: ['legL', 'knee'], a: ['legL', 'hip'], b: ['legL', 'ankle'], hl: ['legL'], bend: true },
    cut_knee:    { view: 'side', moment: 'plant', type: 'angle', at: ['legL', 'knee'], a: ['legL', 'hip'], b: ['legL', 'ankle'], hl: ['legL'], bend: true },
    cut_trunk:   { view: 'front', moment: 'plant', type: 'guide', guide: 'vertical', line: 'trunk' },
    cut_out:     { view: 'side', moment: 'exit', type: 'chip' },

    dec_peak:    { view: 'side', moment: 'plant', type: 'chip', hl: ['legL'] },
    dec_knee:    { view: 'side', moment: 'plant', type: 'angle', at: ['legL', 'knee'], a: ['legL', 'hip'], b: ['legL', 'ankle'], hl: ['legL'], bend: true },

    lan_inL:     { view: 'front', moment: 'contact', type: 'angle', at: ['legL', 'knee'], a: ['legL', 'hip'], b: ['legL', 'ankle'], hl: ['legL'], bend: true },
    lan_inR:     { view: 'front', moment: 'contact', type: 'angle', at: ['legR', 'knee'], a: ['legR', 'hip'], b: ['legR', 'ankle'], hl: ['legR'], bend: true },
    lan_kneeL:   { view: 'side', moment: 'contact', type: 'angle', at: ['legL', 'knee'], a: ['legL', 'hip'], b: ['legL', 'ankle'], hl: ['legL'], bend: true },
    lan_kneeR:   { view: 'side', moment: 'contact', type: 'angle', at: ['legR', 'knee'], a: ['legR', 'hip'], b: ['legR', 'ankle'], hl: ['legR'], bend: true },

    top_speed:   { view: 'side', moment: 'ldown2', type: 'chip' },
    run_trunk:   { view: 'side', moment: 'rdown', type: 'guide', guide: 'vertical', line: 'trunk' },
    run_step:    { view: 'side', moment: 'rdown', type: 'lanes' },

    str_knee:    { view: 'side', moment: 'contact', type: 'angle', at: ['legL', 'knee'], a: ['legL', 'hip'], b: ['legL', 'ankle'], hl: ['legL'], bend: true },
    str_trunk:   { view: 'side', moment: 'contact', type: 'guide', guide: 'vertical', line: 'trunk' }
  };
  function overlayTime(area, key) {
    var o = overlays[key]; if (!o) return 0;
    if (o.t) return o.t;
    var m = actions[area].moments.filter(function (x) { return x.key === o.moment; })[0];
    return m ? m.t : 0;
  }

  /* ---- Drawing ---------------------------------------------------------------- */
  function get(j, path) { return typeof path === 'string' ? j[path] : j[path[0]][path[1]]; }
  function line(a, b, cls) { return '<line class="' + cls + '" x1="' + a[0].toFixed(1) + '" y1="' + a[1].toFixed(1) + '" x2="' + b[0].toFixed(1) + '" y2="' + b[1].toFixed(1) + '"/>'; }
  function poly(pts, cls) { return '<polyline class="' + cls + '" points="' + pts.map(function (p) { return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' ') + '"/>'; }
  function circle(c, r, cls) { return '<circle class="' + cls + '" cx="' + c[0].toFixed(1) + '" cy="' + c[1].toFixed(1) + '" r="' + r + '"/>'; }
  function arc(c, r, a1, a2, cls) {                      // angles in screen radians
    var d = a2 - a1; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
    var p1 = [c[0] + r * Math.cos(a1), c[1] + r * Math.sin(a1)], p2 = [c[0] + r * Math.cos(a1 + d), c[1] + r * Math.sin(a1 + d)];
    return '<path class="' + cls + '" d="M' + p1[0].toFixed(1) + ' ' + p1[1].toFixed(1) + ' A' + r + ' ' + r + ' 0 0 ' + (d > 0 ? 1 : 0) + ' ' + p2[0].toFixed(1) + ' ' + p2[1].toFixed(1) + '"/>';
  }
  function ang(c, p) { return Math.atan2(p[1] - c[1], p[0] - c[0]); }

  function figure(j, cls, hl) {
    hl = hl || [];
    var on = function (part) { return hl.indexOf(part) > -1 ? ' rp-hl' : ''; };
    var s = '';
    // far side first (dimmer), then near side
    s += poly([j.legR.hip, j.legR.knee, j.legR.ankle, j.legR.toe], cls + ' rp-far' + on('legR'));
    s += poly([j.armL.sh, j.armL.elbow, j.armL.wrist], cls + ' rp-far' + on('armL'));
    s += line(j.pelvis, j.neck, cls + on('trunk'));
    if (j.front) s += line(j.legL.hip, j.legR.hip, cls + on('hips')) + line(j.armL.sh, j.armR.sh, cls + on('shoulders'));
    s += line(j.neck, j.head, cls);
    s += poly([j.legL.hip, j.legL.knee, j.legL.ankle, j.legL.toe], cls + on('legL'));
    s += poly([j.armR.sh, j.armR.elbow, j.armR.wrist], cls + on('armR'));
    if (j.bat) s += line(j.bat.hand, j.bat.toe, cls + ' rp-bat' + on('bat'));
    s += circle(j.head, L.headR, cls + ' rp-headc' + on('head'));
    if (cls.indexOf('rp-ghost') < 0) {
      [j.legL.knee, j.legR.knee, j.legL.ankle, j.legR.ankle, j.armL.elbow, j.armR.elbow, j.armL.wrist, j.armR.wrist, j.pelvis, j.neck]
        .forEach(function (p) { s += circle(p, 2.6, 'rp-joint'); });
    }
    return s;
  }

  var NOLABEL = false;                                   // thumbnails: geometry only, numbers go in the caption
  function label(at, text, sub, level) {
    if (NOLABEL) return '';
    var w = Math.max(text.length, (sub || '').length) * 6.4 + 20, h = sub ? 34 : 22;
    var x = Math.min(640 - w - 8, Math.max(8, at[0])), y = Math.max(8, at[1] - h);
    return '<g class="rp-label ' + (level || '') + '" transform="translate(' + x.toFixed(1) + ',' + y.toFixed(1) + ')">' +
      '<rect width="' + w.toFixed(0) + '" height="' + h + '" rx="6"/>' +
      '<text x="10" y="15" class="rp-lt">' + text + '</text>' + (sub ? '<text x="10" y="28" class="rp-ls">' + sub + '</text>' : '') + '</g>';
  }

  /* Draw one frame.
     opts: { selected: key, text: '26°', sub: 'normal 14–22°', level: 'outside'|'normal',
             usual: {vals} (ghost of the usual pose), showOverlay: bool }               */
  function flipLeg(o) { var f = function (p) { return Array.isArray(p) ? ['legR', p[1]] : p; }; return Object.assign({}, o, { at: f(o.at), a: f(o.a), b: f(o.b), hl: ['legR'] }); }
  function ballAt(t) { var c = actions.strike.ball, f = Math.max(0, t - c) / (1 - c); return [382 + f * 420, GROUND - 8 - f * 90]; }
  function draw(svg, area, view, t, vals, opts) {
    opts = opts || {};
    NOLABEL = !!opts.noLabel;
    var o = overlays[opts.selected] || {}, show = opts.showOverlay && o.view === view;
    if (area === 'cut' && view === 'front' && vals && vals._foot === 'R' && o.at) o = flipLeg(o);      // a right-foot plant is mirrored, so the planted leg is the other one
    var j = fk(poseAt(area, view, t, vals), view);
    var s = '<line class="rp-ground" x1="0" y1="' + GROUND + '" x2="640" y2="' + GROUND + '"/>';
    if (opts.usual) s += figure(fk(poseAt(area, view, t, opts.usual), view), 'rp-bone rp-ghost');
    var hl = show ? (o.hl || (o.line ? [o.line === 'upperR' ? 'armR' : o.line] : [])) : [];
    s += figure(j, 'rp-bone', hl);

    if (area === 'strike') s += circle(ballAt(t), 8, 'rp-ball');
    if (area === 'running') s += lanes(t, vals, opts, show);
    if (show) s += overlay(j, o, opts, area);
    svg.innerHTML = s;
  }

  function overlay(j, o, opts, area) {
    var s = '';
    if (o.type === 'angle') {
      var c = get(j, o.at), a = get(j, o.a), b = get(j, o.b);
      if (o.bend) { var q = [2 * c[0] - a[0], 2 * c[1] - a[1]], ln = Math.hypot(q[0] - c[0], q[1] - c[1]) || 1; a = [c[0] + (q[0] - c[0]) / ln * 46, c[1] + (q[1] - c[1]) / ln * 46]; s += line(c, a, 'rp-guide'); }   // flexion: from the straight-joint line to the limb
      s += arc(c, 22, ang(c, a), ang(c, b), 'rp-arc');
      s += label([c[0] + 18, c[1] - 14], opts.text, opts.sub, opts.level);
    } else if (o.type === 'guide') {
      var base, tip;
      if (o.line === 'trunk') { base = j.pelvis; tip = j.neck; }
      else if (o.line === 'bat') { base = j.bat.hand; tip = j.bat.toe; }
      else if (o.line === 'hips') { base = j.legL.hip; tip = j.legR.hip; }
      else { base = j.armR.sh; tip = j.armR.elbow; }
      var len = 70, g = o.guide === 'vertical' ? [base[0], base[1] + (tip[1] < base[1] ? -len : len)] : [base[0] + (tip[0] < base[0] ? -len : len), base[1]];
      if (o.line === 'hips') { base = j.pelvis; g = [base[0] + len, base[1]]; s += line([base[0] - len, base[1]], g, 'rp-guide'); }
      else s += line(base, g, 'rp-guide');
      s += arc(base, 30, ang(base, g), ang(base, o.line === 'hips' ? j.legR.hip : tip), 'rp-arc');
      s += label([base[0] + 24, base[1] - 40], opts.text, opts.sub, opts.level);
    } else if (o.type === 'stride') {
      var f = j.legL.ankle, bk = j.legR.ankle, y = GROUND + 14;
      s += line([bk[0], y], [f[0], y], 'rp-arc') + line([bk[0], y - 5], [bk[0], y + 5], 'rp-arc') + line([f[0], y - 5], [f[0], y + 5], 'rp-arc');
      s += label([Math.max(f[0], bk[0]) + 16, y + 12], opts.text, opts.sub, opts.level);   // right of the feet, clear of the legs
    } else if (o.type === 'head') {
      var foot = j.legL.ankle, hd = j.head;
      s += line([foot[0], GROUND], [foot[0], hd[1] - 30], 'rp-guide');
      s += line([foot[0], hd[1]], [hd[0], hd[1]], 'rp-arc');
      s += label([hd[0] + 16, hd[1] - 20], opts.text, opts.sub, opts.level);
    } else if (o.type === 'inset') {
      s += inset(o.lines, opts);
    } else if (o.type === 'chip') {
      s += label([16, 84], opts.text, opts.sub, opts.level);
    }
    return s;
  }

  /* Top-down dial for rotations: hip line, shoulder line, the angle between */
  function inset(kind, opts) {
    var c = [548, 92], r = 46, v = opts.value || 0;
    var hip = 18, sh = kind === 'hips' ? hip : hip + v;          // degrees from the target line's perpendicular
    if (kind === 'hips') hip = v;
    if (kind === 'shoulders') { hip = 0; sh = v; }
    function l(a, cls) { var d = [Math.cos(rad(a)), Math.sin(rad(a))]; return line(add(c, d, -r + 6), add(c, d, r - 6), cls); }
    var s = '<circle class="rp-dial" cx="' + c[0] + '" cy="' + c[1] + '" r="' + r + '"/>' +
      '<text class="rp-dial-t" x="' + c[0] + '" y="' + (c[1] - r - 6) + '" text-anchor="middle">Top-down</text>' +
      line([c[0], c[1] + r - 4], [c[0], c[1] - r + 4], 'rp-guide');
    s += l(hip, 'rp-dial-hip') + l(sh, 'rp-dial-sh rp-hl');
    s += arc(c, 26, rad(kind === 'hips' ? 0 : hip), rad(kind === 'hips' ? hip : sh), 'rp-arc');
    s += '<text class="rp-dial-k" x="' + (c[0] - r) + '" y="' + (c[1] + r + 14) + '">' + (kind === 'hips' ? 'Hips' : kind === 'shoulders' ? 'Shoulders' : 'Hips · shoulders') + '</text>';
    s += label([c[0] - r - 8 - 120, c[1] - 10], opts.text, opts.sub, opts.level);
    return s;
  }

  /* Running: when each foot is on the ground, as two lanes under the figure */
  function lanes(t, v, opts, show) {
    var c = actions.running.contacts(v), x0 = 60, w = 520, y = 336, s = '';
    ['L', 'R'].forEach(function (side, row) {
      var yy = y + row * 10;
      s += '<text class="rp-lane-k" x="' + (x0 - 14) + '" y="' + (yy + 4) + '">' + side + '</text>';
      s += line([x0, yy], [x0 + w, yy], 'rp-lane');
      c[side].forEach(function (seg) { s += line([x0 + seg[0] * w, yy], [x0 + seg[1] * w, yy], 'rp-lane-on' + (show && side === 'R' ? ' rp-hl' : '')); });
    });
    s += line([x0 + t * w, y - 6], [x0 + t * w, y + 16], 'rp-lane-now');
    if (show && (overlays[opts.selected] || {}).type === 'lanes') s += label([16, 84], opts.text, opts.sub, opts.level);
    return s;
  }

  /* ---- Let the design-system clip player drive the drawing ------------------- *
     The player only uses the media API (play, pause, currentTime, duration,
     playbackRate + events). We give a real <video> element that API over a
     clock, so the same control bar, scrubber and moment chips work today, and
     real footage can replace this later by simply setting video.src.            */
  function fakeVideo(v, duration, onFrame) {
    var t = 0, paused = true, rate = 1, last = 0, raf = 0;
    function fire(n) { v.dispatchEvent(new Event(n)); }
    function tick(now) {
      if (paused) return;
      t = Math.min(duration, t + (now - last) / 1000 * rate); last = now;
      onFrame(t); fire('timeupdate');
      if (t >= duration) { paused = true; fire('pause'); fire('ended'); return; }
      raf = requestAnimationFrame(tick);
    }
    Object.defineProperties(v, {
      currentTime: { configurable: true, get: function () { return t; }, set: function (x) { t = Math.max(0, Math.min(duration, x)); onFrame(t); fire('timeupdate'); } },
      duration: { configurable: true, get: function () { return duration; } },
      paused: { configurable: true, get: function () { return paused; } },
      ended: { configurable: true, get: function () { return paused && t >= duration; } },
      readyState: { configurable: true, get: function () { return 4; } },
      playbackRate: { configurable: true, get: function () { return rate; }, set: function (r) { rate = r; } },
      play: { configurable: true, value: function () { if (t >= duration) t = 0; paused = false; last = performance.now(); fire('play'); raf = requestAnimationFrame(tick); return Promise.resolve(); } },
      pause: { configurable: true, value: function () { if (paused) return; paused = true; cancelAnimationFrame(raf); fire('pause'); } }
    });
    onFrame(0);
  }

  function viewFor(area, key) { var o = overlays[key]; return o && actions[area].views.indexOf(o.view) > -1 ? o.view : actions[area].views[0]; }
  window.Skeleton = { actions: actions, overlays: overlays, overlayTime: overlayTime, viewFor: viewFor, draw: draw, fakeVideo: fakeVideo };
})();
