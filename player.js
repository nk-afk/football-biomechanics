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
  var asked = sec(params.get('s')) || (params.get('g') === 'biomech' && sec(params.get('area'))) || null, shown = { ex: null, span: 8, cut: null, pitch: 'all', mom: null, time: params.get('t') || 'all' };
  var group = asked ? asked.group : GROUPS.indexOf(params.get('g')) > -1 ? params.get('g') : 'running', sections = allSections;

  /* ---- Header ----------------------------------------------------------------------- */
  document.title = pl.name + ' · Football Biomechanics · Meridian';
  document.getElementById('title').innerHTML = pl.name + (pl.name.indexOf(pl.code) < 0 ? ' <span class="ph-code">' + pl.code + '</span>' : '') + ' ' + U.tag(B.statusOf(pl), { quiet: true });
  document.getElementById('sub').textContent = F.join(pl.pos, S.title, B.drillsOf(pl).length + ' of ' + B.drills.length + ' drills', B.movement(pl).min + ' min', pl.gps ? null : 'video only, no GPS');
  var idx = order.indexOf(pl);
  U.setNav();
  if (pl.rtp) document.getElementById('dNote').textContent = document.getElementById('dNote').textContent.replace('usual', 'before the injury');
  document.getElementById('prevBtn').href = U.playerUrl(order[(idx - 1 + order.length) % order.length].id) + '&g=' + group;
  document.getElementById('nextBtn').href = U.playerUrl(order[(idx + 1) % order.length].id) + '&g=' + group;
  document.getElementById('pos').textContent = (idx + 1) + ' of ' + order.length;
  document.getElementById('q').addEventListener('keydown', function (e) {
    if (e.key !== 'Enter') return;
    var q = e.target.value.trim().toLowerCase(); if (!q) return;
    var hit = B.players.filter(function (p) { return p.name.toLowerCase() === q || p.code.toLowerCase() === q; })[0] || B.players.filter(function (p) { return (p.name + ' ' + p.code).toLowerCase().indexOf(q) > -1; })[0];
    if (hit) location.href = U.playerUrl(hit.id); else MeridianToast.show('No player called "' + e.target.value.trim() + '"', { type: 'error' });
  });

  /* ---- The two tab rows come back on the way up: scrolling down they leave with the page, scrolling up they slide in at the top (.bars-in), the main
     tabs and, under them, the second row of the tab that is open (.area-bar). They stay where they are in the page:
     only their position changes, so nothing below them moves. ---- */
  var pageEl = document.querySelector('main.page'), viewBar = document.querySelector('.view-bar'), BAR = 12, lastY = window.scrollY, turnY = lastY, leaving = null;
  function secondRow() { var b = document.querySelector('.area-bar'); return b.offsetHeight ? b : null; }
  function fitBars() {                                            // how tall the strip behind the rows is, and whether the rows have left their own place
    var two = secondRow(), low = two || viewBar, at = two ? BAR + viewBar.offsetHeight + BAR : BAR;
    pageEl.style.setProperty('--bar-2', BAR + viewBar.offsetHeight + BAR + 'px'); pageEl.style.setProperty('--bars-h', at + low.offsetHeight + BAR + 'px');
    pageEl.classList.toggle('bars-line', pageEl.classList.contains('bars-in') && low.getBoundingClientRect().top <= at + 1);
  }
  function ownTop(el) { var on = pageEl.classList.contains('bars-in'); pageEl.classList.remove('bars-in'); var y = el.getBoundingClientRect().top + window.scrollY; if (on) pageEl.classList.add('bars-in'); return y; }
  function barsPinned() { return pageEl.classList.contains('bars-in') && window.scrollY > ownTop(viewBar) - BAR + 1; }
  /* up to the tabs: a new tab is read from its start */
  function toTabs(smooth) { window.scrollTo({ top: Math.max(0, ownTop(viewBar) - BAR), behavior: smooth ? 'smooth' : 'instant' }); }
  function showBars() {
    clearTimeout(leaving); leaving = null; pageEl.classList.remove('bars-out'); if (pageEl.classList.contains('bars-in')) return;
    if (viewBar.getBoundingClientRect().bottom > 0) { pageEl.classList.add('bars-in'); return; }                           // still on screen: it only stops at the top
    pageEl.classList.add('bars-in', 'bars-enter'); setTimeout(function () { pageEl.classList.remove('bars-enter'); }, 220);
  }
  function hideBars() {
    if (!pageEl.classList.contains('bars-in') || leaving) return;
    if (!barsPinned()) { pageEl.classList.remove('bars-in', 'bars-line'); return; }
    if (pageEl.querySelector('.bm-pick .open, .bm-pick [aria-expanded="true"]')) return;                                   // the list of measures is open
    pageEl.classList.add('bars-out'); leaving = setTimeout(function () { leaving = null; pageEl.classList.remove('bars-in', 'bars-out', 'bars-enter', 'bars-line'); }, 180);
  }
  window.addEventListener('scroll', function () {
    var y = Math.max(0, window.scrollY); if ((y - lastY) * (lastY - turnY) < 0) turnY = lastY; lastY = y;                  // turnY: where the direction last changed
    if (y - turnY > 6) hideBars(); else if (turnY - y > 6) showBars();
    if (pageEl.classList.contains('bars-in') && !leaving) fitBars();
  }, { passive: true });
  window.addEventListener('resize', function () { fitBars(); });

  /* ---- Views: the profile (whole camp) and the three session tabs (video first) ------- */
  var view = params.get('view') || 'session';                                   // opens on Running & movement load; Profile is the last tab
  var viewSeg = document.getElementById('viewSeg'), vProfile = document.getElementById('viewProfile'), vSession = document.getElementById('viewSession');
  function setView(v, keepScroll) {
    view = v;
    vProfile.hidden = v !== 'profile'; vSession.hidden = v !== 'session';
    [].forEach.call(viewSeg.children, function (b) { var on = b.dataset.view === v && (v === 'profile' || b.dataset.group === group); b.classList.toggle('active', on); b.setAttribute('aria-selected', on); });
    if (v === 'profile') { hero && hero.pause(); history.replaceState(null, '', U.playerUrl(pl.id) + '&view=profile'); }
    else if (hero) renderAll();
    fitBars(); if (!keepScroll) window.scrollTo(0, 0);
  }

  /* ---- Start: the section in the URL, else the tab's opener (Biomechanics: the one that needs a look) ---- */
  function openerOf(g) { var l = inGroup(g); return g === 'biomech' ? worstIn(l) : l[0]; }
  var current = asked || openerOf(group);
  var heroSec = document.getElementById('heroSec'), topEl = document.getElementById('bmTop'), pickEl = document.getElementById('bmPick');

  function heroOn() { return group === 'biomech'; }
  function setGroup(g) {
    group = g; sections = inGroup(g); if (groupOf(current.id) !== g) current = openerOf(g);
    heroSec.hidden = !heroOn(); if (!heroOn()) topEl.hidden = pickEl.hidden = true; if (!heroOn() && typeof hero !== 'undefined' && hero) hero.pause();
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
        U.rangeBar(v, r.rangeFor(foot), r.events, lv) + '<span class="mr-foot"><span>' + (off === null ? 'Session average ' + val(r.valueFor(foot), d.unit, d.dp) : U.normWord(pl) + ' ' + U.norm(n, d.unit, d.dp)) + '</span><span' + (lv === 'outside' ? ' class="mr-out"' : '') + '>' + (off === null ? 'No history' : off ? signed(off, d.unit, 0) + (pl.rtp ? ' vs before' : ' vs usual') : 'Same') + '</span></span></button>';
    }).join('') || '<p class="row-sub">Too far from the sideline camera for joint angles. Not measured, not zero.</p>';
  }
  function markRow() { [].forEach.call(momRows.querySelectorAll('[data-key]'), function (b) { b.classList.toggle('active', b.dataset.key === hero.state.key); }); }

  /* ---- One finding in full -------------------------------------------------------------- */
  var tabs = document.getElementById('tabs'), sectionEl = document.getElementById('section');
  var spanEl = document.createElement('div'); tabs.parentNode.appendChild(spanEl);                                         // 4 or 8 weeks, beside the categories of Over time
  function renderSection() {
    tabs.parentNode.hidden = sections.length < 2 && !current.tabs;      // one section (Gym): no tab bar, just the page
    spanEl.hidden = !current.period; spanEl.innerHTML = current.period ? current.period(shown.span) : '';
    tabs.innerHTML = sections.map(function (s) {
      return s.tabs ? s.tabs(s === current ? shown.time : null) : '<button class="tab' + (s.id === current.id ? ' active' : '') + '" type="button" role="tab" aria-selected="' + (s.id === current.id) + '" data-section="' + s.id + '">' +
        s.tab + (s.level !== 'normal' ? ' <span class="tab-dot ' + s.level + '"></span>' : '') + '</button>';
    }).join('');
    sectionEl.innerHTML = Fd.render(current, { pl: pl, i: hero.state.area === current.area ? hero.state.i : -1, ex: shown.ex, span: shown.span, cut: shown.cut, pitch: shown.pitch, mom: shown.mom, time: shown.time, key: heroOn() ? hero.state.key : null });
    C.mount(sectionEl); window.BioCompare.mount(sectionEl); fitBars();
  }

  function renderAll() {
    var st = hero.state;
    if (heroOn() && current.id !== 'sides' && current.id !== st.area && sec(st.area)) current = sec(st.area);      // a rep of another kind brings its own tab
    if (view !== 'session') { renderDelivery(); renderMoment(); renderSection(); return; }
    history.replaceState(null, '', U.playerUrl(pl.id) + '&g=' + group + '&s=' + current.id + '&area=' + st.area + '&i=' + st.i + '&m=' + st.key + (current.id === 'time' && shown.time !== 'all' ? '&t=' + shown.time : ''));
    renderDelivery(); renderMoment(); renderKino(); renderTop(); renderSection();
  }
  /* Biomechanics: the chosen measure is the player's own, so the picker, the answer, the dots, the pictures and the cards below always agree.
     Left vs right looks across measures, so it has no picker */
  function renderTop() {
    var st = hero.state, one = heroOn() && current.id !== 'sides'; topEl.hidden = pickEl.hidden = !one; if (!one) { topEl.innerHTML = ''; return; }
    U.select(document.getElementById('measPick'), Fd.legsOf(st.key).id, Fd.measuresOf(pl, st.area)); topEl.innerHTML = Fd.biomechTop(pl, st);
  }
  function choose(id) {                                         // a measure: on this rep where it was taken, else on the rep furthest from usual
    var M = Fd.legsOf(id), e = meta(), x = M.L.filter(function (l) { return B.has(e.vals[l.key]) && (!l.leg || l.leg === e.foot); })[0];
    if (x) hero.select(x.key); else { var rep = Fd.furthest(pl, id) || B.eventsOf(pl, hero.state.area)[0]; hero.load({ area: hero.state.area, i: rep.i, key: id, angles: true }); }
  }
  document.getElementById('measPick').addEventListener('change', function (e) { if (e.detail) choose(e.detail.value); });
  topEl.addEventListener('click', function (e) { var b = e.target.closest('[data-i]'); if (!b) return; hero.load({ area: b.dataset.area, i: +b.dataset.i, key: b.dataset.m }); var f = topEl.querySelector('.bp-dot.current'); if (f) f.focus({ preventScroll: true }); toHero(); });
  function renderKino() { BioKino.render(kinoEl, hero); BioKino.mark(kinoEl, hero.momentOf(hero.state.key).key); }
  kinoEl.addEventListener('click', function (e) { var b = e.target.closest('[data-moment]'); if (b) { hero.seekMoment(b.dataset.moment); toHero(); } });

  /* ---- Events: everything drives the video ------------------------------------------------ */
  function toHero() { if (heroOn()) heroEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }     // only as far as needed
  function openSection(id, play, clip) {
    current = sec(id); setGroup(groupOf(id));
    if (play && heroOn()) hero.load(Object.assign({}, clip || current.clip)); else renderAll();
  }
  document.getElementById('dPrev').addEventListener('click', function () { step(-1); });
  document.getElementById('dNext').addEventListener('click', function () { step(1); });
  momRows.addEventListener('click', function (e) { var b = e.target.closest('[data-key]'); if (b) hero.select(b.dataset.key); });
  tabs.addEventListener('click', function (e) {
    var t = e.target.closest('[data-section], [data-time]'); if (!t) return; var pinned = barsPinned(), kind = t.dataset.time;
    if (kind) shown.time = kind; openSection(kind ? 'time' : t.dataset.section, heroOn());
    if (kind === 'all' && seenFrom) {                          // back from a large graph: to the row it was opened from
      window.scrollTo({ top: seenFrom.y, behavior: 'instant' }); var row = sectionEl.querySelector('[data-see="' + seenFrom.id + '"]'); seenFrom = null; if (row) { row.focus({ preventScroll: true }); return; }
    } else if (pinned) toTabs();
    if (kind) tabs.querySelector('[data-time="' + kind + '"]').focus({ preventScroll: true });
  });
  spanEl.addEventListener('click', function (e) { var b = e.target.closest('[data-span]'); if (!b) return; shown.span = +b.dataset.span; renderSection(); spanEl.querySelector('[data-span="' + shown.span + '"]').focus({ preventScroll: true }); });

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
  function openDrill(e) {                                   // any drill row or card opens that drill
    var d = e.target.closest('[data-drill]'); if (!d) return false;
    e.preventDefault(); openSection('drill-' + d.dataset.drill); setView('session', true); toTabs(true); return true;
  }
  sectionEl.addEventListener('keydown', function (e) { if (e.key === 'Enter' && e.target.matches('tr[data-drill], tr[data-ex], .trend-card')) { e.preventDefault(); e.target.click(); } });
  var seenFrom = null;
  function openGraph(e) {                                  // Over time, All: a slim row opens its own large graph, in its category
    var r = e.target.closest('[data-see]'); if (!r) return false; var id = r.dataset.see;
    seenFrom = { y: window.scrollY, id: id }; shown.time = r.dataset.kind; openSection('time', heroOn());
    var g = sectionEl.querySelector('[data-measure="' + id + '"]'); if (!g) { toTabs(); return true; }
    g.scrollIntoView({ behavior: 'instant', block: 'center' }); g.focus({ preventScroll: true }); g.classList.add('seen'); setTimeout(function () { g.classList.remove('seen'); }, 1600); return true;
  }
  function openOther(e) {                                  // a trend card or link opens the section behind it, on its own tab
    var o = e.target.closest('[data-open]'); if (!o || !sec(o.dataset.open)) return false;
    /* it opens on the same measure: the same angle and leg, the same exercise, the same part of the page */
    var d = o.dataset, rep = d.rep && Fd.furthest(pl, d.rep, { leg: d.leg || null });
    if (d.exercise) shown.ex = d.exercise; if (d.time) shown.time = d.time;
    openSection(d.open, true, rep ? { area: sec(d.open).area, i: rep.i, key: d.rep } : null); setView('session', true);
    var at = document.getElementById(d.at); if (at) at.scrollIntoView({ behavior: 'smooth', block: 'start' }); else toTabs(true); return true;
  }
  function drawCuts() { document.getElementById('mvChips').innerHTML = Fd.chipsOf(pl, shown); document.getElementById('mvPitch').innerHTML = Fd.pitchOf(pl, shown); document.getElementById('mvCut').innerHTML = Fd.cutOf(pl, shown); }
  sectionEl.addEventListener('click', function (e) {
    var mo = e.target.closest('[data-mom]');                  // a moment in the list or on the timeline: the large picture changes
    if (mo) { shown.mom = mo.dataset.mom; var inList = !!mo.closest('.dl-list'), box = document.getElementById('dlMoments'); box.innerHTML = Fd.momentsOf(pl, B.DRILL[current.id.slice(6)], shown); box.querySelector((inList ? '.dl-list' : '.dl-line') + ' [data-mom="' + shown.mom + '"]').focus({ preventScroll: true }); return; }
    if (watchFrom(e) || openDrill(e) || openGraph(e) || openOther(e)) return;
    var pf = e.target.closest('[data-pitch]'), mark = e.target.closest('.rf-cut');
    if (pf) {                                                 // the drill filter above the pitch; the chosen cut moves into the drill shown
      var d1 = B.DRILL[pf.dataset.pitch], was = B.eventsOf(pl, 'cut')[shown.cut] || Fd.cutRep(pl), rep1 = d1 && was.drill !== d1 ? Fd.cutRep(pl, d1) || B.eventsOf(pl, 'cut').filter(function (x) { return x.drill === d1; })[0] : was;
      shown.pitch = pf.dataset.pitch; shown.cut = rep1 ? rep1.i : null; drawCuts();
      sectionEl.querySelector('[data-pitch="' + shown.pitch + '"]').focus({ preventScroll: true }); return;
    }
    if (mark) { shown.cut = +mark.dataset.i; drawCuts(); return; }   // a cut on the pitch fills the Selected cut panel
    var ex = e.target.closest('[data-ex]');
    if (ex) { shown.ex = ex.dataset.ex; renderSection(); return; }
    var clip = e.target.closest('[data-clip]');
    if (clip && clip.hasAttribute('data-still') && !heroOn()) { openStill({ area: clip.dataset.area, i: +clip.dataset.i, key: clip.dataset.m }); return; }
    if (clip && !heroOn()) { show({ area: clip.dataset.area, i: +clip.dataset.i, key: clip.dataset.m, angles: true }); return; }   // a close-up outside Biomechanics: the same player, in a dialog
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
      if (b.dataset.area) { show({ area: b.dataset.area, i: i, key: b.dataset.m, angles: b.hasAttribute('data-angles') }); return; }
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

  var landOn = location.hash.slice(1);                         // a headline about part of a page opens on that part (attention.js); read before the address is rewritten
  renderAll();
  setView(view, true);
  if (landOn) { var land = function () { var el = document.getElementById(landOn); if (el) el.scrollIntoView({ block: 'start', behavior: 'instant' }); }; land(); window.addEventListener('load', function () { setTimeout(land, 0); }); }
})();
