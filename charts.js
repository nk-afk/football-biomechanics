/* ============================================================================
   Report charts (.rc-*, .bands, .trend) · football
   ----------------------------------------------------------------------------
   Every function returns an HTML string. Reps carry data-i, so a click plays that rep.

   BioCharts.reps(o)        one dot per rep over the player's normal, grouped by drill; left and right apart
   BioCharts.drillRows(o)   one bar per drill (a total, or a peak)
   BioCharts.normalRows(o)  each measure: today against the player's normal, and players in the same position
   BioCharts.group(o)       each measure: every player in that position as a dot, this player filled
   BioCharts.sides(o)       each measure: left leg against right leg
   BioCharts.pitch(o)       changes of direction on a football pitch, hard cuts as arrows, o.drill for one drill, o.picked rings one cut
   BioCharts.bands(o)       one total split into ordered bands
   BioCharts.trend(o)       one measure, week by week, with the player's normal as a dashed line
   ============================================================================ */
window.BioCharts = (function () {
  var U = window.BioUI, B = window.BIO, F = window.MeridianFormat;
  function f(v, u, dp) { return U.val(v, u, dp); }
  function esc(s) { return String(s).replace(/"/g, '&quot;'); }
  function lower(s) { return s.charAt(0).toLowerCase() + s.slice(1); }

  /* ---- one dot per rep, in order, with the drills along the axis ------------------ */
  function reps(o) {
    var r = o.row, d = r.def, ev = o.events.filter(function (e) { return B.has(e.vals[d.key]); }), legs = d.sided ? ['L', 'R'] : [null];
    var all = ev.map(function (e) { return e.vals[d.key]; }); legs.forEach(function (g) { var b = r.rangeFor(g); if (b) all = all.concat(b); });
    var lo = Math.min.apply(null, all), hi = Math.max.apply(null, all), pad = (hi - lo || 1) * 0.15; lo -= pad; hi += pad;
    var pos = function (v) { return (v - lo) / (hi - lo) * 100; };
    var plots = legs.map(function (g) {
      var mine = ev.filter(function (e) { return !g || e.foot === g; }), n = mine.length, b = r.rangeFor(g), norm = r.normalFor(g); if (!n) return '';
      var s = (g ? '<div class="rc-leg"><b>' + (g === 'L' ? 'Left' : 'Right') + ' leg</b> <span class="soft">today ' + f(r.valueFor(g), d.unit, d.dp) + (B.has(norm) ? ' · usual ' + U.norm(norm, d.unit, d.dp) : '') + '</span></div>' : '') + '<div class="rc-points" style="height:' + (o.height || 150) + 'px">';
      if (b) s += '<span class="bp-band" style="bottom:' + pos(b[0]) + '%;height:' + (pos(b[1]) - pos(b[0])) + '%"></span><span class="bp-edge" style="bottom:' + pos(b[1]) + '%">' + f(b[1], d.unit, d.dp) + '</span><span class="bp-edge low" style="bottom:' + pos(b[0]) + '%">' + f(b[0], d.unit, d.dp) + '</span>';
      var axis = '';
      B.drills.forEach(function (dr) {
        var ix = []; mine.forEach(function (e, k) { if (e.drill === dr) ix.push(k); }); if (!ix.length) return;
        if (ix[0] > 0) s += '<span class="bp-sep" style="left:' + (ix[0] / n * 100) + '%"></span>';
        axis += '<span style="left:' + ((ix[0] + ix[ix.length - 1] + 1) / 2 / n * 100) + '%">' + dr.short + '</span>';
      });
      mine.forEach(function (e, k) {
        var v = e.vals[d.key], out = d.unit === '°' && U.outside(v, b), tip = e.full + ' · ' + lower(e.what) + ' · ' + U.read(d, v);
        s += '<button type="button" data-i="' + e.i + '" data-area="' + d.area + '" data-m="' + d.key + '" class="bp-dot' + (out ? ' out' : '') + (e.i === o.current ? ' current' : '') + '" style="left:' + ((k + 0.5) / n * 100) + '%;bottom:' + pos(v) + '%" data-tip="' + esc(tip) + '" aria-label="' + esc(tip) + '"></button>';
      });
      return '<div>' + s + '</div><div class="bp-axis">' + axis + '</div></div>';
    }).filter(Boolean);
    return plots.length > 1 ? '<div class="rpt-two">' + plots.join('') + '</div>' : plots.join('');
  }

  /* ---- one bar per drill (design-system .progress-row) ----------------------------- */
  function drillRows(o) {
    var max = o.max || Math.max.apply(null, o.rows.map(function (r) { return r.v || 0; })) || 1;      // o.mark: a reference tick, in the same unit
    return '<div class="drill-rows">' + o.rows.map(function (r) {
      return '<div class="progress-row"' + (r.tip ? ' data-tip="' + esc(r.tip) + '"' : '') + '><span class="p-label">' + (r.drill ? r.drill.name : r.label) + '</span><span class="p-val">' + f(r.v, o.unit, o.dp) + (r.sub ? ' <span class="soft">· ' + r.sub + '</span>' : '') + '</span>' +
        '<span class="progress"><span class="p-fill c-blue" style="width:' + (100 * (r.v || 0) / max).toFixed(1) + '%"></span>' + (o.mark ? '<span class="p-target" style="left:' + (100 * o.mark / max).toFixed(1) + '%"></span>' : '') + '</span></div>';
    }).join('') + '</div>';
  }

  /* ---- per-minute rates as a share of a match: one line at 100% runs through every row (.mb) ---- */
  function matchRows(rows) {
    var top = Math.max(125, 25 * Math.ceil(Math.max.apply(null, rows.map(function (r) { return r.v || 0; })) / 25)), at = function (v) { return (100 * v / top).toFixed(2) + '%'; };
    return '<div class="mb-box"><div class="mb"><span class="mb-top"><b style="left:' + at(100) + '">Match · 100%</b></span>' + rows.map(function (r, i) {
      var row = 'grid-row:' + (i + 2);                                                  // fixed rows: the match line shares the bars' cells
      return '<span class="mb-k" style="' + row + '">' + r.label + '</span><span class="mb-track" style="' + row + '"><span style="width:' + at(r.v || 0) + '"></span></span><span class="mb-v" style="' + row + '">' + f(r.v, '%', 0) + '</span>';
    }).join('') + '<span class="mb-line" style="grid-row:2 / span ' + rows.length + '" aria-hidden="true"><i style="left:' + at(100) + '"></i></span>' +
      '<span class="mb-axis" style="grid-row:' + (rows.length + 2) + '" aria-hidden="true">' + [0, 50, 100, top].map(function (v) { return '<i' + (v === 100 ? ' class="match"' : v === top ? ' class="end"' : '') + ' style="left:' + at(v) + '">' + v + '%</i>'; }).join('') + '</span></div></div>';
  }

  /* ---- each measure today against the player's normal (one line per leg where legs are kept apart) ---- */
  function normalRows(o) {
    var lines = [];
    o.rows.forEach(function (r) { (r.def.sided ? ['L', 'R'] : [null]).forEach(function (g) { var v = r.valueFor(g); if (B.has(v)) lines.push({ r: r, g: g, v: v, n: r.normalFor(g), b: r.rangeFor(g), team: o.team ? o.team(r.def.key, g) : null }); }); });
    var anyNorm = lines.some(function (x) { return B.has(x.n); });
    return '<div class="rc-rows">' + lines.map(function (x) {
      var d = x.r.def, xs = [x.v].concat(x.b || [], B.has(x.team) ? [x.team] : []), lo = Math.min.apply(null, xs), hi = Math.max.apply(null, xs), pad = (hi - lo || 4) * 0.2; lo -= pad; hi += pad;
      var pos = function (v) { return ((v - lo) / (hi - lo) * 100).toFixed(1); }, changed = B.has(x.n) && Math.abs(x.v - x.n) >= B.NOISE;
      return '<button class="rc-row" type="button" data-key="' + d.key + '"' + (x.g ? ' data-leg="' + x.g + '"' : '') + '><span class="rc-label">' + d.label + (x.g ? ', ' + U.legWord(x.g) : '') + ' <span class="soft">' + d.unit + '</span></span><span class="rangebar rc-bar">' +
        (x.b ? '<span class="rb-band" style="left:' + pos(x.b[0]) + '%;width:' + (pos(x.b[1]) - pos(x.b[0])) + '%"></span>' : '') +
        (B.has(x.team) ? '<span class="rc-team" style="left:' + pos(x.team) + '%" data-tip="' + esc(o.teamLabel + ' ' + f(x.team, d.unit, d.dp)) + '"></span>' : '') +
        '<span class="rb-dot ' + (changed ? 'outside' : 'normal') + '" style="left:' + pos(x.v) + '%" data-tip="Today · ' + f(x.v, d.unit, d.dp) + '"></span></span>' +
        '<span class="rc-nums num">' + (changed ? '<b class="mr-out">' + f(x.v, d.unit, d.dp) + '</b>' : f(x.v, d.unit, d.dp)) + ' <span class="soft">' + (B.has(x.n) ? '· ' + o.normWord.toLowerCase() + ' ' + U.norm(x.n, d.unit, d.dp) : '· no history yet') + '</span></span></button>';
    }).join('') + '</div><div class="legend row rc-legend"><span class="legend-item"><span class="rc-key t-stock"></span>Today</span>' + (anyNorm ? '<span class="legend-item"><span class="rc-key bandkey"></span>' + o.normWord + ', 8° either side</span>' : '') + '<span class="legend-item"><span class="rc-key teamkey"></span>' + o.teamLabel + '</span></div>';
  }

  /* ---- every player in that position today -------------------------------------------- */
  function group(o) {
    return '<div class="rc-rows">' + o.rows.map(function (r) {
      var d = r.def, mine = r.items.filter(function (x) { return x.p.id === r.me; })[0], n = r.items.length; if (!mine || n < 2) return '';
      var vs = r.items.map(function (x) { return x.v; }), lo = Math.min.apply(null, vs), hi = Math.max.apply(null, vs), pad = (hi - lo || 1) * 0.15; lo -= pad; hi += pad;
      var pos = function (v) { return ((v - lo) / (hi - lo) * 100).toFixed(1); };
      var rank = r.items.filter(function (x) { return x.v > mine.v; }).length + 1, same = r.items.filter(function (x) { return x.v === mine.v; }).length - 1, nth = function (k) { var t = k % 100; return k + (t > 10 && t < 14 ? 'th' : { 1: 'st', 2: 'nd', 3: 'rd' }[k % 10] || 'th'); };
      var place = same === n - 1 ? 'same as the others' : (same ? 'joint ' : '') + (rank === 1 ? 'highest of ' + n : rank + same === n ? 'lowest of ' + n : nth(rank) + ' highest of ' + n);
      return '<button class="rc-row" type="button" data-key="' + d.key + '"><span class="rc-label">' + d.label + (r.leg ? ', ' + U.legWord(r.leg) : '') + ' <span class="soft">' + d.unit + '</span></span><span class="rangebar rc-bar">' +
        r.items.filter(function (x) { return x !== mine; }).map(function (x) { return '<span class="rb-dot open" style="left:' + pos(x.v) + '%" data-tip="' + esc(x.p.name + ' · ' + x.p.pos + ' · ' + U.read(d, x.v)) + '"></span>'; }).join('') +
        '<span class="rb-dot normal me" style="left:' + pos(mine.v) + '%" data-tip="' + esc(mine.p.name + ' · ' + U.read(d, mine.v)) + '"></span></span>' +
        '<span class="rc-nums num">' + U.read(d, mine.v) + ' <span class="soft">· ' + place + '</span></span></button>';
    }).join('') + '</div>';
  }

  /* ---- left leg against right leg -------------------------------------------------------- */
  function sides(o) {
    return '<div class="rc-rows">' + o.rows.map(function (r) {
      var lo = Math.min(r.L, r.R), hi = Math.max(r.L, r.R), mid = (lo + hi) / 2, span = Math.max(16, hi - lo + 8), pos = function (v) { return ((v - mid) / span * 100 + 50).toFixed(1); }, gap = Math.abs(r.L - r.R);
      return '<button class="rc-row" type="button" data-key="' + r.key + '"><span class="rc-label">' + r.label + ' <span class="soft">°</span></span><span class="rangebar rc-bar side-bar">' +
        '<span class="side-gap" style="left:' + pos(lo) + '%;width:' + (pos(hi) - pos(lo)) + '%"></span>' +
        '<span class="rb-dot normal" style="left:' + pos(r.L) + '%" data-tip="Left leg · ' + f(r.L, '°', 0) + '"></span><span class="rb-dot open" style="left:' + pos(r.R) + '%" data-tip="Right leg · ' + f(r.R, '°', 0) + '"></span></span>' +
        '<span class="rc-nums num">L ' + f(r.L, '°', 0) + ' · R ' + f(r.R, '°', 0) + ' <span class="' + (r.changed ? 'mr-out' : 'soft') + '">· ' + (gap < 0.5 ? 'even' : f(gap, '°', 0) + ' apart') + '</span></span></button>';
    }).join('') + '</div><div class="legend row rc-legend"><span class="legend-item"><span class="rc-key t-stock"></span>Left leg</span><span class="legend-item"><span class="rc-key ring"></span>Right leg</span></div>';
  }

  /* ---- changes of direction on the pitch, attacking to the right ------------------------------------------
     Whole session: an arrow for each high-intensity cut, a grey dot for the others. One drill (o.drill): few enough to read,
     so every cut is an arrow. An arrow bends the way the player turned, as sharply as they turned.
     The drill buttons are pitchChips. Field lines as in the design system's pitch panel ---- */
  function pitch(o) {
    var all = o.events, one = o.drill || 'all', events = all.filter(function (e) { return one === 'all' || e.drill.id === one; }), high = events.filter(function (e) { return e.band === 'high'; }), other = events.filter(function (e) { return e.band !== 'high'; });
    var L = 105, H = 68, P = 3, n = function (g) { return events.filter(function (e) { return e.dir === g; }).length; }, ln = function (d) { return '<path d="' + d + '"/>'; };
    var box = function (x, w, h) { return '<rect x="' + x + '" y="' + (H - h) / 2 + '" width="' + w + '" height="' + h + '"/>'; };
    var field = '<rect x="0" y="0" width="' + L + '" height="' + H + '"/>' + ln('M52.5 0V68') + '<circle cx="52.5" cy="34" r="9.15"/>' + box(0, 16.5, 40.32) + box(L - 16.5, 16.5, 40.32) + box(0, 5.5, 18.32) + box(L - 5.5, 5.5, 18.32) + box(-1.8, 1.8, 7.32) + box(L, 1.8, 7.32) +
      ln('M16.5 26.69A9.15 9.15 0 0 1 16.5 41.31') + ln('M88.5 26.69A9.15 9.15 0 0 0 88.5 41.31') + ln('M0 1A1 1 0 0 0 1 0M104 0A1 1 0 0 0 105 1M0 67A1 1 0 0 1 1 68M104 68A1 1 0 0 1 105 67');
    function arrow(e, k) {                                                                    // in along the run, out along the new line; k = size
      var a = e.face * Math.PI / 180, b = a + (e.dir === 'L' ? -1 : 1) * e.angle * Math.PI / 180, x = e.x + 3.6 * k * Math.cos(b), y = e.y + 3.6 * k * Math.sin(b), q = function (v) { return v.toFixed(2); };
      var tip = function (t) { return q(x - 1.5 * k * Math.cos(b + t)) + ' ' + q(y - 1.5 * k * Math.sin(b + t)); };
      return 'M' + q(e.x - 2.6 * k * Math.cos(a)) + ' ' + q(e.y - 2.6 * k * Math.sin(a)) + 'Q' + q(e.x) + ' ' + q(e.y) + ' ' + q(x) + ' ' + q(y) + 'M' + tip(0.55) + 'L' + q(x) + ' ' + q(y) + 'L' + tip(-0.55);
    }
    function ring(e, k) {                                                                     // round the chosen cut: centred on its arrow (k = the arrow's size), or on its dot
      var a = e.face * Math.PI / 180, t = a + (e.dir === 'L' ? -1 : 1) * e.angle * Math.PI / 180;
      return '<circle class="rf-ring" cx="' + (e.x + 0.375 * k * (3.6 * Math.cos(t) - 2.6 * Math.cos(a))).toFixed(1) + '" cy="' + (e.y + 0.375 * k * (3.6 * Math.sin(t) - 2.6 * Math.sin(a))).toFixed(1) + '" r="' + (k ? 3.4 * k : 2.4).toFixed(1) + '"/>';
    }
    function mark(e) {
      var hard = e.band === 'high', tip = e.full + ' · ' + lower(e.what) + ' · ' + e.angle + '° ' + U.legWord(e.dir) + (hard ? ' · high intensity' : '') + (B.has(e.vals.cut_in) ? ', in at ' + f(e.vals.cut_in, 'km/h', 1) + ', out at ' + f(e.vals.cut_out, 'km/h', 1) : ''), d = hard || one !== 'all' ? arrow(e, hard ? 1.6 : 1.3) : null;
      return '<g class="rf-cut' + (hard ? ' high' : '') + (e.i === o.picked ? ' picked' : '') + '" data-i="' + e.i + '" data-area="cut" data-m="' + (e.measured && B.has(e.vals.cut_in_knee) ? 'cut_in_knee' : 'cut_in') + '"><title>' + esc(tip) + '</title>' + (e.i === o.picked ? ring(e, d ? (hard ? 1.6 : 1.3) : 0) : '') +
        (d ? '<path class="hit" d="' + d + '"/><path class="rf-arrow" d="' + d + '"/>' : '<circle class="hit" cx="' + e.x.toFixed(1) + '" cy="' + e.y.toFixed(1) + '" r="2"/><circle class="rf-dot" cx="' + e.x.toFixed(1) + '" cy="' + e.y.toFixed(1) + '" r="1"/>') + '</g>';
    }
    var key = function (cls, arrowed) { return arrowed ? '<svg class="rf-keya ' + cls + '" viewBox="0 0 16 12" aria-hidden="true"><path d="M2 10Q3 3 13 4M9.6 1.4L13 4L9.8 7"/></svg>' : '<i class="rf-key"></i>'; };
    return '<div class="rc-field"><div class="rf-title"><b>' + (one === 'all' ? 'All drills' : B.DRILL[one].name) + ' · ' + events.length + (events.length === 1 ? ' cut' : ' cuts') + '</b><span class="rf-dir">Attacking <i class="ph ph-arrow-right"></i></span></div>' +
      '<svg class="rf-svg" viewBox="' + [-P, -P, L + 2 * P, H + 2 * P].join(' ') + '" role="img" aria-label="' + esc(o.label) + '"><g class="rf-lines">' + field + '<circle class="rf-spot" cx="52.5" cy="34" r=".5"/><circle class="rf-spot" cx="11" cy="34" r=".5"/><circle class="rf-spot" cx="94" cy="34" r=".5"/></g>' + other.map(mark).join('') + high.map(mark).join('') + '</svg>' +
      '<div class="legend row"><span class="legend-item">' + key('high', true) + 'High intensity · ' + high.length + '</span><span class="legend-item">' + key('', one !== 'all') + 'Other cuts · ' + other.length + '</span><span class="rf-turn">Turned left ' + n('L') + ' · right ' + n('R') + '</span></div><p class="rf-hint">Select a cut to review it below.</p></div>';
  }
  /* which drill the pitch shows: the buttons carry data-pitch, the page redraws */
  function pitchChips(o) {
    var one = o.drill || 'all', chip = function (id, name) { return '<button class="fchip' + (one === id ? ' active' : '') + '" type="button" data-pitch="' + id + '" aria-pressed="' + (one === id) + '">' + name + '</button>'; };
    return '<div class="rc-field rf-pick"><span>Show on the pitch</span><div class="fchips" role="group" aria-label="Show on the pitch">' + chip('all', 'All') + B.drills.filter(function (d) { return o.events.some(function (e) { return e.drill === d; }); }).map(function (d) { return chip(d.id, d.short); }).join('') + '</div></div>';
  }

  /* ---- band bar: one total split into ordered bands (sequential blue, light → dark) ---------- */
  function bands(o) {
    var total = o.parts.reduce(function (a, p) { return a + p.v; }, 0) || 1;
    return '<div class="bands">' + o.parts.map(function (p, k) {
      return '<span class="band b' + (k + 1) + '" style="width:' + (100 * p.v / total) + '%" data-tip="' + esc(p.label + ' · ' + f(p.v, o.unit, o.dp || 0) + ' · ' + Math.round(100 * p.v / total) + '%') + '"></span>';
    }).join('') + '</div><div class="bands-legend">' + o.parts.map(function (p, k) {
      return '<span class="bl-item"><i class="band b' + (k + 1) + '"></i><span class="bl-label">' + p.label + (p.sub ? '<em>' + p.sub + '</em>' : '') + '</span><b>' + f(p.v, o.unit, o.dp || 0) + '</b>' + (p.tag || '') + '</span>';
    }).join('') + '</div>';
  }

  /* ---- one measure, week by week. NEW COMPONENT (.trend): left leg blue, right leg amber, a single series blue.
     o: { p, t: a BIO.TRACK entry, span: 4 | 8 }. The numbers for this week sit in the head, so the lines carry no labels. ---- */
  function weekWord(i) { return i === 0 ? 'This week' : i === -1 ? '1 week ago' : -i + ' weeks ago'; }
  function ticks(lo, hi) { var raw = (hi - lo) / 3.2, p = Math.pow(10, Math.floor(Math.log10(raw))), s = [1, 2, 2.5, 5, 10].map(function (k) { return k * p; }).filter(function (k) { return k >= raw; })[0], out = [], v = Math.ceil(lo / s) * s; for (; v <= hi + 1e-9; v += s) out.push(Math.round(v * 100) / 100); return out; }
  function trend(o) {
    var p = o.p, t = o.t, W = B.weeksOf(p).filter(function (w) { return w.i > -(o.span || 8); }), ch = B.changesOf(p), two = t.keys.length > 1;
    var S = t.keys.map(function (k, j) { return { k: k, name: two ? (j ? 'Right' : 'Left') : t.label, cls: j ? 's2' : 's1', v: W.map(function (w) { return w[k]; }), now: B.nowOf(p, k), norm: B.normalOf(p, k), hit: ch.filter(function (c) { return c.key === k; })[0] }; });
    var xs = []; S.forEach(function (s) { xs = xs.concat(s.v.filter(B.has), B.has(s.norm) ? [s.norm] : []); });
    var lo = Math.min.apply(null, xs), hi = Math.max.apply(null, xs), least = t.unit === '°' || t.unit === '%' ? 12 : t.unit === 'cm' ? 8 : Math.max(Math.abs(hi) * 0.12, 2), mid = (lo + hi) / 2;
    if (hi - lo < least) { lo = mid - least / 2; hi = mid + least / 2; } var pad = (hi - lo) * 0.1; lo -= pad; hi += pad; if (t.unit === '%') hi = Math.min(hi, 106);
    if (lo < 0 && t.id !== 'step') lo = 0;
    var y = function (v) { return (v - lo) / (hi - lo) * 100; }, n = W.length, x = function (i) { return n === 1 ? 50 : 2 + i / (n - 1) * 96; };
    var norms = S.filter(function (s) { return B.has(s.norm); }), one = norms.length && Math.max.apply(null, norms.map(function (s) { return s.norm; })) - Math.min.apply(null, norms.map(function (s) { return s.norm; })) <= 2;
    var lines = !norms.length ? [] : one ? [{ v: (norms.filter(function (s) { return s.hit; })[0] || { norm: B.mean(norms.map(function (s) { return s.norm; })) }).norm, name: '' }] : norms.map(function (s) { return { v: s.norm, name: s.name + ' ' }; });
    var word = U.normWord(p).toLowerCase();
    var plot = '<div class="tr-plot">' + ticks(lo, hi).map(function (v) { return '<span class="tr-grid" style="bottom:' + y(v) + '%"></span><span class="tr-y" style="bottom:' + y(v) + '%">' + F.num(v, { dp: v % 1 ? 1 : 0 }) + '</span>'; }).join('') +
      lines.map(function (l) { return '<span class="tr-norm" style="bottom:' + y(l.v) + '%"></span>'; }).join('') +
      '<svg class="tr-lines" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">' + S.slice().reverse().map(function (s) {
        var run = [], out = ''; s.v.concat([null]).forEach(function (v, i) { if (B.has(v)) run.push(x(i) + ',' + (100 - y(v))); else { if (run.length > 1) out += '<polyline class="' + s.cls + '" points="' + run.join(' ') + '"/>'; run = []; } }); return out; }).join('') + '</svg>' +
      S.slice().reverse().map(function (s) { var v = s.v[n - 1]; return B.has(v) ? '<span class="tr-dot ' + s.cls + (s.hit && !s.hit.better ? ' out' : '') + '" style="left:' + x(n - 1) + '%;bottom:' + y(v) + '%"></span>' : ''; }).join('') +
      W.map(function (w, i) { var tip = weekWord(w.i) + ' · ' + S.map(function (s) { return (two ? s.name + ' ' : '') + f(s.v[i], t.unit, t.dp); }).join(' · ') + (w.stage ? ' · ' + w.stage : ''), half = n > 1 ? 48 / (n - 1) : 50; return '<span class="tr-hit" tabindex="0" style="left:' + (x(i) - half) + '%;width:' + half * 2 + '%" data-tip="' + esc(tip) + '" aria-label="' + esc(tip) + '"></span>'; }).join('') + '</div>' +
      '<div class="tr-x"><span>' + weekWord(W[0].i) + '</span><span>This week</span></div>';
    var head = '<div class="tr-head"><div><span class="row-title">' + t.label + '</span><span class="row-sub">' + (lines.length ? '<i class="tr-nkey"></i>' + U.normWord(p) + ' ' + lines.map(function (l) { return l.name.toLowerCase() + U.norm(l.v, t.unit, t.dp); }).join(', ') : t.where) + '</span></div>' +
      '<div class="tr-now">' + S.map(function (s) { return '<span>' + (two ? '<i class="tr-key ' + s.cls + '"></i><em>' + s.name + '</em>' : '') + '<b' + (s.hit && !s.hit.better ? ' class="mr-out"' : '') + '>' + (t.id === 'step' ? U.signed(s.now, t.unit, 0) : f(s.now, t.unit, t.dp)) + '</b></span>'; }).join('') + '</div></div>';
    return '<div class="trend">' + head + plot + '</div>';
  }
  return { reps: reps, drillRows: drillRows, matchRows: matchRows, normalRows: normalRows, group: group, sides: sides, pitch: pitch, pitchChips: pitchChips, bands: bands, trend: trend };
})();
