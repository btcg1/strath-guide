/* Planning engine. Pure functions over (model, research, state). No DOM. */
(function () {
  var M = window.NB_MODEL, R = window.NB_RESEARCH;
  var WD = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var STATUS_LABEL = { pub2027: 'Published 2027', 'official-latest': 'Official, 2027 not out yet', dated: 'Dated estimate', unverified: 'Unverified', judgement: 'Judgement', actual: 'Actual', quoted: 'Quoted', estimate: 'Estimate', unknown: 'Unknown', booked: 'Booked and paid' };

  var P = {}, LEG = {}, SRC = {};
  R.places.forEach(function (p) {
    if (p.id === 'matsunoyama-onsen') Object.keys(p).forEach(function (k) { if (typeof p[k] === 'string') p[k] = p[k].replace(/Nastewiew/g, 'Nasteview'); });
    P[p.id] = p;
  });
  /* road site: hotel prices re-read for the new dates override the shared research file */
  if (M.hotelRates) Object.keys(M.hotelRates).forEach(function (id) { if (P[id] && P[id].hotel) P[id].hotel = Object.assign({}, P[id].hotel, M.hotelRates[id]); });
  /* Ben's own places. With a position on the map they are real stops: they take a place in the order, the times, the drive and
     the map. The type is "food" or "food:what you eat", so the dish travels with the shared plan too. */
  var OWN = {};
  function ownLoc(c) { return !!(c && c.id && c.lat != null && c.lat !== '' && c.lng != null && c.lng !== '' && isFinite(+c.lat) && isFinite(+c.lng)); }
  function ownDish(c) { var m = /^food:(.+)$/.exec(String(c && c.type || '')); return m ? m[1].trim() : ''; }
  function addOwn(c) {
    var o = OWN[c.id] || {}, dish = ownDish(c);
    OWN[c.id] = P[c.id] = Object.assign(o, { id: c.id, own: true, name: String(c.name || 'My place'), ja: '', block: c.block || '', town: 'Added by you', types: /^food/.test(c.type || '') ? ['food'] : ['walk'], fit: 'good', lat: +c.lat, lng: +c.lng, coordSource: 'Added by you', mapsKind: 'coords', mapsQuery: '', special: dish, order: dish, dish: dish, status: 'judgement', sources: [], ownUrl: c.url || '', notes: '' });
  }
  function syncOwn(state) { var seen = {}; (state.custom || []).forEach(function (c) { if (ownLoc(c)) { seen[c.id] = 1; addOwn(c); } }); Object.keys(OWN).forEach(function (id) { if (!seen[id]) { delete OWN[id]; delete P[id]; } }); }
  R.legs.forEach(function (l) {
    if (l.id === 'ichinoseki-yaizu') l.luggage = 'Carry the suitcase. Storage at a stopover is not checked.';
    LEG[l.id] = l;
  });
  var unusedSources = ['src-compendium', 'src-osawa-official', 'src-osawa-faq', 'src-osawa-rooms', 'src-osawa-access', 'src-osawa-map', 'src-uetsu-down', 'src-uetsu-up'];
  R.sources = R.sources.filter(function (s) { return unusedSources.indexOf(s.id) < 0; });
  R.sources.forEach(function (s) { if (s.id === 'src-yunoyama-tokamachi') s.title = s.title.replace(/Nastewiew/g, 'Nasteview'); SRC[s.id] = s; });
  var STAGE = {}; M.stages.forEach(function (s) { STAGE[s.id] = s; });

  function d(iso) { var a = iso.split('-'); return new Date(Date.UTC(+a[0], +a[1] - 1, +a[2])); }
  function iso(dt) { return dt.toISOString().slice(0, 10); }
  function add(isoS, n) { var x = d(isoS); x.setUTCDate(x.getUTCDate() + n); return iso(x); }
  function addMonths(isoS, n) { var x = d(isoS); x.setUTCMonth(x.getUTCMonth() + n); return iso(x); }
  function wd(isoS) { return d(isoS).getUTCDay(); }
  function fmt(isoS, long) { var x = d(isoS); return WD[x.getUTCDay()] + ' ' + x.getUTCDate() + ' ' + MON[x.getUTCMonth()] + (long ? ' ' + x.getUTCFullYear() : ''); }
  function diff(a, b) { return Math.round((d(b) - d(a)) / 864e5); }
  function yen(n) { return n == null ? 'unknown' : '¥' + Math.round(n).toLocaleString('en-US'); }
  function sgd(n) { return n == null ? 'unknown' : 'S$' + n.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 }); }

  var SLOTS = [['morning', 'Morning'], ['lunch', 'Lunch'], ['afternoon', 'Afternoon'], ['evening', 'Evening'], ['any', 'Any time']];
  function defaultState() {
    return { v: 1, choice: {}, status: {}, nights: {}, places: {}, custom: [], notes: {}, dayPlan: {}, karuizawa: null,
      budget: { flightSgd: M.budget.flightSgd, fx: M.budget.fx, actual: {} }, wash: {}, bookings: { car: { done: true } }, centre: {}, privateExport: false, seen: {}, dayEdit: {}, done: {}, dayNote: {}, stopStatus: {}, dayStart: {}, stopDur: {}, paceBuf: 'generous', dayMeals: {}, stopCat: {}, hotel: {}, customHotel: {}, friendNote: '', decided: {}, decWas: {}, yr: {}, balApplied: {} };
  }

  function option(stage, id) { for (var i = 0; i < stage.options.length; i++) if (stage.options[i].id === id) return stage.options[i]; return null; }
  function recOf(stage) { return stage.options.filter(function (o) { return o.rec; })[0]; }
  /* The option in use: deliberate choice, else the recommended one as a working draft. */
  function chosen(state, stageId) {
    var s = STAGE[stageId], c = state.choice[stageId];
    var o = c && option(s, c);
    if (o) return { opt: o, draft: false };
    var rec = recOf(s) || s.options[0];
    return { opt: rec, draft: s.options.length > 1 };
  }

  /* Is this day still the version a choice made? It holds a stop only that choice has, or nothing from the first version for a free day.
     A choice that only changes the order, or only drops stops, holds as long as its own order is kept. */
  function optHolds(o, b, has) {
    var own = o.items.filter(function (id) { return b.indexOf(id) < 0; });
    if (own.length) return has.some(function (id) { return own.indexOf(id) >= 0; });
    if (!o.items.length) return !has.some(function (id) { return b.indexOf(id) >= 0; });
    var both = function (L) { return L.filter(function (id) { return o.items.indexOf(id) >= 0 && has.indexOf(id) >= 0; }).join(); }, mine = both(has), drops = b.filter(function (id) { return o.items.indexOf(id) < 0; });
    return !!mine && mine === both(o.items) && (mine !== both(b) || drops.length > 0 && !drops.some(function (id) { return has.indexOf(id) >= 0; }));
  }
  /* A day choice from the Your choices page can swap the stops of a day. Then the title, note and start follow the choice. */
  function decideDays(days, state) {
    var w = state.decided || {};
    (M.decide || []).forEach(function (d) {
      var x = days.filter(function (q) { return q.date === d.d; })[0]; if (!x || !x.edited) return;
      var b = x.plan.places || [], has = x.items.filter(function (i) { return P[i.id]; }).map(function (i) { return i.id; });
      /* A synced plan can hold the stops of an option without the note that it was chosen. */
      var o = d.opts.filter(function (q) { return q.id === w[d.id] && q.items; })[0] || d.opts.filter(function (q) { return q.items && q.items.length && q.items.join() === has.join(); })[0];
      if (!o || !d.need.every(function (id) { return b.indexOf(id) >= 0; })) return;
      if (!optHolds(o, b, has)) return;
      x.plan = Object.assign({}, x.plan, { title: o.title, short: o.short, note: o.note || '', startAt: o.startAt || null, stayMin: Object.assign({}, x.plan.stayMin, o.stayMin), pause: null, timed: null, eat: null, lunchBefore: null, lunchAfter: null, moved: null });
    });
  }
  function buildRoute(state) {
    var stays = [], conflicts = [], notes = [];
    M.stages.forEach(function (s) {
      if (s.id === 's5') return;
      var o = chosen(state, s.id).opt;
      o.blocks.forEach(function (b) { stays.push({ block: b[0], base: b[1], nights: b[1], stage: s.id, opt: o.id }); });
    });
    var ry = STAGE.s5 ? chosen(state, 's5').opt : {};
    if (ry.insert) {
      var at = -1;
      for (var i = 0; i < stays.length; i++) {
        if (ry.insert.after === 's4' ? stays[i].stage === 's4' : stays[i].block === ry.insert.after) at = i;
      }
      if (at < 0) conflicts.push({ kind: 'ryokan', level: 'problem', text: M.blocks[ry.insert.block].name + ' attaches after ' + (STAGE[ry.insert.after] ? STAGE[ry.insert.after].title : M.blocks[ry.insert.after].name) + ', which is not in your route.' });
      else stays.splice(at + 1, 0, { block: ry.insert.block, base: 1, nights: 1, stage: 's5', opt: ry.id });
    }
    /* night overrides apply to the first stay of each block */
    var seen = {};
    stays.forEach(function (st) {
      if (seen[st.block]) return; seen[st.block] = 1;
      var dl = state.nights[st.block] || 0;
      st.nights = Math.max(0, st.base + dl); st.delta = dl;
    });
    var dropped = stays.filter(function (s) { return s.nights === 0 && s.base > 0; });
    dropped.forEach(function (s) { notes.push(M.blocks[s.block].name + ' is at 0 nights, so it is out of the route.'); });
    stays = stays.filter(function (s) { return s.nights > 0; });
    var cur = M.trip.start;
    stays.forEach(function (st) { st.checkIn = cur; cur = add(cur, st.nights); st.checkOut = cur; });
    var total = stays.reduce(function (a, s) { return a + s.nights; }, 0);
    var balance = total - M.trip.nights;
    if (balance !== 0) conflicts.push({ kind: 'nights', level: 'problem', text: (balance > 0 ? 'Over by ' + balance : 'Short by ' + (-balance)) + ' night' + (Math.abs(balance) === 1 ? '' : 's') + '. The route has ' + total + ' of 30 nights.' });
    var gw = STAGE.s2 ? chosen(state, 's2').opt : {}, sado = STAGE.s3 ? chosen(state, 's3').opt : {};
    if (STAGE.s2 && STAGE.s3 && gw.port !== sado.entry) conflicts.push({ kind: 'port', level: 'problem', text: 'Gateway "' + gw.label + '" reaches ' + portName(gw.port) + ' but the Sado option enters from ' + portName(sado.entry) + '.', fix: { stage: 's2', to: gatewayFor(sado.entry) } });
    var r = { stays: stays, total: total, balance: balance, conflicts: conflicts, notes: notes, gateway: gw, sado: sado };
    r.days = buildDays(r, state);
    decideDays(r.days, state);
    r.tokyoFull = r.days.filter(function (x) { return x.type === 'tokyo'; }).length;
    if (r.tokyoFull < 3) conflicts.push({ kind: 'tokyo', level: 'problem', text: 'Only ' + r.tokyoFull + ' full Tokyo day' + (r.tokyoFull === 1 ? '' : 's') + '. The aim is at least three.' });
    M.events.forEach(function (ev) {
      if (ev.date || !r.stays.some(function (st) { return ev.near.indexOf(st.block) >= 0; })) return;
      if (!r.days.some(function (x) { return x.events.some(function (e) { return e.ev === ev && e.here; }); })) conflicts.push({ kind: 'event', level: 'warn', text: ev.title + ' is missed. No ' + ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][ev.weekday] + (ev.morning ? ' morning' : '') + ' in ' + ev.near.map(name).join(' or ') + '. ' + ev.fix });
    });
    r.days.forEach(function (x) { if (x.transfer && x.transfer.missing) conflicts.push({ kind: 'transfer', level: 'warn', text: 'No transfer data for ' + x.transfer.label + ' on ' + fmt(x.date) + '.' }); });
    r.laundry = laundry(r, state);
    if (r.laundry.longest > 5) conflicts.push({ kind: 'laundry', level: 'warn', text: 'Longest laundry gap is ' + r.laundry.longest + ' days, even with coin laundry.' });
    return r;
  }
  function portName(p) { return p === 'naoetsu' ? 'Naoetsu (Ogi ferry)' : 'Niigata (Ryotsu ferry)'; }
  function gatewayFor(entry) { return entry === 'naoetsu' ? 'kzstop' : 'niigatadirect'; }
  /* 'a|b' in a plan means: use a, or b when a is closed that day */
  function pickAlt(id, dt) { if (id.indexOf('|') < 0) return id; var xs = id.split('|'); for (var i = 0; i < xs.length; i++) if (P[xs[i]] && !closedOn(P[xs[i]], dt)) return xs[i]; return xs[0]; }

  function closedOn(place, isoS) {
    var c = place && place.closed; if (!c) return null;
    var w = wd(isoS), day = d(isoS).getUTCDate();
    if (c.weekdays && c.weekdays.indexOf(w) >= 0) return c.note || 'Closed ' + WD[w] + 'days';
    if (c.nth) for (var i = 0; i < c.nth.length; i++) { var n = c.nth[i]; if (n[1] === w && Math.ceil(day / 7) === n[0]) return c.note || 'Closed on this weekday of the month'; }
    if (c.dates && c.dates.indexOf(isoS) >= 0) return c.note || 'Closed on this date';
    return null;
  }

  function transferFor(from, to) {
    var key = from + '>' + to, t = M.transfers[key];
    var leg = t && t.leg ? LEG[t.leg] : null;
    if (!leg) R.legs.forEach(function (l) { if (!leg && l.pair === key) leg = l; });
    if (t && t.mode === 'car') leg = null; // a day by car never shows the public bus steps
    if (!t && !leg) return { key: key, label: name(from) + ' to ' + name(to), missing: true };
    t = t || {};
    var min = t.legPlusYen && t.min ? t.min : (leg && leg.totalMin ? leg.totalMin : t.min), yenV = t.mode === 'ferry' && t.yen != null ? t.yen : t.firm && leg && leg.fareYen ? leg.fareYen + (t.legPlusYen || 0) : (t.yen != null ? t.yen : leg && leg.fareYen);
    return { key: key, dep: t.dep || null, arr: t.arr || null, label: t.label || (name(from) + ' to ' + name(to)), customLabel: !!t.label, mode: t.mode || (leg && leg.steps[0].mode), min: min, yen: yenV, jr: !!t.jr, leg: leg,
      status: t.firm ? (t.status || (leg ? leg.status : 'judgement')) : 'judgement', estNote: t.note || '', firm: !!t.firm };
  }
  function name(b) { return b === 'narita' ? 'Narita Airport' : (M.blocks[b] ? M.blocks[b].name : b); }

  /* Put day templates on dates. Pinned plans first, then a small search that keeps weekday needs,
     avoids closed venues and keeps the template order where it can. */
  function assignTemplates(stay, state, dates) {
    var plan = M.plans[stay.block] || { days: [] }, tpls = (plan.days || []).filter(function (t) { return (!t.opts || t.opts.indexOf(stay.opt) >= 0) && !(t.skipIf && STAGE[t.skipIf.stage] && t.skipIf.opts.indexOf(chosen(state, t.skipIf.stage).opt.id) >= 0); }), out = {}, pins = state.dayPlan || {};
    var used = {};
    dates.forEach(function (dt) { var t = pins[dt] && findTpl(stay.block, pins[dt]); if (t) { out[dt] = t; used[t.id] = 1; } });
    var free = dates.filter(function (dt) { return !out[dt]; }), rest = tpls.filter(function (t) { return !used[t.id]; });
    function score(t, dt, k) {
      var w = wd(dt);
      if (t.needs && t.needs.indexOf(w) < 0) return null;
      var sc = 100 - k * 3;
      if (t.avoid && t.avoid.indexOf(w) >= 0) sc -= 40;
      (t.places || []).forEach(function (id) { if (P[id] && closedOn(P[id], dt)) sc -= 25; });
      return sc;
    }
    var best = { sc: -1, pick: [] };
    (function go(i, taken, sc, pick) {
      if (i === free.length) { if (sc > best.sc) best = { sc: sc, pick: pick.slice() }; return; }
      for (var k = 0; k < rest.length; k++) {
        if (taken[k]) continue;
        var v = score(rest[k], free[i], k); if (v == null) continue;
        var order = pick.length && pick[pick.length - 1] > k ? 2 : 0;
        taken[k] = 1; pick.push(k); go(i + 1, taken, sc + v - order, pick); pick.pop(); taken[k] = 0;
      }
      pick.push(-1); go(i + 1, taken, sc, pick); pick.pop();
    })(0, {}, 0, []);
    best.pick.forEach(function (k, i) { if (k >= 0) { out[free[i]] = rest[k]; used[rest[k].id] = 1; } });
    var unplaced = tpls.filter(function (t) { return !used[t.id]; }).map(function (t) { return { t: t, why: t.needs ? 'needs ' + t.needs.map(function (w) { return WD[w]; }).join(' or ') : 'no free day' }; });
    return { map: out, unplaced: unplaced };
  }
  function findTpl(block, id) { var pl = M.plans[block]; if (!pl) return null; for (var i = 0; i < pl.days.length; i++) if (pl.days[i].id === id || (pl.days[i].alt && pl.days[i].alt.id === id)) return pl.days[i]; return null; }
  function altsFor(block, id) {
    var pl = M.plans[block]; if (!pl || !pl.alts) return null;
    for (var k in pl.alts) { var group = [k].concat(pl.alts[k]); if (group.indexOf(id) >= 0) return group; }
    return null;
  }

  function stayPtWith(st, state) {
    if (!st) return null;
    var s = stayOf(st.block, state);
    if (s && s.lat != null && s.lng != null) return { id: 'custom:' + st.block, name: s.name, lat: +s.lat, lng: +s.lng };
    var p = s && s.place && P[s.place], c = R.centres.filter(function (z) { return z.block === st.block; })[0];
    return p && p.lat != null ? p : c || null;
  }
  function computeLiveKm(ids, startPt, endPt) {
    var G = (typeof window !== 'undefined' && window.NB_DRIVE && window.NB_DRIVE.seg) || {};
    var seq = [];
    if (startPt && startPt.lat != null) seq.push(startPt);
    (ids || []).forEach(function (id) { var p = P[id]; if (p && p.lat != null) seq.push(p); });
    if (endPt && endPt.lat != null && (!seq.length || seq[seq.length - 1].id !== endPt.id)) seq.push(endPt);
    var total = 0, est = 0;
    for (var k = 1; k < seq.length; k++) {
      var a = seq[k - 1], b = seq[k];
      if (a.id && b.id && FERRY_PAIRS[a.id] === b.id) continue;
      if (havPt(a, b) < 0.05) continue;
      var rk = roadGeoKm(a, b, G);
      if (rk != null) total += rk;
      else { total += havPt(a, b) * 1.32; est++; }
    }
    return { km: Math.round(total), est: est };
  }
  function bestBaseZone(day, nextDay, state) {
    if (!day) return null;
    var endPts = (day.places || []).map(function (id) { return P[id]; }).filter(function (p) { return p && p.lat != null; });
    var A = endPts.length ? endPts[endPts.length - 1] : null;
    var nxtPts = nextDay ? (nextDay.places || []).map(function (id) { return P[id]; }).filter(function (p) { return p && p.lat != null; }) : [];
    var B = nxtPts.length ? nxtPts[0] : null;
    if (!A && !B) return null;
    if (!B) B = A;
    if (!A) A = B;
    var span = havPt(A, B), strictOverlap = span <= 10;
    var t = strictOverlap ? 0.5 : 0.35;
    var lat = A.lat * (1 - t) + B.lat * t;
    var lng = A.lng * (1 - t) + B.lng * t;
    var curStay = day.night ? stayPtWith(day.night, state) : null;
    return {
      endStop: A.name,
      nextStop: B.name,
      spanKm: Math.round(span),
      radiusKm: 5,
      overlap: strictOverlap,
      lat: +lat.toFixed(5),
      lng: +lng.toFixed(5),
      distEndKm: Math.round(km(lat, lng, A.lat, A.lng)),
      distNextKm: Math.round(km(lat, lng, B.lat, B.lng)),
      curStayKm: curStay ? Math.round(km(lat, lng, curStay.lat, curStay.lng)) : null,
      mapsUrl: 'https://www.google.com/maps/search/hotels/@' + lat.toFixed(5) + ',' + lng.toFixed(5) + ',13z'
    };
  }
  var FERRY_PAIRS = { 'naoetsu-port': 'sado-ogi-port', 'sado-ogi-port': 'naoetsu-port', 'sado-ryotsu-port': 'niigata-port-terminal', 'niigata-port-terminal': 'sado-ryotsu-port' };
  var DAWN_FIRST = { 'hijiori-onsen-market': 1, 'hachinohe-tatehana': 1, 'tokyo-daikanyama-tsite': 1 };
  var DINNER_LAST = { 'tokyo-unatetsu': 1, 'tokyo-biryani-osawa': 1 };
  var TIMED_BARRIERS = { 'tsuruoka-tenjin': 1 };

  function havPt(a, b) {
    return (!a || !b || a.lat == null || b.lat == null) ? 0 : km(a.lat, a.lng, b.lat, b.lng);
  }
  function roadGeoKm(a, b, G) {
    if (!a || !b || a.lat == null || b.lat == null) return 0;
    if (havPt(a, b) < 0.05) return 0;
    var g = G[driveKey(a, b)];
    return g && g.km != null ? g.km : null;
  }

  function bestInsertIndex(ids, newId, startPt, endPt) {
    var e = P[newId];
    if (!e || e.lat == null) return ids.length;
    var minIdx = 0;
    if (ids.length && ids[0] === 'narita-t1') {
      minIdx = ids.length > 1 && ids[1] === 'narita-toho-shrine' ? 2 : 1;
    } else if (ids.length && DAWN_FIRST[ids[0]]) {
      minIdx = 1;
    }
    var maxIdx = ids.length && ((endPt && endPt.id && ids[ids.length - 1] === endPt.id) || DINNER_LAST[ids[ids.length - 1]]) ? ids.length - 1 : ids.length;
    if (minIdx > maxIdx) minIdx = maxIdx;
    var bestPos = maxIdx, bestCost = Infinity;
    for (var pos = minIdx; pos <= maxIdx; pos++) {
      var a = pos > 0 ? P[ids[pos - 1]] : startPt;
      var b = pos < ids.length ? P[ids[pos]] : endPt;
      if (a && b && FERRY_PAIRS[a.id] === b.id) continue;
      if (!a && !b) { if (0 < bestCost) { bestCost = 0; bestPos = pos; } continue; }
      var cost = a && b ? havPt(a, e) + havPt(e, b) - havPt(a, b) : havPt(a || b, e) * 2;
      if (cost < bestCost - 1e-6) { bestCost = cost; bestPos = pos; }
    }
    return bestPos;
  }

  function optimizeSegHav(segIds, segStart, segEnd) {
    var m = segIds.length;
    if (m <= 1) return segIds.slice();
    var pts = segIds.map(function (id) { return P[id]; });
    var startD = pts.map(function (p) { return segStart ? havPt(segStart, p) : 0; });
    var endD = pts.map(function (p) { return segEnd ? havPt(p, segEnd) : 0; });
    var distM = [];
    for (var i = 0; i < m; i++) {
      distM[i] = [];
      for (var j = 0; j < m; j++) distM[i][j] = i === j ? 0 : havPt(pts[i], pts[j]);
    }
    if (m <= 11) {
      var N = 1 << m;
      var dp = new Float64Array(N * m);
      var par = new Int8Array(N * m);
      for (var k = 0; k < dp.length; k++) { dp[k] = Infinity; par[k] = -1; }
      for (var i0 = 0; i0 < m; i0++) dp[(1 << i0) * m + i0] = startD[i0];
      for (var mask = 1; mask < N; mask++) {
        for (var u = 0; u < m; u++) {
          var cur = dp[mask * m + u];
          if (!isFinite(cur)) continue;
          for (var v = 0; v < m; v++) {
            if (mask & (1 << v)) continue;
            var nmask = mask | (1 << v);
            var nd = cur + distM[u][v];
            if (nd < dp[nmask * m + v] - 1e-6) {
              dp[nmask * m + v] = nd;
              par[nmask * m + v] = u;
            }
          }
        }
      }
      var best = Infinity, last = -1, full = N - 1;
      for (var lu = 0; lu < m; lu++) {
        var val = dp[full * m + lu] + endD[lu];
        if (val < best - 1e-6) { best = val; last = lu; }
      }
      var orderIdx = [];
      var cm = full, cu = last;
      while (cu !== -1) {
        orderIdx.push(cu);
        var p = par[cm * m + cu];
        cm ^= (1 << cu);
        cu = p;
      }
      orderIdx.reverse();
      return orderIdx.map(function (idx) { return segIds[idx]; });
    }
    function pathCostIdx(arr) {
      var tot = startD[arr[0]];
      for (var q = 0; q < arr.length - 1; q++) tot += distM[arr[q]][arr[q + 1]];
      tot += endD[arr[arr.length - 1]];
      return tot;
    }
    function twoOpt(arr) {
      var curArr = arr.slice(), improved = true, guard = 0;
      while (improved && guard++ < 60) {
        improved = false;
        for (var a = 0; a < curArr.length - 1; a++) {
          for (var b = a + 1; b < curArr.length; b++) {
            var before = (a > 0 ? distM[curArr[a - 1]][curArr[a]] : startD[curArr[a]]) + (b < curArr.length - 1 ? distM[curArr[b]][curArr[b + 1]] : endD[curArr[b]]);
            var after = (a > 0 ? distM[curArr[a - 1]][curArr[b]] : startD[curArr[b]]) + (b < curArr.length - 1 ? distM[curArr[a]][curArr[b + 1]] : endD[curArr[a]]);
            if (after < before - 1e-6) {
              var rev = curArr.slice(a, b + 1).reverse();
              for (var r = 0; r < rev.length; r++) curArr[a + r] = rev[r];
              improved = true;
            }
          }
        }
      }
      return curArr;
    }
    var origIdx = []; for (var oi = 0; oi < m; oi++) origIdx.push(oi);
    var nnIdx = [], usedNN = {};
    for (var step = 0; step < m; step++) {
      var bestK = -1, bestD = Infinity, prevI = step ? nnIdx[step - 1] : -1;
      for (var c = 0; c < m; c++) {
        if (usedNN[c]) continue;
        var dc = prevI < 0 ? startD[c] : distM[prevI][c];
        if (dc < bestD - 1e-6) { bestD = dc; bestK = c; }
      }
      usedNN[bestK] = 1; nnIdx.push(bestK);
    }
    var optA = twoOpt(origIdx), optB = twoOpt(nnIdx);
    var bestIdx = pathCostIdx(optB) < pathCostIdx(optA) - 1e-6 ? optB : optA;
    return bestIdx.map(function (idx) { return segIds[idx]; });
  }

  function polishSegRoad(segOrder, segStart, segEnd, G) {
    var arr = segOrder.slice(), m = arr.length, polishSavedKm = 0;
    if (m < 2) return { order: arr, savedKm: 0 };
    function windowRoad(sub, stPt, enPt) {
      var tot = 0;
      if (stPt) {
        var gs = roadGeoKm(stPt, P[sub[0]], G);
        if (gs === null) return null;
        tot += gs;
      }
      for (var i = 0; i < sub.length - 1; i++) {
        var gm = roadGeoKm(P[sub[i]], P[sub[i + 1]], G);
        if (gm === null) return null;
        tot += gm;
      }
      if (enPt) {
        var ge = roadGeoKm(P[sub[sub.length - 1]], enPt, G);
        if (ge === null) return null;
        tot += ge;
      }
      return tot;
    }
    for (var pass = 0; pass < 10; pass++) {
      var moved = false;
      for (var len = 2; len <= 3; len++) {
        for (var k = 0; k + len <= m; k++) {
          var endIdx = k + len - 1;
          var stPt = k > 0 ? P[arr[k - 1]] : segStart;
          var enPt = endIdx < m - 1 ? P[arr[endIdx + 1]] : segEnd;
          var curSub = arr.slice(k, endIdx + 1);
          var revSub = curSub.slice().reverse();
          var beforeR = windowRoad(curSub, stPt, enPt);
          if (beforeR === null) continue;
          var afterR = windowRoad(revSub, stPt, enPt);
          if (afterR === null) continue;
          if (afterR < beforeR - 0.2) {
            for (var r = 0; r < revSub.length; r++) arr[k + r] = revSub[r];
            polishSavedKm += (beforeR - afterR);
            moved = true;
          }
        }
      }
      if (!moved) break;
    }
    return { order: arr, savedKm: polishSavedKm };
  }

  function optimizeStopOrder(ids, startPt, endPt, opts) {
    opts = opts || {};
    var src = (ids || []).slice();
    if (src.length < 2 || opts.date === '2027-06-02') {
      return { order: src, curKm: 0, optKm: 0, savedKm: 0, changed: false };
    }
    var G = (typeof window !== 'undefined' && window.NB_DRIVE && window.NB_DRIVE.seg) || {};
    var pin = {};
    if (src[0] === 'narita-t1' || DAWN_FIRST[src[0]]) pin[0] = true;
    if (src[0] === 'narita-t1' && src[1] === 'narita-toho-shrine') pin[1] = true;
    if ((endPt && endPt.id && src[src.length - 1] === endPt.id) || DINNER_LAST[src[src.length - 1]]) pin[src.length - 1] = true;
    for (var i = 0; i < src.length; i++) {
      if (i + 1 < src.length && FERRY_PAIRS[src[i]] === src[i + 1]) { pin[i] = true; pin[i + 1] = true; }
      if (TIMED_BARRIERS[src[i]] || !P[src[i]] || P[src[i]].lat == null) pin[i] = true;
    }
    var optOrder = [], polishSavedKm = 0, idx = 0;
    while (idx < src.length) {
      if (pin[idx]) {
        optOrder.push(src[idx]);
        idx++;
        continue;
      }
      var endSeg = idx;
      while (endSeg < src.length && !pin[endSeg]) endSeg++;
      var segIds = src.slice(idx, endSeg);
      var segStart = idx > 0 ? (P[src[idx - 1]] && P[src[idx - 1]].lat != null ? P[src[idx - 1]] : startPt) : startPt;
      var segEnd = endSeg < src.length ? (P[src[endSeg]] && P[src[endSeg]].lat != null ? P[src[endSeg]] : endPt) : endPt;
      if (segIds.length >= 2) {
        var havOpt = optimizeSegHav(segIds, segStart, segEnd);
        var pol = polishSegRoad(havOpt, segStart, segEnd, G);
        polishSavedKm += pol.savedKm;
        pol.order.forEach(function (id) { optOrder.push(id); });
      } else {
        optOrder.push(segIds[0]);
      }
      idx = endSeg;
    }
    function measureSeq(seq) {
      var pts = [];
      if (startPt && startPt.lat != null) pts.push(startPt);
      seq.forEach(function (id) { if (P[id] && P[id].lat != null) pts.push(P[id]); });
      if (endPt && endPt.lat != null) pts.push(endPt);
      var havSum = 0, roadSum = 0, allRoad = true;
      for (var k = 0; k < pts.length - 1; k++) {
        havSum += havPt(pts[k], pts[k + 1]);
        var rk = roadGeoKm(pts[k], pts[k + 1], G);
        if (rk === null) allRoad = false;
        else roadSum += rk;
      }
      return { hav: havSum, road: allRoad ? roadSum : null };
    }
    var mCur = measureSeq(src), mOpt = measureSeq(optOrder);
    var curKm, optKm, savedKm;
    if (mCur.road !== null && mOpt.road !== null) {
      curKm = mCur.road;
      optKm = mOpt.road;
      savedKm = Math.max(0, curKm - optKm);
    } else {
      var havSaved = Math.max(0, (mCur.hav - mOpt.hav) * 1.35);
      savedKm = Math.max(havSaved, polishSavedKm);
      curKm = mCur.hav * 1.35;
      optKm = Math.max(0, curKm - savedKm);
    }
    var diff = optOrder.some(function (id, k) { return id !== src[k]; });
    var changed = diff && savedKm >= 0.5;
    return {
      order: changed ? optOrder : src,
      curKm: curKm,
      optKm: changed ? optKm : curKm,
      savedKm: changed ? savedKm : 0,
      changed: changed
    };
  }

  function buildDays(r, state) {
    var days = [], end = M.trip.end;
    var byDate = {};
    r.stays.forEach(function (st, i) {
      var full = [];
      for (var k = 1; k < st.nights; k++) { var dt = add(st.checkIn, k); if (dt < end) full.push(dt); }
      var kz = state.karuizawa && st.block === 'tokyo' && full.indexOf(state.karuizawa) >= 0 ? state.karuizawa : null;
      var a = assignTemplates(st, state, full.filter(function (x) { return x !== kz; }));
      st.unplaced = a.unplaced;
      st.full = full;
      byDate[st.checkIn] = byDate[st.checkIn] || {}; byDate[st.checkIn].arrive = st; byDate[st.checkIn].prev = r.stays[i - 1];
      full.forEach(function (dt) { byDate[dt] = { stay: st, tpl: a.map[dt] || null, karuizawa: dt === kz }; });
    });
    for (var i = 0; i <= M.trip.nights; i++) {
      var dt = add(M.trip.start, i), x = byDate[dt] || {}, day = { date: dt, i: i, wd: wd(dt), places: [], closures: [], events: [], leave: [] };
      day.night = null;
      r.stays.forEach(function (st) { if (st.checkIn <= dt && dt < st.checkOut) day.night = st; });
      if (i === M.trip.nights) {
        var last = r.stays[r.stays.length - 1];
        day.type = 'flight'; day.title = 'Flight day';
        day.transfer = transferFor(last ? last.block : 'tokyo', 'narita'.replace('narita', 'narita'));
        day.transfer = transferFor('tokyo', 'narita');
        if (last && last.block !== 'tokyo') r.conflicts.push({ kind: 'end', level: 'problem', text: 'The last night is not in Tokyo, so the airport morning is not low risk.' });
        day.plan = { title: 'Low-risk morning, then Narita', note: M.trip.airport, places: ['narita-t1'] };
        if (last && last.checkOut !== end) r.conflicts.push({ kind: 'end', level: 'problem', text: 'The last stay checks out on ' + fmt(last.checkOut) + ', not on the flight day.' });
      } else if (x.arrive) {
        var st = x.arrive, pl = M.plans[st.block] || {};
        day.type = i === 0 ? 'arrival' : 'transfer';
        day.transfer = transferFor(i === 0 ? 'narita' : x.prev.block, st.block);
        day.title = i === 0 ? 'Arrival day' : (day.transfer && day.transfer.customLabel ? day.transfer.label : 'Transfer day');
        day.plan = (pl.arriveOpt && pl.arriveOpt[st.opt]) || (pl.arriveFrom && pl.arriveFrom[i === 0 ? 'narita' : x.prev.block]) || pl.arrive || { title: 'Arrive in ' + name(st.block), places: [] };
        /* two versions of a travel day: the 9:00 plan, or the early one when it is pinned for this date */
        if (day.plan.alt && state.dayPlan && state.dayPlan[dt] === day.plan.alt.id) { var base = day.plan; day.plan = Object.assign({}, base, base.alt, { isAlt: true, base: base, transferLeg: null, transferNote: null, alt: null }); }
        if (day.plan.transferLeg && LEG[day.plan.transferLeg] && day.transfer && !day.transfer.missing) day.transfer = Object.assign({}, day.transfer, { leg: LEG[day.plan.transferLeg], estNote: day.plan.transferNote || day.transfer.estNote });
        var gwo = STAGE.s2 ? chosen(state, 's2').opt : {}, so = gwo.stopover && st.block === 'takada' && M.stopovers ? M.stopovers[gwo.stopover] : null;
        if (so) { day.stopover = so; day.plan = Object.assign({}, day.plan, { title: so.title + ', then Takada gangi and Sekaikan', places: so.places.concat(day.plan.places || []), pace: 'full', walk: 'about 8 km' }); }
        if (x.prev && M.plans[x.prev.block] && M.plans[x.prev.block].leave && !day.plan.noLeave) day.leave = M.plans[x.prev.block].leave.map(function (l) { return Object.assign({ from: x.prev.block }, l); });
      } else if (x.stay) {
        day.type = x.stay.block === 'tokyo' ? (x.karuizawa ? 'karuizawa' : 'tokyo') : 'full';
        day.title = x.karuizawa ? 'Karuizawa day trip, based in Tokyo' : x.stay.block === 'tokyo' ? 'Full Tokyo day' : 'Full day';
        day.plan = x.karuizawa ? { id: 'karuizawa', title: 'Karuizawa day trip (not a Tokyo city day)', places: ['karuizawa'], leg: 'day-tokyo-karuizawa', pace: 'full' } : (x.tpl || { title: 'Free day in ' + name(x.stay.block), places: [], free: true, pace: 'gentle' });
        /* two versions of a full day (the 9:00 plan, or the early one when it is pinned for this date) */
        if (day.plan.alt && state.dayPlan && state.dayPlan[dt] === day.plan.alt.id) { var b0 = day.plan; day.plan = Object.assign({}, b0, b0.alt, { id: b0.id, isAlt: true, base: b0, alt: null }); }
        day.stay = x.stay;
      } else {
        day.type = 'gap'; day.title = 'No bed planned'; day.plan = { title: 'No stay covers this night. Add a night in the night editor.', places: [] };
      }
      if (M.daily && dt <= '2027-06-11') {
        var routeDay, loop = chosen(state, 'r1').opt.id, shiz = chosen(state, 'shizuoka').opt.id, solo = chosen(state, 'solo').opt.id;
        if (dt <= '2027-05-30') routeDay = M.daily[loop][i];
        else if (dt <= '2027-06-03') {
          var sIdx = dt === '2027-05-31' ? 0 : +dt.slice(8);
          var sArr = Array.isArray(M.daily.shizuoka) ? M.daily.shizuoka : (M.daily.shizuoka[shiz] || M.daily.shizuoka.main);
          routeDay = sArr[sIdx];
          if (dt === '2027-05-31' && (loop === 'b' || loop === 'a' || loop === 'fujiqstart') && M.daily[loop] && M.daily[loop][13]) {
            routeDay = Object.assign({}, M.daily[loop][13], { note: M.daily[loop][13].note + ' Then Stage 2 (' + shiz + ') begins.' });
          }
        }
        else routeDay = M.daily.solo[solo][+dt.slice(8) - 4];
        if (routeDay) {
          day.plan = {title: routeDay.title, places: routeDay.places, note: routeDay.note, extras: routeDay.extras || [], startAt: routeDay.startAt || null, driveIn: !!routeDay.driveIn, stayMin: routeDay.stayMin || null, timed: routeDay.timed || null, earliest: routeDay.earliest || null, carQueue: routeDay.carQueue || null, lunchBefore: routeDay.lunchBefore || null, lunchAfter: routeDay.lunchAfter || null, pause: routeDay.pause || null, eat: routeDay.eat || null, short: routeDay.short || null, moved: routeDay.moved || null, rain: routeDay.rain || null};
          day.driveKm = routeDay.driveKm;
          day.tollYen = routeDay.tollYen || 0;
          day.ferry = routeDay.ferry || null;
        }
      }
      if ((day.plan.places || []).some(function (id) { return id.indexOf('|') >= 0; })) day.plan = Object.assign({}, day.plan, { places: day.plan.places.map(function (id) { return pickAlt(id, dt); }) });
      day.leave = day.leave.map(function (l) { return l.places ? Object.assign({}, l, { places: l.places.map(function (id) { return pickAlt(id, dt); }) }) : l; });
      var prevNight = null, pdt = add(dt, -1);
      r.stays.forEach(function (st) { if (st.checkIn <= pdt && pdt < st.checkOut) prevNight = st; });
      var carStages = (M.budget.car && M.budget.car.stages) || [];
      var carAM = dt <= '2027-06-03' && prevNight && carStages.indexOf(prevNight.stage) >= 0;
      var carPM = dt <= '2027-06-03' && day.night && carStages.indexOf(day.night.stage) >= 0;
      var startPt = carAM ? stayPtWith(prevNight, state) : null;
      var endPt = carPM ? stayPtWith(day.night, state) : null;
      var rawExtras = ((day.plan && day.plan.extras) || []).map(function (eid) { return pickAlt(eid, dt); });
      var ids = (day.plan.places || []).slice();
      day.leave.forEach(function (l) { (l.places || []).forEach(function (p) { if (ids.indexOf(p) < 0) ids.push(p); }); });
      day.added = [];
      Object.keys(state.places).forEach(function (id) {
        var s = state.places[id], pp = P[id];
        if (!pp || s.date !== dt || s.st === 'no' || ids.indexOf(id) >= 0) return;
        var bl = [pp.block].concat(pp.alsoBlocks || []);
        var fitsStay = r.stays.some(function (st) { return bl.indexOf(st.block) >= 0 && dt >= st.checkIn && dt <= st.checkOut; });
        if (rawExtras.indexOf(id) >= 0 || fitsStay) {
          var ins = bestInsertIndex(ids, id, startPt, endPt);
          ids.splice(ins, 0, id);
          day.added.push(id);
        }
      });
      /* Bases this day touches, and a key so an edit made for one route is not applied to another */
      var bset = [];
      day.leave.forEach(function (l) { if (bset.indexOf(l.from) < 0) bset.push(l.from); });
      [x.arrive && x.prev ? x.prev.block : null, day.night ? day.night.block : null, day.stay ? day.stay.block : null, day.type === 'flight' ? 'tokyo' : null].forEach(function (b) { if (b && bset.indexOf(b) < 0) bset.push(b); });
      day.blocks = bset;
      day.ctx = day.type + ':' + bset.join(',');
      var own = state.custom.filter(function (c) { return c.date === dt && ownLoc(c); }).map(function (c) { if (!P[c.id]) addOwn(c); return c.id; });
      day.custom = state.custom.filter(function (c) { return c.date === dt && !ownLoc(c); });
      day.late = [];
      var ed = (state.dayEdit || {})[dt];
      if (ed && ed.ctx !== day.ctx) { day.editStale = ed; ed = null; }
      if (ed) {
        var items = ed.items.filter(function (it) { return P[it.id] ? !P[it.id].own || own.indexOf(it.id) >= 0 : day.custom.some(function (c) { return c.id === it.id; }); }).map(function (it) { return Object.assign({}, it); });
        ids.concat(own).forEach(function (id) {
          var s = own.indexOf(id) >= 0 ? { date: dt } : state.places[id];
          if (P[id] && s && s.date === dt && !items.some(function (it) { return it.id === id; })) {
            var curIds = items.filter(function (it) { return P[it.id] && !it.late; }).map(function (it) { return it.id; });
            var ipos = bestInsertIndex(curIds, id, startPt, endPt);
            var itemIdx = items.length;
            if (ipos < curIds.length) itemIdx = items.findIndex(function (it) { return it.id === curIds[ipos]; });
            else if (curIds.length) {
              var lastId = curIds[curIds.length - 1];
              itemIdx = items.findIndex(function (it) { return it.id === lastId; }) + 1;
            }
            var refSlot = (items[Math.max(0, Math.min(itemIdx, items.length - 1))] || {}).slot || 'any';
            items.splice(itemIdx, 0, { id: id, slot: refSlot });
            if (day.added.indexOf(id) < 0) day.added.push(id);
          }
        });
        day.custom.forEach(function (c) { if (!items.some(function (it) { return it.id === c.id; })) items.push({ id: c.id, slot: 'any' }); });
        day.items = items; day.edited = true;
        ids = items.filter(function (it) { return P[it.id] && !it.late; }).map(function (it) { return it.id; });
        /* Dinner or supper after check-in: on the page and the map, but not part of the drive. */
        day.late = items.filter(function (it) { return P[it.id] && it.late; }).map(function (it) { return { id: it.id, meal: it.meal || 'dinner', early: it.early }; });
      } else if (day.added.length && dt <= '2027-06-03' && dt !== '2027-06-02' && (carAM || carPM)) {
        var optRes = optimizeStopOrder(ids, startPt, endPt, { date: dt });
        if (optRes.changed) ids = optRes.order;
      }
      if (!ed && own.length) { ids = ids.slice(); own.forEach(function (id) { if (ids.indexOf(id) < 0) ids.splice(Math.max(ids[0] === 'narita-t1' && day.type === 'arrival' ? 1 : 0, bestInsertIndex(ids, id, startPt, endPt)), 0, id); }); }
      day.places = ids.filter(function (id) { return P[id]; });
      if ((day.edited || day.added.length) && dt <= '2027-06-03' && (carAM || carPM)) {
        var live = computeLiveKm(day.places, startPt, endPt);
        day.baseDriveKm = day.driveKm;
        if (live.km > 0) { day.driveKm = live.km; day.kmEstimated = live.est > 0; }
      }
      day.extras = rawExtras.filter(function (id, k, a) { return P[id] && day.places.indexOf(id) < 0 && a.indexOf(id) === k; });
      day.places.forEach(function (id) { var c = closedOn(P[id], dt); if (c) day.closures.push({ id: id, text: P[id].name + ': ' + c }); });
      M.events.forEach(function (ev) {
        var nb = ev.morning ? prevNight : day.night;
        var hit = ev.date ? (dt >= ev.date && dt <= (ev.dateEnd || ev.date)) : (ev.weekday === day.wd && nb && ev.near.indexOf(nb.block) >= 0);
        if (!hit) return;
        var base = nb ? nb.block : 'tokyo';
        day.events.push({ ev: ev, here: ev.near.indexOf(base) >= 0 || day.places.indexOf(ev.place) >= 0, base: base });
      });
      day.cal = [];
      (M.calendar || []).forEach(function (c) {
        if (c.panelOnly) return;
        var hit = c.weekday != null ? day.wd === c.weekday : (dt >= c.from && dt <= c.to);
        if (!hit) return;
        var first = c.weekday == null && dt === (c.from > M.trip.start ? c.from : M.trip.start);
        day.cal.push({ c: c, full: first || !c.short || (c.fullOn || []).indexOf(dt) >= 0 });
      });
      day.legs = [];
      if (day.plan.leg && LEG[day.plan.leg]) day.legs.push(LEG[day.plan.leg]);
      days.push(day);
    }
    return days;
  }

  /* C7 part 2 (5 Dec 2026): Benny's hotel pick per base (state.hotel[block] = place id) replaces the draft stay
     everywhere the stay is read: laundry rule, budget, bookings, export and day cards. */
  var WASH = { 'in-room washer-dryer': 'inroom', 'in-room washer': 'inroom', inroom: 'inroom', 'coin laundry': 'coin', coin: 'coin', 'free shared washer': 'coin', none: 'none' };
  function hotelOk(block, id) {
    var p = typeof id === 'string' && P[id];
    return !!(p && p.hotel && !p.hotel.notForTrip && M.blocks[block] && (p.block === block || (p.alsoBlocks || []).indexOf(block) >= 0));
  }
  function hotelsFor(block) {
    return Object.keys(P).map(function (id) { return P[id]; })
      .filter(function (p) { return hotelOk(block, p.id); })
      .sort(function (a, b) { return rank(a) - rank(b) || (a.name < b.name ? -1 : 1); });
    function rank(p) { return WASH[p.hotel.washer] === 'inroom' ? 0 : p.hotel.laundryService === 'yes' ? 1 : 2; }
  }
  function stayOf(block, state) {
    var base = M.blocks[block].stay;
    var ch = state && state.customHotel && state.customHotel[block];
    if (ch && ch.name) {
      var hasRate = ch.rateYen != null && ch.rateYen !== '' && !isNaN(+ch.rateYen);
      return {
        place: null,
        name: ch.name,
        url: ch.url || '',
        lat: ch.lat != null && ch.lat !== '' && !isNaN(+ch.lat) ? +ch.lat : null,
        lng: ch.lng != null && ch.lng !== '' && !isNaN(+ch.lng) ? +ch.lng : null,
        room: ch.room || 'Custom accommodation (3 separate beds or 2 twin beds)',
        washer: ch.washer || 'unknown',
        halfBoard: !!ch.halfBoard,
        rateYen: hasRate ? Math.round(+ch.rateYen) : base.rateYen,
        rateStatus: hasRate ? 'actual' : 'estimate',
        rateNote: ch.note || 'Custom accommodation you entered.',
        booking: ch.url || '',
        custom: true
      };
    }
    var id = state && state.hotel && state.hotel[block], p = hotelOk(block, id) ? P[id] : null;
    if (!p || !p.hotel) {
      var bp = base.place && P[base.place];
      var extra = {};
      if (bp && bp.hotel) {
        if (bp.hotel.laundryService === 'yes' && !base.service) { extra.service = true; extra.serviceNote = bp.hotel.laundryServiceNote || ''; }
        if (!base.toilet && bp.hotel.toilet) extra.toilet = bp.hotel.toilet;
        if (base.halfBoard == null && bp.hotel.halfBoard != null) extra.halfBoard = !!bp.hotel.halfBoard;
      }
      return Object.keys(extra).length ? Object.assign({}, base, extra) : base;
    }
    var h = p.hotel, own = h.rateYen != null;
    return { place: p.id, name: p.name, room: h.room || '', toilet: h.toilet, washer: WASH[h.washer] || 'unknown',
      halfBoard: h.halfBoard != null ? !!h.halfBoard : /half.board|1泊2食|dinner included|breakfast and dinner/i.test((h.room || '') + ' ' + (h.rateNote || '')),
      washNote: (h.washer === 'in-room washer' ? 'Washer in the room, no dryer in the room. ' : h.washer === 'free shared washer' ? 'Free shared washer. ' : '') + (h.drying ? 'Drying: ' + h.drying : ''),
      rateYen: own ? h.rateYen : base.rateYen, rateStatus: own ? (p.status || 'dated') : (base.rateYen != null ? 'judgement' : null),
      rateNote: own ? (h.rateNote || '') : 'Planning figure from the draft stay, not this hotel. ' + (h.rateNote || 'No checked rate for this hotel yet.'),
      rateDraft: !own && base.rateYen != null, service: h.laundryService === 'yes', serviceNote: h.laundryServiceNote || '', chosen: true, booking: h.booking || null };
  }
  function washShort(w, svc) { return (svc === 'yes' ? (w === 'in-room washer-dryer' || w === 'in-room washer' ? '' : 'laundry service, ') : '') + ({ 'in-room washer-dryer': 'washer-dryer in room', 'in-room washer': 'washer in room, no dryer', 'coin laundry': 'coin laundry', 'free shared washer': 'shared washer', 'none': 'no laundry' }[w] || 'laundry not checked'); }

  function laundry(r, state) {
    var nights = [];
    for (var i = 0; i < M.trip.nights; i++) {
      var dt = add(M.trip.start, i), st = null;
      r.stays.forEach(function (s) { if (s.checkIn <= dt && dt < s.checkOut) st = s; });
      var stay = st && stayOf(st.block, state), f = stay ? stay.washer : 'none';
      if (stay && stay.service && f !== 'inroom' && add(dt, 1) < st.checkOut) f = 'service';   /* hand in next morning, back that evening */
      nights.push({ i: i, date: dt, block: st && st.block, f: f, note: stay ? (f === 'service' ? stay.serviceNote || '' : stay.washNote || '') : '' });
    }
    /* Benny's rule (4 Dec 2026, changed 5 Dec 2026): a washer in the room at least every 5 days, unless that costs
       "a hefty amount of money" more. Then hotel coin laundry is fine. A wash at least every 5 days either way. */
    function facility(n) { return n.f === 'inroom' || n.f === 'service' || n.f === 'coin'; }
    function nextUsable(i) { for (var j = i + 1; j < nights.length; j++) if (facility(nights[j]) && state.wash[nights[j].date] !== false) return j; return M.trip.nights; }
    var last = 0, washes = [];
    nights.forEach(function (n, i) {
      var manual = state.wash[n.date], gap = i - last, wash = false;
      if (manual === true) wash = true;
      else if (manual === false) wash = false;
      else if (n.f === 'inroom' || n.f === 'service') wash = gap >= 3 || (gap >= 1 && nextUsable(i) - last > 5);
      /* coin: only on the last night that keeps the gap at 5 days or less */
      else if (n.f === 'coin') wash = gap >= 1 && nextUsable(i) - last > 5;
      n.wash = wash; n.manual = manual != null;
      n.lastResort = wash && !n.manual && n.f === 'coin';   /* chosen by the fallback rule, not by Benny */
      n.ownPlan = wash && n.manual && !facility(n);          /* Benny's own wash on a night with no known laundry */
      if (wash) { washes.push(n); last = i; }
    });
    function gapsOf(idx) {
      var out = [], prev = 0;
      idx.forEach(function (i) { out.push({ from: add(M.trip.start, prev), to: nights[i].date, days: i - prev, a: prev, b: i }); prev = i; });
      out.push({ from: add(M.trip.start, prev), to: M.trip.end, days: M.trip.nights - prev, a: prev, b: M.trip.nights });
      return out;
    }
    var gaps = gapsOf(washes.map(function (w) { return w.i; }));
    var longest = Math.max.apply(null, gaps.map(function (g) { return g.days; }));
    var accessGaps = gapsOf(nights.filter(facility).map(function (n) { return n.i; }));
    var longestAccess = Math.max.apply(null, accessGaps.map(function (g) { return g.days; }));
    gaps.forEach(function (g) {
      if (g.days <= 5) return;
      /* only nights with laundry that are not set to skip */
      var opts = nights.filter(function (n) { return n.i > g.a && n.i < g.b && facility(n) && state.wash[n.date] !== false; });
      var need = Math.ceil(g.days / 5) - 1;
      var pick = opts.filter(function (n) { return n.i <= g.a + 5; }).pop() || opts[0];
      g.fix = pick ? (need > 1 ? 'Plan at least ' + need + ' washes in this stretch. ' : '') + 'Wash on ' + fmt(pick.date) + ' (' + name(pick.block) + ', ' + facLabel(pick.f) + ').' :
        'No usable laundry in this stretch (or every laundry night is set to skip). Choose a hotel with laundry or find a town coin laundry near the hotel.';
    });
    return { nights: nights, washes: washes, gaps: gaps, longest: longest, accessGaps: accessGaps, longestAccess: longestAccess,
      coinCount: washes.filter(function (w) { return w.f === 'coin'; }).length };
  }
  function stayLaundry(s) { return facLabel(s.washer) + (s.service && s.washer !== 'inroom' ? ' and a hotel laundry service' : ''); }
  function facLabel(f) { return { inroom: 'in-room washer', service: 'hotel laundry service', coin: 'shared coin laundry', none: 'no laundry', unknown: 'laundry not checked' }[f] || f; }

  function hasIkawaRail(x) { return x && x.places && (x.places.indexOf('senzu-station') >= 0 || (x.places.indexOf('okuoikojo-station') >= 0 && !(x.plan && x.plan.driveIn))); }
  function isLocalTransitDay(x) { return x && x.date > '2027-06-03'; }
  function budget(r, state, o) {
    var B = M.budget, act = state.budget.actual || {}, fx = +state.budget.fx || B.fx, lines = [], nd = (o && o.days) || 31;
    var localNd = r.days.filter(isLocalTransitDay).length;
    var ikawaDay = r.days.filter(hasIkawaRail)[0];
    function line(id, label, yenV, status, note, group) {
      var a = act[id];
      if (a != null && a !== '') lines.push({ id: id, label: label, yen: Math.round(+a), status: 'actual', note: 'You entered this. Planning figure was ' + yen(yenV) + '.', group: group });
      else lines.push({ id: id, label: label, yen: yenV, status: yenV == null ? 'unknown' : status, note: note, group: group });
    }
    r.stays.forEach(function (st) {
      var s = stayOf(st.block, state), rate = s.rateYen;
      var bk = state.bookings && state.bookings['stay:' + st.block], bp = bk && bk.price;
      var hasPaid = bp != null && bp !== '' && !isNaN(+bp) && +bp >= 0;
      var defYen = hasPaid ? Math.round(+bp) : rate == null ? null : rate * st.nights;
      var defSt = hasPaid ? 'booked' : s.custom ? 'actual' : (s.rateStatus === 'official-latest' || s.rateStatus === 'pub2027') ? 'quoted' : 'estimate';
      var defNote = hasPaid ? 'Your paid room price from Bookings.' : s.rateNote || '';
      line('room:' + st.block, 'Room: ' + s.name + ', ' + st.nights + ' night' + (st.nights > 1 ? 's' : ''), defYen, defSt, defNote, 'Rooms');
    });
    var rail = 0, railQ = true, kz = 0, missingLegs = [];
    var nT = 0, nE = 0;
    r.days.forEach(function (x) { if (x.transfer) { nT++; if (!x.transfer.missing) rail += x.transfer.yen || 0; else missingLegs.push(x.transfer.label); if (x.transfer.missing || !x.transfer.firm) { railQ = false; nE++; } } });
    if (B.car) {
      var cst = STAGE[B.car.stage] ? chosen(state, B.car.stage).opt.id : null, cv = (B.car.variants && B.car.variants[cst]) || B.car;
      if (r.stays.some(function (s) { return B.car.stages.indexOf(s.stage) >= 0; })) {
        line('car', 'Niconico rental car, paid share', Math.round(cv.totalYen / B.car.share), cv.status || 'booked', cv.note, 'Travel');
        var kmPerL = (cv.fuelKmPerL || B.car.fuelKmPerL) || 17.5, yenPerL = (cv.fuelYenPerL || B.car.fuelYenPerL) || 174;
        var fuel = r.days.reduce(function (sum, x) { return sum + (x.driveKm ? Math.round(x.driveKm / kmPerL * yenPerL / (x.date <= '2027-05-30' ? 3 : 2)) : 0); }, 0);
        line('fuel', 'Fuel, your share', fuel, 'estimate', cv.fuelNote || B.car.fuelNote || 'Planning estimate.', 'Travel');
        var tolls = r.days.reduce(function (sum, x) { return sum + Math.round(tollOf(x, state) / (x.date <= '2027-05-30' ? 3 : 2)); }, 0);
        line('tolls', 'ETC tolls, your share', tolls, 'estimate', cv.tollNote || B.car.tollNote || 'ETC tolls per car, split 3 ways to 30 May and 2 ways from 31 May to 3 June. Cash tolls at the Zao Highline (¥600) and the Shiraito road (¥500) are in it.', 'Travel');
        var pk = r.days.reduce(function (a, x) { var q = parkYen(x, state); return a + (q ? Math.round(q / (x.date <= '2027-05-30' ? 3 : 2)) : 0); }, 0);
        if (pk) line('parking', 'Parking, your share', pk, 'estimate', 'Hotels and stops with a fee on a page, split 3 ways to 30 May and 2 ways after. Stops marked "Fee not checked" are not in it.', 'Travel');
      }
    }
    line('transfers', 'Trains and Sado car ferries, your share', rail, 'estimate', 'Ferries use a dated car fare divided by three.' + (r.days.some(function (x) { return x.transfer && x.transfer.mode !== 'ferry'; }) ? ' Solo trains use planning estimates, not researched yet.' : '') + (missingLegs.length ? ' Missing fares for ' + missingLegs.join(', ') + ' (counted as ¥0).' : ''), 'Travel');
    if (ikawaDay) line('ikawa', 'Ikawa Line, two trips', 7000, 'quoted', 'Official page, read 13 Dec 2026: a flat ¥3,500 per adult for each ride, booked ahead. Two rides, there and back.', 'Travel');
    var outing = 0; r.days.forEach(function (x) { x.legs.forEach(function (l) { if (l.fareYen) outing += l.fareYen; }); outing += outYen(x); if (x.type === 'karuizawa') kz = 1; });
    var outNotes = (M.outFares || []).filter(function (o) { return r.days.some(function (x) { return outOn(o, x); }); }).map(function (o) { return o.t; });
    var stopY = 0, stopN = ''; r.days.forEach(function (x) { if (x.stopover) { stopY += x.stopover.extraYen + x.stopover.lockerYen; stopN = x.stopover.costNote || stopN; } });
    if (stopY) line('stopover', 'Karuizawa stop: split express ticket and locker', stopY, 'estimate', stopN || 'Planning estimate. Price the split ticket on Eki-net.', 'Travel');
    line('outings', 'Day outing fares with a known fare', outing, 'estimate', (outNotes.length ? outNotes.join(' ') + ' ' : '') + 'Other outings are in local transport.', 'Travel');
    line('local', 'Local buses, metro and monorail (' + localNd + ' non-car days)', B.localPerDay * localNd, 'estimate', yen(B.localPerDay) + ' a day on car-free days only (4 to 17 June).', 'Travel');
    line('taxi', 'Taxis and contingency rides', B.taxiYen, 'estimate', 'No plan relies on a taxi. This is a reserve.', 'Travel');
    var hb = r.stays.filter(function (s) { return stayOf(s.block, state).halfBoard; }).reduce(function (a, s) { return a + s.nights; }, 0);
    line('meals', 'Meals, cafés and snacks', B.mealsPerDay * nd - B.dinnerYen * hb, 'estimate', yen(B.mealsPerDay) + ' a day' + (hb ? ', minus ' + yen(B.dinnerYen) + ' dinner on ' + hb + ' half-board night' + (hb > 1 ? 's' : '') + ' so it is not counted twice' : '') + '.', 'Daily');
    var fees = 0, seenP = {};
    r.days.forEach(function (x) { x.places.forEach(function (id) { if (!seenP[id] && feeOf(id) && !skipped(state, x, id)) { fees += feeOf(id); seenP[id] = 1; } }); });
    line('fees', 'Admissions, boats, railbike and baths', fees, 'estimate', 'Sum of fees for places on your day plans and picks. Meals, parking and tolls are in their own lines.', 'Daily');
    if (r.days.some(function (x) { return x.places.indexOf('fujiq-highland') >= 0; })) line('fujiq', 'Fuji-Q Highland One Day Pass', 7900, 'estimate', 'One Day Pass 6,000 to 7,900 yen by date (official page, 13 Dec 2026). The May 2027 price is not out yet.', 'Daily');
    line('luggage', 'Luggage forwarding and lockers', B.luggageYen, 'estimate', B.luggageNote || 'Yamato to Niigata plus station lockers.', 'Daily');
    line('data', 'Mobile data (eSIM)', B.dataYen, 'estimate', '', 'Daily');
    line('laundry', 'Coin laundry', r.laundry.coinCount * B.washYen, 'estimate', r.laundry.coinCount + ' coin wash' + (r.laundry.coinCount === 1 ? '' : 'es') + ' at about ' + yen(B.washYen) + '.', 'Daily');
    var svc = r.laundry.washes.filter(function (w) { return w.f === 'service'; }).length;
    if (svc) line('laundry-service', 'Hotel laundry service', null, 'unknown', svc + ' wash' + (svc === 1 ? '' : 'es') + ' by the hotel. No hotel page lists a price, so type what you pay.', 'Daily');
    line('contingency', 'Disruption contingency', B.contingencyYen, 'estimate', 'Ferry cancellation, a missed bus, an extra night.', 'Reserve');
    var groundYen = 0, unknown = [];
    lines.forEach(function (l) { if (l.yen == null) unknown.push(l.label); else groundYen += l.yen; });
    if (missingLegs.length) unknown.push('Unpriced transfer legs (' + missingLegs.join(', ') + ')');
    var ins = act.insurance != null && act.insurance !== '' ? +act.insurance : B.insuranceSgd;
    var flight = state.budget.flightSgd;
    function total(rate) { return groundYen / rate + ins; }
    var toyokoSave = Math.round(r.stays.filter(function (s) { return /Toyoko/.test(stayOf(s.block, state).name); }).reduce(function (a, s) { return a + (stayOf(s.block, state).rateYen || 0) * s.nights * 0.05; }, 0));
    var hasSadoFerry = r.days.some(function (x) { return x.transfer && x.transfer.mode === 'ferry' && x.date <= '2027-05-30'; });
    var cuts = [
      { label: 'Eat for ¥4,200 a day, with the hotel breakfasts and roadside lunches', yen: (B.mealsPerDay - 4200) * (nd - hb) },
      /* 24 Dec 2026: the May 2027 ETC discount, a smaller car and a Kyushu pass were taken out, as no page proves them. */
      { label: 'Sadomaru Club fare on both Sado ferries, your third (2026 fares)', yen: hasSadoFerry ? 4000 : 0 },
      { label: 'Toyoko Inn Club, 5 percent off your own room, after the ¥1,500 to join', yen: toyokoSave - 1500 },
      { label: 'Drive to the Okuoikojo lookout for free instead of the ¥7,000 Ikawa Line', yen: ikawaDay ? 7000 : 0 }
    ];
    var tk = r.stays.filter(function (s) { return s.block === 'tokyo'; })[0];
    if (tk) {
      /* Both prices must be for the same nights and the same plan, so the saving is not stretched to nights without a price. */
      var tokyoStay = stayOf('tokyo', state), q2 = /¥([\d,]+) for (\d+) to (\d+) Jun.*standard double without a washer is ¥([\d,]+)/.exec(tokyoStay.rateNote || ''), yn = function (s) { return Number(s.replace(/,/g, '')); };
      if (q2) cuts.push({ label: 'Tokyo standard double without a washer, with coin laundry (the ' + (q2[3] - q2[2]) + ' nights with a price)', yen: yn(q2[1]) - yn(q2[4]) });
    }
    var sp = southPass(r); if (sp) cuts.push({ label: 'JR Southern Kyushu pass, 3 days from ' + fmt(sp.from), yen: sp.save });
    if (kz) cuts.push({ label: 'Skip Karuizawa', yen: 11860 });
    cuts = cuts.filter(function (c) { return c.yen > 0; });
    var cutYen = cuts.reduce(function (a, c) { return a + c.yen; }, 0);
    return { lines: lines, fx: fx, groundYen: groundYen, groundSgd: total(fx), insurance: ins, flight: flight,
      allIn: flight == null ? null : total(fx) + flight, low: total(B.fxLow) + (flight || 0), high: total(B.fxHigh) + (flight || 0),
      unknown: unknown, cuts: cuts, lowerYen: groundYen - cutYen, lowerSgd: (groundYen - cutYen) / fx + ins + (flight || 0), pass: passCheck(r), south: sp };
  }

  /* C9 (5 Dec 2026): the budget split by day. Same planning figures as budget(). A room figure you typed is
     spread over its nights. Trip-wide items (taxi reserve, luggage, data, contingency, insurance, flights) stay apart,
     and category figures you typed for other lines are not split by day, so the gap is shown, never hidden. */
  /* A stop you skip (Easier day) costs nothing. */
  function skipped(state, x, id) { return ((state && state.stopStatus) || {})[x.date + ':' + id] === 'skip'; }
  function parkYen(x, state) {
    if (!M.budget.car || x.date > '2027-06-03') return 0;
    var y = x.places.reduce(function (a, id) { var f = skipped(state, x, id) ? 0 : (M.parkFees || {})[id]; return a + (typeof f === 'number' ? f : 0); }, 0), s = x.night && stayOf(x.night.block, state), m = s && /Parking is ¥([\d,]+) a night/.exec(((M.stayRules || {})[s.name] || {}).p || '');
    var h = s && (M.parkHotels || {})[s.name]; return y + (s ? (typeof h === 'number' && h) || (m ? +m[1].replace(/,/g, '') : 0) : 0);
  }
  function outOn(o, x) { return o.leg ? !!x.transfer && x.transfer.key === o.leg : x.places.indexOf(o.need) >= 0; }
  function outYen(x) { return (M.outFares || []).reduce(function (a, o) { return a + (outOn(o, x) ? o.yen : 0); }, 0); }
  /* Meals at a food stop are in the daily meal money, and some fees are in another line, so they are not added twice. */
  function feeOf(id) { var p = P[id]; return !p || (M.feeElsewhere || {})[id] || (p.types || [])[0] === 'food' ? 0 : p.feeYen || 0; }
  function tollOf(x, state) { return (x.tollYen || 0) + (M.budget.car && x.date <= '2027-06-03' ? x.places.reduce(function (a, id) { return a + (skipped(state, x, id) ? 0 : (M.stopTolls || {})[id] || 0); }, 0) : 0); }
  /* The 3-day Southern Kyushu pass against the single tickets, when the Shinkansen and Ibusuki fall inside three days. */
  function southPass(r) {
    var q = M.southPass, a = q && r.days.filter(function (x) { return x.transfer && x.transfer.key === 'kumamoto>kagoshima' && x.transfer.yen; })[0], b = a && r.days.filter(function (x) { return outYen(x) && x.date >= a.date && diff(a.date, x.date) < q.days; })[0];
    return b ? { from: a.date, to: add(a.date, q.days - 1), rail: a.transfer.yen, out: outYen(b), yen: q.yen, save: a.transfer.yen + outYen(b) - q.yen, u: q.u } : null;
  }
  function budgetByDay(r, state) {
    var B = M.budget, act = state.budget.actual || {}, fx = +state.budget.fx || B.fx, seenP = {}, rows = [], run = 0, sum = 0, cov = {}, ukawaUsed = 0, fujiqUsed = 0;
    var full = budget(r, state), LY = {}; full.lines.forEach(function (l) { LY[l.id] = l.yen; });
    var coin = {}; r.laundry.washes.forEach(function (w) { if (w.f === 'coin') coin[w.date] = 1; });
    function a(id, v) { return act[id] != null && act[id] !== '' ? +act[id] : v; }
    r.days.forEach(function (x) {
      var nt = x.night, s = nt && stayOf(nt.block, state), p = { room: 0, travel: 0, food: 0, fees: 0 }, unknown = [], mine = false;
      if (nt) {
        var ra = act['room:' + nt.block], bk = state.bookings && state.bookings['stay:' + nt.block], bp = bk && bk.price;
        var ra2 = (ra != null && ra !== '') ? ra : (bp != null && bp !== '' && !isNaN(+bp) && +bp >= 0 ? bp : null);
        if (ra2 != null) {
          var all = Math.round(+ra2), each = Math.floor(all / nt.nights), k = 0;
          while (add(nt.checkIn, k) < x.date) k++;
          p.room = each + (k < all - each * nt.nights ? 1 : 0); mine = true;
        }
        else if (s.rateYen == null) unknown.push('room rate');
        else p.room = s.rateYen;
      }
      if (x.transfer && !x.transfer.missing) p.travel += x.transfer.yen || 0;
      else if (x.transfer) unknown.push('transfer fare');
      var kmPerL = (B.car && B.car.fuelKmPerL) || 17.5, yenPerL = (B.car && B.car.fuelYenPerL) || 174;
      p.travel += Math.round(parkYen(x, state) / (x.date <= '2027-05-30' ? 3 : 2));
      p.travel += Math.round(tollOf(x, state) / (x.date <= '2027-05-30' ? 3 : 2));
      if (x.driveKm) p.travel += Math.round(x.driveKm / kmPerL * yenPerL / (x.date <= '2027-05-30' ? 3 : 2));
      if (x.date === '2027-05-18' && LY.car != null) p.travel += LY.car;
      if (hasIkawaRail(x) && LY.ikawa != null && !ukawaUsed) { p.travel += LY.ikawa; ukawaUsed = 1; }
      x.legs.forEach(function (l) { if (l.fareYen) p.travel += l.fareYen; }); p.travel += outYen(x);
      if (x.stopover) p.travel += x.stopover.extraYen + x.stopover.lockerYen;
      if (isLocalTransitDay(x)) p.travel += B.localPerDay;
      p.food = B.mealsPerDay - (nt && s.halfBoard ? B.dinnerYen : 0);
      x.places.forEach(function (id) { if (!seenP[id] && feeOf(id) && !skipped(state, x, id)) { p.fees += feeOf(id); seenP[id] = 1; } });
      if (x.places.indexOf('fujiq-highland') >= 0 && !fujiqUsed) { p.fees += LY.fujiq != null ? LY.fujiq : 7900; fujiqUsed = 1; }
      if (coin[x.date]) p.fees += B.washYen;
      if (nt) cov['room:' + nt.block] = (cov['room:' + nt.block] || 0) + p.room;
      var tot = p.room + p.travel + p.food + p.fees;
      sum += tot; run += tot;
      rows.push({ date: x.date, block: nt ? nt.block : (x.stay ? x.stay.block : null), title: x.title, stay: s ? s.name : null, parts: p, yen: tot,
        roomQuoted: !!(s && !s.rateDraft && (s.rateStatus === 'official-latest' || s.rateStatus === 'pub2027')), runSgd: run / fx, unknown: unknown, mine: mine, coin: !!coin[x.date] });
    });
    var wide = a('taxi', B.taxiYen) + a('luggage', B.luggageYen) + a('data', B.dataYen) + a('contingency', B.contingencyYen);
    var roomGap = 0, WIDE = ['taxi', 'luggage', 'data', 'contingency'], roomLines = {};
    full.lines.forEach(function (l) { if (/^room:/.test(l.id) && l.yen != null) roomLines[l.id] = (roomLines[l.id] || 0) + l.yen; });
    Object.keys(roomLines).forEach(function (id) { roomGap += roomLines[id] - (cov[id] || 0); });
    var other = full.groundYen - sum - wide - roomGap;
    var typed = full.lines.some(function (l) { return l.status === 'actual' && !/^room:/.test(l.id) && WIDE.indexOf(l.id) < 0; });
    var top = rows.slice().sort(function (x, y) { return y.yen - x.yen; }).slice(0, 3).map(function (x) { return x.date; });
    return { rows: rows, daysYen: sum, wideYen: wide, roomGapYen: roomGap, otherYen: other, otherTyped: typed, groundYen: full.groundYen, fx: fx, top: top,
      maxYen: Math.max.apply(null, rows.map(function (x) { return x.yen; }).concat([1])) };
  }

  function passCheck(r) {
    var per = r.days.map(function (x) {
      if (x.date < '2027-05-31' || !x.transfer) return 0;
      var t = x.transfer;
      if (t.key === 'juniko>odate' || t.key === 'ito>tokyo') return t.yen || 0;
      if (!t.jr || !t.yen) return 0;
      if (t.leg && t.leg.steps.some(function (s) { return s.operator && s.operator !== 'JR East' && s.mode !== 'walk'; })) return 0;
      return t.yen;
    });
    function best(n) { var m = 0, at = 0; for (var i = 0; i + n <= per.length; i++) { var s = 0; for (var k = i; k < i + n; k++) s += per[k]; if (s > m) { m = s; at = i; } } return { yen: m, from: add(M.trip.start, at), to: add(M.trip.start, at + n - 1) }; }
    var b5 = best(5), b10 = best(10);
    return { five: b5, ten: b10, verdict: (b10.yen ? '' : 'No pass needed on this route. ') + 'This check includes priced solo JR East transfers. JR portions of mixed-operator fares and day trips are not separately priced in the model, so compare the full eligible fares before buying.' };
  }

  /* The page where a person books this bed. Only web links count. */
  function stayLink(s) { var p = s && s.place && P[s.place], u = s && (s.booking || s.url || (p && p.hotel && p.hotel.booking)) || ''; return /^https?:\/\//i.test(u) ? u : ''; }
  function linkName(u) { return /rakuten/i.test(u) ? 'Page on Rakuten' : /airbnb/i.test(u) ? 'Page on Airbnb' : /booking\.com/i.test(u) ? 'Page on Booking.com' : /489ban|489pro|tabichat/i.test(u) ? 'Booking page' : 'Official page'; }
  function bookings(r, state) {
    var out = [];
    r.stays.forEach(function (st) { var s = stayOf(st.block, state); out.push({ id: 'stay:' + st.block, kind: 'Room', title: s.name, when: fmt(st.checkIn) + ' for ' + st.nights + ' night' + (st.nights > 1 ? 's' : ''), note: (s.room ? s.room + '. ' : '') + (s.rateNote || '') + (st.block === 'ito' ? ' Check the June 2027 calendar on the official site.' : ''), status: s.rateStatus, url: stayLink(s), urlText: s.custom ? 'Your link' : linkName(stayLink(s)) }); });
    /* Road trip bookings: the paid rental, Sado ferries and Ikawa Line. */
    var CAR = M.budget.car;
    if (CAR) {
      var c0 = r.stays.filter(function (s) { return CAR.stages.indexOf(s.stage) >= 0; })[0];
      if (c0) { out.push({ id: 'car', kind: 'Car', title: CAR.label, when: 'Booked and paid. Pick up at Narita at 13:30 on 18 May.', date: '2027-05-18', at: '13:30 JST', note: 'Each person paid ¥39,644. YR returns the car at Narita at 13:30 on 4 June. Confirm rental permission for the Sado ferries.', status: 'booked' }); }
    }
    r.days.forEach(function (x) {
      var t = x.transfer; if (!t || t.mode !== 'ferry' || x.date >= '2027-05-31') return;
      var fo = addMonths(x.date, -2);
      out.push({ id: 'ferry:' + t.key, kind: 'Ferry', title: (t.customLabel ? 'Sado Kisen: ' + t.label : 'Sado Kisen car ferry, ' + t.label) + ', ' + fmt(x.date), when: 'Booking opens two months ahead, about ' + fmt(fo, true) + '.', date: fo, note: 'Check rental permission first. ' + t.estNote, status: t.status, url: 'https://www.sadokisen.co.jp/ticket', urlText: 'Book online' });
    });
    r.days.forEach(function (x) {
      var t = x.transfer; if (!t || t.missing || t.mode !== 'flight') return;
      out.push({ id: 'flight:' + t.key, kind: 'Flight', title: t.label + ', ' + fmt(x.date), opens: '2026-12-22', when: 'Seats for this date were already on sale on 22 Dec 2026. Compare fares early.', note: t.estNote || '', status: t.status });
    });
    var dayWith = function (id) { return r.days.filter(function (x) { return x.places.indexOf(id) >= 0; })[0]; };
    var tb = dayWith('ibusuki-nishi-oyama'), bg = dayWith('aizu-nasu-buggy-park'), ag = dayWith('gunma-agattan-railbike');
    var back = function (d, n) { var q = d.split('-'), t = new Date(Date.UTC(+q[0], +q[1] - 1 - n, +q[2])); return t.toISOString().slice(0, 10); };
    if (tb) out.push({ id: 'tamatebako', kind: 'Rail', title: 'Seat on the Ibusuki no Tamatebako, ' + fmt(tb.date), when: 'JR seats open one month ahead at 10:00 JST, about ' + fmt(back(tb.date, 1)) + '.', date: back(tb.date, 1), opens: back(tb.date, 1), at: '10:00 JST', note: 'The 15:07 back to Kagoshima. Every seat is reserved, ¥2,950 with the seat. The local train at 15:53 needs no seat.', status: 'unverified', url: 'https://www.jrkyushu.co.jp/trains/ibusukinotamatebako/', urlText: 'Train page' });
    if (bg) out.push({ id: 'buggy', kind: 'Activity', title: 'Nasu Buggy Park, ' + fmt(bg.date), when: 'Book by ' + fmt(add(bg.date, -1)) + ', the day before.', date: add(bg.date, -1), by: true, note: 'You added this stop. The park needs a booking.', status: 'judgement', url: 'https://buggypark.com/', urlText: 'Official page' });
    if (ag) out.push({ id: 'agattan', kind: 'Activity', title: 'Agattan rail bikes, ' + fmt(ag.date), when: 'Bookings open up to three months ahead, about ' + fmt(back(ag.date, 3)) + '.', date: back(ag.date, 3), opens: back(ag.date, 3), note: 'You added this stop. Pick a ride time that fits the day.', status: 'judgement', url: 'https://agattan.com/', urlText: 'Official page' });
    var ml = dayWith('hokota-melon-no-mori'), tk = dayWith('yonezawa-beef-tokiwa');
    if (ml) out.push({ id: 'melon', kind: 'Activity', title: 'Melon picking at Melon-no-Mori, ' + fmt(ml.date), when: 'Once your landing time is fixed. The park asks for a booking in advance.', note: 'Only needed if you want to pick melons. The last picking entry is 17:00. The park itself is free to enter.', status: 'judgement', url: 'https://www.melonnomori.com/' });
    if (tk) out.push({ id: 'tokiwa', kind: 'Meal', title: 'Yonezawa beef at Tokiwa, ' + fmt(tk.date), when: 'Book online or call 0238-23-5400. How early it opens is not stated.', note: 'Read on 24 Dec 2026: open 11:00 to 21:00, last order 19:30, closed on 1 January. They may cancel your table if you are 15 minutes late and have not called. Same day bookings close 30 minutes before.', status: 'official-latest', url: 'https://www.tablecheck.com/ja/yonezawabeef-tokiwa/reserve/message', urlText: 'Book online' });
    var gk = r.days.filter(function (x) { return x.places.indexOf('nagasaki-gunkanjima-port') >= 0; })[0];
    if (gk) out.push({ id: 'gunkanjima', kind: 'Activity', title: 'Gunkanjima landing cruise, ' + fmt(gk.date), opens: '2026-12-22', when: 'Gunkanjima Concierge already takes bookings for 1 April to 31 August 2027. The other companies are not checked.', note: 'Seats are limited and landing depends on the sea. Keep the afternoon flexible in case the morning trip is moved.', status: 'judgement', url: 'https://www.gunkanjima-concierge.com/cgi/web/?c=reserve-1', urlText: 'Book online' });
    var hasIk = r.days.filter(hasIkawaRail)[0];
    if (hasIk) out.push({ id: 'ikawa', kind: 'Activity', title: 'Ikawa Line tourist train, ' + fmt(hasIk.date), when: 'Booking opens 90 days ahead, about 4 March 2027.', date: '2027-03-04', note: '¥3,500 per adult per trip. Book Senzu to Okuoikojo and the return (or skip and drive free weekday road to the Okuoikojo lookout).', status: 'official-latest', url: 'https://daitetsu.jp/abt' });
    var fq = r.days.filter(function (x) { return x.places.indexOf('fujiq-highland') >= 0; })[0];
    if (fq) out.push({ id: 'fujiq', kind: 'Activity', title: 'Fuji-Q Highland One Day Pass and opening hours, ' + fmt(fq.date), when: 'Check once the May 2027 schedule is published (schedules are out only to March 2027).', note: 'Entry is free, rides need tickets or a pass. Adult One Day Pass is ¥6,000 to ¥7,900 by date, sold online and at the park. Check ' + fmt(fq.date) + ' 2027 opening hours and closed days before buying.', status: 'official-latest', url: 'https://www.fujiq.jp/en/ticket/index.html' });
    var tko = r.days.filter(function (x) { return x.places.indexOf('sado-tatakokan') >= 0; })[0];
    if (tko) out.push({ id: 'tatakokan', kind: 'Activity', title: 'Tatakokan taiko session, ' + fmt(tko.date), when: 'Book when you book the ferry. The lead time is not stated.', date: addMonths(tko.date, -2), note: 'Sessions at 11:00 and 13:30, 60 min, ¥3,000 a person. Closed Mondays.', status: 'official-latest' });
    var bir = r.days.filter(function (x) { return x.plan && x.plan.id === 'tokyo-biryani'; })[0];
    if (bir) {
      var rel = add(bir.date, -7), alarm = add(bir.date, -8);
      out.push({ id: 'biryani', kind: 'Restaurant', title: 'Biryani Osawa dine-in, ' + fmt(bir.date) + ' dinner, party of 1', when: 'Opens ' + fmt(rel) + ' 00:00 JST, which is ' + fmt(alarm) + ' 23:00 SGT. Be ready ' + fmt(alarm) + ' 23:55 JST (22:55 SGT).', date: alarm, opens: rel, at: '00:00 JST', note: 'TableCheck dine-in page. 50 percent fee from 48 h, 100 percent from 24 h. Backup: the next Tue to Fri dinner or Wed, Fri, Sat lunch.', status: 'official-latest', url: 'https://www.tablecheck.com/en/shops/biriyani-osawa/reserve' });
      var nxt = r.days.filter(function (x) { return x.type === 'tokyo' && x.date > bir.date && [2, 3, 4, 5].indexOf(x.wd) >= 0; })[0];
      if (nxt) out.push({ id: 'biryani2', kind: 'Restaurant', title: 'Biryani Osawa backup, ' + fmt(nxt.date), when: 'Opens ' + fmt(add(nxt.date, -7)) + ' 00:00 JST (' + fmt(add(nxt.date, -8)) + ' 23:00 SGT)', date: add(nxt.date, -8), opens: add(nxt.date, -7), at: '00:00 JST', note: 'Only if the first try fails. Then it is the dinner of that day.', status: 'official-latest', url: 'https://www.tablecheck.com/en/shops/biriyani-osawa/reserve', urlText: 'Book online' });
    }
    var kos = r.days.filter(function (x) { return x.plan && ((x.plan.places || []).indexOf('odate-railbike') >= 0 || x.plan.id === 'odate-kosaka'); })[0];
    if (kos) { var m1 = kos.date.slice(0, 8) + '01'; out.push({ id: 'railbike', kind: 'Activity', title: 'Odate-Kosaka railbike, ' + fmt(kos.date), when: 'Web booking opened 00:00 on the 1st of the month before in 2026, so about ' + fmt(addMonths(m1, -1), true), date: addMonths(m1, -1), at: '00:00 JST', note: kos.date < '2027-05-31' ? 'Book ahead. The 2027 calendar is not checked.' : 'Solo riders accepted. Ask for e-assist car 10.', status: 'official-latest' }); }
    if (r.stays.some(function (s) { return s.block === 'tsurunoyu'; })) out.push({ id: 'tsurunoyu', kind: 'Room', title: 'Tsurunoyu solo room and pickup', when: 'Book early. Arrange the Arupa Komakusa pickup if needed.', note: 'Shared toilet in the confirmed solo room.', status: 'official-latest', url: 'https://www.tsurunoyu.com/english.html' });
    var sadoIn = r.stays.filter(function (s) { return s.stage === 's3'; })[0];
    if (sadoIn) { var before = r.stays[r.stays.indexOf(sadoIn) - 1], after = r.stays.filter(function (s) { return s.stage === 's4'; })[0]; if (before && after) out.push({ id: 'yamato', kind: 'Luggage', date: before.checkIn, title: 'Forward the main case to ' + name(after.block) + ' (arrives ' + fmt(after.checkIn) + ')', when: 'Send from ' + name(before.block) + ' on ' + fmt(before.checkIn) + ', or earlier from Soga after wash 1', note: 'Port-to-hotel service ended in 2026. Ask the receiving hotel and Yamato about lead time.', status: 'unverified' }); }
    if (r.days.some(function (x) { return x.plan && x.plan.id === 'tokyo-gcans'; })) out.push({ id: 'gcans', kind: 'Activity', title: 'G-Cans tour', when: 'Check the booking rules', note: 'Access without a car is in the research leg.', status: 'dated' });
    var nz = r.days.filter(function (x) { return x.plan && x.plan.id === 'tokyo-nissan-zama'; })[0];
    if (nz) { var m5 = addMonths(nz.date.slice(0, 8) + '05', -1); out.push({ id: 'nissan-heritage', kind: 'Activity', title: 'Nissan Heritage Collection tour, ' + fmt(nz.date), when: 'The calendar for the next month opens at noon JST on the 5th, so ' + fmt(m5, true), date: m5, at: '12:00 JST', note: 'Booking only. Then book Isuzu Plaza for the afternoon at least two business days ahead.', status: 'official-latest' }); }
    var yc = r.days.filter(function (x) { return x.plan && x.plan.id === 'yaizu-cars'; })[0];
    if (yc) out.push({ id: 'suzuki-plaza', kind: 'Activity', title: 'Suzuki Plaza visit, ' + fmt(yc.date), when: 'When its booking calendar for that month opens (January 2027 opened on 29 Oct 2026)', note: 'Booking only, free. Yamaha Communication Plaza needs no booking.', status: 'official-latest' });
    var kg = r.days.filter(function (x) { return x.places.indexOf('matsunoyama-kiyotsu-gorge') >= 0; })[0];
    if (kg) out.push({ id: 'kiyotsu', kind: 'Activity', title: 'Kiyotsu Gorge Tunnel, ' + fmt(kg.date), when: 'Check its reservation calendar in spring 2027. Timed tickets are needed on busy days.', note: 'If the calendar asks for them, buy timed tickets on Asoview or Seven Ticket. Last entry 16:30.', status: 'unverified', url: 'https://www.asoview.com/channel/tickets/97l8cc4M4l/', urlText: 'Ticket page' });
    var ut = r.days.filter(function (x) { return x.places.indexOf('tokyo-unatetsu') >= 0; })[0];
    if (ut) out.push({ id: 'unatetsu', kind: 'Restaurant', title: 'Asakusa Unatetsu, ' + fmt(ut.date), when: 'Book online through ebica, linked from the official access page. How early it opens is not stated.', note: 'Book the main store by Asakusa Station. Check the June 2027 calendar first.', status: 'official-latest', url: 'https://booking.ebica.jp/webrsv/search/e014147801/30952?language=en', urlText: 'Book online' });
    if (r.days.some(function (x) { return x.transfer && x.transfer.mode && x.transfer.mode !== 'ferry' && x.transfer.mode !== 'car'; })) out.push({ id: 'ekinet', kind: 'Rail', title: 'Reserved seats on long trains', when: 'About one month ahead at 10:00 JST (check). JR East trains on Eki-net, the Tokaido and Kyushu Shinkansen on smartEX.', note: 'Compare ticketless discounts before buying.', status: 'unverified', url: 'https://smart-ex.jp/en/', urlText: 'Open smartEX' });
    out.forEach(function (b) { var s = state.bookings[b.id] || {}; b.done = s.done == null ? b.status === 'booked' : !!s.done; b.price = s.price; b.memo = s.memo || ''; });
    return out;
  }

  function mapsQuery(p) {
    var q = p.mapsQuery && !/^\s*-?\d+\.\d+\s*,\s*-?\d+\.\d+\s*$/.test(p.mapsQuery) ? p.mapsQuery : '';
    return q || ((p.ja || p.name || '') + (p.address && !/area only|not checked/i.test(p.address) ? ' ' + p.address : '')).trim() || (p.lat + ',' + p.lng);
  }
  function mapsUrl(p) {
    if (p.own && /^https?:\/\//.test(p.ownUrl || '')) return p.ownUrl;
    if (p.mapsKind === 'coords') return 'https://www.google.com/maps/search/?api=1&query=' + p.lat + ',' + p.lng;
    return 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(mapsQuery(p));
  }
  function km(a, b, c, e) { var r = Math.PI / 180, x = (e - b) * r * Math.cos((a + c) / 2 * r), y = (c - a) * r; return 6371 * Math.hypot(x, y); }

  /* The drive, day by day, for the whole-drive map (12 Dec 2026). For each day with the car: the points in order and how each
     hop is made (car, ferry, train or a short walk). Points are last night's bed, the day's stops with pins and tonight's bed.
     The train in to the car pickup and the train on from the car return use station pins from data/drive-geo.js. */
  var FERRY = { 'naoetsu-port': 'sado-ogi-port', 'sado-ogi-port': 'naoetsu-port', 'sado-ryotsu-port': 'niigata-port-terminal', 'niigata-port-terminal': 'sado-ryotsu-port' };
  function driveKey(a, b) { return a.lat.toFixed(5) + ',' + a.lng.toFixed(5) + '>' + b.lat.toFixed(5) + ',' + b.lng.toFixed(5); }
  function drivePath(r, state, pins) {
    pins = pins || {};
    var cs = (M.budget.car && M.budget.car.stages) || [], out = [];
    function pt(p, kind) { return p && p.lat != null && p.lng != null ? { id: p.id || null, name: p.name, lat: p.lat, lng: p.lng, kind: kind || 'stop' } : null; }
    function bed(st) {
      if (!st) return null;
      var s = stayOf(st.block, state);
      if (s && s.lat != null && s.lng != null) {
        var bCustom = pt({ id: 'custom:' + st.block, name: s.name, lat: +s.lat, lng: +s.lng }, 'bed');
        if (bCustom) { bCustom.block = st.block; bCustom.stay = s.name; }
        return bCustom;
      }
      var p = s && s.place && P[s.place], c = R.centres.filter(function (z) { return z.block === st.block; })[0], b = p && p.lat != null ? pt(p, 'bed') : c ? pt(c, 'bed') : null;
      if (b) { b.block = st.block; b.stay = s && s.name || b.name; }
      return b;
    }
    function station(nm) { var s = nm && pins[String(nm).replace(/\s*\(.*\)\s*$/, '')]; return s ? { id: null, name: s.name, lat: s.lat, lng: s.lng, kind: 'station' } : null; }
    r.days.forEach(function (x, i) {
      var pn = i ? r.days[i - 1].night : null, tn = x.night, carAM = x.date <= '2027-06-03' && !!pn && cs.indexOf(pn.stage) >= 0, carPM = x.date <= '2027-06-03' && !!tn && cs.indexOf(tn.stage) >= 0;
      if (!carAM && !carPM) return;
      var t = x.transfer && !x.transfer.missing ? x.transfer : null, ferryDay = !!t && /ferry/i.test(t.mode || ''), seq = [], stops = (x.places || []).map(function (id) { return P[id]; }).filter(function (p) { return p && p.lat != null; });
      var pickup = !carAM && x.type === 'arrival' && x.places.indexOf('narita-niconico') >= 0;
      var queue = x.plan && x.plan.carQueue;
      if (carAM) seq.push({ p: bed(pn) });
      else {
        var leg = t && t.leg, last = leg ? leg.steps.filter(function (s) { return !/walk/i.test(s.mode || ''); }).pop() : null;
        if (stops.length && stops[0].id === 'narita-t1') seq.push({ p: pt(stops.shift(), 'airport') });
        if (last) seq.push({ p: station(last.to), how: 'train' });
      }
      var carStops = stops;
      if (!(x.plan && x.plan.driveIn) && carStops.some(function (p) { return p.id === 'senzu-station' || p.id === 'ryogoku-tsuribashi' || p.id === 'okuoikojo-station'; })) {
        var senzuIdx = carStops.findIndex(function (p) { return p.id === 'senzu-station' || p.id === 'ryogoku-tsuribashi' || p.id === 'okuoikojo-station'; });
        var hasRyogoku = carStops.some(function (p) { return p.id === 'ryogoku-tsuribashi'; });
        var hasOkuoi = carStops.some(function (p) { return p.id === 'okuoikojo-station'; });
        carStops.forEach(function (p, idx) {
          if (p.id === 'senzu-station' || p.id === 'ryogoku-tsuribashi' || p.id === 'okuoikojo-station') return;
          if (senzuIdx < 0 || idx < senzuIdx) seq.push({ p: pt(p) });
        });
        if (P['senzu-station']) seq.push({ p: pt(P['senzu-station']) });
        if (hasRyogoku && P['ryogoku-tsuribashi']) {
          seq.push({ p: pt(P['ryogoku-tsuribashi']), how: 'walk' });
          if (P['senzu-station']) seq.push({ p: pt(P['senzu-station'], 'waypoint'), how: 'walk' });
        }
        if (hasOkuoi && P['okuoikojo-station']) {
          seq.push({ p: pt(P['okuoikojo-station']), how: 'train' });
          if (P['senzu-station']) seq.push({ p: pt(P['senzu-station'], 'waypoint'), how: 'train' });
        }
        carStops.forEach(function (p, idx) {
          if (p.id === 'senzu-station' || p.id === 'ryogoku-tsuribashi' || p.id === 'okuoikojo-station') return;
          if (senzuIdx >= 0 && idx > senzuIdx) seq.push({ p: pt(p) });
        });
      } else carStops.forEach(function (p, k) {
        seq.push({ p: pt(p) });
        var pair = FERRY[p.id], nx = carStops[k + 1];
        if (ferryDay && pair && P[pair] && (!nx || nx.id !== pair) && (k === 0 || carStops[k - 1].id !== pair)) seq.push({ p: pt(P[pair]) });
      });
      if (carPM) seq.push({ p: bed(tn) });
      var pts = [], hops = [];
      seq.forEach(function (q) {
        if (!q.p) return;
        var a = pts[pts.length - 1];
        if (a && !(queue && q.p.id === queue.id) && km(a.lat, a.lng, q.p.lat, q.p.lng) < 0.05) {
          if (q.p.kind === 'stop' && q.p.id) a.coStops = (a.coStops || []).concat([q.p.id]);
          return;
        }
        if (a) {
          var d = km(a.lat, a.lng, q.p.lat, q.p.lng), k = q.how || (FERRY[a.id] === q.p.id ? 'ferry' : pickup ? (d <= 0.8 ? 'walk' : 'bus') : q.p.kind === 'bed' || queue && q.p.id === queue.id ? 'car' : d <= 0.8 ? 'walk' : 'car');
          hops.push({ k: k, a: a, b: q.p, km: d, key: k === 'car' ? driveKey(a, q.p) : null });
        }
        pts.push(q.p);
        if (q.p.id === 'narita-niconico') pickup = false;
      });
      out.push({ date: x.date, i: x.i, type: x.type, title: (x.plan && x.plan.title) || x.title, from: carAM ? name(pn.block) : name('narita'), to: tn ? name(tn.block) : x.date === '2027-06-03' ? 'Ito drop' : 'Tokyo', pts: pts, hops: hops, carAM: carAM, carPM: carPM });
    });
    return out;
  }

  /* Where a place stands relative to the active route */
  function placeState(id, r, state) {
    var p = P[id] || state.custom.filter(function (c) { return c.id === id; })[0]; if (!p) return {};
    var s = state.places[id] || {}, blocks = [p.block].concat(p.alsoBlocks || []);
    var inRoute = r.stays.some(function (st) { return blocks.indexOf(st.block) >= 0; });
    var sched = r.days.filter(function (x) { return x.places.indexOf(id) >= 0; }).map(function (x) { return x.date; });
    var dateOk = !s.date || sched.includes(s.date) || r.stays.some(function (st) { return blocks.indexOf(st.block) >= 0 && s.date >= st.checkIn && s.date <= st.checkOut; });
    return { st: s.st || null, date: s.date || null, inRoute: inRoute, scheduled: sched, dateOk: dateOk };
  }
  function datesFor(block, r) {
    var out = [];
    r.stays.forEach(function (st) { if (st.block === block || (block && block.indexOf && false)) for (var k = 0; k <= st.nights; k++) out.push(add(st.checkIn, k)); });
    return out;
  }

  /* Preview what changes if a stage choice changes */
  function preview(state, stageId, optId, extra) {
    var before = buildRoute(state), next = JSON.parse(JSON.stringify(state));
    next.choice[stageId] = optId;
    (extra || []).forEach(function (fn) { fn(next); });
    var after = buildRoute(next);
    var bmap = {}; before.stays.forEach(function (s) { bmap[s.block] = s; });
    var amap = {}; after.stays.forEach(function (s) { amap[s.block] = s; });
    var added = after.stays.filter(function (s) { return !bmap[s.block]; }), removed = before.stays.filter(function (s) { return !amap[s.block]; });
    var moved = after.stays.filter(function (s) { var b = bmap[s.block]; return b && (b.checkIn !== s.checkIn || b.nights !== s.nights); }).map(function (s) { return { s: s, b: bmap[s.block] }; });
    var tb = {}; before.days.forEach(function (x) { if (x.transfer) tb[x.transfer.key] = 1; });
    var ta = {}; after.days.forEach(function (x) { if (x.transfer) ta[x.transfer.key] = 1; });
    var lostT = Object.keys(tb).filter(function (k) { return !ta[k]; }), newT = Object.keys(ta).filter(function (k) { return !tb[k]; });
    var fallout = Object.keys(next.places).filter(function (id) { var s = next.places[id]; if (s.st === 'no') return false; var a = placeState(id, after, next), b = placeState(id, before, state); return (b.inRoute && !a.inRoute) || (s.date && b.dateOk && !a.dateOk); });
    return { before: before, after: after, added: added, removed: removed, moved: moved, lostT: lostT, newT: newT, fallout: fallout, next: next };
  }

  /* A researched leg as text lines: each train with its platforms (or any train on frequent lines), changes, backups. */
  function legLines(leg, line) {
    leg.steps.forEach(function (st) {
      var when = st.frequent ? ', any train, ' + st.frequent + (st.arr ? ', reach ' + st.to + ' by ' + st.arr : '') : (st.dep ? ' ' + st.dep : '') + (st.arr ? ' to ' + st.arr : '');
      line('  - ' + st.mode + ': ' + (st.from || '') + ' to ' + (st.to || '') + when + (st.service ? ', ' + st.service : '') + (!st.frequent && st.depPlatform ? ', from platform ' + st.depPlatform : '') + (!st.frequent && st.arrPlatform ? ', arrives at platform ' + st.arrPlatform : '') + (st.fareYen ? ', ' + yen(st.fareYen) : ''));
    });
    (leg.changes || []).forEach(function (c) { line('  - ' + (c.stop ? 'Stop at ' : 'Change at ') + c.at + ': arrive ' + c.arrive + (c.arrPlatform ? ' (platform ' + c.arrPlatform + ')' : '') + ', ' + c.next + ' leaves ' + c.leave + (c.depPlatform ? ' (platform ' + c.depPlatform + ')' : '') + ', ' + c.min + ' min'); });
    (leg.backups || []).forEach(function (b) { line('  - If you miss it, ' + b['for'] + ': ' + b.options.join('. Or ')); });
    line('  - Valid for: ' + String(leg.validFor || '').replace(/\.$/, '') + '. Status: ' + STATUS_LABEL[leg.status] + '.');
    if (leg.weakLink) line('  - Weak link: ' + leg.weakLink);
    if (!(leg.backups || []).length && leg.backup) line('  - Backup: ' + leg.backup);
    if (leg.luggage) line('  - Luggage: ' + leg.luggage);
  }
  function exportMd(r, state, opts) {
    var priv = opts && opts.includePrivate, L = [], B = budget(r, state), bk = bookings(r, state);
    function line(s) { L.push(s == null ? '' : String(s).replace(/—/g, ',').replace(/;/g, '.')); }
    var final = r.conflicts.filter(function (c) { return c.level === 'problem'; }).length === 0 && bk.every(function (b) { return b.done; });
    line('# Northbound Japan 2027 route plan (Claude build export)');
    line('');
    line('Exported ' + new Date().toISOString().slice(0, 16).replace('T', ' ') + ' UTC from https://btcg1.github.io/strath-guide/japan-road/');
    line('');
    line('**Status: ' + (final ? 'All nights, travel and bookings resolve.' : 'Working draft. Not final.') + '** ' + (r.conflicts.length ? r.conflicts.length + ' open issue' + (r.conflicts.length > 1 ? 's' : '') + ' listed below.' : ''));
    line('');
    line('## Trip frame');
    line('- Dates: Tue 18 May to Thu 17 Jun 2027. 31 dates, ' + r.total + ' of 30 nights planned.');
    line('- Out: ' + M.trip.out.flight + ', ' + fmt(M.trip.out.date, true) + ', ' + M.trip.out.from + ' ' + M.trip.out.dep + ' to ' + M.trip.out.to + ' ' + M.trip.out.arr + '.');
    line('- Return: ' + M.trip.ret.flight + ', ' + fmt(M.trip.ret.date, true) + ', ' + M.trip.ret.from + ' ' + M.trip.ret.dep + ' to ' + M.trip.ret.to + ' ' + M.trip.ret.arr + '.');
    line('- Airport: ' + M.trip.airport);
    line('- Singapore time is JST minus 1 hour.');
    line('- Full Tokyo days: ' + r.tokyoFull + (state.karuizawa ? ' (plus a Karuizawa day trip on ' + fmt(state.karuizawa) + ', not counted as a Tokyo day)' : '') + '.');
    line('');
    if (r.conflicts.length) { line('## Open issues'); r.conflicts.forEach(function (c) { line('- [' + c.level + '] ' + c.text); }); line(''); }
    line('## Route choices');
    M.stages.forEach(function (s) {
      var c = chosen(state, s.id), o = c.opt, isDraft = c.draft && s.options.length > 1;
      line('### ' + s.n + '. ' + s.title + ': ' + o.label + (isDraft ? ' (working draft, not yet chosen)' : ' (my choice)'));
      if (o.verdict) line('- Verdict: ' + o.verdict);
      if (o.gains && o.gains.length) line('- Gains: ' + o.gains.map(function (g, i) { return i ? g.replace(/^(The|A|An|One|Two|Three|Four|Five) /, function (w) { return w.toLowerCase(); }) : g; }).join(', ') + '.');
      if (o.loses && o.loses.length) line('- Gives up: ' + o.loses.join(', ') + '.');
      if (o.weak) line('- Weakest link: ' + o.weak);
      var others = s.options.filter(function (x) { return x.id !== o.id; });
      var sh = others.filter(function (x) { return state.status[s.id + ':' + x.id] === 'short'; }), no = others.filter(function (x) { return state.status[s.id + ':' + x.id] === 'no'; }), open = others.filter(function (x) { return !state.status[s.id + ':' + x.id]; });
      if (sh.length) line('- Shortlisted: ' + sh.map(function (x) { return x.label + (x.verdict ? ' (' + x.verdict + ')' : ''); }).join(' / '));
      if (open.length) line('- Undecided alternatives: ' + open.map(function (x) { return x.label; }).join(', ') + '.');
      if (no.length) line('- Marked not interested: ' + no.map(function (x) { return x.label; }).join(', ') + '.');
      if (state.notes[s.id] && priv) line('- My note: ' + state.notes[s.id].replace(/\n/g, ' '));
      line('');
    });
    line('## Nights');
    line('| Check-in | Nights | Base | Stay | Room | Laundry | Rate |');
    line('|---|---:|---|---|---|---|---|');
    r.stays.forEach(function (st) { var s = stayOf(st.block, state); line('| ' + fmt(st.checkIn) + ' | ' + st.nights + ' | ' + name(st.block) + ' | ' + s.name + ' | ' + (s.room || '') + (s.toilet === 'shared' ? ' (shared toilet)' : '') + ' | ' + stayLaundry(s) + ' | ' + (s.rateYen == null ? 'unknown' : yen(s.rateYen) + (s.rateDraft ? ' (draft stay figure, not this hotel\'s price)' : ' (' + (STATUS_LABEL[s.rateStatus] || 'estimate') + ')')) + ' |'); });
    line('');
    line('## Day plan');
    r.days.forEach(function (x) {
      line('### ' + fmt(x.date, true) + ': ' + x.title + (x.night ? ', night in ' + name(x.night.block) : ''));
      if (x.transfer) {
        var t = x.transfer;
        line('- Travel: ' + t.label + (t.missing ? ' (no data yet)' : ', ' + (t.min ? 'about ' + Math.round(t.min / 6) / 10 + ' h' : 'time unknown') + ', ' + yen(t.yen) + ' (' + (t.firm ? (STATUS_LABEL[t.status] || t.status || 'planning estimate') : 'planning estimate') + ')'));
        if (t.leg) legLines(t.leg, line);
      }
      x.leave.forEach(function (l) { line('- Before leaving ' + name(l.from) + ': ' + l.title + (l.note ? '. ' + l.note : '')); });
      line('- Plan: ' + x.plan.title + (x.plan.note ? '. ' + x.plan.note : ''));
      if (state.dayStart && state.dayStart[x.date]) line('- Leave time: ' + state.dayStart[x.date] + '.');
      var dmEntry = state.dayMeals && state.dayMeals[x.date];
      if (dmEntry && (dmEntry.lunch || dmEntry.dinner)) {
        var mlTxt = [];
        if (dmEntry.lunch) { var lp = P[dmEntry.lunch]; mlTxt.push('Lunch: ' + (lp ? lp.name : String(dmEntry.lunch).replace(/^cur:[ld]:\d+:/, ''))); }
        if (dmEntry.dinner) { var dp2 = P[dmEntry.dinner]; mlTxt.push('Dinner: ' + (dp2 ? dp2.name : String(dmEntry.dinner).replace(/^cur:[ld]:\d+:/, ''))); }
        if (mlTxt.length) line('- Meals: ' + mlTxt.join(', ') + '.');
      }
      if (x.plan.luggage) line('- Luggage: ' + x.plan.luggage);
      function placeLine(id, pre) { var p = P[id]; line(pre + p.name + (p.ja ? ' (' + p.ja + ')' : '') + '.' + (p.address ? ' ' + p.address + '.' : '') + ' Maps: ' + mapsUrl(p) + (p.mapsKind === 'area' ? ' (area overview)' : '')); }
      function customLine(c, pre) { line(pre + 'My place: ' + c.name + (c.url ? ' ' + c.url : '') + (priv && c.note ? '. Note: ' + c.note : '')); }
      if (x.edited) {
        line('- Day edited by me:');
        SLOTS.forEach(function (sl) {
          x.items.filter(function (it) { return it.slot === sl[0]; }).forEach(function (it) {
            var pre = '  - ' + sl[1] + (it.time ? ' ' + it.time : '') + ': ', c = x.custom.filter(function (cc) { return cc.id === it.id; })[0];
            if (P[it.id]) placeLine(it.id, pre); else if (c) customLine(c, pre);
          });
        });
      } else {
        x.places.forEach(function (id) { placeLine(id, '  - '); });
        x.custom.forEach(function (c) { customLine(c, '  - '); });
      }
      if (x.extras && x.extras.length) line('- Optional stops: ' + x.extras.map(function (id) { return P[id].name.replace(', ', ' in '); }).join(', ') + '.');
      x.closures.forEach(function (c) { line('- Closed: ' + c.text); });
      if (x.stopover) line('- ' + x.stopover.title + ': ' + x.stopover.note + ' ' + x.stopover.ticket);
      x.cal.forEach(function (k) { line('- Holiday watch: ' + (k.full ? k.c.title + '. ' + k.c.body : k.c.short)); });
      x.events.forEach(function (e) { line('- Event: ' + e.ev.title + ' (' + STATUS_LABEL[e.ev.status] + '). ' + (e.here ? 'You are nearby.' : 'You are in ' + name(e.base) + '. ' + e.ev.fix)); });
      x.legs.forEach(function (l) { if (x.transfer && x.transfer.leg && x.transfer.leg.id === l.id) return; line('- Day outing: ' + l.title); legLines(l, line); if (l.lastReturn) line('  - Last return: ' + l.lastReturn); });
      var w = r.laundry.nights[x.i]; if (w && w.wash) line('- Laundry tonight: ' + facLabel(w.f) + '.');
    });
    line('');
    line('## Laundry');
    line('Rule: a washer in the room or a hotel laundry service at least every 5 days, unless that costs a lot more. Then coin laundry at the hotel is fine, as long as you can wash at least every 5 days.');
    line('Washes: ' + r.laundry.washes.map(function (w) { return fmt(w.date) + ' (' + name(w.block) + ', ' + facLabel(w.f) + (w.ownPlan ? ', your own plan, no laundry known here' : '') + ')'; }).join(', ') + '. Longest gap between planned washes ' + r.laundry.longest + ' nights. Longest gap between nights with a washer or laundry service ' + r.laundry.longestAccess + ' nights. Coin laundry counts.');
    r.laundry.gaps.filter(function (g) { return g.fix; }).forEach(function (g) { line('- Gap ' + fmt(g.from) + ' to ' + fmt(g.to) + ' (' + g.days + ' days). Fix: ' + g.fix); });
    line('');
    line('## Bookings and release times');
    bk.forEach(function (b) { line('- [' + (b.done ? 'x' : ' ') + '] ' + b.kind + ': ' + b.title + '. ' + String(b.when || '').replace(/\.$/, '') + '. ' + b.note + (b.price ? ' Paid ' + yen(+b.price) + '.' : '') + (b.url ? ' ' + b.url : '') + (priv && b.memo ? ' Note: ' + b.memo : '')); });
    line('');
    line('## Budget');
    line('Exchange rate: ¥' + B.fx + ' per S$1 (planning base, ' + M.budget.fxNote + ')');
    line('| Item | JPY | Status |'); line('|---|---:|---|');
    B.lines.forEach(function (l) { line('| ' + l.label + ' | ' + yen(l.yen) + ' | ' + STATUS_LABEL[l.status] + ' |'); });
    line('');
    line('- Ground total: ' + yen(B.groundYen) + ' = ' + sgd(B.groundSgd) + ' including insurance S$' + B.insurance + ' (estimate).' + (B.unknown.length ? ' Unknown and not included: ' + B.unknown.join(', ') + '.' : ''));
    line('- Flights: ' + (B.flight == null ? 'unknown (not zero)' : 'S$' + B.flight.toFixed(2) + ' (actual)') + '.');
    line('- All in: ' + (B.allIn == null ? 'not complete until the flight cost is entered' : sgd(B.allIn) + ' at ¥' + B.fx + ', range ' + sgd(B.high) + ' to ' + sgd(B.low) + ' for ¥' + M.budget.fxHigh + ' to ¥' + M.budget.fxLow + '.') + ' Ceiling S$7,000.');
    if (B.allIn != null && B.allIn > M.budget.ceilingSgd) line('- Warning: ' + sgd(B.allIn - M.budget.ceilingSgd) + ' over the S$7,000 ceiling.');
    line('- Lower-cost version: ' + sgd(B.lowerSgd) + ' all in, by ' + B.cuts.map(function (c) { return c.label + ' (' + yen(c.yen) + ')'; }).join(', ') + '.');
    line('- JR East Pass check: busiest 5 days ' + yen(B.pass.five.yen) + ' (' + fmt(B.pass.five.from) + ' on), busiest 10 days ' + yen(B.pass.ten.yen) + '. ' + B.pass.verdict + ' ' + M.budget.passNote);
    line('');
    var picks = Object.keys(state.places).filter(function (id) { return P[id]; });
    if (picks.length || state.custom.length) {
      line('## My places');
      picks.forEach(function (id) { var s = state.places[id], p = P[id], ps = placeState(id, r, state); line('- ' + ({ pick: 'Picked', short: 'Shortlisted', no: 'Not interested' }[s.st] || 'Marked') + ': ' + p.name + ' (' + p.ja + ', ' + name(p.block) + '). ' + (s.date ? 'Assigned ' + fmt(s.date) + (ps.dateOk ? '' : ' (date no longer fits the route)') : 'Unassigned') + (ps.inRoute ? '' : ', out of the active route') + '. ' + mapsUrl(p)); });
      state.custom.forEach(function (c) { line('- Custom: ' + c.name + ' (' + String(c.type || 'place').replace(':', ', ') + ', ' + (c.block ? name(c.block) : 'no stage') + '). ' + (c.date ? 'Assigned ' + fmt(c.date) : 'Unassigned') + (c.url ? '. ' + c.url : '') + (c.cost ? '. Cost ' + yen(+c.cost) + (c.costStatus === 'actual' ? ' (actual)' : '') : '') + (priv && c.note ? '. Note: ' + c.note : '') + (c.status ? '. Status: ' + c.status : '')); });
      line('');
    }
    if (!priv) { line('_Private notes were left out of this export._'); line(''); }
    line('## Key sources');
    var used = {};
    r.days.forEach(function (x) { if (x.transfer && x.transfer.leg) x.transfer.leg.sources.forEach(function (s) { used[s] = 1; }); x.places.forEach(function (id) { (P[id].sources || []).forEach(function (s) { used[s] = 1; }); }); });
    Object.keys(used).map(function (k) { return SRC[k]; }).filter(Boolean).forEach(function (s) { var pub = s.publisher && String(s.publisher).trim(); line('- ' + s.title + (pub ? ' (' + pub + ')' : '') + '. ' + s.url + '. ' + (STATUS_LABEL[s.status] || s.status || '') + '. Effective: ' + (s.effective || 'n/a') + '. Checked ' + (s.checked || 'n/a') + '.' + (s.open ? ' Recheck: ' + s.open : '')); });
    return L.join('\n');
  }

  function plannedLunch(plan, id) {
    var note = (plan && plan.eat || {})[id] || '';
    return /^(?:early )?lunch\b(?! after)|\beat (?:it |lunch )on the ferry\b/i.test(note);
  }
  window.NB = { SLOTS: SLOTS, M: M, R: R, P: P, LEG: LEG, SRC: SRC, STAGE: STAGE, WD: WD, STATUS_LABEL: STATUS_LABEL, plannedLunch: plannedLunch,
    add: add, wd: wd, fmt: fmt, diff: diff, yen: yen, sgd: sgd, defaultState: defaultState, optHolds: optHolds, stayLink: stayLink, linkName: linkName, chosen: chosen, recOf: recOf, option: option,
    buildRoute: buildRoute, budget: budget, budgetByDay: budgetByDay, bookings: bookings, mapsUrl: mapsUrl, mapsQuery: mapsQuery, km: km, placeState: placeState, preview: preview,
    exportMd: exportMd, closedOn: closedOn, facLabel: facLabel, stayLaundry: stayLaundry, stayOf: stayOf, hotelOk: hotelOk, hotelsFor: hotelsFor, washShort: washShort, name: name, altsFor: altsFor, findTpl: findTpl, transferFor: transferFor, gatewayFor: gatewayFor, datesFor: datesFor, drivePath: drivePath, driveKey: driveKey, bestInsertIndex: bestInsertIndex, optimizeStopOrder: optimizeStopOrder, bestBaseZone: bestBaseZone, computeLiveKm: computeLiveKm, syncOwn: syncOwn, ownLoc: ownLoc, ownDish: ownDish };
})();
