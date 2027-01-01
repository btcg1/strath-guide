/* Northbound offline copy. Fresh files win when there is signal. The saved copy is used when there is not. */
/* Photos and fonts stay in their own store, so a new release does not delete what was saved for offline use.
   A replaced picture needs a new file name, or a new number here. */
var K = 'northbound-photos-1';
var V = 'northbound-31', CORE = ['./', 'index.html', 'css/app.css', 'fonts/overpass.woff2', 'js/model.js', 'js/engine.js', 'js/extras.js', 'js/onroad.js', 'js/split.js', 'js/tripline.js', 'js/stamps.js', 'js/decide.js', 'js/dishes.js', 'js/scenes.js', 'js/spots.js', 'js/shops.js', 'js/food.js', 'js/motion.js', 'manifest.webmanifest', 'manifest-friends.webmanifest', 'photos/icon/icon-192.png', 'js/app.js', 'data/research.js', 'data/drive-geo.js', 'data/coast.js', 'vendor/leaflet/leaflet.js', 'vendor/leaflet/leaflet.css', 'favicon.svg'];
self.addEventListener('install', function (e) { e.waitUntil(caches.open(V).then(function (c) { return c.addAll(CORE.map(function (u) { return new Request(u, { cache: 'reload' }); })); }).then(function () { return self.skipWaiting(); })); });
function keep(name) {
  return caches.open(name).then(function (o) { return caches.open(K).then(function (k) { return o.keys().then(function (q) {
    return Promise.all(q.filter(function (r) { return /\/photos\/|^https:\/\/fonts\./.test(r.url); }).map(function (r) { return k.match(r).then(function (m) { return m || o.match(r).then(function (x) { return x && k.put(r, x); }); }); }));
  }); }); }).catch(function () { /* the next visit loads them again */ });
}
self.addEventListener('activate', function (e) { e.waitUntil(caches.keys().then(function (k) { return Promise.all(k.filter(function (n) { return n.indexOf('northbound-') === 0 && n !== V && n !== K; }).map(function (n) { return (n.indexOf('northbound-photos') === 0 ? Promise.resolve() : keep(n)).then(function () { return caches.delete(n); }); })); }).then(function () { return self.clients.claim(); })); });
function put(req, res, to) { if (res && res.ok) { var copy = res.clone(); caches.open(to || V).then(function (c) { c.put(req.mode === 'navigate' ? 'index.html' : req, copy); }); } return res; }
self.addEventListener('fetch', function (e) {
  var r = e.request, u = new URL(r.url), scope = new URL(self.registration.scope);
  if (r.method !== 'GET') return;
  if (/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)) { e.respondWith(caches.match(r).then(function (m) { return m || fetch(r).then(function (s) { if (s.ok) { var c2 = s.clone(); caches.open(K).then(function (c) { c.put(r, c2); }); } return s; }); })); return; }
  if (u.origin !== scope.origin || u.pathname.indexOf(scope.pathname) !== 0) return;
  if (/\/photos\//.test(u.pathname)) {
    /* A large picture that is not saved and does not arrive in 4 seconds gives way to its small copy. */
    e.respondWith(caches.match(r, { ignoreSearch: true }).then(function (m) {
      if (m) return m;
      var net = fetch(r).then(function (s) { return put(r, s, K); });
      if (u.pathname.indexOf('/photos/hero/') < 0) return net;
      return caches.match(r.url.replace('/photos/hero/', '/photos/card/'), { ignoreSearch: true }).then(function (small) {
        if (!small) return net;
        return Promise.race([net.catch(function () { return small; }), new Promise(function (ok) { setTimeout(function () { ok(small); }, 4000); })]);
      });
    }));
    return;
  }
  e.respondWith(new Promise(function (ok, no) {
    var done = false, saved = function () { return caches.match(r.mode === 'navigate' ? 'index.html' : r, { ignoreSearch: true }).then(function (m) { return m; }); };
    var t = setTimeout(function () { saved().then(function (m) { if (m && !done) { done = true; ok(m); } }); }, 4000);
    fetch(r).then(function (s) { clearTimeout(t); put(r, s); if (!done) { done = true; ok(s); } }, function (err) { clearTimeout(t); saved().then(function (m) { if (!done) { done = true; if (m) ok(m); else no(err); } }); });
  }));
});
self.addEventListener('message', function (e) {
  if (!e.data || e.data.type !== 'save') return;
  var got = e.data.urls || [], L = got.filter(function (u) { return /^photos\/[\w./()%-]+$/.test(u); }), all = got.length, n = 0, done = 0, full = false;
  function tell(t) { if (e.source) e.source.postMessage({ type: t, n: n, done: done, all: all, full: full }); }
  /* A photo that stalls for 20 seconds is given up, so the count always ends. */
  function load(c, u) {
    var stop = new AbortController(), t = setTimeout(function () { stop.abort(); }, 20000);
    return fetch(u, { signal: stop.signal }).then(function (s) { if (!s.ok) throw new Error('missing'); return c.put(u, s); }).then(function () { clearTimeout(t); }, function (err) { clearTimeout(t); throw err; });
  }
  e.waitUntil(caches.open(K).then(function (c) {
    function next() {
      var u = L.shift(); if (!u || full) return Promise.resolve();
      return c.match(u).then(function (m) { return m || load(c, u); }).then(function () { n++; }, function (err) { if (err && err.name === 'QuotaExceededError') full = true; }).then(function () { done++; if (done % 10 === 0) tell('saving'); return next(); });
    }
    return Promise.all([next(), next(), next(), next(), next(), next()]);
  }).then(function () { tell('saved'); }, function () { tell('saved'); }));
});
