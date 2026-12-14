/* ============================================================================
   Clip cards · NEW COMPONENT (.clip) — propose for the design system
   ----------------------------------------------------------------------------
   One cut / hard stop / landing / run as a picture with a play mark, its length, and a caption underneath.
   Nothing plays: selecting a card opens the rep.

   BioClip.thumb(o)  → HTML   o: { id, area, i, key, title, meta, tag, label, close }
     close: true   the player up close with the measure drawn on (posed.js), for Biomechanics
     otherwise     the picture of that action in that drill (stills.js)
   ============================================================================ */
window.BioClip = (function () {
  var B = window.BIO, U = window.BioUI, T = window.BioMoments;
  function thumb(o) {
    var p = B.byId(o.id), e = B.eventsOf(p, o.area)[o.i], d = B.DEF[o.key], v = e.vals[o.key];
    return '<button class="clip" type="button" data-clip' + (o.close ? '' : ' data-still') + ' data-area="' + o.area + '" data-i="' + o.i + '" data-m="' + o.key + '" aria-label="' + o.label + '"><span class="clip-stage">' +
      (o.close ? window.BioPosed.svg({ area: o.area, e: e, moment: T.of(o.area, o.key).key, view: T.viewFor(o.area, o.key), key: B.has(v) ? o.key : null, text: B.has(v) ? U.read(d, v) : '', crop: 'card' })
        : '<img class="clip-img" src="' + window.BioStills.of(o.area, e) + '" alt="" loading="lazy">') +
      '<span class="clip-play" aria-hidden="true"></span><span class="clip-dur">' + MeridianFormat.clock(T.actions[o.area].duration) + '</span></span>' +
      '<span class="clip-cap"><span class="clip-top"><span class="clip-title">' + o.title + '</span>' + (o.tag || '') + '</span>' + (o.meta ? '<span class="clip-meta">' + o.meta + '</span>' : '') + '</span></button>';
  }
  return { thumb: thumb };
})();
