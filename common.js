/* Shared helpers for the biomechanics pages (player + replay). One copy only. */
window.BioUI = (function () {
  var F = MeridianFormat, B = window.BIO, S = B.session;

  var LEVEL = {
    outside: { badge: 'review',  long: 'Changed late in the session', short: 'Changed' },     // one session so far: a change against the player's own first reps, not a norm
    watch:   { badge: 'partial', long: 'To watch',                short: 'To watch' },
    normal:  { badge: 'plan',    long: 'Steady',            short: 'Steady' }
  };
  /* The ONE way to tag a status, on every page: red badge only for "changed late in the session",
     a neutral outline for "to watch", quiet text (or nothing) when steady.
     o.short: "Changed" · o.quiet: nothing when steady */
  function tag(level, o) {
    o = o || {};
    return level === 'outside' ? '<span class="badge review">' + (o.short ? 'Changed' : 'Changed late in the session') + '</span>'
         : level === 'watch' ? '<span class="pill outline">To watch</span>'
         : o.quiet ? '' : '<span class="soft">Steady</span>';
  }
  /* where a status repeats (cards, charts, tabs): a small red dot for outside, nothing otherwise */
  function dot(level) { return level === 'outside' ? '<span class="tab-dot outside" role="img" aria-label="Changed late in the session" data-tip="Changed against the first reps today"></span>' : ''; }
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
  function signed(v, u, dp) { return (v > 0 ? '+' : v < 0 ? '−' : '±') + val(Math.abs(v), u, dp); }
  function rangeText(r, u, dp) { return F.num(r[0], { dp: dp || 0 }) + '–' + val(r[1], u, dp); }

  function scale(values, pad) {
    var lo = Math.min.apply(null, values), hi = Math.max.apply(null, values), p = (hi - lo || 1) * pad;
    lo -= p; hi += p;
    return function (v) { return Math.max(0, Math.min(100, (v - lo) / (hi - lo) * 100)); };
  }
  function outside(v, range) { return v < range[0] || v > range[1]; }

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
    var pos = scale((extra || []).concat(range, [value]), 0.15);
    return '<div class="rangebar"><span class="rb-band" style="left:' + pos(range[0]) + '%;width:' + (pos(range[1]) - pos(range[0])) + '%"></span>' +
      '<span class="rb-dot ' + (level || 'normal') + '" style="left:' + pos(value) + '%"></span></div>';
  }

  return { LEVEL: LEVEL, tag: tag, dot: dot, drill: drill, val: val, signed: signed, rangeText: rangeText, scale: scale, outside: outside,
           playerUrl: playerUrl, repUrl: repUrl, FROM: FROM, FROM_Q: FROM_Q, setNav: setNav, rangeBar: rangeBar };
})();
