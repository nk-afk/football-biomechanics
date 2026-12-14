/* ============================================================================
   The rep, large · the main picture on the Biomechanics tab
   ----------------------------------------------------------------------------
   A close-up of the moment a measure is taken, with the body lines and that measure drawn on it (posed.js).
   Side-on and Front-on where the movement is seen from both (a cut); "Show angles" takes the drawing off.

   var hero = BioReplay.create(hostEl, { pl, area, i, key, onChange, onMoment })
     hero.load({ area, i, key })   another rep or movement
     hero.select(key)              another measure: goes to its moment and its view
     hero.seekMoment(moment)       another moment of the same rep
     hero.go(i)                    another rep, same measure
     hero.state · hero.rows() · hero.row(key) · hero.levelOf(row) · hero.momentOf(key) · hero.phases() · hero.momentSec(moment)
   ============================================================================ */
window.BioReplay = (function () {
  var B = window.BIO, T = window.BioMoments, U = window.BioUI;

  function create(host, ctx) {
    var st = { pl: ctx.pl, area: null, i: 0, key: null, view: 'side', moment: null, marks: true }, rows = [], byKey = {};
    host.innerHTML = '<div class="replay-bar"><div class="segment rp-views"></div><label class="switch rp-marks"><input type="checkbox" class="rp-marks-sw" checked><span class="track"></span>Show angles</label></div><div class="still rp-pic"></div>';
    var seg = host.querySelector('.rp-views'), pic = host.querySelector('.rp-pic'), VIEW = { side: 'Side-on', front: 'Front-on' };

    function n() { return rows.length ? rows[0].events.length : 0; }
    function levelOf(r, i) { i = i === undefined ? st.i : i; return r.def.unit === '°' && U.outside(r.events[i], r.rangeFor(rows.meta[i].foot)) ? 'outside' : 'normal'; }   // speeds follow the drill: only movement is judged
    function momentOf(key) { return T.of(st.area, key); }
    function valued(r) { return B.has(r.events[st.i]); }
    function data() {
      rows = B.profile(st.pl, st.area); byKey = {};
      rows.forEach(function (r) { byKey[r.def.key] = r; });
      if (!byKey[st.key]) st.key = (rows.filter(function (r) { return r.flag; })[0] || rows.filter(function (r) { return r.def.head; })[0] || rows[0]).def.key;
      st.i = Math.max(0, Math.min(n() - 1, st.i | 0));
    }
    function aim(key) { st.key = key; st.moment = momentOf(key).key; st.view = T.viewFor(st.area, key); }          // the moment and the view a measure is read from
    function draw() {
      var V = T.actions[st.area].views, e = rows.meta[st.i], r = byKey[st.key], at = momentOf(st.key).key === st.moment, two = V.length > 1;
      seg.hidden = !two;
      seg.innerHTML = two ? V.map(function (v) { var on = at && v === st.view; return '<button class="tab' + (on ? ' active' : '') + '" type="button" data-view="' + v + '" aria-pressed="' + on + '">' + VIEW[v] + '</button>'; }).join('') : '';
      pic.innerHTML = window.BioPosed.svg({ area: st.area, e: e, moment: st.moment, view: st.view, key: at && valued(r) ? st.key : null, text: at && valued(r) ? U.read(r.def, r.events[st.i]) : '', lead: st.key, crop: 'wide', marks: st.marks }) +
        '<span class="rp-tag on-video">' + e.drill.name + ' · ' + T.one(st.area, st.moment).label.toLowerCase() + '</span>';
    }
    function show() { draw(); if (ctx.onChange) ctx.onChange(st); if (ctx.onMoment) ctx.onMoment(T.one(st.area, st.moment)); }

    /* Side-on and Front-on each show a measure that is read from there: the knee bend from the side, the knee inward from the front */
    seg.addEventListener('click', function (ev) {
      var b = ev.target.closest('[data-view]'); if (!b) return; var v = b.dataset.view;
      if (T.viewFor(st.area, st.key) !== v || byKey[st.key].def.unit !== '°') { var r = rows.filter(function (x) { return x.def.unit === '°' && T.viewFor(st.area, x.def.key) === v; }).sort(function (a, c) { return valued(c) - valued(a); })[0]; if (r) st.key = r.def.key; }
      aim(st.key); show();
    });
    host.querySelector('.rp-marks-sw').addEventListener('change', function (ev) { st.marks = ev.target.checked; draw(); });

    var api = {
      state: st,
      rows: function () { return rows; },
      row: function (key) { return byKey[key || st.key]; },
      count: n, levelOf: levelOf, momentOf: momentOf,
      load: function (o) { if (o.area) st.area = o.area; if (o.key) st.key = o.key; if (o.i !== undefined && o.i !== null) st.i = +o.i; data(); aim(st.key); show(); },
      select: function (key) { aim(key); show(); },
      go: function (i) { st.i = Math.max(0, Math.min(n() - 1, i)); show(); },
      phases: function () { return T.actions[st.area].moments; },
      momentSec: function (m) { return T.sec(st.area, m); },
      seekMoment: function (m) {
        var here = rows.filter(function (r) { return r.def.unit === '°' && valued(r) && momentOf(r.def.key).key === m; })[0];
        if (momentOf(st.key).key === m) aim(st.key); else if (here) aim(here.def.key); else st.moment = m;
        show();
      }
    };
    api.load({ area: ctx.area, i: ctx.i, key: ctx.key });
    return api;
  }
  return { create: create };
})();
