/* Players · find a player. On top the ones whose status is not "as usual", then the whole squad in one table.
   The table is grouped by position; choosing a column ranks everyone in one list, and the third click (or By position) groups it again.
   Status and headline come from attention.js, so they are the same here as on Sessions and on the player's own page. */
(function () {
  var F = MeridianFormat, B = window.BIO, S = B.session, U = window.BioUI, A = window.BioAttention, has = B.has, $ = function (id) { return document.getElementById(id); };
  U.setNav();
  var val = U.val, GROUPS = Object.keys(B.roles).map(function (k) { return { v: k, label: B.roles[k] + 's' }; }), RANKS = B.RANK, TONE = { outside: 'out', rtp: 'rtp', better: 'good' };
  var players = B.players.map(function (p) { var x = A.of(p); return Object.assign({}, p, { look: x, status: x.status, m: B.movement(p), group: p.role }); });
  function count(f) { return players.filter(f).length; }
  function link(p) { return U.playerUrl(p.id) + '&from=players' + (p.look.open ? '&s=' + p.look.open : '') + p.look.at; }

  $('title').textContent = players.length + ' players'; $('pageSub').textContent = S.title;

  /* ---- Who needs a look: own usual against today on one line. The lower value is written on the left, like the dots ---- */
  function lookCard(p) {
    var c = p.look.lead, t = c.t, hi = Math.max(c.normal, c.now), top = t.unit === '%' ? 100 : [2, 4, 10, 20, 30, 40, 60, 80, 100, 120, 160, 200].filter(function (v) { return v >= hi * 1.05; })[0], at = function (v) { return (100 * v / top).toFixed(1) + '%'; };
    var was = '<span>' + U.normWord(p) + ' ' + U.norm(c.normal, t.unit, t.dp) + '</span>', now = '<b>Today ' + val(c.now, t.unit, t.dp) + '</b>', up = c.now >= c.normal;
    return '<a class="card span-4 pk ' + TONE[p.status] + '" href="' + link(p) + '"><span class="pk-top"><span class="pc-ava">' + p.short + '</span><span><b>' + p.name + '</b><span>' + p.pos + '</span></span>' + U.tag(p.status) + '</span>' +
      '<span class="pk-what">' + F.join(t.label.replace(': ', ' '), c.side && (c.side === 'L' ? 'Left' : 'Right')) + '</span>' +
      '<span class="pk-line" aria-hidden="true"><i style="left:' + at(Math.min(c.normal, c.now)) + ';width:' + at(Math.abs(c.now - c.normal)) + '"></i><u style="left:' + at(c.normal) + '"></u><b style="left:' + at(c.now) + '"></b></span>' +
      '<span class="pk-scale" aria-hidden="true"><span>0</span><span>' + val(top, t.unit, 0) + '</span></span>' +
      '<span class="pk-nums">' + (up ? was + now : now + was) + '</span>' +
      '<span class="pk-foot"><span>' + (p.look.more ? p.look.more + (p.look.more === 1 ? ' more change' : ' more changes') : '') + '</span><span class="link">Open player<i class="ph ph-arrow-right" aria-hidden="true"></i></span></span></a>';
  }
  var looks = players.filter(function (p) { return p.status !== 'normal' && p.look.lead; }).sort(function (a, b) { return RANKS[b.status] - RANKS[a.status]; });
  $('look').innerHTML = looks.map(lookCard).join('');
  $('lookCount').textContent = (players.length - looks.length) + ' players as usual';
  $('usualNote').textContent = 'Usual is the player’s own average, 7 to 4 weeks ago';

  /* ---- The squad ---------------------------------------------------------------------- */
  var COLS = [                                                             // key: what it sorts by, highest first · in: the drill it happened in, only where that says something (the other three are always highest in 11v11, the longest game)
    { label: 'Distance', unit: 'm', key: function (m) { return m.distance; }, text: function (v) { return F.num(v); } },
    { label: 'Top speed', unit: 'km/h', key: function (m) { return m.topSpeed; }, text: function (v) { return val(v, '', 1).trim(); }, in: function (m) { return m.topSpeedIn; } },
    { label: 'Hardest braking', unit: 'm/s²', key: function (m) { return m.maxDecel; }, text: function (v) { return '−' + val(v, '', 1).trim(); }, in: function (m) { return m.maxDecelIn; } },
    { label: 'Accelerations', key: function (m) { return m.accels; }, text: String },
    { label: 'Decelerations', key: function (m) { return m.decels; }, text: String }
  ];
  var place = U.placeBack(), was = (place && place.state) || {}, state = { group: was.group || 'all', norm: was.norm || 'all', q: was.q || '', sort: was.sort || null };      // sort: { c, d } d = 1 highest first, -1 lowest first
  var roster = $('roster'), seg = $('roleSeg'), pick = $('statusPick');
  seg.innerHTML = [{ v: 'all', label: 'All', n: players.length }].concat(GROUPS.map(function (g) { return { v: g.v, label: g.label, n: count(function (p) { return p.group === g.v; }) }; }))
    .map(function (c) { return '<button class="tab" type="button" data-group="' + c.v + '">' + c.label + ' · ' + c.n + '</button>'; }).join('');
  function matches(p) {
    return (state.group === 'all' || p.group === state.group) && (state.norm === 'all' || p.status === state.norm) && (!state.q || (p.name + ' ' + p.code).toLowerCase().indexOf(state.q) > -1);
  }
  function row(p) {
    return '<tr class="clickable" data-player="' + p.id + '" tabindex="0"><td><div class="cell-player"><span class="pc-ava">' + p.short + '</span><div><span class="pc-name">' + p.name + '</span><span class="pc-sub">' + p.pos + '</span></div></div></td>' +
      '<td><span class="pt-status ' + (TONE[p.status] || '') + '">' + (p.status === 'rtp' ? 'Return to play' : p.status === 'better' ? 'Improving' : p.status === 'outside' ? 'Changed from usual' : 'As usual') + '</span></td>' +
      (p.gps ? COLS.map(function (c) { var v = c.key(p.m), d = c.in && c.in(p.m); return '<td class="num"><b>' + (has(v) ? c.text(v) : F.MISSING) + '</b>' + (d ? '<span class="pc-sub">' + d.short + '</span>' : '') + '</td>'; }).join('')
        : '<td class="num pt-video" colspan="' + COLS.length + '">Recorded on video only</td>') +
      '<td class="col-act"><i class="ph ph-caret-right soft" aria-hidden="true"></i></td></tr>';
  }
  function head() {
    return '<thead><tr><th>Player</th><th>Against usual</th>' + COLS.map(function (c, i) {
      var on = state.sort && state.sort.c === i, d = on && state.sort.d;
      return '<th class="sortable num' + (on ? ' sorted' : '') + '" tabindex="0" data-col="' + i + '" aria-sort="' + (on ? d > 0 ? 'descending' : 'ascending' : 'none') + '">' + c.label + (c.unit ? ', <span class="vt-u">' + c.unit + '</span>' : '') + '<i class="ph ' + (on ? d > 0 ? 'ph-caret-down' : 'ph-caret-up' : 'ph-caret-up-down') + ' sort-ic"></i></th>'; }).join('') + '<th class="col-act"></th></tr></thead>';
  }
  function render() {
    var list = players.filter(matches), s = state.sort, body;
    if (s) {
      var k = COLS[s.c].key; list.sort(function (a, b) { var x = k(a.m), y = k(b.m); return !has(x) || !has(y) ? (has(y) ? 1 : 0) - (has(x) ? 1 : 0) : s.d * (y - x) || a.code.localeCompare(b.code); });   // nobody without a number comes first
      body = '<tbody>' + list.map(row).join('') + '</tbody>';
    } else body = GROUPS.map(function (g) {
      var L = list.filter(function (p) { return p.group === g.v; }).sort(function (a, b) { return RANKS[b.status] - RANKS[a.status] || a.code.localeCompare(b.code); });
      return L.length ? '<tbody><tr class="pt-band"><th colspan="' + (COLS.length + 3) + '" scope="rowgroup">' + g.label + '<span>' + L.length + '</span></th></tr>' + L.map(row).join('') + '</tbody>' : '';
    }).join('');
    roster.innerHTML = list.length ? '<div class="card pt-wrap"><table class="dtable pt">' + head() + body + '</table></div>'
      : '<div class="card"><div class="empty"><span class="empty-ic"><i class="ph ph-magnifying-glass"></i></span><span class="empty-title">No players match</span><span class="empty-text">Try a different name or clear the filters.</span><div class="empty-act"><button class="btn sm" type="button" data-clear>Clear filters</button></div></div></div>';
    var filtered = state.group !== 'all' || state.norm !== 'all' || state.q;
    $('resultCount').textContent = filtered ? list.length + (list.length === 1 ? ' player' : ' players') : '';      // the title already says how many there are
    $('clearBtn').hidden = !filtered; $('byPos').hidden = !s; $('lookSec').hidden = !!state.q;                        // while searching, the result is what comes first
    U.select(pick, state.norm, [['all', 'Any status'], ['outside', 'Changed from usual'], ['rtp', 'Return to play'], ['better', 'Improving'], ['normal', 'As usual']]);
    [].forEach.call(seg.children, function (b) { var on = b.dataset.group === state.group; b.classList.toggle('active', on); b.setAttribute('aria-pressed', on); });
  }
  function clearFilters() { state.group = state.norm = 'all'; state.q = ''; pick.firstChild.dropdown.value = 'all'; $('q').value = ''; render(); }
  function sortBy(i) { var s = state.sort; state.sort = !s || s.c !== i ? { c: i, d: 1 } : s.d > 0 ? { c: i, d: -1 } : null; render(); roster.querySelector('[data-col="' + i + '"]').focus({ preventScroll: true }); }

  seg.addEventListener('click', function (e) { var b = e.target.closest('[data-group]'); if (b) { state.group = b.dataset.group; render(); } });
  pick.addEventListener('change', function (e) { state.norm = e.detail.value; render(); });
  $('q').addEventListener('input', function (e) { state.q = e.target.value.trim().toLowerCase(); render(); });
  $('clearBtn').addEventListener('click', clearFilters);
  $('byPos').addEventListener('click', function () { state.sort = null; render(); });
  function act(e) {
    if (e.target.closest('[data-clear]')) { clearFilters(); return; }
    var th = e.target.closest('[data-col]'); if (th) { if (e.type === 'keydown') e.preventDefault(); sortBy(+th.dataset.col); return; }
    var r = e.target.closest('[data-player]'); if (r) location.href = link(players.filter(function (p) { return p.id === r.dataset.player; })[0]);
  }
  roster.addEventListener('click', act);
  roster.addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.target.closest('[data-clear]')) act(e); });
  $('q').value = state.q;
  render();
  U.keepPlace(function () { return state; });
  U.settle(place);
})();
