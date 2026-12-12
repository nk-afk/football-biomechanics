/* ============================================================================
   Sections · football (question → answer → evidence → callouts, as in cricket)
   ----------------------------------------------------------------------------
   Movement & load   movement · load
   Drills            drills (all of them) · drill-D1 … one per drill the player did
   Biomechanics      cut · decel · landing · sides
   RULE: no number without its drill. Totals split by drill, peaks carry the
   drill tag (U.drill), reps carry their drill and what was happening.

   BioFindings.forPlayer(p) → [section] · BioFindings.render(section, ctx) → HTML
   section: { id, group, tab, q, a, level, area, clip:{area,i,key}, clips, insight, coach, limits, body(ctx) }
   ============================================================================ */
window.BioFindings = (function () {
  var F = MeridianFormat, B = window.BIO, U = window.BioUI, C = window.BioCharts, val = U.val;

  /* ---- small builders ----------------------------------------------------------- */
  function block(title, inner, note, aside) {
    return '<div class="rpt-block"><div class="rpt-bhead"><span class="eyebrow">' + title + '</span>' + (aside || '') + '</div>' + inner + (note ? '<p class="chart-note">' + note + '</p>' : '') + '</div>';
  }
  function table(head, rows, o) {
    o = o || {}; var num = function (i) { return i >= (o.from === undefined ? 1 : o.from); };
    return '<div class="rpt-tablewrap"><table class="dtable compact rpt-table"><thead><tr>' + head.map(function (h, i) { return '<th' + (num(i) ? ' class="num"' : '') + '>' + h + '</th>'; }).join('') + '</tr></thead><tbody>' +
      rows.map(function (r) {
        return '<tr' + (r.cls ? ' class="' + r.cls + '"' : '') + (r.drill ? ' data-drill="' + r.drill + '" tabindex="0"' : '') + (r.key ? ' data-key="' + r.key + '"' : '') + '>' + r.cells.map(function (c, i) {
          return '<td class="' + (num(i) ? 'num' : '') + (c && c.cls ? ' ' + c.cls : '') + '">' + (c && c.v !== undefined ? c.v : c === null || c === undefined ? F.MISSING : c) + '</td>'; }).join('') + '</tr>';
      }).join('') + '</tbody></table></div>';
  }
  /* k.drill = where the number happened; k.most = the drill that added the most to a total */
  function kpis(list) {
    return '<div class="kpis rpt-kpis">' + list.map(function (k) {
      return '<div class="kpi"><div class="kpi-num">' + k.n + '</div><div class="kpi-label">' + k.label + '</div>' +
        (k.drill ? '<div class="kpi-sub">' + U.drill(k.drill) + '</div>' : k.most ? '<div class="kpi-sub">Most in ' + U.drill(k.most) + '</div>' : k.sub ? '<div class="kpi-sub">' + k.sub + '</div>' : '') + '</div>';
    }).join('') + '</div>';
  }
  function an(t) { t = t.toLowerCase(); return (/^[aeiou]/.test(t) ? 'an ' : 'a ') + t; }
  function n1(v) { return val(v, '', 1).trim(); }
  function ratio(w) { return '1 : ' + ((1 - w) / w).toFixed(1); }
  function peak(list, k) { return list.length ? list.reduce(function (m, x) { return x[k] > m[k] ? x : m; }) : null; }
  function bold(list, k) { var t = peak(list, k); return function (x) { return x === t ? '<b class="cell-top">' : '<b class="cell-plain">'; }; }   // the drill with the most stands out in its column
  function bandParts(b, by) {
    var most = function (i) { return by ? U.drill(peak(by.map(function (x) { return { v: x.bands[i], d: x.drill }; }), 'v').d) : ''; };
    return [{ label: 'Walk, jog and run', sub: 'under 14.4 km/h', v: b[0], tag: most(0) }, { label: 'High-speed', sub: '14.4–19.8 km/h', v: b[1], tag: most(1) },
            { label: 'High-intensity', sub: '19.8–25.2 km/h', v: b[2], tag: most(2) }, { label: 'Sprint', sub: '25.2 km/h and over', v: b[3], tag: most(3) }];
  }
  function furthest(row, ev, drill) {            // the rep most unlike the first reps (of one drill, or of all)
    var best = null, score = -1;
    ev.forEach(function (e) { if (drill && e.drill !== drill) return; var s = Math.abs(row.events[e.i] - row.usual); if (s > score) { score = s; best = e; } });
    return best;
  }
  function rowOf(rows, key) { return rows.filter(function (r) { return r.def.key === key; })[0]; }
  function worst(rows) { return rows.reduce(function (m, r) { return B.RANK[r.level] > B.RANK[m] ? r.level : m; }, 'normal'); }
  function runRep(p, d) { var ev = B.eventsOf(p, 'running').filter(function (e) { return !d || e.drill === d; }); return B.top(ev, 'top_speed'); }

  /* ---- Movement ------------------------------------------------------------------- */
  function movement(p) {
    var m = B.movement(p), by = m.by, run = runRep(p), cuts = B.eventsOf(p, 'cut');
    return { id: 'movement', group: 'running', area: 'running', tab: 'Movement', q: 'How did the player move, and in which drill?', level: 'normal',
      a: 'Top speed was ' + val(m.topSpeed, 'km/h', 1) + ' in the ' + m.topSpeedIn.name + ' drill, during ' + an(run.what) + '. ' + m.hirIn.name + ' had the most running above 19.8 km/h, and ' + m.codIn.name + ' the most changes of direction.',
      clip: { area: 'running', i: run.i, key: 'top_speed' }, clipTitle: 'Fastest run · ' + run.what,
      body: function () {
        var bd = bold(by, 'distance'), bh = bold(by, 'hsr'), bi = bold(by, 'hir'), bs = bold(by, 'sprint'), bt = bold(by, 'topSpeed'), bm = bold(by, 'mpm'), bdm = bold(by, 'maxDecel'), bam = bold(by, 'maxAccel');
        return kpis([{ n: F.num(m.distance), label: 'Distance, m', most: m.distanceIn }, { n: n1(m.topSpeed), label: 'Top speed, km/h', drill: m.topSpeedIn }, { n: m.sprints, label: 'Sprints', most: m.sprintsIn },
                     { n: m.accels + ' / ' + m.decels, label: 'Accelerations / decelerations', most: m.decelsIn }, { n: m.cod, label: 'Changes of direction', most: m.codIn }, { n: m.jumps, label: 'Jumps', most: m.jumpsIn }]) +
          block('Distance in each speed band', C.bands({ unit: 'm', parts: bandParts(m.bands, by) }), 'The tag on each band is the drill where the player covered the most of it.') +
          block('Running, drill by drill', table(['Drill', 'Minutes', 'Distance, m', 'm per min', 'High-speed, m', 'High-intensity, m', 'Sprint, m', 'Top speed, km/h'], by.map(function (x) {
            return { drill: x.drill.id, cells: [x.drill.name, x.min, bd(x) + F.num(x.distance) + '</b>', bm(x) + x.mpm + '</b>', bh(x) + F.num(x.hsr) + '</b>', bi(x) + F.num(x.hir) + '</b>', bs(x) + x.sprint + '</b>', bt(x) + n1(x.topSpeed) + '</b>'] };
          })), 'The highest in each column is in bold. Select a drill to see everything that happened in it.') +
          block('Accelerations and decelerations, drill by drill', table(['Drill', 'Acc low', 'Acc medium', 'Acc high', 'Hardest, m/s²', 'Dec low', 'Dec medium', 'Dec high', 'Hardest, m/s²'], by.map(function (x) {
            return { drill: x.drill.id, cells: [x.drill.name].concat(x.accBands, [bam(x) + n1(x.maxAccel) + '</b>'], x.decBands, [bdm(x) + '−' + n1(x.maxDecel) + '</b>']) };
          })), 'Low is under 2 m/s², medium 2–4, high 4 and over. Counts elsewhere on the page use medium and high together.') +
          block('Changes of direction', '<div class="rpt-two cod">' + C.radar({ events: cuts, label: 'Changes of direction by angle and intensity' }) + table(['Drill', 'Left', 'Right', 'High intensity', 'In, km/h', 'Out, km/h'], by.map(function (x) {
            var e = cuts.filter(function (c) { return c.drill === x.drill; }), avg = function (k) { return e.length ? n1(B.mean(e.map(function (c) { return c.vals[k]; }))) : null; };
            return { drill: x.drill.id, cells: [x.drill.short, x.cutL, x.cutR, e.filter(function (c) { return c.band === 'high'; }).length, avg('cut_in'), avg('cut_out')] };
          })) + '</div>', 'Each dot is one cut. Further round is a sharper turn, further out is a harder one. Select a dot to watch it. There is no agreed standard for intensity here yet, so treat the bands as a guide.');
      } };
  }

  /* ---- Load -------------------------------------------------------------------------- */
  function load(p) {
    var m = B.movement(p), by = m.by, hard = m.loadMinIn;
    return { id: 'load', group: 'running', area: 'running', tab: 'Load', q: 'How hard was the session, and which drill cost the most?', level: 'normal',
      a: m.loadIn.name + ' added the most load, ' + Math.round(100 * peak(by, 'load').load / m.load) + '% of the session. ' + (hard === m.loadIn ? 'It was also the hardest minute for minute.' : 'Minute for minute, ' + hard.name + ' was harder.'),
      body: function () {
        return kpis([{ n: F.num(m.load), label: 'Load, whole session', most: m.loadIn }, { n: n1(m.loadMin), label: 'Highest load per min', drill: m.loadMinIn }, { n: F.num(m.hml), label: 'High metabolic load, m', most: m.hmlIn },
                     { n: F.num(m.energy), label: 'Energy, kcal', most: m.energyIn }, { n: ratio(m.work), label: 'Work : rest', sub: 'whole session' }]) +
          '<div class="rpt-two">' + block('Load in each drill', C.drillRows({ unit: '', dp: 0, rows: by.map(function (x) { return { drill: x.drill, v: x.load, sub: Math.round(100 * x.load / m.load) + '%' }; }) })) +
          block('Load per minute in each drill', C.drillRows({ unit: '', dp: 1, rows: by.map(function (x) { return { drill: x.drill, v: x.loadMin, sub: x.min + ' min' }; }) })) + '</div>' +
          block('Where the load came from', table(['Drill', 'Distance, m', 'Accelerations', 'Decelerations', 'Changes of direction', 'Jumps', 'Work : rest', 'Load'], by.map(function (x) {
            return { drill: x.drill.id, cells: [x.drill.name, F.num(x.distance), x.accels, x.decels, x.cod, x.jumps, ratio(x.work), '<b class="cell-top">' + F.num(x.load) + '</b>'] }; })),
            'Load adds up running, accelerations, decelerations, changes of direction and jumps. It compares drills within this session; it has no fixed target.');
      } };
  }

  /* ---- Drills: all of them, then one at a time ------------------------------------------ */
  function allDrills(p) {
    var m = B.movement(p), by = m.by, missed = B.drills.filter(function (d) { return B.drillsOf(p).indexOf(d) < 0; });
    return { id: 'drills', group: 'drills', area: 'running', tab: 'All drills', q: 'What did the player do, and what did each drill ask for?', level: 'normal',
      a: by.length + ' drills, ' + m.min + ' minutes. ' + m.loadIn.name + ' was the biggest block of work and ' + m.mpmIn.name + ' was the fastest, at ' + m.mpm + ' m per minute.' + (missed.length ? ' The player sat out ' + missed[0].name.toLowerCase() + '.' : ''),
      body: function () {
        var col = function (k, dp) { var b = bold(by, k); return function (x) { return b(x) + (dp ? n1(x[k]) : F.num(x[k])) + '</b>'; }; };
        var cols = [['Minutes', function (x) { return x.min; }], ['Distance, m', col('distance')], ['m per min', col('mpm')], ['Above 19.8 km/h, m', function (x) { return F.num(x.hir + x.sprint); }], ['Top speed, km/h', col('topSpeed', 1)],
                    ['Decelerations', col('decels')], ['Changes of direction', col('cod')], ['Jumps', col('jumps')], ['Load', col('load')]];
        return '<div class="grid">' + by.map(function (x) {
            return '<button class="card span-6 stack drill-card" type="button" data-drill="' + x.drill.id + '"><span class="toolbar"><span class="row-title">' + x.drill.name + '</span><span class="soft">' + x.min + ' min</span></span>' +
              '<span class="row-sub">' + x.drill.goal + '</span><span class="drill-nums"><span><b>' + x.load + '</b> load</span><span><b>' + x.mpm + '</b> m per min</span><span><b>' + n1(x.topSpeed) + '</b> km/h top speed</span><span><b>' + x.cod + '</b> changes of direction</span></span></button>';
          }).join('') + '</div>' +
          block('The four drills side by side', table(['Drill'].concat(cols.map(function (c) { return c[0]; })), by.map(function (x) { return { drill: x.drill.id, cells: [x.drill.name].concat(cols.map(function (c) { return c[1](x); })) }; })), 'The highest in each column is in bold. Select a drill to open it.') +
          block('Movement quality, drill by drill', qualityTable(p), 'Average knee bend as the foot plants, in each drill. Select a row to watch a rep.');
      } };
  }
  function qualityTable(p) {
    var ds = B.drillsOf(p);
    return table(['Average'].concat(ds.map(function (d) { return d.name; })), [['cut', 'cut_knee0', 'Cuts'], ['decel', 'dec_knee0', 'Hard stops'], ['landing', 'lan_knee0', 'Landings']].map(function (q) {
      var r = rowOf(B.profile(p, q[0]), q[1]);
      return { key: q[1], cells: [q[2] + ' · knee bend at ' + (q[0] === 'landing' ? 'foot contact' : 'foot plant')].concat(r.by.map(function (b) { return val(b.v, '°', 0) + ' <span class="soft">· ' + b.n + '</span>'; })) };
    }));
  }
  function oneDrill(p, x) {
    var d = x.drill, run = runRep(p, d), stops = B.eventsOf(p, 'decel').filter(function (e) { return e.drill === d; }), cuts = B.eventsOf(p, 'cut').filter(function (e) { return e.drill === d; }), lands = B.eventsOf(p, 'landing').filter(function (e) { return e.drill === d; });
    var stop = B.top(stops, 'dec_peak'), cut = cuts.length ? cuts.reduce(function (m, e) { return e.score > m.score ? e : m; }) : null, jump = B.top(lands, 'lan_height'), m = B.movement(p);
    var share = function (k) { return Math.round(100 * x[k] / m[k]) + '% of the session'; };
    return { id: 'drill-' + d.id, group: 'drills', area: 'running', tab: d.name, q: d.name + ': what happened?', level: 'normal',
      a: d.goal + ' The player covered ' + F.num(x.distance) + ' m in ' + x.min + ' minutes and reached ' + val(x.topSpeed, 'km/h', 1) + ' during ' + an(run.what) + '.',
      clip: { area: 'running', i: run.i, key: 'top_speed' }, clipTitle: 'Fastest run · ' + run.what,
      clips: [{ area: 'decel', i: stop.i, key: 'dec_knee0', title: 'Hardest stop', meta: stop.what + ' · −' + n1(x.maxDecel) + ' m/s² · ' + stop.time }]
        .concat(cut ? [{ area: 'cut', i: cut.i, key: 'cut_knee0', title: 'Hardest cut', meta: cut.what + ' · ' + cut.angle + '° ' + (cut.dir === 'L' ? 'left' : 'right') + ' · ' + cut.time }] : [])
        .concat([{ area: 'landing', i: jump.i, key: 'lan_knee0', title: 'Highest jump', meta: jump.what + ' · ' + val(jump.vals.lan_height, 'cm', 0) + ' · ' + jump.time }]),
      body: function () {
        return '<div class="rpt-cond"><span><i class="ph ph-clock"></i><b>When</b> ' + d.start + '–' + (d.start + x.min) + ' min</span><span><i class="ph ph-users-three"></i><b>Format</b> ' + d.format + '</span><span><i class="ph ph-rectangle"></i><b>Area</b> ' + d.area + '</span></div>' +
          kpis([{ n: F.num(x.distance), label: 'Distance, m', sub: share('distance') }, { n: x.mpm, label: 'm per min', sub: 'session ' + m.avgMpm }, { n: n1(x.topSpeed), label: 'Top speed, km/h', sub: run.what }, { n: x.accels + ' / ' + x.decels, label: 'Accelerations / decelerations', sub: share('decels') },
                { n: x.cutL + ' / ' + x.cutR, label: 'Cuts left / right', sub: share('cod') }, { n: x.jumps, label: 'Jumps', sub: share('jumps') }, { n: x.load, label: 'Load', sub: share('load') }]) +
          block('Distance in each speed band', C.bands({ unit: 'm', parts: bandParts(x.bands) })) +
          block('Movement in this drill, against the whole session', table(['Measure', d.name, 'Whole session', 'Reps in this drill'], [['cut', 'cut_knee0'], ['cut', 'cut_knee1'], ['decel', 'dec_knee0'], ['decel', 'dec_knee1'], ['landing', 'lan_knee0'], ['landing', 'lan_knee1']].map(function (q) {
            var r = rowOf(B.profile(p, q[0]), q[1]), b = r.by.filter(function (y) { return y.drill === d; })[0];
            return { key: q[1], cells: [B.areas[q[0]].label + ' · ' + r.def.label.charAt(0).toLowerCase() + r.def.label.slice(1), b.v === null ? null : val(b.v, '°', 0), val(r.current, '°', 0), b.n] };
          })), 'Select a row to watch a rep.');
      } };
  }

  /* ---- Biomechanics: one kind of rep at a time --------------------------------------------- */
  var COPY = {
    cut:     { q: 'How does the player load the leg when cutting, and does it hold up?', one: 'cut', coach: 'Watch the late cuts next to the early ones, then decide whether it is tiredness, the drill or a habit.' },
    decel:   { q: 'How does the player brake, and does it hold up?', one: 'hard stop', coach: 'Compare the late stops with the early ones from the same kind of action, with the physio if it repeats next session.' },
    landing: { q: 'How does the player land?', one: 'landing', coach: 'Compare left-foot and right-foot landings on video before planning any extra work.' }
  };
  function movementQuality(p, area) {
    var rows = B.profile(p, area), ev = rows.meta, c = COPY[area], H = rows.filter(function (r) { return r.def.head; })[0], changed = rows.filter(function (r) { return r.why === 'late'; }), sided = rows.filter(function (r) { return r.why === 'sides'; });
    var lead = changed[0] || sided[0] || H, d = lead.def, A = B.areas[area], lvl = worst(rows), lateReps = ev.slice(-lead.lateN), lateDrill = lateReps[0].drill;
    var show = furthest(lead, changed.length ? lateReps : sided.length ? ev.filter(function (e) { return e.foot === (Math.abs(lead.L - lead.usual) > Math.abs(lead.R - lead.usual) ? 'L' : 'R'); }) : ev);
    var a = changed.length ? d.label + ' went from ' + val(lead.first, d.unit, d.dp) + ' over the ' + lead.earlyLabel + ' to ' + val(lead.late, d.unit, d.dp) + ' over the last ' + lead.lateN + ', from the ' + lateDrill.name + ' drill onwards.'
      : sided.length ? d.label + ' was ' + val(lead.L, d.unit, d.dp) + ' with the left foot planted and ' + val(lead.R, d.unit, d.dp) + ' with the right, across ' + ev.length + ' ' + A.events + '.'
      : 'Steady across ' + ev.length + ' ' + A.events + ': ' + d.label.toLowerCase() + ' averaged ' + val(H.current, d.unit, d.dp) + ', and the last ones looked like the first.';
    return { id: area, group: 'biomech', area: area, tab: A.label, q: c.q, a: a, level: lvl, clip: { area: area, i: show.i, key: d.key }, clipTitle: show.label, lead: lead,
      clips: B.drillsOf(p).map(function (dr) { var e = furthest(lead, ev, dr); return e ? { area: area, i: e.i, key: d.key, title: dr.name, meta: e.what + ' · ' + val(lead.events[e.i], d.unit, d.dp) + ' · ' + e.time } : null; }).filter(Boolean),
      clipsHead: 'One from each drill', clipsNote: 'the rep furthest from usual on ' + d.label.toLowerCase(),
      coach: lvl === 'normal' ? null : c.coach,
      limits: 'Angles move with what the game asks for: no two ' + A.events + ' are the same. Compare reps from the same kind of action. Controlled runs in the gym or rehab give a cleaner read.',
      body: function (ctx) {
        var ang = rows.filter(function (r) { return r.def.unit === '°'; }), spd = rows.filter(function (r) { return r.def.unit !== '°'; }), ds = B.drillsOf(p);
        return block(d.label + ', every ' + c.one, C.reps({ row: lead, events: ev, current: ctx.i }), 'Grey band: the range over the ' + lead.earlyLabel + '. It is not a target. Select a dot to watch that ' + c.one + '.') +
          block('Each angle, first reps against last', C.rangeRows({ rows: ang.map(function (r) { return Object.assign({}, r, { team: B.groupMean(p, area, r.def.key) }); }), teamLabel: 'Other ' + B.KIND_LABEL[p.role] + ', average' })) +
          block('Average in each drill', table(['Measure'].concat(ds.map(function (x) { return x.name; })), spd.concat(ang).map(function (r) {
            return { key: r.def.key, cells: [r.def.label + ' <span class="soft">' + r.def.unit + '</span>'].concat(r.by.map(function (b) { return b.v === null ? null : val(b.v, r.def.unit === '°' ? '°' : '', r.def.dp).trim(); })) }; })
            .concat([{ cells: ['<span class="soft">' + A.label + ' measured</span>'].concat(H.by.map(function (b) { return '<span class="soft">' + b.n + '</span>'; })) }])));
      } };
  }
  function sides(p) {
    var all = ['cut', 'decel', 'landing'].map(function (a) { return { area: a, rows: B.profile(p, a).filter(function (r) { return r.gap !== null; }) }; });
    var wide = [].concat.apply([], all.map(function (x) { return x.rows; })).filter(function (r) { return Math.abs(r.gap) >= 5; }).sort(function (a, b) { return Math.abs(b.gap) - Math.abs(a.gap); });
    var lead = wide[0] || all[0].rows[0], area = lead.def.area, ev = B.eventsOf(p, area), low = lead.L < lead.R ? 'L' : 'R', e = furthest(lead, ev.filter(function (x) { return x.foot === low; }));
    return { id: 'sides', group: 'biomech', area: area, tab: 'Left vs right', q: 'Does the player move the same way off each foot?', level: wide.length ? 'watch' : 'normal', lead: lead,
      a: wide.length ? 'The biggest difference is in ' + B.areas[area].label.toLowerCase() + ': ' + lead.def.label.toLowerCase() + ' is ' + val(lead.L, '°', 0) + ' off the left foot and ' + val(lead.R, '°', 0) + ' off the right.' : 'Yes. Every angle is within 5° between the two feet.',
      clip: { area: area, i: e.i, key: lead.def.key }, clipTitle: e.label,
      coach: wide.length ? 'Check it again next session before acting on it. If it repeats, share both clips with the physio.' : null,
      limits: 'A gap of 5° or more is pointed out so someone looks at the clip. It is a prompt, not a diagnosis.',
      body: function () {
        return all.map(function (x) {
          var evs = B.eventsOf(p, x.area), nl = evs.filter(function (q) { return q.foot === 'L'; }).length;
          return block(B.areas[x.area].label, C.sides({ rows: x.rows }), '', '<span class="soft">' + nl + ' left · ' + (evs.length - nl) + ' right</span>');
        }).join('') +
        block('The biggest gap, drill by drill', table(['Drill', 'Left foot', 'Right foot', 'Reps'], B.drillsOf(p).map(function (d) {
          var g = function (f) { return B.mean(ev.filter(function (q) { return q.drill === d && q.foot === f; }).map(function (q) { return q.vals[lead.def.key]; })); };
          return { cells: [d.name, g('L') === null ? null : val(g('L'), '°', 0), g('R') === null ? null : val(g('R'), '°', 0), ev.filter(function (q) { return q.drill === d; }).length] };
        })), B.areas[area].label + ' · ' + lead.def.label.toLowerCase() + '. Few reps in a drill make its average less certain.');
      } };
  }

  var CACHE = {};
  function forPlayer(p) {
    return CACHE[p.id] || (CACHE[p.id] = [movement(p), load(p), allDrills(p)].concat(B.movement(p).by.map(function (x) { return oneDrill(p, x); }), ['cut', 'decel', 'landing'].map(function (a) { return movementQuality(p, a); }), [sides(p)]));
  }

  /* ---- render one section -------------------------------------------------------------------- */
  function leadOf(s, ctx) {
    var c = s.clip; if (!c) return '<p class="rpt-answer">' + s.a + '</p>';
    var e = B.eventsOf(ctx.pl, c.area)[c.i];
    return '<div class="rpt-lead"><p class="rpt-answer">' + s.a + '</p>' + window.BioClip.thumb({ id: ctx.pl.id, area: c.area, i: c.i, key: c.key, button: true, title: s.clipTitle, tag: U.drill(e.drill, { tip: false }),
      meta: e.what + ' · ' + e.time + ' into the session', label: 'Watch ' + s.clipTitle }) + '</div>';
  }
  function render(s, ctx) {
    return '<article class="rpt" data-section="' + s.id + '"><header class="rpt-head"><div class="rpt-q"><span class="eyebrow">' + s.tab + '</span><h3 class="rpt-title">' + s.q + '</h3></div><div class="rpt-tags">' + U.tag(s.level, { quiet: true }) + '</div></header>' +
      leadOf(s, ctx) + s.body(ctx) +
      (s.clips && s.clips.length ? '<div class="rpt-block"><div class="rpt-bhead"><span class="eyebrow">' + (s.clipsHead || 'Moments to watch') + '</span>' + (s.clipsNote ? '<span class="soft">' + s.clipsNote + '</span>' : '') + '</div><div class="grid rpt-clips">' +
        s.clips.map(function (c) { return '<div class="span-3">' + window.BioClip.thumb({ id: ctx.pl.id, area: c.area, i: c.i, key: c.key, button: true, title: c.title, meta: c.meta, label: 'Play ' + c.title }) + '</div>'; }).join('') + '</div></div>' : '') +
      (s.coach || s.limits ? '<div class="rpt-callouts">' + (s.coach ? '<div class="rpt-call coach"><span class="eyebrow">For the coach</span><p>' + s.coach + '</p></div>' : '') + (s.limits ? '<div class="rpt-call limits"><span class="eyebrow">How to read it</span><p>' + s.limits + '</p></div>' : '') + '</div>' : '') +
    '</article>';
  }
  return { forPlayer: forPlayer, render: render, furthest: furthest, rowOf: rowOf };
})();
