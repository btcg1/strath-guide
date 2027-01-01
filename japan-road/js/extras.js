/* Northbound 2027: trip atlas, poster, sun times, rain plan, list check, cost split and offline copy.
   app.js calls window.NBX(ctx) once and gets the functions below. Nothing here changes the plan itself. */
window.NBX = function (C) {
  'use strict';
  var N = C.N, M = C.M, R = C.R, P = C.P, esc = C.esc;
  var KX = Math.cos(36 * Math.PI / 180);
  /* The site fonts have no long vowel marks, so they are dropped here. */
  var plain = function (t) { return String(t).normalize('NFD').replace(/\u0304/g, '').normalize('NFC'); };

  /* ---------- geometry ---------- */
  var memo = {};
  function rdp(p, e) {
    if (p.length < 3) return p;
    var a = p[0], b = p[p.length - 1], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1e-9, m = 0, ix = 0;
    for (var k = 1; k < p.length - 1; k++) { var d = Math.abs(dy * (p[k][0] - a[0]) - dx * (p[k][1] - a[1])) / L; if (d > m) { m = d; ix = k; } }
    return m > e ? rdp(p.slice(0, ix + 1), e).slice(0, -1).concat(rdp(p.slice(ix), e)) : [a, b];
  }
  function segPts(h) {
    if (!h.seg || !h.seg.g) return [[h.a.lat, h.a.lng], [h.b.lat, h.b.lng]];
    return memo[h.key] || (memo[h.key] = rdp(C.decodeLine(h.seg.g), 0.006));
  }
  function coast() {
    return (window.NB_COAST || []).map(function (a) { var x = 0, y = 0, o = []; for (var i = 0; i < a.length; i += 2) { x += a[i]; y += a[i + 1]; o.push([y / 1000, x / 1000]); } return o; });
  }
  /* Every leg of the trip as lines, by how you travel. Car legs use the real road shape. */
  function tripLines() {
    var out = [], carDays = {}, route = C.route();
    C.driveDays().forEach(function (d) {
      d.hops.forEach(function (h) {
        if (!h.a || !h.b || h.a.lat == null || h.b.lat == null || h.k === 'walk') return;
        if (h.k === 'car' || h.k === 'ferry') { carDays[(route.days[d.i] || {}).date] = 1; out.push({ k: h.k, pts: h.k === 'car' ? segPts(h) : [[h.a.lat, h.a.lng], [h.b.lat, h.b.lng]] }); }
      });
    });
    route.days.forEach(function (x) {
      var t = x.transfer; if (!t || t.missing || !t.key || carDays[x.date]) return;
      var e = t.key.split('>'), a = C.basePt(e[0]), b = C.basePt(e[1]), k = C.tmKind(t.mode);
      if (a && b && k !== 'car') out.push({ k: k, pts: [[a.lat, a.lng], [b.lat, b.lng]] });
    });
    return out;
  }
  function bases() {
    var seen = {}, out = [];
    C.route().stays.forEach(function (s) {
      var p = C.basePt(s.block); if (!p) return;
      var n = Math.max(1, N.diff(s.checkIn, s.checkOut)), hit = seen[s.block];
      if (hit) { hit.n += n; return; }
      out.push(seen[s.block] = { lat: p.lat, lng: p.lng, n: n, date: s.checkIn, name: N.name(s.block).split(',')[0].replace(/\s*\(.*$/, ''), ja: C.jaName(s.block), stage: s.stage });
    });
    return out;
  }

  /* ---------- the atlas drawing ----------
     box = {x, y, w, h}: where the route has to fit inside a W by H sheet. */
  function draw(W, H, box, o) {
    o = o || {};
    var B = bases(), L = tripLines(), la0 = 90, la1 = -90, ln0 = 999, ln1 = -999;
    B.concat([{ lat: 35.77, lng: 140.39 }]).forEach(function (b) { la0 = Math.min(la0, b.lat); la1 = Math.max(la1, b.lat); ln0 = Math.min(ln0, b.lng); ln1 = Math.max(ln1, b.lng); });
    la0 -= .35; la1 += .35; ln0 -= .3; ln1 += .3;
    var S = Math.min(box.w / ((ln1 - ln0) * KX), box.h / (la1 - la0));
    var ox = box.x + (box.w - (ln1 - ln0) * KX * S) / 2, oy = box.y + (box.h - (la1 - la0) * S) / 2;
    var X = function (g) { return ox + (g - ln0) * KX * S; }, Y = function (a) { return oy + (la1 - a) * S; };
    var path = function (pts, close) { return pts.map(function (p, i) { return (i ? 'L' : 'M') + X(p[1]).toFixed(1) + ' ' + Y(p[0]).toFixed(1); }).join('') + (close ? 'Z' : ''); };
    var fs = o.fs || 12, s = '';
    // graticule, the way a road atlas prints it
    for (var a = 30; a <= 46; a += 2) { var y = Y(a); if (y > 0 && y < H) s += '<path class="at-grid" d="M0 ' + y.toFixed(1) + 'H' + W + '"/>' + (y > 16 && y < H - 6 ? '<text class="at-deg" x="' + (W - 8) + '" y="' + (y - 4).toFixed(1) + '" text-anchor="end">' + a + '\u00b0N</text>' : ''); }
    for (var g = 124; g <= 150; g += 2) { var x = X(g); if (x > 0 && x < W) s += '<path class="at-grid" d="M' + x.toFixed(1) + ' 0V' + H + '"/>'; }
    s += '<path class="at-land" d="' + coast().map(function (r) { return path(r, true); }).join('') + '"/>';
    var by = { car: '', ferry: '', train: '', bus: '', plane: '' };
    L.forEach(function (l) {
      if (l.k === 'plane') {
        var p = l.pts, x1 = X(p[0][1]), y1 = Y(p[0][0]), x2 = X(p[1][1]), y2 = Y(p[1][0]), d = Math.hypot(x2 - x1, y2 - y1), mx = (x1 + x2) / 2 + (y2 - y1) * .16, my = (y1 + y2) / 2 + Math.abs(x2 - x1) * .16;
        if (d > 4) by.plane += 'M' + x1.toFixed(1) + ' ' + y1.toFixed(1) + 'Q' + mx.toFixed(1) + ' ' + my.toFixed(1) + ' ' + x2.toFixed(1) + ' ' + y2.toFixed(1);
      } else by[l.k in by ? l.k : 'train'] += path(l.pts);
    });
    ['plane', 'train', 'bus', 'ferry', 'car'].forEach(function (k) { if (by[k]) s += (k === 'car' ? '<path class="at-halo" d="' + by[k] + '"/>' : '') + '<path class="at-l at-' + k + '" d="' + by[k] + '"' + (k === 'car' ? ' pathLength="1"' : '') + '/>'; });
    // place names: longest stays and the ends of the map first, skipped when they would touch
    var r = o.r || 4.5, used = B.map(function (b) { return [X(b.lng) - r - 1, Y(b.lat) - r - 1, X(b.lng) + r + 1, Y(b.lat) + r + 1]; }), labels = '';
    var north = B.slice().sort(function (p, q) { return q.lat - p.lat; })[0], south = B.slice().sort(function (p, q) { return p.lat - q.lat; })[0];
    B.slice().sort(function (p, q) { var w = function (b) { return (b === north || b === south ? 9 : 0) + b.n; }; return w(q) - w(p); }).forEach(function (b) {
      var nm = o.brief ? short(b.name) : b.name, w = nm.length * fs * (o.brief ? .6 : .53), cx = X(b.lng), cy = Y(b.lat);
      var tries = [[cx + r + 5, cy + fs * .35, 'start'], [cx - r - 5, cy + fs * .35, 'end'], [cx, cy - r - 5, 'middle'], [cx, cy + r + fs + 1, 'middle']];
      for (var i = 0; i < tries.length; i++) {
        var t = tries[i], x0 = t[2] === 'start' ? t[0] : t[2] === 'end' ? t[0] - w : t[0] - w / 2, q = [x0 - 3, t[1] - fs, x0 + w + 3, t[1] + 4];
        if (q[0] < 4 || q[2] > W - 4 || q[1] < 4 || q[3] > H - 4) continue;
        if ((o.keep || []).some(function (u) { return q[0] < u[2] && q[2] > u[0] && q[1] < u[3] && q[3] > u[1]; })) continue;
        if (used.some(function (u) { return q[0] < u[2] && q[2] > u[0] && q[1] < u[3] && q[3] > u[1]; })) continue;
        used.push(q); labels += '<text class="at-name" x="' + t[0].toFixed(1) + '" y="' + t[1].toFixed(1) + '" text-anchor="' + t[2] + '" font-size="' + fs + '">' + esc(nm) + '</text>'; break;
      }
    });
    s += labels + B.map(function (b) {
      var c = '<circle class="at-dot" cx="' + X(b.lng).toFixed(1) + '" cy="' + Y(b.lat).toFixed(1) + '" r="' + r + '"/>';
      return o.plain ? c : '<a href="#/itinerary/days/' + b.date + '" data-at="' + esc(b.name + ', ' + C.nights(b.n) + ' from ' + N.fmt(b.date)) + '" aria-label="' + esc(b.name + ', ' + C.nights(b.n) + ' from ' + N.fmt(b.date)) + '"><circle class="at-hit" cx="' + X(b.lng).toFixed(1) + '" cy="' + Y(b.lat).toFixed(1) + '" r="13"/>' + c + '</a>';
    }).join('');
    return { svg: s, north: north, south: south, n: B.length };
  }
  function totals() {
    var km = 0; C.driveDays().forEach(function (d) { km += d.km; });
    return { km: Math.round(km), nights: C.route().total };
  }

  /* ---------- Start: the hero ---------- */
  function short(n) { return String(n).split(/ and |,| \(/)[0]; }
  function hero(next, cta) {
    var wide = C.wide(), W = wide ? 1060 : 380, H = wide ? 600 : 400;
    var d = draw(W, H, wide ? { x: 400, y: 34, w: 600, h: 532 } : { x: 14, y: 18, w: 352, h: 364 }, wide ? { keep: [[0, 0, 470, 330], [0, 462, 408, 600]] } : { fs: 14, r: 4, brief: true });
    var T = totals(), td = C.todayIso(), first = C.route().days[0].date, last = C.route().days[C.route().days.length - 1].date, left = N.diff(td, first), on = td >= first && td <= last;
    var when = on ? 'Day ' + (N.diff(first, td) + 1) + ' of ' + C.route().days.length : left > 0 ? left + ' days to go' : 'Trip finished';
    return '<section class="atlas" aria-label="Trip atlas"><svg class="at-map" viewBox="0 0 ' + W + ' ' + H + '" role="group" aria-label="Map of the whole trip. Each dot is a place you sleep and opens that day.">' + d.svg + '</svg>' +
      '<div class="at-head"><p class="at-when">Tue 18 May to Thu 17 June 2027 <span>' + when + '</span></p><h2 class="at-dir"><span><svg viewBox="0 0 22 40" aria-hidden="true"><path d="M11 0l11 14h-7v26H7V14H0z"/></svg><b lang="ja" aria-hidden="true">' + esc(short(d.north.name) === 'Fukaura' ? '\u6df1\u6d66' : String(d.north.ja).split(/[\u30fb\u3001\uff08(]/)[0]) + '</b><span><small>North to </small>' + esc(short(d.north.name)) + '</span></span><span class="vh">, </span><span><svg viewBox="0 0 22 40" aria-hidden="true"><path d="M11 40L0 26h7V0h8v26h7z"/></svg><b lang="ja" aria-hidden="true">' + esc(String(d.south.ja).split(/[\u30fb\u3001\uff08(]/)[0]) + '</b><span><small>South to </small>' + esc(short(d.south.name)) + '</span></span></h2>' +
      '<p class="at-sub">' + T.nights + ' nights in ' + d.n + ' places. ' + T.km.toLocaleString('en-US') + ' km by car with YR and JZ, then Ben alone.</p>' +
      '<div class="row">' + (on ? '<a class="btn at-go" href="#/itinerary/days/' + td + '">Open today</a>' : cta) + (C.wide() ? '<button type="button" class="btn at-ghost" data-act="poster">Trip poster</button>' : /#\/decide/.test(cta) ? '' : '<a class="btn at-ghost" href="#/route/r1">Choose the route</a>') + '</div></div>' +
      '<ul class="at-key" aria-hidden="true"><li class="k-car">Car</li><li class="k-ferry">Ferry</li><li class="k-train">Train</li><li class="k-plane">Flight</li></ul><output class="at-tip" hidden></output></section>' +
      (next ? '<a class="at-next' + (on ? '' : ' lead') + '" href="' + next.href + '"><span>Next to do</span><b>' + esc(next.title) + '</b><small>' + esc(next.when) + '</small><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></a>' : '');
  }
  function bindTip(root) {
    root.addEventListener('pointerover', function (e) { var a = e.target.closest && e.target.closest('[data-at]'), box = root.querySelector('.atlas'), t = box && box.querySelector('.at-tip'); if (!t) return; if (!a) { t.hidden = true; return; } var r = a.getBoundingClientRect(), q = box.getBoundingClientRect(); t.textContent = a.getAttribute('data-at'); t.hidden = false; t.style.left = Math.min(q.width - 12, Math.max(12, r.left - q.left + r.width / 2)) + 'px'; t.style.top = (r.top - q.top) + 'px'; });
  }

  /* ---------- poster ---------- */
  var POSTER_CSS = '.at-grid{stroke:#FFFFFF;stroke-opacity:.09;stroke-width:1;fill:none}.at-deg{display:none}.at-land{fill:#004C88;stroke:#4C95CF;stroke-width:1.1;stroke-linejoin:round}.at-halo{stroke:#0066B3;stroke-width:9;fill:none;stroke-linejoin:round;stroke-linecap:round}.at-l{fill:none;stroke-linejoin:round;stroke-linecap:round;stroke:#FFFFFF;stroke-width:3}.at-car{stroke:#FFDD00;stroke-width:4.4}.at-ferry{stroke:#FFDD00;stroke-dasharray:9 8}.at-train,.at-bus{stroke-opacity:.85}.at-plane{stroke-dasharray:2 9;stroke-opacity:.8}.at-dot{fill:#FFFFFF;stroke:#0066B3;stroke-width:3}.at-name{fill:#FFFFFF;font-family:Overpass,Arial,sans-serif;font-weight:500;paint-order:stroke;stroke:#0066B3;stroke-width:5px;stroke-linejoin:round}';
  function posterSvg() {
    var W = 1200, H = 1700, d = draw(W, H, { x: 90, y: 330, w: 1020, h: 1020 }, { fs: 22, r: 8, plain: true, keep: [0, 0, 760, 300] }), T = totals();
    var t = function (x, y, s, f, w, o, a) { return '<text x="' + x + '" y="' + y + '" font-family="' + f + '" font-size="' + s + '" font-weight="' + w + '" fill="#FFFFFF"' + (o ? ' fill-opacity="' + o + '"' : '') + (a ? ' text-anchor="' + a + '"' : '') + '>'; };
    var bod = "Overpass, Arial, sans-serif", jost = "Overpass, Arial, sans-serif";
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '"><style>' + POSTER_CSS + '</style><rect width="' + W + '" height="' + H + '" fill="#0066B3"/>' + d.svg +
      t(84, 178, 118, bod, 600) + 'Northbound</text>' + t(88, 238, 32, jost, 400, .82) + '18 May to 17 June 2027</text>' +
      '<rect x="1034" y="84" width="82" height="82" rx="6" fill="#004C88"/>' + t(1075, 146, 56, "'BIZ UDPGothic','Yu Gothic',sans-serif", 800, 0, 'middle') + '\u5317</text>' +
      '<path d="M84 1522H1116" stroke="#FFFFFF" stroke-opacity=".35"/>' + t(84, 1582, 40, bod, 600) + esc(d.north.name) + ' to ' + esc(d.south.name) + '</text>' + t(84, 1628, 26, jost, 400, .82) + T.nights + ' nights, ' + d.n + ' places, ' + T.km.toLocaleString('en-US') + ' km by car</text>' + t(1116, 1628, 26, jost, 400, .82, 'end') + 'Ben, YR and JZ</text></svg>';
  }
  function posterSheet() {
    return C.sheetHead('Trip poster', '') + '<p class="muted">Drawn from your current route. Change a stage and the poster changes with it.</p><div class="poster">' + posterSvg() + '</div><div class="row"><button class="btn primary" data-act="poster-png">Save as picture</button><button class="btn" data-act="poster-svg">Save as SVG for printing</button></div>';
  }
  function posterPng() {
    var img = new Image(), url = URL.createObjectURL(new Blob([posterSvg()], { type: 'image/svg+xml' }));
    img.onload = function () { var c = document.createElement('canvas'); c.width = 2400; c.height = 3400; c.getContext('2d').drawImage(img, 0, 0, 2400, 3400); URL.revokeObjectURL(url); c.toBlob(function (b) { var a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'northbound-2027-poster.png'; a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000); }, 'image/png'); };
    img.onerror = function () { C.toast('Could not draw the picture. Try the SVG instead.'); }; img.src = url;
  }

  /* ---------- sun times: NOAA equations, good to a minute or two ---------- */
  function sun(date, lat, lng) {
    var rad = Math.PI / 180, q = date.split('-'), day = Math.floor((Date.UTC(+q[0], +q[1] - 1, +q[2]) - Date.UTC(+q[0], 0, 0)) / 864e5), g = 2 * Math.PI / 365 * (day - 1);
    var eq = 229.18 * (.000075 + .001868 * Math.cos(g) - .032077 * Math.sin(g) - .014615 * Math.cos(2 * g) - .040849 * Math.sin(2 * g));
    var dec = .006918 - .399912 * Math.cos(g) + .070257 * Math.sin(g) - .006758 * Math.cos(2 * g) + .000907 * Math.sin(2 * g) - .002697 * Math.cos(3 * g) + .00148 * Math.sin(3 * g);
    var ha = Math.acos(Math.cos(90.833 * rad) / (Math.cos(lat * rad) * Math.cos(dec)) - Math.tan(lat * rad) * Math.tan(dec)) / rad, noon = 720 - 4 * lng - eq + 540;
    return { rise: Math.round(noon - 4 * ha), set: Math.round(noon + 4 * ha) };
  }

  /* ---------- if it rains ---------- */
  var IN = /museum|bath|onsen|cafe|tech|craft/, OUT = /nature|viewpoint|boat|weather|garden|waterfall|geology/;
  function rain(x) {
    var on = x.places || [], opts = C.optIds(x), pts = on.map(function (id) { return P[id]; }).filter(function (p) { return p && p.lat != null && !(p.types || []).some(function (t) { return t === 'stay'; }); });
    var b = x.night && C.basePt(x.night.block); if (b) pts.push(b); if (!pts.length) return null;
    var wet = on.filter(function (id) { var t = ((P[id] || {}).types || []).join(' '); return OUT.test(t) && !IN.test(t); });
    var c = Object.keys(P).filter(function (id) { var p = P[id], t = (p.types || []).join(' '); return p.lat != null && IN.test(t) && !/stay/.test(t) && !p.hotel && on.indexOf(id) < 0; }).map(function (id) {
      var p = P[id], k = 1e9; pts.forEach(function (q) { k = Math.min(k, N.km(p.lat, p.lng, q.lat, q.lng)); }); return { id: id, km: k, o: opts.indexOf(id) >= 0 };
    }).filter(function (q) { return q.km <= 22 && !N.closedOn(P[q.id], x.date); }).sort(function (p, q) { return (p.o ? p.km - 12 : p.km) - (q.o ? q.km - 12 : q.km); }).slice(0, 5);
    return { wet: wet, dry: c };
  }
  function rainHtml(x, skip) {
    var r = rain(x); if (r && skip) r.dry = r.dry.filter(function (q) { return skip.indexOf(q.id) < 0; }); if (!r || (!r.wet.length && !r.dry.length)) return null;
    var nm = function (id) { return '<button class="link-btn" data-act="place" data-id="' + esc(id) + '">' + esc(P[id].name.replace(/\s*\(.*$/, '')) + '</button>'; };
    return { n: r.dry.length, html: (r.wet.length ? '<p><b>Needs dry weather:</b> ' + r.wet.map(nm).join(', ') + '.</p>' : '<p>Nothing on this day depends on the weather much.</p>') +
      (r.dry.length ? '<ul class="plain rain-l">' + r.dry.map(function (q) { var p = P[q.id]; return '<li>' + nm(q.id) + '<span class="small muted">' + (q.km < 1 ? 'Beside one of your stops' : 'About ' + Math.round(q.km) + ' km from your nearest stop') + (p.hours ? '. ' + esc(String(p.hours).split(/[.(]/)[0].slice(0, 60)) : '. Hours not checked') + '</span></li>'; }).join('') + '</ul><p class="small muted">Indoor or covered places near this day that are not listed as closed. Distances are straight lines.</p>' : '<p class="small muted">No indoor place within 22 km in the research yet.</p>') };
  }

  /* ---------- Ben's own list against the plan ---------- */
  function listRows() {
    var at = {}, op = {}, bed = {}; C.route().days.forEach(function (x) { var h = x.night && N.stayOf(x.night.block, C.state()); if (h && h.place && !bed[h.place]) bed[h.place] = x.date; (x.places || []).forEach(function (id) { if (!at[id]) at[id] = x.date; }); C.optIds(x).forEach(function (id) { (op[id] = op[id] || []).push(x.date); }); });
    return (M.benList || []).map(function (b) {
      var ids = b.ids || [], on = null, opt = null;
      ids.forEach(function (id) { if (!on && at[id]) on = at[id]; });
      ids.forEach(function (id) { if (!opt && op[id]) opt = op[id].indexOf(b.date) >= 0 ? b.date : op[id][0]; });
      var bd = ids.map(function (id) { return bed[id]; }).filter(Boolean)[0]; if (!on && bd) return { b: b, st: 'bed', date: bd, id: ids.filter(function (id) { return P[id]; })[0] };
      return { b: b, st: on ? (on === b.date ? 'on' : 'moved') : opt ? 'opt' : 'out', date: on || opt, id: ids.filter(function (id) { return P[id]; })[0] };
    });
  }
  var ST = { bed: 'You sleep here', on: 'On the plan', moved: 'Moved', opt: 'Optional stop', out: 'Not on this route' };
  function listView() {
    var L = listRows(); if (!L.length) return '<p>No list saved.</p>';
    var n = { on: 0, moved: 0, opt: 0, out: 0 }, cur = '', h = ''; L.forEach(function (r) { n[r.st === 'bed' ? 'on' : r.st]++; });
    L.forEach(function (r) {
      if (r.b.date !== cur) { h += (cur ? '</ul>' : '') + '<h4><a href="#/itinerary/days/' + r.b.date + '">' + N.fmt(r.b.date) + '</a></h4><ul class="plain bl">'; cur = r.b.date; }
      h += '<li><span class="bl-s bl-' + r.st + '">' + ST[r.st] + (r.st === 'moved' || (r.st === 'opt' && r.date !== r.b.date) ? ' ' + N.fmt(r.date) : '') + '</span><span class="bl-n">' + (r.id ? '<button class="link-btn" data-act="place" data-id="' + esc(r.id) + '">' + esc(plain(r.b.name)) + '</button>' : esc(plain(r.b.name))) + (r.b.opt ? '<span class="small muted bl-w">' + (r.st === 'on' || r.st === 'moved' ? 'Added from your optional stops' : 'You marked this optional') + '</span>' : '') + (r.b.why && r.st !== 'bed' ? '<span class="small muted bl-w">' + esc(r.b.why) + '</span>' : '') + '</span></li>';
    });
    return '<section class="panel"><p class="lede">Every stop from your 22 Dec file, and where it is now on the route you have chosen.</p><p class="bl-sum"><span><b>' + n.on + '</b> on the plan</span><span><b>' + n.moved + '</b> on another day</span><span><b>' + n.opt + '</b> optional</span><span><b>' + n.out + '</b> not on this route</span></p>' + h + '</ul></section>';
  }

  /* ---------- offline copy ---------- */
  var canSw = 'serviceWorker' in navigator && (location.protocol === 'https:' || /[?&]sw=1/.test(location.search));
  var reg = null, moving = false, saving = false;
  /* A new release that is ready takes over at the next opening, or with the Reload button. */
  function takeNew() {
    if (!reg || !reg.waiting || moving) return false; moving = true;
    navigator.serviceWorker.addEventListener('controllerchange', function () { location.reload(); });
    reg.waiting.postMessage({ type: 'go' }); return true;
  }
  function startOffline() {
    if (!canSw) return;
    navigator.serviceWorker.register('sw.js').then(function (r) {
      reg = r; var last = Date.now();
      if (r.waiting && navigator.serviceWorker.controller) { takeNew(); return; }
      r.addEventListener('updatefound', function () {
        var w = r.installing; if (!w) return;
        w.addEventListener('statechange', function () { if (w.state === 'installed' && navigator.serviceWorker.controller) C.toast('A newer version of the site is ready.', 'reload'); });
      });
      /* An app on the Home Screen can stay open for days, so it looks again when it comes back to the front. */
      document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible' && Date.now() - last > 3600000) { last = Date.now(); r.update().catch(function () { /* no signal */ }); } });
    }).catch(function () { /* the planner still works online */ });
  }
  function saveOffline() {
    if (!canSw) { C.toast('Offline saving works on the live site only.'); return; }
    if (saving) return; saving = true;
    var u = {}; Object.keys(R.photos).forEach(function (id) { var ph = R.photos[id]; if (ph && ph.local) u[ph.local.card] = 1; });
    var L = Object.keys(u).filter(Boolean); C.toast('Saving ' + L.length + ' photos for offline use.');
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(function () { /* the browser decides */ });
    var watch, over = false;
    function label(t) { var b = document.querySelector('[data-act="offline"]'); if (b) b.textContent = t; }
    /* No word from the worker for a while means it was stopped. What is saved stays, and the next press goes on from there. */
    function wait(ms) { clearTimeout(watch); watch = setTimeout(function () { if (over) return; over = true; saving = false; label('Save the rest'); C.toast('Saving stopped early. Press the button again on Wi-Fi, it goes on from here.'); }, ms); }
    wait(15000);
    navigator.serviceWorker.onmessage = function (e) {
      var d = e.data || {}; if (d.type !== 'saving' && d.type !== 'saved') return;
      if (d.type === 'saving') { over = false; wait(45000); label('Saving ' + d.done + ' of ' + d.all); if (d.done % 130 === 0) C.say('Saving ' + d.done + ' of ' + d.all); return; }
      if (!d.all) d.all = L.length;
      over = true; saving = false; clearTimeout(watch); var ok = d.all > 0 && d.n === d.all;
      if (ok) C.lsSet('northbound-offline', C.todayIso());
      label(ok ? 'Refresh the offline copy' : 'Save the rest');
      C.toast(ok ? d.n + ' photos saved. The planner now opens without signal.' : d.n + ' of ' + d.all + ' photos saved. ' + (d.full ? 'The phone has no room for more.' : 'Press the button again when the signal is better.'));
    };
    navigator.serviceWorker.register('sw.js').then(function () { return navigator.serviceWorker.ready; }).then(function (r) { wait(45000); r.active.postMessage({ type: 'save', urls: L }); }).catch(function () { wait(0); });
  }
  /* Safari on an iPhone deletes what a site saved after 7 days without use. Sites on the Home Screen are exempt (webkit.org/tracking-prevention). */
  function iosTab() {
    var ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
    return ios && navigator.standalone !== true && !matchMedia('(display-mode: standalone)').matches;
  }
  function offlinePanel() {
    var on = C.lsGet('northbound-offline');
    return '<section class="panel offline quiet"><h3>Use it without signal</h3><p>Save a copy on Wi-Fi before you drive, about 35 MB. The street map and Google links still need signal.</p>' + (iosTab() ? '<p><b>On an iPhone, add the site to the Home Screen.</b> Safari deletes what a site has saved after 7 days without use.</p><p>' + (C.isF() ? 'The app starts empty, so press the button again there.' : 'The app starts empty. Load your backup file there (On the road page) and press this button again.') + '</p>' : '') + '<div class="row"><button class="btn" data-act="offline">' + (on ? 'Refresh the offline copy' : 'Save for offline') + '</button>' + (on ? '<span class="small muted">Last saved ' + esc(N.fmt(on)) + '</span>' : '') + '</div></section>';
  }
  return { hero: hero, bindTip: bindTip, posterSheet: posterSheet, posterPng: posterPng, posterSvg: posterSvg, sun: sun, rainHtml: rainHtml, listView: listView, listRows: listRows, startOffline: startOffline, saveOffline: saveOffline, offlinePanel: offlinePanel, iosTab: iosTab, takeNew: takeNew };
};
