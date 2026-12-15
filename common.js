/* Shared helpers for the biomechanics pages (player + replay). One copy only. */
window.BioUI = (function () {
  var F = MeridianFormat, B = window.BIO, S = B.session;

  var LEVEL = {
    outside: { badge: 'review', long: 'Changed from usual' },                         // 8° (or 8 points) or more from the player's own normal
    better:  { badge: 'plan',   long: 'Improving' },                                   // the same size of change, in the direction that helps
    rtp:     { badge: 'partial', long: 'Return to play' },                             // compared with before the injury
    normal:  { badge: '',       long: 'As usual' }
  };
  /* The ONE way to tag a status, on every page. Quiet text (or nothing) when the player is within normal.
     o.quiet: nothing when within normal */
  function tag(level, o) {
    o = o || {};
    return level !== 'normal' ? '<span class="badge ' + LEVEL[level].badge + '">' + LEVEL[level].long + '</span>' : o.quiet ? '' : '<span class="soft">As usual</span>';
  }
  /* where a status repeats (cards, charts, tabs): a small red dot for outside, nothing otherwise */
  function dot(level) { return level === 'outside' ? '<span class="tab-dot outside" role="img" aria-label="Changed from usual" data-tip="8° or more from what is usual for the player"></span>' : ''; }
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
  function normWord(p) { return p.rtp ? 'Before injury' : 'Usual'; }
  function signed(v, u, dp) { return (v > 0 ? '+' : v < 0 ? '−' : '±') + val(Math.abs(v), u, dp); }
  function rangeText(r, u, dp) { return F.num(r[0], { dp: dp || 0 }) + '–' + val(r[1], u, dp); }

  function scale(values, pad) {
    var lo = Math.min.apply(null, values), hi = Math.max.apply(null, values), p = (hi - lo || 1) * pad;
    lo -= p; hi += p;
    return function (v) { return Math.max(0, Math.min(100, (v - lo) / (hi - lo) * 100)); };
  }
  function outside(v, range) { return !!range && B.has(v) && (v >= range[1] || (range[0] > 0 && v <= range[0])); }      // the edge counts: 8 degrees is a change

  function legWord(f) { return f === 'L' ? 'left' : 'right'; }
  /* a number shaded by how far it is from the player's normal (angles only). 3° and under stays plain */
  function heatOf(v, n) { var d = B.has(v) && B.has(n) ? Math.abs(v - n) : 0; return d >= B.NOISE ? 3 : d >= 5 ? 2 : d > 3 ? 1 : 0; }
  function heat(v, n, dp) { if (!B.has(v)) return '<span class="heat">' + F.MISSING + '</span>'; var h = heatOf(v, n); return '<span class="heat h' + h + '"' + (h ? ' data-tip="' + signed(Math.round(v - n), '°', 0) + ' from usual, ' + norm(n, '°', 0) + '"' : '') + '>' + F.num(v, { dp: dp || 0 }) + '</span>'; }
  function heatPair(l, r, nl, nr) { return B.has(l) || B.has(r) ? heat(l, nl) + '<span class="soft heat-sep">/</span>' + heat(r, nr) : F.MISSING; }
  /* a left / right pair in one cell, the changed side in red: "23 / 15" */
  function pair(l, r, dp, outL, outR) { var c = function (v, o) { return !B.has(v) ? F.MISSING : o ? '<b class="mr-out">' + F.num(v, { dp: dp || 0 }) + '</b>' : F.num(v, { dp: dp || 0 }); }; return B.has(l) || B.has(r) ? c(l, outL) + ' <span class="soft">/</span> ' + c(r, outR) : F.MISSING; }

  // where the coach came in from: Sessions (default) or Players — kept on every link deeper in
  var FROM = new URLSearchParams(location.search).get('from') === 'players' ? 'players' : 'sessions';
  var FROM_Q = FROM === 'players' ? '&from=players' : '';
  function setNav() {
    if (FROM !== 'players') return;
    var sq = document.getElementById('navSessions'), pl = document.getElementById('navPlayers');
    if (sq) { sq.classList.remove('active'); sq.removeAttribute('aria-current'); sq.querySelector('i').classList.replace('ph-fill', 'ph'); }
    if (pl) { pl.classList.add('active'); pl.querySelector('i').classList.replace('ph', 'ph-fill'); }
  }
  /* ---- Going back to the exact place: a list page saves itself when it is left (address, scroll, filters),
     and the player page's Back, or the browser's own, brings it back as it was. Kept per tab.
     keepPlace(get)    call once on a list page; get() → anything to bring back besides address and scroll
     placeBack()       what was saved, when this load IS a return; else null. Call before the first render
     settle(place)     scroll there, after the first render
     backUrl(fallback) the list page the player was opened from · goingBack() marks the next load as a return  ---- */
  function here() { return (location.pathname.split('/').pop() || 'index.html') + location.search; }
  function store(k, v) { try { if (v === undefined) return JSON.parse(sessionStorage.getItem(k)); if (v === null) sessionStorage.removeItem(k); else sessionStorage.setItem(k, JSON.stringify(v)); } catch (e) { return null; } }
  function keepPlace(get) { window.addEventListener('pagehide', function () { store('bio-place:' + here(), { y: window.scrollY, state: get() }); store('bio-last', here()); }); }
  function placeBack() {
    var nav = performance.getEntriesByType('navigation')[0], back = store('bio-return') || (nav && nav.type === 'back_forward'); store('bio-return', null);
    return back ? store('bio-place:' + here()) : null;
  }
  function settle(place) {
    if (!place) return; var moved = false, go = function () { if (!moved) window.scrollTo({ top: place.y, behavior: 'instant' }); };
    ['wheel', 'touchstart', 'keydown', 'mousedown'].forEach(function (n) { window.addEventListener(n, function () { moved = true; }, { once: true, passive: true }); });
    history.scrollRestoration = 'manual'; go();
    if (document.fonts) document.fonts.ready.then(go);                                  // the page can grow a little once fonts and images are in
    window.addEventListener('load', function () { go(); history.scrollRestoration = 'auto'; });
  }
  function backUrl(fallback) { return store('bio-last') || fallback; }
  function goingBack() { store('bio-return', true); }
  function playerUrl(id) { return 'player.html?id=' + id + FROM_Q; }
  function select(host, value, opts) {                                            // the design system's Select, redrawn only when its list changes
    var key = opts.map(function (o) { return o[0]; }).join(); if (host.dataset.key === key && host.firstChild.dropdown.value === value) return; host.dataset.key = key;
    host.innerHTML = '<div class="dropdown" data-dropdown data-align="right" data-value="' + value + '"><button class="dd-btn wide" type="button"><span class="dd-value"></span><i class="ph ph-caret-down dd-caret"></i></button><div class="dd-menu">' + opts.map(function (o) { return '<button class="dd-opt" type="button" data-value="' + o[0] + '">' + o[1] + '</button>'; }).join('') + '</div></div>';
    window.MeridianDropdown.init(host.firstChild);
  }
  function repUrl(id, area, i, key) { return playerUrl(id) + '&g=biomech&area=' + area + '&i=' + i + (key ? '&m=' + key : ''); }   // one rep, in the video

  /* The whole session on one line: every drill to scale, with the breaks between them. The ONE source for the top of Sessions, a player's All drills
     and each drill page. mine = the drills that were taken part in (the others are greyed out), on = the drill to highlight, said = the words on the right.
     The gaps say "break", since what was done in them is not recorded. Blocks and buttons carry data-drill: the page decides what a click opens */
  function sessionLine(mine, on, said) {
    var all = B.session.elapsed, D = B.drills, end = function (x) { return x.start + x.min; }, pc = function (v) { return (100 * v / all).toFixed(3) + '%'; };
    var line = D.map(function (x, q) {
      var at = 'style="left:' + pc(x.start) + ';width:' + pc(x.min) + '"', txt = '<b>' + (x.id === 'D1' ? x.name : x.short) + '</b><span>' + x.start + '–' + end(x) + '</span>', nx = D[q + 1];
      return (x === on ? '<span class="ds-seg on" aria-current="true" ' + at + '>' + txt + '</span>' : mine.indexOf(x) > -1 ? '<button class="ds-seg" type="button" data-drill="' + x.id + '" aria-label="Open ' + x.name + ', minute ' + x.start + ' to ' + end(x) + '" ' + at + '>' + txt + '</button>' : '<span class="ds-seg off" data-tip="Did not take part" ' + at + '>' + txt + '</span>') +
        (nx ? '<span class="ds-gap" style="left:' + pc(end(x)) + ';width:' + pc(nx.start - end(x)) + '"><i>' + (nx.start - end(x)) + ' min</i></span>' : '');
    }).join('');
    return '<div class="ds-top"><span class="eyebrow">The session, ' + all + ' min</span>' + (said ? '<p>' + said + '</p>' : '') + '</div><div class="ds-line">' + line + '</div>';
  }
  /* the same line as a card of its own, before any drill is chosen */
  function sessionCard(mine, said) {                                    // said: other words on the right, when everyone took part
    var D = B.drills, gaps = D.slice(1).map(function (x, i) { return x.start - D[i].start - D[i].min; }).filter(function (g) { return g > 0; }), missed = D.filter(function (d) { return mine.indexOf(d) < 0; });
    return '<div class="card ds">' + sessionLine(mine, null, missed.length ? 'Not in ' + missed.map(function (d) { return d.name; }).join(' or ') : said || gaps.length + ' breaks, ' + gaps.reduce(function (a, b) { return a + b; }, 0) + ' min in all') + '</div>';
  }

  /* Range bar (NEW COMPONENT in app.css): band = normal range, dot = value */
  function rangeBar(value, range, extra, level) {
    var pos = scale((extra || []).filter(B.has).concat(range || [], [value]), 0.15);
    return '<div class="rangebar">' + (!range ? '' : '<span class="rb-band" style="left:' + pos(range[0]) + '%;width:' + (pos(range[1]) - pos(range[0])) + '%"></span>') +
      '<span class="rb-dot ' + (level || 'normal') + '" style="left:' + pos(value) + '%"></span></div>';
  }

  return { LEVEL: LEVEL, tag: tag, dot: dot, drill: drill, val: val, read: read, heat: heat, heatPair: heatPair, norm: norm, normWord: normWord, pair: pair, legWord: legWord, signed: signed, rangeText: rangeText, scale: scale, outside: outside,
           playerUrl: playerUrl, repUrl: repUrl, select: select, keepPlace: keepPlace, placeBack: placeBack, settle: settle, backUrl: backUrl, goingBack: goingBack, FROM: FROM, FROM_Q: FROM_Q, setNav: setNav, rangeBar: rangeBar, sessionLine: sessionLine, sessionCard: sessionCard };
})();
