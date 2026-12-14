/* ============================================================================
   The video of each drill, and the story of one drill, on the Sessions page
   ----------------------------------------------------------------------------
   .video(id)    every drill: a minute of it in the design-system player. A drill in STORY also gets its
                 timeline and key moments
   .mount(host)  starts the player after .video() is on the page
   .setup(id)    how it was set up                                                        (STORY only)
   .effort(id)   live play against stoppages, and the squad against a match               (STORY only)
   .change(id)   every player's average knee inward in this drill: how far it is from their own normal,
                 not a change over time                                                   (STORY only)
   .bind(host)   picking a moment

   FOOTAGE is sample video of the same kind of drill from another training session, so it never stands for a
   named player or a measured rep: a key moment shows its own still instead of seeking the video.
   Moments are the named reps in data.js, so their numbers always match the player's page.
   ============================================================================ */
window.BioStory = (function () {
  var F = MeridianFormat, B = window.BIO, U = window.BioUI, C = window.BioCharts, val = U.val, has = B.has;
  var FOOTAGE = { D1: 'media/drill-d1', D2: 'media/drill-d2', D3: 'media/drill-d3', D4: 'media/drill-d4' };      // .mp4 and its .jpg poster
  var STORY = {
    D3: {
      setup: [['ph-timer', 'Played', '3 × 9 min, 2 min rest'], ['ph-rectangle', 'Pitch', '75 × 55 m'], ['ph-users-three', 'Space', '188 m² per player'], ['ph-soccer-ball', 'Ball in play', '66%']],
      blocks: 3,
      tempo: { live: 17.9, coach: 5.5, other: 3.6, liveRate: 112, stoppedRate: 42, stops: 6, longest: 66 },
      moments: [
        { p: 'p17', area: 'cut', key: 'cut_in_knee', image: 'clips/p17-cut.jpg', title: 'One cut on the left leg, knee 26° inward', text: function (e) { return speeds(e) + ' · ' + e.angle + '° turn'; } },
        { p: 'u01', area: 'cut', key: 'cut_in_knee', image: 'media/d3-0832.jpg', title: 'Sharp cut on the way back from injury', text: function (e) { return speeds(e) + ' · ' + e.angle + '° turn, right foot planted'; } },
        { p: 'p13', area: 'decel', key: 'dec_peak', image: 'media/d3-0849.jpg', title: 'Hardest stop of the session', text: function (e) { return '23.7 → 6.1 km/h in 0.96 s · −' + val(e.vals.dec_peak, 'm/s²', 1); } },
        { p: 'p05', area: 'cut', key: 'cut_out', image: 'media/d3-2054.jpg', title: 'High-intensity cut, quick out of it', text: function (e) { return speeds(e) + ' · ' + e.angle + '° turn'; } }
      ]
    }
  };
  function speeds(e) { return F.num(e.vals.cut_in, { dp: 1 }) + ' → ' + val(e.vals.cut_out, 'km/h', 1); }
  function momentsOf(id) {
    return STORY[id].moments.map(function (m) {
      var p = B.byId(m.p), e = B.eventsOf(p, m.area).filter(function (x) { return x.star && x.drill.id === id; })[0];
      return Object.assign({ who: p, e: e, at: e.at, time: e.time, line: m.text(e), href: U.repUrl(p.id, m.area, e.i, m.key) }, m);
    });
  }

  function setup(id) { return '<div class="rpt-cond story-setup">' + STORY[id].setup.map(function (s) { return '<span><i class="ph ' + s[0] + '"></i><b>' + s[1] + '</b> ' + s[2] + '</span>'; }).join('') + '</div>'; }

  /* o.still: room for a key moment's picture over the video */
  function player(id, o) {
    return '<div class="clip-player"><div class="cp-stage"><video src="' + FOOTAGE[id] + '.mp4" poster="' + FOOTAGE[id] + '.jpg" preload="metadata" muted playsinline aria-label="' + B.DRILL[id].name + ', sample footage"></video></div>' +
      (o && o.still ? '<img class="st-still" alt="" hidden>' : '') + '</div>';
  }
  var CAPTION = '<div><span class="row-title">Sample footage</span><span class="row-sub">The same kind of drill, from another training session. The numbers are demo data</span></div>';
  function mount(host) { [].forEach.call(host.querySelectorAll('.clip-player'), function (el) { window.MeridianClipPlayer.init(el); }); }

  function video(id) {
    if (!STORY[id]) return '<div class="card span-8 story-video">' + player(id) + '<div class="st-cap">' + CAPTION + '</div></div>';
    var s = STORY[id], d = B.DRILL[id], M = momentsOf(id), pos = function (t) { return (100 * t / d.min).toFixed(2) + '%'; }, blocks = '', k, len = d.min / s.blocks;
    for (k = 0; k < s.blocks; k++) blocks += '<span class="st-block"><em>' + F.clock(k * len * 60) + '</em></span>';
    return '<div class="card span-8 story-video" data-story="' + id + '">' + player(id, { still: true }) +
      '<div class="st-line"><div class="st-blocks">' + blocks + '</div>' + M.map(function (m, i) {
        return '<button class="st-mark" type="button" data-moment="' + i + '" style="left:' + pos(m.at) + '" data-tip="' + m.time + ' · ' + m.who.name + ' · ' + m.title + '" aria-label="' + m.time + ', ' + m.who.name + ', ' + m.title + '"></button>'; }).join('') + '<span class="st-end">' + F.clock(d.min * 60) + '</span></div>' +
      '<div class="st-cap"></div></div>' +
      '<div class="card span-4 stack"><span class="eyebrow">Key moments</span><div class="st-list">' + M.map(function (m, i) {
        return '<button class="st-row" type="button" data-moment="' + i + '" aria-pressed="false"><img src="' + m.image + '" alt="" loading="lazy"><span class="st-body"><span class="row-title">' + m.title + '</span><span class="row-sub">' + F.join(m.time, m.who.name, m.who.pos) + '</span></span></button>'; }).join('') + '</div></div>';
  }

  function matchOf(id) {                                     // the squad against its own match reference, per minute
    var G = B.players.filter(function (p) { return p.gps && B.movement(p, id); }), L = G.map(function (p) { return B.movement(p, id); }), min = B.sum(L.map(function (m) { return m.min; }));
    return function (f, ref) { return Math.round(100 * (B.sum(L.map(function (m) { return m[f]; })) / min) / B.mean(B.players.filter(function (p) { return p.gps; }).map(function (p) { return p.data.session[ref]; }))); };
  }
  function effort(id) {
    var t = STORY[id].tempo, pct = matchOf(id), whole = B.mean(B.players.map(function (p) { var m = B.movement(p, id); return m && has(m.distance) ? m.distance / m.min : null; }));
    var k = function (n, label, sub) { return '<div class="kpi"><div class="kpi-num">' + n + '</div><div class="kpi-label">' + label + '</div><div class="kpi-sub">' + sub + '</div></div>'; };
    return '<div class="card span-6 stack"><span class="eyebrow">Live play and stoppages</span><div class="kpis st-kpis">' + k(t.liveRate, 'm per min, ball live', t.live + ' min') + k(t.stoppedRate, 'm per min, stopped', F.num(t.coach + t.other, { dp: 1 }) + ' min') + k(Math.round(whole), 'm per min, whole drill', B.DRILL[id].min + ' min') + '</div>' +
        C.bands({ unit: 'min', dp: 1, parts: [{ label: 'Ball live', v: t.live }, { label: 'Coach stops', sub: t.stops + ' stops, longest ' + t.longest + ' s', v: t.coach }, { label: 'Other stoppages', v: t.other }].reverse() }) + '</div>' +
      '<div class="card span-6 stack"><span class="eyebrow">Against a match, per minute</span>' +
        C.drillRows({ unit: '%', dp: 0, max: 120, mark: 100, rows: [{ label: 'Distance', v: pct('distance', 'refMpm') }, { label: 'High-speed running, above 19.8 km/h', v: pct('above', 'refHs') }, { label: 'Accelerations and decelerations', v: pct('ad', 'refAd') }] }) +
        '<p class="chart-note">The line is 100%: what the squad does in a match over the same time.</p></div>';
  }

  /* one line per player: the leg furthest from normal. Inside the band is measurement noise */
  function change(id) {
    var KEY = 'cut_in_knee', d = B.DEF[KEY], N = B.NOISE, rows = B.players.map(function (p) {
      var row = B.rowOf(p, KEY), best = null;
      ['L', 'R'].forEach(function (g) { var v = B.drillValue(p, d, id, g), n = row.normalFor(g); if (has(v) && has(n) && (!best || Math.abs(v - n) > Math.abs(best.by))) best = { g: g, v: v, n: n, by: v - n }; });
      return { p: p, b: best };
    });
    var hi = Math.max(N + 4, Math.ceil(Math.max.apply(null, rows.map(function (r) { return r.b ? Math.abs(r.b.by) : 0; }))) + 3), y = function (v) { return 50 + 50 * v / hi; }, n = rows.length, out = rows.filter(function (r) { return r.b && Math.abs(r.b.by) >= N; });
    var plot = '<div class="dv-plot"><span class="dv-band" style="bottom:' + y(-N) + '%;height:' + (y(N) - y(-N)) + '%"></span><span class="dv-zero"></span>' + [N, 0, -N].map(function (v) { return '<span class="tr-y" style="bottom:' + y(v) + '%">' + (v ? U.signed(v, '°', 0) : 'Normal') + '</span>'; }).join('') +
      rows.map(function (r, i) {
        var x = 100 * (i + 0.5) / n, b = r.b, w = 100 / n; if (!b) return '<span class="dv-none" style="left:' + x + '%" data-tip="' + r.p.name + ' · not measured in this drill">–</span>';
        var far = Math.abs(b.by) >= N, e = window.BioFindings.furthest(r.p, KEY, { drill: B.DRILL[id], leg: b.g }), tip = r.p.name + ' · ' + U.legWord(b.g) + ' leg · drill average ' + val(b.v, '°', 0) + ' · ' + U.normWord(r.p).toLowerCase() + ' ' + U.norm(b.n, '°', 0);
        return '<a class="dv-hit' + (far ? ' out' : '') + '" href="' + U.repUrl(r.p.id, 'cut', e.i, KEY) + '" style="left:' + (x - w / 2) + '%;width:' + w + '%" data-tip="' + tip + '" aria-label="' + tip + '"><span class="dv-stem" style="bottom:' + Math.min(y(0), y(b.by)) + '%;height:' + Math.abs(y(b.by) - y(0)) + '%"></span><span class="dv-dot" style="bottom:' + y(b.by) + '%"></span>' + (far ? '<b class="dv-num" style="bottom:' + y(b.by) + '%">' + U.signed(Math.round(b.by), '°', 0) + '</b>' : '') + '</a>';
      }).join('') + '</div><div class="dv-x">' + rows.map(function (r) { return '<span' + (out.indexOf(r) > -1 ? ' class="out"' : '') + '>' + r.p.code + (r.b ? '<em>' + (r.b.g === 'L' ? 'Left' : 'Right') + '</em>' : '') + '</span>'; }).join('') + '</div>';
    return '<div class="sec-head"><h3 class="sec-title">Knee inward at foot plant</h3><span class="soft">' + B.DRILL[id].name + ' · Compared with each player’s own normal</span></div><div class="card stack"><p class="dv-say">' +
      (!out.length ? 'Nobody averaged 8° or more from their own normal.' : out.map(function (r) { return '<b>' + r.p.name + '</b>’s ' + U.legWord(r.b.g) + ' knee averaged ' + val(r.b.v, '°', 0) + ' inward in this drill, against ' + U.norm(r.b.n, '°', 0) + (r.p.rtp ? ' before the injury' : ' normally'); }).join('; ') + '. ' + (out.length === 1 ? 'Everyone else measured is inside the band.' : 'The others are inside the band.')) + '</p>' + plot +
      '<p class="chart-note">Each dot is a player’s average over the cuts measured in this drill, on the leg furthest from normal. Normal is the player’s own average from 7 to 4 weeks ago; for Player U01, before the injury. Inside the band is measurement noise. Select a player to see one of those cuts, which can read higher or lower than the average.</p></div>';
  }

  function bind(host) {
    var cur = null;
    function show(i) {
      var box = host.querySelector('[data-story]'); if (!box) return; var id = box.dataset.story, m = i === null ? null : momentsOf(id)[i], img = box.querySelector('.st-still');
      cur = i;
      if (m) { box.querySelector('video').pause(); img.src = m.image; } img.hidden = !m;
      box.querySelector('.st-cap').innerHTML = m
        ? '<div><span class="row-title">' + m.title + '</span><span class="row-sub">' + F.join(m.time, m.who.name, m.line) + '</span></div><div class="cluster"><button class="btn sm" type="button" data-whole>Back to the video</button><a class="btn sm primary" href="' + m.href + '">Open ' + m.who.name + '</a></div>'
        : CAPTION;
      [].forEach.call(host.querySelectorAll('[data-moment]'), function (b) { var on = m && +b.dataset.moment === i; b.classList.toggle('active', !!on); if (b.classList.contains('st-row')) b.setAttribute('aria-pressed', !!on); });
    }
    host.addEventListener('click', function (e) {
      var b = e.target.closest('[data-moment]');
      if (b) { var i = +b.dataset.moment; show(cur === i && b.classList.contains('st-row') ? null : i); return; }
      if (e.target.closest('[data-whole]')) show(null);
    });
    return { reset: function () { show(null); }, show: show, current: function () { return cur; } };
  }
  return { has: function (id) { return !!STORY[id]; }, matchOf: matchOf, setup: setup, video: video, mount: mount, effort: effort, change: change, bind: bind };
})();
