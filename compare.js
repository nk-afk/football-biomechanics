/* ============================================================================
   Two cuts side by side: one off the left leg, one off the right. NEW COMPONENT (.cmp)
   ----------------------------------------------------------------------------
   BioCompare.html(p)        '' when one of the legs was not measured
   BioCompare.mount(scope)   draws both at foot plant; "Play both" runs them together
   The first cut is the one that matters most (the named moment, else the furthest from normal);
   the other is the cut off the other leg with the closest turn, so like is compared with like.
   ============================================================================ */
window.BioCompare = (function () {
  var B = window.BIO, U = window.BioUI, K = window.Skeleton, F = MeridianFormat, KEY = 'cut_in_knee', has = B.has;
  var BOX = '150 78 340 256', FROM = 0.08, TO = 0.96, SECONDS = 4;

  function pick(p) {
    var row = B.rowOf(p, KEY), E = B.eventsOf(p, 'cut').filter(function (e) { return has(e.vals[KEY]); }), of = function (f) { return E.filter(function (e) { return e.foot === f; }); };
    if (!of('L').length || !of('R').length) return null;
    var lead = window.BioFindings.furthest(p, KEY, { leg: row.leg }), far = of(lead.foot === 'L' ? 'R' : 'L').sort(function (a, b) { return Math.abs(a.angle - lead.angle) - Math.abs(b.angle - lead.angle); })[0];
    return lead.foot === 'L' ? [lead, far] : [far, lead];
  }
  function side(p, e) {
    var row = B.rowOf(p, KEY), v = e.vals[KEY], n = row.normalFor(e.foot), out = U.outside(v, row.rangeFor(e.foot));
    return '<div class="cmp-side"><button class="cmp-stage" type="button" data-i="' + e.i + '" data-area="cut" data-m="' + KEY + '" aria-label="Open this cut in the video"><svg class="rp-svg" viewBox="' + BOX + '" aria-hidden="true"></svg><span class="cmp-tag">' + (e.foot === 'L' ? 'Left' : 'Right') + ' leg planted</span></button>' +
      '<div class="cmp-cap"><div><b class="cmp-num' + (out ? ' mr-out' : '') + '">' + U.val(v, '°', 0) + '</b><span class="soft">knee inward' + (has(n) ? ' · ' + U.normWord(p).toLowerCase() + ' ' + U.norm(n, '°', 0) : '') + '</span></div>' +
      '<span class="row-sub">' + F.join(e.angle + '° turn', has(e.vals.cut_in) ? F.num(e.vals.cut_in, { dp: 1 }) + ' → ' + U.val(e.vals.cut_out, 'km/h', 1) : null, e.drill.short + ' ' + e.time) + '</span></div></div>';
  }
  function html(p) {
    var two = pick(p); if (!two) return '';
    return '<div class="cmp" data-cmp="' + p.id + '">' + two.map(function (e) { return side(p, e); }).join('') + '</div><div class="cmp-bar"><button class="btn sm" type="button" data-cmp-play><i class="ph ph-play"></i>Play both</button></div>';
  }
  function mount(scope) {
    [].forEach.call((scope || document).querySelectorAll('[data-cmp]:not([data-drawn])'), function (el) {
      el.setAttribute('data-drawn', '');
      var figs = [].map.call(el.querySelectorAll('.cmp-stage'), function (b) { return { svg: b.querySelector('svg'), v: window.BioClip.vals(el.dataset.cmp, 'cut', 'pace', +b.dataset.i) }; });
      var at = K.overlayTime('cut', KEY), btn = el.parentNode.querySelector('[data-cmp-play]'), raf = 0;
      function draw(t) { figs.forEach(function (f) { K.draw(f.svg, 'cut', 'front', t, f.v, { selected: KEY, showOverlay: Math.abs(t - at) < 0.06, noLabel: true }); }); }
      function stop() { cancelAnimationFrame(raf); raf = 0; btn.innerHTML = '<i class="ph ph-play"></i>Play both'; draw(at); }
      btn.addEventListener('click', function () {
        if (raf) { stop(); return; }
        btn.innerHTML = '<i class="ph ph-stop"></i>Stop'; var t0 = performance.now();
        (function frame(now) { var t = FROM + (TO - FROM) * Math.max(0, now - t0) / (SECONDS * 1000); if (t >= TO || !el.isConnected) { stop(); return; } draw(t); raf = requestAnimationFrame(frame); })(t0);
      });
      draw(at);
    });
  }
  return { html: html, mount: mount, pick: pick };
})();
