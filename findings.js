/* ============================================================================
   Sections · football (question → answer → evidence → callouts, as in cricket)
   ----------------------------------------------------------------------------
   Movement & load   movement · load
   Drills            drills (all of them) · drill-D1 … one per drill the player did
   Biomechanics      cut · decel · landing · running · strike · sides (only what was measured)
   Gym               gym
   Over time         return (the player coming back from injury) · time
   RULE: no number without its drill. Totals split by drill, peaks carry the
   drill tag (U.drill), reps carry their drill and what was happening.

   BioFindings.forPlayer(p) → [section] · BioFindings.render(section, ctx) → HTML
   section: { id, group, tab, q, a, level, area, clip:{area,i,key}, clips, coach, limits, body(ctx) }
   ctx: { pl, i, ex (open gym exercise), span (weeks shown), time (the category on Over time) }
   ============================================================================ */
window.BioFindings = (function () {
  var F = MeridianFormat, B = window.BIO, U = window.BioUI, C = window.BioCharts, val = U.val, has = B.has;

  /* ---- small builders ----------------------------------------------------------- */
  function block(title, inner, note, aside) {
    return '<div class="rpt-block"><div class="rpt-bhead"><span class="eyebrow">' + title + '</span>' + (aside || '') + '</div>' + inner + (note ? '<p class="chart-note">' + note + '</p>' : '') + '</div>';
  }
  function table(head, rows, o) {
    o = o || {}; var num = function (i) { return i >= (o.from === undefined ? 1 : o.from); };
    return '<div class="rpt-tablewrap"><table class="dtable compact rpt-table"><thead><tr>' + head.map(function (h, i) { return '<th' + (num(i) ? ' class="num"' : '') + '>' + h + '</th>'; }).join('') + '</tr></thead><tbody>' +
      rows.map(function (r) {
        return '<tr' + (r.cls ? ' class="' + r.cls + '"' : '') + (r.drill ? ' data-drill="' + r.drill + '" tabindex="0"' : '') + (r.key ? ' data-key="' + r.key + '"' : '') + (r.ex ? ' data-ex="' + r.ex + '" tabindex="0"' : '') + '>' + r.cells.map(function (c, i) {
          return '<td class="' + (num(i) ? 'num' : '') + (c && c.cls ? ' ' + c.cls : '') + '">' + (c && c.v !== undefined ? c.v : c === null || c === undefined ? F.MISSING : c) + '</td>'; }).join('') + '</tr>';
      }).join('') + '</tbody></table></div>';
  }
  /* k.drill = where the number happened; k.most = the drill that added the most to a total */
  function kpis(list) {
    return '<div class="kpis rpt-kpis">' + list.filter(Boolean).map(function (k) {
      return '<div class="kpi"><div class="kpi-num' + (k.out ? ' mr-out' : k.good ? ' mr-good' : '') + '">' + k.n + '</div><div class="kpi-label">' + k.label + '</div>' +
        (k.drill ? '<div class="kpi-sub">' + U.drill(k.drill) + '</div>' : k.most ? '<div class="kpi-sub">Most in ' + U.drill(k.most) + '</div>' : k.sub ? '<div class="kpi-sub">' + k.sub + '</div>' : '') + '</div>';
    }).join('') + '</div>';
  }
  function an(t) { t = t.toLowerCase(); return (/^[aeiou]/.test(t) ? 'an ' : 'a ') + t; }
  function low(t) { return t.charAt(0).toLowerCase() + t.slice(1); }
  function n0(v) { return has(v) ? F.num(v) : null; }
  function n1(v) { return has(v) ? F.num(v, { dp: 1 }) : null; }
  function n2(v) { return has(v) ? v.toFixed(2) : null; }
  function pc(v) { return has(v) ? v + '%' : null; }
  function or(v) { return v === null || v === undefined ? F.MISSING : v; }
  function peak(list, k) { var R = list.filter(function (x) { return has(x[k]); }); return R.length ? R.reduce(function (m, x) { return x[k] > m[k] ? x : m; }) : null; }
  function bold(list, k) { var t = peak(list, k); return function (x, s) { return s === null ? null : (x === t && x[k] > 0 ? '<b class="cell-top">' : '<b class="cell-plain">') + s + '</b>'; }; }   // the drill with the most stands out in its column
  function changed(p, key) { return B.changesOf(p).filter(function (c) { return c.key === key; })[0]; }
  function normSub(p, k, u, dp) { var n = B.normalOf(p, k); return has(n) ? (p.rtp ? 'before injury ' : 'usual ') + U.norm(n, u, dp) : null; }

  /* the rep to show for a measure: the named moment if there is one, else the one furthest from normal (or from today's average) */
  function furthest(p, key, o) {
    o = o || {}; var d = B.DEF[key], row = B.rowOf(p, key), best = null, score = -1;
    B.eventsOf(p, d.area).forEach(function (e) {
      var v = e.vals[key]; if (!has(v) || (o.drill && e.drill !== o.drill) || (o.leg && d.sided && e.foot !== o.leg)) return;
      var ref = row.normalFor(e.foot); if (!has(ref)) ref = row.valueFor(e.foot); if (!has(ref)) ref = v;
      var s = Math.abs(v - ref) + (e.star ? 1000 : 0); if (s > score) { score = s; best = e; }
    });
    return best;
  }
  function runRep(p, d) { return B.top(B.eventsOf(p, 'running').filter(function (e) { return !d || e.drill === d; }), 'top_speed'); }
  function stopRep(p, d) { return B.top(B.eventsOf(p, 'decel').filter(function (e) { return !d || e.drill === d; }), 'dec_peak'); }
  function cutRep(p, d) {
    var E = B.eventsOf(p, 'cut').filter(function (e) { return (!d || e.drill === d) && has(e.vals.cut_in); }), by = function (f) { return E.filter(f); };
    var pool = [by(function (e) { return e.star; }), by(function (e) { return e.band === 'high' && e.measured; }), by(function (e) { return e.measured; }), by(function (e) { return e.band === 'high'; }), E].filter(function (l) { return l.length; })[0];
    return pool ? B.top(pool, 'cut_in') : null;
  }
  function cutKey(e) { return has(e.vals.cut_in_knee) ? 'cut_in_knee' : has(e.vals.cut_knee) ? 'cut_knee' : 'cut_in'; }

  /* ---- Movement: what kind, how far round, how fast -------------------------------------------- */
  function movement(p) {
    var m = B.movement(p), by = m.by, run = p.gps ? runRep(p) : null, cuts = B.eventsOf(p, 'cut'), cut = cutRep(p), cp = changed(p, 'plantL'), ch = changed(p, 'hout');
    var a = m.codIn.name + ' had the most changes of direction, ' + B.movement(p, m.codIn.id).cod + ' of ' + m.cod + '. ' +
      (cp ? m.plantL + '% of cuts were planted on the left leg, against ' + U.norm(cp.normal, '%', 0) + (p.rtp ? ' before the injury' : ' usually') + '. ' : '') +
      (ch ? 'Exit speed after high-intensity cuts is up to ' + val(m.hout, 'km/h', 1) + ', from ' + U.norm(ch.normal, 'km/h', 1) + ' usually. ' : '') +
      (run ? 'Top speed was ' + val(m.topSpeed, 'km/h', 1) + ', ' + m.pctPeak + '% of the player’s best.' : '');
    return { id: 'movement', group: 'running', area: 'cut', tab: 'Movement', q: 'How did the player move, and in which drill?', level: cp && !cp.better && !p.rtp ? 'outside' : 'normal', a: a,
      clip: run && !cp && !ch ? { area: 'running', i: run.i, key: 'top_speed' } : { area: 'cut', i: cut.i, key: cutKey(cut) }, clipTitle: run && !cp && !ch ? 'Fastest run · ' + run.what : 'Cut · ' + cut.what,
      page: true, body: function (ctx) { return (p.gps ? speedPart(p, m, by, run) : '') + cutsPart(p, m, by, cuts, cp, ch, ctx); } };
  }

  /* Movement, first part: the fastest run beside its picture, the hardest braking, then both drill by drill. Left out for a player without GPS */
  function part(title, aside, inner) { return '<section class="page-section"><div class="sec-head"><h2 class="sec-title">' + title + '</h2>' + aside + '</div><div class="card mv-card">' + inner + '</div></section>'; }
  function speedPart(p, m, by, run) {
    var bt = bold(by, 'topSpeed'), bd = bold(by, 'maxDecel');
    return part('Running speed and braking', '',
      '<div class="mv-run"><div class="mv-nums"><div><span class="eyebrow">Top speed today</span><div class="mv-big"><b>' + n1(m.topSpeed) + '</b> km/h</div>' +
        '<div class="mv-share"><b>' + m.pctPeak + '%</b> of own best</div><div class="tsp-bar" aria-hidden="true"><i style="width:' + Math.min(100, m.pctPeak) + '%"></i></div><div class="mv-ends"><span>Today</span><span>Own best ' + val(m.peak, 'km/h', 1) + '</span></div></div>' +
        '<div class="mv-brake"><span class="eyebrow">Hardest braking</span><div class="mv-mid"><b>−' + n1(m.maxDecel) + '</b> m/s²</div><span class="row-sub">' + m.maxDecelIn.name + '</span></div></div>' +
      '<div class="mv-clip">' + shot('running', run, 'top_speed', 'Watch the run') + '<div><b>' + run.drill.name + '</b><span class="row-sub">' + run.what + '</span></div></div></div>' +
      '<div class="mv-part"><h3 class="sub-title">By drill</h3>' + table(['Drill', 'Minutes', 'Top speed, km/h', '% of own best', 'Sprints', 'Hardest braking, m/s²', 'Hard stops'], by.map(function (x) {
        return { drill: x.drill.id, cells: [x.drill.name, x.min, bt(x, n1(x.topSpeed)), has(x.topSpeed) ? Math.round(100 * x.topSpeed / m.peak) + '%' : null, x.sprints, bd(x, '−' + n1(x.maxDecel)), x.hard] };
      })) + '<p class="chart-note">A hard stop is −5 m/s² or harder. Bold marks the fastest run and the hardest braking. Select a drill to see everything that happened in it.</p></div>');
  }
  /* a picture that opens the clip of one rep */
  function shot(area, e, key, label) {
    return '<button class="clip-stage mv-shot" type="button" data-watch="' + e.i + '" data-area="' + area + '" data-m="' + key + '" aria-label="' + label + '"><img class="clip-img" src="' + window.BioStills.of(area, e) + '" alt=""><span class="clip-play" aria-hidden="true"></span><span class="clip-dur">' + F.clock(window.BioMoments.actions[area].duration) + '</span></button>';
  }

  /* Movement, second part: changes of direction. What changed from normal leads; then the pitch, the drills, and the cut chosen on the pitch.
     ctx.cut = the chosen cut · ctx.pitch = the drill shown on the pitch */
  function cutsPart(p, m, by, cuts, cp, ch, ctx) {
    var L = m.plantL, nL = B.normalOf(p, 'plantL'), than = p.rtp ? 'before the injury' : 'usual', up = cp ? (cp.by > 0 ? 'L' : 'R') : null;
    nL = has(nL) ? +U.norm(nL, '', 0) : null;                                                   // rounded first, so each leg's sum works and the two legs add up to 100
    var head = up ? 'More cuts planted on the ' + U.legWord(up) + ' leg than ' + than : ch ? (ch.by > 0 ? 'Faster' : 'Slower') + ' out of high-intensity cuts than ' + than : 'Both legs planted about as often as ' + than;
    var leg = function (g, v, n) { return legPanel(g, v, n, than, g === up ? (p.rtp ? 'rtp' : 'out') : ''); };
    return part('Changes of direction', U.tag(cp && !cp.better && !p.rtp ? 'outside' : 'normal', { quiet: true }) + '<span id="mvTurns"></span>',
      '<p class="mv-say">' + head + '</p>' +
      (has(L) ? '<div class="lg-two">' + leg('L', L, nL) + leg('R', 100 - L, nL === null ? null : 100 - nL) + '</div>' : '') +
      '<div class="mv-part">' + kpis([{ n: m.cod, label: 'Changes of direction', sub: B.movement(p, m.codIn.id).cod + ' in ' + m.codIn.name }, { n: m.hi, label: 'High-intensity cuts', sub: 'out of ' + m.cod + ' cuts' },
            has(m.hout) && { n: n1(m.hout), label: 'Exit speed after high-intensity cuts', good: ch && ch.better, sub: F.join('km/h', normSub(p, 'hout', '', 1)) }]) +
        '<p class="chart-note">The planted leg is the one the player pushes off from to turn.</p></div>' +
      '<div class="mv-part"><h3 class="sub-title">Where cuts happened</h3><div id="mvChips">' + chipsOf(p, ctx) + '</div><div class="mv-where"><div id="mvPitch">' + pitchOf(p, ctx) + '</div>' + cutsByDrill(p, m, by, up) + '</div>' +
        '<p class="chart-note">A cut is a turn of 45° or more, started at 14.4 km/h or faster.</p></div>' +
      '<div class="mv-part" id="mvCut" aria-live="polite">' + cutOf(p, ctx) + '</div>');
  }
  /* one leg's share of the cuts: the sole of a boot, the share, what is usual for the player and the gap. tone: 'out' red, 'rtp' orange, nothing = grey */
  function legPanel(g, v, n, than, tone) {
    var d = n === null ? null : v - n, studs = [[22, 22], [39, 23], [16, 41], [33, 43], [46, 40], [28, 60], [23, 104], [38, 104], [24, 122], [37, 122]];
    return '<div class="lg' + (tone ? ' ' + tone : '') + '"><svg class="lg-foot' + (g === 'R' ? ' right' : '') + '" viewBox="0 0 60 140" aria-hidden="true"><path d="M33 3C46 3 55 14 55 31C55 45 51 54 47 64C43 74 42 82 44 94C46 107 48 121 42 130C37 138 23 138 18 130C12 121 13 108 13 96C13 82 10 72 7 60C3 46 4 30 10 18C15 8 23 3 33 3Z"/>' +
      studs.map(function (c) { return '<circle cx="' + c[0] + '" cy="' + c[1] + '" r="3.4"/>'; }).join('') + '</svg>' +
      '<div><span class="lg-name">' + (g === 'L' ? 'Left' : 'Right') + ' leg</span><b class="lg-num">' + v + '%</b>' + (d === null ? '' : '<span class="lg-row"><span class="lg-norm">' + (than === 'usual' ? 'Usual ' : 'Before the injury ') + n + '%</span><span class="lg-gap">' +
        (d ? (d > 0 ? '+' : '−') + Math.abs(d) + ' percentage point' + (Math.abs(d) === 1 ? '' : 's') : 'No change') + '</span></span>') + '</div></div>';
  }
  function pickedCut(p, ctx) { return B.eventsOf(p, 'cut')[ctx.cut] || cutRep(p) || B.eventsOf(p, 'cut')[0]; }
  function legsByDrill(p, by) {
    var E = B.eventsOf(p, 'cut'), n = function (x, g) { return E.filter(function (e) { return e.drill === x.drill && e.foot === g; }).length; };
    return by.filter(function (x) { return x.cod; }).map(function (x) { return { x: x, L: n(x, 'L'), R: n(x, 'R') }; });
  }
  /* the fewest drills that hold three quarters of one leg's cuts; null when that takes all of them */
  function legFrom(R, g) {
    var all = R.reduce(function (t, r) { return t + r[g]; }, 0), got = 0, picks = R.slice().sort(function (a, b) { return b[g] - a[g]; }).filter(function (r) { if (got >= 0.75 * all) return false; got += r[g]; return true; });
    return picks.length < R.length ? { got: got, all: all, drills: picks.map(function (r) { return r.x.drill; }), names: R.filter(function (r) { return picks.indexOf(r) > -1; }).map(function (r) { return r.x.drill.short; }).join(', ').replace(/, ([^,]*)$/, ' and $1') } : null;
  }
  /* the drills side by side: each bar is its cuts, split by the leg planted. up = the leg used more than usual ('L', 'R' or null): the takeaway
     then names the drills most of them came in (legFrom). Greys only: what is usual per drill is not known */
  function cutsByDrill(p, m, by, up) {
    var R = legsByDrill(p, by), top = peak(by, 'cod'), max = top.cod, most = R.filter(function (r) { return r.x.cod === max; }).map(function (r) { return r.x.drill.short; }), from = up && legFrom(R, up),
        say = from ? from.got + ' of the ' + from.all + ' ' + U.legWord(up) + '-leg cuts came in ' + from.names + '.' : most.join(' and ') + ' had the most cuts, ' + max + (most.length > 1 ? ' each, of ' : ' of ') + m.cod + '.';
    return '<div class="cb"><div class="rf-title"><b>Compare all drills</b><span class="cb-key"><span><i class="l"></i>Left leg</span><span><i></i>Right leg</span></span></div>' +
      '<div class="cb-grid"><div class="cb-head"><span>Drill</span><span></span><span>Cuts</span><span>High intensity</span><span>In → out, km/h</span></div>' + R.map(function (r) {
        var x = r.x;
        return '<button class="cb-row" type="button" data-drill="' + x.drill.id + '"><span class="cb-name' + (x.cod === max ? ' top' : '') + '">' + x.drill.short + '</span><span class="cb-bar" aria-hidden="true"><i class="l" style="width:' + (100 * r.L / max).toFixed(1) + '%"></i><i style="width:' + (100 * r.R / max).toFixed(1) + '%"></i></span><b>' + x.cod + '</b><span class="cb-n">' + x.hi + '</span>' +
          '<span class="cb-n">' + (has(x.cin) ? n1(x.cin) + ' → ' + or(n1(x.cout)) : F.MISSING) + '</span><span class="cb-sub">' + or(pc(x.plantL)) + ' on the left leg</span></button>';
      }).join('') + '</div><p class="ld-foot"><b>' + say + '</b> In and out are the average speeds into and out of the cuts. Select a drill to open it.</p></div>';
  }
  function chipsOf(p, ctx) { return C.pitchChips({ events: B.eventsOf(p, 'cut'), drill: ctx.pitch }); }
  function pitchOf(p, ctx) { return C.pitch({ events: B.eventsOf(p, 'cut'), label: 'Where on the pitch the changes of direction happened', drill: ctx.pitch, picked: pickedCut(p, ctx).i }); }
  function cutOf(p, ctx) {
    var e = pickedCut(p, ctx), key = cutKey(e), fact = function (k, v) { return '<div class="pf-fact"><dt>' + k + '</dt><dd>' + v + '</dd></div>'; };
    return '<div class="mv-cut"><div class="mv-cut-what"><span class="eyebrow">Selected cut</span><b class="mv-name">' + e.what + '</b><span class="row-sub">' + F.join(e.drill.name, e.time + ' into the drill') + '</span>' +
        (e.measured ? '<a class="btn sm" href="' + U.repUrl(p.id, 'cut', e.i, key) + '&angles=1">See the angles</a>' : '') + '</div>' +
      '<dl class="pf-facts">' + fact('Speed in', val(e.vals.cut_in, 'km/h', 1)) + fact('Speed out', val(e.vals.cut_out, 'km/h', 1)) + fact('Turn', e.angle + '° to the ' + U.legWord(e.dir)) + fact('Planted leg', e.foot === 'L' ? 'Left' : 'Right') + '</dl>' +
      shot('cut', e, key, 'Watch the cut') + '</div>';
  }

  /* ---- Load: how much -------------------------------------------------------------------------- */
  function load(p) {
    var m = B.movement(p), by = m.by, g = m.match;
    return { id: 'load', group: 'running', area: 'running', tab: 'Load', q: 'How much work was it, and which drill cost the most?', level: 'normal',
      a: m.distanceIn.name + ' carried the most distance, ' + Math.round(100 * peak(by, 'distance').distance / m.distance) + '% of the session, and ' + (m.aboveIn === m.distanceIn ? '' : m.aboveIn.name + ' ') + 'the most high-speed running. Minute for minute, ' + m.adMinIn.name + ' had the most accelerations and decelerations.' +
        (g && has(g.mpm) ? ' The two game drills ran at ' + g.mpm + '% of match pace.' : ''),
      page: true, body: function () { return workPart(p, m, by) + fromPart(m, by) + matchPart(p, m, by, g) + allPart(by); } };
  }

  /* Load, card by card, each number beside the player's normal where there is one. No status colour: no limit for load has been agreed.
     Bars: blue = the drill with the most, or fast running; grey = the rest. Amber stays with the match line */
  function bars(rows) {                                                                        // [{ label, v, text, sub, top, of }] · of = the number a full bar stands for
    var max = Math.max.apply(null, rows.map(function (r) { return r.of || r.v || 0; })) || 1;
    return '<div class="ld-bars">' + rows.map(function (r) {
      return '<div class="ld-bar' + (r.top ? ' top' : '') + '"><span class="ld-k">' + r.label + (r.sub ? ' <span class="soft">' + r.sub + '</span>' : '') + '</span><span class="ld-track" aria-hidden="true"><i style="width:' + (100 * (r.v || 0) / max).toFixed(1) + '%"></i></span><b class="ld-v">' + or(r.text) + '</b></div>';
    }).join('') + '</div>';
  }
  function byDrill(by, k, text, sub) { var t = peak(by, k); return bars(by.map(function (x) { return { label: x.drill.name, sub: sub && sub(x), v: x[k], text: text(x[k]), top: x === t && x[k] > 0 }; })); }
  function ldCard(title, unit, inner, foot) { return '<div class="card ld-card"><div class="ld-head"><h3 class="sub-title">' + title + '</h3>' + (unit ? '<span class="soft">' + unit + '</span>' : '') + '</div>' + inner + (foot ? '<p class="ld-foot">' + foot + '</p>' : '') + '</div>'; }
  function pairOf(title, a, b) { return '<section class="page-section"><div class="sec-head"><h2 class="sec-title">' + title + '</h2></div><div class="ld-two">' + a + b + '</div></section>'; }
  function share(by, k, total) { return Math.round(100 * peak(by, k)[k] / total) + '%'; }

  function workPart(p, m, by) {
    var b = m.bands, nd = normSub(p, 'dist', 'm', 0), nh = normSub(p, 'hs', 'm', 0);
    return part('Session workload', '', '<div class="ld-work"><div><span class="eyebrow">Total distance</span><div class="mv-big"><b>' + n0(m.distance) + '</b> m</div>' +
        '<p class="row-sub ld-norm">' + F.join(nd && nd.charAt(0).toUpperCase() + nd.slice(1), share(by, 'distance', m.distance) + ' covered in ' + m.distanceIn.name) + '</p>' +
        '<div class="ld-facts"><span><b>' + m.min + '</b> min in drills</span><span><b>' + m.avgMpm + '</b> m per min</span></div></div>' +
      '<div><h3 class="sub-title">Distance by running speed</h3>' + bars([{ label: 'Under 19.8 km/h', v: b[0] }, { label: 'High speed', sub: '19.8–25.2 km/h', v: b[1], top: true }, { label: 'Sprint', sub: '25.2 km/h and over', v: b[2], top: true }].map(function (r) { r.of = m.distance; r.text = n0(r.v) + ' m'; return r; })) +
        '<p class="ld-foot">' + n0(m.above) + ' m above 19.8 km/h' + (nh ? ', ' + nh : '') + '.</p></div></div>');
  }
  function fromPart(m, by) {
    var t = peak(by, 'above'), s = m.sprintsIn && peak(by, 'sprints').sprints;
    var sprints = !m.sprints ? 'No sprints in the session.' : m.sprints === 1 ? '1 sprint in the session, in ' + m.sprintsIn.name + '.' : m.sprints + ' sprints in the session, ' + (s === m.sprints ? 'all' : s) + ' in ' + m.sprintsIn.name + '.';
    return pairOf('Where the work came from',
      ldCard('High-speed running by drill', 'm above 19.8 km/h', byDrill(by, 'above', n0), (m.above ? t.drill.name + ' had ' + n0(t.above) + ' of the ' + n0(m.above) + ' m. ' : '') + sprints),
      ldCard('Pace by drill', 'm per min', byDrill(by, 'mpm', n0, function (x) { return x.min + ' min'; }), m.mpmIn.name + ' was the highest. The session average was ' + m.avgMpm + '.'));
  }
  /* what the match comparison says, short of it first */
  function matchSay(rows) {
    var name = function (r, i) { return i ? low(r.label) : r.label; }, under = rows.filter(function (r) { return r.v < 100; }), over = rows.filter(function (r) { return r.v >= 100; });
    var list = function (L, f) { return L.map(f).join(', ').replace(/, ([^,]*)$/, ' and $1'); };
    if (!under.length) return 'Every measure reached match rate.';
    return (under.length === 1 ? under[0].label + ' reached only ' + under[0].v + '% of match rate.' : list(under, function (r, i) { return name(r, i) + (i ? ' ' : ' reached ') + r.v + '%'; }) + ' of match rate.') +
      (over.length ? ' ' + list(over, name) + (over.length > 1 || /s$/.test(over[0].label) ? ' were' : ' was') + ' at or above it.' : '');
  }
  function matchPart(p, m, by, g) {
    var rows = g ? [{ label: 'Distance', v: g.mpm }, { label: 'High-speed running', v: g.hs }, { label: 'Accelerations + decelerations', v: g.ad }].filter(function (r) { return has(r.v); }) : [], na = normSub(p, 'ad', '', 0);
    var games = by.filter(function (x) { return x.drill.id === 'D2' || x.drill.id === 'D3'; }).map(function (x) { return x.drill.short; }).join(' and ');
    var efforts = ldCard('Accelerations and decelerations', 'beyond 3 m/s²', '<div class="ld-facts"><span><b>' + m.accels + '</b> accelerations</span><span><b>' + m.decels + '</b> decelerations</span></div>' +
      '<div class="ld-inline"><span class="eyebrow">Both together, per minute</span>' + byDrill(by, 'adMin', n2) + '</div>', (m.accels + m.decels) + ' in all' + (na ? ', ' + na : '') + '.');
    return rows.length ? pairOf('Intensity and match context', ldCard('Against a match', games + ', per minute', '<div class="match-card flush">' + C.matchRows(rows) + '</div>', '<b>' + matchSay(rows) + '</b> 100% is this player’s match reference.'), efforts) : pairOf('Intensity', efforts, '');
  }
  function allPart(by) {
    var bd = bold(by, 'distance'), bm = bold(by, 'mpm'), ba = bold(by, 'above'), bs = bold(by, 'sprint'), bx = bold(by, 'adMin');
    return '<details class="card ld-all page-section"><summary><span><b class="sub-title">Full drill breakdown</b><span class="row-sub">Minutes, distance, speed bands, sprints and effort counts, ' + by.length + (by.length === 1 ? ' drill' : ' drills') + '</span></span><i class="ph ph-caret-down" aria-hidden="true"></i></summary>' +
      table(['Drill', 'Minutes', 'Distance, m', 'm per min', 'Above 19.8 km/h, m', 'Sprint, m', 'Sprints', 'Acc', 'Dec', 'Acc + dec per min'], by.map(function (x) {
        return { drill: x.drill.id, cells: [x.drill.name, x.min, bd(x, n0(x.distance)), bm(x, x.mpm), ba(x, n0(x.above)), bs(x, n0(x.sprint)), x.sprints, x.accels, x.decels, bx(x, n2(x.adMin))] }; })) +
      '<p class="chart-note">Bold marks the highest for distance, m per min, high-speed running, sprint distance and efforts per minute. Acc and dec are accelerations and decelerations beyond 3 m/s². Select a drill to see everything that happened in it.</p></details>';
  }

  /* ---- Drills: all of them, then one at a time ------------------------------------------ */
  function allDrills(p) {
    var m = B.movement(p), by = m.by, missed = B.drills.filter(function (d) { return B.drillsOf(p).indexOf(d) < 0; });
    return { id: 'drills', group: 'drills', area: 'running', tab: 'All drills', q: 'What did the player do, and what did each drill ask for?', level: 'normal',
      a: by.length + ' drills, ' + m.min + ' minutes. ' + (p.gps ? m.distanceIn.name + ' was the biggest block of work and ' + m.mpmIn.name + ' was the fastest, at ' + m.mpm + ' m per minute.' : 'Video only, so there are no distances or speeds from GPS.') + (missed.length ? ' Not in ' + missed.map(function (d) { return low(d.name); }).join(' or ') + '.' : ''),
      page: true, body: function () { return '<div class="dr-page">' + U.sessionCard(B.drillsOf(p)) + notesOf(p) + drillList(p, m, by, missed) + drillTables(p, by) + '</div>'; } };
  }
  /* What needs a coach's attention, and in which drill: { drill, tone, key, leg, v, n, title, text, i (the rep to open), reps }, or null. The ONE source for
     All drills, the drill's own page, the red marks in the tables and the moments to watch, so they always agree.
     First an angle 8° or more from what is usual, in the drill where it moved most; else the drill where the leg used more than usual did most of its cuts */
  var ATT = {};
  function attention(p) {
    if (ATT[p.id] !== undefined) return ATT[p.id];
    var by = B.movement(p).by, best = null, cp = changed(p, 'plantL'), g = cp && (cp.by > 0 ? 'L' : 'R'), from = g && legFrom(legsByDrill(p, by), g), tone = p.rtp ? 'rtp' : 'out', word = p.rtp ? 'before the injury' : 'usual';
    if (B.statusOf(p) !== 'normal') ['cut', 'decel', 'landing', 'running', 'strike'].forEach(function (ar) { B.profile(p, ar).filter(function (r) { return r.level === 'outside'; }).forEach(function (r) { r.by.forEach(function (x) { (r.def.sided ? ['L', 'R'] : [null]).forEach(function (leg) {
      var v = leg ? x[leg] : x.v, n = r.normalFor(leg), d = has(v) && has(n) ? Math.abs(v - n) : 0; if (d >= B.NOISE && (!best || d > best.d)) best = { d: d, v: v, n: n, leg: leg, def: r.def, drill: x.drill };
    }); }); }); });
    if (best) {
      var k = best.def.key, knee = k === 'cut_in_knee', A = B.areas[best.def.area], reps = B.eventsOf(p, best.def.area).filter(function (e) { return e.drill === best.drill && has(e.vals[k]) && (!best.leg || e.foot === best.leg); }), off = reps.filter(function (e) { return Math.abs(e.vals[k] - best.n) >= B.NOISE; });
      var what = knee ? U.legWord(best.leg) + ' knee' : low(best.def.label.replace(/, (left|right)$/, '')) + (best.leg ? ', ' + U.legWord(best.leg) + ' leg' : '');
      return (ATT[p.id] = { drill: best.drill, tone: tone, area: best.def.area, key: k, leg: best.leg, what: what, unit: knee ? ' inward' : '', i: furthest(p, k, { drill: best.drill, leg: best.leg }).i, reps: off,
        title: knee ? 'The left knee came further inward than usual'.replace('left', U.legWord(best.leg)) : cap(what) + ' moved from what is usual', n: val(best.v, '°', 0), text: (knee ? 'inward at foot plant, ' : '') + word + ' ' + U.norm(best.n, '°', 0),
        short: cap(what) + ' ' + val(best.v, '°', 0) + (knee ? ' inward' : '') + ', ' + word + ' ' + U.norm(best.n, '°', 0),
        count: (off.length === reps.length ? (off.length === 1 ? 'The one ' : 'All ' + off.length + ' ') : off.length + ' of the ' + reps.length + ' ') + (best.leg ? U.legWord(best.leg) + '-leg ' : '') + (reps.length === 1 ? A.event : A.events) + ' measured here ' + (off.length === 1 ? 'was' : 'were') + ' 8° or more from ' + word + '.' });
    }
    if (from) {
      var share = g === 'L' ? m0(p).plantL : 100 - m0(p).plantL, was = U.norm(g === 'L' ? cp.normal : 100 - cp.normal, '%', 0), rep = B.eventsOf(p, 'cut').filter(function (e) { return e.drill === from.drills[0] && e.foot === g && e.measured; }).sort(function (a, b) { return (b.star ? 1 : 0) - (a.star ? 1 : 0); })[0];
      return (ATT[p.id] = { drill: from.drills[0], tone: tone, area: 'cut', key: null, leg: g, i: rep ? rep.i : null, reps: [], title: 'The ' + U.legWord(g) + ' leg took most of the cuts', n: from.got + ' of ' + from.all, text: U.legWord(g) + '-leg cuts came in ' + from.names,
        short: from.got + ' of ' + from.all + ' ' + U.legWord(g) + '-leg cuts', count: 'That leg took ' + share + '% of all cuts in the session, against ' + was + (p.rtp ? ' before the injury.' : ' usually.') });
    }
    return (ATT[p.id] = null);
  }
  function m0(p) { return B.movement(p); }
  function cap(t) { return t.charAt(0).toUpperCase() + t.slice(1); }
  /* What a drill was highest in, the same numbers that are blue on All drills: { drill, head, n, text, sub }. Without d, All drills: the most accelerations and
     decelerations per minute. A drill that led nothing has none */
  function highlight(p, d) {
    var m = B.movement(p), x = B.movement(p, (d || m.adMinIn || {}).id), is = function (k) { return m[k] && (!d || m[k] === d); }, N = function (head, n, text, sub) { return { drill: x.drill, head: x.drill.name + ' ' + head, n: n, text: text, sub: sub }; };
    if (is('adMinIn')) return N('had the most accelerations and decelerations per minute', n1(m.adMin), 'per minute, session average ' + n1(m.avgAdMin), (x.accels + x.decels) + ' in ' + x.min + ' minutes: ' + x.accels + ' accelerations and ' + x.decels + ' decelerations');
    if (!d) return null;
    if (is('mpmIn')) return N('had the highest pace', n0(m.mpm), 'm per min, session average ' + m.avgMpm, n0(x.distance) + ' m in ' + x.min + ' minutes');
    if (is('topSpeedIn')) { var r = runRep(p, d); return N('had the highest top speed', n1(m.topSpeed), 'km/h, own best ' + n1(m.peak), r.what + ', ' + r.time + ' into the drill'); }
    if (is('aboveIn')) return N('had the most high-speed running', n0(x.above), 'm above 19.8 km/h, of ' + n0(m.above) + ' m in the session', n0(x.sprint) + ' m of it at sprint speed');
    if (is('codIn') && p.gps) return N('had the most cuts', x.cod, 'of ' + m.cod + ' in the session', x.hi + ' at high intensity');
    if (is('landsIn')) return N('is where the landings came', x.lands, 'hurdle hops, the only landings in the session');
    return null;
  }
  /* The two notes. Drill highlight = the drill itself: what it was highest in. Needs attention = the player: what moved, when, and the
     Biomechanics picture of it. d = one drill's own page (only the notes about that drill); without it, All drills */
  function notesOf(p, d, brief) {
    var at = attention(p), hi = highlight(p, d), low8 = at && (!d || at.drill === d); if (!hi && !low8) return '';
    var go = function (x) { return d ? '' : '<button class="btn sm" type="button" data-drill="' + x.id + '">Review ' + x.name + '<i class="ph ph-arrow-right" aria-hidden="true"></i></button>'; };
    var A = hi ? '<section class="card dr-note"><span class="eyebrow">Drill highlight</span><h2>' + hi.head + '</h2><p class="dr-fig"><b>' + hi.n + '</b> ' + hi.text + '</p>' + (hi.sub ? '<p class="row-sub">' + hi.sub + '</p>' : '') + go(hi.drill) + '</section>' : '';
    if (!low8) return '<div class="dr-notes one">' + A + '</div>';
    var e = at.i === null ? null : B.eventsOf(p, at.area)[at.i], key = at.key || 'cut_in_knee', rep = function (x) { return 'data-i="' + x.i + '" data-area="' + at.area + '" data-m="' + key + '" data-angles'; };
    var pic = !e || brief ? '' : '<button class="clip-stage mv-shot dr-pic" type="button" ' + rep(e) + ' aria-label="Watch ' + low(e.what) + ', ' + e.time + ' into the drill">' + window.BioPosed.svg({ area: at.area, e: e, moment: window.BioMoments.of(at.area, key).key, view: window.BioMoments.viewFor(at.area, key), key: at.key, text: at.key ? U.read(B.DEF[key], e.vals[key]) : '', lead: key, crop: 'card', plain: !at.key }) + '<span class="clip-play" aria-hidden="true"></span><span class="clip-dur">' + F.clock(window.BioMoments.actions[at.area].duration) + '</span></button>';
    var when = at.reps.length && !brief ? '<div class="dr-when"><span class="eyebrow">When, into ' + at.drill.name + '</span><div>' + at.reps.map(function (x) { return '<button class="dr-time' + (x.i === at.i ? ' top' : '') + '" type="button" ' + rep(x) + ' aria-label="' + x.what + ' at ' + x.time + ', ' + U.read(B.DEF[key], x.vals[key]) + '"><b>' + x.time + '</b>' + U.read(B.DEF[key], x.vals[key]) + '</button>'; }).join('') + '</div></div>' : '';
    return '<div class="dr-notes' + (hi ? brief ? ' even' : '' : ' one') + '">' + A + '<section class="card dr-note ' + at.tone + '"><div class="dr-body"><span class="eyebrow">Needs attention · ' + at.drill.name + '</span><h2>' + at.title + '</h2><p class="dr-fig"><b>' + at.n + '</b> ' + at.text + '</p>' + when +
      '<p class="row-sub">' + at.count + '</p><div class="dr-go">' + go(at.drill) + (e ? '<a class="btn sm" href="' + U.repUrl(p.id, at.area, at.i, key) + '&angles=1">See the angles</a>' : '') + '</div></div>' + pic + '</section></div>';
  }
  /* what each drill was for, beside what the player did in it. Blue = the highest in the column. Cuts also per minute: a total favours the longest drill */
  function drillList(p, m, by, missed) {
    var at = attention(p), rate = function (x) { return x.cod / x.min; }, fast = by.reduce(function (a, x) { return rate(x) > rate(a) ? x : a; });
    var cols = (p.gps ? [['Pace', 'm per min', 'mpm', n0], ['Top speed', 'km/h', 'topSpeed', n1], ['Acc + dec', 'per min', 'adMin', n1]] : []).concat([['Cuts', 'changes of direction', 'cod', n0, function (x) { return '<span class="dr-rate' + (x === fast && by.length > 1 ? ' top' : '') + '">' + rate(x).toFixed(1) + ' per min</span>'; }]], p.gps ? [] : [['High intensity', 'cuts', 'hi', n0]]);
    return '<section class="page-section"><div class="sec-head"><h2 class="sec-title">What each drill asked for, and what the player did</h2></div><div class="card dr-list" style="--cols:' + cols.length + '"><div class="dr-head"><span><b>Drill</b></span>' + cols.map(function (c) { return '<span><b>' + c[0] + '</b>' + c[1] + '</span>'; }).join('') + '</div>' +
      by.map(function (x) {
        return '<button class="dr-row" type="button" data-drill="' + x.drill.id + '"><span class="dr-what"><b>' + x.drill.name + '</b><span>' + F.join(x.min + ' min', has(x.distance) ? n0(x.distance) + ' m' : null) + '</span><span class="soft">' + x.drill.goal + '</span>' + (at && at.drill === x.drill ? '<span class="dr-flag ' + at.tone + '">' + at.short + '</span>' : '') + '</span>' + cols.map(function (c) {
          var t = peak(by, c[2]), top = t && x[c[2]] === t[c[2]] && x[c[2]] > 0;
          return '<span class="dr-cell' + (top ? ' top' : '') + '"><span class="dr-n"><b>' + or(c[3](x[c[2]])) + '</b>' + (c[4] ? c[4](x) : '') + '</span><span class="ld-track" aria-hidden="true"><i style="width:' + (t && has(x[c[2]]) ? (100 * x[c[2]] / (t[c[2]] || 1)).toFixed(1) : 0) + '%"></i></span></span>';
        }).join('') + '</button>';
      }).join('') + '</div><p class="chart-note">Blue marks the highest in each column. Select a drill to open it.' + (missed.length ? ' Not in ' + missed.map(function (d) { return low(d.name); }).join(' or ') + '.' : '') + '</p></section>';
  }
  function fold(title, sub, inner, note) {
    return '<details class="card ld-all"><summary><span><b class="sub-title">' + title + '</b><span class="row-sub">' + sub + '</span></span><i class="ph ph-caret-down" aria-hidden="true"></i></summary>' + inner + (note ? '<p class="chart-note">' + note + '</p>' : '') + '</details>';
  }
  function drillTables(p, by) {
    var col = function (k, fm) { var b = bold(by, k); return function (x) { return b(x, (fm || n0)(x[k])); }; };
    var cols = [['Minutes', function (x) { return x.min; }]].concat(p.gps ? [['Distance, m', col('distance')], ['m per min', col('mpm')], ['Above 19.8 km/h, m', col('above')], ['Top speed, km/h', col('topSpeed', n1)], ['Dec', col('decels')]] : [], [['Cuts', col('cod')], ['High intensity', col('hi')]]), q = qualityTable(p), n = (q.match(/<tr data-key/g) || []).length;
    return '<section class="page-section"><div class="sec-head"><h2 class="sec-title">Detailed comparisons</h2></div><div class="dr-folds">' +
      fold('Load and movement', p.gps ? 'Minutes, distance, pace, high-speed running, top speed and movement counts' : 'Minutes and movement counts', table(['Drill'].concat(cols.map(function (c) { return c[0]; })), by.map(function (x) { return { drill: x.drill.id, cells: [x.drill.name].concat(cols.map(function (c) { return c[1](x); })) }; })), 'The highest in each column is in bold. ' + (p.gps ? 'Dec is decelerations beyond 3 m/s². ' : '') + 'High intensity counts cuts. Select a drill to open it.') +
      (n ? fold('Biomechanics', n + (n === 1 ? ' measure' : ' measures') + ' by drill and for the session, left and right where both were measured', q, 'Where a number has two sides it reads left / right. A dash means not measured in that drill, never zero. Select a row to watch a rep.') : '') + '</div></section>';
  }
  var QUALITY = ['cut_in_knee', 'cut_knee', 'cut_trunk', 'dec_knee', 'lan_in', 'lan_knee', 'str_knee', 'str_trunk', 'run_trunk', 'run_step'];
  function quality(p, q, did) {                                      // one biomechanics row: {label, unit, l, r} for a drill (did) or the session
    var get = function (key, leg) { return did ? B.drillValue(p, B.DEF[key], did, leg) : B.rowOf(p, key).valueFor(leg); };
    if (q === 'lan_in' || q === 'lan_knee') return { key: q + 'L', pair: true, label: q === 'lan_in' ? 'Landing: knee inward' : 'Landing: knee bend', unit: '°', l: get(q + 'L'), r: get(q + 'R'), nL: B.rowOf(p, q + 'L').normalFor(), nR: B.rowOf(p, q + 'R').normalFor() };
    var d = B.DEF[q], row = B.rowOf(p, q), name = { cut: 'Cutting', decel: 'Braking', running: 'Sprinting', strike: 'Striking' }[d.area] + ': ' + low(d.label.replace(' when braking', '').replace(' at foot plant', '').replace(' at top speed', ''));
    return d.sided ? { key: q, pair: true, label: name, unit: d.unit, l: get(q, 'L'), r: get(q, 'R'), nL: row.normL, nR: row.normR } : { key: q, label: name, unit: d.unit, v: get(q), n: row.norm, d: d };
  }
  /* p given: a side 8° or more from what is usual is red, for a player whose status says so */
  function cell(x, p) { var hot = function (v, n) { return !!p && B.statusOf(p) !== 'normal' && x.unit === '°' && has(v) && has(n) && Math.abs(v - n) >= B.NOISE; }; return x.pair ? U.pair(x.l, x.r, 0, hot(x.l, x.nL), hot(x.r, x.nR)) : has(x.v) ? (x.d.key === 'run_step' ? U.signed(x.v, '', 0).trim() : n0(x.v)) : null; }
  function any(x) { return x.pair ? has(x.l) || has(x.r) : has(x.v); }
  function qualityTable(p) {
    var ds = B.drillsOf(p);
    return table(['Measure'].concat(ds.map(function (d) { return d.name; }), ['Session']), QUALITY.map(function (q) {
      var all = quality(p, q), cells = ds.map(function (d) { return quality(p, q, d.id); }); if (!any(all) && !cells.some(any)) return null;
      return { key: all.key, cells: [all.label + ' <span class="soft">' + all.unit + '</span>'].concat(cells.map(function (c) { return cell(c, p); }), [cell(all, p)]) };
    }).filter(Boolean));
  }
  /* the drill's measures beside the session, what is usual and the squad */
  function measuresIn(p, d) {
    return QUALITY.map(function (q) {
      var now = quality(p, q, d.id); if (!any(now)) return null;
      var all = quality(p, q), norm = all.pair ? (has(all.nL) ? U.norm(all.nL, '', 0).trim() + ' <span class="soft">/</span> ' + U.norm(all.nR, '', 0).trim() : null) : has(all.n) ? U.norm(all.n, '', 0).trim() : null;
      var med = all.pair ? U.pair(B.squadMedian(function (y) { return quality(y, q, d.id).l; }), B.squadMedian(function (y) { return quality(y, q, d.id).r; })) : cell({ v: B.squadMedian(function (y) { return quality(y, q, d.id).v; }), d: all.d || {} });
      return { key: now.key, cells: [now.label + ' <span class="soft">' + now.unit + '</span>', { v: cell(now) === null ? F.MISSING : '<b class="cell-top">' + cell(now, p) + '</b>' }, cell(all, p), norm, med] };
    }).filter(Boolean);
  }
  /* The setup strip of a drill. First the whole session on one line, the same on every drill: only the highlight moves, and the others open on a click.
     The gaps are the minutes between drills: "break", since what was done in them is not recorded. Then how the drill was run, to scale, and its key actions */
  function setupOf(p, d) {
    var mine = B.drillsOf(p), D = B.drills, k = D.indexOf(d), end = function (x) { return x.start + x.min; }, P = d.plan;
    var gap = function (a, b) { return a && b && mine.indexOf(a) > -1 && mine.indexOf(b) > -1 ? b.start - end(a) : 0; }, before = gap(D[k - 1], d), after = gap(d, D[k + 1]);
    var said = ['<b>Minute ' + d.start + ' to ' + end(d) + '</b>', d.min + ' min in this drill', before ? before + ' min break before' : null, after ? after + ' min break after' : null].filter(Boolean).join(' · ');
    var L = 105, H = 68, w = P.size ? P.size[0] : L / 2, h = P.size ? P.size[1] : H, box = '<rect class="ds-area" x="' + (P.size ? (L - w) / 2 : L / 2) + '" y="' + (H - h) / 2 + '" width="' + w + '" height="' + h + '"/>';
    return '<div class="card ds">' + U.sessionLine(mine, d, said) + '<div class="ds-row">' +
      '<div><div class="ds-txt"><span class="eyebrow">Format</span><b>' + P.what + '</b>' + (P.sub || P.blocks ? '<span>' + [P.blocks ? P.blocks[0] + ' blocks of ' + P.blocks[1] + ' min' : null, P.rest ? P.rest + ' min rest' : null, P.sub].filter(Boolean).join(', ') + '</span>' : '') + '</div>' + (P.blocks ? '<div class="ds-blocks" aria-hidden="true">' + new Array(P.blocks[0] + 1).join('<i>' + P.blocks[1] + '</i>') + '</div>' : '') + '</div>' +
      '<div><svg class="ds-pitch" viewBox="-1 -1 107 70" aria-hidden="true"><rect width="' + L + '" height="' + H + '"/><path d="M52.5 0V68"/><circle cx="52.5" cy="34" r="9.15"/>' + box + '</svg><div class="ds-txt"><span class="eyebrow">Area</span><b>' + (P.size ? d.area : 'Half the pitch') + '</b><span>To scale on a full pitch</span></div></div>' +
      '<div><div class="ds-txt"><span class="eyebrow">Key actions</span><span class="ds-acts">' + P.act.map(function (a) { return '<span><i class="ph ' + a[0] + '" aria-hidden="true"></i>' + a[1] + '</span>'; }).join('') + '</span></div></div></div></div>';
  }
  /* ---- One drill in full (the user's design, 15 Dec): what stands out, the moments on a timeline, load and movement, the angles against what is usual ---- */
  function drillPage(p, x, ctx) {
    var d = x.drill, at = attention(p), here = at && at.drill === d, rows = measuresIn(p, d);
    return '<div class="dl-page"><div class="dl-head"><h2>' + d.name + (here && at.tone === 'out' ? ' ' + U.tag('outside') : '') + '</h2><p>' + d.goal + '</p>' + setupOf(p, d) + '</div>' + notesOf(p, d, true) +
      (momentList(p, d).length ? '<section class="page-section"><div class="sec-head"><h2 class="sec-title">Moments to review</h2></div><div class="card dl-moments" id="dlMoments">' + momentsOf(p, d, ctx) + '</div></section>' : '') + loadIn(p, x) + sidesIn(p, d) +
      (rows.length ? '<section class="page-section">' + fold('All measurements', rows.length + (rows.length === 1 ? ' measure' : ' measures') + ' in this drill, beside the whole session, ' + U.normWord(p).toLowerCase() + ' and the squad', table(['Measure', 'This drill', 'Whole session', U.normWord(p), 'Squad, this drill'], rows), 'Where a number has two sides it reads left / right. Squad is the median. Select a row to watch a rep.') + '</section>'
        : '<p class="chart-note dl-none">No actions close enough to the camera to measure joint angles in this drill.</p>') + '</div>';
  }
  /* the moments of one drill in time order: { area, i, key, at, time, title, meta, tone, posed }. What needs attention first, then the fastest run, the hardest stop, one cut, and a landing and a pass, cross or shot where there were any */
  function momentList(p, d) {
    var at = attention(p), here = at && at.drill === d ? at : null, M = [], used = {}, add = function (area, e, key, title, meta, o) { if (!e || used[area + e.i]) return; used[area + e.i] = 1; M.push(Object.assign({ area: area, i: e.i, key: key, at: e.at, time: e.time, title: title, meta: meta, e: e }, o)); };
    if (here) here.reps.forEach(function (e) { add(here.area, e, here.key, cap(here.what) + ' ' + U.read(B.DEF[here.key], e.vals[here.key]) + here.unit, F.join(e.what, here.text.replace(/^.*, /, '')), { tone: here.tone, posed: true, lead: e.i === here.i }); });
    var run = p.gps ? runRep(p, d) : null, stop = p.gps ? stopRep(p, d) : null, cut = cutRep(p, d), cutAs = function (e, o) { add('cut', e, cutKey(e), o ? cap(U.legWord(e.foot)) + '-leg cut' : e.band === 'high' ? 'High-intensity cut' : 'A cut to watch', F.join(e.what, e.angle + '° ' + U.legWord(e.dir)), o); };
    if (run) add('running', run, 'top_speed', 'Fastest run', F.join(run.what, val(run.vals.top_speed, 'km/h', 1)));
    if (stop) add('decel', stop, has(stop.vals.dec_knee) ? 'dec_knee' : 'dec_peak', 'Hardest stop', F.join(stop.what, '−' + val(stop.vals.dec_peak, 'm/s²', 1)));
    if (cut) cutAs(cut, here && here.area === 'cut' && !here.key && cut.foot === here.leg ? { tone: here.tone, posed: true, lead: true } : null);
    var land = B.eventsOf(p, 'landing').some(function (e) { return e.drill === d; }) && furthest(p, 'lan_inL', { drill: d }), hit = furthest(p, 'str_knee', { drill: d });
    if (land) add('landing', land, 'lan_inL', 'Landing', 'Knee inward ' + land.vals.lan_inL + '° left, ' + land.vals.lan_inR + '° right');
    if (hit) add('strike', hit, 'str_knee', hit.what, 'Support knee bent ' + val(hit.vals.str_knee, '°', 0));
    [function (e) { return e.band === 'high'; }, function (e) { return e.measured; }].forEach(function (f) { if (M.length < 3) B.eventsOf(p, 'cut').filter(function (e) { return e.drill === d && f(e) && !used['cut' + e.i]; }).slice(0, 3 - M.length).forEach(function (e) { cutAs(e); }); });
    return M.sort(function (a, b) { return a.at - b.at; });
  }
  /* ctx.mom = the chosen moment ('cut26'); without it, the one that needs attention, else the fastest run */
  function momentsOf(p, d, ctx) {
    var M = momentList(p, d), min = B.movement(p, d.id).min, id = function (x) { return x.area + x.i; }, on = M.filter(function (x) { return id(x) === (ctx || {}).mom; })[0] || M.filter(function (x) { return x.lead; })[0] || M.filter(function (x) { return x.area === 'running'; })[0] || M[0], ends = [-99, -99];
    var T = window.BioMoments, key = on.key, pic = on.posed ? window.BioPosed.svg({ area: on.area, e: on.e, moment: T.of(on.area, key).key, view: T.viewFor(on.area, key), key: on.tone && attention(p).key ? key : null, text: U.read(B.DEF[key], on.e.vals[key]), lead: key, crop: 'wide', plain: !attention(p).key }) : '<img class="clip-img" src="' + window.BioStills.of(on.area, on.e) + '" alt="">';
    return '<div class="dl-view"><button class="clip-stage mv-shot" type="button" ' + (on.posed ? 'data-i="' + on.i + '" data-area="' + on.area + '" data-m="' + key + '" data-angles' : 'data-watch="' + on.i + '" data-area="' + on.area + '" data-m="' + key + '"') + ' aria-label="Watch ' + low(on.title) + ', ' + on.time + ' into the drill">' + pic + '<span class="rp-tag on-video">' + on.time + ' · ' + on.title + '</span><span class="clip-play" aria-hidden="true"></span><span class="clip-dur">' + F.clock(T.actions[on.area].duration) + '</span></button>' +
        '<div class="dl-list" role="group" aria-label="Choose a moment">' + M.map(function (x) { return '<button class="dl-item' + (x.tone ? ' ' + x.tone : '') + (x === on ? ' on' : '') + '" type="button" data-mom="' + id(x) + '" aria-pressed="' + (x === on) + '"><span><b>' + x.title + '</b><span>' + x.meta + '</span></span><time>' + x.time + '</time></button>'; }).join('') + '</div></div>' +
      '<div class="dl-time"><div class="dl-cap"><span class="eyebrow">Minutes into the drill</span><span>0 to ' + min + ' min</span></div><div class="dl-line">' + M.map(function (x) {
        var pc = 100 * x.at / min, row = pc - ends[0] > 4.6 ? 0 : pc - ends[1] > 4.6 ? 1 : 0; ends[row] = pc;
        return '<button class="dl-dot' + (x.tone ? ' ' + x.tone : '') + (x === on ? ' on' : '') + (row ? ' up' : '') + '" type="button" data-mom="' + id(x) + '" style="left:' + pc.toFixed(2) + '%" aria-label="' + x.title + ' at ' + x.time + '" aria-pressed="' + (x === on) + '"><i></i><span>' + x.time + '</span></button>';
      }).join('') + '</div></div>';
  }
  /* this drill against the whole session: the bar is the drill, the mark the session */
  function rateBar(v, ref, max) { return '<span class="dl-rate" aria-hidden="true"><i style="width:' + (100 * v / max).toFixed(1) + '%"></i>' + (has(ref) ? '<u style="left:' + (100 * ref / max).toFixed(1) + '%"></u>' : '') + '</span>'; }
  function loadIn(p, x) {
    var d = x.drill, m = B.movement(p), share = function (k) { return Math.round(100 * x[k] / m[k]) + '%'; }, run = p.gps ? runRep(p, d) : null, card = function (t, inner) { return '<div class="card dl-card"><h3 class="sub-title">' + t + '</h3>' + inner + '</div>'; }, big = function (n, u) { return '<p class="dl-big"><b>' + n + '</b> ' + u + '</p>'; }, sub = function (t) { return '<p class="row-sub">' + t + '</p>'; }, duo = function (a, b) { return '<p class="dl-duo"><b>' + a + '</b><span>' + b + '</span></p>'; };
    var C = p.gps ? [card('Distance and pace', big(n0(x.distance), 'm') + sub(share('distance') + ' of the session') + duo(x.mpm + ' m per min', 'session ' + m.avgMpm) + rateBar(x.mpm, m.avgMpm, Math.max(120, x.mpm))),
      card('Faster running', big(n0(x.above), 'm above 19.8 km/h') + sub(n0(x.above - x.sprint) + ' m high speed and ' + n0(x.sprint) + ' m sprint, ' + (m.above ? share('above') : '0%') + ' of the session') + duo(val(x.topSpeed, 'km/h', 1) + ' top speed', 'session ' + n1(m.topSpeed)) + rateBar(x.topSpeed, m.topSpeed, Math.max(35, m.topSpeed)))] : [];
    C.push(card(p.gps ? 'Cuts and effort' : 'Cuts', big(x.cod, x.cod === 1 ? 'cut' : 'cuts') + sub(share('cod') + ' of the session. ' + x.hi + ' high intensity') + (has(x.plantL) ? duo(x.plantL + '% on the left leg', 'session ' + m.plantL + '%') + rateBar(x.plantL, m.plantL, 100) : '') + (p.gps ? sub(x.accels + ' accelerations and ' + x.decels + ' decelerations, ' + share('ad') + ' of the session') : '')));
    return '<section class="page-section"><div class="sec-head"><h2 class="sec-title">Load and movement</h2><span class="soft">The mark on each bar is the whole session</span></div><div class="dl-cards" style="--n:' + C.length + '">' + C.join('') + '</div></section>';
  }
  /* one line per leg: filled = now, open = usual. L: [{ name, v, n }] */
  function against(p, L, unit, dp, none) {
    var word = U.normWord(p).toLowerCase(), ang = unit === '°'; L.forEach(function (s) { s.off = ang && has(s.v) && has(s.n) && Math.abs(s.v - s.n) >= B.NOISE; if (has(s.n)) s.n = +U.norm(s.n, '', dp); });   // judged on the exact number, drawn as it reads
    var vs = []; L.forEach(function (s) { [s.v, s.n].forEach(function (v) { if (has(v)) vs.push(v); }); });
    var top = ang ? Math.max(30, 5 * Math.ceil((Math.max.apply(null, vs) + 2) / 5)) : Math.max.apply(null, vs.map(Math.abs)) * 1.25 || 1, low0 = Math.min.apply(null, vs) < 0 ? -top : 0, at = function (v) { return (100 * (v - low0) / (top - low0)).toFixed(1); };
    return '<div class="dl-sides">' + L.map(function (s) {
      if (!has(s.v)) return '<div class="dl-side"><span>' + s.name + '</span><span class="soft">' + none + '</span></div>';
      var out = B.statusOf(p) !== 'normal' && s.off, a = has(s.n) ? Math.min(s.v, s.n) : s.v, b = has(s.n) ? Math.max(s.v, s.n) : s.v;
      return '<div class="dl-side' + (out ? p.rtp ? ' rtp' : ' out' : '') + '"><span>' + s.name + '</span><span class="dl-rail" aria-hidden="true"><i style="left:' + at(a) + '%;width:' + (at(b) - at(a)).toFixed(1) + '%"></i>' + (has(s.n) ? '<u style="left:' + at(s.n) + '%"></u>' : '') + '<b style="left:' + at(s.v) + '%"></b></span><span class="dl-read"><b>' + (s.txt || val(s.v, unit, dp)) + '</b>' + (has(s.n) ? ' ' + word + ' ' + U.norm(s.n, unit, dp) : ' no history') + '</span></div>';
    }).join('') + '</div>';
  }
  /* this drill against what is usual, for what the drill measured: cuts (else braking), landings, strikes. Filled = this drill, open = usual.
     Red = 8° or more apart, for a player whose status says so */
  function sidesIn(p, d) {
    var word = U.normWord(p), get = function (k, g, name) { return { name: name, v: B.drillValue(p, B.DEF[k], d.id, g), n: B.rowOf(p, k).normalFor(g) }; };
    var two = function (t, k) { return { t: t, legs: true, L: [get(k, 'L', 'Left'), get(k, 'R', 'Right')] }; }, pair = function (t, k) { return { t: t, legs: true, L: [get(k + 'L', null, 'Left'), get(k + 'R', null, 'Right')] }; }, one = function (t, k) { return { t: t, L: [get(k, null, 'Average')] }; };
    var got = function (c) { return c.L.some(function (s) { return has(s.v); }); }, cut = [two('Knee inward at foot plant', 'cut_in_knee'), two('Knee bend at foot plant', 'cut_knee')].filter(got), land = [pair('Knee inward on landing', 'lan_in'), pair('Knee bend on landing', 'lan_knee')].filter(got);
    var C = (cut.length ? cut : [one('Knee bend when braking', 'dec_knee')].filter(got)).concat(land, [one('Support-knee bend at ball contact', 'str_knee')].filter(got)); if (C.length === 1 && !C[0].legs && C[0].t.indexOf('Support') === 0) C = C.concat([one('Trunk lean at ball contact', 'str_trunk')].filter(got));
    if (!C.length) return '';
    var legs = C.every(function (c) { return c.legs; }), title = legs ? 'Left leg against right leg, ' + (cut.length && land.length ? 'cutting and landing' : cut.length ? 'when cutting' : 'on landing') : 'Angles in this drill, against ' + (p.rtp ? 'before the injury' : 'what is usual');
    return '<section class="page-section"><div class="sec-head"><h2 class="sec-title">' + title + '</h2><span class="dl-key"><span><i></i>This drill</span><span><i class="open"></i>' + word + '</span></span></div><div class="dl-cards" style="--n:' + C.length + '">' + C.map(function (c) {
      return '<div class="card dl-card"><h3 class="sub-title">' + c.t + '</h3>' + against(p, c.L, '°', 0, 'Not measured in this drill') + '</div>';
    }).join('') + '</div></section>';
  }
  function oneDrill(p, x) {
    var d = x.drill, at = attention(p);
    return { id: 'drill-' + d.id, group: 'drills', area: 'running', tab: d.name, q: d.name, level: at && at.drill === d && at.tone === 'out' ? 'outside' : 'normal', page: true, body: function (ctx) { return drillPage(p, x, ctx); } };
  }

  /* ---- Biomechanics: one kind of rep at a time --------------------------------------------- */
  var COPY = {
    cut:     { q: 'What does the knee do when the player cuts?', coach: 'Watch the planted leg on the marked cuts next to one at the same angle off the other leg, and bring in the physio before adding more cutting.' },
    decel:   { q: 'How does the player brake?', coach: 'Compare the stops with the physio before the next hard session.' },
    landing: { q: 'How does the player land?', coach: 'The hurdle hops are the same every session, so repeat them next time and compare.' },
    running: { q: 'What does the player look like at top speed?', coach: 'Compare the steps on video before planning more sprint work.' },
    strike:  { q: 'How does the standing leg hold up when striking the ball?', coach: 'Compare the strikes on video.' }
  };
  /* ---- Biomechanics (the user's design, 15 Dec): ONE chosen measure drives the whole page. The player's key (hero.state.key) is that measure.
     legsOf(key) → { id, name, short, L: [{ g, key, leg }] }: a measure with its legs, also where left and right are two columns (landing) ---- */
  var SHORT = { cut_in_knee: 'knee inward', cut_knee: 'knee bend', lan_in: 'knee inward', lan_knee: 'knee bend' };
  function legsOf(key) {
    var d = B.DEF[key], m = key.match(/^(lan_in|lan_knee)[LR]$/);
    if (m) return { id: m[1] + 'L', name: d.label.replace(/, (left|right)$/, '') + ' on landing', short: SHORT[m[1]], def: d, L: [{ g: 'L', key: m[1] + 'L', leg: null }, { g: 'R', key: m[1] + 'R', leg: null }] };
    return d.sided ? { id: key, name: d.label, short: SHORT[key], def: d, L: [{ g: 'L', key: key, leg: 'L' }, { g: 'R', key: key, leg: 'R' }] } : { id: key, name: d.label, short: low(d.label), def: d, L: [{ g: null, key: key, leg: null }] };
  }
  /* what can be chosen for one kind of rep: [id, name], the angles first */
  function measuresOf(p, area) {
    var seen = {}; return B.profile(p, area).filter(function (r) { return has(r.L) || has(r.R) || has(r.current); }).map(function (r) { return legsOf(r.def.key); }).filter(function (m) { return seen[m.id] ? false : (seen[m.id] = true); })
      .sort(function (a, b) { return (b.def.unit === '°') - (a.def.unit === '°'); }).map(function (m) { return [m.id, m.name]; });
  }
  function usualOf(p, x) { return x.key === 'run_step' ? B.normalOf(p, 'step') : B.rowOf(p, x.key).normalFor(x.leg); }                                       // steps are followed week by week, in cm: no limit agreed, so never red
  function todayOf(p, M) { return M.L.map(function (x) { var r = B.rowOf(p, x.key), v = r.valueFor(x.leg), n = usualOf(p, x); return { g: x.g, key: x.key, leg: x.leg, row: r, v: v, n: n, off: M.def.unit === '°' && has(v) && has(n) && Math.abs(v - n) >= B.NOISE }; }); }
  function side(g) { return g === 'L' ? 'Left' : g === 'R' ? 'Right' : 'Average'; }

  /* the answer, then every rep measured: what stands above the player. c = { area, key, i } of the player */
  function biomechTop(p, c) {
    var M = legsOf(c.key), d = M.def, A = B.areas[c.area], T = todayOf(p, M), out = T.filter(function (x) { return x.off; }), known = T.filter(function (x) { return has(x.n) && has(x.v); }), word = p.rtp ? 'before the injury' : 'usual', red = B.statusOf(p) !== 'normal' && out.length, E = B.eventsOf(p, c.area);
    var got = E.filter(function (e) { return T.some(function (x) { return has(e.vals[x.key]); }); }), e = E[c.i], now = e && T.filter(function (x) { return has(e.vals[x.key]) && (!x.leg || x.leg === e.foot); }), peak0 = d.key === 'dec_peak' || d.key === 'top_speed';
    var step = d.key === 'run_step' ? Math.round(T[0].v) : null, mv = B.movement(p);
    var head = step !== null ? (step ? 'The left step is ' + Math.abs(step) + ' cm ' + (step < 0 ? 'shorter' : 'longer') + ' than the right' : 'Both steps are the same length') : d.key === 'top_speed' && mv.pctPeak ? 'Top speed was ' + mv.pctPeak + '% of the player’s own best' : out.length ? out.map(function (x, k) { return (x.g ? (k ? low(side(x.g)) : side(x.g)) + ' ' : '') + (x.g ? M.short : cap(M.short)); }).join(' and ') + (out.length > 1 ? ' are ' : ' is ') + (out.every(function (x) { return x.v > x.n; }) ? 'higher than ' : out.every(function (x) { return x.v < x.n; }) ? 'lower than ' : 'different from ') + word
      : known.length ? cap(M.short) + ' is ' + (known.some(function (x) { return Math.abs(x.v - x.n) >= 5; }) ? 'within 8° of ' + (p.rtp ? 'before the injury' : 'usual') : p.rtp ? 'close to before the injury' : 'as usual') + (known.length > 1 ? ' on both legs' : known[0].g ? ' on the ' + low(side(known[0].g)) + ' leg' : '') : T.length > 1 ? M.name + ' has no history to compare with' : M.name + (peak0 ? ' was ' : ' averaged ') + U.read(d, T[0].v);
    var legs = T.filter(function (x) { return has(x.v); }).map(function (x) {
      var diff = has(x.n) && d.unit === '°' ? Math.round(x.v) - parseInt(U.norm(x.n, '°', 0), 10) : null;
      return '<span class="bm-leg' + (red && x.off ? p.rtp ? ' rtp' : ' out' : '') + '"><b>' + U.read(d, x.v) + '</b><span>' + (x.g ? side(x.g) + ' leg' : peak0 ? 'Highest today' : 'Session average') + (has(x.n) ? ', ' + word + ' ' + (step !== null ? U.signed(+U.norm(x.n, '', 0), 'cm', 0) : U.norm(x.n, d.unit, d.dp)) + (diff ? ' (' + U.signed(diff, '°', 0) + ')' : '') : d.key === 'top_speed' && mv.peak ? ', own best ' + val(mv.peak, 'km/h', 1) : ', no history') + '</span></span>';
    }).join('');
    /* the three numbers people mix up, named: this rep, the drill where it moved most, the session */
    var at = attention(p), more = red && at && at.key && M.L.some(function (x) { return x.key === at.key; }) ? at.drill.name + ' average ' + at.n : null;
    var says = [more, now && now.length ? 'the ' + A.event + ' shown below ' + U.read(d, e.vals[now[0].key]) : null].filter(Boolean), foot = function (g) { return got.filter(function (x) { return x.foot === g; }).length; };
    var plots = M.L[0].leg || !M.L[0].g ? C.reps({ row: T[0].row, events: E, current: c.i, height: 130, word: word }) : '<div class="rpt-two">' + T.map(function (x) { return '<div><div class="rc-leg"><b>' + side(x.g) + ' leg</b> <span class="soft">today ' + U.read(d, x.v) + (has(x.n) ? ' · ' + word + ' ' + U.norm(x.n, d.unit, d.dp) : '') + '</span></div>' + C.reps({ row: x.row, events: E, current: c.i, height: 130 }) + '</div>'; }).join('') + '</div>';
    return '<div class="card bm-answer' + (red ? p.rtp ? ' rtp' : ' out' : '') + '"><div><span class="eyebrow">' + A.label + ' · ' + (peak0 ? 'today' : 'session average') + '</span><h2>' + head + '</h2><div class="bm-legs">' + legs + '</div>' + (says.length && (more || red) ? '<p class="row-sub">' + cap(says.join(', ')) + '.</p>' : '') + '</div>' +
        '<div class="bm-seen"><span class="eyebrow">Measured</span><b>' + got.length + ' of ' + E.length + ' ' + A.events + '</b><span class="row-sub">' + (c.area === 'cut' ? foot('L') + ' off the left leg, ' + foot('R') + ' off the right' : c.area === 'landing' ? 'Both legs on every landing' : 'Close enough to the camera') + '</span></div></div>' +
      '<div class="card bm-reps"><div class="chart-head"><h2 class="sub-title">Every ' + A.event + ' measured</h2><span class="soft">Select a dot to see that ' + A.event + '</span></div>' + plots + (known.length && d.unit === '°' ? '<p class="chart-note">Grey band: ' + (p.rtp ? 'before the injury' : 'what is usual for the player') + ', 8° either side.</p>' : '') + '</div>';
  }
  /* the same measure for the players in the same position. The mark is what is usual for each: a high number can be a player's own usual */
  function peers(p, area, x, M) {
    var d = M.def, R = B.groupOf(p, area, x.key, x.leg).map(function (o) { return { p: o.p, v: o.v, n: usualOf(o.p, x) }; }), kind = B.KIND_LABEL[p.role]; if (R.length < 2) return '';
    var max = Math.max.apply(null, R.map(function (r) { return Math.max(Math.abs(r.v), Math.abs(r.n || 0)); })) * 1.1 || 1, marks = R.some(function (r) { return has(r.n); }), neg = R.some(function (r) { return r.v < 0; });
    return '<div class="card dl-card"><h3 class="sub-title">Against the other ' + kind + '</h3><p class="row-sub">' + (x.g ? side(x.g) + ' leg, s' : 'S') + 'ession average' + (marks ? '. The mark is what is usual for each player' : '') + '</p><div class="bm-peers">' + R.map(function (r) {
      var me = r.p === p, off = me && B.statusOf(p) !== 'normal' && d.unit === '°' && has(r.n) && Math.abs(r.v - r.n) >= B.NOISE;
      return '<div class="bm-peer' + (me ? ' me' : '') + (off ? p.rtp ? ' rtp' : ' out' : '') + '"><span>' + r.p.code + '</span><span class="dl-rate" aria-hidden="true">' + (neg ? '' : '<i style="width:' + (100 * r.v / max).toFixed(1) + '%"></i>' + (has(r.n) ? '<u style="left:' + (100 * r.n / max).toFixed(1) + '%"></u>' : '')) + '</span><b>' + U.read(d, r.v) + '</b><span class="soft">' + (has(r.n) ? (r.p.rtp ? 'before ' : 'usual ') + U.norm(r.n, d.unit, d.dp) : '') + '</span></div>';
    }).join('') + '</div></div>';
  }
  /* week by week, one chart per leg on the same scale */
  function weeksPart(p, M) {
    var W = B.weeksOf(p), K = M.L.map(function (x) { var d = B.DEF[x.key]; return { g: x.g, k: d.w ? d.w + (d.sided ? x.leg : '') : null }; }).filter(function (x) { return x.k && W.filter(function (w) { return has(w[x.k]); }).length > 1; }), title = p.rtp ? 'Over the rehab' : 'Over eight weeks';
    if (!K.length) return '<section class="page-section"><div class="sec-head"><h2 class="sec-title">' + title + '</h2></div><div class="card dl-card"><p class="row-sub">No weekly history for ' + low(M.name) + '.</p></div></section>';
    var all = []; K.forEach(function (x) { W.forEach(function (w) { if (has(w[x.k])) all.push(w[x.k]); }); var n = B.normalOf(p, x.k); if (has(n)) all.push(n); });
    return '<section class="page-section"><div class="sec-head"><h2 class="sec-title">' + title + '</h2><span class="soft">Session averages. The dashed line is ' + (p.rtp ? 'before the injury' : 'what is usual for the player') + '</span></div><div class="dl-cards" style="--n:' + K.length + '">' + K.map(function (x) {
      return '<div class="card dl-card">' + C.trend({ p: p, span: 8, range: [Math.min.apply(null, all), Math.max.apply(null, all)], t: { id: M.def.key === 'run_step' ? 'step' : M.id, label: x.g ? side(x.g) + ' leg' : M.name, unit: M.def.unit, dp: M.def.dp, where: 'Training', keys: [x.k] } }) + '</div>';
    }).join('') + '</div></section>';
  }
  function quick(p, area) {
    var rows = B.profile(p, area), ev = rows.meta, done = B.measuredOf(p, area); if (!done.length) return null;
    var c = COPY[area], A = B.areas[area], H = rows.filter(function (r) { return r.def.head; })[0], hit = rows.filter(function (r) { return r.level === 'outside'; }).sort(function (a, b) { return Math.abs(b.off) - Math.abs(a.off); })[0], lead = hit || H, d = lead.def, leg = lead.leg;
    if (!has(lead.valueFor(leg))) { lead = rows.filter(function (r) { return r.def.unit === '°' && has(r.valueFor(r.leg)); })[0]; d = lead.def; leg = lead.leg; }
    var v = lead.valueFor(leg), n = lead.normalFor(leg), show = furthest(p, d.key, { leg: d.sided ? leg : null }) || done[0], other = leg === 'L' ? 'R' : 'L', word = p.rtp ? 'before the injury' : 'usually';
    var name = low(d.label.replace(/, (left|right)$/, '')), a;
    if (hit) a = 'On the ' + U.legWord(leg) + ' leg, ' + name + ' was ' + val(v, '°', 0) + ', against ' + U.norm(n, '°', 0) + ' ' + word + '.' + (d.sided && has(lead.valueFor(other)) ? ' The ' + U.legWord(other) + ' leg is where it usually is, at ' + val(lead.valueFor(other), '°', 0) + '.' : '');
    else if (d.sided) a = d.label + ' was ' + (has(lead.L) ? val(lead.L, '°', 0) + ' on the left leg' : '') + (has(lead.L) && has(lead.R) ? ' and ' : '') + (has(lead.R) ? val(lead.R, '°', 0) + ' on the right' : '') + '. Nothing moved 8° or more from ' + (p.rtp ? 'before the injury.' : 'what is usual for the player.');
    else if (area === 'landing') a = 'The left knee came ' + val(rows[0].current, '°', 0) + ' inward and the right ' + val(rows[1].current, '°', 0) + ', over ' + done.length + ' hurdle hops. Nothing moved 8° or more from what is usual for the player.';
    else a = d.label + ' averaged ' + val(v, '°', 0) + (has(n) ? ', against ' + U.norm(n, '°', 0) + ' ' + word : '') + '.';
    if (area === 'running' && p.rtp) a += ' The left step is ' + Math.abs(B.rowOf(p, 'run_step').current) + ' cm shorter than the right. Before the injury they were even.';
    var clips = B.drillsOf(p).map(function (dr) { var e = furthest(p, d.key, { drill: dr, leg: d.sided ? leg : null }) || furthest(p, d.key, { drill: dr }); return e ? { area: area, i: e.i, key: d.key, title: dr.name, meta: e.what + (d.sided ? ', ' + U.legWord(e.foot) + ' leg' : '') + ' · ' + val(e.vals[d.key], d.unit, d.dp) + ' · ' + e.time } : null; }).filter(Boolean),
      limits = 'Joint angles are measured only when the player is close to the sideline camera: ' + done.length + (area === 'cut' ? ' of ' + ev.length : '') + ' ' + A.events + ' here. A change of 8° or more is bigger than measurement noise.';
    return { id: area, group: 'biomech', area: area, tab: A.label, q: c.q, a: a, level: hit ? 'outside' : 'normal', clip: { area: area, i: show.i, key: d.key }, clipTitle: show.what, lead: lead,
      page: true, body: function (ctx) {
        var key = ctx.key && B.DEF[ctx.key] && B.DEF[ctx.key].area === area ? ctx.key : d.key, M = legsOf(key), T = todayOf(p, M), e = ev[ctx.i], hot = B.statusOf(p) !== 'normal', red = function (v, n, u) { return hot && u === '°' && has(v) && has(n) && Math.abs(v - n) >= B.NOISE; };
        var on = T.filter(function (x) { return x.off; })[0] || (e && T.filter(function (x) { return x.leg ? x.leg === e.foot && has(x.v) : x.key === key; })[0]) || T.filter(function (x) { return has(x.v); })[0];
        var ds = B.drillsOf(p).filter(function (x) { return rows.some(function (r) { return r.by.some(function (b) { return b.drill === x && (has(b.v) || has(b.L) || has(b.R)); }); }); }), pair = key === 'cut_in_knee' ? window.BioCompare.html(p) : '';
        return (pair ? '<section class="page-section"><div class="sec-head"><h2 class="sec-title">Left leg and right leg, side by side</h2><span class="soft">The two cuts with the closest turn</span></div><div class="card dl-card">' + pair + '</div></section>' : '') +
          '<section class="page-section"><div class="sec-head"><h2 class="sec-title">' + M.name + ' compared</h2></div><div class="dl-cards" style="--n:2"><div class="card dl-card"><h3 class="sub-title">Today against ' + (p.rtp ? 'before the injury' : 'usual') + '</h3><p class="row-sub">' + (d.key === 'dec_peak' || key === 'top_speed' ? 'Highest of the session' : 'Session average') + '</p>' + against(p, T.map(function (x) { return { name: side(x.g), v: x.v, n: x.n, txt: U.read(M.def, x.v) }; }), M.def.unit, M.def.dp, 'Not measured today') + '</div>' + peers(p, area, on, M) + '</div></section>' + weeksPart(p, M) +
          '<section class="page-section"><div class="sec-head"><h2 class="sec-title">In each drill</h2></div><div class="card dl-card">' + table(['Measure'].concat(ds.map(function (x) { return x.name; })), rows.filter(function (r) { return r.by.some(function (b) { return has(b.v) || has(b.L) || has(b.R); }); }).map(function (r) {
            return { key: r.def.key, cls: M.L.some(function (x) { return x.key === r.def.key; }) ? 'hl' : '', cells: [r.def.label + ' <span class="soft">' + r.def.unit + '</span>'].concat(ds.map(function (x) {
              var b = r.by.filter(function (y) { return y.drill === x; })[0], v; if (r.def.sided) return has(b.L) || has(b.R) ? U.pair(b.L, b.R, 0, red(b.L, r.normL, r.def.unit), red(b.R, r.normR, r.def.unit)) : null;
              if (!has(b.v)) return null; v = (r.def.key === 'dec_peak' ? '−' : '') + F.num(b.v, { dp: r.def.dp }); return red(b.v, r.norm, r.def.unit) ? '<b class="mr-out">' + v + '</b>' : v; })) }; })) +
            '<p class="chart-note">' + (rows.some(function (r) { return r.def.sided; }) ? 'Where a number has two sides it reads left / right. ' : '') + 'A dash means not measured, never zero. Select a row to choose that measure.</p></div></section>' +
          '<section class="page-section bm-folds">' + (clips.length ? fold('Suggested ' + A.events + ' by drill', 'The ' + A.event + ' furthest from usual on ' + name + ', one from each drill', '<div class="grid rpt-clips">' + clips.map(function (c) { return '<div class="span-3">' + window.BioClip.thumb({ id: p.id, area: c.area, i: c.i, key: c.key, title: c.title, meta: c.meta, close: true, label: 'Play ' + c.title }) + '</div>'; }).join('') + '</div>') : '') +
            fold(hit ? 'Coaching note and how it is measured' : 'How it is measured', M.name + (hit ? ', and what to do next' : ''), '<div class="rpt-callouts">' + (hit ? '<div class="rpt-call coach"><span class="eyebrow">For the coach</span><p>' + c.coach + '</p></div>' : '') + '<div class="rpt-call limits"><span class="eyebrow">How to read it</span><p>' + M.def.define + ' ' + limits + '</p></div></div>', 'A red number is a prompt to watch the clip, not a verdict.') + '</section>';
      } };
  }
  function two(T) { return T.some(function (t) { return t.keys.length > 1; }); }
  function legsNote(p, T) {                                       // how to read the two lines: the same words wherever the trend charts are
    var ch = B.changesOf(p).filter(function (c) { return c.side && T.indexOf(c.t) > -1; })[0];
    return (two(T) ? 'Blue is the left leg and grey the right. ' + (ch ? 'Where one leg changed it is ' + (ch.better ? 'green' : p.rtp ? 'orange' : 'red') + ' and the other leg grey. ' : '') : '') + 'The dashed line is ' + (p.rtp ? 'the player before the injury' : 'what is usual for the player') + '. Point at a week to read it.';
  }

  function sides(p) {
    var R = [['cut_in_knee', 'Cutting: knee inward', 'cut'], ['cut_knee', 'Cutting: knee bend', 'cut'], ['lan_in', 'Landing: knee inward', 'landing'], ['lan_knee', 'Landing: knee bend', 'landing']].map(function (q) {
      var x = quality(p, q[0]); if (!has(x.l) || !has(x.r)) return null;
      var usual = has(x.nL) && has(x.nR) ? x.nL - x.nR : null;
      return { key: x.key, area: q[2], label: q[1], L: x.l, R: x.r, nL: x.nL, nR: x.nR, gap: x.l - x.r, usual: usual, changed: has(usual) && Math.abs(x.l - x.r - usual) >= B.NOISE };
    }).filter(Boolean); if (!R.length) return null;
    var lead = R.slice().sort(function (a, b) { return (b.changed ? 100 : 0) + Math.abs(b.gap) - (a.changed ? 100 : 0) - Math.abs(a.gap); })[0], leg = Math.abs(lead.L - (has(lead.nL) ? lead.nL : lead.L)) >= Math.abs(lead.R - (has(lead.nR) ? lead.nR : lead.R)) ? 'L' : 'R', e = furthest(p, lead.key, { leg: leg });
    var m = B.movement(p);
    return { id: 'sides', group: 'biomech', area: lead.area, tab: 'Left vs right', q: 'Does the player move the same way off each leg?', level: lead.changed ? 'outside' : 'normal', lead: { def: B.DEF[lead.key] },
      a: 'The biggest gap is in ' + low(lead.label).replace(':', ',') + ': ' + val(lead.L, '°', 0) + ' left and ' + val(lead.R, '°', 0) + ' right.' + (has(lead.usual) ? (p.rtp ? ' Before the injury it was ' : ' Usually it is ') + U.norm(lead.nL, '°', 0) + ' and ' + U.norm(lead.nR, '°', 0) + '.' : ''),
      clip: e ? { area: lead.area, i: e.i, key: lead.key } : null, clipTitle: e ? e.what : '',
      coach: lead.changed ? 'Share both legs on video with the physio before adding more work on that side.' : null,
      limits: 'Most players are a little uneven. What matters is a gap that moves away from what is usual for the player.',
      body: function () {
        return block('Each leg, whole session', C.sides({ rows: R })) +
          block('Today’s gap against ' + (p.rtp ? 'before the injury' : 'what is usual'), table(['Measure', 'Left', 'Right', 'Gap today', 'Gap, ' + U.normWord(p).toLowerCase()], R.map(function (x) {
            return { key: x.key, cells: [x.label, val(x.L, '°', 0), val(x.R, '°', 0), { v: U.signed(x.gap, '°', 0), cls: x.changed ? 'mr-out' : '' }, has(x.usual) ? U.signed(Math.round(x.usual), '°', 0) : null] }; })), 'Left minus right. A dash means there is no history for that measure.') +
          block('Which leg does the work', table(['Drill', 'Cuts planted left', 'Cuts', 'Braked on the left', 'Struck with the left'], m.by.map(function (x) { return { cells: [x.drill.name, pc(x.plantL), x.cod, pc(x.raw.brakeL), pc(x.raw.strikeL)] }; })));
      } };
  }

  /* ---- Gym: the same day's session, one line per exercise; select one to see its sets ------------ */
  function gym(p) {
    var g = p.data.gym, ex = p.data.exercises; if (!g) return null;
    var hits = B.changesOf(p).filter(function (c) { return c.t.group === 'Gym'; }), bad = hits.filter(function (c) { return !c.better; }), out = p.data.sets.filter(function (s) { return s.status === 'Not done'; });
    var a = g.sets.replace(' / ', ' of ') + ' sets done, ' + n0(g.vol) + ' kg lifted. ' + hits.filter(function (c) { return c.key !== 'prev'; }).map(function (c) { return c.t.label.replace(': ', ' ') + (c.side ? ' on the ' + U.legWord(c.side) : '') + ' is ' + val(c.now, c.t.unit, c.t.dp) + ' against ' + U.norm(c.normal, c.t.unit, c.t.dp) + (p.rtp ? ' before the injury' : ' usually') + '. '; }).join('') +
      (g.prev < 100 ? 'Only ' + g.prev + '% of the prevention work was done.' : hits.length ? '' : p.rtp ? 'No joint angle is 8° or more from before the injury.' : 'Everything is close to what is usual for the player.');
    return { id: 'gym', group: 'gym', area: 'cut', tab: 'Gym', q: B.session.gym + ', same day: how did the gym session go?', level: p.rtp ? 'normal' : bad.length ? 'outside' : hits.length ? 'better' : 'normal', a: a,
      coach: out.length ? 'Find out why the prevention sets were skipped before the next gym day: ' + out.map(function (s) { return s.ex + ', set ' + s.set + (s.leg === 'Both' ? '' : ' ' + s.leg.toLowerCase()); }).join('; ') + '.' : null,
      body: function (ctx) {
        var open = ex.filter(function (e) { return e.name === ctx.ex; })[0] || ex.filter(function (e) { return hits.some(function (c) { return c.key !== 'prev' && c.t.label.split(':')[0].toLowerCase() === e.name.split(' (')[0].replace(' 30 cm', '').toLowerCase(); }); })[0] || ex[0], info = B.exercises[open.name], sets = p.data.sets.filter(function (s) { return s.ex === open.name; });
        var lr = function (l, r) { return has(l) || has(r) ? U.pair(l, r) : null; }, one = function (f) { return sets.some(function (s) { return has(s[f + 'L']) || has(s[f + 'R']); }); };
        var cols = [['Set', function (s) { return s.set + (s.leg === 'Both' ? '' : ' <span class="soft">' + s.leg.toLowerCase() + '</span>'); }], ['Reps', function (s) { return s.status === 'Not done' ? { v: 'Not done', cls: 'mr-out' } : s.reps + ' <span class="soft">of ' + s.plan + '</span>'; }]]
          .concat(sets.some(function (s) { return has(s.kg); }) ? [['Weight, kg', function (s) { return n1(s.kg) && String(s.kg); }]] : [], [['Rest before, s', function (s) { return s.rest; }], [open.name === 'Nordic curl' ? 'Break angle, °' : 'Range of motion, °', function (s) { return s.rom; }]],
            sets.some(function (s) { return has(s.time); }) ? [['Rep time, s', function (s) { return n2(s.time); }]] : [], one('kb') ? [['Knee bend, °', function (s) { return s.leg === 'Both' ? lr(s.kbL, s.kbR) : has(s.kbL) ? s.kbL : s.kbR; }]] : [], one('ki') ? [['Knee inward, °', function (s) { return s.leg === 'Both' ? lr(s.kiL, s.kiR) : has(s.kiL) ? s.kiL : s.kiR; }]] : [],
            one('hf') ? [['Hip bend, °', function (s) { return s.leg === 'Both' ? lr(s.hfL, s.hfR) : has(s.hfL) ? s.hfL : s.hfR; }]] : [], sets.some(function (s) { return has(s.trunk); }) ? [['Trunk lean, °', function (s) { return s.trunk; }]] : []);
        var T = B.TRACK.filter(function (t) { return t.group === 'Gym'; }), first = T.filter(function (t) { return hits.some(function (c) { return c.t === t; }); }), shown = first.concat(T.filter(function (t) { return first.indexOf(t) < 0; })).slice(0, 4);
        return kpis([{ n: g.sets, label: 'Sets done / planned', sub: g.programme }, { n: n0(g.vol), label: 'Weight lifted, kg', sub: normSub(p, 'vol', '', 0) }, { n: g.top, label: 'Back squat top set, kg', sub: normSub(p, 'top', '', 1) }, { n: pc(g.prev), label: 'Prevention work done', sub: normSub(p, 'prev', '%', 0), out: g.prev < 90 }]) +
          block('Exercise by exercise', table(['Exercise', 'Sets', 'Reps', 'Top set, kg', 'Weight lifted, kg', 'Range of motion, °', 'Rep time, s', 'Knee inward, °'], ex.map(function (e) {
            var s = e.sets.split(' / '), k = /Drop jump/.test(e.name) ? 'dji' : /Split squat/.test(e.name) ? 'ssi' : null, hot = function (l) { return !!(k && changed(p, k + l)); };
            return { ex: e.name, cls: e === open ? 'is-open' : '', cells: [e.name + ' <span class="soft">' + B.exercises[e.name].plan + '</span>', s[0] === s[1] ? e.sets : { v: e.sets, cls: 'mr-out' }, e.reps, e.top, e.vol ? n0(e.vol) : null, e.rom, n2(e.time), has(e.kiL) ? U.pair(e.kiL, e.kiR, 0, hot('L'), hot('R')) : null] };
          })), 'Knee inward reads left / right. Select an exercise to see its sets.') +
          block(open.name + ', set by set', table(cols.map(function (c) { return c[0]; }), sets.map(function (s) { return { cells: cols.map(function (c) { return c[1](s); }) }; }), { from: 1 }), info.load + '. Angles are read at: ' + low(info.key) + '. Where a number has two sides it reads left / right.', '<span class="soft">' + info.purpose + ' · ' + info.plan + '</span>') +
          block('Over 8 weeks', '<div class="grid">' + shown.map(function (t) { return '<div class="span-6">' + C.trend({ p: p, t: t, span: 8 }) + '</div>'; }).join('') + '</div>', legsNote(p, shown), '<button class="btn sm" type="button" data-open="time" data-time="Gym">See everything over time</button>');
      } };
  }

  /* ---- Over time (the user's design, 15 Dec): tabs per category. All opens first: what changed as cards, the rest as slim rows.
     A category leads with what changed in it, large, with every week's number; everything else as equal cards. ---------------------- */
  var KINDS = ['Biomechanics', 'Movement', 'Load', 'Gym'];
  function round(v, t) { return parseFloat(U.norm(v, '', t.dp).replace(/,/g, '').replace('−', '-')); }              // as shown, so the difference is the one a coach would work out
  function pairText(L, long) { var R = L.filter(Boolean); return !R.length ? '' : R.length === 1 || L.length === 1 ? R[0] : (long ? 'Left ' : 'L ') + L[0] + ' / ' + (long ? 'Right ' : 'R ') + L[1]; }
  function nowText(p, t, long) {
    var ch = B.changesOf(p); return pairText(t.keys.map(function (k) { var v = B.nowOf(p, k), c = ch.filter(function (x) { return x.key === k; })[0], s = t.id === 'step' ? U.signed(v, t.unit, 0) : val(v, t.unit, t.dp); return has(v) ? (c ? '<span class="' + tone(p, c) + '">' + s + '</span>' : s) : null; }), long) || F.MISSING;
  }
  function usualText(p, t, long) { var L = t.keys.map(function (k) { var n = B.normalOf(p, k); return !has(n) ? null : t.id === 'step' ? U.signed(round(n, t), t.unit, 0) : U.norm(n, t.unit, t.dp); }); return L.length > 1 && L[0] === L[1] ? L[0] || '' : pairText(L, long); }
  function tone(p, c) { return c.better ? 'good' : p.rtp ? 'rtp' : 'out'; }
  function moveText(c, t) { var d = round(c.now, t) - round(c.normal, t); return (t.unit === '%' ? U.signed(d, '', 0) + ' points' : U.signed(d, t.unit, t.dp)) + (c.side ? ' on the ' + U.legWord(c.side) : ''); }
  /* how many weeks in a row it has gone the same way, up to this week; said from two weeks on */
  function streak(p, c) {
    var v = B.weeksOf(p).map(function (w) { return w[c.key]; }), i = v.length - 1, d = Math.sign(v[i] - v[i - 1]), n = 0;
    while (d && i > 0 && has(v[i - 1]) && (v[i] - v[i - 1]) * d > 0) { n++; i--; } return n > 1 ? (d > 0 ? 'Up ' : 'Down ') + n + ' weeks in a row' : '';
  }
  /* the page behind a measure, on that same measure: the angle in Biomechanics, the exercise in Gym, the turns in Movement */
  function behind(p, t) {
    var c = B.changesOf(p).filter(function (x) { return x.t === t; })[0], ex = t.group === 'Gym' && p.data.exercises.filter(function (e) { return t.label.indexOf(':') > 0 && e.name.indexOf(t.label.split(':')[0]) === 0; })[0];
    if (t.id === 'prev') { var off = p.data.sets.filter(function (s) { return s.status === 'Not done'; })[0]; if (off) ex = { name: off.ex }; }        // prevention work: an exercise with a skipped set
    return 'data-open="' + t.open + '"' + (t.group === 'Biomechanics' ? ' data-rep="' + (c && c.side ? t.rep.replace(/L$/, c.side) : t.rep) + '"' + (c && c.side ? ' data-leg="' + c.side + '"' : '') : '') + (ex ? ' data-exercise="' + ex.name + '"' : '') + (t.group === 'Movement' ? ' data-at="mvTurns"' : '');
  }
  var DASH = '<i class="tr-nkey" aria-hidden="true"></i>';                                                                  // the dashed line, beside every "Usual"
  /* what the dashed line is, once at the top of the charts: a first-time reader does not know the word "usual" */
  function usualKey(p) { return '<span class="ot-key">' + DASH + (p.rtp ? '<b>Dashed line = before injury</b>the player’s own level back then' : '<b>Dashed line = usual</b>the player’s own average, 7 to 4 weeks ago') + '</span>'; }
  function usualLine(p, t, long) { var u = usualText(p, t, long); if (long) u = u.replace('Left ', 'left ').replace(' / Right ', ', right '); return u ? DASH + U.normWord(p) + ' ' + u : p.rtp ? 'Not measured before the injury' : 'No history'; }
  function otGo(t) { return '<span class="link ot-go">Open in ' + t.group + '<i class="ph ph-arrow-right" aria-hidden="true"></i></span>'; }
  function otCard(p, t, span, cols) {
    var c = B.changesOf(p).filter(function (x) { return x.t === t; })[0];
    return '<div class="card span-' + cols + ' trend-card ot-card" role="button" tabindex="0" ' + behind(p, t) + ' aria-label="' + t.label + ', open in ' + t.group + '"><div class="ot-head"><span class="row-title">' + t.label + '</span><span class="row-sub">' + usualLine(p, t) + '</span></div>' +
      '<div class="ot-now"><b>' + nowText(p, t) + '</b>' + (c ? '<span class="' + tone(p, c) + '">' + moveText(c, t) + '</span>' : '') + '</div>' + C.trend({ p: p, t: t, span: span, plot: 'card' }) + otGo(t) + '</div>';
  }
  function otLead(p, t, span) {
    var c = B.changesOf(p).filter(function (x) { return x.t === t; })[0], run = streak(p, c);
    return '<div class="card span-12 trend-card ot-lead" role="button" tabindex="0" ' + behind(p, t) + ' aria-label="' + t.label + ', open in ' + t.group + '"><div class="ot-say"><span class="row-title">' + t.label + '</span><b class="ot-big">' + nowText(p, t, true) + '</b><span class="ot-usual">' + usualLine(p, t, true) + '</span>' +
      '<b class="ot-move ' + tone(p, c) + '">' + moveText(c, t) + '</b>' + (run ? '<span class="row-sub">' + run + '</span>' : '') + otGo(t) + '</div><div class="ot-chart">' + C.trend({ p: p, t: t, span: span, plot: 'big' }) + '</div></div>';
  }
  /* equal cards, two in a row; an odd number ends with three in a row, so no row has a hole */
  function otCards(p, L, span) { var odd = L.length % 2 && L.length > 2; return '<div class="grid">' + L.map(function (t, i) { return otCard(p, t, span, odd && i >= L.length - 3 ? 4 : 6); }).join('') + '</div>'; }
  function otRows(p, g, L, span) {
    return '<div class="card ot-list"><div class="ot-row head"><b>' + g + ' · ' + L.length + '</b><span>Last ' + span + ' weeks</span><span>This week</span><span>' + DASH + U.normWord(p) + '</span></div>' + L.map(function (t) {
      return '<button class="ot-row" type="button" ' + behind(p, t) + '><span>' + t.label + '</span>' + C.trend({ p: p, t: t, span: span, plot: 'mini' }) + '<b>' + nowText(p, t) + '</b><span class="soft">' + (usualText(p, t) || F.MISSING) + '</span></button>'; }).join('') + '</div>';
  }
  function time(p) {
    var ch = B.changesOf(p), T = B.TRACK.filter(function (t) { return t.keys.some(function (k) { return has(B.nowOf(p, k)); }); }), moved = [];
    ch.forEach(function (c) { if (moved.indexOf(c.t) < 0) moved.push(c.t); });
    var rest = T.filter(function (t) { return moved.indexOf(t) < 0; }), of = function (L, g) { return L.filter(function (t) { return t.group === g; }); }, than = p.rtp ? 'before the injury' : 'usual', many = function (n) { return n + (n === 1 ? ' measure' : ' measures'); };
    var say = function (c) { return low(c.t.label).replace(': ', ' ') + (c.side ? ' on the ' + U.legWord(c.side) : ''); }, allGood = ch.length && ch.every(function (c) { return c.better; });
    return { id: 'time', group: 'time', area: 'cut', tab: p.rtp ? 'Week by week' : 'Over time', q: '', level: B.statusOf(p) === 'rtp' ? 'normal' : B.statusOf(p),
      a: p.rtp ? 'From gym-only rehab 7 weeks ago to modified team training this week: ' + B.nowOf(p, 'cuts') + ' cuts, ' + B.nowOf(p, 'hi') + ' of them at high intensity.'
        : ch.length ? 'Moved away from usual: ' + ch.map(say).join('; ') + '. Nothing else has moved enough to be called changed.' : 'Nothing has moved enough to be called changed from usual.',
      /* its categories are the second row of tabs, underlined like every other second row; at = the open one, or null while another tab is open */
      tabs: function (at) {
        var kinds = KINDS.filter(function (g) { return of(T, g).length; }); if (at && kinds.indexOf(at) < 0) at = 'all';
        return [['all', 'All', T]].concat(kinds.map(function (g) { return [g, g, of(T, g)]; })).map(function (k) { var m = k[2].filter(function (t) { return moved.indexOf(t) > -1; }), c = ch.filter(function (x) { return m.indexOf(x.t) > -1; });
          return '<button class="tab' + (k[0] === at ? ' active' : '') + '" type="button" role="tab" aria-selected="' + (k[0] === at) + '" data-time="' + k[0] + '">' + k[1] + ' · ' + k[2].length + (k[0] !== 'all' && c.length ? ' <span class="tab-dot ' + (c.every(function (x) { return x.better; }) ? 'better' : p.rtp ? 'rtp' : 'outside') + '" role="img" aria-label="' + m.length + ' changed"></span>' : '') + '</button>'; }).join('');
      },
      period: function (span) { return '<div class="segment" role="group" aria-label="Period">' + [4, 8].map(function (n) { return '<button class="tab' + (n === span ? ' active' : '') + '" type="button" data-span="' + n + '" aria-pressed="' + (n === span) + '">' + n + ' weeks</button>'; }).join('') + '</div>'; },
      page: true, body: function (ctx) {
        var span = ctx.span || 8, kinds = KINDS.filter(function (g) { return of(T, g).length; }), at = kinds.indexOf(ctx.time) > -1 ? ctx.time : 'all';
        var keyed = false, sect = function (title, soft, inner) { var key = !keyed && inner.indexOf('tr-plot') > -1 ? usualKey(p) : ''; if (key) keyed = true;      // on the first section with charts
          return '<section class="page-section"><div class="sec-head"><h2 class="sec-title">' + title + '</h2><span class="soft">' + soft + '</span>' + key + '</div>' + inner + '</section>'; };
        var view;
        if (at === 'all') {
          view = (p.rtp ? sect('Rehab, stage by stage', 'From gym-only rehab 7 weeks ago to modified team training this week', '<div class="card ot-stages">' + table(['Week', 'Stage', 'Cuts', 'High-intensity cuts', 'Planted left', 'Back squat top set, kg'], B.weeksOf(p).map(function (w) { return { cells: [w.i === 0 ? 'This week' : -w.i + (w.i === -1 ? ' week ago' : ' weeks ago'), w.stage, w.cuts, w.hi, pc(w.plantL), w.top] }; }), { from: 2 }) + '</div>') : '') +
            (moved.length ? sect(p.rtp ? many(moved.length) + ' still different from before the injury' : allGood ? many(moved.length) + ' improving' : moved.length + (moved.length === 1 ? ' change' : ' changes') + ' to review', 'Compared with ' + (p.rtp ? 'the player before the injury' : 'what is usual for the player'),
              moved.length === 1 ? '<div class="grid">' + otLead(p, moved[0], span) + '</div>' : otCards(p, moved, span)) : '') +
            sect(moved.length ? rest.length + ' other measures' : many(T.length), (moved.length ? 'Nothing else' : 'Nothing') + ' has moved enough to be called changed', '<div class="ot-lists">' + kinds.map(function (g) { var L = of(rest, g); return L.length ? otRows(p, g, L, span) : ''; }).join('') + '</div>');
        } else {
          var hot = of(moved, at), cold = of(rest, at);
          view = sect(at, hot.length ? hot.length + ' of ' + many(of(T, at).length) + (hot.length === 1 ? ' has' : ' have') + (allGood ? ' improved' : ' changed') + ' from ' + than : of(T, at).some(function (t) { return t.unit === '°' || t.unit === '%' || t.share; }) ? 'Nothing here has moved enough to be called changed' : 'Shown against ' + (p.rtp ? 'the player before the injury' : 'what is usual for the player'), (hot.length ? '<div class="grid ot-leads">' + hot.map(function (t) { return otLead(p, t, span); }).join('') + '</div>' : '') + (cold.length ? otCards(p, cold, span) : ''));
        }
        var seen = at === 'all' ? T : of(T, at);
        return '<div class="ot">' + view + '<div class="ot-notes"><b>What “' + (p.rtp ? 'before injury' : 'usual') + '” means</b><p>' + (p.rtp ? 'The player before the injury, where that was measured.' : 'The player’s own average from 7 to 4 weeks ago, in the same type of session. It stays the same when you switch to 4 weeks.') +
          ' A measure is called changed at 8° or 8 points, or 10% for exit speed. Distances, counts, weights and step length are shown for context and never called changed.</p><p>' + legsNote(p, seen) + '</p></div></div>';
      } };
  }
  /* the rehab as steps: what is done, where the player is now, what is still to come */
  function steps(p) {
    var W = B.weeksOf(p), ago = function (i) { return i === 0 ? 'This week' : -i + (i === -1 ? ' week ago' : ' weeks ago'); };
    var S = [['Gym only', /^Rehab gym$/], ['Straight-line running', /straight-line|· running/], ['Planned cuts', /planned cuts/], ['Match moments', /match moments/], ['Team, no contact', /non-contact/], ['Team, modified', /modified/], ['Full training', null], ['Match', null]].map(function (s) {
      var w = s[1] ? W.filter(function (x) { return s[1].test(x.stage); }) : []; return { name: s[0], w: w, now: w.some(function (x) { return x.i === 0; }) };
    });
    return '<ol class="steps">' + S.map(function (s) { var st = s.now ? 'now' : s.w.length ? 'done' : 'next';
      return '<li class="step ' + st + '"' + (s.now ? ' aria-current="step"' : '') + '><span class="step-dot"></span><b>' + s.name + '</b><span>' + (s.w.length > 1 ? -s.w[s.w.length - 1].i + '–' + ago(s.w[0].i) : s.w.length ? ago(s.w[0].i) : 'To come') + '</span></li>'; }).join('') + '</ol>';
  }
  function comeback(p) {
    if (!p.rtp) return null;
    var G = B.rtp.game, cut = cutRep(p), hi = G.filter(function (g) { return /^High-intensity/.test(g.label); })[0];
    var min = B.movement(p).min, per90 = function (g) { return Math.round(g.now * min / 90); };                       // the rates are scaled up from one short session: say how many it really was
    var G0 = function (re) { return G.filter(function (g) { return re.test(g.label); })[0]; }, left = G0(/planted on the left/), step = G0(/^Step/);
    return { id: 'return', group: 'time', area: 'cut', tab: 'Return to play', q: 'How close is the player to where they were before the injury?', level: 'normal',
      a: 'Per 90 minutes the player cuts about as often as in a match, but only ' + hi.pct + '% as often at high intensity, and plants on the operated left leg for ' + G[3].now + '% of cuts, against ' + G[3].before + '% before.',
      clip: cut ? { area: 'cut', i: cut.i, key: cutKey(cut) } : null, clipTitle: cut ? 'Cut · ' + cut.what : '',
      limits: 'A prompt for the conversation with the medical staff, not a clearance.',
      page: true, body: function () { return nowPart(p, hi, left) + matchBoard(p, cut) + legsPart(p); } };

    /* where the player is: the conclusion, then the stages. The stage is named once, on the line */
    function nowPart() {
      return '<section class="page-section"><div class="card"><h2 class="rt-say">Back to cutting as often as in a match, but only ' + hi.pct + '% as often at high intensity, and less off the operated left leg</h2>' + steps(p) + '<p class="chart-note">The medical staff decide when the player moves on.</p></div></section>';
    }
    /* what a match asked for before the injury, beside the one thing that is still changed: the leg the player plants on */
    function matchBoard() {
      var n = function (v) { return String(v).replace('-', '−'); }, count = function (g) { var k = per90(g); return k + (k === 1 ? ' cut' : ' cuts') + ' in ' + min + ' min'; };
      var row = function (re, label, sub) { var g = G0(re); return { label: label, v: g.pct, sub: sub(g) }; };
      var rows = [row(/^Cuts ≥45/, 'Cuts', function (g) { return count(g) + ' · before ' + n(g.before) + ' per 90'; }), row(/^High-intensity/, 'High-intensity cuts', function (g) { return count(g) + ' · before ' + n(g.before) + ' per 90'; }),
        row(/^High cuts/, 'High-intensity cuts in recovery runs or counterattacks', function (g) { return count(g) + ' · before ' + n(g.before) + ' per 90'; }), row(/^Approach/, 'Speed into cuts', function (g) { return val(g.now, 'km/h', 1) + ' · before ' + val(g.before, 'km/h', 1); })];
      var leg = function (name, now, was, hot) { return '<div class="rt-leg' + (hot ? ' hot' : '') + '"><span>' + name + '</span><b>' + now + '%</b><span class="dl-rate" aria-hidden="true"><i style="width:' + now + '%"></i><u style="left:' + was + '%"></u></span><small>Before injury ' + was + '%</small></div>'; };
      return '<section class="page-section"><div class="sec-head"><h2 class="sec-title">Today against a match before the injury</h2><span class="soft">Cuts are scaled from the ' + min + ' minutes trained to 90</span></div><div class="grid"><div class="card span-8 rt-match"><div class="match-card flush">' + C.matchRows(rows) + '</div><p class="chart-note">A cut is a turn of 45° or more, started at 14.4 km/h or faster.</p></div>' +
        '<div class="span-4 col"><div class="card rt-plant"><div class="rt-head"><h3 class="sub-title">Cuts planted on each leg</h3><span class="rtp">' + U.signed(left.now - left.before, '', 0) + ' points on the left</span></div>' + leg('Left, operated', left.now, left.before, true) + leg('Right', 100 - left.now, 100 - left.before) +
          '<div class="rt-step"><span>Step length, left minus right</span><span>' + U.signed(step.now, 'cm', 0) + ', before ' + step.before + ' cm</span></div></div>' +
        (cut ? '<div class="card rt-clip mv-clip">' + shot('cut', cut, cutKey(cut), 'Watch the cut') + '<div><b>' + cut.what + '</b><span class="row-sub">' + F.join(cut.drill.name, cut.time + ' into the drill') + '</span></div></div>' : '') + '</div></div></section>';
    }
    /* both legs on one scale, one row per measure; the band is the 8 degrees that count as a change. Each row opens the page behind it */
    function legsPart() {
      var ID = [[/Drop-jump knee bend/, 'djk'], [/Drop-jump knee inward/, 'dji'], [/hip flexion/, 'ssh'], [/Split-squat depth/, 'ss'], [/Plant-knee bend/, 'pk'], [/inward at plant/, 'pi']], N = B.NOISE, top = N + 4;
      var rows = B.rtp.sides.map(function (s) { var id = ID.filter(function (x) { return x[0].test(s.label); })[0][1]; return { t: B.TRACK.filter(function (t) { return t.id === id; })[0], legs: [['L', s.preL, s.L], ['R', s.preR, s.R]].map(function (x) { return { g: x[0], was: x[1], now: x[2], by: x[2] - x[1], out: Math.abs(x[2] - x[1]) >= N }; }) }; });
      var out = rows.filter(function (r) { return r.legs.some(function (l) { return l.out; }); }).length, at = function (v) { return (50 + 50 * Math.max(-top, Math.min(top, v)) / top).toFixed(1) + '%'; };
      var num = function (l) { return '<span class="rt-num' + (l.out ? ' rtp' : '') + '"><span>' + l.was + '° → <b>' + l.now + '°</b></span><em>' + (l.by ? U.signed(l.by, '°', 0) : '0°') + '</em></span>'; };
      return '<section class="page-section"><div class="sec-head"><h2 class="sec-title">Each leg against before the injury</h2><span class="soft">' + (out ? out + ' of ' + rows.length + ' measures changed by ' + N + '° or more' : 'Everything is within ' + N + '° of before the injury') + '</span></div><div class="card rt-legs"><div class="rt-row head"><span>Measure</span><span class="rt-scale" aria-hidden="true">' + [-N, 0, N].map(function (v) { return '<i style="left:' + at(v) + '">' + (v ? U.signed(v, '°', 0) : '0°') + '</i>'; }).join('') + '</span><span><i class="rt-key l"></i>Left, operated</span><span><i class="rt-key r"></i>Right</span></div>' +
        rows.map(function (r) {
          return '<button class="rt-row" type="button" ' + behind(p, r.t) + '><span>' + r.t.label + '<small>' + r.t.where + '</small></span><span class="rt-plot" aria-hidden="true"><s style="left:' + at(-N) + ';right:' + at(-N) + '"></s><u></u>' + r.legs.map(function (l) { return '<span class="' + (l.out ? 'out' : l.g === 'L' ? 'l' : 'r') + '"><i style="left:' + at(Math.min(0, l.by)) + ';width:' + (50 * Math.min(top, Math.abs(l.by)) / top).toFixed(1) + '%"></i><b style="left:' + at(l.by) + '"></b></span>'; }).join('') + '</span>' + r.legs.map(num).join('') + '</button>'; }).join('') + '</div>' +
        '<p class="chart-note">The band is ' + N + '° either side of before the injury. Less than ' + N + '° is within measurement noise. Select a row to open it.</p></section>';
    }
  }

  var CACHE = {};
  function forPlayer(p) {
    return CACHE[p.id] || (CACHE[p.id] = [movement(p), p.gps ? load(p) : null, allDrills(p)].concat(B.movement(p).by.map(function (x) { return oneDrill(p, x); }), ['cut', 'decel', 'landing', 'running', 'strike'].map(function (a) { return quick(p, a); }), [sides(p), gym(p), comeback(p), time(p)]).filter(Boolean));
  }

  /* ---- render one section -------------------------------------------------------------------- */
  function leadOf(s, ctx) {
    var c = s.clip; if (!c) return '<p class="rpt-answer">' + s.a + '</p>';
    var e = B.eventsOf(ctx.pl, c.area)[c.i];
    return '<div class="rpt-lead"><p class="rpt-answer">' + s.a + '</p>' + window.BioClip.thumb({ id: ctx.pl.id, area: c.area, i: c.i, key: c.key, title: s.clipTitle, tag: U.drill(e.drill, { tip: false }),
      close: s.group === 'biomech', meta: (s.clipTitle.indexOf(e.what) < 0 ? e.what + ' · ' : '') + e.time + ' into the drill', label: 'Watch ' + s.clipTitle }) + '</div>';
  }
  function render(s, ctx) {
    if (s.page) return s.body(ctx);                                      // Movement, Load, the drills and Biomechanics draw their own cards
    return '<article class="rpt" data-section="' + s.id + '"><header class="rpt-head"><div class="rpt-q"><span class="eyebrow">' + s.tab + '</span><h3 class="rpt-title">' + s.q + '</h3></div><div class="rpt-tags">' + U.tag(s.level, { quiet: true }) + '</div></header>' +
      leadOf(s, ctx) + s.body(ctx) +
      (s.clips && s.clips.length ? '<div class="rpt-block"><div class="rpt-bhead"><span class="eyebrow">' + (s.clipsHead || 'Moments to watch') + '</span>' + (s.clipsNote ? '<span class="soft">' + s.clipsNote + '</span>' : '') + '</div><div class="grid rpt-clips">' +
        s.clips.map(function (c) { return '<div class="span-3">' + window.BioClip.thumb({ id: ctx.pl.id, area: c.area, i: c.i, key: c.key, title: c.title, meta: c.meta, close: s.group === 'biomech', label: 'Play ' + c.title }) + '</div>'; }).join('') + '</div></div>' : '') +
      (s.coach || s.limits ? '<div class="rpt-callouts">' + (s.coach ? '<div class="rpt-call coach"><span class="eyebrow">For the coach</span><p>' + s.coach + '</p></div>' : '') + (s.limits ? '<div class="rpt-call limits"><span class="eyebrow">How to read it</span><p>' + s.limits + '</p></div>' : '') + '</div>' : '') +
    '</article>';
  }
  return { forPlayer: forPlayer, render: render, furthest: furthest, quality: quality, QUALITY: QUALITY, cutKey: cutKey, cutRep: cutRep, legsOf: legsOf, measuresOf: measuresOf, biomechTop: biomechTop, notesOf: notesOf, momentsOf: momentsOf, attention: attention, pitchOf: pitchOf, chipsOf: chipsOf, cutOf: cutOf, stopRep: stopRep, runRep: runRep };
})();
