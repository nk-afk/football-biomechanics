/* ============================================================================
   One picture for every drill and every kind of action
   ----------------------------------------------------------------------------
   BioStills.cover(drillId)   the picture of the whole drill
   BioStills.of(area, e)      the picture for one rep: e.drill and e.what (data.js) decide, so a counterpress always
                              looks like a counterpress and 10v10 never borrows a picture from 11v11.
   BioStills.close(area, e)   one player up close, for Biomechanics: { src, flip }. flip mirrors it, so the planted (or
                              striking) leg is the one the page says
   BioStills.html(o)          the large version: { src, alt, time }. Nothing plays: the play mark is not a button.
                              { src, alt, tag, flip } without a time: a close-up, no play mark
   The pictures show the kind of drill, never a named player. They live in media/, named by drill.
   To change one, replace the file or its name here: every page follows.
   ============================================================================ */
window.BioStills = (function () {
  var COVER = { D1: 'd1-3v2', D2: 'd2-10v10', D3: 'd3-11v11', D4: 'd4-cutback' };
  /* several names = shared out over the reps. 'decel:…' is only for stops, 'running:…' only for runs: a player's
     fastest run, hardest stop and cut sit side by side, so they should not share a picture */
  var ACTION = {
    D1: { 'Hurdle hop': 'd1-hurdles', 'Beating the first defender': 'd1-carry', 'Carry into the 3v2': 'd1-carry', 'Closing down the carrier': 'd1-carry', 'Checking back to receive': 'd1-3v2', 'Support run in the 3v2': 'd1-3v2', 'Pass': 'd1-3v2' },
    D2: { 'running:Counterpress': 'd2-10v10', 'decel:Counterpress': 'd2-counterpress', 'Counterpress': 'd2-press', 'Losing a marker': 'd2-marker', 'decel:Pressing the ball carrier': 'd2-counterpress', 'Pressing the ball carrier': 'd2-press', 'Stopping to block the pass': 'd2-10v10' },
    D3: { 'Recovery run': ['d3-recovery', 'd3-run-behind'], 'decel:Recovery run': 'd3-stop', 'Tracking a runner': 'd3-run-behind', 'Build-up support': ['d3-buildup', 'd3-buildup-wide'], 'Counterattack run': 'd3-buildup', 'Counterattack': 'd3-buildup', 'Holding the defensive line': 'd3-line', 'End of a run in behind': 'd3-run-behind', 'Run in behind': 'd3-run-behind' },
    D4: { 'Near-post run': 'd4-near-post', 'Pulling away to the far post': 'd4-far-post', 'Cut-back run': 'd4-cutback', 'Arriving for the cut-back': 'd4-byline', 'Run onto the cross': 'd4-arrive', 'Cross': 'd4-cross', 'Shot': 'd4-shot' }
  };
  function url(n) { return 'media/' + n + '.jpg'; }
  function cover(id) { return url(COVER[id]); }
  function of(area, e) {
    var m = ACTION[e.drill.id], n = m[area + ':' + e.what] || m[e.what];
    return !n ? cover(e.drill.id) : url(typeof n === 'string' ? n : n[e.i % n.length]);
  }
  /* [picture, the leg it shows]: planted for a cut or a stop, striking for a pass or a shot. No leg = both feet, or it does not matter.
     By drill, then by action where a drill has two */
  var CLOSE = {
    cut: { D1: ['cut-d1', 'L'], D2: ['cut-d2', 'L'], D3: ['cut-d3', 'L'], D4: ['cut-d4', 'R'], 'Build-up support': ['cut-d3-b', 'R'], 'Counterattack run': ['cut-d3-b', 'R'] },
    decel: { D1: ['decel-d1'], D2: ['decel-d2', 'R'], D3: ['decel-d3'], D4: ['decel-d4'], 'Recovery run': ['cut-d3', 'L'] },
    landing: { D1: ['landing-d1'] },
    running: { D1: ['running-d1'], D2: ['running-d2'], D3: ['running-d3'], D4: ['running-d4'] },
    strike: { D1: ['strike-d1', 'R'], D4: ['strike-d4', 'R'], 'Shot': ['strike-d4-b', 'R'] }
  };
  function close(area, e) {
    var c = CLOSE[area][e.what] || CLOSE[area][e.drill.id]; if (!c) return { src: of(area, e), flip: false };
    return { src: url('close/' + c[0]), flip: !!c[1] && !!e.foot && !e.both && c[1] !== e.foot };
  }
  function html(o) {
    return '<div class="still"><img src="' + o.src + '" alt="' + o.alt + '"' + (o.flip ? ' class="flip"' : '') + '>' + (o.tag ? '<span class="rp-tag on-video">' + o.tag + '</span>' : '') +
      (o.time ? '<span class="still-play" aria-hidden="true"></span><span class="clip-dur">' + o.time + '</span>' : '') + '</div>';
  }
  return { cover: cover, of: of, close: close, CLOSE: CLOSE, html: html, ACTION: ACTION };
})();
