/* ============================================================================
   A player up close with the body lines and ONE measure drawn on · NEW COMPONENT (.posed)
   ----------------------------------------------------------------------------
   BioPosed.svg({ area, e, moment, view, key, text, crop, normal, lead, plain })  → SVG
     e         the rep (data.js): its drill, action and leg choose the picture (stills.js)
     key, text the measure to draw and its value as shown everywhere else on the page
     crop      'wide' (16:9, the large one) · 'card' (16:9, small) · 'tile' (4:5) · 'pair' (4:3)
     plain     true = the picture alone
     normal    { off, text }: also draws the player's normal, off degrees back from today's angle (the large one only)
     lead      the measure chosen for the rep, when this moment has none of its own (keeps a row facing one way)
   Joints: poses.js. The value is always the rep's own number, so it agrees with the panel beside it.
   How each measure is drawn
     knee bend    thigh and shin, the dashed line carries the thigh on; the arc between them is the bend
     knee inward  thigh and shin, the dashed line runs from hip to ankle; the knee sits inside it
     trunk        the trunk against a dashed upright
   ============================================================================ */
window.BioPosed = (function () {
  var KIND = { cut_in_knee: 'inward', lan_inL: 'inward', lan_inR: 'inward', cut_knee: 'bend', dec_knee: 'bend', lan_kneeL: 'bend', lan_kneeR: 'bend', str_knee: 'bend',
    cut_trunk: 'trunk', str_trunk: 'trunk', run_trunk: 'trunk', run_step: 'step', cut_in: 'chip', cut_out: 'chip', dec_peak: 'chip', top_speed: 'chip' };
  var BONES = ['shL shR', 'shL elL', 'elL wrL', 'shR elR', 'elR wrR', 'shL hipL', 'shR hipR', 'hipL hipR', 'hipL knL', 'knL anL', 'hipR knR', 'knR anR'].map(function (b) { return b.split(' '); });
  var CROP = { wide: [16 / 9, 780], card: [16 / 9, 400], tile: [4 / 5, 250], pair: [4 / 3, 480] };      // shape, and about how wide it is on the page: keeps lines and text the same size everywhere
  var W = 1280, H = 720;

  function jointsOf(name, flip) {
    var P = window.BIO_POSES[name], o = {};
    Object.keys(P).forEach(function (k) { var side = k.slice(-1), to = flip && (side === 'L' || side === 'R') ? k.slice(0, -1) + (side === 'L' ? 'R' : 'L') : k; o[to] = flip ? [W - P[k][0], P[k][1]] : P[k]; });
    return o;
  }
  function mid(a, b) { return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; }
  function to(a, b, len) { var d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [b[0] + (b[0] - a[0]) / d * len, b[1] + (b[1] - a[1]) / d * len]; }       // carries a→b on past b
  function n(v) { return v.toFixed(1); }
  function line(a, b, cls) { return '<line class="' + cls + '" x1="' + n(a[0]) + '" y1="' + n(a[1]) + '" x2="' + n(b[0]) + '" y2="' + n(b[1]) + '"/>'; }
  function dot(a, u) { return '<circle class="ps-joint" cx="' + n(a[0]) + '" cy="' + n(a[1]) + '" r="' + n(5 * u) + '"/>'; }
  function arc(c, a, b, r) {
    var a1 = Math.atan2(a[1] - c[1], a[0] - c[0]), d = Math.atan2(b[1] - c[1], b[0] - c[0]) - a1;
    while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
    return '<path class="ps-arc" d="M' + n(c[0] + r * Math.cos(a1)) + ' ' + n(c[1] + r * Math.sin(a1)) + ' A' + n(r) + ' ' + n(r) + ' 0 0 ' + (d > 0 ? 1 : 0) + ' ' + n(c[0] + r * Math.cos(a1 + d)) + ' ' + n(c[1] + r * Math.sin(a1 + d)) + '"/>';
  }
  function turn(c, p, deg) { var a = deg * Math.PI / 180, x = p[0] - c[0], y = p[1] - c[1]; return [c[0] + x * Math.cos(a) - y * Math.sin(a), c[1] + x * Math.sin(a) + y * Math.cos(a)]; }
  /* p turned around c towards the direction of q by deg (away from it when deg is below zero) */
  function towards(c, p, q, deg) { var cr = (p[0] - c[0]) * (q[1] - c[1]) - (p[1] - c[1]) * (q[0] - c[0]); return turn(c, p, cr > 0 ? deg : -deg); }
  /* a box with smoothed corners, as corners.css draws them: the curve runs r along each side */
  function smooth(x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2); var k = r * 0.091, X = x + w, Y = y + h, q = function () { return [].map.call(arguments, n).join(' '); };
    return 'M' + q(x + r, y) + 'H' + n(X - r) + 'C' + q(X - k, y, X, y + k, X, y + r) + 'V' + n(Y - r) + 'C' + q(X, Y - k, X - k, Y, X - r, Y) + 'H' + n(x + r) + 'C' + q(x + k, Y, x, Y - k, x, Y - r) + 'V' + n(y + r) + 'C' + q(x, y + k, x + k, y, x + r, y) + 'Z';
  }
  function tag(at, text, box, u, left, sub) {
    var w = (Math.max(text.length * 8.4, (sub || '').length * 5.8) + 16) * u, h = (sub ? 38 : 24) * u, x = left ? at[0] - w - 12 * u : at[0] + 12 * u, y = at[1] - h - 6 * u;
    x = Math.max(box[0] + 4 * u, Math.min(box[0] + box[2] - w - 4 * u, x)); y = Math.max(box[1] + 4 * u, y);
    return '<g class="ps-tag"><path d="' + smooth(x, y, w, h, 12 * u) + '"/><text x="' + n(x + w / 2) + '" y="' + n(y + (sub ? 13 * u : h / 2)) + '" font-size="' + n(14 * u) + '">' + text + '</text>' +
      (sub ? '<text class="sub" x="' + n(x + w / 2) + '" y="' + n(y + 28 * u) + '" font-size="' + n(11 * u) + '">' + sub + '</text>' : '') + '</g>';
  }
  function legOf(key, e) { var s = key.slice(-1); return key.indexOf('lan_') === 0 ? s : key === 'str_knee' ? (e.foot === 'L' ? 'R' : 'L') : e.foot; }
  function measure(o, J, box, u) {
    var N = o.normal, sub = N ? N.text : '', kind = KIND[o.key], hp = mid(J.hipL, J.hipR), nk = J.neck || mid(J.shL, J.shR);
    if (kind === 'bend' || kind === 'inward') {
      var g = legOf(o.key, o.e), h = J['hip' + g], k = J['kn' + g], a = J['an' + g]; if (!h || !k || !a) return '';
      var left = k[0] < (J.knL[0] + J.knR[0]) / 2, len = Math.hypot(a[0] - k[0], a[1] - k[1]) * 0.75;       // the label goes to the outside of the leg
      return (kind === 'bend' ? line(k, to(h, k, len), 'ps-ref') + arc(k, to(h, k, len), a, Math.min(30 * u, len * 0.7)) : line(h, a, 'ps-ref')) + (N ? line(k, towards(k, a, to(h, k, len), N.off), 'ps-normal') : '') + line(h, k, 'ps-line') + line(k, a, 'ps-line') + dot(h, u) + dot(a, u) + dot(k, u) + tag(k, o.text, box, u, left, sub);
    }
    if (kind === 'trunk') { var up = [hp[0], hp[1] - Math.hypot(nk[0] - hp[0], nk[1] - hp[1])]; return line(hp, up, 'ps-ref') + arc(hp, up, nk, 46 * u) + (N ? line(hp, towards(hp, nk, up, N.off), 'ps-normal') : '') + line(hp, nk, 'ps-line') + dot(hp, u) + dot(nk, u) + tag([(nk[0] < hp[0] ? Math.min : Math.max)(J.shL[0], J.shR[0]), (nk[1] + hp[1]) / 2], o.text, box, u, nk[0] < hp[0], sub); }
    if (kind === 'step') return line(J.anL, J.anR, 'ps-line') + dot(J.anL, u) + dot(J.anR, u) + tag(mid(J.anL, J.anR), o.text, box, u);
    return tag([Math.max(J.shL[0], J.shR[0]), Math.min(J.shL[1], J.shR[1])], o.text, box, u);                 // a speed has no line to draw
  }
  function svg(o) {
    var c = window.BioStills.close(o.area, o.e, o.moment, o.view, o.lead || o.key), J = jointsOf(c.name, c.flip), C = CROP[o.crop || 'wide'], box = [0, 0, W, H];
    if (o.crop === 'tile' || o.crop === 'pair') {                                                     // around the player, head included
      var X = [], Y = []; Object.keys(J).forEach(function (k) { X.push(J[k][0]); Y.push(J[k][1]); });
      var x0 = Math.min.apply(null, X), x1 = Math.max.apply(null, X), y1 = Math.max.apply(null, Y), h = H, w = h * C[0];
      box = [Math.max(0, Math.min(W - w, (x0 + x1) / 2 - w / 2)), 0, w, h];
    }
    var u = box[2] / C[1], s = '';
    if (!o.plain) s = BONES.map(function (b) { return J[b[0]] && J[b[1]] ? line(J[b[0]], J[b[1]], 'ps-bone') : ''; }).join('');
    if (!o.plain && o.key && o.text) s += measure(o, J, box, u);
    return '<svg class="posed" viewBox="' + box.map(n).join(' ') + '" role="img" aria-label="' + o.e.what + (o.text ? ', ' + o.text : '') + '"">' +
      '<image href="' + c.src + '" width="' + W + '" height="' + H + '"' + (c.flip ? ' transform="translate(' + W + ' 0) scale(-1 1)"' : '') + '/>' + s + '</svg>';
  }
  return { svg: svg, KIND: KIND };
})();
