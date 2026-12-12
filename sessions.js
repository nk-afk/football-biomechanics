/* Sessions · one practice session: what the squad did (the drills), the highs and lows with the
   drill behind each, and every player. The drill switch (?drill=D1…D4) changes the numbers and
   the squad table; a drill card does the same. */
(function () {
  var F = MeridianFormat, B = window.BIO, S = B.session, U = window.BioUI, val = U.val, $ = function (id) { return document.getElementById(id); };
  U.setNav();
  var cur = new URLSearchParams(location.search).get('drill'); if (!B.DRILL[cur]) cur = 'all';
  var role = 'all';
  $('ctx').textContent = F.join(S.type, S.title);
  $('pageSub').textContent = F.join(S.title, B.players.length + ' players', S.minutes + ' min of drills in a ' + S.elapsed + ' min session', S.venue);
  function n1(v) { return val(v, '', 1).trim(); }
  function data() { return B.players.map(function (p) { var m = B.movement(p, cur); return m ? { p: p, m: m } : null; }).filter(Boolean); }
  function avg(list, k) { return B.mean(list.map(function (r) { return r.m[k]; })); }
  function best(list, f, low) { return list.reduce(function (a, b) { return (low ? f(b) < f(a) : f(b) > f(a)) ? b : a; }); }

  /* ---- the drills, in order, with what the squad averaged in each ---- */
  function renderDrills() {
    $('drillCards').innerHTML = B.drills.map(function (d) {
      var L = B.players.map(function (p) { return B.movement(p, d.id); }).filter(Boolean), a = function (k) { return B.mean(L.map(function (x) { return x[k]; })); };
      return '<button class="card span-3 stack drill-card' + (cur === d.id ? ' active' : '') + '" type="button" data-drill="' + d.id + '" aria-pressed="' + (cur === d.id) + '"><span class="toolbar"><span class="row-title">' + d.name + '</span><span class="soft">' + d.min + ' min</span></span>' +
        '<span class="row-sub">' + d.goal + '</span><span class="drill-nums"><span><b>' + Math.round(a('load')) + '</b> load</span><span><b>' + Math.round(a('mpm')) + '</b> m per min</span><span><b>' + Math.round(a('cod')) + '</b> changes of direction</span><span><b>' + Math.round(a('decels')) + '</b> decelerations</span></span></button>';
    }).join('');
    $('drillSeg').innerHTML = [{ id: 'all', name: 'Whole session' }].concat(B.drills).map(function (d) { return '<button class="tab' + (d.id === cur ? ' active' : '') + '" type="button" data-drill="' + d.id + '" aria-pressed="' + (d.id === cur) + '">' + d.name + '</button>'; }).join('');
  }

  function renderKpis() {
    var L = data(), all = cur === 'all', t = best(L, function (r) { return r.m.topSpeed; }), dr = function (m, k) { return all ? U.drill(m[k + 'In']) : U.drill(B.DRILL[cur]); };
    $('sumTitle').textContent = all ? 'Whole session' : B.DRILL[cur].name;
    $('sumNote').textContent = all ? 'Squad averages, with the drill that added the most' : F.join('Squad averages', B.DRILL[cur].format, L.length < B.players.length ? L.length + ' of ' + B.players.length + ' players' : null);
    var most = function (k) { return all ? 'Most in ' + U.drill(B.drills.reduce(function (m, d) { var f = function (x) { return B.mean(B.players.map(function (p) { var y = B.movement(p, x.id); return y ? y[k] : null; })); }; return f(d) > f(m) ? d : m; })) : 'per player'; };
    $('kpis').innerHTML = [
      { n: F.num(Math.round(avg(L, 'distance'))), label: 'Distance, m', sub: most('distance') },
      { n: Math.round(B.mean(L.map(function (r) { return r.m.hir + r.m.sprint; }))), label: 'Above 19.8 km/h, m', sub: most('hir') },
      { n: Math.round(avg(L, 'decels')), label: 'Decelerations', sub: most('decels') },
      { n: Math.round(avg(L, 'cod')), label: 'Changes of direction', sub: most('cod') },
      { n: F.num(Math.round(avg(L, 'load'))), label: 'Load', sub: most('load') },
      { n: n1(t.m.topSpeed), label: 'Top speed, km/h', sub: t.p.name + ' ' + dr(t.m, 'topSpeed') }
    ].map(function (k) { return '<div class="kpi"><div class="kpi-num">' + k.n + '</div><div class="kpi-label">' + k.label + '</div><div class="kpi-sub">' + k.sub + '</div></div>'; }).join('');
  }

  /* ---- highs and lows: each row opens the player, or the rep itself ---- */
  function renderHighs() {
    var L = data(), all = cur === 'all', inDrill = function (e) { return all || e.drill.id === cur; };
    function card(label, rows) { return '<div class="card span-4 stack"><span class="eyebrow">' + label + '</span><div class="watch-list">' + rows.join('') + '</div></div>'; }
    function line(word, v, p, d, what, href) { return '<a class="watch-row stacked" href="' + href + '"><span class="row-title">' + word + ' · ' + v + ' ' + U.drill(d) + '</span><span class="row-sub">' + F.join(p.name, p.pos, what) + '</span></a>'; }
    function perPlayer(label, k, unit, dp, g) {
      return card(label, [false, true].map(function (low) { var r = best(L, function (x) { return x.m[k]; }, low); return line(low ? 'Lowest' : 'Highest', val(r.m[k], unit, dp), r.p, r.m[k + 'In'] || B.DRILL[cur], null, U.playerUrl(r.p.id) + '&g=running&s=' + g); }));
    }
    function perRep(label, area, f, fmt, key) {
      var R = []; B.players.forEach(function (p) { B.eventsOf(p, area).forEach(function (e) { if (inDrill(e)) R.push({ p: p, e: e }); }); });
      return card(label, [false, true].map(function (low) { var r = best(R, function (x) { return f(x.e); }, low); return line(low ? 'Lowest' : 'Highest', fmt(r.e), r.p, r.e.drill, r.e.what.toLowerCase(), U.repUrl(r.p.id, area, r.e.i, key)); }));
    }
    $('highs').innerHTML = perPlayer('Top speed', 'topSpeed', 'km/h', 1, 'movement') + perPlayer('Load per minute', 'loadMin', '', 1, 'load') + perPlayer('Distance', 'distance', 'm', 0, 'movement') +
      perRep('Hardest braking in one stop', 'decel', function (e) { return e.vals.dec_peak; }, function (e) { return '−' + val(e.vals.dec_peak, 'm/s²', 1); }, 'dec_knee0') +
      perRep('Change of direction, speed kept', 'cut', function (e) { return e.vals.cut_out / e.vals.cut_in; }, function (e) { return Math.round(100 * e.vals.cut_out / e.vals.cut_in) + '%'; }, 'cut_out') +
      perRep('Jump height', 'landing', function (e) { return e.vals.lan_height; }, function (e) { return val(e.vals.lan_height, 'cm', 0); }, 'lan_height');
    $('highsNote').textContent = (all ? 'Whole session' : B.DRILL[cur].name) + ' · the tag is the drill it happened in · select one to open it';
  }

  /* ---- every player ---- */
  function renderTable() {
    var all = cur === 'all', L = data().filter(function (r) { return role === 'all' || r.p.role === role; });
    var tag = function (m, k) { return all ? '<div class="pc-sub">' + U.drill(m[k + 'In']) + '</div>' : ''; };
    $('squadBody').innerHTML = L.map(function (r) {
      var m = r.m, td = function (v, s, k) { return '<td class="num" data-sort="' + s + '">' + v + (k ? tag(m, k) : '') + '</td>'; };
      return '<tr class="clickable" data-href="' + U.playerUrl(r.p.id) + (all ? '&g=running&s=movement' : '&g=drills&s=drill-' + cur) + '" tabindex="0"><td data-sort="' + r.p.code + '"><div class="cell-player"><span class="pc-ava">' + r.p.short + '</span><div><span class="pc-name">' + r.p.name + '</span><span class="pc-sub">' + r.p.pos + '</span></div></div></td>' +
        td(m.min, m.min) + td(F.num(m.distance), m.distance, 'distance') + td(F.num(m.hir + m.sprint), m.hir + m.sprint, 'hir') + td(n1(m.topSpeed), m.topSpeed, 'topSpeed') + td(m.accels + ' / ' + m.decels, m.decels, 'decels') + td('−' + n1(m.maxDecel), m.maxDecel, 'maxDecel') + td(m.cod, m.cod, 'cod') + td(F.num(m.load), m.load, 'load') + '</tr>';
    }).join('');
    $('squadNote').textContent = all ? 'The tag under each number is the drill it came from, or where most of it happened' : 'In ' + B.DRILL[cur].name + ' only' + (cur === 'D4' ? '. Player 15 sat this drill out' : '');
    $('roleChips').innerHTML = [['all', 'All', B.players.length]].concat(Object.keys(B.roles).map(function (k) { return [k, B.roles[k] + 's', B.players.filter(function (p) { return p.role === k; }).length]; })).map(function (c) { return '<button class="fchip' + (role === c[0] ? ' active' : '') + '" type="button" data-role="' + c[0] + '" aria-pressed="' + (role === c[0]) + '">' + c[1] + ' · ' + c[2] + '</button>'; }).join('');
  }
  function render() { renderDrills(); renderKpis(); renderHighs(); renderTable(); }
  function pick(id) { cur = id; history.replaceState(null, '', cur === 'all' ? 'index.html' : 'index.html?drill=' + cur); render(); }
  $('drillCards').addEventListener('click', function (e) { var b = e.target.closest('[data-drill]'); if (b) pick(b.dataset.drill === cur ? 'all' : b.dataset.drill); });
  $('drillSeg').addEventListener('click', function (e) { var b = e.target.closest('[data-drill]'); if (b) pick(b.dataset.drill); });
  $('roleChips').addEventListener('click', function (e) { var b = e.target.closest('[data-role]'); if (b) { role = b.dataset.role; renderTable(); } });
  function go(e) { var tr = e.target.closest('tr[data-href]'); if (tr) location.href = tr.dataset.href; }
  $('squadBody').addEventListener('click', go);
  $('squadBody').addEventListener('keydown', function (e) { if (e.key === 'Enter') go(e); });
  render();
})();
