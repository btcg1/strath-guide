// Build data/drive-geo.js: the road shape of every car hop the whole-drive map and the day maps can show, the footpath
// shape of every short walk, and the legs needed to price each optional stop as a detour.
// It runs every route choice (and both versions of each two-version day) through NB.drivePath and the day-map hop rule,
// asks a router once per hop (cached, about one request a second), simplifies the line and stores it.
// Cars: the public OSRM server. Walks: the FOSSGIS foot router (routing.openstreetmap.de), also OSRM on OpenStreetMap data.
// Usage, from strath-guide: node japan-road/tools/build_drive.js [path to northbound-council/research]
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const SITE = path.resolve(__dirname, '..');
const RESEARCH = path.resolve(process.argv[2] || path.join(SITE, '..', '..', 'northbound-council', 'research'));
const CACHE = path.join(RESEARCH, 'road', 'drive-osrm-cache.json');
const OUT = path.join(SITE, 'data', 'drive-geo.js');
const UA = 'NorthboundPlanner/1.0 (static trip planner build)';

// Station pins for the car pickup and return (OpenStreetMap Nominatim, 12 Dec 2026).
const PINS = {
  'Shiroishi-Zao': { name: 'Shiroishi-Zao Station', ja: '白石蔵王駅', lat: 37.99542, lng: 140.63317 },
  'Yonezawa': { name: 'Yonezawa Station', ja: '米沢駅', lat: 37.90958, lng: 140.12809 },
  'Shin-Aomori': { name: 'Shin-Aomori Station', ja: '新青森駅', lat: 40.82815, lng: 140.6935 },
  carReturn: 'Shin-Aomori'
};
const PIN_SRC = 'OpenStreetMap Nominatim, 12 Dec 2026';

function loadNB() {
  const ctx = { window: {}, console, Date, Math, JSON, Intl }; ctx.window.window = ctx.window; vm.createContext(ctx);
  for (const f of ['data/research.js', 'js/model.js', 'js/engine.js']) vm.runInContext(fs.readFileSync(path.join(SITE, f), 'utf8'), ctx);
  return ctx.window.NB;
}

