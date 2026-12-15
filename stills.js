/* ============================================================================
   One picture for every drill and every kind of action
   ----------------------------------------------------------------------------
   BioStills.cover(drillId)   the picture of the whole drill
   BioStills.of(area, e)      the picture for one rep: e.drill and e.what (data.js) decide, so a counterpress always
                              looks like a counterpress and 10v10 never borrows a picture from 11v11.
   BioStills.close(area, e, moment, view, key)   one player up close, for Biomechanics: { name, src, flip }. flip mirrors it, so the
                              planted (or striking) leg is the one the page says. posed.js draws the joints and the angle on it
   BioStills.reel(drillId)    every picture of a drill, its cover first: what its player runs through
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
    if (e.pin && e.pin.pic) return url(e.pin.pic);                                            // a named moment has its own (data.js), the one its map was drawn from
    var m = ACTION[e.drill.id], n = m[area + ':' + e.what] || m[e.what];
    return !n ? cover(e.drill.id) : url(typeof n === 'string' ? n : n[e.i % n.length]);
  }
  /* Up close, one picture per moment (moments.js), by kind of rep and then by drill, or by action where a drill has two. The
     players in a row wear the same kit. side: the same moment seen from the side. other: a second picture of it, for two cuts side by side */
  var CLOSE = {
    cut: {
      D1: { app: 'red-run-2', plant: 'red-turn', deep: 'red-crouch', exit: 'red-away', side: 'red-side' },
      D2: { app: 'blue-run', plant: 'blue-plant', deep: 'blue-bend', exit: 'blue-away', side: 'blue-side' },
      D3: { app: 'red-run', plant: 'red-plant', deep: 'red-crouch', exit: 'red-turn', side: 'red-side', other: 'red-crouch' },
      D4: { app: 'blue-run-2', plant: 'blue-plant-2', deep: 'blue-bend-2', exit: 'blue-away-2', side: 'blue-side-2' }
    },
    decel: {
      D1: { app: 'red-away', plant: 'red-crouch-2', deep: 'red-crouch', exit: 'red-stopped' },
      D2: { app: 'blue-run-2', plant: 'blue-brake', deep: 'blue-bend', exit: 'blue-stopped' },
      D3: { app: 'red-run-2', plant: 'red-crouch-2', deep: 'red-crouch', exit: 'red-stopped' },
      D4: { app: 'blue-run-4', plant: 'blue-crouch-2', deep: 'blue-bend', exit: 'blue-stopped-2' },
      'Recovery run': { app: 'red-run', plant: 'red-plant', deep: 'red-crouch', exit: 'red-stopped' }
    },
    landing: { D1: { air: 'blue-hop', contact: 'blue-crouch-2', deep: 'blue-deep', up: 'blue-standing', side: 'blue-brake' } },
    strike: {
      D1: { app: 'blue-bend-2', support: 'blue-bend', contact: 'blue-pass', through: 'blue-follow' },
      D4: { app: 'red-turn', support: 'red-backswing', contact: 'red-shot', through: 'red-follow-2' },
      'Shot': { app: 'red-run', support: 'red-backswing', contact: 'red-shot', through: 'red-follow' }
    },
    running: {
      D1: { ldown: 'blue-sprint-2', rdown: 'blue-run-5', ldown2: 'blue-run-2', rdown2: 'blue-run' },
      D2: { ldown: 'blue-run-2', rdown: 'blue-run', ldown2: 'blue-plant', rdown2: 'blue-run-5' },
      D3: { ldown: 'red-side', rdown: 'red-run', ldown2: 'red-side-2', rdown2: 'red-run-2' },
      D4: { ldown: 'blue-plant', rdown: 'blue-run-5', ldown2: 'blue-run-2', rdown2: 'blue-run' }
    }
  };
  /* Where a measure is drawn, the picture was chosen so that its real angle is near the numbers in that drill.
     The leg each picture plants. A rep on the other leg shows the picture mirrored; both feet down = no entry. Strikes are all right-footed */
  var LEG = { 'red-plant': 'L', 'red-turn': 'L', 'red-side': 'L', 'red-crouch': 'L', 'blue-plant': 'L', 'blue-plant-2': 'L', 'blue-side': 'L', 'blue-side-2': 'R' };
  function close(area, e, moment, view, key) {
    var S = CLOSE[area][e.what] || CLOSE[area][e.drill.id], side = moment === (area === 'landing' ? 'contact' : 'plant') && view === 'side' && S.side, other = moment === 'other' && (S.other || S.plant), name = side || other || S[moment];
    var leg = area === 'strike' ? 'R' : area === 'landing' || area === 'running' ? null : LEG[side || other || S.plant];
    if (area === 'landing') return { name: name, src: url('close/' + name), flip: !side && !!key && key.slice(-1) === 'L' };     // the marked knee is the one that comes in
    return { name: name, src: url('close/' + name), flip: !!leg && leg !== e.foot };
  }
  function reel(id) {
    var L = [COVER[id]]; Object.keys(ACTION[id]).forEach(function (k) { [].concat(ACTION[id][k]).forEach(function (n) { if (L.indexOf(n) < 0) L.push(n); }); });
    return L.map(url);
  }
  return { cover: cover, of: of, close: close, CLOSE: CLOSE, reel: reel, ACTION: ACTION };
})();
