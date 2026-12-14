/* Players · everyone in the session, grouped by position. Status compares this week with the
   player's own normal, gym and pitch together. */
(function () {
  var F = MeridianFormat, B = window.BIO, S = B.session, U = window.BioUI, A = window.BioAttention;
  U.setNav();
  var val = U.val, GROUPS = Object.keys(B.roles).map(function (k) { return { v: k, label: B.roles[k] + 's' }; }), RANKS = B.RANK;
  var players = B.players.map(function (p) { var x = A.of(p); return Object.assign({}, p, { look: x, status: x.status, m: B.movement(p), group: p.role }); });

  document.getElementById('ctx').textContent = F.join(S.type, S.title);
  document.getElementById('pageSub').textContent = F.join(players.length + ' players in ' + S.title, 'select a player to open their session');
  document.getElementById('sumUnit').textContent = S.type;
  document.getElementById('sumNote').textContent = 'Each player against what is usual for them: their average from 7 to 4 weeks ago';
  var count = function (f) { return players.filter(f).length; };
  document.getElementById('kpis').innerHTML = [
    { n: players.length, label: 'Players' },
    { n: count(function (p) { return p.status === 'outside'; }), label: 'Changed from usual', cls: 'bad' },
    { n: count(function (p) { return p.status === 'rtp'; }), label: 'Return to play', cls: 'warn' },
    { n: count(function (p) { return p.status === 'better'; }), label: 'Improving', cls: 'ok' },
    { n: count(function (p) { return p.status === 'normal'; }), label: 'As usual' }
  ].map(function (k) { return '<div class="kpi ' + (k.cls || '') + '"><div class="kpi-num">' + k.n + '</div><div class="kpi-label">' + k.label + '</div></div>'; }).join('');

  /* ---- Filters ---------------------------------------------------------------------- */
  var place = U.placeBack(), was = (place && place.state) || {}, state = { group: was.group || 'all', norm: was.norm || 'all', q: was.q || '' };
  var roster = document.getElementById('roster'), chipBox = document.getElementById('roleChips'), normDd = document.getElementById('normDd');
  chipBox.innerHTML = [{ v: 'all', label: 'All', n: players.length }].concat(GROUPS.map(function (g) { return { v: g.v, label: g.label, n: count(function (p) { return p.group === g.v; }) }; }))
    .map(function (c) { return '<button class="fchip" type="button" data-group="' + c.v + '">' + c.label + ' · ' + c.n + '</button>'; }).join('');
  function matches(p) {
    if (state.group !== 'all' && p.group !== state.group) return false;
    if (state.norm !== 'all' && p.status !== state.norm) return false;
    if (state.q && (p.name + ' ' + p.code).toLowerCase().indexOf(state.q) === -1) return false;
    return true;
  }

  /* ---- One table per role ------------------------------------------------------------------ */
  function row(p) {
    var m = p.m, num = function (v, sort, d) { return '<td class="num" data-sort="' + (B.has(sort) ? sort : -1) + '">' + (B.has(sort) ? v : F.MISSING) + '<div class="pc-sub">' + U.drill(d) + '</div></td>'; };
    return '<tr class="clickable" data-player="' + p.id + '"' + (p.look.open ? ' data-s="' + p.look.open + '"' : '') + ' tabindex="0">' +
      '<td data-sort="' + p.code + '"><div class="cell-player"><span class="pc-ava">' + p.short + '</span><div><span class="pc-name">' + p.name + '</span><span class="pc-sub">' + p.pos + '</span></div></div></td>' +
      '<td data-sort="' + RANKS[p.status] + '">' + A.mark(p.status) + (p.look.lead ? '<div class="pc-sub pl-why">' + A.what(p.look) + (p.look.more ? ' +' + p.look.more + ' more' : '') + '</div>' : '') + '</td>' +
      num(F.num(m.distance), m.distance, m.distanceIn) + num(val(m.topSpeed, '', 1).trim(), m.topSpeed, m.topSpeedIn) + num('−' + val(m.maxDecel, '', 1).trim(), m.maxDecel, m.maxDecelIn) + num(m.accels + ' / ' + m.decels, m.ad, m.adIn) +
      '<td class="col-act"><i class="ph ph-caret-right soft"></i></td></tr>';
  }
  function render() {
    var shown = 0;
    roster.innerHTML = GROUPS.map(function (g) {
      var list = players.filter(function (p) { return p.group === g.v && matches(p); })
        .sort(function (a, b) { return RANKS[b.status] - RANKS[a.status] || a.code.localeCompare(b.code); });
      shown += list.length;
      if (!list.length) return '';
      return '<div class="role-sec"><div class="sec-head"><h2 class="sec-title">' + g.label + '</h2><span class="soft">' + list.length + '</span></div>' +
        '<div class="table-wrap"><table class="dtable" data-sortable><thead><tr>' +
          '<th class="sortable">Player</th><th class="sortable">Against usual</th><th class="sortable num">Distance, m</th><th class="sortable num">Top speed, km/h</th><th class="sortable num">Hardest braking, m/s²</th><th class="sortable num">Acc / dec</th><th class="col-act"></th>' +
        '</tr></thead><tbody>' + list.map(row).join('') + '</tbody></table></div></div>';
    }).join('');
    if (!shown) roster.innerHTML = '<div class="card"><div class="empty"><span class="empty-ic"><i class="ph ph-magnifying-glass"></i></span><span class="empty-title">No players match</span>' +
      '<span class="empty-text">Try a different name or clear the filters.</span><div class="empty-act"><button class="btn sm" type="button" data-clear>Clear filters</button></div></div></div>';
    MeridianTable.init(roster);
    var filtered = state.group !== 'all' || state.norm !== 'all' || state.q;
    document.getElementById('resultCount').textContent = shown + (shown === 1 ? ' player' : ' players');
    document.getElementById('clearBtn').hidden = !filtered;
    [].forEach.call(chipBox.children, function (b) { var on = b.dataset.group === state.group; b.classList.toggle('active', on); b.setAttribute('aria-pressed', on); });
  }
  function clearFilters() { state = { group: 'all', norm: 'all', q: '' }; normDd.dropdown.value = 'all'; document.getElementById('q').value = ''; render(); }

  chipBox.addEventListener('click', function (e) { var b = e.target.closest('[data-group]'); if (b) { state.group = b.dataset.group; render(); } });
  normDd.addEventListener('change', function (e) { state.norm = e.detail.value; render(); });
  document.getElementById('q').addEventListener('input', function (e) { state.q = e.target.value.trim().toLowerCase(); render(); });
  document.getElementById('clearBtn').addEventListener('click', clearFilters);
  function openRow(e) {
    if (e.target.closest('[data-clear]')) { clearFilters(); return; }
    var r = e.target.closest('[data-player]'); if (r) location.href = U.playerUrl(r.dataset.player) + '&from=players' + (r.dataset.s ? '&s=' + r.dataset.s : '');
  }
  roster.addEventListener('click', openRow);
  roster.addEventListener('keydown', function (e) { if (e.key === 'Enter') openRow(e); });
  normDd.dataset.value = state.norm; document.getElementById('q').value = state.q;
  render();
  (was.sorted || []).forEach(function (s) { var t = roster.querySelectorAll('table')[s.t], th = t && t.rows[0].cells[s.c]; if (th) { th.click(); if (s.d === 'desc') th.click(); } });
  U.keepPlace(function () {
    var sorted = []; [].forEach.call(roster.querySelectorAll('table'), function (t, i) { var th = t.querySelector('th.sorted'); if (th) sorted.push({ t: i, c: th.cellIndex, d: th.dataset.dir }); });
    return { group: state.group, norm: state.norm, q: state.q, sorted: sorted };
  });
  U.settle(place);
})();