function allHops(NB) {
  const M = NB.M, P = NB.P, stages = M.stages.filter(s => s.id !== 's5');
  let combos = [[]]; stages.forEach(s => { combos = combos.flatMap(c => s.options.map(o => c.concat([[s.id, o.id]]))); });
  const hops = new Map(), walks = new Map(), ferries = new Map(); let days = 0;
  const pt = p => ({ id: p.id, name: p.name, lat: p.lat, lng: p.lng });
  const put = (a, b) => { const d = NB.km(a.lat, a.lng, b.lat, b.lng); if (d < 0.05) return; const key = NB.driveKey(a, b), ms = d <= 0.8 ? [walks] : d <= 1.2 ? [walks, hops] : [hops]; ms.forEach(m => { if (!m.has(key) || m.get(key).lite) m.set(key, { a, b }); }); };
  const putCar = (a, b) => { const d = NB.km(a.lat, a.lng, b.lat, b.lng); if (d < 0.05) return; const key = NB.driveKey(a, b); if (!hops.has(key) || hops.get(key).lite) hops.set(key, { a, b }); };
  const putLite = (a, b) => { const key = NB.driveKey(a, b); if (!hops.has(key)) hops.set(key, { a, b, lite: true }); };
  const take = r => {
    const dp = {}; NB.drivePath(r, null, PINS).forEach(d => { days++; dp[d.date] = d; d.hops.forEach(h => { if (h.k === 'car') putCar(h.a, h.b); else if (h.k === 'walk') put(h.a, h.b); if (h.k === 'ferry') { const fk = NB.driveKey(h.a, h.b); if (!ferries.has(fk)) ferries.set(fk, { a: h.a, b: h.b }); } }); });
    /* Roads for a day with one or two stops skipped, so the Lighter tool uses real times too. */
    Object.keys(dp).forEach(dt => {
      let chain = [];
      const flush = () => { for (let gap = 2; gap <= 3; gap++) for (let i = 0; i + gap < chain.length; i++) { const p = chain[i], q = chain[i + gap]; if (NB.km(p.lat, p.lng, q.lat, q.lng) > 0.8) putLite(p, q); } chain = []; };
      dp[dt].hops.forEach(h => { if (h.k !== 'car' && h.k !== 'walk') return flush(); if (!chain.length) chain.push(h.a); chain.push(h.b); });
      flush();
    });
    r.days.forEach(x => {
      const stops = (x.places || []).map(id => P[id]).filter(p => p && p.lat != null).map(pt), d = dp[x.date];
      const t = x.transfer && !x.transfer.missing ? x.transfer : null, longT = t && !/car|driv/i.test(t.mode || '');
      let crossed = false;
      for (let i = 1; i < stops.length; i++) {
        const a = stops[i - 1], b = stops[i], km = NB.km(a.lat, a.lng, b.lat, b.lng);
        if (longT && !crossed && km > 25 && P[a.id].block !== P[b.id].block) { crossed = true; continue; }
        if (km <= 1.2 || d) put(a, b);
      }
      /* optional stops: the legs to price each one as a detour from the best two car hops in the day's order */
      (x.extras || []).map(id => P[id]).filter(p => p && p.lat != null).map(pt).forEach(e => {
        if (d) {
          d.hops.filter(h => h.k === 'car').map(h => ({ h, s: NB.km(h.a.lat, h.a.lng, e.lat, e.lng) + NB.km(e.lat, e.lng, h.b.lat, h.b.lng) - h.km }))
            .sort((p, q) => p.s - q.s).slice(0, 2).forEach(o => { putCar(o.h.a, e); putCar(e, o.h.b); });
        } else {
          const near = stops.map(s => ({ s, km: NB.km(s.lat, s.lng, e.lat, e.lng) })).sort((p, q) => p.km - q.km)[0];
          if (near && near.km <= 1.2) { put(near.s, e); put(e, near.s); }
        }
      });
    });
  };
  combos.forEach(c => {
    const st = NB.defaultState(); c.forEach(([s, o]) => { st.choice[s] = o; });
    const r = NB.buildRoute(st); take(r);
    const alt = {}; r.days.forEach(x => { const a = x.plan && (x.plan.alt || (x.plan.base && x.plan.base.alt)); if (a && a.id) alt[x.date] = a.id; });
    if (Object.keys(alt).length) { const s2 = JSON.parse(JSON.stringify(st)); s2.dayPlan = alt; take(NB.buildRoute(s2)); }
  });
  return { hops, walks, ferries, combos: combos.length, days };
}

