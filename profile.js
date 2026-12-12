/* Player profile · the page that joins everything up: who the player is, today in every
   area, and where gym, matches and earlier sessions will link in (empty until they exist). */
window.BioProfile = (function () {
  var F = MeridianFormat, B = window.BIO, S = B.session, U = window.BioUI, Fd = window.BioFindings, val = U.val;
  function fact(k, v) { return '<div class="pf-fact"><dt>' + k + '</dt><dd>' + v + '</dd></div>'; }
  function empty(icon, title, text) { return '<div class="card span-4"><div class="empty sm"><span class="empty-ic"><i class="ph ' + icon + '"></i></span><span class="empty-title">' + title + '</span><span class="empty-text">' + text + '</span></div></div>'; }
  function render(el, p) {
    var b = p.bio, secs = Fd.forPlayer(p), m = B.movement(p), sec = function (id) { return secs.filter(function (s) { return s.id === id; })[0]; };
    var who = '<div class="card span-4 stack pf-who"><div class="pf-id"><span class="pf-ava">' + p.short + '</span><div><div class="pf-name">' + p.name + ' · ' + p.code + '</div><div class="row-sub">' + p.pos + '</div></div></div>' +
      '<dl class="pf-facts">' + fact('Position', p.pos) + fact('Age', b.age) + fact('Height', b.height + ' cm') + fact('Body mass', b.mass + ' kg') + fact('Stronger foot', p.foot === 'L' ? 'Left' : 'Right') + fact('Recorded', '1 session') + '</dl><div class="divider"></div>' +
      '<div class="stack tight"><span class="eyebrow">Injury history</span><span class="row-sub">Nothing recorded yet. Added by the medical staff.</span></div><p class="chart-note">Body mass feeds the energy estimate.</p></div>';
    var IC = { movement: 'ph-person-simple-run', load: 'ph-chart-bar', drills: 'ph-soccer-ball' };
    var stand = '<div class="card"><div class="chart-head"><span class="eyebrow">' + S.title + ', area by area</span></div><div class="pf-stand">' + ['movement', 'load', 'drills', 'cut', 'decel', 'landing', 'sides'].map(sec).map(function (s) {
      return '<button class="list-row pf-area" type="button" data-open="' + s.id + '"><span class="avatar area-ic"><i class="ph ' + (IC[s.id] || (s.id === 'sides' ? 'ph-arrows-left-right' : B.areas[s.area].icon)) + '"></i></span><div class="grow"><div class="row-title">' + (s.id === 'drills' ? 'Drills' : s.tab) + '</div><div class="row-sub">' + s.a + '</div></div>' + (s.group === 'biomech' ? U.tag(s.level) : '') + '<i class="ph ph-caret-right chev"></i></button>';
    }).join('') + '</div></div>';
    var k = function (n, label, d) { return '<div class="kpi"><div class="kpi-num">' + n + '</div><div class="kpi-label">' + label + '</div><div class="kpi-sub">' + d + '</div></div>'; };
    var today = '<div class="card stack"><div class="toolbar"><div><span class="eyebrow">Latest session</span><div class="row-title">' + F.join(S.type, S.title) + '</div></div><button class="btn sm" type="button" data-open="drills">Open drills</button></div><div class="kpis">' +
      k(F.num(m.distance), 'Distance, m', 'Most in ' + U.drill(m.distanceIn)) + k(val(m.topSpeed, '', 1).trim(), 'Top speed, km/h', U.drill(m.topSpeedIn)) + k('−' + val(m.maxDecel, '', 1).trim(), 'Hardest braking, m/s²', U.drill(m.maxDecelIn)) + k(F.num(m.load), 'Load', 'Most in ' + U.drill(m.loadIn)) + '</div></div>';
    el.innerHTML = '<section class="page-section"><div class="grid">' + who + '<div class="span-8 col">' + stand + today + '</div></div></section>' +
      '<section class="page-section"><div class="sec-head"><h2 class="sec-title">The whole player</h2><span class="soft">Pitch, gym and matches in one profile. Nothing to show yet after one session</span></div><div class="grid">' +
      empty('ph-barbell', 'Gym', 'Gym sessions link here once the gym workflow is connected.') + empty('ph-soccer-ball', 'Matches', 'The same numbers from games, next to training.') + empty('ph-chart-line', 'Across sessions', 'Each measure over time, against the player’s own range.') + '</div></section>';
  }
  return { render: render };
})();
