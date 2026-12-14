/* Sessions · one practice session, in two parts.
   Session overview: what the squad did, who needs a look, each drill against a match. Drawn once, always
   the whole session. A drill card only jumps to the breakdown with that drill chosen.
   Performance breakdown: one selector (?drill=D1…D4, pinned while its section is on screen) sets everything
   inside it; the squad table also switches between load, movement and biomechanics (?show=). */
(function () {
  var F = MeridianFormat, B = window.BIO, S = B.session, U = window.BioUI, Fd = window.BioFindings, A = window.BioAttention, val = U.val, has = B.has, $ = function (id) { return document.getElementById(id); };
  U.setNav();
  var Q = new URLSearchParams(location.search), cur = Q.get('drill'); if (!B.DRILL[cur]) cur = 'all';
  var show = ['load', 'movement', 'biomech'].indexOf(Q.get('show')) > -1 ? Q.get('show') : 'load', place = U.placeBack(), was = (place && place.state) || {}, role = was.role || 'all', sort = was.sort || null;
  /* which session: the design system's standard Select, one line per session. Only the ones with data can be chosen */
  $('sessionPick').dataset.value = S.id;
  $('sessionPick').querySelector('.dd-menu').innerHTML = B.sessions.map(function (x) {
    return '<button class="dd-opt" type="button" data-value="' + x.id + '"' + (x.ready ? '' : ' disabled') + '>' + F.join(x.type, x.title) + '</button>';
  }).join('');
  window.MeridianDropdown.init($('sessionPick'));
  $('pageSub').textContent = F.join(S.title, B.players.length + ' players', S.minutes + ' min of drills in a ' + S.elapsed + ' min session', S.venue);
  function n0(v) { return has(v) ? F.num(v) : F.MISSING; }
  function n1(v) { return has(v) ? F.num(v, { dp: 1 }) : F.MISSING; }
  function data() { return B.players.map(function (p) { var m = B.movement(p, cur); return m ? { p: p, m: m, d: cur } : null; }).filter(Boolean); }
  function avg(list, k) { return B.mean(list.map(function (r) { return r.m[k]; })); }
  function best(list, f, low) { var R = list.filter(function (x) { return has(f(x)); }); return R.length ? R.reduce(function (a, b) { return (low ? f(b) < f(a) : f(b) > f(a)) ? b : a; }) : null; }

  /* ---- overview: the drills, in order, each measure as a bar. All per minute, because the drills run from 15 to
     30 minutes and a total would only reward the longest. One scale per measure, the same on all four cards. ---- */
  var SNAP = [
    { label: 'metres', dp: 0, get: function (m) { return m.mpm; } },
    { label: 'acc + dec', dp: 1, get: function (m) { return m.adMin; } },
    { label: 'm above 19.8 km/h', dp: 1, get: function (m) { return has(m.above) ? m.above / m.min : null; } },
    { label: 'changes of direction', dp: 2, get: function (m) { return has(m.cod) ? m.cod / m.min : null; } }
  ];
  function scaleTop(v) { var k = Math.pow(10, Math.floor(Math.log10(v))); return [1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10, 12].filter(function (x) { return x * k >= v * 1.08; })[0] * k; }   // a round number with room above the tallest bar
  function renderDrills() {
    var V = SNAP.map(function (q) { return B.drills.map(function (d) { return B.mean(B.players.map(function (p) { var m = B.movement(p, d.id); return m ? q.get(m) : null; }).filter(has)); }); });
    var top = V.map(function (r) { return scaleTop(Math.max.apply(null, r)); });
    $('drillCards').innerHTML = B.drills.map(function (d, j) {
      return '<a class="card span-6 drill-card snap-card" href="index.html?drill=' + d.id + '#breakdown" data-drill="' + d.id + '"><span class="snap-head"><span class="row-title">' + d.name + '</span><span class="pill outline">' + d.min + ' min</span></span>' +
        '<span class="row-sub">' + d.goal + '</span><span class="snap">' + SNAP.map(function (q, i) {
          return '<span class="snap-m"><span class="snap-plot"><span class="snap-y" aria-hidden="true"><i>' + F.num(top[i], { dp: top[i] < 1 ? 1 : 0 }) + '</i><i>0</i></span><span class="snap-track"><span class="snap-bar" style="height:' + (100 * V[i][j] / top[i]).toFixed(1) + '%"><b>' + F.num(V[i][j], { dp: q.dp }) + '</b></span></span></span><span class="snap-k">' + q.label + '<small>per min</small></span></span>';
        }).join('') + '</span><span class="link drill-go">View drill breakdown<i class="ph ph-arrow-down-right"></i></span></a>';
    }).join('');
  }
  function renderSeg() {
    $('drillSeg').innerHTML = [{ id: 'all', name: 'Whole session' }].concat(B.drills).map(function (d) { return '<button class="tab' + (d.id === cur ? ' active' : '') + '" type="button" data-drill="' + d.id + '" aria-pressed="' + (d.id === cur) + '">' + d.name + '</button>'; }).join('');
  }

  /* the numbers of one drill, beside its video; or the averages of the whole session, beside the highs and lows */
  function renderKpis() {
    var L = data(), all = cur === 'all', t = best(L, function (r) { return r.m.topSpeed; });
    $('breakMain').classList.toggle('side', all);
    $('sumTitle').textContent = all ? 'Whole session' : B.DRILL[cur].name;
    $('sumNote').textContent = all ? 'Squad averages and individual extremes' : F.join(St.has(cur) ? B.DRILL[cur].key : F.join('Squad averages', B.DRILL[cur].format), L.length < B.players.length ? L.length + ' of ' + B.players.length + ' players' : null);
    var side = $('kpiSide'); $('kpis').hidden = all || !!side; $('kpis').innerHTML = ''; $('averages').hidden = !all; $('averages').innerHTML = all ? averages(L, t) : '';       // beside the video, unless key moments sit there
    if (all) return;
    $('kpis').className = St.has(cur) ? 'po' : 'kpis';
    if (St.has(cur)) { $('kpis').innerHTML = physical(L, t); return; }
    (side || $('kpis')).innerHTML = [
      { n: F.num(Math.round(avg(L, 'distance'))), label: 'Distance, m', sub: 'per player' },
      { n: Math.round(avg(L, 'above')), label: 'Above 19.8 km/h, m', sub: 'per player' },
      { n: Math.round(avg(L, 'ad')), label: 'Accelerations + decelerations', sub: 'per player' },
      { n: Math.round(avg(L, 'cod')), label: 'Changes of direction', sub: 'per player' },
      { n: n1(avg(L, 'hi')), label: 'High-intensity cuts', sub: 'per player' },
      { n: n1(t.m.topSpeed), label: 'Top speed, km/h', sub: t.p.name + ' ' + U.drill(B.DRILL[cur]) }
    ].map(function (k) { return '<div class="kpi"><div class="kpi-num">' + k.n + '</div><div class="kpi-label">' + k.label + '</div><div class="kpi-sub">' + k.sub + '</div></div>'; }).join('');
  }
  /* a drill with a story: the same six numbers as three questions. Blue is high-speed running, in the distance and on the speed line */
  function physical(L, t) {
    var far = Math.round(avg(L, 'distance')), fast = Math.round(avg(L, 'above')), share = 100 * fast / far, HS = 19.8, MAX = 40, at = function (v) { return (100 * v / MAX).toFixed(1) + '%'; };
    var acts = [['Accelerations + decelerations', avg(L, 'ad'), 0], ['Changes of direction', avg(L, 'cod'), 0], ['High-intensity cuts', avg(L, 'hi'), 1]], top = boardTop(Math.max.apply(null, acts.map(function (a) { return a[1]; })));
    var card = function (q, sub, body, note) { return '<div class="card span-4 po-card"><div><h4 class="po-q">' + q + '</h4><span class="soft">' + sub + '</span></div>' + body + '<p class="po-note">' + note + '</p></div>'; };
    return '<div class="sec-head"><h3 class="sec-title">Physical output</h3><span class="soft">' + F.join('Squad averages per player', B.DRILL[cur].min + ' min') + '</span></div><div class="grid">' +
      card('How far?', 'Average per player', '<div><div class="po-big">' + F.num(far) + ' <small>m</small></div><span class="po-k">Total distance</span></div><div class="po-far"><span class="po-col" aria-hidden="true"><i style="height:' + share.toFixed(1) + '%"></i></span>' +
        '<span class="po-of"><b>' + F.num(fast) + ' m</b><span>Above ' + HS + ' km/h</span><span>' + share.toFixed(1) + '% of the total</span></span></div>', 'High-speed distance is part of the total.') +
      card('How many actions?', 'Average per player', '<div class="po-acts">' + acts.map(function (a) { var w = (100 * a[1] / top).toFixed(1) + '%'; return '<div class="po-act"><span>' + a[0] + '</span><b>' + (a[2] ? n1(a[1]) : Math.round(a[1])) + '</b><span class="po-line" aria-hidden="true"><i style="width:' + w + '"></i></span></div>'; }).join('') + '</div>', 'Same scale for all three: 0–' + top + ' per player.') +
      card('How fast?', 'Fastest player', '<div><div class="po-big">' + n1(t.m.topSpeed) + ' <small>km/h</small></div><a class="po-who" href="' + U.playerUrl(t.p.id) + '&g=running&s=load"><b>' + t.p.name + '</b><span>' + t.p.pos + '</span></a></div>' +
        '<div class="po-speed"><div class="po-axis" aria-hidden="true"><span class="zone" style="left:' + at(HS) + '"></span><span class="now" style="left:' + at(t.m.topSpeed) + '"></span></div><div class="po-ticks" aria-hidden="true">' + [0, 10, 20, 30, 40].map(function (v) { return '<i style="left:' + at(v) + '">' + v + '</i>'; }).join('') + '</div></div>', 'Blue is high-speed running, above ' + HS + ' km/h, as in How far?') + '</div>';
  }
  function averages(L, t) {
    var dist = avg(L, 'distance'), fast = avg(L, 'above');
    var most = function (k) { return B.drills.reduce(function (m, d) { var f = function (x) { return B.mean(B.players.map(function (p) { var y = B.movement(p, x.id); return y ? y[k] : null; })); }; return f(d) > f(m) ? d : m; }); };
    var where = ['distance', 'above', 'ad', 'cod', 'hi'].map(most), same = where.every(function (d) { return d === where[0]; });     // one line when a single drill added the most of everything
    var tail = function (i) { return same ? '' : '<small>most in ' + where[i].name + '</small>'; };
    var row = function (n, label, i) { return '<div class="av-row"><b>' + n + '</b><span>' + label + tail(i) + '</span></div>'; };
    return '<h4 class="sub-title">Squad averages</h4><div class="card av-card"><span class="av-k">Distance' + tail(0) + '</span><div class="av-big">' + F.num(Math.round(dist)) + ' m</div><div class="av-of">' + Math.round(fast) + ' m above 19.8 km/h' + tail(1) + '</div>' +
      '<div class="av-bar" aria-hidden="true"><span style="width:' + (100 * fast / dist).toFixed(1) + '%"></span></div><span class="av-note">High-speed running is included in distance</span><div class="av-rows">' +
      row(Math.round(avg(L, 'ad')), 'Accelerations + decelerations', 2) + row(Math.round(avg(L, 'cod')), 'Changes of direction', 3) + row(n1(avg(L, 'hi')), 'High-intensity cuts', 4) + '</div>' +
      (same ? '<span class="av-most">' + where[0].name + ' added the most to every one of these</span>' : '') + '</div>' +
      '<div class="card av-card av-peak"><span class="av-k">Session peak speed</span><div class="av-mid">' + val(t.m.topSpeed, 'km/h', 1) + '</div><span class="av-note">' + F.join(t.p.name, t.m.topSpeedIn && t.m.topSpeedIn.name) + '</span></div>';
  }

  /* ---- overview: the players who moved from their own normal; choosing one shows the comparison beside the list ---- */
  var LOOK = [], look = null, HUE = { outside: 'var(--status-review)', rtp: 'var(--status-partial)', better: 'var(--status-plan)' };
  function renderLook() {
    LOOK = B.players.map(A.of).filter(function (x) { return x.status !== 'normal'; }).sort(function (a, b) { return B.RANK[b.status] - B.RANK[a.status]; }).map(function (x) {
      var ch = B.changesOf(x.p); return Object.assign({ facts: [x.lead].concat(ch.filter(function (c) { return c !== x.lead; }).slice(0, 1)), rest: Math.max(0, ch.length - 2) }, x); });
    var num = function (c, v) { return v === c.normal ? U.norm(v, c.t.unit, c.t.dp) : val(v, c.t.unit, c.t.dp); }, fact = function (k, v) { return '<span class="nl-k">' + k + '</span><span class="nl-v">' + v + '</span>'; };
    $('look').innerHTML = '<div class="nl-list" role="group" aria-label="Players">' + LOOK.map(function (x) {
      var p = x.p, f = x.facts.map(function (c) { return fact(F.join(nameOf(c), c.side && (c.side === 'L' ? 'Left' : 'Right')), num(c, c.normal) + ' → ' + num(c, c.now)); });
      if (p.rtp) f.push(fact('Rehab stage', stageOf(B.weeksOf(p).slice(-1)[0])));
      return '<button class="card nl-card" type="button" data-look="' + p.id + '" style="--nl:' + HUE[x.status] + '"><span class="nl-top"><b>' + p.name + '</b><span>' + p.code + '</span><span class="nl-pos">' + p.pos + '</span></span><span>' + U.tag(x.status) + '</span><span class="nl-facts">' + f.join('') + '</span></button>';
    }).join('') + '</div><div class="card nl-panel" id="lookPanel" aria-live="polite"></div>';
    $('lookCount').textContent = (B.players.length - LOOK.length) + ' players within their normal';
    pickLook(LOOK.some(function (x) { return x.p.id === was.look; }) ? was.look : LOOK[0].p.id);
    renderMatch();
  }
  function nameOf(c) { return c.t.label.replace(': ', ' '); }
  function short(c) { return c.t.unit === '°' || c.t.unit === '%' ? c.t.unit : ''; }               // a longer unit goes in the line under the title, not on the bars
  function stageOf(w) { return w.stage.replace(/ \(.*/, '').replace(/ · (.)/, function (m, c) { return ' · ' + c.toUpperCase(); }); }
  /* the chosen player against their own normal: two bars per measure; a rehab stage, which is not a number, as its last steps */
  function pickLook(id) {
    look = id; var x = LOOK.filter(function (y) { return y.p.id === id; })[0], p = x.p, base = p.rtp ? 'Before injury' : 'Own normal';
    [].forEach.call($('look').querySelectorAll('[data-look]'), function (b) { var on = b.dataset.look === id; b.classList.toggle('active', on); b.setAttribute('aria-pressed', on); });
    var tile = function (title, sub, body) { return '<div class="nl-tile"><span class="row-title">' + title + '</span><span class="nl-sub">' + sub + '</span>' + body + '</div>'; };
    var bars = function (c) {
      var u = short(c), hi = Math.max(c.normal, c.now), top = c.t.unit === '%' ? 100 : [2, 4, 10, 20, 30, 40, 60, 80, 100, 120, 160, 200].filter(function (t) { return t >= hi * 1.05; })[0], bar = function (v, k, cls) {
        return '<span class="nl-col"><span class="nl-bar ' + cls + '" style="height:' + (100 * v / top).toFixed(1) + '%"><b>' + (v === c.normal ? U.norm(v, u, c.t.dp) : val(v, u, c.t.dp)) + '</b></span><span class="nl-x">' + k + '</span></span>'; };
      return '<div class="nl-plot"><span class="nl-grid" aria-hidden="true">' + [top, top / 2, 0].map(function (t) { return '<i><em>' + t + '</em></i>'; }).join('') + '</span>' + bar(c.normal, base, '') + bar(c.now, 'Today', 'now') + '</div>';
    };
    var steps = function () {
      return '<ol class="nl-steps">' + B.weeksOf(p).slice(-4).map(function (w) { return '<li' + (w.i === 0 ? ' class="now"' : '') + '><span>' + stageOf(w) + '</span><em>' + (w.i === 0 ? 'This week' : -w.i + (w.i === -1 ? ' week ago' : ' weeks ago')) + '</em></li>'; }).join('') + '</ol>'; };
    var P = $('lookPanel'); P.style.setProperty('--nl', HUE[x.status]);
    P.innerHTML = '<div class="nl-head"><div><span class="nl-name">' + p.name + '</span><span class="nl-sub">' + F.join(p.pos, p.rtp ? 'Compared with before the injury' : 'Compared with own normal') + '</span></div>' + U.tag(x.status) + '</div><div class="nl-tiles">' +
      x.facts.map(function (c) { return tile(nameOf(c), F.join(c.side ? (c.side === 'L' ? 'Left leg' : 'Right leg') : c.t.where, short(c) ? null : c.t.unit), bars(c)); }).join('') + (p.rtp ? tile('Rehab stage', 'Last 4 weeks', steps()) : '') + '</div>' +
      '<a class="link drill-go nl-go" href="' + U.playerUrl(p.id) + '&s=' + x.open + '"><span>Open player session' + (x.rest ? '<small>' + x.rest + ' more ' + (x.rest === 1 ? 'change' : 'changes') + ' there</small>' : '') + '</span><i class="ph ph-arrow-down-right"></i></a>';
  }
  function renderMatch() {
    var M = [['distance', 'refMpm', 'Distance'], ['above', 'refHs', 'High-speed running'], ['ad', 'refAd', 'Accelerations + decelerations']].map(function (m) { return { label: m[2], rows: B.drills.map(function (d) { return { label: d.name, v: St.matchOf(d.id)(m[0], m[1]) }; }) }; });
    $('match').innerHTML = M.map(function (m) { return '<div class="card span-4 match-card"><span class="row-title">' + m.label + '</span>' + window.BioCharts.matchRows(m.rows) + '</div>'; }).join('');
    /* the takeaway: every measure no drill took to match rate, and the drill that came closest */
    var short = M.filter(function (m) { return m.rows.every(function (r) { return r.v < 100; }); }).map(function (m) { var c = m.rows.reduce(function (a, b) { return b.v > a.v ? b : a; }); return 'No drill reached match rate for ' + m.label.toLowerCase() + '. ' + c.label + ' came closest, at ' + c.v + '%.'; });
    $('matchSay').textContent = short.length ? short.join(' ') : 'At least one drill reached match rate on every measure.';
  }

  /* ---- highs and lows: how far apart the squad was, on one line per measure. Each end opens the player, or the rep itself ---- */
  function renderHighs() {
    var L = data(), all = cur === 'all';
    function rep(p, area, e, key) { return e ? U.repUrl(p.id, area, e.i, key) : U.playerUrl(p.id); }
    var here = function (r, k) { return r.m[k + 'In'] || B.DRILL[cur]; }, what = function (d, e) { return all ? F.join(d.short, e.what) : e.what; };     // inside a drill its name goes without saying
    function measure(label, unit, f, end, words) {
      var lo = best(L, f, true), hi = best(L, f); if (!lo) return '';
      return card(label, unit, Object.assign({ x: f(lo), word: words ? words[0] : 'Lowest', p: lo.p }, end(lo)), Object.assign({ x: f(hi), word: words ? words[1] : 'Highest', p: hi.p }, end(hi)));
    }
    /* three round ticks with both ends inside them: 24 · 28 · 32 */
    function ticks(lo, hi) { var h = [0.5, 1, 2, 4, 5, 8, 10, 15, 20, 25, 50, 100].filter(function (s) { return Math.floor(lo / s) * s + 2 * s >= hi; })[0], a = Math.floor(lo / h) * h; return [a, a + h, a + 2 * h]; }
    function card(label, unit, l, r) {
      var T = ticks(l.x, r.x), at = function (x) { return (100 * (x - T[0]) / (T[2] - T[0])).toFixed(1) + '%'; }, num = function (x) { return F.num(x, { dp: x % 1 ? 1 : 0 }).replace('-', '−'); };
      var end = function (e, c) { return '<a class="rg-end' + c + '" href="' + e.href + '"><span class="rg-word">' + e.word + '</span><b>' + e.n + '</b><span class="rg-who">' + (all ? F.join(e.p.name, e.p.pos) : e.p.name + '<span>' + e.p.pos + '</span>') + '</span></a>'; };
      return '<div class="card ' + (all ? 'span-12' : 'span-4') + ' rg"><div class="rg-head"><span class="row-title">' + label + '</span><span class="soft">' + unit + '</span></div><div class="rg-ends">' + end(l, '') + end(r, ' r') + '</div>' +
        '<div class="rg-line" aria-hidden="true"><span style="left:' + at(l.x) + ';right:calc(100% - ' + at(r.x) + ')"></span></div><div class="rg-ticks" aria-hidden="true">' + T.map(function (x) { return '<i>' + num(x) + '</i>'; }).join('') + '</div>' +
        (l.foot || r.foot ? '<div class="rg-foot"><span>' + (l.foot || '') + '</span><span>' + (r.foot || '') + '</span></div>' : '') + '</div>';
    }
    var html = measure('Top speed', 'km/h', function (r) { return r.m.topSpeed; }, function (r) { var d = here(r, 'topSpeed'), e = Fd.runRep(r.p, d); return { n: n1(r.m.topSpeed), foot: what(d, e), href: rep(r.p, 'running', e, 'top_speed') }; }) +
      measure('Hardest braking', 'm/s²', function (r) { return has(r.m.maxDecel) ? -r.m.maxDecel : null; }, function (r) { var d = here(r, 'maxDecel'), e = Fd.stopRep(r.p, d); return { n: '−' + n1(r.m.maxDecel), foot: what(d, e), href: rep(r.p, 'decel', e, 'dec_peak') }; }, ['Strongest peak', 'Least intense peak']) +
      measure('Metres per minute', 'm/min', function (r) { return all ? r.m.avgMpm : r.m.mpm; }, function (r) { return { n: n0(all ? r.m.avgMpm : r.m.mpm), foot: all ? 'Whole session' : null, href: U.playerUrl(r.p.id) + (all ? '&g=running&s=load' : '&g=drills&s=drill-' + cur) }; });
    /* joint angles: the sheet's number for this drill, and the clip behind it */
    var areaOf = function (q) { return B.DEF[q] ? B.DEF[q].area : 'landing'; };
    function angles(label, q) {
      var R = []; L.forEach(function (r) { var x = Fd.quality(r.p, q, cur); if (x.pair) { if (has(x.l)) R.push({ p: r.p, v: x.l, leg: 'L', n: x.nL }); if (has(x.r)) R.push({ p: r.p, v: x.r, leg: 'R', n: x.nR }); } else if (has(x.v)) R.push({ p: r.p, v: x.v, n: x.n }); });
      if (R.length < 2) return '';
      var end = function (low) {
        var r = best(R, function (x) { return x.v; }, low), key = B.DEF[q] ? q : q + r.leg, e = Fd.furthest(r.p, key, { drill: B.DRILL[cur], leg: B.DEF[q] && r.leg });
        return { x: r.v, word: low ? 'Lowest' : 'Highest', p: r.p, n: val(r.v, '°', 0) + (r.leg ? ' ' + U.legWord(r.leg) : ''), foot: has(r.n) ? (r.p.rtp ? 'Before injury ' : 'Normal ') + U.norm(r.n, '°', 0) : null, href: rep(r.p, areaOf(q), e, key) };
      };
      return card(label, 'degrees', end(true), end(false));
    }
    /* only inside a drill: across a session the highest angle is often just that player's normal, and Who needs a look shows the real changes */
    if (!all) html += angles('Knee inward at foot plant', 'cut_in_knee') + angles('Knee inward on landing', 'lan_in') + angles('Knee bend when braking', 'dec_knee') + angles('Support-knee bend at ball contact', 'str_knee');
    $('highs').innerHTML = html;
    $('highsNote').textContent = all ? '' : 'Lowest and highest player in ' + B.DRILL[cur].name + ' · angles are drill averages · select a player to open it';
  }

  /* ---- every player: load, movement or biomechanics, for the session or one drill ----
     A column reads a row {p, m, d}: d is 'all' or a drill, so the rows that open under a player use the same columns.
     head: the plain name (keeps the sorting when the drill changes) · hd: what the header shows · bar: draws a bar under the number ---- */
  var NUM = function (head, f, o) { return Object.assign({ head: head, get: f, text: n0 }, o || {}); };
  var UN = function (t) { return '<span class="vt-u">' + t + '</span>'; };                  // a unit keeps its own lower case
  function qOf(r, q) { return Fd.quality(r.p, q, r.d === 'all' ? null : r.d); }
  function columns() {
    var all = cur === 'all';
    if (show === 'load') return [NUM('Minutes', function (r) { return r.m.min; }, { hd: 'Min', quiet: true }), NUM('Distance, m', function (r) { return r.m.distance; }, { hd: 'Distance · ' + UN('m'), k: 'distance', bar: true }), NUM('m per min', function (r) { return r.d === 'all' ? r.m.avgMpm : r.m.mpm; }, { hd: UN('m') + ' / min' }),
      NUM('Above 19.8 km/h, m', function (r) { return r.m.above; }, { hd: 'Above 19.8 ' + UN('km/h · m'), k: 'above', bar: true }), NUM('Sprint, m', function (r) { return r.m.sprint; }, { hd: 'Sprint · ' + UN('m'), k: 'sprint', bar: true }),
      NUM('Accelerations', function (r) { return r.m.accels; }, { hd: 'Acc', tip: 'Accelerations', k: 'accels' }), NUM('Decelerations', function (r) { return r.m.decels; }, { hd: 'Dec', tip: 'Decelerations', k: 'decels' }), NUM('Acc + dec per min', function (r) { return r.d === 'all' ? r.m.avgAdMin : r.m.adMin; }, { hd: 'Acc + dec / min', text: function (v) { return has(v) ? v.toFixed(2) : F.MISSING; } })];
    if (show === 'movement') return [NUM('Changes of direction', function (r) { return r.m.cod; }, { k: 'cod', bar: true }), NUM('Planted left', function (r) { return r.m.plantL; }, { text: function (v) { return has(v) ? v + '%' : F.MISSING; }, hot: all ? 'plantL' : null }), NUM('High-intensity cuts', function (r) { return r.m.hi; }, { k: 'hi', bar: true }),
      NUM('Into cuts, km/h', function (r) { return r.m.cin; }, { hd: 'Into cuts · ' + UN('km/h'), text: n1 }), NUM('Out of cuts, km/h', function (r) { return r.m.cout; }, { hd: 'Out of cuts · ' + UN('km/h'), text: n1 }), NUM('Top speed, km/h', function (r) { return r.m.topSpeed; }, { hd: 'Top speed · ' + UN('km/h'), k: 'topSpeed', text: n1, bar: true }), NUM('Braking, m/s²', function (r) { return r.m.maxDecel; }, { hd: 'Braking · ' + UN('m/s²'), k: 'maxDecel', text: function (v) { return has(v) ? '−' + n1(v) : F.MISSING; } })];
    var HEAD = { cut_in_knee: 'Knee inward at plant', cut_knee: 'Knee bend at plant', cut_trunk: 'Trunk lean at plant', dec_knee: 'Knee bend, braking', lan_in: 'Knee inward, landing', lan_knee: 'Knee bend, landing', str_knee: 'Support knee, ball contact', str_trunk: 'Trunk lean, ball contact', run_trunk: 'Trunk lean, top speed', run_step: 'Step length, L\u00a0−\u00a0R' };
    return bioKeys().map(function (q) {
      var x0 = Fd.quality(B.players[0], q);
      return { head: HEAD[q] + ', ' + x0.unit + (x0.pair ? ', left / right' : ''), hd: HEAD[q] + ' · ' + UN(x0.unit) + (x0.pair ? '<span class="vt-lr">left / right</span>' : ''), pair: x0.pair, q: q, get: function (r) { var x = qOf(r, q); return x.pair ? Math.max(has(x.l) ? x.l : -1, has(x.r) ? x.r : -1) : x.v; },
        html: function (r) { var x = qOf(r, q); return x.pair ? U.heatPair(x.l, x.r, x.nL, x.nR) : has(x.v) ? (q === 'run_step' ? U.signed(x.v, '', 0).trim() : U.heat(x.v, x.n)) : F.MISSING; } };
    });
  }
  function bioKeys() { var all = cur === 'all'; return Fd.QUALITY.filter(function (q) { return B.players.some(function (p) { var x = Fd.quality(p, q, all ? null : cur); return x.pair ? has(x.l) || has(x.r) : has(x.v); }) && !(all && (q === 'str_trunk' || q === 'cut_trunk' || q === 'lan_knee')); }); }
  function playerLink(p) { return U.playerUrl(p.id) + (cur !== 'all' ? '&g=drills&s=drill-' + cur : show === 'biomech' ? '&g=biomech' + (Fd.forPlayer(p).some(function (s) { return s.id === 'cut'; }) ? '&s=cut' : '') : '&g=running&s=' + (show === 'load' && p.gps ? 'load' : 'movement')); }

  /* ---- the squad as position boards: one measure, ranked inside each position, on one scale. The table keeps every measure ---- */
  var view = was.view === 'table' ? 'table' : 'boards', meas = Object.assign({ load: 'above', movement: 'cod', biomech: 'cut_in_knee' }, was.meas);
  function one(id, name, sub, unit, f, o) { return Object.assign({ id: id, name: name, sub: sub, unit: unit, dp: 0, read: function (r) { var v = f(r); return { v: v }; } }, o || {}); }
  function measures() {
    var all = cur === 'all', m = function (k) { return function (r) { return r.m[k]; }; };
    if (show === 'load') return [one('above', 'High-speed running', 'Metres above 19.8 km/h', 'm', m('above'), { k: 'above', said: 'high-speed distance' }), one('distance', 'Distance', 'Metres covered', 'm', m('distance'), { k: 'distance', said: 'distance' }), one('mpm', 'Distance per minute', 'Metres for every minute played', 'm', function (r) { return all ? r.m.avgMpm : r.m.mpm; }),
      one('sprint', 'Sprinting', 'Metres above 25.2 km/h', 'm', m('sprint'), { k: 'sprint', said: 'sprint distance' }), one('accels', 'Accelerations', 'Number of accelerations', '', m('accels'), { k: 'accels', said: 'accelerations' }), one('decels', 'Decelerations', 'Number of decelerations', '', m('decels'), { k: 'decels', said: 'decelerations' }),
      one('adMin', 'Accelerations + decelerations', 'For every minute played', '', function (r) { return all ? r.m.avgAdMin : r.m.adMin; }, { dp: 2 })];
    if (show === 'movement') return [one('cod', 'Changes of direction', 'Number of changes of direction', '', m('cod'), { k: 'cod', said: 'changes of direction' }), one('hi', 'High-intensity cuts', 'Number of high-intensity cuts', '', m('hi'), { k: 'hi', said: 'high-intensity cuts' }), one('plantL', 'Cuts planted on the left', 'Share of all changes of direction', '%', m('plantL')),
      one('cin', 'Speed into cuts', 'Average, km/h', 'km/h', m('cin'), { dp: 1 }), one('cout', 'Speed out of cuts', 'Average, km/h', 'km/h', m('cout'), { dp: 1 }), one('topSpeed', 'Top speed', 'Fastest moment, km/h', 'km/h', m('topSpeed'), { dp: 1 }), one('maxDecel', 'Hardest braking', 'Strongest deceleration, m/s²', 'm/s²', m('maxDecel'), { dp: 1, minus: true })];
    var NAME = { cut_in_knee: 'Knee inward at foot plant', cut_knee: 'Knee bend at foot plant', cut_trunk: 'Trunk lean at foot plant', dec_knee: 'Knee bend when braking', lan_in: 'Knee inward on landing', lan_knee: 'Knee bend on landing', str_knee: 'Support-knee bend at ball contact', str_trunk: 'Trunk lean at ball contact', run_trunk: 'Trunk lean at top speed', run_step: 'Step length, left minus right' };
    return bioKeys().map(function (q) {
      var x0 = Fd.quality(B.players[0], q);
      return { id: q, name: NAME[q], unit: x0.unit, dp: 0, bio: true, signed: q === 'run_step', sub: q === 'run_step' ? 'Centimetres, average' : 'Degrees, average' + (x0.pair ? ', on the leg furthest from normal' : ''), read: function (r) {
        var x = Fd.quality(r.p, q, all ? null : cur); if (!x.pair) return { v: x.v, n: q === 'run_step' ? null : x.n };
        var legs = [{ v: x.l, n: x.nL, leg: 'L' }, { v: x.r, n: x.nR, leg: 'R' }].filter(function (e) { return has(e.v); }), far = function (e) { return has(e.n) ? Math.abs(e.v - e.n) : -1; };
        return legs.sort(function (a, b) { return far(b) - far(a) || b.v - a.v; })[0] || { v: null }; } };
    });
  }
  function boardTop(v) { var k = Math.pow(10, Math.floor(Math.log10(v))); return Math.round([1, 1.2, 1.5, 2, 2.5, 3, 3.5, 4, 5, 6, 8, 10, 12].filter(function (x) { return x * k >= v * 1.03; })[0] * k * 100) / 100; }
  function select(host, value, opts) {                                            // the design system's Select, redrawn only when its list changes
    var key = opts.map(function (o) { return o[0]; }).join(); if (host.dataset.key === key && host.firstChild.dropdown.value === value) return; host.dataset.key = key;
    host.innerHTML = '<div class="dropdown" data-dropdown data-align="right" data-value="' + value + '"><button class="dd-btn wide" type="button"><span class="dd-value"></span><i class="ph ph-caret-down dd-caret"></i></button><div class="dd-menu">' + opts.map(function (o) { return '<button class="dd-opt" type="button" data-value="' + o[0] + '">' + o[1] + '</button>'; }).join('') + '</div></div>';
    window.MeridianDropdown.init(host.firstChild);
  }
  function renderBoards() {
    var M = measures(), m = M.filter(function (x) { return x.id === meas[show]; })[0] || M[0], all = cur === 'all';
    var R = data().map(function (r) { return Object.assign({ p: r.p, m: r.m }, m.read(r)); }), V = R.filter(function (r) { return has(r.v); });
    var top = m.unit === '%' ? 100 : boardTop(Math.max.apply(null, V.map(function (r) { return Math.max(Math.abs(r.v), r.n || 0); })) || 1), at = function (v) { return (100 * Math.abs(v) / top).toFixed(1) + '%'; };
    var text = function (r) { return (m.minus ? '−' : '') + (m.signed ? U.signed(r.v, m.unit, 0) : val(r.v, m.unit, m.dp)) + (r.leg ? ' ' + U.legWord(r.leg) : ''); };
    select($('measPick'), m.id, M.map(function (x) { return [x.id, x.name]; })); $('boardTitle').textContent = m.name; $('boardSub').textContent = m.sub;
    $('boardScale').textContent = 'Same scale on all three boards · 0–' + F.num(top, { dp: top % 1 ? 1 : 0 }) + (m.unit ? (m.unit === '°' || m.unit === '%' ? '' : ' ') + m.unit : '') + (V.some(function (r) { return has(r.n); }) ? ' · the mark is the player’s own normal' : '');
    $('boardGrid').innerHTML = Object.keys(B.roles).map(function (k) {
      var G = R.filter(function (r) { return r.p.role === k; }).sort(function (a, b) { return (has(b.v) ? Math.abs(b.v) : -1) - (has(a.v) ? Math.abs(a.v) : -1) || a.p.code.localeCompare(b.p.code); });
      return '<div class="card span-4 pb"><div class="pb-head"><span class="row-title">' + B.roles[k] + 's</span><span class="soft">' + G.length + (G.length === 1 ? ' player' : ' players') + '</span></div>' + G.map(function (r) {
        var st = B.statusOf(r.p), on = has(r.v);
        return '<a class="pb-row' + (st === 'outside' ? ' flag' : '') + '" href="' + playerLink(r.p) + '"><span class="pb-name">' + r.p.name + '</span><b>' + (on ? text(r) : F.MISSING) + '</b><span class="pb-sub">' + r.p.pos.replace(', playing ', ' · ') + status(st) + '</span>' +
          (on ? '<span class="pb-bar" aria-hidden="true"><i style="width:' + at(r.v) + '"></i>' + (has(r.n) ? '<u style="left:' + at(r.n) + '"></u>' : '') + '</span>' : '<span class="pb-none">' + (show === 'load' && !r.p.gps ? 'No load data · ' + r.m.min + ' min' : 'Not measured') + '</span>') + '</a>';
      }).join('') + '</div>';
    }).join('');
    /* where most of it happened: one sentence for the whole squad */
    var say = '';
    if (all && m.k) {
      var n = {}; V.forEach(function (r) { var d = r.m[m.k + 'In']; if (d && r.v) n[d.id] = (n[d.id] || 0) + 1; });
      var best1 = Object.keys(n).sort(function (a, b) { return n[b] - n[a]; })[0], of = V.filter(function (r) { return r.v; }).length;
      if (best1) say = B.DRILL[best1].name + ' added the most ' + m.said + ' for ' + (n[best1] === of ? 'every player with data.' : n[best1] + ' of the ' + of + ' players with data.');
    }
    $('boardNote').textContent = say; $('boardNote').hidden = !say;
  }
  function renderSquad() {
    renderTable(); renderBoards(); var b = view === 'boards';
    $('boards').hidden = !b; $('measPick').hidden = !b; $('tableBox').hidden = b;
    $('squadNote').textContent = 'Compare players' + (cur === 'all' ? '' : ' in ' + B.DRILL[cur].name) + ' · select a player to open their session';
    select($('viewPick'), view, [['boards', 'Position boards'], ['table', 'Full table']]);
  }

  /* ---- the squad as a table: every measure at once. Bars compare players inside one column, on that column's own scale,
     which stays the whole squad's when a position is chosen. The arrow opens a player's drills, in the same columns ---- */
  var opened = was.opened || [];
  function colTop(v) { var k = Math.pow(10, Math.floor(Math.log10(v || 1))); return [1, 1.2, 1.5, 2, 2.5, 3, 3.5, 4, 5, 6, 7, 8, 9, 10].filter(function (x) { return x * k >= v; })[0] * k; }
  function status(st) { return st === 'normal' ? '' : ' · <em class="' + U.LEVEL[st].badge + '">' + U.LEVEL[st].long + '</em>'; }
  function renderTable() {
    var all = cur === 'all', D = data(), L = D.filter(function (r) { return role === 'all' || r.p.role === role; }), C = columns();
    if (sort) { var c = C[sort.c]; L = L.slice().sort(function (a, b) { var x = c ? c.get(a) : a.p.code, y = c ? c.get(b) : b.p.code; if (c) { x = has(x) ? x : -Infinity; y = has(y) ? y : -Infinity; return (x - y) * sort.d; } return x.localeCompare(y) * sort.d; }); }
    C.forEach(function (c) { if (c.bar) c.top = colTop(Math.max.apply(null, D.map(function (r) { return c.get(r) || 0; }))); });
    $('squadHead').parentNode.classList.toggle('long', show !== 'load');
    $('squadHead').innerHTML = '<tr>' + [{ head: 'Player' }].concat(C).map(function (c, i) { var on = sort && sort.c === i - 1; return '<th class="sortable' + (i ? ' num' : '') + (c.bar ? ' has-bar' : '') + (on ? ' sorted' : '') + '" data-c="' + (i - 1) + '" tabindex="0"' + (c.tip ? ' data-tip="' + c.tip + '"' : '') + ' aria-sort="' + (on ? (sort.d > 0 ? 'ascending' : 'descending') : 'none') + '">' + (c.hd || c.head) + (on ? '<span class="sort-ic"><i class="ph ' + (sort.d > 0 ? 'ph-caret-up' : 'ph-caret-down') + '"></i></span>' : '') + '</th>'; }).join('') + (all ? '<th class="vt-act"><span class="vt-sr">Each drill</span></th>' : '') + '</tr>';
    $('squadBody').innerHTML = L.map(function (r) {
      var p = r.p, st = B.statusOf(p), isOpen = all && opened.indexOf(p.id) > -1;
      var row = '<tr class="clickable' + (st === 'outside' ? ' flag' : '') + (isOpen ? ' is-open' : '') + '" data-href="' + playerLink(p) + '" tabindex="0"><td><div class="cell-player"><span class="pc-ava">' + p.code + '</span><div><span class="pc-name">' + p.name + '</span><span class="pc-sub">' + p.pos.replace(', playing ', ' · ') + status(st) + '</span></div></div></td>' +
        C.map(function (c) {
          var v = c.get(r), hot = c.hot && !p.rtp && B.changesOf(p).some(function (x) { return x.key === c.hot; }), t = c.html ? c.html(r) : c.text(v);
          return '<td class="num' + (c.bar ? ' has-bar' : '') + (c.quiet ? ' quiet' : '') + '">' + (c.bar && has(v) ? '<b>' + t + '</b><span class="vt-bar" aria-hidden="true"><i style="width:' + (100 * v / c.top).toFixed(1) + '%"></i></span>' : hot ? '<b class="mr-out">' + t + '</b>' : t) + '</td>';
        }).join('') + (all ? '<td class="vt-act"><button class="icon-btn vt-open" type="button" data-open="' + p.id + '" aria-expanded="' + isOpen + '" aria-label="Each drill for ' + p.name + '"><i class="ph ph-caret-down"></i></button></td>' : '') + '</tr>';
      if (!isOpen) return row;
      return row + B.drillsOf(p).map(function (d, i, ds) {
        var x = { p: p, m: B.movement(p, d.id), d: d.id };
        return '<tr class="vt-sub' + (i === ds.length - 1 ? ' last' : '') + '"><td>' + d.name + '</td>' + C.map(function (c) { var t = c.html ? c.html(x) : c.text(c.get(x)); return '<td class="num">' + (c.k && r.m[c.k + 'In'] === d ? '<b>' + t + '</b>' : t) + '</td>'; }).join('') + '<td class="vt-act"></td></tr>';
      }).join('');
    }).join('') + '<tr class="squad-foot"><td>' + (role === 'all' ? 'Squad' : B.roles[role]) + ' median</td>' + C.map(function (c) {
      var md = function (f) { return B.median(L.map(f)); }; return '<td class="num">' + (c.pair ? U.pair(md(function (r) { return qOf(r, c.q).l; }), md(function (r) { return qOf(r, c.q).r; })) : c.q === 'run_step' ? U.signed(md(c.get), '', 0).trim() : c.text ? c.text(md(c.get)) : n0(md(c.get))) + '</td>'; }).join('') + (all ? '<td class="vt-act"></td>' : '') + '</tr>';
    var bio = show === 'biomech';
    $('heatKey').hidden = !bio; $('barKey').hidden = bio;
    $('tableNote').textContent = (all ? 'Use the arrow on a row to see each drill' + (bio ? '' : '; the drill with the most is in bold') + '. ' : bio ? 'Averages in ' + B.DRILL[cur].name + '. Key action: ' + B.DRILL[cur].key.toLowerCase() + '. ' : '') + (bio ? 'A dash means too far from the camera to measure, never zero.' : 'Missing values stay as dashes.');
    $('showSeg').innerHTML = [['load', 'Load'], ['movement', 'Movement'], ['biomech', 'Biomechanics']].map(function (c) { return '<button class="tab' + (show === c[0] ? ' active' : '') + '" type="button" data-show="' + c[0] + '" aria-pressed="' + (show === c[0]) + '">' + c[1] + '</button>'; }).join('');
    $('roleChips').innerHTML = [['all', 'All', B.players.length]].concat(Object.keys(B.roles).map(function (k) { return [k, B.roles[k] + 's', B.players.filter(function (p) { return p.role === k; }).length]; })).map(function (c) { return '<button class="fchip' + (role === c[0] ? ' active' : '') + '" type="button" data-role="' + c[0] + '" aria-pressed="' + (role === c[0]) + '">' + c[1] + ' · ' + c[2] + '</button>'; }).join('');
  }
  /* ---- what happened in the drill: its video; and, for a drill with a story, setup, moments, tempo, against a match ---- */
  var St = window.BioStory, story = St.bind($('storyVideo')), kneePick = St.bindKnee($('storyChange'), function () { return cur; }); kneePick.set(was.knee);
  function renderStory() {
    var on = St.has(cur), all = cur === 'all'; ['storySetup', 'storyEffort'].forEach(function (id) { $(id).hidden = !on; }); $('storyVideo').hidden = all;
    $('storySetup').innerHTML = on ? St.setup(cur) : ''; $('storyVideo').innerHTML = all ? '' : St.video(cur) + (on ? '' : '<div class="card span-4 stack"><span class="eyebrow">In this drill</span><div class="kpis kpis-2x2" id="kpiSide"></div></div>'); St.mount($('storyVideo')); $('storyEffort').innerHTML = on ? St.effort(cur) : ''; $('storyChange').hidden = !on; $('storyChange').innerHTML = on ? St.change(cur) : ''; if (on) story.reset();
  }
  function render() { renderSeg(); renderStory(); renderKpis(); renderHighs(); renderSquad(); }
  function keep() { var q = (cur === 'all' ? '' : '&drill=' + cur) + (show === 'load' ? '' : '&show=' + show); history.replaceState(null, '', 'index.html' + (q ? '?' + q.slice(1) : '')); }
  /* the view, the position and, where the new drill has that column too, the sorting all stay as they were */
  function choose(id) {
    var head = sort && sort.c >= 0 ? columns()[sort.c].head : null; cur = id;
    if (head) { var c = columns().map(function (x) { return x.head; }).indexOf(head); sort = c < 0 ? null : { c: c, d: sort.d }; }
    keep(); render();
  }
  function focusSeg() { $('drillSeg').querySelector('.active').focus({ preventScroll: true }); }
  /* Switching inside the breakdown: the selector does not move, and the section being read (the one filling most
     of the screen) stays where it is, although every drill has a different length. A section the new drill does
     not have gives way to the breakdown summary. */
  function pick(id) {
    var bar = $('breakBar'), parts = [].slice.call(document.querySelectorAll('#breakdown [data-part]')), y = window.scrollY, top = function (el) { return el.getBoundingClientRect().top; };
    var line = bar.getBoundingClientRect().bottom, pinned = top(bar) < 1, at = null, off = 0, most = 0;
    if (pinned) {
      parts.forEach(function (p) { if (p.hidden) return; var r = p.getBoundingClientRect(), seen = Math.min(r.bottom, window.innerHeight) - Math.max(r.top, line); if (seen > most) { most = seen; at = p; } });
      at = at || parts[parts.length - 1]; off = top(at) - line;
    }
    var whole = cur === 'all'; choose(id); focusSeg();
    if (pinned) {
      /* the whole session shows its averages and its highs and lows as one view: going in or out of it starts at the heading */
      if ((whole || id === 'all') && (at.id === 'sumPart' || at.id === 'highsPart')) { at = parts[0]; off = 0; }
      if (at.hidden) { at = parts[0]; off = 0; }                                          // parts[0] is the heading of the summary
      if (-off > at.offsetHeight - 120) { off = 0; if (at.id === 'sumPart') at = parts[0]; }                                          // read further down than this drill's section goes: start at its top
      y = Math.max(window.scrollY + top(at) - line - off, window.scrollY + top(parts[0]) - line);   // never back up into the overview
    }
    window.scrollTo({ top: y, behavior: 'instant' });
  }
  /* from a drill card: choose the drill, then go down to the breakdown */
  function open(id) {
    choose(id); focusSeg();
    $('breakdown').scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
  }
  $('drillCards').addEventListener('click', function (e) { var b = e.target.closest('[data-drill]'); if (b && !(e.metaKey || e.ctrlKey || e.shiftKey)) { e.preventDefault(); open(b.dataset.drill); } });
  $('look').addEventListener('click', function (e) { var b = e.target.closest('[data-look]'); if (b) pickLook(b.dataset.look); });
  $('drillSeg').addEventListener('click', function (e) { var b = e.target.closest('[data-drill]'); if (b && b.dataset.drill !== cur) pick(b.dataset.drill); });
  $('showSeg').addEventListener('click', function (e) { var b = e.target.closest('[data-show]'); if (b) { show = b.dataset.show; sort = null; keep(); renderSquad(); } });
  $('measPick').addEventListener('change', function (e) { meas[show] = e.detail.value; renderBoards(); });
  $('viewPick').addEventListener('change', function (e) { view = e.detail.value; renderSquad(); });
  $('roleChips').addEventListener('click', function (e) { var b = e.target.closest('[data-role]'); if (b) { role = b.dataset.role; renderTable(); } });
  function sortBy(e) { var th = e.target.closest('th[data-c]'); if (!th) return; var c = +th.dataset.c; sort = sort && sort.c === c ? { c: c, d: -sort.d } : { c: c, d: c < 0 ? 1 : -1 }; renderTable(); }
  $('squadHead').addEventListener('click', sortBy);
  $('squadHead').addEventListener('keydown', function (e) { if (e.key === 'Enter') sortBy(e); });
  function toggle(id) { var i = opened.indexOf(id); if (i < 0) opened.push(id); else opened.splice(i, 1); renderTable(); $('squadBody').querySelector('[data-open="' + id + '"]').focus({ preventScroll: true }); }
  function go(e) { var b = e.target.closest('[data-open]'); if (b) { if (e.type === 'click') toggle(b.dataset.open); return; } var tr = e.target.closest('tr[data-href]'); if (tr) location.href = tr.dataset.href; }
  $('squadBody').addEventListener('click', go);
  $('squadBody').addEventListener('keydown', function (e) { if (e.key === 'Enter') go(e); });
  renderDrills(); renderLook(); render();
  if (St.has(cur) && was.moment !== null && was.moment !== undefined) story.show(was.moment);
  U.keepPlace(function () { return { role: role, sort: sort, moment: St.has(cur) ? story.current() : null, look: look, view: view, meas: meas, opened: opened, knee: kneePick.current() }; });
  U.settle(place);
})();
