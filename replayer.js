/* ============================================================================
   Hero replay · the big player on the Biomechanics tab
   ----------------------------------------------------------------------------
   The design-system .clip-player over a close-up of each moment of the rep (stillvideo.js), with the body lines
   and one measure drawn on (posed.js). Playing runs through the moments; a measure shows at the moment it is
   taken. The angles are off until "Show angles" is switched on or a measure is chosen; "Show normal pose" then adds
   where the player's normal is.

   var hero = BioReplay.create(hostEl, { pl, area, i, key, angles, onChange, onMoment })
     hero.load({ area, i, key, angles })   switch rep / area (rebuilds the player when needed)
     hero.select(key)              show another measure (jumps to its moment and its view)
     hero.go(i)                    another rep, same measure
     hero.seekMoment(moment)       another moment of the same rep · hero.pause()
     hero.state · hero.rows() · hero.row(key) · hero.levelOf(row) · hero.momentOf(key) · hero.phases() · hero.momentSec(moment)
   ============================================================================ */
window.BioReplay = (function () {
  var B = window.BIO, T = window.BioMoments, U = window.BioUI;

  function create(host, ctx) {
    var st = { pl: ctx.pl, area: null, i: 0, key: null, view: 'side', moment: null, angles: !!ctx.angles, ghost: true }, rows = [], byKey = {}, built = null, video = null, pic = null, tag = null, hint = null, drawn = '';
    host.innerHTML = '<div class="replay-bar"><div class="segment rp-views"></div><div class="rp-switches"><label class="switch rp-ghost"><input type="checkbox" class="rp-ghost-sw" checked><span class="track"></span>Show normal pose</label><label class="switch"><input type="checkbox" class="rp-angles-sw"><span class="track"></span>Show angles</label></div></div><div class="rp-slot"></div>';
    var seg = host.querySelector('.rp-views'), slot = host.querySelector('.rp-slot'), ghostSw = host.querySelector('.rp-ghost'), anglesSw = host.querySelector('.rp-angles-sw'), VIEW = { side: 'Side-on', front: 'Front-on' };

    function n() { return rows.length ? rows[0].events.length : 0; }
    function levelOf(r, i) { i = i === undefined ? st.i : i; return r.def.unit === '°' && U.outside(r.events[i], r.rangeFor(rows.meta[i].foot)) ? 'outside' : 'normal'; }   // speeds follow the drill: only movement is judged
    function momentOf(key) { return T.of(st.area, key); }
    function valued(r) { return B.has(r.events[st.i]); }
    function data() {
      rows = B.profile(st.pl, st.area); byKey = {};
      rows.forEach(function (r) { byKey[r.def.key] = r; });
      if (!byKey[st.key]) st.key = (rows.filter(function (r) { return r.flag; })[0] || rows.filter(function (r) { return r.def.head; })[0] || rows[0]).def.key;
      st.i = Math.max(0, Math.min(n() - 1, st.i | 0));
    }
    function aim(key) { st.key = key; st.moment = momentOf(key).key; st.view = T.viewFor(st.area, key); }          // the moment and the view a measure is read from

    /* the player itself: rebuilt only when the kind of rep changes (other length, other moments) */
    function build() {
      if (built === st.area) return; built = st.area; if (video) video.pause();
      var A = T.actions[st.area];
      slot.innerHTML = '<div class="clip-player" data-moments="' + A.moments.map(function (m) { return (m.t * A.duration).toFixed(2) + ':' + m.label; }).join(',') + '"><div class="cp-stage"><video muted playsinline aria-hidden="true"></video><div class="rp-pic"></div><span class="rp-tag on-video"></span><button class="rp-hint" type="button" hidden></button></div></div>';
      var el = slot.firstChild; video = el.querySelector('video'); pic = el.querySelector('.rp-pic'); tag = el.querySelector('.rp-tag'); hint = el.querySelector('.rp-hint'); drawn = '';
      window.BioVideo.drive(video, A.duration, frame);
      window.MeridianClipPlayer.init(el);
      el.addEventListener('moment', function () { video.pause(); });
      hint.addEventListener('click', function () { aim(st.key); show(); });
    }
    function frame(sec) {
      var M = T.actions[st.area].moments, t = sec / T.actions[st.area].duration, cur = M[0];
      M.forEach(function (m) { if (t >= m.t - 0.02) cur = m; });
      var moved = cur.key !== st.moment; st.moment = cur.key; draw();
      if (moved && ctx.onMoment) ctx.onMoment(cur);
    }
    function draw() {
      var e = rows.meta[st.i], r = byKey[st.key], goal = momentOf(st.key), at = goal.key === st.moment, sig = [st.i, st.key, st.view, st.moment, st.angles, st.ghost].join('|');
      if (sig === drawn) return; drawn = sig;                                                             // a frame where nothing changed
      var V = T.actions[st.area].views, show = at && valued(r), nm = show && r.def.unit === '°' ? r.normalFor(e.foot) : null;
      anglesSw.checked = st.angles; slot.firstChild.classList.toggle('angles', st.angles);
      ghostSw.style.display = st.angles && r.def.unit === '°' && B.has(r.normalFor(e.foot)) ? '' : 'none';                // nothing to compare with yet
      seg.hidden = V.length < 2;
      seg.innerHTML = V.length < 2 ? '' : V.map(function (v) { return '<button class="tab' + (v === st.view ? ' active' : '') + '" type="button" data-view="' + v + '" aria-pressed="' + (v === st.view) + '">' + VIEW[v] + '</button>'; }).join('');
      pic.innerHTML = window.BioPosed.svg({ area: st.area, e: e, moment: st.moment, view: st.view, key: show ? st.key : null, text: show ? U.read(r.def, r.events[st.i]) : '', lead: st.key, crop: 'wide', plain: !st.angles,
        normal: st.ghost && B.has(nm) ? { off: r.events[st.i] - nm, text: (st.pl.rtp ? 'before injury ' : 'normal ') + U.norm(nm, r.def.unit, r.def.dp) } : null });
      tag.textContent = e.drill.name + ' · ' + T.one(st.area, st.moment).label.toLowerCase();
      hint.hidden = !st.angles || at || !valued(r);
      hint.innerHTML = '<i class="ph ph-crosshair"></i>Go to ' + goal.label.toLowerCase() + ' to see ' + r.def.label.toLowerCase();
    }
    function show() {
      var want = st.moment; build(); video.pause(); st.moment = want;                                      // a new player starts at 0 by itself
      T.actions[st.area].moments.forEach(function (m) { new Image().src = window.BioStills.close(st.area, rows.meta[st.i], m.key, st.view).src; });      // ready before play reaches them
      video.currentTime = T.sec(st.area, st.moment);
      if (ctx.onChange) ctx.onChange(st); if (ctx.onMoment) ctx.onMoment(T.one(st.area, st.moment));
    }

    /* Side-on and Front-on each show a measure that is read from there: the knee bend from the side, the knee inward from the front */
    seg.addEventListener('click', function (ev) {
      var b = ev.target.closest('[data-view]'); if (!b) return; var v = b.dataset.view;
      if (T.viewFor(st.area, st.key) !== v || byKey[st.key].def.unit !== '°') { var r = rows.filter(function (x) { return x.def.unit === '°' && T.viewFor(st.area, x.def.key) === v; }).sort(function (a, c) { return valued(c) - valued(a); })[0]; if (r) st.key = r.def.key; }
      aim(st.key); show();
    });
    anglesSw.addEventListener('change', function () { st.angles = anglesSw.checked; draw(); });
    host.querySelector('.rp-ghost-sw').addEventListener('change', function (ev) { st.ghost = ev.target.checked; draw(); });

    var api = {
      state: st,
      rows: function () { return rows; },
      row: function (key) { return byKey[key || st.key]; },
      count: n, levelOf: levelOf, momentOf: momentOf,
      load: function (o) { if (o.angles) st.angles = true; if (o.area) st.area = o.area; if (o.key) st.key = o.key; if (o.i !== undefined && o.i !== null) st.i = +o.i; data(); aim(st.key); show(); },
      select: function (key) { st.angles = true; aim(key);                                                   // choosing a measure is asking to see it
         show(); },
      go: function (i) { st.i = Math.max(0, Math.min(n() - 1, i)); show(); },
      pause: function () { if (video) video.pause(); },
      phases: function () { return T.actions[st.area].moments; },
      momentSec: function (m) { return T.sec(st.area, m); },
      seekMoment: function (m) {
        var here = rows.filter(function (r) { return r.def.unit === '°' && valued(r) && momentOf(r.def.key).key === m; })[0];
        if (momentOf(st.key).key === m) aim(st.key); else if (here) aim(here.def.key); else st.moment = m;
        show();
      }
    };
    api.load({ area: ctx.area, i: ctx.i, key: ctx.key });
    return api;
  }
  return { create: create };
})();
