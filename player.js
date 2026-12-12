/* Player view · football. Same page as cricket: the video of one rep → that rep in numbers → the
   section behind it. Tabs: Movement & load · Drills · Biomechanics · Profile. */
(function () {
  var F = MeridianFormat, B = window.BIO, S = B.session, U = window.BioUI, C = window.BioClip, Fd = window.BioFindings;
  var val = U.val, signed = U.signed, rangeText = U.rangeText;

  var params = new URLSearchParams(location.search), order = B.players;
  var pl = B.byId(params.get('id')) || order[0];
  var allSections = Fd.forPlayer(pl);
  function sec(id) { return allSections.filter(function (s) { return s.id === id; })[0]; }
  function groupOf(id) { return sec(id).group; }
  function inGroup(g) { return allSections.filter(function (s) { return s.group === g; }); }
  function worstIn(list) { return list.slice().sort(function (a, b) { return B.RANK[b.level] - B.RANK[a.level]; })[0]; }
  var asked = sec(params.get('s')) || (params.get('g') === 'biomech' && sec(params.get('area'))) || null;
  var group = asked ? asked.group : ['running', 'drills', 'biomech'].indexOf(params.get('g')) > -1 ? params.get('g') : 'running', sections = allSections;

  /* ---- Header ----------------------------------------------------------------------- */
  document.title = pl.name + ' · Football Biomechanics · Meridian';
  document.getElementById('ctx').textContent = F.join(S.type, S.title);
  document.getElementById('title').innerHTML = pl.name + ' <span class="ph-code">' + pl.code + '</span>';
  document.getElementById('sub').textContent = F.join(pl.pos, S.title, B.drillsOf(pl).length + ' of ' + B.drills.length + ' drills', B.movement(pl).min + ' min');
  var idx = order.indexOf(pl);
  U.setNav();
  if (U.FROM === 'players') { var bk = document.getElementById('backLink'); bk.href = 'players.html'; bk.lastChild.textContent = 'Players'; }
  document.getElementById('prevBtn').href = U.playerUrl(order[(idx - 1 + order.length) % order.length].id) + '&g=' + group;
  document.getElementById('nextBtn').href = U.playerUrl(order[(idx + 1) % order.length].id) + '&g=' + group;
  document.getElementById('pos').textContent = (idx + 1) + ' of ' + order.length;
  document.getElementById('q').addEventListener('keydown', function (e) {
    if (e.key !== 'Enter') return;
    var q = e.target.value.trim().toLowerCase(); if (!q) return;
    var hit = B.players.filter(function (p) { return p.name.toLowerCase() === q || p.code.toLowerCase() === q; })[0] || B.players.filter(function (p) { return (p.name + ' ' + p.code).toLowerCase().indexOf(q) > -1; })[0];
    if (hit) location.href = U.playerUrl(hit.id); else MeridianToast.show('No player called "' + e.target.value.trim() + '"', { type: 'error' });
  });

  /* ---- Views: the profile (whole camp) and the three session tabs (video first) ------- */
  var view = params.get('view') || 'session';                                   // opens on Running & movement load; Profile is the last tab
  var viewSeg = document.getElementById('viewSeg'), vProfile = document.getElementById('viewProfile'), vSession = document.getElementById('viewSession');
  function setView(v, keepScroll) {
    view = v; renderFocus(v === 'profile' ? 'profile' : group);
    vProfile.hidden = v !== 'profile'; vSession.hidden = v !== 'session';
    [].forEach.call(viewSeg.children, function (b) { var on = b.dataset.view === v && (v === 'profile' || b.dataset.group === group); b.classList.toggle('active', on); b.setAttribute('aria-selected', on); });
    if (v === 'profile') { hero && hero.pause(); history.replaceState(null, '', U.playerUrl(pl.id) + '&view=profile'); }
    else if (hero) renderAll();
    if (!keepScroll) window.scrollTo(0, 0);
  }

  /* ---- Start: the section in the URL, else the tab's opener (Biomechanics: the one that needs a look) ---- */
  function openerOf(g) { var l = inGroup(g); return g === 'biomech' ? worstIn(l) : l[0]; }
  var current = asked || openerOf(group);
  var heroSec = document.getElementById('heroSec'), groupSec = document.getElementById('groupSec');

  /* Against the players in the same position: follows the kind of rep in the video */
  function renderGroup() {
    var area = hero.state.area, kind = B.KIND_LABEL[pl.role], rows = B.measures[area].map(function (d) { return { def: d, items: B.groupOf(pl, area, d.key), me: pl.id }; });
    document.getElementById('groupTitle').textContent = 'Against the other ' + kind;
    document.getElementById('groupNote').textContent = B.areas[area].label + ' · session averages · filled dot: ' + pl.name + ' · select a measure to see it on the video';
    document.getElementById('groupCard').innerHTML = window.BioCharts.group({ rows: rows });
  }
  groupSec.addEventListener('click', function (e) { var k = e.target.closest('[data-key]'); if (k) { hero.select(k.dataset.key); toHero(); } });
  function heroOn() { return group === 'biomech'; }
  function setGroup(g) {
    group = g; sections = inGroup(g); if (groupOf(current.id) !== g) current = openerOf(g);
    heroSec.hidden = !heroOn(); groupSec.hidden = !heroOn(); if (!heroOn() && typeof hero !== 'undefined' && hero) hero.pause();
    renderFocus(view === 'profile' ? 'profile' : g);
  }
  setGroup(group || groupOf(current.id));
  var start = Object.assign({}, current.clip || sec('movement').clip);
  if (B.areas[params.get('area')] && params.get('i') !== null) { start = { area: params.get('area'), i: +params.get('i'), key: params.get('m') || start.key }; }

  var heroEl = document.getElementById('hero'), kinoEl = document.getElementById('kino');
  var hero = BioReplay.create(heroEl, {
    pl: pl, area: start.area, i: start.i, key: start.key,
    onChange: function () { if (hero) renderAll(); },
    onMoment: function (m) { if (hero) { markRow(); BioKino.mark(kinoEl, m.key); } }
  });

  /* ---- This rep: the drill, what was happening, and every measure ------------------------ */
  var momRows = document.getElementById('momRows');
  function meta() { return hero.rows().meta[hero.state.i]; }
  function renderDelivery() {
    var st = hero.state, e = meta(), A = B.areas[st.area];
    document.getElementById('dEyebrow').textContent = A.label + ' · ' + (st.i + 1) + ' of ' + hero.count();
    document.getElementById('dTitle').textContent = e.what;
    document.getElementById('dSub').textContent = e.time + ' into the session';
    var foot = e.foot === 'L' ? 'Left' : 'Right';
    document.getElementById('dCtx').innerHTML = U.drill(e.drill, { long: true, tip: false }) + (st.area === 'cut' ? '<span class="pill outline">' + e.angle + '° to the ' + (e.dir === 'L' ? 'left' : 'right') + '</span><span class="pill outline">' + e.band.charAt(0).toUpperCase() + e.band.slice(1) + ' intensity</span>' : '') +
      (st.area === 'running' ? '' : '<span class="pill outline">' + foot + ' foot planted</span>');
    document.getElementById('dWhat').textContent = e.drill.goal;
    var p = document.getElementById('dPrev'), n = document.getElementById('dNext');
    p.disabled = st.i === 0; n.disabled = st.i === hero.count() - 1;
  }
  function renderMoment() {
    var st = hero.state, rows = hero.rows(), fEl = document.getElementById('sumFacts'), facts = rows.filter(function (r) { return r.def.unit !== '°'; });
    document.getElementById('sumHead').textContent = 'This ' + B.areas[st.area].event;
    fEl.innerHTML = facts.map(function (r) { return '<div class="pf-fact"><dt>' + r.def.label + '</dt><dd>' + (r.def.key === 'dec_peak' ? '−' : '') + val(r.events[st.i], r.def.unit, r.def.dp) + '</dd></div>'; }).join('');
    momRows.innerHTML = rows.filter(function (r) { return r.def.unit === '°'; }).map(function (r) {
      var d = r.def, v = r.events[st.i], lv = hero.levelOf(r), off = Math.round(v - r.usual);
      return '<button class="mrow' + (d.key === st.key ? ' active' : '') + '" type="button" data-key="' + d.key + '"><span class="mr-top"><span class="mr-name">' + d.label + '</span><span class="mr-val">' + val(v, d.unit, d.dp) + '</span></span>' +
        U.rangeBar(v, r.range, r.events, lv) + '<span class="mr-foot"><span>First reps ' + rangeText(r.range, d.unit, d.dp) + '</span><span' + (lv === 'outside' ? ' class="mr-out"' : '') + '>' + (off ? signed(off, d.unit, 0) + ' vs first reps' : 'Same as first reps') + '</span></span></button>';
    }).join('');
  }
  function markRow() { [].forEach.call(momRows.children, function (b) { b.classList.toggle('active', b.dataset.key === hero.state.key); }); }

  /* ---- One headline above the tabs: Movement & load and Drills lead with their own number and its drill. ---- */
  function renderFocus(g) {
    var el = document.getElementById('focus'), m = B.movement(pl), o;
    el.hidden = g === 'biomech' || g === 'profile';
    if (el.hidden) { el.innerHTML = ''; return; }
    if (g === 'running') {
      var c = sec('movement').clip, e = B.eventsOf(pl, 'running')[c.i];
      o = { n: val(m.topSpeed, '', 1).trim(), unit: 'top speed, km/h', what: 'Top speed <b>' + val(m.topSpeed, 'km/h', 1) + '</b> ' + U.drill(m.topSpeedIn, { long: true, tip: false }) + ' <span class="soft">' + e.what + ' · ' + F.num(m.distance) + ' m covered today</span>', icon: 'play-circle', next: 'Watch the run', attr: 'data-watch="' + c.i + '" data-area="running" data-m="top_speed"' };
    } else o = { n: F.num(m.load), unit: 'load', what: 'Hardest drill minute for minute ' + U.drill(m.loadMinIn, { long: true, tip: false }) + ' <span class="soft">' + val(m.loadMin, '', 1).trim() + ' load per minute, session average ' + val(m.avgLoadMin, '', 1).trim() + '</span>', icon: 'arrow-right', next: 'Open ' + m.loadMinIn.name, attr: 'data-drill="' + m.loadMinIn.id + '"' };
    el.innerHTML = '<div class="card fl-list"><a class="fl-row fl-self" href="#" ' + o.attr + '><span class="fl-media"><span class="fl-num"><b>' + o.n + '</b><span>' + o.unit + '</span></span></span><span class="fl-body"><span class="fl-what">' + o.what + '</span><span class="fl-do"><i class="ph ph-' + o.icon + '"></i>' + o.next + '</span></span><i class="ph ph-caret-right chev"></i></a></div>';
  }

  /* ---- One finding in full -------------------------------------------------------------- */
  var tabs = document.getElementById('tabs'), sectionEl = document.getElementById('section');
  function renderSection() {
    tabs.parentNode.hidden = sections.length < 2;                       // one section (Running): no tab bar, just the page
    tabs.innerHTML = sections.map(function (s) {
      return '<button class="tab' + (s.id === current.id ? ' active' : '') + '" type="button" role="tab" aria-selected="' + (s.id === current.id) + '" data-section="' + s.id + '">' +
        s.tab + (s.level !== 'normal' ? ' <span class="tab-dot ' + s.level + '"></span>' : '') + '</button>';
    }).join('');
    sectionEl.innerHTML = Fd.render(current, { pl: pl, i: hero.state.area === current.area ? hero.state.i : -1, inVideo: heroOn() });
    C.mount(sectionEl);
  }

  function renderAll() {
    var st = hero.state;
    if (view !== 'session') { renderDelivery(); renderMoment(); renderSection(); return; }
    history.replaceState(null, '', U.playerUrl(pl.id) + '&g=' + group + '&s=' + current.id + '&area=' + st.area + '&i=' + st.i + '&m=' + st.key);
    renderDelivery(); renderMoment(); renderKino(); renderGroup(); renderSection();
  }
  function renderKino() { BioKino.render(kinoEl, hero); BioKino.mark(kinoEl, hero.momentOf(hero.state.key).key); }
  kinoEl.addEventListener('click', function (e) { var b = e.target.closest('[data-moment]'); if (b) { hero.seekMoment(b.dataset.moment); toHero(); } });

  /* ---- Events: everything drives the video ------------------------------------------------ */
  function toHero() { if (heroOn()) heroEl.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
  function openSection(id, play) {
    current = sec(id); setGroup(groupOf(id));
    if (play && heroOn()) hero.load(Object.assign({}, current.clip)); else renderAll();
  }
  document.getElementById('dPrev').addEventListener('click', function () { hero.go(hero.state.i - 1); });
  document.getElementById('dNext').addEventListener('click', function () { hero.go(hero.state.i + 1); });
  momRows.addEventListener('click', function (e) { var b = e.target.closest('[data-key]'); if (b) hero.select(b.dataset.key); });
  tabs.addEventListener('click', function (e) { var t = e.target.closest('[data-section]'); if (t) openSection(t.dataset.section, heroOn()); });

  /* ---- A clip, larger: on Biomechanics it plays in the video above; elsewhere it opens in a dialog ---- */
  var dlg = document.getElementById('clipDlg'), dlgHost = document.getElementById('clipHost'), popup = null;
  function repLabel(area, i) { var e = B.eventsOf(pl, area)[i]; return F.join(pl.name, e.drill.name, e.what); }
  function openClip(spec) {
    dlgHost.innerHTML = '';
    document.getElementById('clipDlgTitle').textContent = repLabel(spec.area, spec.i);
    popup = BioReplay.create(dlgHost, { pl: pl, area: spec.area, i: spec.i, key: spec.key,
      onChange: function () { if (popup) document.getElementById('clipDlgTitle').textContent = repLabel(popup.state.area, popup.state.i); } });
    MeridianDialog.open(dlg);
    var v = dlgHost.querySelector('video'); if (v) v.play().catch(function () {});
  }
  dlg.addEventListener('close', function () { dlgHost.innerHTML = ''; popup = null; });
  function show(spec) {
    if (heroOn()) { if (spec.area === hero.state.area && spec.i === hero.state.i && spec.key) hero.select(spec.key); else hero.load(spec); toHero(); }
    else openClip(spec);
  }
  function watchFrom(e) {
    var w = e.target.closest('[data-watch]'); if (!w) return false;
    e.preventDefault(); show({ area: w.dataset.area, i: +w.dataset.watch, key: w.dataset.m }); return true;
  }
  document.getElementById('focus').addEventListener('click', function (e) { if (!watchFrom(e)) openDrill(e); });
  function openDrill(e) {                                   // any drill row or card opens that drill
    var d = e.target.closest('[data-drill]'); if (!d) return false;
    e.preventDefault(); openSection('drill-' + d.dataset.drill); setView('session', true); viewSeg.scrollIntoView({ behavior: 'smooth', block: 'start' }); return true;
  }
  sectionEl.addEventListener('keydown', function (e) { if (e.key === 'Enter' && e.target.matches('tr[data-drill]')) openDrill(e); });
  sectionEl.addEventListener('click', function (e) {
    if (watchFrom(e) || openDrill(e)) return;
    var clip = e.target.closest('[data-clip]');
    if (clip) { show({ area: clip.dataset.area, i: +clip.dataset.i, key: clip.dataset.m }); return; }
    var k = e.target.closest('[data-key]');
    if (k && B.DEF[k.dataset.key]) {
      var d = B.DEF[k.dataset.key], rows = B.profile(pl, d.area), only = current.id.indexOf('drill-') === 0 ? B.DRILL[current.id.slice(6)] : null;
      if (heroOn() && d.area === hero.state.area) { hero.select(d.key); toHero(); }
      else { var rep = Fd.furthest(Fd.rowOf(rows, d.key), rows.meta, only); if (rep) show({ area: d.area, i: rep.i, key: d.key }); }
      return;
    }
    var b = e.target.closest('[data-i]');
    if (b) {
      var i = +b.dataset.i;
      if (b.dataset.area) { show({ area: b.dataset.area, i: i, key: 'cut_knee0' }); return; }
      if (heroOn() && current.area === hero.state.area) { hero.go(i); toHero(); }
      else show({ area: current.area, i: i, key: current.lead.def.key });
    }
  });
  document.addEventListener('keydown', function (e) {
    if (e.target.closest('input, .clip-player')) return;
    if (e.key === '[') hero.go(hero.state.i - 1); else if (e.key === ']') hero.go(hero.state.i + 1);
  });

  /* ---- Profile: rendered once; its links open the N04 view on the right finding ------------ */
  BioProfile.render(vProfile, pl);
  viewSeg.addEventListener('click', function (e) {
    var b = e.target.closest('[data-view]'); if (!b) return;
    if (b.dataset.group && (b.dataset.group !== group || view !== 'session')) {
      var changed = b.dataset.group !== group;
      setGroup(b.dataset.group);
      if (changed && heroOn()) hero.load(Object.assign({}, current.clip));
    }
    setView(b.dataset.view);
  });
  vProfile.addEventListener('click', function (e) { var o = e.target.closest('[data-open]'); if (o) { openSection(o.dataset.open, true); setView('session'); } });

  renderAll();
  setView(view, true);
})();
