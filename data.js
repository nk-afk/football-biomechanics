/* ============================================================================
   Football biomechanics · DATA
   ----------------------------------------------------------------------------
   Recorded numbers come from demo-data.js (window.BIO_SHEET), generated from the demo
   workbook by build_data.py: per player per drill, per session, per week, and gym sets.
   null means "not measured" (too far from the camera, or not done), never zero.

   SIMULATED HERE, with a fixed seed: the single reps behind each average (one cut, one
   stop …), so there is something to replay. They are fitted to the sheet: the reps of a
   drill average to the drill's number, the hardest stop and fastest run ARE its peaks, and
   high-intensity counts match. MOMENTS holds the named reps, as given.

   Normal     the player's own average, 7 to 4 weeks ago, same session type.
              A change of 8° (or 8 points of %) or more is bigger than measurement noise.
              The player returning from injury is compared with pre-injury values instead.
   Exit speed is judged as a share: 10% or more from normal.
   Angles     flexion: 0° is a straight joint, a bigger number is more bend
   ============================================================================ */
window.BIO = (function () {
  var SHEET = window.BIO_SHEET, NOISE = 8;

  /* ---- Small maths ---------------------------------------------------------- */
  function hash(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function rng(seed) {
    var a = hash(seed);
    return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  }
  function gauss(r) { return (r() + r() + r() + r() - 2) * 1.7; }
  function round(v, dp) { var k = Math.pow(10, dp || 0); return Math.round(v * k) / k; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function has(v) { return v !== null && v !== undefined && isFinite(v); }
  function real(a) { return a.filter(has); }
  function mean(a) { a = real(a); return a.length ? a.reduce(function (s, v) { return s + v; }, 0) / a.length : null; }
  function sum(a) { a = real(a); return a.length ? a.reduce(function (s, v) { return s + v; }, 0) : null; }
  function median(a) { a = real(a).sort(function (x, y) { return x - y; }); var n = a.length; return n ? (n % 2 ? a[(n - 1) / 2] : (a[n / 2 - 1] + a[n / 2]) / 2) : null; }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function clock(min) { var m = Math.floor(min), s = Math.floor((min - m) * 60); return pad(m) + ':' + pad(s); }
  function shuffle(a, r) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  /* n values around a target whose mean IS the target; pins = { index: value } stay as given */
  function fitted(n, target, spread, dp, r, pins) {
    pins = pins || {}; var out = [], free = [], k = Math.pow(10, dp || 0), left = Math.round(target * n * k), i;
    for (i = 0; i < n; i++) { if (has(pins[i])) { out[i] = Math.round(pins[i] * k); left -= out[i]; } else free.push(i); }
    if (!free.length) return out.map(function (v) { return v / k; });
    var m = left / free.length; free.forEach(function (j) { out[j] = Math.round(m + clamp(gauss(r) * spread, -2 * spread, 2 * spread) * k); left -= out[j]; });
    for (i = 0; left !== 0; i = (i + 1) % free.length) { var s = left > 0 ? 1 : -1; out[free[i]] += s; left -= s; }
    return out.map(function (v) { return v / k; });
  }

  /* ---- The session and its drills ------------------------------------------- */
  var session = { id: 'F03', name: 'Training F03', title: 'Training F03', type: 'Practice session', phase: 'Practice session', venue: 'Training ground', elapsed: 107, minutes: 88, gym: 'Gym G03' };
  /* the sessions to choose from. F01 and F02 are placeholders: add a workbook for one and set ready to true */
  var sessions = [{ id: session.id, type: session.type, title: session.title, ready: true }, { id: 'F02', type: 'Practice session', title: 'Training F02' }, { id: 'F01', type: 'Practice session', title: 'Training F01' }];
  /* plan: what the setup strip draws. blocks [how many, minutes each], rest (minutes between blocks) and size [m, m] only where they are known; without a size the drill used half the pitch */
  var drills = [
    { id: 'D1', name: 'Warm-up & 3v2', short: '3v2', start: 0, min: 30, format: 'Activation, then 3v2 waves to goal', area: 'Half-pitch', key: 'Landing on the hurdle hops, and passing',
      plan: { what: 'Activation, then 3v2', sub: 'waves to goal', act: [['ph-arrow-line-down', 'Landing'], ['ph-soccer-ball', 'Passing']] },
      goal: 'Raise intensity, then attack the 3v2 at speed so the carrier commits a defender.',
      cut: ['Beating the first defender', 'Checking back to receive', 'Support run in the 3v2'], decel: ['Closing down the carrier'], run: ['Carry into the 3v2'], strike: ['Pass'] },
    { id: 'D2', name: '10v10 game', short: '10v10', start: 37, min: 16, format: '4 × 4 min, 10v10 plus goalkeepers', area: '60 × 45 m', key: 'Cutting and braking under pressure',
      plan: { what: '10v10 + goalkeepers', blocks: [4, 4], size: [60, 45], act: [['ph-arrow-bend-up-right', 'Cutting'], ['ph-hand-palm', 'Braking']] },
      goal: 'Counterpress within 5 seconds of a turnover and win the ball back high.',
      cut: ['Counterpress', 'Losing a marker', 'Pressing the ball carrier'], decel: ['Pressing the ball carrier', 'Stopping to block the pass', 'Counterpress'], run: ['Counterpress'], strike: [] },
    { id: 'D3', name: '11v11', short: '11v11', start: 58, min: 27, format: '3 × 9 min, 11v11', area: '75 × 55 m', key: 'Sprinting, cutting and hard braking',
      plan: { what: '11v11', blocks: [3, 9], rest: 2, size: [75, 55], act: [['ph-person-simple-run', 'Sprinting'], ['ph-arrow-bend-up-right', 'Cutting'], ['ph-hand-palm', 'Hard braking']] },
      goal: 'Build up from the goalkeeper under pressure, with runs in behind.',
      cut: ['Recovery run', 'Tracking a runner', 'Build-up support', 'Counterattack run'], decel: ['Recovery run', 'Holding the defensive line', 'End of a run in behind'], run: ['Run in behind', 'Recovery run', 'Counterattack'], strike: [] },
    { id: 'D4', name: 'Crossing & finishing', short: 'Crossing', start: 92, min: 15, format: '4 waves from each side, 3 attackers and a trailing runner', area: 'Half-pitch', key: 'Crossing and shooting',
      plan: { what: '4 waves from each side', sub: '3 attackers and a trailing runner', act: [['ph-arrow-arc-right', 'Crossing'], ['ph-soccer-ball', 'Shooting']] },
      goal: 'Deliveries that reach an attacker first: near post, far post and cut-back.',
      cut: ['Near-post run', 'Pulling away to the far post', 'Cut-back run'], decel: ['Arriving for the cut-back'], run: ['Run onto the cross'], strike: ['Cross', 'Shot'] }
  ];
  var DRILL = {}; drills.forEach(function (d) { DRILL[d.id] = d; });

  /* ---- Players ---------------------------------------------------------------- */
  var roles = { def: 'Defender', mid: 'Midfielder', fwd: 'Forward' }, KIND_LABEL = { def: 'defenders', mid: 'midfielders', fwd: 'forwards' };
  var LINE = { CB: 'def', FB: 'def', CM: 'mid', W: 'fwd', FW: 'fwd' };
  var SPOT = { RCB: 'Centre-back', LCB: 'Centre-back', RB: 'Right-back', LB: 'Left-back', RCM: 'Central midfielder', LCM: 'Central midfielder', DM: 'Defensive midfielder', RW: 'Right winger', LW: 'Left winger', ST: 'Striker' };
  var players = Object.keys(SHEET.players).sort(function (a, b) { return (a[0] === 'U') - (b[0] === 'U') || a.localeCompare(b); }).map(function (code) {
    var s = SHEET.players[code], pos = s.session.pos.split(' · '), role = LINE[pos[0]], spot = SPOT[pos[1]];
    if (role === 'fwd' && spot === 'Central midfielder') spot = 'Forward, playing in midfield';
    return { id: code.toLowerCase(), code: code, short: code, name: 'Player ' + (code[0] === 'P' ? +code.slice(1) : code), role: role, pos: spot, gps: s.session.tracking.indexOf('GPS') > -1, rtp: code === 'U01', data: s };
  });
  function byId(id) { return players.filter(function (x) { return x.id === id; })[0]; }
  function kindOf(p) { return p.role; }
  function drillsOf(p) { return drills.filter(function (d) { return p.data.drills[d.id]; }); }

  /* ---- Normal: the player's own average, weeks 7 to 4 back (pre-injury for the player returning) ---- */
  var PRE = { pkL: 29, pkR: 29, piL: 14, piR: 13, step: 0, djkL: 30, djkR: 31, djiL: 9, djiR: 8, sshL: 94, sshR: 95, ssL: 101, ssR: 102, plantL: 51 };   // from the workbook's return-to-play tab
  function weeksOf(p) { return p.data.weeks; }
  function normalOf(p, k) {
    if (p.rtp) return has(PRE[k]) ? PRE[k] : null;
    return mean(weeksOf(p).filter(function (w) { return w.i <= -4; }).map(function (w) { return w[k]; }));
  }
  function nowOf(p, k) { var w = weeksOf(p).filter(function (x) { return x.i === 0; })[0]; return w ? w[k] : null; }
  /* what is followed week by week. good: the direction that helps performance, where there is one. area: the section it opens */
  var TRACK = [
    { id: 'pi', group: 'Biomechanics', label: 'Knee inward at foot plant', where: 'Training', unit: '°', dp: 0, keys: ['piL', 'piR'], open: 'cut', rep: 'cut_in_knee' },
    { id: 'pk', group: 'Biomechanics', label: 'Knee bend at foot plant', where: 'Training', unit: '°', dp: 0, keys: ['pkL', 'pkR'], open: 'cut', rep: 'cut_knee' },
    { id: 'li', group: 'Biomechanics', label: 'Knee inward on landing', where: 'Training', unit: '°', dp: 0, keys: ['liL', 'liR'], open: 'landing', rep: 'lan_inL' },
    { id: 'bk', group: 'Biomechanics', label: 'Knee bend when braking', where: 'Training', unit: '°', dp: 0, keys: ['bk'], open: 'decel', rep: 'dec_knee' },
    { id: 'sk', group: 'Biomechanics', label: 'Support-knee bend at ball contact', where: 'Training', unit: '°', dp: 0, keys: ['sk'], open: 'strike', rep: 'str_knee' },
    { id: 'tt', group: 'Biomechanics', label: 'Trunk lean at top speed', where: 'Training', unit: '°', dp: 0, keys: ['tt'], open: 'running', rep: 'run_trunk' },
    { id: 'step', group: 'Biomechanics', label: 'Step length, left minus right', where: 'Training', unit: 'cm', dp: 0, keys: ['step'], open: 'running', rep: 'run_step' },
    { id: 'plantL', group: 'Movement', label: 'Cuts planted on the left', where: 'Training', unit: '%', dp: 0, keys: ['plantL'], open: 'movement' },
    { id: 'cuts', group: 'Movement', label: 'Cuts', where: 'Training', unit: '', dp: 0, keys: ['cuts'], open: 'movement' },
    { id: 'hi', group: 'Movement', label: 'High-intensity cuts', where: 'Training', unit: '', dp: 0, keys: ['hi'], open: 'movement' },
    { id: 'hout', group: 'Movement', label: 'Exit speed after high-intensity cuts', where: 'Training', unit: 'km/h', dp: 1, keys: ['hout'], open: 'movement', good: 1, share: 0.1 },
    { id: 'dist', group: 'Load', label: 'Distance', where: 'Training', unit: 'm', dp: 0, keys: ['dist'], open: 'load' },
    { id: 'hs', group: 'Load', label: 'Distance above 19.8 km/h', where: 'Training', unit: 'm', dp: 0, keys: ['hs'], open: 'load' },
    { id: 'ad', group: 'Load', label: 'Accelerations and decelerations', where: 'Training', unit: '', dp: 0, keys: ['ad'], open: 'load' },
    { id: 'dji', group: 'Gym', label: 'Drop jump: knee inward', where: 'Gym', unit: '°', dp: 0, keys: ['djiL', 'djiR'], open: 'gym' },
    { id: 'djk', group: 'Gym', label: 'Drop jump: knee bend at landing', where: 'Gym', unit: '°', dp: 0, keys: ['djkL', 'djkR'], open: 'gym' },
    { id: 'ss', group: 'Gym', label: 'Split squat: depth', where: 'Gym', unit: '°', dp: 0, keys: ['ssL', 'ssR'], open: 'gym', good: 1 },
    { id: 'ssi', group: 'Gym', label: 'Split squat: knee inward', where: 'Gym', unit: '°', dp: 0, keys: ['ssiL', 'ssiR'], open: 'gym' },
    { id: 'ssh', group: 'Gym', label: 'Split squat: hip bend', where: 'Gym', unit: '°', dp: 0, keys: ['sshL', 'sshR'], open: 'gym' },
    { id: 'sqd', group: 'Gym', label: 'Back squat: depth', where: 'Gym', unit: '°', dp: 0, keys: ['sqd'], open: 'gym', good: 1 },
    { id: 'top', group: 'Gym', label: 'Back squat: top set', where: 'Gym', unit: 'kg', dp: 1, keys: ['top'], open: 'gym' },
    { id: 'vol', group: 'Gym', label: 'Weight lifted in the session', where: 'Gym', unit: 'kg', dp: 0, keys: ['vol'], open: 'gym' },
    { id: 'prev', group: 'Gym', label: 'Prevention work done', where: 'Gym', unit: '%', dp: 0, keys: ['prev'], open: 'gym', good: 1 },
    { id: 'nord', group: 'Gym', label: 'Nordic curl: break angle', where: 'Gym', unit: '°', dp: 0, keys: ['nord'], open: 'gym', good: -1 },
    /* an upper-body programme (Player 3) */
    { id: 'prT', group: 'Gym', label: 'Shoulder press: top set', where: 'Gym', unit: 'kg', dp: 1, keys: ['prT'], open: 'gym', good: 1, share: 0.1, ex: 'Seated dumbbell shoulder press' },
    { id: 'prR', group: 'Gym', label: 'Shoulder press: range of motion', where: 'Gym', unit: '°', dp: 0, keys: ['prR'], open: 'gym', ex: 'Seated dumbbell shoulder press' },
    { id: 'pa', group: 'Gym', label: 'Shoulder press: arm height', where: 'Gym', unit: '°', dp: 0, keys: ['paL', 'paR'], open: 'gym', ex: 'Seated dumbbell shoulder press' },
    { id: 'rsw', group: 'Gym', label: 'Lateral raise: trunk sway', where: 'Gym', unit: '°', dp: 0, keys: ['rsw'], open: 'gym', ex: 'Cable lateral raise' }
  ];
  var CH = {};
  /* every tracked measure that moved by 8 or more from the player's normal, biggest first */
  function changesOf(p) {
    if (CH[p.id]) return CH[p.id];
    var out = [];
    TRACK.forEach(function (t) {
      if (t.unit !== '°' && t.unit !== '%' && !t.share) return;
      t.keys.forEach(function (k) {
        var n = normalOf(p, k), v = nowOf(p, k); if (!has(n) || !has(v) || Math.abs(v - n) < (t.share ? t.share * n : NOISE)) return;
        out.push({ t: t, key: k, side: t.keys.length > 1 ? k.slice(-1) : null, normal: n, now: v, by: v - n, size: Math.abs(v - n) / (t.share ? t.share * n : NOISE), better: t.good ? (v - n) * t.good > 0 : false });
      });
    });
    return (CH[p.id] = out.sort(function (a, b) { return b.size - a.size; }));
  }
  /* the page-wide status: one per player */
  function statusOf(p) { if (p.rtp) return 'rtp'; var c = changesOf(p); return !c.length ? 'normal' : c.every(function (x) { return x.better; }) ? 'better' : 'outside'; }

  /* ---- Movement and load, one drill at a time ----------------------------------- */
  var LOADS = {};
  function drillLoad(p, did) {
    var k = p.id + did; if (LOADS[k] !== undefined) return LOADS[k];
    var s = p.data.drills[did]; if (!s) return (LOADS[k] = null);
    var o = { drill: DRILL[did], raw: s, min: s.min, distance: s.dist, above: s.hs, sprint: s.sp, sprints: s.sprints, accels: s.acc, decels: s.dec, topSpeed: s.top, maxDecel: s.brake, hard: s.hard,
              cutL: s.cutL, cutR: s.cutR, cod: s.cutL + s.cutR, plantL: s.plantL, hi: s.hi, cin: s.cin, cout: s.cout, lands: s.lands, strikes: s.strikes };
    o.ad = has(s.acc) ? s.acc + s.dec : null; o.adMin = has(o.ad) ? round(o.ad / s.min, 2) : null; o.mpm = has(s.dist) ? round(s.dist / s.min, 0) : null;
    o.bands = has(s.dist) ? [s.dist - s.hs, s.hs - s.sp, s.sp] : null;
    return (LOADS[k] = o);
  }
  var ADD = ['min', 'distance', 'above', 'sprint', 'sprints', 'accels', 'decels', 'ad', 'hard', 'cutL', 'cutR', 'cod', 'hi', 'lands', 'strikes'];
  /* did = a drill id, or nothing for the whole session. Peaks and totals carry the drill they came from (…In). */
  function movement(p, did) {
    if (did && did !== 'all') return drillLoad(p, did);
    var k = p.id + '|all'; if (LOADS[k]) return LOADS[k];
    var L = drillsOf(p).map(function (d) { return drillLoad(p, d.id); }), s = p.data.session, o = { drill: null, by: L };
    var topOf = function (f) { var R = L.filter(function (x) { return has(x[f]); }); return R.length ? R.reduce(function (m, x) { return x[f] > m[f] ? x : m; }) : null; };
    ADD.forEach(function (f) { o[f] = sum(L.map(function (x) { return x[f]; })); var t = topOf(f); o[f + 'In'] = t && t[f] > 0 ? t.drill : null; });
    ['topSpeed', 'maxDecel', 'mpm', 'adMin'].forEach(function (f) { var t = topOf(f); o[f] = t ? t[f] : null; o[f + 'In'] = t ? t.drill : null; });
    o.bands = has(o.distance) ? [o.distance - o.above, o.above - o.sprint, o.sprint] : null;
    o.avgMpm = has(o.distance) ? Math.round(o.distance / o.min) : null; o.avgAdMin = has(o.ad) ? round(o.ad / o.min, 2) : null;
    o.plantL = s.plantL; o.hi = s.hi; o.hout = s.hout; o.hard = s.hard;
    var w = function (f) { var R = L.filter(function (x) { return has(x[f]) && x.cod; }); return R.length ? round(sum(R.map(function (x) { return x[f] * x.cod; })) / sum(R.map(function (x) { return x.cod; })), 1) : null; };
    o.cin = w('cin'); o.cout = w('cout');
    o.pctPeak = has(o.topSpeed) && has(s.peak) ? Math.round(100 * o.topSpeed / s.peak) : null; o.peak = s.peak;
    /* the two game drills against the player's match reference, per minute */
    var G = L.filter(function (x) { return (x.drill.id === 'D2' || x.drill.id === 'D3') && has(x.distance); }), gm = sum(G.map(function (x) { return x.min; }));
    var pct = function (f, ref) { return G.length && has(ref) ? Math.round(100 * sum(G.map(function (x) { return x[f]; })) / gm / ref) : null; };
    o.match = G.length ? { mpm: pct('distance', s.refMpm), hs: pct('above', s.refHs), ad: pct('ad', s.refAd) } : null;
    return (LOADS[k] = o);
  }

  /* ---- Every measure, grouped by the kind of rep it comes from -------------------------
     head = the area's headline measure · sided = measured on the planted leg, so left and right are kept apart
     d = the drill column(s) in the sheet · w = the weekly / session column(s), which give the normal           */
  var CAM = { side: 'Side-on', front: 'Front-on', wide: 'Wide' };
  var areas = {
    cut:     { label: 'Cutting',   icon: 'ph-arrow-bend-up-right', event: 'cut',     events: 'cuts' },
    decel:   { label: 'Braking',   icon: 'ph-hand-palm',           event: 'stop',    events: 'stops' },
    landing: { label: 'Landing',   icon: 'ph-arrow-line-down',     event: 'landing', events: 'landings' },
    running: { label: 'Sprinting', icon: 'ph-person-simple-run',   event: 'run',     events: 'runs' },
    strike:  { label: 'Striking',  icon: 'ph-soccer-ball',         event: 'strike',  events: 'strikes' }
  };
  function M(key, moment, label, unit, dp, define, extra) { return Object.assign({ key: key, moment: moment, label: label, unit: unit, dp: dp, define: define, cam: CAM.side }, extra || {}); }
  var BEND = 'How bent the planted knee is as the foot takes the load. 0° is a straight leg.', INWARD = 'How far the knee sits inside the line from hip to ankle, seen from the front.';
  var measures = {
    cut: [
      M('cut_in', 'Approach', 'Approach speed', 'km/h', 1, 'Speed just before the player plants to change direction.', { d: 'cin' }),
      M('cut_in_knee', 'Foot plant', 'Knee inward at foot plant', '°', 0, INWARD, { sided: true, d: 'pi', w: 'pi', head: true, cam: CAM.front }),
      M('cut_knee', 'Foot plant', 'Knee bend at foot plant', '°', 0, BEND, { sided: true, d: 'pk', w: 'pk' }),
      M('cut_trunk', 'Foot plant', 'Trunk lean', '°', 0, 'How far the trunk tips from upright as the foot plants.', { d: 'pt', cam: CAM.front }),
      M('cut_out', 'Exit', 'Exit speed', 'km/h', 1, 'Speed two steps after the cut.', { d: 'cout' })
    ],
    decel: [
      M('dec_peak', 'Braking step', 'Hardest braking', 'm/s²', 1, 'The sharpest drop in speed during the stop.', { d: 'brake' }),
      M('dec_knee', 'Braking step', 'Knee bend when braking', '°', 0, BEND, { d: 'bk', w: 'bk', head: true })
    ],
    landing: [
      M('lan_inL', 'Foot contact', 'Knee inward, left', '°', 0, INWARD, { d: 'liL', w: 'liL', head: true, leg: 'L', cam: CAM.front }),
      M('lan_inR', 'Foot contact', 'Knee inward, right', '°', 0, INWARD, { d: 'liR', w: 'liR', leg: 'R', cam: CAM.front }),
      M('lan_kneeL', 'Foot contact', 'Knee bend, left', '°', 0, BEND, { d: 'lkL', leg: 'L' }),
      M('lan_kneeR', 'Foot contact', 'Knee bend, right', '°', 0, BEND, { d: 'lkR', leg: 'R' })
    ],
    running: [
      M('top_speed', 'Speed', 'Top speed in the run', 'km/h', 1, 'Highest speed reached in this run.', { d: 'top' }),
      M('run_trunk', 'Top speed', 'Trunk lean at top speed', '°', 0, 'How far the trunk tips forward from upright at top speed.', { d: 'tt', w: 'tt', head: true }),
      M('run_step', 'Top speed', 'Step length, left minus right', 'cm', 0, 'Below zero means the left step is the shorter one.', { w: 'step' })
    ],
    strike: [
      M('str_knee', 'Ball contact', 'Support-knee bend', '°', 0, 'How bent the standing knee is as the foot strikes the ball.', { d: 'sk', w: 'sk', head: true }),
      M('str_trunk', 'Ball contact', 'Trunk lean', '°', 0, 'How far the trunk tips from upright at ball contact.', { d: 'st' })
    ]
  };
  var DEF = {}; Object.keys(measures).forEach(function (a) { measures[a].forEach(function (d) { d.area = a; DEF[d.key] = d; }); });

  /* ---- Named moments: these reps are as given, everything around them is fitted ------------
     pic: the picture that shows it. x, y, face: where it happens in that picture (drillstory.js, SPOTS), so the Movement pitch and the moment map agree */
  var MOMENTS = {
    'P17|cut|D3': [{ at: 4.59, what: 'Recovery run', foot: 'L', cin: 19.9, cout: 16.7, angle: 81, inward: 26, star: true, pic: 'd3-buildup', x: 51.6, y: 17.5, face: 114 },
                  { at: 11.77, what: 'Recovery run', foot: 'R', angle: 81 }],                // the cut to compare it with: the same turn, off the other leg
    'P03|cut|D3': [{ at: 20.91, what: 'Build-up support', foot: 'L', cin: 22.3, cout: 17.3, angle: 51, hi: true, star: true, pic: 'd3-support', x: 55, y: 19.5, face: 45 }],
    'U01|cut|D3': [{ at: 8.54, what: 'Recovery run', foot: 'R', cin: 14.4, cout: 5.4, angle: 150, star: true, pic: 'd3-recovery', x: 23.4, y: 43.7, face: 221 }],
    'P13|decel|D3': [{ at: 8.82, what: 'Recovery run', star: true, pic: 'd3-stop' }]
  };

  /* ---- Reps ------------------------------------------------------------------------------- */
  var EVENTS = {};
  function cutsIn(p, d, r) {
    var s = p.data.drills[d.id], n = s.cutL + s.cutR, list = [], i; if (!n) return list;
    var pins = MOMENTS[p.code + '|cut|' + d.id] || [], nL = Math.round(n * (has(s.plantL) ? s.plantL : 50) / 100), feet = [];
    for (i = 0; i < n; i++) feet.push(i < nL ? 'L' : 'R'); feet = shuffle(feet, r);
    for (i = 0; i < n; i++) list.push({ foot: feet[i], at: d.min * (i + 0.25 + r() * 0.5) / n, what: d.cut[Math.floor(r() * d.cut.length)], angle: Math.round(clamp(50 + r() * 80, 45, 135)) });
    pins.forEach(function (q) {                                                       // put the named cut on the nearest rep off that foot
      var e = list.filter(function (x) { return x.foot === q.foot; }).sort(function (a, b) { return Math.abs(a.at - q.at) - Math.abs(b.at - q.at); })[0]; if (e) Object.assign(e, { pin: q, at: q.at, what: q.what, angle: q.angle });
    });
    list.sort(function (a, b) { return a.at - b.at; });
    /* cutting left mostly means planting the right foot; the counts of each side are the sheet's */
    var left = s.cutL, order = list.filter(function (e) { return e.foot === 'R'; }).concat(list.filter(function (e) { return e.foot === 'L'; })); order.forEach(function (e, j) { e.dir = j < left ? 'L' : 'R'; });
    /* high-intensity cuts: the sheet's count */
    var pool = shuffle(list.filter(function (e) { return !e.pin; }), r), hi = s.hi; list.forEach(function (e) { e.band = 'other'; if (e.pin && e.pin.hi) { e.band = 'high'; hi--; } });
    pool.slice(0, Math.max(0, hi)).forEach(function (e) { e.band = 'high'; });
    /* speeds average to the drill's approach and exit speed; blank in the sheet stays blank */
    var pin = function (f) { var o = {}; list.forEach(function (e, j) { if (e.pin) o[j] = e.pin[f]; }); return o; };
    var vin = has(s.cin) ? fitted(n, s.cin, 0.9, 1, r, pin('cin')) : [], hout = p.data.session.hout, want = pin('cout');
    if (has(s.cout) && has(hout)) list.forEach(function (e, j) { if (e.band === 'high' && !has(want[j]) && s.hi < n) want[j] = round(hout + gauss(r) * 0.3, 1); });
    var vout = has(s.cout) ? fitted(n, s.cout, 0.6, 1, r, want) : [];
    list.forEach(function (e, j) { e.vals = { cut_in: has(vin[j]) ? vin[j] : null, cut_out: has(vout[j]) ? vout[j] : null, cut_in_knee: null, cut_knee: null, cut_trunk: null }; if (has(vin[j]) && vout[j] > vin[j]) e.fast = true; });
    var late = list.filter(function (e) { return e.fast && !e.pin; });                 // a cut never ends faster than it started: swap the odd one out
    late.forEach(function (e) { var o = list.filter(function (x) { return !x.pin && x.band === e.band && x.vals.cut_in >= e.vals.cut_out && e.vals.cut_in >= x.vals.cut_out; })[0]; if (o) { var t = o.vals.cut_out; o.vals.cut_out = e.vals.cut_out; e.vals.cut_out = t; } });
    /* joint angles only for the cuts close to the camera, on the legs the sheet has a number for */
    var legs = ['L', 'R'].filter(function (f) { return has(s['pi' + f]) || has(s['pk' + f]); }), lean;
    if (!legs.length) { if (has(s.pt)) { lean = fitted(s.near, s.pt, 1.2, 0, r); list.slice(0, s.near).forEach(function (e, q) { e.vals.cut_trunk = lean[q]; }); } return list; }
    var need = Math.max(legs.length, s.near), got = [];
    legs.forEach(function (f, j) {
      var mine = list.filter(function (e) { return e.foot === f; }).sort(function (a, b) { return (b.pin ? 1 : 0) - (a.pin ? 1 : 0); });
      var take = Math.min(mine.length, j === legs.length - 1 ? Math.max(1, need - got.length) : Math.max(1, Math.round(need / legs.length))), T = mine.slice(0, take); got = got.concat(T);
      var inward = has(s['pi' + f]) ? fitted(T.length, s['pi' + f], 1.3, 0, r, T[0] && T[0].pin && has(T[0].pin.inward) && T.length > 1 ? { 0: T[0].pin.inward } : {}) : [], bend = has(s['pk' + f]) ? fitted(T.length, s['pk' + f], 1.4, 0, r) : [];
      T.forEach(function (e, q) { e.vals.cut_in_knee = has(inward[q]) ? inward[q] : null; e.vals.cut_knee = has(bend[q]) ? bend[q] : null; });
    });
    if (has(s.pt)) { lean = fitted(got.length, s.pt, 1.2, 0, r); got.forEach(function (e, q) { e.vals.cut_trunk = lean[q]; }); }
    return list;
  }
  function stopsIn(p, d, r) {
    var s = p.data.drills[d.id]; if (!has(s.brake) && !has(s.bk)) return [];
    var n = has(s.bk) ? (d.id === 'D3' ? 4 : 3) : 1, pin = (MOMENTS[p.code + '|decel|' + d.id] || [])[0], list = [], hardest = pin ? 0 : Math.floor(r() * n), bend = has(s.bk) ? fitted(n, s.bk, 1.6, 0, r) : [], nL = Math.round(n * (has(s.brakeL) ? s.brakeL : 50) / 100);
    for (var i = 0; i < n; i++) list.push({ foot: i < nL ? 'L' : 'R', at: pin && i === 0 ? pin.at : d.min * (i + 0.35 + r() * 0.3) / n, what: pin && i === 0 ? pin.what : d.decel[Math.floor(r() * d.decel.length)], pin: i === 0 ? pin : null,
      vals: { dec_peak: !has(s.brake) ? null : i === hardest ? round(s.brake, 1) : round(clamp(s.brake - 0.3 - r() * 0.6, 3, 4.9), 1), dec_knee: has(bend[i]) ? bend[i] : null } });
    return list.sort(function (a, b) { return a.at - b.at; });
  }
  function landingsIn(p, d, r) {
    var s = p.data.drills[d.id]; if (!s.lands || !has(s.liL)) return [];
    var n = s.lands, f = { lan_inL: fitted(n, s.liL, 1.2, 0, r), lan_inR: fitted(n, s.liR, 1.2, 0, r), lan_kneeL: fitted(n, s.lkL, 1.8, 0, r), lan_kneeR: fitted(n, s.lkR, 1.8, 0, r) };
    return f.lan_inL.map(function (_, i) { var v = {}; Object.keys(f).forEach(function (k) { v[k] = f[k][i]; }); return { foot: 'L', both: true, at: 6 + i * 0.22, what: 'Hurdle hop', vals: v }; });
  }
  function runsIn(p, d, r) {
    var s = p.data.drills[d.id], n = has(s.tt) ? 4 : has(s.top) ? 1 : 0; if (!n) return [];
    var lean = has(s.tt) ? fitted(n, s.tt, 0.8, 0, r) : [], step = has(s.stepL) ? fitted(n, p.data.session.step, 0.7, 0, r) : [], list = [], best = Math.floor(r() * n);
    for (var i = 0; i < n; i++) list.push({ foot: 'L', at: d.min * (i + 0.35 + r() * 0.3) / n, what: d.run[Math.floor(r() * d.run.length)], vals: { top_speed: !has(s.top) ? null : i === best ? s.top : round(s.top - 0.8 - r() * 3, 1), run_trunk: has(lean[i]) ? lean[i] : null, run_step: has(step[i]) ? step[i] : null } });
    return list;
  }
  function strikesIn(p, d, r) {
    var s = p.data.drills[d.id], n = d.id === 'D1' ? s.near - (s.lands || 0) : s.near; if (!has(s.sk) || !(n > 0)) return [];
    var bend = fitted(n, s.sk, 1.6, 0, r), lean = fitted(n, s.st, 1.2, 0, r), nL = Math.round(n * (s.strikeL || 0) / 100), list = [];
    for (var i = 0; i < n; i++) list.push({ foot: i < nL ? 'L' : 'R', at: d.id === 'D1' ? 12 + 16 * (i + r()) / n : d.min * (i + 0.3 + r() * 0.4) / n, what: d.strike[Math.floor(r() * d.strike.length)], vals: { str_knee: bend[i], str_trunk: lean[i] } });
    return list;
  }
  /* ---- Where a cut happened, in metres on a 105 x 68 pitch, attacking to the right -----------------
     The workbook has no positions, so like the single reps they are simulated: the drill sets the area it was played in,
     the action how far up the pitch, the player's position the side. Own random numbers, so nothing else moves. */
  var AREA = { D1: [54, 8, 49, 52], D2: [22.5, 11.5, 60, 45], D3: [15, 6.5, 75, 55], D4: [66, 8, 38, 52] };            // x, y, length, width
  var UP = { 'Beating the first defender': 0.62, 'Checking back to receive': 0.3, 'Support run in the 3v2': 0.5 };       // share of the half-pitch
  var SHIFT = { 'Recovery run': -0.12, 'Tracking a runner': -0.08, 'Build-up support': -0.05, 'Counterattack run': 0.18, 'Counterpress': 0.1, 'Losing a marker': 0.05, 'Pressing the ball carrier': 0.1 };
  function depthOf(p) { return /^Centre-back/.test(p.pos) ? 0.22 : /-back/.test(p.pos) ? 0.36 : /^Defensive/.test(p.pos) ? 0.4 : /midfield/.test(p.pos) ? 0.52 : /winger/.test(p.pos) ? 0.66 : 0.74; }
  function sideOf(p) { return /^Left/.test(p.pos) ? 0.14 : /^Right/.test(p.pos) ? 0.86 : 0.5; }                             // attacking right, the left side is at the top
  function inside(v) { return clamp(v < 0.04 ? 0.08 - v : v > 0.96 ? 1.92 - v : v, 0.04, 0.96); }                          // past the edge comes back in, so dots never line up on it
  function placeOf(p, d, e, r) {
    var a = AREA[d.id], s = r() < 0.5 ? -1 : 1, g = function (sd) { return gauss(r) * sd; };
    if (d.id === 'D4') {                                                                    // runs on to a cross: near post, far post, or the edge of the six-yard box
      var post = e.what === 'Near-post run' ? [98, 34 + s * 5] : e.what === 'Cut-back run' ? [91, 34 + s * 3] : [97, 34 - s * 9];
      return { x: clamp(post[0] + g(2.6), 84, 103.5), y: clamp(post[1] + g(3), 16, 52) };
    }
    var u = has(UP[e.what]) ? UP[e.what] + g(0.12) : depthOf(p) + (SHIFT[e.what] || 0) * 1.3 + g(0.15), v = (d.id === 'D1' ? 0.5 + (sideOf(p) - 0.5) * 0.7 : sideOf(p)) + g(sideOf(p) === 0.5 ? 0.17 : 0.13);
    return { x: a[0] + a[2] * inside(u), y: a[1] + a[3] * inside(v) };
  }
  /* which way the player was running before the cut, in degrees (0 = attacking, clockwise): also simulated, from the action.
     Turned on in steps when the arrow drawn from it would leave the pitch */
  function facing(e, r) {
    var h = (/^(Recovery|Tracking|Checking)/.test(e.what) ? 180 : 0) + (r() - 0.5) * 110, k;
    function off(a) { var p = function (g, m) { var t = g * Math.PI / 180, x = e.x + m * Math.cos(t), y = e.y + m * Math.sin(t); return x < 0.5 || x > 104.5 || y < 0.5 || y > 67.5; }; return p(a + 180, 4.2) || p(a + (e.dir === 'L' ? -1 : 1) * e.angle, 5.8); }
    for (k = 0; k < 12 && off(h); k++) h += 30;
    return h;
  }
  var MAKE = { cut: cutsIn, decel: stopsIn, landing: landingsIn, running: runsIn, strike: strikesIn };
  function eventsOf(p, area) {
    var k = p.id + '|' + area; if (EVENTS[k]) return EVENTS[k];
    var list = [], word = areas[area].event; word = word.charAt(0).toUpperCase() + word.slice(1);
    drillsOf(p).forEach(function (d) { var place = rng(k + d.id + '|place'), face = rng(k + d.id + '|face'); MAKE[area](p, d, rng(k + d.id)).forEach(function (e) { e.drill = d; if (area === 'cut') { Object.assign(e, placeOf(p, d, e, place)); e.face = facing(e, face); if (e.pin && has(e.pin.x)) Object.assign(e, { x: e.pin.x, y: e.pin.y, face: e.pin.face }); } list.push(e); }); });
    var angles = measures[area].filter(function (d) { return d.unit === '°'; });
    list.forEach(function (e, i) {
      e.i = i; e.time = clock(e.at); e.label = word + ' ' + (i + 1); e.full = e.label + ' · ' + e.drill.name; e.star = !!(e.pin && e.pin.star);
      e.measured = angles.some(function (d) { return has(e.vals[d.key]); });             // close enough to the camera for joint angles
    });
    return (EVENTS[k] = list);
  }
  function measuredOf(p, area) { return eventsOf(p, area).filter(function (e) { return e.measured; }); }
  function top(list, key) { var R = list.filter(function (e) { return has(e.vals[key]); }); return R.length ? R.reduce(function (m, e) { return e.vals[key] > m.vals[key] ? e : m; }) : null; }

  /* ---- A measure for one player: today, by leg, by drill, and against the player's normal -------- */
  var CACHE = {};
  function drillValue(p, d, did, leg) {                                              // the sheet's number for one drill
    var s = p.data.drills[did]; if (!s) return null;
    if (d.key === 'run_step') return has(s.stepL) ? round((s.stepL - s.stepR) * 100, 0) : null;
    var v = s[d.d + (d.sided ? leg : '')]; return has(v) ? v : null;
  }
  function todayValue(p, d, leg) {
    var s = p.data.session, k = d.w && d.w + (d.sided ? leg : '');
    if (k && has(s[k])) return s[k];
    if (d.key === 'top_speed') return movement(p).topSpeed; if (d.key === 'dec_peak') return movement(p).maxDecel;
    if (d.key === 'cut_in') return movement(p).cin; if (d.key === 'cut_out') return movement(p).cout;
    var R = drillsOf(p).map(function (x) { return { v: drillValue(p, d, x.id, leg), n: p.data.drills[x.id].near || 1 }; }).filter(function (x) { return has(x.v); });   // no session column: weight the drills by reps measured
    return R.length ? round(sum(R.map(function (x) { return x.v * x.n; })) / sum(R.map(function (x) { return x.n; })), d.dp) : null;
  }
  function band(n) { return has(n) ? [Math.max(0, n - NOISE), n + NOISE] : null; }              // exact: a rep is judged by the same 8 degrees as every average. Rounded only where it is written
  function profile(p, area) {
    var k = p.id + '|' + area; if (CACHE[k]) return CACHE[k];
    var ev = eventsOf(p, area);
    var rows = measures[area].map(function (d) {
      var ang = d.unit === '°', nk = function (leg) { return ang && d.w ? normalOf(p, d.w + (d.sided ? leg : '')) : null; };
      var row = { def: d, events: ev.map(function (e) { return e.vals[d.key]; }) };
      if (d.sided) { row.L = todayValue(p, d, 'L'); row.R = todayValue(p, d, 'R'); row.normL = nk('L'); row.normR = nk('R'); row.current = has(row.L) && has(row.R) ? round((row.L + row.R) / 2, d.dp) : has(row.L) ? row.L : row.R; row.gap = has(row.L) && has(row.R) ? row.L - row.R : null; }
      else { row.current = todayValue(p, d); row.norm = nk(''); }
      var off = function (v, n) { return has(v) && has(n) ? v - n : null; }, oL = d.sided ? off(row.L, row.normL) : off(row.current, row.norm), oR = d.sided ? off(row.R, row.normR) : null;
      row.leg = d.leg || (d.sided ? (Math.abs(oR || 0) > Math.abs(oL || 0) || !has(row.L) ? 'R' : 'L') : null);   // the leg furthest from normal leads
      row.off = d.sided && row.leg === 'R' ? oR : oL;
      row.level = has(row.off) && Math.abs(row.off) >= NOISE ? 'outside' : 'normal'; row.flag = row.level === 'outside' ? row : null;
      row.valueFor = function (leg) { return d.sided ? row[leg] : row.current; };
      row.normalFor = function (leg) { return d.sided ? row['norm' + leg] : row.norm; };
      row.rangeFor = function (leg) { return ang ? band(row.normalFor(leg)) : null; };
      row.by = drillsOf(p).map(function (dr) { return d.sided ? { drill: dr, L: drillValue(p, d, dr.id, 'L'), R: drillValue(p, d, dr.id, 'R') } : { drill: dr, v: drillValue(p, d, dr.id) }; });
      return row;
    });
    rows.meta = ev;
    return (CACHE[k] = rows);
  }
  function rowOf(p, key) { return profile(p, DEF[key].area).filter(function (r) { return r.def.key === key; })[0]; }

  /* ---- The players of the same kind today ------------------------------------------------------ */
  function groupOf(p, area, key, leg) {
    return players.filter(function (x) { return x.role === p.role; }).map(function (x) { return { p: x, v: rowOf(x, key).valueFor(leg || 'L') }; }).filter(function (o) { return has(o.v); }).sort(function (a, b) { return b.v - a.v; });
  }
  function squadMedian(f) { return median(players.map(f)); }

  return {
    NOISE: NOISE, session: session, sessions: sessions, drills: drills, DRILL: DRILL, drillsOf: drillsOf, areas: areas, roles: roles, players: players, measures: measures, DEF: DEF, CAM: CAM, TRACK: TRACK, exercises: SHEET.exercises, rtp: SHEET.rtp,
    RANK: { outside: 3, rtp: 2, better: 1, normal: 0 }, byId: byId, kindOf: kindOf, KIND_LABEL: KIND_LABEL, weeksOf: weeksOf, normalOf: normalOf, nowOf: nowOf, changesOf: changesOf, statusOf: statusOf,
    movement: movement, eventsOf: eventsOf, measuredOf: measuredOf, profile: profile, rowOf: rowOf, drillValue: drillValue, groupOf: groupOf, squadMedian: squadMedian, mean: mean, median: median, sum: sum, round: round, top: top, has: has
  };
})();
