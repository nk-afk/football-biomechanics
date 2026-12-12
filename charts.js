/* ============================================================================
   Report charts (.rc-*, .bands) · football
   ----------------------------------------------------------------------------
   Every function returns an HTML string, and every chart shows the DRILL: on the
   axis, on the row, or in the tip. Reps carry data-i, so a click plays that rep.

   BioCharts.reps(o)        one dot per rep over the band of the first reps, grouped by drill
   BioCharts.drillRows(o)   one bar per drill (a total, or a peak)
   BioCharts.rangeRows(o)   each measure: first reps, whole session, last reps, players in the same position
   BioCharts.group(o)       each measure: every player in that position as a dot, this player filled
   BioCharts.sides(o)       each measure: left foot planted against right foot planted
   BioCharts.radar(o)       changes of direction: angle turned, left or right, by intensity
   BioCharts.bands(o)       one total split into ordered bands
   ============================================================================ */
window.BioCharts = (function () {
  var U = window.BioUI, B = window.BIO;
  function f(v, u, dp) { return U.val(v, u, dp); }
  function esc(s) { return String(s).replace(/"/g, '&quot;'); }

  /* ---- one dot per rep, in order, with the drills along the axis ------------------ */
  function reps(o) {
    var r = o.row, d = r.def, ev = o.events, vals = r.events, n = vals.length, judge = d.unit === '°';
    var lo = Math.min.apply(null, vals.concat(r.range)), hi = Math.max.apply(null, vals.concat(r.range)), pad = (hi - lo || 1) * 0.15; lo -= pad; hi += pad;
    var pos = function (v) { return (v - lo) / (hi - lo) * 100; }, s = '<div class="rc-points" style="height:' + (o.height || 150) + 'px">' +
      '<span class="bp-band" style="bottom:' + pos(r.range[0]) + '%;height:' + (pos(r.range[1]) - pos(r.range[0])) + '%"></span>' +
      '<span class="bp-edge" style="bottom:' + pos(r.range[1]) + '%">' + f(r.range[1], d.unit, d.dp) + '</span><span class="bp-edge low" style="bottom:' + pos(r.range[0]) + '%">' + f(r.range[0], d.unit, d.dp) + '</span>';
    var axis = '';
    B.drills.forEach(function (dr) {
      var ix = ev.filter(function (e) { return e.drill === dr; }).map(function (e) { return e.i; }); if (!ix.length) return;
      if (ix[0] > 0) s += '<span class="bp-sep" style="left:' + (ix[0] / n * 100) + '%"></span>';
      axis += '<span style="left:' + ((ix[0] + ix[ix.length - 1] + 1) / 2 / n * 100) + '%">' + dr.short + '</span>';
    });
    vals.forEach(function (v, i) {
      var out = judge && U.outside(v, r.range), tip = ev[i].full + ' · ' + ev[i].what.toLowerCase() + ' · ' + f(v, d.unit, d.dp);
      s += '<button type="button" data-i="' + i + '" class="bp-dot' + (out ? ' out' : '') + (i === o.current ? ' current' : '') + '" style="left:' + ((i + 0.5) / n * 100) + '%;bottom:' + pos(v) + '%" data-tip="' + esc(tip) + '" aria-label="' + esc(tip) + '"></button>';
    });
    return s + '</div><div class="bp-axis">' + axis + '</div>';
  }

  /* ---- one bar per drill (design-system .progress-row) ----------------------------- */
  function drillRows(o) {
    var max = Math.max.apply(null, o.rows.map(function (r) { return r.v || 0; })) || 1;
    return '<div class="drill-rows">' + o.rows.map(function (r) {
      return '<div class="progress-row"' + (r.tip ? ' data-tip="' + esc(r.tip) + '"' : '') + '><span class="p-label">' + r.drill.name + '</span><span class="p-val">' + f(r.v, o.unit, o.dp) + (r.sub ? ' <span class="soft">· ' + r.sub + '</span>' : '') + '</span>' +
        '<span class="progress"><span class="p-fill c-blue" style="width:' + (100 * r.v / max).toFixed(1) + '%"></span></span></div>';
    }).join('') + '</div>';
  }

  /* ---- each measure against the first reps ------------------------------------------ */
  function rangeRows(o) {
    return '<div class="rc-rows">' + o.rows.map(function (r) {
      var d = r.def, xs = [r.range[0], r.range[1], r.current, r.late].concat(r.team === null || r.team === undefined ? [] : [r.team]);
      var lo = Math.min.apply(null, xs), hi = Math.max.apply(null, xs), pad = (hi - lo || 1) * 0.2; lo -= pad; hi += pad;
      var pos = function (v) { return ((v - lo) / (hi - lo) * 100).toFixed(1); }, changed = r.why === 'late';
      return '<button class="rc-row" type="button" data-key="' + d.key + '">' +
        '<span class="rc-label">' + d.label + ' <span class="soft">' + d.unit + '</span></span>' +
        '<span class="rangebar rc-bar"><span class="rb-band" style="left:' + pos(r.range[0]) + '%;width:' + (pos(r.range[1]) - pos(r.range[0])) + '%"></span>' +
          (r.team === null || r.team === undefined ? '' : '<span class="rc-team" style="left:' + pos(r.team) + '%" data-tip="' + esc(o.teamLabel + ' ' + f(r.team, d.unit, d.dp)) + '"></span>') +
          '<span class="rb-dot open' + (changed ? ' outside' : '') + '" style="left:' + pos(r.late) + '%" data-tip="Last ' + r.lateN + ' · ' + f(r.late, d.unit, d.dp) + '"></span>' +
          '<span class="rb-dot normal" style="left:' + pos(r.current) + '%" data-tip="Whole session · ' + f(r.current, d.unit, d.dp) + '"></span></span>' +
        '<span class="rc-nums num">' + f(r.current, d.unit, d.dp) + ' <span class="soft">· first ' + f(r.first, d.unit, d.dp) + ' · last ' + f(r.late, d.unit, d.dp) + '</span></span></button>';
    }).join('') + '</div><div class="legend row rc-legend"><span class="legend-item"><span class="rc-key t-stock"></span>Whole session</span><span class="legend-item"><span class="rc-key ring"></span>Last reps</span><span class="legend-item"><span class="rc-key bandkey"></span>Range over the first reps</span><span class="legend-item"><span class="rc-key teamkey"></span>' + o.teamLabel + '</span></div>';
  }

  /* ---- every player in that position today -------------------------------------------- */
  function group(o) {
    return '<div class="rc-rows">' + o.rows.map(function (r) {
      var d = r.def, vs = r.items.map(function (x) { return x.v; }), lo = Math.min.apply(null, vs), hi = Math.max.apply(null, vs), pad = (hi - lo || 1) * 0.15; lo -= pad; hi += pad;
      var pos = function (v) { return ((v - lo) / (hi - lo) * 100).toFixed(1); }, mine = r.items.filter(function (x) { return x.p.id === r.me; })[0], n = r.items.length;
      var rank = r.items.filter(function (x) { return x.v > mine.v; }).length + 1, same = r.items.filter(function (x) { return x.v === mine.v; }).length - 1;
      var place = same === n - 1 ? 'same as the others' : (same ? 'joint ' : '') + (rank === 1 ? 'highest of ' + n : rank + same === n ? 'lowest of ' + n : rank + (rank === 2 ? 'nd' : rank === 3 ? 'rd' : 'th') + ' highest of ' + n);
      return '<button class="rc-row" type="button" data-key="' + d.key + '"><span class="rc-label">' + d.label + ' <span class="soft">' + d.unit + '</span></span><span class="rangebar rc-bar">' +
        r.items.filter(function (x) { return x !== mine; }).map(function (x) { return '<span class="rb-dot open" style="left:' + pos(x.v) + '%" data-tip="' + esc(x.p.name + ' · ' + x.p.pos + ' · ' + f(x.v, d.unit, d.dp)) + '"></span>'; }).join('') +
        '<span class="rb-dot normal me" style="left:' + pos(mine.v) + '%" data-tip="' + esc(mine.p.name + ' · ' + f(mine.v, d.unit, d.dp)) + '"></span></span>' +
        '<span class="rc-nums num">' + f(mine.v, d.unit, d.dp) + ' <span class="soft">· ' + place + '</span></span></button>';
    }).join('') + '</div>';
  }

  /* ---- left foot planted against right foot planted ------------------------------------- */
  function sides(o) {
    return '<div class="rc-rows">' + o.rows.map(function (r) {
      var d = r.def, lo = Math.min(r.L, r.R), hi = Math.max(r.L, r.R), mid = (lo + hi) / 2, span = Math.max(16, hi - lo + 8), pos = function (v) { return ((v - mid) / span * 100 + 50).toFixed(1); };
      var wide = r.why === 'sides' || Math.abs(r.gap) >= 5;
      return '<button class="rc-row" type="button" data-key="' + d.key + '" data-side="1"><span class="rc-label">' + d.label + ' <span class="soft">' + d.unit + '</span></span><span class="rangebar rc-bar side-bar">' +
        '<span class="side-gap" style="left:' + pos(lo) + '%;width:' + (pos(hi) - pos(lo)) + '%"></span>' +
        '<span class="rb-dot normal" style="left:' + pos(r.L) + '%" data-tip="Left foot planted · ' + f(r.L, d.unit, d.dp) + '"></span><span class="rb-dot open" style="left:' + pos(r.R) + '%" data-tip="Right foot planted · ' + f(r.R, d.unit, d.dp) + '"></span></span>' +
        '<span class="rc-nums num">L ' + f(r.L, d.unit, d.dp) + ' · R ' + f(r.R, d.unit, d.dp) + ' <span class="' + (wide ? 'side-wide' : 'soft') + '">· ' + (Math.abs(r.gap) < 0.5 ? 'even' : f(Math.abs(r.gap), d.unit, 0) + ' apart') + '</span></span></button>';
    }).join('') + '</div><div class="legend row rc-legend"><span class="legend-item"><span class="rc-key t-stock"></span>Left foot planted</span><span class="legend-item"><span class="rc-key ring"></span>Right foot planted</span></div>';
  }

  /* ---- changes of direction: straight ahead at the top, further round = sharper cut, further out = harder ---- */
  function radar(o) {
    var W = 360, c = [180, 168], R = 140, s = '<svg class="rc-radar" viewBox="0 0 ' + W + ' 330" role="img" aria-label="' + esc(o.label) + '">';
    [1 / 3, 2 / 3, 1].forEach(function (k, i) { s += '<circle class="rc-ring' + (i < 2 ? ' dash' : '') + '" cx="' + c[0] + '" cy="' + c[1] + '" r="' + (R * k) + '"/>'; });
    var at = function (a, k) { var x = (a - 90) * Math.PI / 180; return [c[0] + R * k * Math.cos(x), c[1] + R * k * Math.sin(x)]; };
    [0, 45, 90, 135, 180, -45, -90, -135].forEach(function (a) { var e = at(a, 1), t = at(a, 1.11); s += '<line class="rc-axis" x1="' + c[0] + '" y1="' + c[1] + '" x2="' + e[0] + '" y2="' + e[1] + '"/><text class="rc-zlabel" x="' + t[0] + '" y="' + (t[1] + 4) + '" text-anchor="middle">' + (a === 0 ? 'Straight on' : Math.abs(a) + '°') + '</text>'; });
    ['Low', 'Medium', 'High'].forEach(function (w, i) { s += '<text class="rc-zlabel ring-k" x="' + (c[0] + 5) + '" y="' + (c[1] + R * (i + 1) / 3 - 5) + '">' + w + '</text>'; });
    s += '<text class="rc-zlabel" x="10" y="20">Left · ' + o.events.filter(function (e) { return e.dir === 'L'; }).length + '</text><text class="rc-zlabel" x="' + (W - 10) + '" y="20" text-anchor="end">Right · ' + o.events.filter(function (e) { return e.dir === 'R'; }).length + '</text>';
    o.events.forEach(function (e) {
      var ring = { low: 0, medium: 1, high: 2 }[e.band], lo = [5, 50, 74][ring], hi = [50, 74, 99][ring], p = at((e.dir === 'L' ? -1 : 1) * e.angle, (ring + 0.15 + 0.7 * (e.score - lo) / (hi - lo)) / 3);
      s += '<circle class="rc-ball cod-' + e.band + '" cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="5" data-i="' + e.i + '" data-area="cut"><title>' + esc(e.full + ' · ' + e.what.toLowerCase() + ' · ' + e.angle + '° ' + (e.dir === 'L' ? 'left' : 'right') + ', in at ' + f(e.vals.cut_in, 'km/h', 1) + ', out at ' + f(e.vals.cut_out, 'km/h', 1)) + '</title></circle>';
    });
    return s + '<circle class="rc-bat" cx="' + c[0] + '" cy="' + c[1] + '" r="4"/></svg>';
  }

  /* ---- band bar: one total split into ordered bands (sequential blue, light → dark) ---------- */
  function bands(o) {
    var total = o.parts.reduce(function (a, p) { return a + p.v; }, 0) || 1;
    return '<div class="bands">' + o.parts.map(function (p, k) {
      return '<span class="band b' + (k + 1) + '" style="width:' + (100 * p.v / total) + '%" data-tip="' + esc(p.label + ' · ' + f(p.v, o.unit, 0) + ' · ' + Math.round(100 * p.v / total) + '%') + '"></span>';
    }).join('') + '</div><div class="bands-legend">' + o.parts.map(function (p, k) {
      return '<span class="bl-item"><i class="band b' + (k + 1) + '"></i><span class="bl-label">' + p.label + (p.sub ? '<em>' + p.sub + '</em>' : '') + '</span><b>' + f(p.v, o.unit, 0) + '</b>' + (p.tag || '') + '</span>';
    }).join('') + '</div>';
  }
  return { reps: reps, drillRows: drillRows, rangeRows: rangeRows, group: group, sides: sides, radar: radar, bands: bands };
})();
