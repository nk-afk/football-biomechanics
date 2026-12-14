/* ============================================================================
   The moments of each kind of rep, and where each measure is taken
   ----------------------------------------------------------------------------
   BioMoments.actions[area]        { duration, views, moments: [{ key, label, t }] }   t = 0…1 of the rep
   BioMoments.of(area, key)        the moment a measure is taken at
   BioMoments.viewFor(area, key)   'side' | 'front': from where it is seen
   BioMoments.sec(area, moment)    seconds into the rep
   ============================================================================ */
window.BioMoments = (function () {
  function A(duration, views, list) { return { duration: duration, views: views, moments: list.map(function (m) { return { key: m[0], label: m[1], t: m[2] }; }) }; }
  var actions = {
    cut:     A(4.2, ['side', 'front'], [['app', 'Approach', 0.06], ['plant', 'Foot plant', 0.40], ['deep', 'Deepest knee bend', 0.60], ['exit', 'Exit', 0.92]]),
    decel:   A(4.6, ['side'], [['app', 'Approach', 0.06], ['plant', 'Braking step', 0.40], ['deep', 'Deepest knee bend', 0.62], ['exit', 'Stopped', 0.94]]),
    landing: A(3.8, ['side', 'front'], [['air', 'In the air', 0.16], ['contact', 'Foot contact', 0.42], ['deep', 'Deepest knee bend', 0.62], ['up', 'Back up', 0.94]]),
    strike:  A(3.6, ['side'], [['app', 'Approach', 0.06], ['support', 'Support foot down', 0.34], ['contact', 'Ball contact', 0.50], ['through', 'Follow-through', 0.80]]),
    running: A(4.8, ['side'], [['ldown', 'Left foot down', 0.08], ['rdown', 'Right foot down', 0.33], ['ldown2', 'Left foot down', 0.58], ['rdown2', 'Right foot down', 0.83]])
  };
  var AT = { cut_in: 'app', cut_in_knee: 'plant', cut_knee: 'plant', cut_trunk: 'plant', cut_out: 'exit', dec_peak: 'plant', dec_knee: 'plant',
    lan_inL: 'contact', lan_inR: 'contact', lan_kneeL: 'contact', lan_kneeR: 'contact', str_knee: 'contact', str_trunk: 'contact',
    top_speed: 'ldown2', run_trunk: 'rdown', run_step: 'rdown' };
  function one(area, k) { return actions[area].moments.filter(function (m) { return m.key === k; })[0]; }
  function of(area, key) { return one(area, AT[key]) || actions[area].moments[0]; }
  function viewFor(area, key) { var V = actions[area].views; return V.length < 2 ? V[0] : key === 'cut_in_knee' || key === 'cut_trunk' || key === 'lan_inL' || key === 'lan_inR' ? 'front' : 'side'; }
  function sec(area, k) { return one(area, k).t * actions[area].duration; }
  return { actions: actions, of: of, one: one, viewFor: viewFor, sec: sec };
})();
