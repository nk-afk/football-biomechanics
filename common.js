/* Shared helpers for the biomechanics pages (player + replay). One copy only. */
window.BioUI = (function () {
  var F = MeridianFormat, B = window.BIO, S = B.session;

  var LEVEL = {
    outside: { badge: 'review', long: 'Changed from normal' },                         // 8° (or 8 points) or more from the player's own normal
    better:  { badge: 'plan',   long: 'Improving' },                                   // the same size of change, in the direction that helps
    rtp:     { badge: 'partial', long: 'Return to play' },                             // compared with before the injury
    normal:  { badge: '',       long: 'Within normal' }
  };
  /* The ONE way to tag a status, on every page. Quiet text (or nothing) when the player is within normal.
     o.quiet: nothing when within normal */
  function tag(level, o) {
    o = o || {};
    return level !== 'normal' ? '<span class="badge ' + LEVEL[level].badge + '">' + LEVEL[level].long + '</span>' : o.quiet ? '' : '<span class="soft">Within normal</span>';
  }
  /* where a status repeats (cards, charts, tabs): a small red dot for outside, nothing otherwise */
  function dot(level) { return level === 'outside' ? '<span class="tab-dot outside" role="img" aria-label="Changed from normal" data-tip="8° or more from the player\'s own normal"></span>' : ''; }
  /* THE DRILL TAG: every metric on every page says which drill it came from, always through this one function */
  function drill(d, o) { o = o || {}; return d ? '<span class="pill outline drill-tag"' + (o.tip === false ? '' : ' data-tip="' + d.name + '"') + '>' + (o.long ? d.name : d.short) + '</span>' : ''; }

  /* Formatting: angles take no space ("29°"), % via pct, the rest via unit */
  function val(v, u, dp) {
    if (v === null || v === undefined || !isFinite(v)) return F.MISSING;
    var o = { dp: dp || 0 };
    if (u === '°') return F.num(v, o) + '°';
    if (u === '%') return F.pct(v, o);
    return F.unit(v, u, o);
  }
  /* a measure's reading, with the signs people expect: braking is negative, a difference always shows its sign */
  function read(d, v) { return !B.has(v) ? F.MISSING : d.key === 'dec_peak' ? '−' + val(v, d.unit, d.dp) : d.key === 'run_step' ? signed(v, d.unit, d.dp) : val(v, d.unit, d.dp); }
  /* a normal, rounded half to even so it reads the same as in the workbook (14.5 → 14, 51.5 → 52) */
  function norm(v, u, dp) { if (!B.has(v)) return F.MISSING; var k = Math.pow(10, dp || 0), x = v * k, f = Math.floor(x); return val((Math.abs(x - f - 0.5) < 1e-9 ? (f % 2 ? f + 1 : f) : Math.round(x)) / k, u, dp); }
  function normWord(p) { return p.rtp ? 'Before injury' : 'Normal'; }
  function signed(v, u, dp) { return (v > 0 ? '+' : v < 0 ? '−' : '±') + val(Math.abs(v), u, dp); }
  function rangeText(r, u, dp) { return F.num(r[0], { dp: dp || 0 }) + '–' + val(r[1], u, dp); }

  function scale(values, pad) {
    var lo = Math.min.apply(null, values), hi = Math.max.apply(null, values), p = (hi - lo || 1) * pad;
    lo -= p; hi += p;
    return function (v) { return Math.max(0, Math.min(100, (v - lo) / (hi - lo) * 100)); };
  }
  function outside(v, range) { return !!range && B.has(v) && (v < range[0] || v > range[1]); }

  function legWord(f) { return f === 'L' ? 'left' : 'right'; }
  /* a left / right pair in one cell, the changed side in red: "23 / 15" */
  function pair(l, r, dp, outL, outR) { var c = function (v, o) { return !B.has(v) ? F.MISSING : o ? '<b class="mr-out">' + F.num(v, { dp: dp || 0 }) + '</b>' : F.num(v, { dp: dp || 0 }); }; return B.has(l) || B.has(r) ? c(l, outL) + ' <span class="soft">/</span> ' + c(r, outR) : F.MISSING; }

  // where the coach came in from: Sessions (default) or Players — kept on every link deeper in
  var FROM = new URLSearchParams(location.search).get('from') === 'players' ? 'players' : 'sessions';
  var FROM_Q = FROM === 'players' ? '&from=players' : '';
  function setNav() {
    if (FROM !== 'players') return;
    var sq = document.getElementById('navSessions'), pl = document.getElementById('navPlayers');
    if (sq) { sq.classList.remove('active'); sq.removeAttribute('aria-current'); }
    if (pl) pl.classList.add('active');
  }
  function playerUrl(id) { return 'player.html?id=' + id + FROM_Q; }
  function repUrl(id, area, i, key) { return playerUrl(id) + '&g=biomech&area=' + area + '&i=' + i + (key ? '&m=' + key : ''); }   // one rep, in the video

  /* Range bar (NEW COMPONENT in app.css): band = normal range, dot = value */
  function rangeBar(value, range, extra, level) {
    var pos = scale((extra || []).filter(B.has).concat(range || [], [value]), 0.15);
    return '<div class="rangebar">' + (!range ? '' : '<span class="rb-band" style="left:' + pos(range[0]) + '%;width:' + (pos(range[1]) - pos(range[0])) + '%"></span>') +
      '<span class="rb-dot ' + (level || 'normal') + '" style="left:' + pos(value) + '%"></span></div>';
  }

  return { LEVEL: LEVEL, tag: tag, dot: dot, drill: drill, val: val, read: read, norm: norm, normWord: normWord, pair: pair, legWord: legWord, signed: signed, rangeText: rangeText, scale: scale, outside: outside,
           playerUrl: playerUrl, repUrl: repUrl, FROM: FROM, FROM_Q: FROM_Q, setNav: setNav, rangeBar: rangeBar };
})();
