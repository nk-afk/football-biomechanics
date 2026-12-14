/* ============================================================================
   Kinogram · NEW COMPONENT (.kino) — propose for the design system
   ----------------------------------------------------------------------------
   The key moments of the rep in the main picture, side by side: the player at each one with the body lines
   and ONE measure drawn on, and the measures taken there underneath. Picking a measure draws it on its
   picture and on the large one; selecting a picture opens that moment above.

   BioKino.render(el, hero)     draw for the hero's current rep
   BioKino.mark(el, momentKey)  highlight the moment the large picture is on
   ============================================================================ */
window.BioKino = (function () {
  var U = window.BioUI, B = window.BIO, hero = null, DRAWN = { inward: 1, bend: 1, trunk: 1 };
  function drawable(r) { return DRAWN[window.BioPosed.KIND[r.def.key]]; }

  function render(el, h) {
    hero = h; bind(el);
    var st = h.state, rows = h.rows(), meta = rows.meta[st.i] || {}, phases = h.phases();
    el.style.display = st.area === 'running' ? 'none' : '';                   // a sprint repeats the same step: the player has it all
    if (st.area === 'running') { el.innerHTML = ''; return; }
    el.innerHTML = '<div class="chart-head"><span class="eyebrow">Angles on the frames<span class="chart-unit">' + meta.full + ' · ' + phases.length + ' phases</span></span></div>' +
      '<div class="kino" style="--kino-n:' + phases.length + '">' + phases.map(function (m) {
        var here = rows.filter(function (r) { return h.momentOf(r.def.key).key === m.key && B.has(r.events[st.i]); }), can = here.filter(drawable);
        var on = can.filter(function (r) { return r.def.key === st.key; })[0] || can.filter(function (r) { return h.levelOf(r) === 'outside'; })[0] || can[0];
        return '<div class="kino-ph" data-ph="' + m.key + '"><button class="kino-hit" type="button" data-moment="' + m.key + '" aria-label="Go to ' + m.label.toLowerCase() + ' in the video"><span class="kino-img">' +
            window.BioPosed.svg({ area: st.area, e: meta, moment: m.key, view: on ? window.BioMoments.viewFor(st.area, on.def.key) : 'front', key: on ? on.def.key : null, text: on ? U.read(on.def, on.events[st.i]) : '', lead: st.key, crop: 'tile' }) + '</span></button>' +
          '<span class="kino-cap"><span class="kino-top"><span class="kino-name">' + m.label + '</span><span class="kino-t num">' + h.momentSec(m.key).toFixed(2) + ' s</span></span>' +
          (here.length ? '<ul class="kino-ms">' + here.map(function (r) {
            var d = r.def, pick = can.indexOf(r) > -1;
            return '<li class="kino-m' + (h.levelOf(r) === 'outside' ? ' outside' : '') + (on === r ? ' on' : '') + (pick ? ' pick' : '') + '"' + (pick ? ' role="button" tabindex="0" data-key="' + d.key + '" aria-pressed="' + (on === r) + '"' : '') + '>' +
              '<span class="kino-mn">' + (pick ? '<i class="kino-radio"></i>' : '') + d.label + '</span><span class="kino-mv">' + U.read(d, r.events[st.i]) + '</span></li>';
          }).join('') + '</ul>' : '<span class="kino-none">—</span>') + '</span></div>';
      }).join('') + '</div>';
  }
  /* picking a measure (bound once per element) */
  function bind(el) {
    if (el.dataset.kinoBound) return; el.dataset.kinoBound = '1';
    function pick(li) { var k = li.dataset.key; hero.select(k); var n = el.querySelector('[data-key="' + k + '"]'); if (n) n.focus({ preventScroll: true }); }
    el.addEventListener('click', function (e) { var li = e.target.closest('.kino-m[data-key]'); if (li) { e.stopPropagation(); pick(li); } });
    el.addEventListener('keydown', function (e) { var li = e.target.closest('.kino-m[data-key]'); if (li && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); pick(li); } });
  }
  function mark(el, key) { [].forEach.call(el.querySelectorAll('.kino-ph'), function (b) { b.classList.toggle('active', b.dataset.ph === key); }); }
  return { render: render, mark: mark };
})();
