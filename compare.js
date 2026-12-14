/* ============================================================================
   Two cuts side by side: one off the left leg, one off the right. NEW COMPONENT (.cmp)
   ----------------------------------------------------------------------------
   BioCompare.html(p)        '' when one of the legs was not measured
   BioCompare.mount(scope)   "Play both" runs them together, moment by moment
   The first cut is the one that matters most (the named moment, else the furthest from normal);
   the other is the cut off the other leg with the closest turn, so like is compared with like.
   ============================================================================ */
window.BioCompare = (function () {
  var B = window.BIO, U = window.BioUI, F = MeridianFormat, KEY = 'cut_in_knee', has = B.has;

  function pick(p) {
    var row = B.rowOf(p, KEY), E = B.eventsOf(p, 'cut').filter(function (e) { return has(e.vals[KEY]); }), of = function (f) { return E.filter(function (e) { return e.foot === f; }); };
    if (!of('L').length || !of('R').length) return null;
    var lead = window.BioFindings.furthest(p, KEY, { leg: row.leg }), far = of(lead.foot === 'L' ? 'R' : 'L').sort(function (a, b) { return Math.abs(a.angle - lead.angle) - Math.abs(b.angle - lead.angle); })[0];
    return lead.foot === 'L' ? [lead, far] : [far, lead];
  }
  function side(p, e, twin) {
    var row = B.rowOf(p, KEY), v = e.vals[KEY], n = row.normalFor(e.foot), out = U.outside(v, row.rangeFor(e.foot));
    return '<div class="cmp-side"><button class="cmp-stage" type="button" data-i="' + e.i + '" data-area="cut" data-m="' + KEY + '" aria-label="Open this cut in the video">' + window.BioPosed.svg({ area: 'cut', e: e, moment: twin ? 'other' : 'plant', view: 'front', key: KEY, text: U.val(v, '°', 0), crop: 'pair' }) + '<span class="rp-tag on-video">' + (e.foot === 'L' ? 'Left' : 'Right') + ' leg planted</span></button>' +
      '<div class="cmp-cap"><div><b class="cmp-num' + (out ? ' mr-out' : '') + '">' + U.val(v, '°', 0) + '</b><span class="soft">knee inward' + (has(n) ? ' · ' + U.normWord(p).toLowerCase() + ' ' + U.norm(n, '°', 0) : '') + '</span></div>' +
      '<span class="row-sub">' + F.join(e.angle + '° turn', has(e.vals.cut_in) ? F.num(e.vals.cut_in, { dp: 1 }) + ' → ' + U.val(e.vals.cut_out, 'km/h', 1) : null, e.drill.short + ' ' + e.time) + '</span></div></div>';
  }
  function html(p) {
    var two = pick(p); if (!two) return '';
    return '<div class="cmp" data-cmp="' + p.id + '">' + two.map(function (e, i) { return side(p, e, i && e.drill === two[0].drill); }).join('') + '</div><div class="cmp-bar"><button class="btn sm" type="button" data-cmp-play><i class="ph ph-play"></i>Play both</button></div>';
  }
  function mount(scope) {
    [].forEach.call(scope.querySelectorAll('[data-cmp]:not([data-live])'), function (el) {
      el.dataset.live = ''; var p = B.byId(el.dataset.cmp), btn = el.parentNode.querySelector('[data-cmp-play]'), M = window.BioMoments.actions.cut.moments, timer = 0;
      var two = [].map.call(el.querySelectorAll('.cmp-stage'), function (b) { return { b: b, e: B.eventsOf(p, 'cut')[+b.dataset.i], first: b.querySelector('.posed').outerHTML }; });
      function put(x, h) { x.b.querySelector('.posed').outerHTML = h; }
      function stop() { clearTimeout(timer); timer = 0; btn.innerHTML = '<i class="ph ph-play"></i>Play both'; two.forEach(function (x) { put(x, x.first); }); }
      btn.addEventListener('click', function () {
        if (timer) { stop(); return; }
        btn.innerHTML = '<i class="ph ph-stop"></i>Stop'; var i = 0;
        (function next() {
          if (i >= M.length || !el.isConnected) { stop(); return; }
          var m = M[i++]; two.forEach(function (x) { put(x, m.key === 'plant' ? x.first : window.BioPosed.svg({ area: 'cut', e: x.e, moment: m.key, view: 'front', crop: 'pair' })); });
          timer = setTimeout(next, 1000);
        })();
      });
    });
  }
  return { html: html, mount: mount, pick: pick };
})();
