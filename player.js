/* Player view · football. Same page as cricket: the video of one rep → that rep in numbers → the
   section behind it. Tabs: Movement & load · Drills · Biomechanics · Gym · Over time · Profile. */
(function () {
  var F = MeridianFormat, B = window.BIO, S = B.session, U = window.BioUI, C = window.BioClip, Fd = window.BioFindings;
  var val = U.val, signed = U.signed, GROUPS = ['running', 'drills', 'biomech', 'gym', 'time'];

  var params = new URLSearchParams(location.search), order = B.players;
  var pl = B.byId(params.get('id')) || order[0];
  var allSections = Fd.forPlayer(pl);
  function sec(id) { return allSections.filter(function (s) { return s.id === id; })[0]; }
  function groupOf(id) { return sec(id).group; }
  function inGroup(g) { return allSections.filter(function (s) { return s.group === g; }); }
  function worstIn(list) { return list.slice().sort(function (a, b) { return B.RANK[b.level] - B.RANK[a.level]; })[0]; }
  var asked = sec(params.get('s')) || (params.get('g') === 'biomech' && sec(params.get('area'))) || null, shown = { ex: null, span: 8, cut: null, pitch: 'all' };
  var group = asked ? asked.group : GROUPS.indexOf(params.get('g')) > -1 ? params.get('g') : 'running', sections = allSections;

  /* ---- Header ----------------------------------------------------------------------- */
  document.title = pl.name + ' · Football Biomechanics · Meridian';
  document.getElementById('ctx').textContent = F.join(S.type, S.title);
  document.getElementById('title').innerHTML = pl.name + (pl.name.indexOf(pl.code) < 0 ? ' <span class="ph-code">' + pl.code + '</span>' : '') + ' ' + U.tag(B.statusOf(pl), { quiet: true });
  document.getElementById('sub').textContent = F.join(pl.pos, S.title, B.drillsOf(pl).length + ' of ' + B.drills.length + ' drills', B.movement(pl).min + ' min', pl.gps ? null : 'video only, no GPS');
  var idx = order.indexOf(pl);
  U.setNav();
  var bk = document.getElementById('backLink'); bk.href = U.backUrl(U.FROM === 'players' ? 'players.html' : 'index.html');      // the list the player was opened from, as it was left
  bk.addEventListener('click', function (e) { if (!e.metaKey && !e.ctrlKey && !e.shiftKey) U.goingBack(); });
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
    var area = hero.state.area, kind = B.KIND_LABEL[pl.role], foot = meta().foot, rows = B.measures[area].map(function (d) { var g = d.sided ? foot : null; return { def: d, leg: g, items: B.groupOf(pl, area, d.key, g), me: pl.id }; });
    document.getElementById('groupTitle').textContent = 'Against the other ' + kind;
    document.getElementById('groupNote').textContent = B.areas[area].label + ' · session averages · filled dot: ' + pl.name + ' · select a measure to see it on the video';
    document.getElementById('groupCard').innerHTML = window.BioCharts.group({ rows: rows });
  }
  groupSec.addEventListener('click', function (e) { var k = e.target.closest('[data-key]'); if (k && B.has(meta().vals[k.dataset.key])) { hero.select(k.dataset.key); toHero(); } });
  function heroOn() { return group === 'biomech'; }
  function setGroup(g) {
    group = g; sections = inGroup(g); if (groupOf(current.id) !== g) current = openerOf(g);
    heroSec.hidden = !heroOn(); groupSec.hidden = !heroOn(); if (!heroOn() && typeof hero !== 'undefined' && hero) hero.pause();
    renderFocus(view === 'profile' ? 'profile' : g);
  }
  setGroup(group || groupOf(current.id));
  var start = Object.assign({}, (group === 'biomech' && current.clip) || openerOf('biomech').clip);
  if (B.areas[params.get('area')] && params.get('i') !== null) { start = { area: params.get('area'), i: +params.get('i'), key: params.get('m') || start.key }; }

  var heroEl = document.getElementById('hero'), kinoEl = document.getElementById('kino');
  var hero = BioReplay.create(heroEl, {
    pl: pl, area: start.area, i: start.i, key: start.key, angles: params.get('angles') === '1',
    onChange: function () { if (hero) renderAll(); },
    onMoment: function (m) { if (hero) { markRow(); BioKino.mark(kinoEl, m.key); } }
  });

  /* previous / next go through the reps with joint angles; the rest (wide camera only) open from the charts */
  function steps() { var m = hero.rows().meta, L = m.filter(function (e) { return e.measured; }); return (L.length ? L : m).map(function (e) { return e.i; }); }
  function stepTo(by) { var i = hero.state.i, L = steps().filter(function (x) { return by > 0 ? x > i : x < i; }); return L.length ? (by > 0 ? L[0] : L[L.length - 1]) : null; }
  function step(by) { var i = stepTo(by); if (i !== null) hero.go(i); }

  /* ---- This rep: the drill, what was happening, and every measure ------------------------ */
  var momRows = document.getElementById('momRows');
  function meta() { return hero.rows().meta[hero.state.i]; }
  function renderDelivery() {
    var st = hero.state, e = meta(), A = B.areas[st.area];
    var seen = steps(), at = seen.indexOf(st.i);
    document.getElementById('dEyebrow').textContent = at < 0 ? A.label + ' · wide camera only' : A.label + ' · ' + (at + 1) + ' of ' + seen.length;
    document.getElementById('dTitle').textContent = e.what;
    document.getElementById('dSub').textContent = e.time + ' into the drill';
    var foot = e.foot === 'L' ? 'Left' : 'Right';
    document.getElementById('dCtx').innerHTML = U.drill(e.drill, { long: true, tip: false }) + (st.area === 'cut' ? '<span class="pill outline">' + e.angle + '° to the ' + (e.dir === 'L' ? 'left' : 'right') + '</span><span class="pill outline">' + (e.band === 'high' ? 'High intensity' : 'Not high intensity') + '</span>' : '') +
      (st.area === 'running' ? '' : '<span class="pill outline">' + (st.area === 'landing' ? 'Both feet' : st.area === 'strike' ? 'Struck with the ' + foot.toLowerCase() : foot + ' foot planted') + '</span>');
    document.getElementById('dWhat').textContent = e.drill.goal;
    var p = document.getElementById('dPrev'), n = document.getElementById('dNext');
    p.disabled = stepTo(-1) === null; n.disabled = stepTo(1) === null;
  }
  function renderMoment() {
    var st = hero.state, rows = hero.rows(), fEl = document.getElementById('sumFacts'), facts = rows.filter(function (r) { return r.def.unit !== '°'; });
    document.getElementById('sumHead').textContent = 'This ' + B.areas[st.area].event;
    fEl.innerHTML = facts.map(function (r) { return '<div class="pf-fact"><dt>' + r.def.label + '</dt><dd>' + U.read(r.def, r.events[st.i]) + '</dd></div>'; }).join('');
    momRows.innerHTML = rows.filter(function (r) { return r.def.unit === '°'; }).map(function (r) {
      var d = r.def, v = r.events[st.i], lv = hero.levelOf(r), foot = meta().foot, n = r.normalFor(foot), off = B.has(n) ? Math.round(v - n) : null;
      if (!B.has(v)) return '';
      return '<button class="mrow' + (d.key === st.key ? ' active' : '') + '" type="button" data-key="' + d.key + '"><span class="mr-top"><span class="mr-name">' + d.label + (d.sided ? ', ' + U.legWord(foot) : '') + '</span><span class="mr-val">' + val(v, d.unit, d.dp) + '</span></span>' +
        U.rangeBar(v, r.rangeFor(foot), r.events, lv) + '<span class="mr-foot"><span>' + (off === null ? 'Session average ' + val(r.valueFor(foot), d.unit, d.dp) : U.normWord(pl) + ' ' + U.norm(n, d.unit, d.dp)) + '</span><span' + (lv === 'outside' ? ' class="mr-out"' : '') + '>' + (off === null ? 'No history yet' : off ? signed(off, d.unit, 0) + (pl.rtp ? ' vs before' : ' vs normal') : 'Same') + '</span></span></button>';
    }).join('') || '<p class="row-sub">Too far from the sideline camera for joint angles. Not measured, not zero.</p>';
  }
  function markRow() { [].forEach.call(momRows.querySelectorAll('[data-key]'), function (b) { b.classList.toggle('active', b.dataset.key === hero.state.key); }); }

  /* ---- Top speed today: the number, how close to the player's own best, what they were doing, and the run itself.
     The whole card opens the run; the picture is a button, so the keyboard can too ---- */
  function topSpeed(m, e) {
    var w = Math.min(100, m.pctPeak), watch = 'data-watch="' + e.i + '" data-area="running" data-m="top_speed"';
    return '<div class="card tsp" ' + watch + '><div class="tsp-now"><span class="eyebrow">Top speed today</span><div><b>' + val(m.topSpeed, '', 1).trim() + '</b> km/h</div></div>' +
      '<div class="tsp-best"><b>' + m.pctPeak + '% of own best</b><div class="tsp-bar" aria-hidden="true"><i style="width:' + w + '%"></i></div><span class="tsp-full">Own best · ' + val(m.peak, 'km/h', 1) + '</span><span>' + F.num(m.distance) + ' m covered today</span></div>' +
      '<div class="tsp-what"><b>' + m.topSpeedIn.name + '</b><span>' + e.what + '</span></div>' +
      '<button class="clip-stage" type="button" ' + watch + ' aria-label="Watch the run"><img class="clip-img" src="' + window.BioStills.of('running', e) + '" alt=""><span class="clip-play" aria-hidden="true"></span><span class="clip-dur">' + F.clock(window.BioMoments.actions.running.duration) + '</span></button></div>';
  }

  /* ---- One headline above the tabs: Movement & load and Drills lead with their own number and its drill. ---- */
  function renderFocus(g) {
    var el = document.getElementById('focus'), m = B.movement(pl), o;
    el.hidden = (g !== 'running' && g !== 'drills') || !pl.gps || (g === 'running' && current.id === 'movement');   // Movement shows top speed in its own first card
    if (el.hidden) { el.innerHTML = ''; return; }
    if (g === 'running') { el.innerHTML = topSpeed(m, Fd.runRep(pl)); return; }
    o = { n: m.adMin.toFixed(1), unit: 'acc + dec per min', what: 'Hardest drill minute for minute ' + U.drill(m.adMinIn, { long: true, tip: false }) + ' <span class="soft">accelerations and decelerations, session average ' + m.avgAdMin.toFixed(1) + '</span>', icon: 'arrow-right', next: 'Open ' + m.adMinIn.name, attr: 'data-drill="' + m.adMinIn.id + '"' };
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
    sectionEl.innerHTML = Fd.render(current, { pl: pl, i: hero.state.area === current.area ? hero.state.i : -1, ex: shown.ex, span: shown.span, cut: shown.cut, pitch: shown.pitch });
    C.mount(sectionEl); window.BioCompare.mount(sectionEl);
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
  document.getElementById('dPrev').addEventListener('click', function () { step(-1); });
  document.getElementById('dNext').addEventListener('click', function () { step(1); });
  momRows.addEventListener('click', function (e) { var b = e.target.closest('[data-key]'); if (b) hero.select(b.dataset.key); });
  tabs.addEventListener('click', function (e) { var t = e.target.closest('[data-section]'); if (t) openSection(t.dataset.section, heroOn()); });

  /* ---- A clip, larger: on Biomechanics it plays in the video above; elsewhere it opens in a dialog.
     A drill picture opens in its own player, with the way to its angles underneath ---- */
  var dlg = document.getElementById('clipDlg'), dlgHost = document.getElementById('clipHost'), popup = null;
  function repLabel(area, i) { var e = B.eventsOf(pl, area)[i]; return F.join(pl.name, e.drill.name, e.what); }
  function openClip(spec) {
    dlgHost.innerHTML = '';
    document.getElementById('clipDlgTitle').textContent = repLabel(spec.area, spec.i);
    popup = BioReplay.create(dlgHost, { pl: pl, area: spec.area, i: spec.i, key: spec.key, angles: spec.angles,
      onChange: function () { if (popup) document.getElementById('clipDlgTitle').textContent = repLabel(popup.state.area, popup.state.i); } });
    MeridianDialog.open(dlg);
  }
  function openStill(spec) {
    var e = B.eventsOf(pl, spec.area)[spec.i]; popup = null;
    document.getElementById('clipDlgTitle').textContent = repLabel(spec.area, spec.i);
    dlgHost.innerHTML = window.BioVideo.html({ set: [window.BioStills.of(spec.area, e)], len: window.BioMoments.actions[spec.area].duration, alt: e.what }) +
      (e.measured && sec(spec.area) ? '<div class="still-foot"><span class="soft">' + e.time + ' into the drill</span><a class="btn sm primary" href="' + U.repUrl(pl.id, spec.area, spec.i, spec.key) + '&angles=1">See the angles</a></div>' : '');
    window.BioVideo.mount(dlgHost); MeridianDialog.open(dlg);
  }
  dlg.addEventListener('close', function () { dlgHost.innerHTML = ''; popup = null; });
  function show(spec) {
    if (heroOn()) { if (spec.area === hero.state.area && spec.i === hero.state.i && spec.key) hero.select(spec.key); else hero.load(spec); toHero(); }
    else openClip(spec);
  }
  function watchFrom(e) {
    var w = e.target.closest('[data-watch]'); if (!w) return false;
    e.preventDefault(); (heroOn() ? show : openStill)({ area: w.dataset.area, i: +w.dataset.watch, key: w.dataset.m }); return true;
  }
  document.getElementById('focus').addEventListener('click', function (e) { if (!watchFrom(e)) openDrill(e); });
  function openDrill(e) {                                   // any drill row or card opens that drill
    var d = e.target.closest('[data-drill]'); if (!d) return false;
    e.preventDefault(); openSection('drill-' + d.dataset.drill); setView('session', true); viewSeg.scrollIntoView({ behavior: 'smooth', block: 'start' }); return true;
  }
  sectionEl.addEventListener('keydown', function (e) { if (e.key === 'Enter' && e.target.matches('tr[data-drill], tr[data-ex], .trend-card')) { e.preventDefault(); e.target.click(); } });
  function openOther(e) {                                  // a trend card or link opens the section behind it, on its own tab
    var o = e.target.closest('[data-open]'); if (!o || !sec(o.dataset.open)) return false;
    openSection(o.dataset.open, true); setView('session', true); (heroOn() ? heroSec : viewSeg).scrollIntoView({ behavior: 'smooth', block: 'start' }); return true;
  }
  function drawCuts() { document.getElementById('mvPitch').innerHTML = Fd.pitchOf(pl, shown); document.getElementById('mvCut').innerHTML = Fd.cutOf(pl, shown); }
  sectionEl.addEventListener('click', function (e) {
    if (watchFrom(e) || openDrill(e) || openOther(e)) return;
    var pf = e.target.closest('[data-pitch]'), mark = e.target.closest('.rf-cut');
    if (pf) {                                                 // the drill filter above the pitch; the chosen cut moves into the drill shown
      var d1 = B.DRILL[pf.dataset.pitch], was = B.eventsOf(pl, 'cut')[shown.cut] || Fd.cutRep(pl), rep1 = d1 && was.drill !== d1 ? Fd.cutRep(pl, d1) || B.eventsOf(pl, 'cut').filter(function (x) { return x.drill === d1; })[0] : was;
      shown.pitch = pf.dataset.pitch; shown.cut = rep1 ? rep1.i : null; drawCuts();
      sectionEl.querySelector('[data-pitch="' + shown.pitch + '"]').focus({ preventScroll: true }); return;
    }
    if (mark) { shown.cut = +mark.dataset.i; drawCuts(); return; }   // a cut on the pitch fills the Selected cut panel
    var sp = e.target.closest('[data-span]'), ex = e.target.closest('[data-ex]');
    if (sp) { shown.span = +sp.dataset.span; renderSection(); return; }
    if (ex) { shown.ex = ex.dataset.ex; renderSection(); return; }
    var clip = e.target.closest('[data-clip]');
    if (clip && clip.hasAttribute('data-still') && !heroOn()) { openStill({ area: clip.dataset.area, i: +clip.dataset.i, key: clip.dataset.m }); return; }
    if (clip) { hero.load({ area: clip.dataset.area, i: +clip.dataset.i, key: clip.dataset.m }); toHero(); return; }
    var k = e.target.closest('[data-key]');
    if (k && B.DEF[k.dataset.key]) {
      var d = B.DEF[k.dataset.key], leg = k.dataset.leg || null, only = current.id.indexOf('drill-') === 0 ? B.DRILL[current.id.slice(6)] : null;
      if (heroOn() && d.area === hero.state.area && B.has(meta().vals[d.key]) && (!leg || meta().foot === leg)) { hero.select(d.key); toHero(); }
      else { var rep = Fd.furthest(pl, d.key, { drill: only, leg: leg }); if (rep) show({ area: d.area, i: rep.i, key: d.key, angles: true }); }
      return;
    }
    var b = e.target.closest('[data-i]');
    if (b) {
      var i = +b.dataset.i;
      if (b.dataset.area) { show({ area: b.dataset.area, i: i, key: b.dataset.m }); return; }
      if (heroOn() && current.area === hero.state.area) { hero.go(i); toHero(); }
      else show({ area: current.area, i: i, key: current.lead.def.key });
    }
  });
  document.addEventListener('keydown', function (e) {
    if (e.target.closest('input, .clip-player')) return;
    if (e.key === '[') step(-1); else if (e.key === ']') step(1);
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
