/* ============================================================================
   Who needs a look · one status and one headline per player, the same on every page.
   BioAttention.of(p) → { p, status, sec, lead, drill, more } · .what(x) → HTML · .mark(status)
   ============================================================================ */
window.BioAttention = (function () {
  var B = window.BIO, U = window.BioUI, Fd = window.BioFindings, cache = {};
  function of(p) {
    if (cache[p.id]) return cache[p.id];
    var secs = Fd.forPlayer(p).filter(function (s) { return s.group === 'biomech' && s.level !== 'normal'; }).sort(function (a, b) { return B.RANK[b.level] - B.RANK[a.level]; });
    var s = secs[0] || null, kinds = secs.map(function (x) { return x.lead.def.key; }).filter(function (k, i, a) { return a.indexOf(k) === i; });
    return (cache[p.id] = { p: p, status: s ? s.level : 'normal', sec: s, lead: s ? s.lead : null, drill: s ? B.eventsOf(p, s.clip.area)[s.clip.i].drill : null, more: Math.max(0, kinds.length - 1) });
  }
  function what(x) {
    if (!x.lead) return '';
    var r = x.lead, d = r.def, v = function (n) { return U.val(n, d.unit, d.dp); }, name = B.areas[d.area].label + ', ' + d.label.toLowerCase();
    return r.why === 'late' ? name + ': <b>' + v(r.first) + ' → ' + v(r.late) + '</b>' : name + ': <b>L ' + v(r.L) + ' · R ' + v(r.R) + '</b>';
  }
  return { of: of, what: what, mark: function (s, short) { return U.tag(s, { short: short }); } };
})();
