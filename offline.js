/* Mishkat offline helper (page side). Loads sw.js, which keeps copies of the site's files.
   Exhibition screen (kiosk): saves the whole site once, so it keeps working with no internet.
   Phones: save only what they open, plus a head start on a game the visitor is about to open: OfflineHelp.warm('race/'). */
(function () {
  var ok = 'serviceWorker' in navigator && /^https?:$/.test(location.protocol) && !/[?&]test\b/.test(location.search);
  var kiosk = !!(document.currentScript && document.currentScript.hasAttribute('data-kiosk')) ||
    location.hash === '#kiosk' || /[?&]kiosk\b/.test(location.search);
  var url = (document.currentScript && document.currentScript.getAttribute('data-sw')) || 'sw.js';
  var warmed = {}, reg = null, badge = null, hide = 0;
  var ar = function () { return (document.documentElement.lang || 'ar').slice(0, 2) !== 'en'; };
  function post(m) { var w = reg && (reg.active || reg.waiting || reg.installing); if (w) w.postMessage(m); }
  function show(txt, done) {
    if (!badge) {
      badge = document.createElement('div');
      badge.setAttribute('role', 'status');
      badge.style.cssText = 'position:fixed;z-index:2147483647;bottom:10px;inset-inline-end:12px;padding:6px 12px;border-radius:10px;background:rgba(3,9,24,.78);color:#fff;font:600 13px/1.3 inherit;font-family:inherit;pointer-events:none;transition:opacity .4s';
      document.body.appendChild(badge);
    }
    badge.textContent = txt; badge.style.opacity = '1';
    clearTimeout(hide); if (done) hide = setTimeout(function () { badge.style.opacity = '0'; }, 6000);
  }
  window.OfflineHelp = {
    kiosk: kiosk,
    warm: function (part) { if (!ok || kiosk || !part || warmed[part]) return; warmed[part] = 1; post({ t: 'warm', only: part }); },
    status: function () { post({ t: 'status' }); }
  };
  if (!ok) return;
  navigator.serviceWorker.addEventListener('message', function (e) {
    var d = e.data || {};
    if (d.t === 'offline-progress' && kiosk && d.total) {
      var p = Math.round(d.have / d.total * 100);
      window.__offline = { have: d.have, total: d.total, ready: d.have >= d.total };
      show(p >= 100 ? (ar() ? 'جاهز للعمل دون إنترنت' : 'Ready to work offline') : (ar() ? 'حفظ للعمل دون إنترنت ' : 'Saving for offline use ') + p + '%', p >= 100);
    }
    if (d.t === 'offline-status') window.__offline = { have: d.have, total: d.total, ready: d.total > 0 && d.have >= d.total, busy: d.busy };
  });
  addEventListener('load', function () {
    navigator.serviceWorker.register(url).then(function (r) {
      reg = r;
      return navigator.serviceWorker.ready;
    }).then(function (r) {
      reg = r;
      // the exhibition screen saves everything after the page has settled; already saved files are skipped
      if (kiosk) setTimeout(function () { post({ t: 'kiosk' }); }, 8000);
      for (var k in warmed) post({ t: 'warm', only: k });
    }).catch(function () {});
  });
})();
