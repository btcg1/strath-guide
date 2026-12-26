/* Northbound offline copy. Fresh files win when there is signal. The saved copy is used when there is not. */
var V = 'northbound-19', CORE = ['./', 'index.html', 'css/app.css', 'fonts/overpass.woff2', 'js/model.js', 'js/engine.js', 'js/extras.js', 'js/onroad.js', 'js/split.js', 'js/tripline.js', 'js/stamps.js', 'js/decide.js', 'js/dishes.js', 'js/scenes.js', 'js/spots.js', 'js/shops.js', 'js/food.js', 'js/motion.js', 'manifest.webmanifest', 'manifest-friends.webmanifest', 'photos/icon/icon-192.png', 'js/app.js', 'data/research.js', 'data/drive-geo.js', 'data/coast.js', 'vendor/leaflet/leaflet.js', 'vendor/leaflet/leaflet.css', 'favicon.svg'];
self.addEventListener('install', function (e) { e.waitUntil(caches.open(V).then(function (c) { return c.addAll(CORE); }).then(function () { return self.skipWaiting(); })); });
self.addEventListener('activate', function (e) { e.waitUntil(caches.keys().then(function (k) { return Promise.all(k.filter(function (n) { return n.indexOf('northbound-') === 0 && n !== V; }).map(function (n) { return caches.delete(n); })); }).then(function () { return self.clients.claim(); })); });
function put(req, res) { if (res && res.ok) { var copy = res.clone(); caches.open(V).then(function (c) { c.put(req.mode === 'navigate' ? 'index.html' : req, copy); }); } return res; }
self.addEventListener('fetch', function (e) {
  var r = e.request, u = new URL(r.url), scope = new URL(self.registration.scope);
  if (r.method !== 'GET') return;
  if (/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)) { e.respondWith(caches.match(r).then(function (m) { return m || fetch(r).then(function (s) { if (s.ok) { var c2 = s.clone(); caches.open(V).then(function (c) { c.put(r, c2); }); } return s; }); })); return; }
  if (u.origin !== scope.origin || u.pathname.indexOf(scope.pathname) !== 0) return;
  if (/\/photos\//.test(u.pathname)) { e.respondWith(caches.match(r, { ignoreSearch: true }).then(function (m) { return m || fetch(r).then(function (s) { return put(r, s); }); })); return; }
  e.respondWith(new Promise(function (ok, no) {
    var done = false, saved = function () { return caches.match(r, { ignoreSearch: true }).then(function (m) { return m || (r.mode === 'navigate' ? caches.match('index.html') : undefined); }); };
    var t = setTimeout(function () { saved().then(function (m) { if (m && !done) { done = true; ok(m); } }); }, 4000);
    fetch(r).then(function (s) { clearTimeout(t); put(r, s); if (!done) { done = true; ok(s); } }, function (err) { clearTimeout(t); saved().then(function (m) { if (!done) { done = true; if (m) ok(m); else no(err); } }); });
  }));
});
self.addEventListener('message', function (e) {
  if (!e.data || e.data.type !== 'save') return;
  var L = (e.data.urls || []).filter(function (u) { return /^photos\/[\w./()%-]+$/.test(u); }), n = 0;
  e.waitUntil(caches.open(V).then(function (c) { return L.reduce(function (p, u) { return p.then(function () { return c.match(u).then(function (m) { return m || c.add(u); }).then(function () { n++; }, function () { /* skip a missing photo */ }); }); }, Promise.resolve()); }).then(function () { return e.source.postMessage({ type: 'saved', n: n }); }));
});
