/* ============================================================================
   Who needs a look · one status and one headline per player, the same on every page.
   The status is the player's own normal against this week (BIO.changesOf), gym and pitch together.
   BioAttention.of(p) → { p, status, lead, more, open, at } · .what(x) → HTML · .mark(status)
   ============================================================================ */
window.BioAttention = (function () {
  var B = window.BIO, U = window.BioUI, cache = {};
  function of(p) {
    if (cache[p.id]) return cache[p.id];
    var ch = B.changesOf(p), st = B.statusOf(p);
    var lead = ch.filter(function (c) { return c.t.group === 'Biomechanics'; })[0] || (st === 'better' && ch.filter(function (c) { return c.t.where === 'Training'; })[0]) || ch[0] || null;      // what shows up on the pitch leads
    return (cache[p.id] = { p: p, status: st, lead: lead, more: Math.max(0, ch.length - 1), open: p.rtp ? 'return' : lead ? lead.t.open : null, at: !p.rtp && lead && lead.t.group === 'Movement' ? '#mvTurns' : '' });      // at: the part of that page the headline is about
  }
  function what(x) {
    var c = x.lead; if (!c) return '';
    return c.t.label + (c.side ? ', ' + U.legWord(c.side) : '') + ': <b>' + U.norm(c.normal, c.t.unit === '°' || c.t.unit === '%' ? c.t.unit : '', c.t.dp).trim() + ' → ' + U.val(c.now, c.t.unit, c.t.dp) + '</b>';
  }
  return { of: of, what: what, mark: function (s, o) { return U.tag(s, o); } };
})();
