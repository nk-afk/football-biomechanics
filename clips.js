/* ============================================================================
   Clip thumbnails · NEW COMPONENT (.clip) — propose for the design system
   ----------------------------------------------------------------------------
   One cut / hard stop / landing / run as a video thumbnail: the skeleton
   frozen at the moment that matters, the measure drawn on it, a circular
   play button, the moment + length, and a caption underneath. Hover plays it.
   o.still: the picture of that action (stills.js) instead of the figure; o.close: the player up close. They do not play.

   BioClip.thumb(o)  → HTML       o: { id, area, vs, i, key, title, meta, badge:{cls,text}, href | button:true, still:true, close:true }
   BioClip.mount(scope)           draws every unmounted [data-clip] in scope
   ============================================================================ */
window.BioClip = (function () {
  var B = window.BIO, K = window.Skeleton, U = window.BioUI;
  var cache = {};
  function prof(id, area, vs) {
    var k = id + '|' + area + '|' + (vs || 'pace');
    return cache[k] || (cache[k] = B.profile(B.byId(id), area));
  }
  function rowOf(id, area, vs, key) { return prof(id, area, vs).filter(function (r) { return r.def.key === key; })[0]; }
  function vals(id, area, vs, i) { var o = {}; prof(id, area, vs).forEach(function (r) { o[r.def.key] = r.events[i]; }); o._foot = prof(id, area).meta[i].foot; return o; }
  /* ---- Real footage (clips/footage.js) --------------------------------------------------------- *
     A clip stands in for one rep of one player (clip.rep); that rep's thumbnail, the hero and the kinogram
     play it instead of the figure. A clip without a rep is shared out over all of them (rep i → clip i mod n). */
  function FOOT() { var f = window.BIO_FOOTAGE; return f && f.clips && f.assign ? f : null; }
  var footIdx = null;
  function footList(pid, area) {
    var f = FOOT(); if (f && !f.assign[pid]) pid = (B.footAlias || {})[pid];
    if (!f || !pid || !f.assign[pid]) return [];
    if (!footIdx) { footIdx = {}; f.clips.forEach(function (c) { footIdx[c.id] = c; }); }
    return f.assign[pid].map(function (id) { return footIdx[id]; }).filter(function (c) { return c && c.area === area; });
  }
  function footFor(pid, area, i) { var L = footList(pid, area).filter(function (c) { return c.rep === undefined || c.rep === +i; }); return L.length ? L[(+i || 0) % L.length] : null; }
  function momentKey(area, key) {
    var t = K.overlayTime(area, key), cur = K.actions[area].moments[0];
    K.actions[area].moments.forEach(function (m) { if (t >= m.t - 0.02) cur = m; });
    return cur.key;
  }
  function footSec(clip, mkey) { var t = clip.moments[mkey]; return t === undefined ? 0 : t; }

  function momentLabel(area, key) {
    var t = K.overlayTime(area, key), cur = K.actions[area].moments[0];
    K.actions[area].moments.forEach(function (m) { if (t >= m.t - 0.02) cur = m; });
    return cur.label;
  }

  function thumb(o) {
    var tag = o.button ? 'button' : o.plain ? 'span' : 'a';           // plain = inside another link (e.g. a player card)
    var attrs = o.button ? ' type="button"' : o.plain ? '' : ' href="' + o.href + '"';
    var ev = (o.still || o.close) && window.BioStills ? B.eventsOf(B.byId(o.id), o.area)[o.i] : null, pic = !ev ? null : o.close ? window.BioStills.close(o.area, ev) : { src: window.BioStills.of(o.area, ev) }, fc = pic ? null : footFor(o.id, o.area, o.i), dur = MeridianFormat.clock(fc ? fc.duration : K.actions[o.area].duration);
    return '<' + tag + ' class="clip' + (o.size ? ' ' + o.size : '') + (o.active ? ' active' : '') + '"' + attrs +
      ' data-clip' + (pic ? ' data-still' : '') + ' data-id="' + o.id + '" data-area="' + o.area + '" data-vs="' + (o.vs || 'pace') + '" data-i="' + o.i + '" data-m="' + o.key + '"' +
      (o.label ? ' aria-label="' + o.label + '"' : '') + '>' +
      '<span class="clip-stage">' + (pic ? '<img class="clip-img' + (pic.flip ? ' flip' : '') + '" src="' + pic.src + '" alt="" loading="lazy">' : fc
        ? '<video class="clip-vid" muted playsinline preload="metadata" poster="' + fc.poster + '" src="' + fc.src + '" data-t="' + footSec(fc, momentKey(o.area, o.key)) + '" aria-hidden="true"></video>'
        : '<svg class="rp-svg" viewBox="40 36 560 315" aria-hidden="true"></svg>') +
        '<span class="clip-play" aria-hidden="true"></span>' +
        (pic ? '' : '<span class="clip-moment">' + momentLabel(o.area, o.key) + '</span>') + '<span class="clip-dur">' + dur + '</span></span>' +
      (o.title || o.meta ? '<span class="clip-cap">' +
        '<span class="clip-top"><span class="clip-title">' + (o.title || '') + '</span>' + (o.tag || (o.badge ? '<span class="badge ' + o.badge.cls + '">' + o.badge.text + '</span>' : '')) + '</span>' +
        (o.meta ? '<span class="clip-meta">' + o.meta + '</span>' : '') + '</span>' : '') +
    '</' + tag + '>';
  }

  /* draw the still; play on hover (loops, a bit faster than the replay) */
  var playing = null, raf = 0;
  function still(el) {
    var vid = el.querySelector('video.clip-vid');
    if (vid) { vid.pause(); if (vid.readyState >= 1) vid.currentTime = +vid.dataset.t; else vid.addEventListener('loadedmetadata', function () { vid.currentTime = +vid.dataset.t; }, { once: true }); return; }
    var d = el.dataset, area = d.area, key = d.m;
    K.draw(el.querySelector('svg'), area, K.viewFor(area, key), K.overlayTime(area, key), vals(d.id, area, d.vs, +d.i),
      { selected: key, showOverlay: true, noLabel: true });
  }
  function play(el) {
    stop();
    var vid = el.querySelector('video.clip-vid');
    if (vid) { playing = el; el.classList.add('playing'); vid.currentTime = Math.max(0, +vid.dataset.t - 2); vid.play().catch(function () {}); return; }
    var d = el.dataset, area = d.area, key = d.m, v = vals(d.id, area, d.vs, +d.i), view = K.viewFor(area, key);
    var svg = el.querySelector('svg'), len = K.actions[area].duration / 2.2 * 1000, t0 = performance.now(), at = K.overlayTime(area, key);
    playing = el; el.classList.add('playing');
    (function frame(now) {
      if (playing !== el) return;
      var t = ((now - t0) % len) / len;
      K.draw(svg, area, view, t, v, { selected: key, showOverlay: Math.abs(t - at) < 0.05, noLabel: true });
      raf = requestAnimationFrame(frame);
    })(t0);
  }
  function stop() { if (!playing) return; cancelAnimationFrame(raf); var el = playing; playing = null; el.classList.remove('playing'); still(el); }

  function mount(scope) {
    [].forEach.call((scope || document).querySelectorAll('[data-clip]:not([data-drawn])'), function (el) {
      el.setAttribute('data-drawn', ''); if (el.hasAttribute('data-still')) return;
      still(el);
      el.addEventListener('mouseenter', function () { play(el); });
      el.addEventListener('mouseleave', stop);
      el.addEventListener('focus', function () { play(el); });
      el.addEventListener('blur', stop);
    });
  }

  return { thumb: thumb, mount: mount, prof: prof, rowOf: rowOf, vals: vals, momentLabel: momentLabel,
           footList: footList, footFor: footFor, footSec: footSec, momentKey: momentKey, FOOT: FOOT };
})();
