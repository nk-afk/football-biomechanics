/* ============================================================================
   Football biomechanics · DATA (sample)
   ----------------------------------------------------------------------------
   One practice session, four drills, eleven players. EVERY number belongs to a
   drill: that link (what the player was doing when the number happened) is the
   point of the product, so nothing here exists without a `drill`.

   SHEET  minutes, distance, >19.8 and >25.2 km/h distance, sprints, hard
          accelerations / decelerations, top speed, hardest braking, cuts left /
          right. Per player per drill, from the F03 sample sheet
          (illustrative). REPLACE with the per-player CSV when it arrives: keep
          the shape [min, dist, hsr, sprint, sprints, acc, dec, top, brake, cutL, cutR].
   The rest (joint angles, approach / exit speeds, jumps, load, 14.4–19.8 km/h
   distance, player details) is generated around the sheet with a fixed seed.

   Speed bands (km/h)   high-speed 14.4–19.8 · high-intensity 19.8–25.2 · sprint 25.2+
   Effort bands (m/s²)  low under 2 · medium 2–4 · high 4+
   Angles               flexion: 0° is a straight joint, a bigger number is more bend
   ============================================================================ */
window.BIO = (function () {

  /* ---- Seeded numbers ------------------------------------------------------ */
  function hash(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function rng(seed) {
    var a = hash(seed);
    return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  }
  function gauss(r) { return (r() + r() + r() + r() - 2) * 1.7; }
  function round(v, dp) { var k = Math.pow(10, dp || 0); return Math.round(v * k) / k; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function real(a) { return a.filter(function (v) { return v !== null && v !== undefined; }); }
  function mean(a) { a = real(a); return a.length ? a.reduce(function (s, v) { return s + v; }, 0) / a.length : null; }
  function sum(a) { return real(a).reduce(function (s, v) { return s + v; }, 0); }
  function sd(a) { a = real(a); var m = mean(a); return a.length ? Math.sqrt(mean(a.map(function (v) { return (v - m) * (v - m); }))) : 0; }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function clock(min) { var m = Math.floor(min), s = Math.floor((min - m) * 60); return m + ':' + pad(s); }

  /* ---- The session and its drills ------------------------------------------- */
  var session = { id: 'F03', name: 'Training F03', title: 'Training F03', type: 'Practice session', phase: 'Practice session',
                  venue: 'Training ground', surface: 'Grass, full pitch', elapsed: 107, minutes: 88 };
  /* start = minutes into the session · actions = what a rep in this drill looks like (the context on every clip) */
  var drills = [
    { id: 'D1', name: 'Warm-up & 3v2', short: '3v2', start: 0, min: 30, format: 'Activation, then 3v2 waves to goal', area: 'Half-pitch',
      goal: 'Raise intensity, then attack the 3v2 at speed so the carrier commits a defender.', load: 0.72, jumps: 2,
      cut: ['Beating the first defender', 'Checking back to receive', 'Support run in the 3v2'],
      decel: ['Closing down the carrier', 'Holding the run onside', 'Braking to receive'], landing: ['Activation jump'], run: ['Carry into the 3v2', 'Recovery run'] },
    { id: 'D2', name: '10v10 game', short: '10v10', start: 37, min: 16, format: '4 × 4 min, 10v10 plus goalkeepers', area: '60 × 45 m',
      goal: 'Counterpress within 5 seconds of a turnover and win the ball back high.', load: 1.28, jumps: 4,
      cut: ['Counterpress after a turnover', 'Losing a marker', 'Pressing the ball carrier'],
      decel: ['Pressing the ball carrier', 'Stopping to block the pass', 'Counterpress after a turnover'], landing: ['Contested header', 'Blocking a pass'], run: ['Counterpress', 'Run in behind'] },
    { id: 'D3', name: '11v11', short: '11v11', start: 58, min: 27, format: '3 × 9 min, 11v11', area: '75 × 55 m',
      goal: 'Build up from the goalkeeper under pressure, with runs in behind.', load: 1.1, jumps: 6,
      cut: ['Counterattack run', 'Tracking a runner', 'Coming inside on the ball'],
      decel: ['Tracking back on a counterattack', 'Holding the defensive line', 'Braking at the end of a run in behind'], landing: ['Contested header', 'Defensive header'], run: ['Counterattack', 'Recovery run', 'Run in behind'] },
    { id: 'D4', name: 'Crossing & finishing', short: 'Crossing', start: 92, min: 15, format: '4 waves from each side, 3 attackers and a trailing runner', area: 'Half-pitch',
      goal: 'Deliveries that reach an attacker first: near post, far post and cut-back.', load: 0.84, jumps: 4,
      cut: ['Near-post run', 'Pulling away to the far post', 'Cut-back run'],
      decel: ['Arriving for the cut-back', 'Slowing to cross', 'Holding the far post'], landing: ['Header at the far post', 'Finishing header'], run: ['Run onto the cross', 'Overlap to the byline'] }
  ];
  var DRILL = {}; drills.forEach(function (d) { DRILL[d.id] = d; });

  /* ---- Players ---------------------------------------------------------------- */
  var roles = { def: 'Defender', mid: 'Midfielder', fwd: 'Forward' };
  var KIND_LABEL = { def: 'defenders', mid: 'midfielders', fwd: 'forwards' };
  function P(n, role, pos, foot, age, height, mass) {
    var code = 'P' + pad(n);
    return { id: code.toLowerCase(), code: code, short: code, name: 'Player ' + n, role: role, pos: pos, style: pos, foot: foot, present: true,
             bio: { age: age, height: height, mass: mass, position: pos } };
  }
  var players = [
    P(1, 'def', 'Centre-back', 'R', 26, 187, 82), P(2, 'def', 'Centre-back', 'L', 24, 185, 80),
    P(5, 'def', 'Left-back', 'L', 23, 178, 73), P(7, 'def', 'Right-back', 'R', 25, 180, 75),
    P(8, 'mid', 'Central midfielder', 'R', 27, 179, 74), P(11, 'mid', 'Defensive midfielder', 'R', 29, 183, 78), P(12, 'mid', 'Central midfielder', 'L', 22, 176, 71),
    P(14, 'fwd', 'Left winger', 'R', 21, 174, 69), P(15, 'fwd', 'Right winger', 'L', 23, 175, 70),
    P(16, 'fwd', 'Striker', 'R', 28, 186, 81), P(17, 'fwd', 'Left winger', 'R', 24, 177, 72)
  ];
  function byId(id) { return players.filter(function (x) { return x.id === id; })[0]; }
  function kindOf(p) { return p.role; }

  /* [minutes, distance, >19.8 km/h m, >25.2 km/h m, sprints, acc >3, dec >3, top speed, hardest braking, cuts L, cuts R] */
  var SHEET = {
    P01: { D1: [30, 1703, 6, 0, 0, 20, 23, 23.4, 3.88, 4, 2], D2: [16, 1452, 14, 4, 0, 18, 21, 28.2, 4.35, 1, 3], D3: [27, 2424, 57, 19, 1, 24, 29, 29.5, 5.51, 13, 7], D4: [15, 753, 20, 4, 0, 11, 12, 27.3, 3.88, 0, 1] },
    P02: { D1: [30, 1850, 4, 0, 0, 19, 22, 23.1, 4.21, 3, 3], D2: [16, 1526, 16, 3, 0, 16, 19, 25.8, 3.75, 0, 4], D3: [27, 2131, 66, 11, 1, 24, 28, 28.9, 4.15, 4, 4], D4: [15, 710, 14, 7, 0, 12, 14, 25.6, 4.03, 0, 3] },
    P05: { D1: [30, 1672, 5, 0, 0, 18, 21, 24.8, 3.87, 3, 2], D2: [16, 1757, 53, 5, 0, 19, 22, 26.5, 3.94, 2, 5], D3: [27, 2553, 160, 25, 2, 29, 34, 29.3, 4.27, 9, 8], D4: [15, 711, 31, 13, 1, 12, 14, 30.1, 4.93, 1, 2] },
    P07: { D1: [30, 1642, 10, 0, 0, 17, 20, 24.3, 3.99, 4, 5], D2: [16, 1719, 61, 6, 0, 17, 20, 27.6, 4.15, 7, 4], D3: [27, 2429, 141, 25, 2, 20, 23, 28.9, 6.08, 5, 6], D4: [15, 692, 52, 15, 1, 10, 12, 27.8, 4.33, 4, 0] },
    P11: { D1: [30, 1573, 5, 0, 0, 21, 25, 23.5, 3.81, 4, 4], D2: [16, 1684, 29, 3, 0, 19, 23, 26.3, 4.68, 4, 5], D3: [27, 2449, 89, 23, 1, 25, 29, 26.6, 4.03, 8, 6], D4: [15, 726, 24, 11, 1, 12, 14, 25.8, 4.39, 3, 1] },
    P08: { D1: [30, 1579, 5, 0, 0, 15, 17, 24.6, 3.85, 2, 4], D2: [16, 1721, 44, 5, 0, 16, 19, 28.2, 4.25, 6, 5], D3: [27, 2442, 130, 11, 1, 24, 28, 27.1, 4.19, 4, 5], D4: [15, 629, 29, 15, 1, 10, 12, 26.2, 4.04, 2, 3] },
    P12: { D1: [30, 1597, 6, 0, 0, 17, 19, 23.3, 3.9, 2, 5], D2: [16, 1689, 49, 5, 0, 16, 19, 26, 4.36, 7, 5], D3: [27, 2579, 109, 29, 2, 21, 24, 26.3, 4.14, 7, 6], D4: [15, 754, 23, 7, 0, 10, 12, 25.7, 4.07, 1, 2] },
    P15: { D1: [30, 1663, 6, 0, 0, 16, 19, 23.6, 3.96, 0, 3], D2: [16, 1510, 58, 7, 0, 18, 21, 23.8, 4.3, 4, 9], D3: [27, 2358, 153, 27, 2, 27, 32, 30, 4.69, 8, 8] },
    P14: { D1: [30, 1618, 7, 0, 0, 17, 19, 24.2, 4.05, 2, 6], D2: [16, 1714, 63, 7, 0, 18, 21, 26.7, 3.92, 4, 7], D3: [27, 2635, 181, 30, 2, 24, 28, 30.4, 4.75, 8, 5], D4: [15, 740, 54, 5, 0, 10, 12, 29.9, 4.43, 2, 1] },
    P17: { D1: [30, 1698, 6, 0, 0, 19, 22, 24.5, 3.92, 7, 3], D2: [16, 1662, 91, 6, 0, 18, 22, 27.1, 5.18, 2, 11], D3: [27, 2550, 176, 28, 2, 33, 39, 29.9, 4.9, 5, 12], D4: [15, 766, 49, 17, 1, 10, 12, 30.9, 4.51, 4, 2] },
    P16: { D1: [30, 1678, 5, 0, 0, 16, 19, 25.2, 3.87, 6, 3], D2: [16, 1526, 54, 6, 0, 17, 20, 27.3, 4.62, 2, 2], D3: [27, 2336, 162, 18, 1, 22, 26, 27.8, 4.26, 10, 6], D4: [15, 745, 31, 3, 0, 9, 11, 27.7, 4.55, 1, 0] }
  };
  function drillsOf(p) { return drills.filter(function (d) { return SHEET[p.code][d.id]; }); }

  /* ---- Movement and load, one drill at a time ----------------------------------- */
  var LOADS = {};
  function split(n, r) { return [Math.round(n * (1.9 + r() * 0.4)), Math.round(n * (1.35 + r() * 0.2)), Math.round(n * (0.14 + r() * 0.08))]; }   // low · medium · high
  function drillLoad(p, did) {
    var k = p.id + did; if (LOADS[k] !== undefined) return LOADS[k];
    var s = SHEET[p.code][did], d = DRILL[did]; if (!s) return (LOADS[k] = null);
    var r = rng(k + '-load'), o = { drill: d, min: s[0], distance: s[1], mpm: round(s[1] / s[0], 0), sprints: s[4], topSpeed: s[7], maxDecel: s[8], cutL: s[9], cutR: s[10], cod: s[9] + s[10] };
    o.sprint = s[3]; o.hir = s[2] - s[3];
    o.hsr = Math.round(s[2] * 1.7 + s[1] * (d.load - 0.6) * 0.14 + r() * 14);                      // 14.4–19.8 km/h
    o.bands = [s[1] - o.hsr - s[2], o.hsr, o.hir, o.sprint];
    o.accBands = split(s[5], r); o.decBands = split(s[6], r);
    if (o.maxDecel >= 4 && !o.decBands[2]) o.decBands[2] = 1;
    if (o.maxDecel < 4) { o.decBands[1] += o.decBands[2]; o.decBands[2] = 0; }                       // the hardest effort decides whether the high band has any
    o.maxAccel = round(clamp(o.maxDecel * (0.8 + r() * 0.1), 2.8, 4.9), 1);
    if (o.maxAccel < 4) { o.accBands[1] += o.accBands[2]; o.accBands[2] = 0; } else if (!o.accBands[2]) o.accBands[2] = 1;
    o.accels = o.accBands[1] + o.accBands[2]; o.decels = o.decBands[1] + o.decBands[2];              // medium + high: 2 m/s² and over
    o.jumps = Math.max(1, Math.round(d.jumps + gauss(r) + (p.role === 'def' && p.pos === 'Centre-back' ? 2 : p.pos === 'Striker' ? 2 : 0)));
    o.load = Math.round(s[1] / 14 + o.accels * 1.2 + o.decels * 1.6 + o.cod * 2 + o.jumps * 2.4 + s[2] * 0.35);
    o.loadMin = round(o.load / s[0], 1);
    o.hml = Math.round(s[2] + o.hsr * 0.5 + o.accels * 3.2);                                         // high metabolic load distance, m
    o.energy = Math.round(s[1] * p.bio.mass * 0.00105 + o.load * 0.18);                             // kcal
    o.work = clamp(0.16 + d.load * 0.2 + gauss(r) * 0.015, 0.2, 0.6);                                // share of the drill spent working
    return (LOADS[k] = o);
  }
  var ADD = ['min', 'distance', 'sprints', 'cutL', 'cutR', 'cod', 'sprint', 'hir', 'hsr', 'accels', 'decels', 'jumps', 'load', 'hml', 'energy'];
  /* did = a drill id, or nothing for the whole session. Peaks carry the drill they came from (…In). */
  function movement(p, did) {
    if (did && did !== 'all') return drillLoad(p, did);
    var k = p.id + '|all'; if (LOADS[k]) return LOADS[k];
    var L = drillsOf(p).map(function (d) { return drillLoad(p, d.id); }), o = { drill: null, by: L };
    ADD.forEach(function (f) { o[f] = sum(L.map(function (x) { return x[f]; })); });
    ['bands', 'accBands', 'decBands'].forEach(function (f) { o[f] = L[0][f].map(function (_, i) { return sum(L.map(function (x) { return x[f][i]; })); }); });
    ['topSpeed', 'maxDecel', 'maxAccel', 'mpm', 'loadMin'].forEach(function (f) { var t = L.reduce(function (m, x) { return x[f] > m[f] ? x : m; }); o[f] = t[f]; o[f + 'In'] = t.drill; });
    ADD.forEach(function (f) { o[f + 'In'] = L.reduce(function (m, x) { return x[f] > m[f] ? x : m; }).drill; });
    o.avgMpm = Math.round(o.distance / o.min); o.avgLoadMin = round(o.load / o.min, 1);
    o.work = sum(L.map(function (x) { return x.work * x.min; })) / o.min;
    return (LOADS[k] = o);
  }

  /* ---- Every measure, grouped by moment -------------------------------------------
     area → what kind of rep it comes from. head = the area's headline measure.       */
  var CAM = { side: 'Side-on', front: 'Front-on', wide: 'Wide' };
  var areas = {
    cut:     { label: 'Cuts',           icon: 'ph-arrow-bend-up-right', event: 'cut',       events: 'cuts' },
    decel:   { label: 'Hard stops',     icon: 'ph-hand-palm',           event: 'hard stop', events: 'hard stops' },
    landing: { label: 'Landings',       icon: 'ph-arrow-line-down',     event: 'landing',   events: 'landings' },
    running: { label: 'High-speed runs', icon: 'ph-person-simple-run',  event: 'run',       events: 'high-speed runs' }
  };
  function M(key, moment, label, unit, dp, base, sdv, define, extra) { return Object.assign({ key: key, moment: moment, label: label, unit: unit, dp: dp, base: base, sd: sdv, define: define, cam: CAM.side }, extra || {}); }
  var KNEE0 = 'How bent the planted knee is as the foot touches the ground. 0° is a straight leg.';
  var KNEE1 = 'The most the planted knee bends while it takes the load.';
  var HIP = 'How bent the hip is at the deepest point.';
  var measures = {
    cut: [
      M('cut_in', 'Approach', 'Approach speed', 'km/h', 1, 17.5, 1.4, 'Speed just before the player plants to change direction.'),
      M('cut_knee0', 'Foot plant', 'Knee bend at foot plant', '°', 0, 27, 1.9, KNEE0, { head: true }),
      M('cut_trunk', 'Foot plant', 'Trunk lean', '°', 0, 14, 1.5, 'How far the trunk tips sideways from upright as the foot plants.', { cam: CAM.front }),
      M('cut_knee1', 'Deepest knee bend', 'Peak knee bend', '°', 0, 56, 2.3, KNEE1),
      M('cut_hip', 'Deepest knee bend', 'Hip bend', '°', 0, 48, 2.2, HIP),
      M('cut_out', 'Exit', 'Exit speed', 'km/h', 1, 13.8, 1.1, 'Speed two steps after the cut.')
    ],
    decel: [
      M('dec_in', 'Approach', 'Approach speed', 'km/h', 1, 20.5, 1.5, 'Speed just before the player starts to brake.'),
      M('dec_peak', 'Foot plant', 'Hardest braking', 'm/s²', 1, 3.9, 0.3, 'The sharpest drop in speed during the stop.'),
      M('dec_knee0', 'Foot plant', 'Knee bend at foot plant', '°', 0, 24, 1.8, KNEE0, { head: true }),
      M('dec_knee1', 'Deepest knee bend', 'Peak knee bend', '°', 0, 62, 2.4, KNEE1),
      M('dec_hip', 'Deepest knee bend', 'Hip bend', '°', 0, 58, 2.3, HIP),
      M('dec_trunk', 'Deepest knee bend', 'Trunk lean', '°', 0, 22, 1.7, 'How far the trunk tips forward from upright at the deepest point.')
    ],
    landing: [
      M('lan_height', 'In the air', 'Jump height', 'cm', 0, 34, 2.4, 'Highest point of the jump.'),
      M('lan_knee0', 'Foot contact', 'Knee bend at foot contact', '°', 0, 23, 1.8, KNEE0, { head: true }),
      M('lan_knee1', 'Deepest knee bend', 'Peak knee bend', '°', 0, 66, 2.6, KNEE1),
      M('lan_hip', 'Deepest knee bend', 'Hip bend', '°', 0, 54, 2.3, HIP),
      M('lan_trunk', 'Deepest knee bend', 'Trunk lean', '°', 0, 24, 1.8, 'How far the trunk tips forward from upright at the deepest point.')
    ],
    running: [
      M('top_speed', 'Speed', 'Top speed in the run', 'km/h', 1, 25, 1.2, 'Highest speed reached in this run.'),
      M('stride_lr', 'Left vs right', 'Stride length, left vs right', '%', 1, 2, 0.5, 'Difference between left and right stride length.'),
      M('contact_lr', 'Left vs right', 'Ground contact, left vs right', '%', 1, 3, 0.5, 'Difference in how long each foot stays on the ground.', { head: true })
    ]
  };
  var DEF = {}; Object.keys(measures).forEach(function (a) { measures[a].forEach(function (d) { d.area = a; DEF[d.key] = d; }); });

  /* What the sample players show (drawn into their reps, then found by the same rules as everyone else):
       late   the last third of the reps shift by this much   ·  right / left   reps planted on that foot shift */
  var SHAPE = {
    p17: { cut_knee0: { late: -7 }, cut_knee1: { late: -8 } },
    p07: { dec_knee0: { late: -6 }, dec_trunk: { late: -6 } },
    p12: { cut_knee1: { right: -9 }, cut_hip: { right: -5 } },
    p01: { lan_knee1: { left: -10 } }
  };
  function usualOf(p, d) { var r = rng(p.id + '|usual|' + d.key); return d.base + gauss(r) * d.sd * 0.8; }

  /* ---- Reps: every cut, hard stop, landing and high-speed run, tagged with its drill -------- */
  var EVENTS = {};
  function eventsOf(p, area) {
    var k = p.id + '|' + area; if (EVENTS[k]) return EVENTS[k];
    var list = [];
    drillsOf(p).forEach(function (d) {
      var s = SHEET[p.code][d.id], r = rng(k + d.id), feet = [];
      if (area === 'cut') { for (var a = 0; a < s[9]; a++) feet.push('L'); for (var b = 0; b < s[10]; b++) feet.push('R'); feet.sort(function () { return 0; }); feet = shuffle(feet, r); }
      else { var n = area === 'decel' ? { D1: 2, D2: 4, D3: 6, D4: 2 }[d.id] : area === 'landing' ? Math.min(5, Math.max(2, drillLoad(p, d.id).jumps - 1)) : { D1: 1, D2: 3, D3: 5, D4: 2 }[d.id];
        for (var c = 0; c < n; c++) feet.push(r() < 0.5 ? 'L' : 'R'); }
      feet.forEach(function (f, j) {
        list.push({ drill: d, dir: f, foot: area === 'cut' ? (f === 'L' ? 'R' : 'L') : f,             // cutting left means planting the right foot
                    min: d.start + d.min * (j + 0.25 + r() * 0.5) / feet.length, what: d[area === 'running' ? 'run' : area][Math.floor(r() * d[area === 'running' ? 'run' : area].length)], j: j });
      });
    });
    var N = list.length, lateFrom = Math.round(N * 0.67), shape = SHAPE[p.id] || {};
    list.forEach(function (e, i) {
      var r = rng(k + i), v = {};
      measures[area].forEach(function (d) {
        var x = usualOf(p, d) + gauss(r) * d.sd * 0.7, sh = shape[d.key];
        if (sh) { if (sh.late && i >= lateFrom) x += sh.late; if (sh.right && e.foot === 'R') x += sh.right; if (sh.left && e.foot === 'L') x += sh.left; }
        v[d.key] = round(x, d.dp);
      });
      if (area === 'cut') v.cut_out = round(Math.min(v.cut_out, v.cut_in * (0.82 + r() * 0.1)), 1);   // some speed is always lost in a cut
      e.i = i; e.vals = v; e.time = clock(e.min);
    });
    /* tie the reps back to the sheet: the hardest stop and the fastest run of each drill are the sheet's numbers */
    drillsOf(p).forEach(function (d) {
      var mine = list.filter(function (e) { return e.drill === d; }), s = SHEET[p.code][d.id]; if (!mine.length) return;
      if (area === 'decel') { var t = top(mine, 'dec_peak'); mine.forEach(function (e) { e.vals.dec_peak = round(Math.min(e.vals.dec_peak, s[8] - 0.2), 1); }); t.vals.dec_peak = round(s[8], 1); }
      if (area === 'running') { var u = top(mine, 'top_speed'); mine.forEach(function (e, j) { e.vals.top_speed = round(Math.min(e.vals.top_speed, s[7] - 0.6 - j * 0.3), 1); }); u.vals.top_speed = s[7]; }
    });
    var word = areas[area].event; word = word.charAt(0).toUpperCase() + word.slice(1);
    list.forEach(function (e) { e.label = word + ' ' + (e.i + 1); e.full = e.label + ' · ' + e.drill.name; if (area === 'cut') codOf(e); });
    return (EVENTS[k] = list);
  }
  function top(list, key) { return list.reduce(function (m, e) { return e.vals[key] > m.vals[key] ? e : m; }); }
  function shuffle(a, r) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  /* change of direction: angle turned and a simple intensity score from approach speed, angle and how much speed was lost */
  function codOf(e) {
    var r = rng(e.label + e.time + e.vals.cut_in);
    e.angle = Math.round(clamp(48 + r() * 85, 45, 135));
    e.score = Math.round(clamp((e.vals.cut_in - 12) * 6.5 + (e.angle - 45) * 0.42 + (e.vals.cut_in - e.vals.cut_out) * 4 + (e.drill.load - 0.7) * 22, 5, 99));
    e.band = e.score >= 74 ? 'high' : e.score >= 50 ? 'medium' : 'low';
  }

  /* ---- A measure across the session: the first reps today are the comparison (no history yet) -------- */
  var CACHE = {};
  function profile(p, area) {
    var k = p.id + '|' + area; if (CACHE[k]) return CACHE[k];
    var ev = eventsOf(p, area), early = Math.max(3, Math.round(ev.length * 0.5)), lateN = Math.max(2, Math.round(ev.length * 0.3));
    var rows = measures[area].map(function (d) {
      var vals = ev.map(function (e) { return e.vals[d.key]; }), head = vals.slice(0, early), m0 = mean(head);
      var half = Math.max(2 * sd(head), d.sd * 1.5), range = [round(Math.max(0, m0 - half), d.dp), round(m0 + half, d.dp)];
      var late = mean(vals.slice(-lateN)), L = mean(side(ev, d.key, 'L')), R = mean(side(ev, d.key, 'R'));
      var angle = d.unit === '°', speedy = d.unit === 'km/h' || d.unit === 'm/s²' || d.unit === 'cm';
      var changed = !speedy && (late < range[0] || late > range[1]);                      // speeds follow the drill, so only movement can be "changed"
      var gap = angle && L !== null && R !== null ? round(L - R, 1) : null;
      var lopsided = gap !== null && Math.abs(gap) >= 5;
      var row = { def: d, range: range, usual: round((range[0] + range[1]) / 2, d.dp + 1), current: round(mean(vals), d.dp), early: early, lateN: lateN,
                  first: round(m0, d.dp), late: round(late, d.dp), L: L === null ? null : round(L, d.dp), R: R === null ? null : round(R, d.dp), gap: gap,
                  earlyLabel: 'first ' + early + ' ' + areas[area].events, level: changed ? 'outside' : lopsided ? 'watch' : 'normal',
                  events: vals, eventLabels: ev.map(function (e) { return e.full; }), spread: round(sd(vals), 1) };
      row.why = changed ? 'late' : lopsided ? 'sides' : null;
      row.flag = row.level === 'normal' ? null : row;
      row.by = drillsOf(p).map(function (dr) { var x = ev.filter(function (e) { return e.drill === dr; }).map(function (e) { return e.vals[d.key]; }); return { drill: dr, n: x.length, v: x.length ? round(mean(x), d.dp) : null }; });
      row.outsideCount = vals.filter(function (v) { return v < range[0] || v > range[1]; }).length;
      return row;
    });
    rows.meta = ev;
    return (CACHE[k] = rows);
  }
  function side(ev, key, foot) { return ev.filter(function (e) { return e.foot === foot; }).map(function (e) { return e.vals[key]; }); }

  /* ---- The players of the same kind today ------------------------------------------------------ */
  function groupOf(p, area, key) {
    return players.filter(function (x) { return x.role === p.role; }).map(function (x) {
      return { p: x, v: profile(x, area).filter(function (y) { return y.def.key === key; })[0].current };
    }).sort(function (a, b) { return b.v - a.v; });
  }
  function groupMean(p, area, key) { var g = groupOf(p, area, key).filter(function (o) { return o.p.id !== p.id; }); return g.length ? round(mean(g.map(function (o) { return o.v; })), 1) : null; }

  return {
    sample: true, session: session, drills: drills, DRILL: DRILL, drillsOf: drillsOf, areas: areas, roles: roles, players: players, measures: measures, DEF: DEF, CAM: CAM,
    RANK: { outside: 2, watch: 1, normal: 0 }, byId: byId, kindOf: kindOf, KIND_LABEL: KIND_LABEL, bioOf: function (id) { return byId(id).bio; },
    movement: movement, eventsOf: eventsOf, profile: profile, groupOf: groupOf, groupMean: groupMean, mean: mean, sum: sum, round: round, top: top
  };
})();
