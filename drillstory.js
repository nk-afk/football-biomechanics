/* ============================================================================
   The player of each drill, and the story of one drill, on the Sessions page
   ----------------------------------------------------------------------------
   .video(id)    every drill: the design-system player over its pictures (stillvideo.js, stills.js). A drill in STORY
                 also gets its timeline and key moments
   .mount(host)  starts the player after .video() is on the page. It opens on the first moment, so the picture, the map, the list and the timeline agree from the start
   .setup(id)    how it was set up                                                        (STORY only)
   .effort(id)   live play against stoppages, and the squad against a match               (STORY only)
   .change(id)   every player's average knee inward in this drill: how far it is from their own normal, with the
                 chosen player's figures beside it. .bindKnee(host, drill) makes the choice work   (STORY only)

   Moments are the named reps in data.js, so their numbers always match the player's page.
   ============================================================================ */
window.BioStory = (function () {
  var F = MeridianFormat, B = window.BIO, U = window.BioUI, C = window.BioCharts, val = U.val, has = B.has;
  var P = window.BioStills;
  var STORY = {
    D3: {
      setup: [['ph-timer', 'Played', '3 × 9 min, 2 min rest'], ['ph-rectangle', 'Pitch', '75 × 55 m'], ['ph-users-three', 'Space', '188 m² per player'], ['ph-soccer-ball', 'Ball in play', '66%']],
      blocks: 3,
      tempo: { live: 17.9, coach: 5.5, other: 3.6, liveRate: 112, stoppedRate: 42, stops: 6, longest: 66 },
      moments: [
        { p: 'p17', area: 'cut', key: 'cut_in_knee', title: 'One cut on the left leg, knee 26° inward', text: function (e) { return speeds(e) + ' · ' + e.angle + '° turn'; } },
        { p: 'u01', area: 'cut', key: 'cut_in_knee', title: 'Sharp cut on the way back from injury', text: function (e) { return speeds(e) + ' · ' + e.angle + '° turn, right foot planted'; } },
        { p: 'p13', area: 'decel', key: 'dec_peak', title: 'Hardest stop of the session', text: function (e) { return '23.7 → 6.1 km/h in 0.96 s · −' + val(e.vals.dec_peak, 'm/s²', 1); } },
        { p: 'p05', area: 'cut', key: 'cut_out', title: 'High-intensity cut, quick out of it', text: function (e) { return speeds(e) + ' · ' + e.angle + '° turn'; } }
      ]
    }
  };
  /* Where everyone was at each key moment, for the moment map: metres on the 75 x 55 m pitch of the drill, own team attacking right, its left side at the top.
     The workbook has no positions. The PICTURE of the moment decides: everyone in it was placed against its pitch lines (own team = red bibs), and those it
     does not show stand where they normally would, outside the frame. The goal in it is always the own goal: on its left (u01, p13) the map lies like the
     picture; on its right (p17, p05) the map is drawn turned half round (turn), so the goal is on the same side in both. A new picture needs a new entry here, and the same spot in MOMENTS (data.js), which the
     Movement pitch reads too. own / other: goalkeeper first, then who is in the picture, then who is not · ball · pass: where it came from · way: which way play is moving */
  var SPOTS = {
    p17: { turn: true, from: [39.6, 2.2], out: 6, way: -1, ball: [25.6, 15], pass: [28.4, 14.5], own: [[2.8, 27.5], [32, 31], [28.3, 25], [22, 37], [22, 21], [15.5, 16], [20, 7.6], [42, 45.5], [53, 28], [48, 18.5]], other: [[72, 27.5], [29, 47], [36.8, 27], [33.4, 20.8], [24, 41.5], [17.5, 23.5], [20.8, 12.4], [29.6, 14.4], [44, 6.6], [56, 35.5], [57, 20]] },
    u01: { from: [16.4, 46.6], out: 5.5, way: -1, ball: [11.3, 35.2], pass: [8.3, 23.8], own: [[5, 30.6], [17.6, 49.6], [7.5, 21.6], [12.4, 21.8], [15.5, 10.5], [23, 40], [23.5, 31.6], [37, 44.5], [33.5, 15], [45, 28.5]], other: [[70, 27.5], [14.1, 34.2], [17.6, 30], [18.6, 23.6], [28.6, 41.6], [26.6, 50], [36.5, 27.5], [48, 20], [49, 35.5], [41.5, 8.5], [46, 48]] },
    p13: { at: [25, 50.6], from: [41.5, 50.8], way: -1, ball: [26.4, 47.2], pass: [33.6, 45.8], own: [[2.5, 28.5], [20.4, 37.2], [13, 43.6], [17.8, 19.8], [16, 8], [31, 27], [37, 17.5], [40, 35.5], [42, 7.5], [52, 27.5]], other: [[72, 27.5], [27.7, 44], [32.5, 38.8], [24.6, 34], [13.8, 26.4], [14.4, 22.4], [8.8, 29.5], [13.4, 38.6], [55, 20], [54, 37], [46, 47]] },
    p05: { turn: true, from: [31.4, 3.2], out: 6, way: 1, ball: [34.7, 17.5], pass: [35.3, 24.8], own: [[2.6, 28], [31.8, 17], [24.5, 11.5], [17.5, 32.5], [23, 41.5], [35.5, 26.4], [52, 7.5], [49, 36], [54, 47.5], [61, 28]], other: [[72, 27.5], [19, 18.5], [15.8, 25.3], [29.6, 8.6], [31.5, 33.5], [38.6, 22.6], [37, 40.5], [62, 20], [63, 36], [55, 13.5], [56.5, 42.5]] }
  };
  function speeds(e) { return F.num(e.vals.cut_in, { dp: 1 }) + ' → ' + val(e.vals.cut_out, 'km/h', 1); }
  function momentsOf(id) {
    return STORY[id].moments.map(function (m) {
      var p = B.byId(m.p), e = B.eventsOf(p, m.area).filter(function (x) { return x.star && x.drill.id === id; })[0];
      return Object.assign({ who: p, e: e, at: e.at, time: e.time, image: P.of(m.area, e), line: m.text(e), href: U.repUrl(p.id, m.area, e.i, m.key) }, m);
    });
  }

  function setup(id) { return '<div class="rpt-cond story-setup">' + STORY[id].setup.map(function (s) { return '<span><i class="ph ' + s[0] + '"></i><b>' + s[1] + '</b> ' + s[2] + '</span>'; }).join('') + '</div>'; }

/* o.still: room for a key moment's picture over the player */
  function player(id, o) { var h = window.BioVideo.html({ set: P.reel(id), len: 60, alt: B.DRILL[id].name + ' video' }); return o && o.still ? h.replace('</div></div>', '<img class="st-still" alt="" hidden></div></div>') : h; }
  function mount(host) { window.BioVideo.mount(host); }

  function video(id) {
    if (!STORY[id]) return '<div class="card span-8 story-video">' + player(id) + '</div>';
    var s = STORY[id], d = B.DRILL[id], M = momentsOf(id), pos = function (t) { return (100 * t / d.min).toFixed(2) + '%'; }, blocks = '', k, len = d.min / s.blocks;
    for (k = 0; k < s.blocks; k++) blocks += '<span class="st-block"><em>' + F.clock(k * len * 60) + '</em></span>';
    return '<div class="card span-8 story-video" data-story="' + id + '">' + player(id, { still: true }) +
      '<div class="st-line"><div class="st-blocks">' + blocks + '</div>' + M.map(function (m, i) {
        return '<button class="st-mark' + (i && m.at - M[i - 1].at < d.min * 0.03 ? ' up' : '') + '" type="button" data-moment="' + i + '" style="left:' + pos(m.at) + '" data-tip="' + m.time + ' · ' + m.who.name + ' · ' + m.title + '" aria-label="' + m.time + ', ' + m.who.name + ', ' + m.title + '">' + (i + 1) + '</button>'; }).join('') + '<span class="st-end">' + F.clock(d.min * 60) + '</span></div>' +
      '<div class="st-cap"></div></div>' +
      '<div class="card span-4 st-side"><div class="mm" aria-live="polite"></div><div class="st-list"><span class="eyebrow">Key moments</span>' + M.map(function (m, i) {
        return '<button class="st-row" type="button" data-moment="' + i + '" aria-pressed="false"><span class="st-no">' + (i + 1) + '</span><span class="st-body"><span class="row-title">' + m.title + '</span><span class="row-sub">' + F.join(m.time, m.who.name, m.who.pos) + '</span></span></button>'; }).join('') + '</div></div>';
  }

  /* ---- the moment map: the pitch of the drill from above, at the chosen moment. Own team light, the other team grey, the chosen player blue with the
     moment's number; the blue line is the run into the cut and out of it (a stop ends in a bar), the thin tails show where everyone came from.
     With no moment chosen it shows where all of them happened ---- */
  var W = 75, H = 55;
  function spotOf(m) { var s = SPOTS[m.p], a = [15, 6.5]; return s.at || [m.e.x - a[0], m.e.y - a[1]]; }                  // data.js counts metres on a full pitch; this drill's pitch starts at 15, 6.5
  function n1(v) { return v.toFixed(1); }
  function field() {
    var box = function (x, w, h) { return '<rect x="' + x + '" y="' + (H - h) / 2 + '" width="' + w + '" height="' + h + '"/>'; };
    return '<g class="mm-lines"><rect width="' + W + '" height="' + H + '"/><path d="M' + W / 2 + ' 0V' + H + '"/><circle cx="' + W / 2 + '" cy="' + H / 2 + '" r="7"/>' + box(0, 12, 31) + box(W - 12, 12, 31) + box(0, 4, 15) + box(W - 4, 4, 15) + box(-1.5, 1.5, 6) + box(W, 1.5, 6) + '</g>';
  }
  function badge(m, i, on, turn) { var p = spotOf(m); return '<g class="mm-me' + (on ? ' on' : '') + '" data-moment="' + i + '"><circle class="hit" cx="' + n1(p[0]) + '" cy="' + n1(p[1]) + '" r="4.5"/><circle cx="' + n1(p[0]) + '" cy="' + n1(p[1]) + '" r="2.3"/><text x="' + n1(p[0]) + '" y="' + n1(p[1]) + '"' + (turn ? ' transform="rotate(180 ' + n1(p[0]) + ' ' + n1(p[1]) + ')"' : '') + '>' + (i + 1) + '</text></g>'; }
  function runOf(m, s, p) {                                  // in along the way the player was facing, out along the new line: the same turn as on the Movement pitch
    if (!has(m.e.face)) { var l = Math.hypot(p[0] - s.from[0], p[1] - s.from[1]), u = [(p[0] - s.from[0]) / l, (p[1] - s.from[1]) / l], q = [p[0] + u[0] * 3.1, p[1] + u[1] * 3.1]; return 'M' + s.from.map(n1).join(' ') + 'L' + p.map(n1).join(' ') + 'M' + n1(q[0] - u[1] * 2) + ' ' + n1(q[1] + u[0] * 2) + 'L' + n1(q[0] + u[1] * 2) + ' ' + n1(q[1] - u[0] * 2); }
    var a = m.e.face * Math.PI / 180, b = a + (m.e.dir === 'L' ? -1 : 1) * m.e.angle * Math.PI / 180, e = [p[0] + s.out * Math.cos(b), p[1] + s.out * Math.sin(b)], tip = function (t) { return n1(e[0] - 1.9 * Math.cos(b + t)) + ' ' + n1(e[1] - 1.9 * Math.sin(b + t)); };
    return 'M' + s.from.map(n1).join(' ') + 'Q' + n1(p[0] - 4.5 * Math.cos(a)) + ' ' + n1(p[1] - 4.5 * Math.sin(a)) + ' ' + p.map(n1).join(' ') + 'L' + e.map(n1).join(' ') + 'M' + tip(0.6) + 'L' + e.map(n1).join(' ') + 'L' + tip(-0.6);
  }
  function mapOf(id, i) {
    var M = momentsOf(id), m = has(i) ? M[i] : null, s = m && SPOTS[m.p], p = m && spotOf(m), inner = '', key;
    if (m) {
      var dots = function (L, cls) { return L.map(function (d, k) { var t = k ? 2.2 + (k * 7 % 5) * 0.45 : 0, v = ((k * 3 % 5) - 2) * 0.5; return (t ? '<path class="mm-tail ' + cls + '" d="M' + d.join(' ') + 'l' + n1(-s.way * t) + ' ' + n1(v) + '"/>' : '') + '<circle class="mm-dot ' + cls + '" cx="' + d[0] + '" cy="' + d[1] + '" r="1.25"/>'; }).join(''); };
      inner = '<path class="mm-pass" d="M' + s.pass.join(' ') + 'L' + s.ball.join(' ') + '"/>' + dots(s.other, 'other') + dots(s.own, 'own') + '<path class="mm-run" d="' + runOf(m, s, p) + '"/><circle class="mm-ball" cx="' + s.ball[0] + '" cy="' + s.ball[1] + '" r=".85"/><circle class="mm-ring" cx="' + s.ball[0] + '" cy="' + s.ball[1] + '" r="1.6"/>' + badge(m, i, true, s.turn);
      if (s.turn) inner = '<g transform="rotate(180 ' + W / 2 + ' ' + H / 2 + ')">' + inner + '</g>';
      key = [['me', m.who.name], ['own', 'Own team'], ['other', 'Other team'], ['ball', 'Ball']].map(function (k) { return '<span><i class="' + k[0] + '"></i>' + k[1] + '</span>'; }).join('');
    } else { inner = M.map(function (x, k) { return badge(x, k, false); }).join(''); key = '<span>Choose a moment to see the pitch at that time</span>'; }
    return '<div class="mm-head"><span class="eyebrow">Moment map</span><span class="mm-dir">' + (m ? m.time + ' · ' : '') + (s && s.turn ? '<i class="ph ph-arrow-left" aria-hidden="true"></i> Own team attacks' : 'Own team attacks <i class="ph ph-arrow-right" aria-hidden="true"></i>') + '</span></div>' +
      '<svg class="mm-svg" viewBox="-3 -2 ' + (W + 6) + ' ' + (H + 4) + '" role="img" aria-label="' + (m ? 'The pitch from above at ' + m.time + ': ' + m.who.name + ', both teams and the ball' : 'Where the ' + M.length + ' key moments happened') + '">' + field() + inner + '</svg><div class="mm-key">' + key + '</div>';
  }

  function matchOf(id) {                                     // the squad against its own match reference, per minute
    var G = B.players.filter(function (p) { return p.gps && B.movement(p, id); }), L = G.map(function (p) { return B.movement(p, id); }), min = B.sum(L.map(function (m) { return m.min; }));
    return function (f, ref) { return Math.round(100 * (B.sum(L.map(function (m) { return m[f]; })) / min) / B.mean(B.players.filter(function (p) { return p.gps; }).map(function (p) { return p.data.session[ref]; }))); };
  }
  function effort(id) {
    var t = STORY[id].tempo, pct = matchOf(id), whole = B.mean(B.players.map(function (p) { var m = B.movement(p, id); return m && has(m.distance) ? m.distance / m.min : null; }));
    /* Where the minutes went (the ring), then how much the squad moved in them (the line, 0 to 120). Blue is the ball in play; stoppages are greys */
    var all = t.live + t.coach + t.other, stop = F.num(t.coach + t.other, { dp: 1 }), parts = [['live', 'Ball live', t.live], ['coach', 'Coach stops', t.coach], ['other', 'Other stoppages', t.other]];
    var R = 42, C2 = 2 * Math.PI * R, done = 0, at = function (v) { return (100 * v / 120).toFixed(1) + '%'; };
    var ring = parts.map(function (p) { var len = C2 * p[2] / all, o = '<circle class="' + p[0] + '" cx="50" cy="50" r="' + R + '" stroke-dasharray="' + (len - 0.8).toFixed(2) + ' ' + C2.toFixed(2) + '" stroke-dashoffset="' + (-done).toFixed(2) + '"><title>' + p[1] + ' · ' + Math.round(100 * p[2] / all) + '%</title></circle>'; done += len; return o; }).join('');
    return '<div class="card span-6 lp"><div class="lp-head"><h4 class="po-q">Live play and stoppages</h4><span>' + B.DRILL[id].min + '-minute drill</span></div>' +
        '<div class="lp-time"><div class="lp-ring"><svg viewBox="0 0 100 100" aria-hidden="true">' + ring + '</svg><span><b>' + Math.round(100 * t.live / all) + '%</b>ball live</span></div>' +
        '<div class="lp-keys">' + parts.map(function (p) { return '<div><i class="' + p[0] + '"></i><span>' + p[1] + '</span><b>' + F.num(p[2], { dp: 1 }) + ' min</b></div>'; }).join('') + '<div class="lp-sum"><span>Stopped total · ' + stop + ' min</span></div></div></div>' +
        '<div class="lp-move"><span>Movement rate · m/min</span><div class="lp-track"><span class="run" style="left:' + at(t.stoppedRate) + ';right:' + at(120 - t.liveRate) + '"></span><span class="whole" style="left:' + at(whole) + '"><em>Whole drill · ' + Math.round(whole) + '</em></span>' +
          '<span class="pt stop" style="left:' + at(t.stoppedRate) + '"><em>Stopped · ' + t.stoppedRate + '</em></span><span class="pt live" style="left:' + at(t.liveRate) + '"><em>Live · ' + t.liveRate + '</em></span></div></div>' +
        '<div class="lp-foot"><b>' + t.stops + ' coach stops</b><span>Longest coach stop · ' + t.longest + ' s</span></div></div>' +
      '<div class="card span-6 stack lp-beside"><h4 class="po-q">Against a match, per minute</h4>' +
        C.matchRows([{ label: 'Distance', v: pct('distance', 'refMpm') }, { label: 'High-speed running', v: pct('above', 'refHs') }, { label: 'Accelerations + decelerations', v: pct('ad', 'refAd') }]) +
        '<p class="chart-note">The line is 100%: what the squad does in a match over the same time.</p></div>';
  }

  /* ---- the squad on one measure: how far each player is from their own normal, on the leg furthest from it.
     Inside the band is measurement noise. Choosing a player puts their figures in the panel beside it; it opens on
     whoever is furthest out. The change is the two rounded angles on screen, so the sum in the panel always works ---- */
  var KNEE = 'cut_in_knee', knee = null;
  function kneeRows(id) {
    return B.players.map(function (p) {
      var row = B.rowOf(p, KNEE), best = null;
      ['L', 'R'].forEach(function (g) { var v = B.drillValue(p, B.DEF[KNEE], id, g), n = row.normalFor(g); if (has(v) && has(n) && (!best || Math.abs(v - n) > Math.abs(best.raw))) best = { g: g, v: v, n: n, raw: v - n }; });
      if (best) { best.by = Math.round(best.v) - parseInt(U.norm(best.n, '°', 0), 10); best.out = Math.abs(best.raw) >= B.NOISE; }
      return { p: p, b: best };
    });
  }
  function delta(v) { return v ? U.signed(v, '°', 0) : '0°'; }
  function kneePanel(id, r) {
    var b = r.b, p = r.p, e = window.BioFindings.furthest(p, KNEE, { drill: B.DRILL[id], leg: b.g });
    return '<div class="kn-panel' + (b.out ? ' out' : '') + '"><span class="eyebrow">' + F.join(p.name, U.legWord(b.g) + ' leg') + '</span><div><b class="kn-big">' + delta(b.by) + '</b><span>' + (p.rtp ? 'Change from before the injury' : 'Change from usual') + '</span></div>' +
      '<div class="kn-two"><div><b>' + U.norm(b.n, '°', 0) + '</b><span>' + (p.rtp ? 'Before the injury' : 'Usual') + '</span></div><div><b>' + val(b.v, '°', 0) + '</b><span>Drill average</span></div></div>' +
      '<a class="kn-go" href="' + U.repUrl(p.id, 'cut', e.i, KNEE) + '">View measured cuts <i class="ph ph-arrow-right"></i></a></div>';
  }
  function change(id) {
    var rows = kneeRows(id), N = B.NOISE, seen = rows.filter(function (r) { return r.b; }), gone = rows.filter(function (r) { return !r.b; }), out = seen.filter(function (r) { return r.b.out; });
    var top = Math.max(N + 4, Math.max.apply(null, seen.map(function (r) { return Math.abs(r.b.by); })) + 2), y = function (v) { return 50 + 50 * v / top; }, n = rows.length;
    var pick = seen.filter(function (r) { return r.p.id === knee; })[0] || seen.slice().sort(function (a, b) { return Math.abs(b.b.raw) - Math.abs(a.b.raw); })[0]; knee = pick.p.id;
    var names = function (L) { return L.map(function (r) { return r.p.name; }).join(' and '); };
    var plot = '<span class="kn-band" style="bottom:' + y(-N) + '%;height:' + (y(N) - y(-N)) + '%"></span>' + [top, N, 0, -N, -top].map(function (v) { return '<span class="kn-line' + (v ? '' : ' zero') + '" style="bottom:' + y(v) + '%"><em>' + delta(v) + '</em></span>'; }).join('') +
      rows.map(function (r, i) {
        var b = r.b, x = 'left:' + (100 * i / n) + '%;width:' + (100 / n) + '%'; if (!b) return '<span class="kn-hit none" style="' + x + '"><span class="kn-code">' + r.p.code + '<em>–</em></span></span>';
        var tip = r.p.name + ' · ' + U.legWord(b.g) + ' leg · ' + val(b.v, '°', 0) + ', ' + U.normWord(r.p).toLowerCase() + ' ' + U.norm(b.n, '°', 0) + ' · ' + delta(b.by);
        return '<button type="button" class="kn-hit' + (b.out ? ' out' : '') + (r === pick ? ' on' : '') + '" data-knee="' + r.p.id + '" aria-pressed="' + (r === pick) + '" data-tip="' + tip + '" aria-label="' + tip + '" style="' + x + '"><span class="kn-marks"><span class="kn-stem" style="bottom:' + Math.min(y(0), y(b.by)) + '%;height:' + Math.abs(y(b.by) - y(0)) + '%"></span><span class="kn-dot" style="bottom:' + y(b.by) + '%"></span>' +
          (b.out ? '<b class="kn-num" style="bottom:' + y(b.by) + '%">' + delta(b.by) + '</b>' : '') + '</span><span class="kn-code">' + r.p.code + '</span></button>';
      }).join('');
    return '<div class="card kn"><div class="lp-head"><div><h3 class="po-q">Knee inward at foot plant</h3><span>' + B.DRILL[id].name + ' · Change from what is usual for each player</span></div><span>' + seen.length + ' measured' + (gone.length ? ' · ' + gone.length + ' not measured' : '') + '</span></div>' +
      '<div class="kn-main"><div><span class="kn-key"><i></i>±' + N + '° measurement-noise band</span><div class="kn-plot">' + plot + '</div><p class="kn-say">0° = usual for that player. ' +
        (!out.length ? 'Everyone is inside the shaded band.' : (out.length === 1 ? 'Only ' : '') + names(out) + (out.length === 1 ? ' is' : ' are') + ' beyond the shaded band.') + '</p></div><div id="kneePanel" aria-live="polite">' + kneePanel(id, pick) + '</div></div>' +
      '<p class="chart-note">Each player is shown on the leg furthest from usual. Usual: their own average from 7 to 4 weeks ago; U01: before the injury.' + (gone.length ? ' ' + gone.map(function (r) { return r.p.code; }).join(', ') + ': not measured.' : '') + ' Select a player to see their figures.</p></div>';
  }
  function bindKnee(host, drill) {
    host.addEventListener('click', function (ev) {
      var h = ev.target.closest('[data-knee]'); if (!h) return; knee = h.dataset.knee;
      [].forEach.call(host.querySelectorAll('[data-knee]'), function (x) { var on = x === h; x.classList.toggle('on', on); x.setAttribute('aria-pressed', on); });
      host.querySelector('#kneePanel').innerHTML = kneePanel(drill(), kneeRows(drill()).filter(function (r) { return r.p.id === knee; })[0]);
    });
    return { current: function () { return knee; }, set: function (v) { knee = v || null; } };
  }

  function bind(host) {
    var cur = null;
    function show(i) {
      var box = host.querySelector('[data-story]'); if (!box) return; var id = box.dataset.story, m = i === null ? null : momentsOf(id)[i], img = box.querySelector('.st-still');
      cur = i;
      if (m) { box.querySelector('video').pause(); img.src = m.image; } img.hidden = !m; host.querySelector('.mm').innerHTML = mapOf(id, i);
      box.querySelector('.st-cap').innerHTML = m
        ? '<div><span class="row-title">' + m.title + '</span><span class="row-sub">' + F.join(m.time, m.who.name, m.line) + '</span></div><div class="cluster"><button class="btn sm" type="button" data-whole>Back to the video</button><a class="btn sm primary" href="' + m.href + '">Open ' + m.who.name + '</a></div>'
        : '';
      [].forEach.call(host.querySelectorAll('[data-moment]'), function (b) { var on = m && +b.dataset.moment === i; b.classList.toggle('active', !!on); if (b.classList.contains('st-row')) b.setAttribute('aria-pressed', !!on); });
    }
    host.addEventListener('play', function () { if (cur !== null) show(null); }, true);       // playing leaves a key moment's picture
    host.addEventListener('click', function (e) {
      var b = e.target.closest('[data-moment]');
      if (b) { var i = +b.dataset.moment; show(cur === i && b.classList.contains('st-row') ? null : i); return; }
      if (e.target.closest('[data-whole]')) show(null);
    });
    return { reset: function () { show(0); }, show: show, current: function () { return cur; } };
  }
  return { has: function (id) { return !!STORY[id]; }, matchOf: matchOf, setup: setup, video: video, mount: mount, effort: effort, change: change, bindKnee: bindKnee, bind: bind };
})();