// Douglas-Peucker in local metres, then Google polyline encoding (precision 5).
function simplify(pts, tol) {
  if (pts.length < 3) return pts;
  const lat0 = pts[0][0] * Math.PI / 180, kx = 111320 * Math.cos(lat0), ky = 110540;
  const xy = pts.map(p => [p[1] * kx, p[0] * ky]), keep = new Uint8Array(pts.length); keep[0] = keep[pts.length - 1] = 1;
  const stack = [[0, pts.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop(); let md = 0, mi = -1;
    const [x1, y1] = xy[a], [x2, y2] = xy[b], dx = x2 - x1, dy = y2 - y1, L2 = dx * dx + dy * dy;
    for (let i = a + 1; i < b; i++) {
      const [x, y] = xy[i]; let t = L2 ? ((x - x1) * dx + (y - y1) * dy) / L2 : 0; t = Math.max(0, Math.min(1, t));
      const d = Math.hypot(x - (x1 + t * dx), y - (y1 + t * dy)); if (d > md) { md = d; mi = i; }
    }
    if (md > tol && mi > 0) { keep[mi] = 1; stack.push([a, mi], [mi, b]); }
  }
  return pts.filter((p, i) => keep[i]);
}
function encode(pts) {
  let out = '', pl = 0, pg = 0;
  const enc = v => { v = v < 0 ? ~(v << 1) : v << 1; let s = ''; while (v >= 0x20) { s += String.fromCharCode((0x20 | (v & 0x1f)) + 63); v >>= 5; } return s + String.fromCharCode(v + 63); };
  pts.forEach(([la, ln]) => { const a = Math.round(la * 1e5), b = Math.round(ln * 1e5); out += enc(a - pl) + enc(b - pg); pl = a; pg = b; });
  return out;
}

// Roads that are shut (checked 26 Dec 2026). A route that crosses the box goes through the via point instead.
const SHUT = [
  { name: 'Route 458, Jubuichi Pass', box: [38.49, 38.56, 140.05, 140.18], via: { name: 'Tsuruoka', lat: 38.72352, lng: 139.8366 } },
  { name: 'Road 81, Irikawa to Donden', box: [38.146, 38.183, 138.335, 138.386], via: { name: 'Ryotsu', lat: 38.0815, lng: 138.4383 } }
];
const crosses = (s, g) => g.some(p => p[0] > s.box[0] && p[0] < s.box[1] && p[1] > s.box[2] && p[1] < s.box[3]);

const sleep = ms => new Promise(r => setTimeout(r, ms));
async function osrm(a, b, foot) {
  const u = (foot ? 'https://routing.openstreetmap.de/routed-foot/route/v1/driving/' : 'https://router.project-osrm.org/route/v1/driving/') + a.lng + ',' + a.lat + ';' + b.lng + ',' + b.lat + '?overview=full&geometries=geojson';
  for (let tries = 0; tries < 3; tries++) {
    try {
      const res = await fetch(u, { headers: { 'User-Agent': UA } });
      if (res.ok) { const js = await res.json(); if (js.code === 'Ok' && js.routes && js.routes[0]) return js.routes[0]; return { error: js.code || 'no route' }; }
      if (res.status !== 429 && res.status < 500) return { error: 'HTTP ' + res.status };
    } catch (e) { /* retry */ }
    await sleep(3000 * (tries + 1));
  }
  return null;
}

if (process.env.DRY) { const NB = loadNB(), x = allHops(NB); console.log('car', x.hops.size, 'walk', x.walks.size); process.exit(0); }
(async () => {
  const NB = loadNB(), { hops, walks, ferries, combos, days } = allHops(NB);
  const cache = fs.existsSync(CACHE) ? JSON.parse(fs.readFileSync(CACHE, 'utf8')) : {};
  let fetched = 0, failed = [];
  for (const [map, foot] of [[hops, false], [walks, true], [ferries, false]]) for (const [key, h] of map) {
    const ck = (foot ? 'w:' : map === ferries ? 'f:' : '') + key;
    if (cache[ck] && !cache[ck].error) continue;
    const r = await osrm(h.a, h.b, foot); fetched++;
    if (r && !r.error) cache[ck] = { km: +(r.distance / 1000).toFixed(2), min: Math.max(1, Math.round(r.duration / 60)), g: r.geometry.coordinates.map(c => [+c[1].toFixed(5), +c[0].toFixed(5)]), on: new Date().toISOString().slice(0, 10) };
    else { failed.push((foot ? 'walk ' : 'car ') + key + ' ' + (h.a.name || '') + ' > ' + (h.b.name || '') + ' ' + (r ? r.error : 'no reply')); }
    if (fetched % 20 === 0) fs.writeFileSync(CACHE, JSON.stringify(cache));
    await sleep(1100);
  }
  const round = [];
  for (const [key, h] of hops) {
    const c = cache[key], s = c && !c.error && SHUT.filter(q => crosses(q, c.g))[0]; if (!s) continue;
    const parts = [];
    for (const [a, b] of [[h.a, s.via], [s.via, h.b]]) {
      const k = NB.driveKey(a, b);
      if (!cache[k] || cache[k].error) { const r = await osrm(a, b, false); fetched++; if (r && !r.error) cache[k] = { km: +(r.distance / 1000).toFixed(2), min: Math.max(1, Math.round(r.duration / 60)), g: r.geometry.coordinates.map(q => [+q[1].toFixed(5), +q[0].toFixed(5)]), on: new Date().toISOString().slice(0, 10) }; await sleep(1100); }
      parts.push(cache[k]);
    }
    if (parts.some(q => !q || q.error || crosses(s, q.g))) { failed.push('no way round ' + s.name + ' for ' + key); continue; }
    h.round = { km: +(parts[0].km + parts[1].km).toFixed(2), min: parts[0].min + parts[1].min, g: parts[0].g.concat(parts[1].g) };
    round.push(s.name + ': ' + (h.a.name || '') + ' > ' + (h.b.name || '') + ' ' + c.km + ' km becomes ' + h.round.km + ' km, ' + h.round.min + ' min');
  }
  if (round.length) console.log('ROUND A SHUT ROAD\n' + round.join('\n'));
  fs.writeFileSync(CACHE, JSON.stringify(cache));
  const seg = {}, walk = {}, ferry = {}; let pts = 0;
  /* a ferry track counts only when the car route is mostly the sea crossing (OSRM follows the mapped ferry line) */
  for (const key of ferries.keys()) { const c = cache['f:' + key], h = ferries.get(key); if (!c || c.error) continue; const st = NB.km(h.a.lat, h.a.lng, h.b.lat, h.b.lng); if (c.km > st * 1.6) { console.log('ferry track rejected', key, c.km, 'km vs', st.toFixed(0)); continue; } const s = simplify(c.g, 60); pts += s.length; ferry[key] = { g: encode(s), km: +c.km.toFixed(1) }; }
  /* a routed line far longer than the straight line means the pin snapped to a road or path that does not connect: drop it */
  const rejected = [];
  const sane = (h, c, foot) => { const st = NB.km(h.a.lat, h.a.lng, h.b.lat, h.b.lng); const ok = foot ? c.km <= Math.max(1, 3 * st) : c.km <= 5 * st + 30; if (!ok) rejected.push((foot ? 'walk ' : 'car ') + (h.a.name || '') + ' > ' + (h.b.name || '') + ' ' + c.km + ' km vs ' + st.toFixed(2)); return ok; };
  for (const [key, h] of hops) { const c = h.round || cache[key]; if (!c || c.error || (!h.round && !sane(h, c, false))) continue; const s = simplify(c.g, h.lite ? 150 : 35); pts += s.length; seg[key] = { g: encode(s), km: +c.km.toFixed(1), min: c.min }; }
  for (const [key, h] of walks) { const c = cache['w:' + key]; if (!c || c.error || !sane(h, c, true)) continue; const s = simplify(c.g, 8); pts += s.length; walk[key] = { g: encode(s), km: c.km, min: c.min }; }
  const pins = {}; Object.keys(PINS).forEach(k => { pins[k] = typeof PINS[k] === 'string' ? PINS[k] : Object.assign({ src: PIN_SRC }, PINS[k]); });
  const body = { built: new Date().toISOString().slice(0, 10), src: 'Road shapes and times: OSRM route service (router.project-osrm.org), walking shapes and times: FOSSGIS foot router (routing.openstreetmap.de), both on OpenStreetMap data, fetched 12 to 23 Dec 2026. Driving times are wheels turning only.', pins, seg, walk, ferry };
  fs.writeFileSync(OUT, '/* Built by japan-road/tools/build_drive.js. Do not edit by hand. */\nwindow.NB_DRIVE = ' + JSON.stringify(body) + ';\n');
  console.log('combos', combos, 'car days seen', days, 'car hops', hops.size, 'walk hops', walks.size, 'fetched', fetched, 'stored', Object.keys(seg).length + '+' + Object.keys(walk).length, 'points', pts, 'bytes', fs.statSync(OUT).size);
  if (failed.length) console.log('FAILED\n' + failed.join('\n'));
  if (rejected.length) console.log('REJECTED (straight line used)\n' + rejected.join('\n'));
})();
