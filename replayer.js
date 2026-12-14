/* ============================================================================
   Hero replay · the big video on the player page
   ----------------------------------------------------------------------------
   The design-system .clip-player. Two sources:
     · footage  real clips per player (window.BIO_FOOTAGE, clips/footage.js).
                Local only: on the public site the file is absent and this mode never shows.
                The clip stands in for the selected rep; the numbers stay sample data.
     · figure   the skeleton (Skeleton.fakeVideo), any area. The selected measure is drawn
                on the figure at its moment; "Show usual pose" adds the dashed normal.
   With ctx.pic a rep opens on its picture (stills.js), the figure one click away. Choosing a measure or a
   moment always goes to the figure: no measured angle is ever drawn on a picture.

   var hero = BioReplay.create(hostEl, { pl, area, vs, i, key, pic, figure, onChange, onMoment })
     hero.load({ area, vs, i, key, figure })   figure: true skips the picture · switch rep / area (rebuilds the player when needed)
     hero.select(key)                  show another measure (jumps to its moment)
     hero.go(i)                        another rep, same measure
     hero.state · hero.rows() · hero.row(key) · hero.levelOf(row) · hero.momentOf(key)
     hero.phases() · hero.clipFor() · hero.momentSec(key) · hero.seekMoment(key)   (kinogram)
   ============================================================================ */
