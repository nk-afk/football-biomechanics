/* Player profile · the page that joins everything up: who the player is, this week in every
   area, and what moved over 8 weeks. Every row opens the section behind it. */
window.BioProfile = (function () {
  var F = MeridianFormat, B = window.BIO, S = B.session, U = window.BioUI, C = window.BioCharts, Fd = window.BioFindings, val = U.val;
  function fact(k, v) { return '<div class="pf-fact"><dt>' + k + '</dt><dd>' + v + '</dd></div>'; }
  function render(el, p) {
    var secs = Fd.forPlayer(p), m = B.movement(p), W = B.weeksOf(p), sec = function (id) { return secs.filter(function (s) { return s.id === id; })[0]; }, g = p.data.gym;
    var who = '<div class="card span-4 stack pf-who"><div class="pf-id"><span class="pf-ava">' + p.short + '</span><div><div class="pf-name">' + p.name + '</div><div class="row-sub">' + p.pos + '</div></div></div>' +
      '<dl class="pf-facts">' + fact('Line', B.roles[p.role]) + fact('Status', U.tag(B.statusOf(p))) + (p.gps ? fact('Own best speed', val(m.peak, 'km/h', 1)) : '') + fact('Recorded with', p.gps ? 'GPS and video' : 'Video only') + fact('History', W.length + ' weeks') + fact('Gym programme', g.programme) + '</dl>' +
      (p.rtp ? '<div class="divider"></div><div class="stack tight"><span class="eyebrow">Return to play</span><span class="row-sub">ACL, left knee. This week: ' + W[W.length - 1].stage.replace(/ \(.*/, '').toLowerCase() + '.</span></div>' : '') + '</div>';
    var IC = { movement: 'ph-person-simple-run', load: 'ph-chart-bar', drills: 'ph-soccer-ball', sides: 'ph-arrows-left-right', gym: 'ph-barbell', time: 'ph-chart-line', 'return': 'ph-first-aid-kit' };
    var stand = '<div class="card"><div class="chart-head"><span class="eyebrow">This week, area by area</span></div><div class="pf-stand">' + ['return', 'movement', 'load', 'drills', 'cut', 'decel', 'landing', 'running', 'strike', 'sides', 'gym'].map(sec).filter(Boolean).map(function (s) {
      return '<button class="list-row pf-area" type="button" data-open="' + s.id + '"><span class="avatar area-ic"><i class="ph ' + (IC[s.id] || B.areas[s.area].icon) + '"></i></span><div class="grow"><div class="row-title">' + (s.id === 'drills' ? 'Drills' : s.tab) + '</div><div class="row-sub">' + s.a + '</div></div>' + U.tag(s.level, { quiet: true }) + '<i class="ph ph-caret-right chev"></i></button>';
    }).join('') + '</div></div>';
    var T = B.TRACK.filter(function (t) { return t.keys.some(function (k) { return B.has(B.nowOf(p, k)); }); }), first = []; B.changesOf(p).forEach(function (c) { if (first.indexOf(c.t) < 0) first.push(c.t); });
    var show = first.concat(T.filter(function (t) { return first.indexOf(t) < 0 && ['pi', 'dist', 'top', 'hi', 'hs'].indexOf(t.id) > -1; })).slice(0, 3);
    el.innerHTML = '<section class="page-section"><div class="grid">' + who + '<div class="span-8 col">' + stand + '</div></div></section>' +
      '<section class="page-section"><div class="sec-head"><h2 class="sec-title">Over 8 weeks</h2><span class="soft">' + (first.length ? 'What moved most' : 'Nothing has moved from normal') + '</span></div><div class="grid">' +
      show.map(function (t) { return '<div class="card span-4 trend-card" role="button" tabindex="0" data-open="' + t.open + '">' + C.trend({ p: p, t: t, span: 8 }) + '</div>'; }).join('') + '</div><div class="time-more"><button class="btn sm" type="button" data-open="time">See everything over time</button></div></section>';
  }
  return { render: render };
})();
