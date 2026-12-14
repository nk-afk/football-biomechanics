/* ============================================================================
   Clip cards · NEW COMPONENT (.clip) — propose for the design system
   ----------------------------------------------------------------------------
   One cut / hard stop / landing / run as a picture with a play mark, its length, and a caption underneath.
   Selecting a card opens the rep. A close-up runs through its moments while the mouse is on it.

   BioClip.thumb(o)  → HTML   o: { id, area, i, key, title, meta, tag, label, close }
     close: true   the player up close with the measure drawn on (posed.js), for Biomechanics
     otherwise     the picture of that action in that drill (stills.js)
   BioClip.mount(scope)       the hover preview
   ============================================================================ */
window.BioClip = (function () {
  var B = window.BIO, U = window.BioUI, T = window.BioMoments;
  function thumb(o) {
    var p = B.byId(o.id), e = B.eventsOf(p, o.area)[o.i], d = B.DEF[o.key], v = e.vals[o.key];
    return '<button class="clip" type="button" data-clip' + (o.close ? '' : ' data-still') + ' data-id="' + o.id + '" data-area="' + o.area + '" data-i="' + o.i + '" data-m="' + o.key + '" aria-label="' + o.label + '"><span class="clip-stage">' +
      (o.close ? window.BioPosed.svg({ area: o.area, e: e, moment: T.of(o.area, o.key).key, view: T.viewFor(o.area, o.key), key: B.has(v) ? o.key : null, text: B.has(v) ? U.read(d, v) : '', crop: 'card' })
        : '<img class="clip-img" src="' + window.BioStills.of(o.area, e) + '" alt="" loading="lazy">') +
      '<span class="clip-play" aria-hidden="true"></span>' + (o.close ? '<span class="clip-moment">' + T.of(o.area, o.key).label + '</span>' : '') + '<span class="clip-dur">' + MeridianFormat.clock(T.actions[o.area].duration) + '</span></span>' +
      '<span class="clip-cap"><span class="clip-top"><span class="clip-title">' + o.title + '</span>' + (o.tag || '') + '</span>' + (o.meta ? '<span class="clip-meta">' + o.meta + '</span>' : '') + '</span></button>';
  }
  function mount(scope) {
    [].forEach.call(scope.querySelectorAll('[data-clip]:not([data-still]):not([data-live])'), function (el) {
      el.dataset.live = ''; var timer = 0, first = el.querySelector('.posed').outerHTML, d = el.dataset, M = T.actions[d.area].moments, home = T.of(d.area, d.m).key;
      function put(h) { el.querySelector('.posed').outerHTML = h; }
      function play() {
        if (timer) return; var i = -1, e = B.eventsOf(B.byId(d.id), d.area)[+d.i]; el.classList.add('playing');
        timer = setInterval(function () { i = (i + 1) % M.length; put(M[i].key === home ? first : window.BioPosed.svg({ area: d.area, e: e, moment: M[i].key, view: T.viewFor(d.area, d.m), lead: d.m, crop: 'card' })); }, 600);
      }
      function stop() { if (!timer) return; clearInterval(timer); timer = 0; el.classList.remove('playing'); put(first); }
      el.addEventListener('mouseenter', play); el.addEventListener('mouseleave', stop); el.addEventListener('focus', play); el.addEventListener('blur', stop);
    });
  }
  return { thumb: thumb, mount: mount };
})();