window.BioReplay = (function () {
  var B = window.BIO, K = window.Skeleton, U = window.BioUI;

  function create(host, ctx) {
    var C = window.BioClip, FOOT = C && C.FOOT && C.FOOT();          // real clips (clips/footage.js)
    var st = { pl: ctx.pl, area: null, vs: ctx.vs || 'pace', i: 0, key: null, view: 'side', ghost: true, t: 0, footage: true, pic: false };
    var rows = [], byKey = {}, act = null, dur = 0, el = null, video = null, svg = null, hint = null, tag = null, lastMoment = null;
    var built = '', clip = null;

    host.innerHTML =
      '<div class="replay-bar"><div class="segment rp-views"></div>' +
      '<label class="switch rp-ghost"><input type="checkbox" class="rp-ghost-sw" checked><span class="track"></span>Show normal pose</label></div>' +
      '<div class="rp-slot"></div><div class="rp-pic" hidden></div><p class="rp-note" hidden></p>';
    var seg = host.querySelector('.rp-views'), slot = host.querySelector('.rp-slot'), picEl = host.querySelector('.rp-pic'), note = host.querySelector('.rp-note'), ghostSw = host.querySelector('.rp-ghost');
    var VIEW_LABEL = function (v) { return v === 'side' ? 'Side-on' : 'Front-on'; };

    function hasFootage() { return !!FOOT && !!C.footFor(st.pl.id, st.area, st.i); }
    function mode() { return hasFootage() && st.footage ? 'footage' : 'figure'; }
    function n() { return rows.length ? rows[0].events.length : 0; }
    function foot() { return rows.meta[st.i].foot; }
    function levelOf(r, i) { i = i === undefined ? st.i : i; return r.def.unit === '°' && U.outside(r.events[i], r.rangeFor(rows.meta[i].foot)) ? 'outside' : 'normal'; }   // speeds follow the drill: only movement is judged
    function vals() { var o = {}; rows.forEach(function (r) { o[r.def.key] = r.events[st.i]; }); o._foot = foot(); return o; }
    /* the same rep, with the player's normal angles where there is one; null when nothing here has a normal */
    function normalPose() { var o = vals(), any = false; rows.forEach(function (r) { var n = r.def.unit === '°' ? r.normalFor(foot()) : null; if (B.has(n) && B.has(o[r.def.key])) { o[r.def.key] = n; any = true; } }); return any ? o : null; }
    function momentAt(t) { var cur = act.moments[0]; act.moments.forEach(function (m) { if (t >= m.t - 0.02) cur = m; }); return cur; }
    function momentOf(key) { return momentAt(K.overlayTime(st.area, key)); }
    /* footage: each clip carries its own moment times (seconds into the clip) */
    function footSec(key) { return Math.max(0.1, Math.min(clip.duration - 0.1, C.footSec(clip, key))); }
    function footMomentAt(sec) { var cur = act.moments[0]; act.moments.forEach(function (m) { if (sec >= footSec(m.key) - 0.02) cur = m; }); return cur; }

    function data() {
      rows = B.profile(st.pl, st.area, st.vs); byKey = {};
      rows.forEach(function (r) { byKey[r.def.key] = r; });
      if (!byKey[st.key]) st.key = (rows.filter(function (r) { return r.flag; })[0] || rows.filter(function (r) { return r.def.head; })[0] || rows[0]).def.key;
      st.i = Math.max(0, Math.min(n() - 1, st.i | 0));
    }

    /* Rebuild the player only when what it plays changes: area, source, or (footage) the clip. */
    function ensurePlayer() {
      act = K.actions[st.area];
      var m = mode();
      clip = m === 'footage' ? C.footFor(st.pl.id, st.area, st.i) : null;
      var want = st.area + '|' + m + '|' + (clip ? clip.id : '');
      if (want !== built || !el) { built = want; buildPlayer(m); }
    }

    function buildPlayer(m) {
      if (video) video.pause();
      dur = m === 'footage' ? clip.duration : act.duration;
      slot.innerHTML = '<div class="clip-player"><div class="cp-stage">' +
        (m === 'footage'
          ? '<video src="' + clip.src + '" poster="' + clip.poster + '" preload="auto" muted playsinline></video>'
          : '<video muted playsinline aria-hidden="true"></video><svg class="rp-svg" viewBox="0 0 640 360" role="img" aria-label="Replay"></svg>') +
        '<span class="rp-tag' + (m === 'footage' ? ' on-video' : '') + '"></span><button class="rp-hint" type="button" hidden></button></div></div>';
      el = slot.firstChild; video = el.querySelector('video'); svg = el.querySelector('svg');
      hint = el.querySelector('.rp-hint'); tag = el.querySelector('.rp-tag');
      el.setAttribute('data-moments', act.moments.map(function (mo) {
        return (m === 'footage' ? footSec(mo.key) : mo.t * dur).toFixed(2) + ':' + mo.label;
      }).join(','));
      hint.addEventListener('click', seekToKey);
      if (m === 'footage') {
        video.addEventListener('timeupdate', footFrame);
        video.addEventListener('seeked', footFrame);
        video.addEventListener('error', function () {       // clips missing (e.g. the public site): fall back to the figure
          FOOT = null; built = ''; ensurePlayer(); renderViews(); changed(); seekToKey();
        }, { once: true });
      } else {
        K.fakeVideo(video, dur, frame);
      }
      MeridianClipPlayer.init(el);
      el.addEventListener('moment', function () { video.pause(); });
    }

    function frame(sec) {
      st.t = sec / dur;
      var r = byKey[st.key], d = r.def, v = r.events[st.i], at = K.overlayTime(st.area, st.key);
      var near = Math.abs(st.t - at) < 0.035;
      var e = rows.meta[st.i], norm = r.normalFor(e.foot), side = d.sided ? ', ' + U.legWord(e.foot) + ' leg' : '';
      K.draw(svg, st.area, st.view, st.t, vals(), {
        selected: st.key, showOverlay: near && B.has(v), value: v, level: levelOf(r),
        text: d.label + side + ' ' + U.read(d, v),
        sub: e.drill.name + (B.has(norm) ? ' · ' + (st.pl.rtp ? 'before injury ' : 'normal ') + U.norm(norm, d.unit, d.dp) : ''),
        usual: st.ghost ? normalPose() : null
      });
      showHint(near);
      announce(momentAt(st.t));
    }
    function footFrame() {
      if (!clip || (this && this.tagName === 'VIDEO' && this !== video)) return;   // a late event from a replaced video
      var sec = video.currentTime, m = momentOf(st.key);
      showHint(Math.abs(sec - footSec(m.key)) < 0.08);
      announce(footMomentAt(sec));
    }
    function showHint(near) {
      var d = byKey[st.key].def, m = momentOf(st.key);
      hint.hidden = near || !B.has(byKey[st.key].events[st.i]);
      hint.innerHTML = '<i class="ph ph-crosshair"></i>Go to ' + m.label.toLowerCase() + ' to see ' + d.label.toLowerCase();
    }
    function announce(cur) { if (cur.key !== lastMoment) { lastMoment = cur.key; if (ctx.onMoment) ctx.onMoment(cur); } }
    function redraw() { if (!video) return; if (mode() === 'footage') footFrame(); else frame(video.currentTime); }
    function seekToKey() {
      video.pause();
      video.currentTime = mode() === 'footage' ? footSec(momentOf(st.key).key) : K.overlayTime(st.area, st.key) * dur;
      if (mode() === 'footage') footFrame();
    }

    function renderViews() {
      var real = mode() === 'footage', pic = st.pic, e = rows.meta[st.i], p = pic ? window.BioStills.close(st.area, e) : null;
      slot.hidden = pic; picEl.hidden = !pic; if (pic && video) video.pause();
      picEl.innerHTML = pic ? window.BioStills.html({ src: p.src, flip: p.flip, alt: e.what, tag: e.drill.name }) : '';
      // a rep with footage opens on it; the figure stays one click away, for what one camera cannot show (knee inward)
      var opts = (ctx.pic ? [{ v: 'picture', label: 'Picture', on: pic }] : []).concat(hasFootage() ? [{ v: 'footage', label: 'Video', on: !pic && real }] : [])
        .concat(act.views.map(function (v) { return { v: v, label: VIEW_LABEL(v), on: !pic && !real && v === st.view }; }));
      seg.hidden = opts.length < 2;
      seg.innerHTML = opts.map(function (o) {
        return '<button class="tab' + (o.on ? ' active' : '') + '" type="button" data-view="' + o.v + '">' + o.label + '</button>';
      }).join('');
      ghostSw.style.display = pic || real || !normalPose() ? 'none' : '';
      tag.textContent = real ? clip.view : rows.meta[st.i].drill.name + ' · ' + VIEW_LABEL(st.view).toLowerCase();
      note.hidden = !real;
      if (real) note.innerHTML = '<i class="ph ph-video-camera"></i><span>Knee inward cannot be seen from this camera: choose Front-on.</span>';
    }
    function useViewFor(key) { st.view = K.viewFor(st.area, key); }
    function changed() { lastMoment = null; if (ctx.onChange) ctx.onChange(st); }
    function show() { ensurePlayer(); renderViews(); changed(); seekToKey(); }

    seg.addEventListener('click', function (e) {
      var b = e.target.closest('[data-view]'); if (!b) return;
      st.pic = b.dataset.view === 'picture'; if (st.pic) { renderViews(); return; }
      if (b.dataset.view === 'footage') st.footage = true; else { st.footage = false; st.view = b.dataset.view; }
      var was = built; ensurePlayer(); renderViews();
      if (built !== was) { changed(); seekToKey(); } else redraw();     // a new source has its own moment times
    });
    host.querySelector('.rp-ghost-sw').addEventListener('change', function (e) { st.ghost = e.target.checked; redraw(); });

    var api = {
      state: st,
      rows: function () { return rows; },
      row: function (key) { return byKey[key || st.key]; },
      count: n, levelOf: levelOf, momentOf: momentOf,
      load: function (o) {
        if (o.area) st.area = o.area;
        if (o.vs) st.vs = o.vs;
        if (o.key) st.key = o.key;
        if (o.i !== undefined && o.i !== null) st.i = +o.i;
        st.pic = !!ctx.pic && !o.figure;
        data();
        useViewFor(st.key);                      // pick the view first: the new area may not have the old one
        show();
      },
      select: function (key) { st.pic = false; st.key = key; useViewFor(key); show(); },
      go: function (i) { st.i = Math.max(0, Math.min(n() - 1, i)); show(); },
      pause: function () { if (video) video.pause(); },
      /* for the kinogram */
      phases: function () { return act.moments; },
      clipFor: function () { return mode() === 'footage' ? C.footFor(st.pl.id, st.area, st.i) : null; },
      momentSec: function (key) {
        var m = act.moments.filter(function (x) { return x.key === key; })[0];
        return mode() === 'footage' ? footSec(key) : m.t * dur;
      },
      seekMoment: function (key) { if (st.pic) { st.pic = false; renderViews(); } video.pause(); video.currentTime = api.momentSec(key); redraw(); }
    };
    api.load({ area: ctx.area, vs: ctx.vs, i: ctx.i, key: ctx.key, figure: ctx.figure });
    return api;
  }
  return { create: create };
})();
