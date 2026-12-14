/* ============================================================================
   Lets the design-system clip player run over pictures
   ----------------------------------------------------------------------------
   The player (play, time, blue bar, moment marks and chips, speed, full screen) only needs the media API of a
   <video>. drive() gives an empty <video> that API over a clock, so the same player works on stills today and on
   real video later by setting video.src.

   BioVideo.drive(video, seconds, onFrame)   onFrame(t) on every step, also after a seek
   BioVideo.html({ set, len, alt })          a player over one or more pictures, shared out over len seconds
   BioVideo.mount(scope)                     starts every .clip-player[data-set] in scope
   ============================================================================ */
window.BioVideo = (function () {
  function drive(v, duration, onFrame) {
    var t = 0, paused = true, rate = 1, last = 0, raf = 0;
    function fire(n) { v.dispatchEvent(new Event(n)); }
    function tick(now) {
      if (paused) return;
      if (!v.isConnected) { paused = true; return; }
      t = Math.min(duration, t + Math.max(0, now - last) / 1000 * rate); last = now;
      onFrame(t); fire('timeupdate');
      if (t >= duration) { paused = true; fire('pause'); fire('ended'); return; }
      raf = requestAnimationFrame(tick);
    }
    Object.defineProperties(v, {
      currentTime: { configurable: true, get: function () { return t; }, set: function (x) { t = Math.max(0, Math.min(duration, x)); onFrame(t); fire('timeupdate'); } },
      duration: { configurable: true, get: function () { return duration; } },
      paused: { configurable: true, get: function () { return paused; } },
      ended: { configurable: true, get: function () { return paused && t >= duration; } },
      readyState: { configurable: true, get: function () { return 4; } },
      playbackRate: { configurable: true, get: function () { return rate; }, set: function (r) { rate = r; } },
      play: { configurable: true, value: function () { if (t >= duration) t = 0; paused = false; last = performance.now(); fire('play'); raf = requestAnimationFrame(tick); return Promise.resolve(); } },
      pause: { configurable: true, value: function () { if (paused) return; paused = true; cancelAnimationFrame(raf); fire('pause'); } }
    });
    onFrame(0);
  }
  function html(o) {
    return '<div class="clip-player" data-set="' + o.set.join(' ') + '" data-len="' + o.len + '"><div class="cp-stage"><video muted playsinline aria-label="' + o.alt + '"></video><img class="sv-img" src="' + o.set[0] + '" alt=""></div></div>';
  }
  function mount(scope) {
    var calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    [].forEach.call(scope.querySelectorAll('.clip-player[data-set]'), function (el) {
      var set = el.dataset.set.split(' '), len = +el.dataset.len, img = el.querySelector('.sv-img'), at = 0;
      set.slice(1).forEach(function (s) { new Image().src = s; });                                        // ready before they are needed
      drive(el.querySelector('video'), len, function (t) {
        var x = Math.min(set.length - 1e-6, t / len * set.length), i = Math.floor(x);
        if (i !== at) { at = i; img.src = set[i]; }
        if (!calm) img.style.transform = 'scale(' + (1 + 0.05 * (x - i)).toFixed(4) + ')';                  // a slow push in, so it reads as running
      });
      window.MeridianClipPlayer.init(el);
    });
  }
  return { drive: drive, html: html, mount: mount };
})();
