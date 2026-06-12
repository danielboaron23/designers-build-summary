/* ===== Workshop shell bridge =====
 * Injected into every section deck (deck-stage course decks load this via
 * <script src>; the conference opening keeps an inline copy in sync via
 * d2c-conference/build-workshop-opening.py).
 *
 * Talks to the parent workshop.html shell via postMessage:
 *   → ws-pos    {engine,cur,total}   position report
 *   → ws-cross  {dir}                user hit first/last slide; shell moves section ±1
 *   ← ws-cmd    {cmd:'report'|'focus'|'next'|'prev'|'goto', index?}
 *
 * Engine-agnostic: reads the DOM, so it works for both deck-stage
 * (data-deck-active on <section> children) and the conference deck
 * (.slide.active + .nav-dot buttons). Both use ArrowRight = next.
 */
(function () {
  function ds() { return document.querySelector('deck-stage'); }

  function info() {
    var d = ds();
    if (d) {
      var secs = Array.prototype.slice.call(d.children)
        .filter(function (s) { return s.tagName === 'SECTION'; });
      var cur = secs.findIndex(function (s) { return s.hasAttribute('data-deck-active'); });
      return { engine: 'deck', cur: cur, total: secs.length };
    }
    var sl = Array.prototype.slice.call(document.querySelectorAll('.slide'));
    var cur2 = sl.findIndex(function (s) { return s.classList.contains('active'); });
    return { engine: 'v4', cur: cur2, total: sl.length };
  }

  var NEXT = { ArrowRight: 1, ArrowDown: 1, PageDown: 1, ' ': 1, Spacebar: 1, Enter: 1 };
  var PREV = { ArrowLeft: 1, ArrowUp: 1, PageUp: 1 };

  function labels() {
    var d = ds();
    if (d) {
      return Array.prototype.slice.call(d.children)
        .filter(function (s) { return s.tagName === 'SECTION'; })
        .map(function (s) { return s.getAttribute('data-label') || ''; });
    }
    return Array.prototype.slice.call(document.querySelectorAll('.slide'))
      .map(function (s) { return s.getAttribute('data-slide') || ''; });
  }

  function report() {
    var i = info();
    try {
      parent.postMessage({ type: 'ws-pos', engine: i.engine, cur: i.cur, total: i.total, labels: labels() }, '*');
    } catch (e) {}
  }

  function advance(dir) {
    var d = ds();
    if (d) { if (dir === 'next') d.next(); else d.prev(); }
    else { var b = document.getElementById(dir === 'next' ? 'next-btn' : 'prev-btn'); if (b) b.click(); }
    setTimeout(report, 60);
  }

  function goTo(index) {
    var d = ds();
    if (d) { if (typeof d.goTo === 'function') d.goTo(index); }
    else {
      var dots = document.querySelectorAll('.nav-dot');
      if (dots && dots[index]) dots[index].click();
    }
    setTimeout(report, 60);
  }

  window.addEventListener('keydown', function (e) {
    // global shell shortcuts — forward to the parent regardless of iframe focus
    if ((e.metaKey || e.ctrlKey) && (e.key === 'k' || e.key === 'K')) {
      e.preventDefault(); e.stopImmediatePropagation();
      try { parent.postMessage({ type: 'ws-hotkey', key: 'toc' }, '*'); } catch (_) {}
      return;
    }
    if (e.key === 'm' || e.key === 'M') {
      e.preventDefault(); e.stopImmediatePropagation();
      try { parent.postMessage({ type: 'ws-hotkey', key: 'toc' }, '*'); } catch (_) {}
      return;
    }
    var i = info();
    if (i.cur < 0) { return; }
    if (NEXT[e.key] && i.cur === i.total - 1) {
      e.preventDefault(); e.stopImmediatePropagation();
      try { parent.postMessage({ type: 'ws-cross', dir: 'next' }, '*'); } catch (_) {}
      return;
    }
    if (PREV[e.key] && i.cur === 0) {
      e.preventDefault(); e.stopImmediatePropagation();
      try { parent.postMessage({ type: 'ws-cross', dir: 'prev' }, '*'); } catch (_) {}
      return;
    }
    setTimeout(report, 40);
  }, true);

  window.addEventListener('message', function (ev) {
    var m = ev.data || {};
    if (!m || m.type !== 'ws-cmd') { return; }
    if (m.cmd === 'report') { report(); }
    else if (m.cmd === 'focus') { try { window.focus(); } catch (e) {} }
    else if (m.cmd === 'next' || m.cmd === 'prev') { advance(m.cmd); }
    else if (m.cmd === 'goto') { goTo(m.index | 0); }
  });

  window.addEventListener('load', function () {
    try { window.focus(); } catch (e) {}
    setTimeout(report, 150);
  });
  setTimeout(report, 300);
})();
