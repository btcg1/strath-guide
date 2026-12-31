/* Food by day: what fits each meal along the route, adding a food stop at any point of a day, and the repeat warning.
   A place Ben adds is kept in state.custom (it already travels with the shared plan). Its spot in the day is in state.dayEdit. */
window.NBF = function (C) {
  var N = C.N, P = C.P, R = C.R, M = C.M, esc = C.esc, ea = C.ea;
  /* key, name, from, to, best time (minutes of the day) */
  var MEALS = [['breakfast', 'Breakfast', 390, 615, 480], ['lunch', 'Lunch', 660, 855, 735], ['snack', 'Snack', 600, 1050, 900], ['dinner', 'Dinner', 1020, 1290, 1110], ['supper', 'Supper', 1230, 1439, 1290]];
  var MN = {}; MEALS.forEach(function (m) { MN[m[0]] = m; });
  /* Dish groups. A group marked 1 is something you can have every day, so it never warns. */
  var DISH = [
    ['beef-cutlet', 'Beef cutlet', /gyu-?katsu|beef cutlet|牛カツ|牛かつ/i],
    ['pork-cutlet', 'Pork cutlet', /ton-?katsu|katsu-?don|katsu curry|cutlet|\bkatsu\b|とんかつ|トンカツ|カツ丼|かつ丼|＋かつ|カツカレー/i],
    ['champon', 'Champon', /champon|sara ?udon|ちゃんぽん|皿うどん/i],
    ['yakisoba', 'Fried noodles', /yaki-?soba|焼きそば|焼そば/i],
    ['ramen', 'Ramen', /ramen|tsukemen|dipping noodles|tan-?tan-?men|chuka soba|ラーメン|らーめん|つけ麺|中華そば|担々麺/i],
    ['cold-noodles', 'Cold noodles', /reimen|cold noodles|冷麺/i],
    ['jajamen', 'Jajamen', /ja-?ja-?men|じゃじゃ麺/i],
    ['soba', 'Soba', /\bsoba\b|蕎麦|(?:^|[^華き焼])そば/i],
    ['udon', 'Udon', /(?:^|[^a-z])udon|うどん/i],
    ['sushi', 'Sushi', /sushi|寿司|鮨/i],
    ['seafood', 'Seafood bowl or sashimi', /kaisen|seafood (?:bowl|rice)|sashimi|donburi of raw fish|海鮮|刺身/i],
    ['eel', 'Eel', /unagi|\beel\b|うなぎ|鰻/i],
    ['curry', 'Curry', /curry|カレー/i],
    ['biryani', 'Biryani', /biryani|ビリヤニ/i],
    ['beef-bowl', 'Beef bowl', /gyu-?don|beef bowl|gyu-?meshi|牛丼|牛めし/i],
    ['beef', 'Beef (steak, grill or hotpot)', /yakiniku|steak(?! house)|wagyu|sukiyaki|shabu|yonezawa beef|焼肉|ステーキ|すき焼/i],
    ['beef-tongue', 'Beef tongue', /gyu-?tan|beef tongue|牛たん|牛タン/i],
    ['hamburg', 'Hamburg steak', /hambu?r?g (?:steak|patty)|ハンバーグ/i],
    ['burger', 'Burger', /burger|バーガー/i],
    ['fried-chicken', 'Fried chicken', /kara-?age|fried chicken|chicken nanban|唐揚|から揚げ|チキン南蛮/i],
    ['chicken-rice', 'Chicken on rice', /oyako-?don|chicken on rice|親子丼|鶏めし/i],
    ['yakitori', 'Chicken skewers', /yakitori|焼き鳥|焼鳥/i],
    ['gyoza', 'Dumplings', /gyoza|餃子/i],
    ['tempura', 'Tempura', /tempura|ten-?don\b|天ぷら|天丼/i],
    ['okonomiyaki', 'Okonomiyaki', /okonomiyaki|お好み焼/i],
    ['takoyaki', 'Takoyaki', /takoyaki|たこ焼/i],
    ['horse', 'Horse meat', /ba-?sashi|horse meat|馬刺/i],
    ['black-pork', 'Black pork', /kurobuta|black pork|黒豚/i],
    ['mentaiko', 'Mentaiko', /mentaiko|明太子/i],
    ['pasta', 'Pasta', /pasta|napolitan|spaghetti|パスタ|ナポリタン/i],
    ['pizza', 'Pizza', /pizza|ピザ/i],
    ['chazuke', 'Rice in broth', /chazuke|茶漬/i],
    ['apple-pie', 'Apple pie', /apple pie|アップルパイ/i],
    ['dango', 'Dango or mochi', /dango|mochi\b|団子|だんご|大福/i],
    ['cheesecake', 'Cheesecake', /cheese ?cake|チーズケーキ/i],
    ['ice-cream', 'Ice cream', /ice ?cream|soft[- ]serve|gelato|ソフトクリーム|ジェラート/i, 1],
    ['coffee', 'Coffee', /coffee|コーヒー|珈琲/i, 1]
  ];
  var DL = {}; DISH.forEach(function (d) { DL[d[0]] = d; });
  function tagText(a, b) {
    var hit = function (t) { var o = DISH.filter(function (d) { return d[2].test(t); }).map(function (d) { return d[0]; }); var no = {}; if (o.indexOf('beef-cutlet') >= 0) no['pork-cutlet'] = 1; if (o.indexOf('champon') >= 0) no.udon = 1; if (/chuka soba/i.test(t)) no.soba = 1; return o.filter(function (k) { return !no[k]; }); };
    var o = hit(b || ''); hit(a || '').forEach(function (k) { if (o.indexOf(k) < 0) o.push(k); });
    return o.slice(0, 3);
  }
  window.NBF_TEST = function (t) { return tagText(t, ''); };
  function plain(t) { return String(t || '').toLowerCase().replace(/[^\p{L}\p{N} ]+/gu, ' ').replace(/\s+/g, ' ').trim(); }
  function isFood(p) { var t = p && p.types || []; return t.indexOf('food') >= 0 || t.indexOf('cafe') >= 0; }
  function short(p) { return String(p && p.name || '').replace(/\s*\([^)]*\)?\s*$/, ''); }
  /* A food street or a market is many dishes, so only its name counts. */
  /* The name of this shop has soba in it, but it sells curry. */
  var FIXED = { 'niigata-bandai-curry': ['curry', 'pork-cutlet'] };
  function tags(p) {
    if (!p) return []; if (FIXED[p.id]) return FIXED[p.id];
    if (p.own) { var o = tagText(p.name, p.dish); return o.length || !p.dish ? o : ['x:' + plain(p.dish)]; }
    var t = p.types || [], o1 = tagText(p.name + ' ' + (p.ja || ''), '');
    if (o1.length || t.indexOf('walk') >= 0 || t.indexOf('photo') >= 0 || t.indexOf('market') >= 0) return o1;
    o1 = tagText(p.order || '', ''); return (o1.length ? o1 : tagText(String(p.special || '').split('. ')[0], '')).slice(0, 2);
  }
  function dishName(k) { return DL[k] ? DL[k][1] : k.slice(2).replace(/^./, function (c) { return c.toUpperCase(); }); }

  /* Everything you eat on the plan now. */
  var memo = { r: null, v: null };
  function planned() {
    var r = C.route(); if (memo.r === r) return memo.v;
    var s = C.state(), out = [];
    r.days.forEach(function (x) {
      var D = x.date, seen = {}, put = function (id, name, tg, meal) { if (seen[id] || (s.stopStatus || {})[D + ':' + id] === 'skip') return; seen[id] = 1; out.push({ d: D, id: id, name: name, tags: tg, meal: meal || '' }); };
      var mealIn = function (id) { var it = (x.items || []).filter(function (q) { return q.id === id; })[0]; return it && it.meal || ''; };
      (x.places || []).forEach(function (id) {
        var lunch = N.plannedLunch(x.plan, id);
        if (lunch || isFood(P[id])) put(id, short(P[id]), tags(P[id]), mealIn(id) || (lunch ? 'lunch' : ''));
      });
      (x.late || []).forEach(function (q) { put(q.id, short(P[q.id]), tags(P[q.id]), q.meal); });
      (x.custom || []).forEach(function (c) { if (/^food/.test(c.type || '')) { var dt = N.ownDish(c), tg = tagText(c.name, dt); put(c.id, c.name, tg.length || !dt ? tg : ['x:' + plain(dt)], ''); } });
      var dm = (s.dayMeals || {})[D] || {};
      ['lunch', 'dinner'].forEach(function (m) {
        var v = dm[m]; if (!v || v === 'flex' || /^hotel:/.test(v)) return;
        if (P[v]) { put(v, short(P[v]), tags(P[v]), m); return; }
        var c = (dm[m === 'lunch' ? 'customLunch' : 'customDinner'] || []).filter(function (q) { return q.id === v; })[0]; if (c) put(c.id, c.name, tagText(c.name, c.note), m); else if (/^cur:/.test(v)) { var cn = v.replace(/^cur:\w:\d+:/, ''); put(v, cn, tagText(cn, ''), m); }
      });
    });
    memo = { r: r, v: out }; return out;
  }
  /* Other days (or other meals on the same day) with the same dish or the same place. */
  function repeats(D, id, tg) {
    var strong = (tg || []).filter(function (k) { return !(DL[k] && DL[k][3]); });
    return planned().filter(function (q) { return !(q.d === D && q.id === id); }).map(function (q) {
      if (q.id === id) return { q: q, why: 'Same place' };
      var k = strong.filter(function (t) { return q.tags.indexOf(t) >= 0; })[0]; return k ? { q: q, why: dishName(k), k: k } : null;
    }).filter(Boolean);
  }
  function repText(D, L) {
    var by = {}; L.forEach(function (r) { (by[r.why] = by[r.why] || []).push(r.q); });
    return Object.keys(by).map(function (w) { var S = by[w].map(function (q) { return q.d === D ? 'today' : N.fmt(q.d); }).filter(function (v, k, a) { return a.indexOf(v) === k; }); return w + ', also ' + S.slice(0, 3).join(' and ') + (S.length > 3 ? ' and ' + (S.length - 3) + ' more' : '') + '.'; }).join(' ');
  }
  function flag(D, id) { var p = P[id]; if (!isFood(p)) return ''; var L = repeats(D, id, tags(p)); return L.length ? ' <span class="fd-rep"><b>Repeat:</b> ' + esc(repText(D, L)) + '</span>' : ''; }

  /* ---------- where you are at each time ---------- */
  function bedPt(x) {
    if (!x || !x.night) return null;
    var s = N.stayOf(x.night.block, C.state()), sp = s && s.place && P[s.place], cc = R.centres.filter(function (z) { return z.block === x.night.block; })[0];
    var q = s && s.lat != null && s.lng != null ? { lat: +s.lat, lng: +s.lng } : sp && sp.lat != null ? sp : cc;
    return q ? { lat: q.lat, lng: q.lng, name: s && s.name || N.name(x.night.block), bed: 1, guess: q === cc ? 1 : 0 } : null;
  }
  /* Airports where a day has time to eat before a flight inside Japan. Position: address search of the Geospatial Information Authority of Japan, 27 December 2026. */
  var PORT = { 'Haneda Airport': { id: 'port-hnd', name: 'Haneda Airport, Terminal 1', lat: 35.549461, lng: 139.78389 } };
  /* The place, the time and the words for a meal at the airport, outside the clock of the day. Null on a day without one. */
  function port(x) {
    if (x.type === 'arrival') return P['narita-t1'] ? { p: P['narita-t1'], t: 690, before: 'the car' } : null;
    if (x.type === 'flight') {
      var terminal = C.dayPlan(x).stops.find(function (q) { return q.id === 'narita-t1'; });
      return terminal ? { p: P['narita-t1'], t: Math.ceil(terminal.arr / 5) * 5, before: 'the flight' } : null;
    }
    var T = x.plan && x.plan.timed, s, leg;
    var stop = T && (x.places || []).find(function (id) { var q = T[id]; s = q && q.prev === 'bed' && (q.segs || []).find(function (g) { return g.mode === 'flight' && PORT[g.from]; }); if (s) leg = q; return !!s; });
    var m = s && /(\d\d):(\d\d)/.exec(s.dep || ''), dep = m ? +m[1] * 60 + +m[2] : 0;
    if (!dep) return null;
    var arrive = C.dayPlan(x).leave + (leg.pre || 0) + leg.segs.slice(0, leg.segs.indexOf(s)).reduce(function (n, seg) { return n + (seg.min || 0); }, 0);
    return arrive <= dep - 70 ? { p: PORT[s.from], t: dep - 70, dep: dep, stop: stop, before: 'the flight' } : null;
  }
  function gaps(x) {
    var q = C.dayPlan(x), by = {}, cg = carGap(x), pl = (x.places || []).slice(), prev = C.route().days[x.i - 1], h0 = bedPt(prev), h1 = bedPt(x), out = [], t = q.leave;
    q.stops.forEach(function (s) { by[s.id] = s; }); if (C.bedStop(x)) pl.pop();
    /* The airport hours before the car sit outside the clock, so a meal there never moves the day back. */
    var ap = port(x); if (ap) out.push({ n: 'early', a: ap.p, b: ap.p, t: ap.t, early: 1, car: false });
    for (var n = 0; n <= pl.length; n++) {
      var a = n ? P[pl[n - 1]] : h0, b = n < pl.length ? P[pl[n]] : h1;
      if (n && by[pl[n - 1]]) t = by[pl[n - 1]].dep;
      if ((x.type === 'arrival' && !n) || (x.type === 'flight' && n === pl.length)) continue;
      out.push({ n: n, a: a && a.lat != null ? a : null, b: b && b.lat != null ? b : null, t: t, car: cg.has(n) });
    }
    if (h1) out.push({ n: 'late', a: h1, b: h1, t: q.eta || 1080, late: 1, car: cg.eve });
    return { L: out, eta: q.eta, leave: q.leave, car: q.car, h0: h0, h1: h1 };
  }
  function reach(p, g) { if (!g.a) return 0; var d = N.km(g.a.lat, g.a.lng, p.lat, p.lng); return g.car && !(g.late && d <= 1.2) ? d < 0.3 ? 5 : d * 1.32 / 42 * 60 + 8 : d <= 1.5 ? d * 1.3 / 4.5 * 60 : d / 18 * 60 + 10; }
  function extra(p, g) {
    if (g.late || g.early) return N.km(g.a.lat, g.a.lng, p.lat, p.lng);
    if (g.a && g.b) return Math.max(0, N.km(g.a.lat, g.a.lng, p.lat, p.lng) + N.km(p.lat, p.lng, g.b.lat, g.b.lng) - N.km(g.a.lat, g.a.lng, g.b.lat, g.b.lng));
    var o = g.a || g.b; return o ? 2 * N.km(o.lat, o.lng, p.lat, p.lng) : 999;
  }
  function openAt(p, D, at) {
    if (p.wk) return isOpen(p.wk, D, at) ? 'open' : 'closed';
    if (N.closedOn(p, D)) return 'closed';
    var h = C.hours(p, D), raw = String(p.hours || '') + ' ' + (p.time || '');
    if (!h) return (/dinner only|evening only/i.test(raw) && at < 1000) || (/lunch only/i.test(raw) && at > 900) ? 'closed' : 'unknown';
    var end = h.lastEntryMin || h.closeMin; if (end != null && h.openMin != null && end <= h.openMin) end += 1440;
    if (h.openMin != null && at < h.openMin - 15) return 'closed'; if (end != null && at > end - 15) return 'closed';
    if (h.windows && h.windows.length > 1 && !h.windows.some(function (w) { return at >= w[0] - 15 && at <= (w[2] ?? w[1]) - 15; })) return 'closed';
    return h.openMin == null && end == null ? 'unknown' : 'open';
  }
  function suits(p, m, D, at) {
    var k = (C.cat(p.id, p, false, null) || {}).key, T = [p.name, p.special, p.time, p.order].join(' '), h = C.hours(p, D);
    if (m === 'breakfast') return /breakfast|morning set|bakery|morning ramen|朝/i.test(T) || !!(h && h.openMin != null && h.openMin <= 540);
    if (m === 'lunch') return k === 'meal' || k === 'shop' || p.own;
    if (m === 'snack') return k === 'snack' || k === 'shop';
    if (m === 'dinner') return k === 'meal' || p.own;
    var e = h && (h.lastEntryMin || h.closeMin); if (e != null && h.openMin != null && e <= h.openMin) e += 1440;
    return (k === 'meal' && e != null && e >= at + 20) || /izakaya|yokocho|late[- ]night|food stall|yatai|until midnight/i.test(T);
  }
  function when(p, g, m) { var r = reach(p, g); return g.late ? (m === 'supper' ? Math.max(1260, g.t + 60) : Math.max(1080, g.t + 20)) + Math.min(r, 25) : g.t + r; }
  /* ---------- where you can eat: the day cut into stretches ----------
     A stretch is a stay at one point (the airport, a stop, the hotel) or a drive between two. Each one has its own clock and its own way
     of getting about, so a place 1.5 km away counts as a walk before you have the car and as a detour after it. */
  var LAND = 60; /* minutes from landing to the shops: passport, bags, customs. An estimate, and the page says so. */
  function carGap(x) {
    var d = C.drive(x.date), hops = d && d.hops || [], pl = x.places || [], q = C.dayPlan(x).car, first = -1, last = -1, at = function (h) { var i = h.b && h.b.id ? pl.indexOf(h.b.id) : -1; return i < 0 ? pl.length : i; };
    hops.forEach(function (h) { if (h.k !== 'car') return; var i = at(h); if (first < 0) first = i; last = i; });
    var next = C.route().days[x.i + 1], eve = q && !!(next && C.ends(next).startPt);
    return { has: function (n) { return q && (x.type !== 'arrival' || first >= 0 && n >= first) && (eve || n <= last); }, kind: function (n) { var h = hops.filter(function (o) { return at(o) === n; })[0]; return h ? h.k : ''; }, first: first, eve: eve };
  }
  /* Meal times. The first meal after landing can be as early as 10:00, and on both flight days lunch can run late. */
  function win(x, m) { var W = MN[m]; return m !== 'lunch' ? W : x.type === 'arrival' ? [W[0], W[1], 600, 930, 690] : x.type === 'flight' ? [W[0], W[1], 660, 930, 735] : W; }
  /* A name short enough for a heading. */
  function tiny(p) { var t = short(p).replace(/\s*\([^)]*\)/g, '').split(', ')[0]; return t.length > 38 ? t.split(' and ')[0] : t; }
  function toH(m) { m = Math.round(m / 5) * 5; return m >= 1435 ? 'midnight' : C.fmtClock(m); }
  function stretches(x) {
    var q = C.dayPlan(x), by = {}, cg = carGap(x), pl = (x.places || []).slice(), prev = C.route().days[x.i - 1], h0 = bedPt(prev), h1 = bedPt(x), out = [], t = q.leave, bed = C.bedStop(x), air = P['narita-t1'];
    q.stops.forEach(function (s) { by[s.id] = s; }); if (bed) pl.pop();
    if (x.type === 'arrival') { var l0 = String(C.M.trip.out.arr).match(/(\d\d):(\d\d)/), ld = l0 ? +l0[1] * 60 + +l0[2] : 535; if (air) out.push({ key: 'air', kind: 'air', at: [air], from: ld + LAND, to: q.leave, n: 'early', title: 'At Narita Airport, before the car', sub: 'You land at ' + C.fmtClock(ld) + '. Allow about an hour for passport and bags.' }); }
    else if (h0 && q.leave > 400) out.push({ key: 'start', kind: 'bed', at: [h0], from: 390, to: q.leave, n: 0, block: prev.night.block, title: 'Near the hotel, before you leave', sub: 'You leave ' + h0.name + ' at ' + C.fmtClock(q.leave) + '.' });
    var ap = x.type === 'arrival' ? null : port(x);
    if (ap && ap.dep) out.push({ key: 'air', kind: 'air', at: [ap.p], from: ap.t, to: ap.dep - 40, n: 'early', title: 'At Haneda Airport, before the flight', sub: 'Allow 30 min for lunch. Finish by ' + C.fmtClock(ap.dep - 40) + ', 40 min before the flight.' });
    var pv = x.type === 'arrival' ? air : h0, shown = false;
    pl.forEach(function (id, i) {
      var p = P[id], s = by[id]; if (!p || p.lat == null) return; if (id === 'narita-t1') { if (x.type === 'flight' && ap) out.push({ key: 'air', kind: 'air', at: [p], from: ap.t, to: 930, n: 'early', title: 'At Narita Airport, before the flight', sub: 'Eat before you go through security. The check-in counter for your flight closes at 15:55.' }); return; }
      if (!s) return;
      if (pv && cg.kind(i) === 'car' && s.arr - t >= 10) { var pick = x.type === 'arrival' && !shown; shown = true; out.push({ key: 'd' + i, kind: 'drive', a: pv, b: p, from: t, to: s.arr, n: i, pick: pick, title: pick ? 'After you pick up the car' : 'On the drive to ' + tiny(p), sub: (pick ? 'On the drive to ' + tiny(p) : 'From ' + (pv.bed ? 'the hotel' : tiny(pv))) + ', by car.' }); }
      var L = out[out.length - 1], near = L && L.kind === 'stop' && N.km(L.at[0].lat, L.at[0].lng, p.lat, p.lng) <= 1.5;
      if (near) { L.at.push(p); L.seg.push({ from: s.arr, to: s.dep + 20, n: i + 1 }); L.to = s.dep + 20; L.title = 'Around ' + tiny(L.at[0]) + ' and ' + (L.at.length > 2 ? (L.at.length - 1) + ' more stops' : tiny(p)); }
      else out.push({ key: 's' + i, kind: 'stop', at: [p], seg: [{ from: s.arr, to: s.dep + 20, n: i + 1 }], from: s.arr, to: s.dep + 20, n: i + 1, title: 'Around ' + tiny(p), sub: (x.type === 'arrival' && !shown ? 'Before you have the car, so on foot.' : 'On foot from the stop.') });
      t = s.dep; pv = p;
    });
    if (h1) {
      var eta = q.eta || 1080; if (pv && cg.kind((x.places || []).length) === 'car' || pv && cg.has(pl.length) && N.km(pv.lat, pv.lng, h1.lat, h1.lng) > 1.5) out.push({ key: 'dz', kind: 'drive', a: pv, b: h1, from: t, to: eta, n: pl.length, title: 'On the drive to ' + N.name(x.night.block), sub: 'From ' + (pv.bed ? 'the hotel' : tiny(pv)) + ', by car.' });
      out.push({ key: 'late', kind: 'bed', at: [h1], from: eta + 10, to: 1435, n: 'late', block: x.night.block, title: h1.guess ? 'In ' + N.name(x.night.block) + ' tonight' : 'Near tonight\'s hotel', sub: h1.name + (h1.guess ? ' has no position yet, so minutes start in the middle of town.' : ', on foot.') + ' You check in at about ' + toH(eta) + '.' });
      if (cg.eve) out.push({ key: 'latecar', kind: 'near', at: [h1], from: eta + 20, to: 1320, n: 'late', title: 'A short drive from ' + inn(h1), sub: 'You keep the car tonight.' });
    }
    return out;
  }
  var stMemo = { r: null, by: {} };
  function stretch(x) { var r = C.route(); if (stMemo.r !== r) stMemo = { r: r, by: {} }; return stMemo.by[x.date] || (stMemo.by[x.date] = stretches(x)); }

  /* Shops you can sit down in, or buy a meal from. A temple, a brewery or a festival on the food list is not one. */
  var NOEAT = /-event-|naritasan|melon-no-mori|aburamo|jozo|shuzo|toko-sake|nagomigura|mentai-(?:park|shop)|marumata|hachimitsuya|kyu-mikasa|tsukimachi|book-center|sasagawa-salt|takahashi-magojuro|kosaka-acacia|tokyo-(?:yanaka|monzen-nakacho|koenji|tateishi|shimbashi-ekimae|jinbocho)$|megane|mitsutaya|kogensha/;
  function eats(p, m) {
    if (!isFood(p) || p.hotel || p.lat == null || NOEAT.test(p.id)) return false; var k = (C.cat(p.id, p, false, null) || {}).key, tg = tags(p), T = [p.name, p.special, p.order].join(' ');
    var sweet = /^(?:ice-cream|coffee|dango|cheesecake|apple-pie|takoyaki)$/, hall = k === 'shop' && (tg.length > 0 || p.types.indexOf('market') >= 0 || /restaurant|food court|dining|canteen|shokudo|eat/i.test(T));
    if (m === 'breakfast') { var h = h9(p); return h || /breakfast|morning set|bakery|morning ramen|朝/i.test(T); }
    if (m === 'snack') return k === 'snack' || hall || tg.some(function (t) { return sweet.test(t); });
    if (m === 'lunch') return k === 'meal' || hall; return k === 'meal';
  }
  function h9(p) { var m = /(\d{1,2}):(\d\d)/.exec(p.hours || ''); return !!m && +m[1] >= 5 && +m[1] * 60 + +m[2] <= 540; }
  function dist(p, g) { return Math.min.apply(null, g.at.map(function (a) { return N.km(a.lat, a.lng, p.lat, p.lng); })); }
  /* With a few stops close together, the place goes with the stop it is closest to, at the time you are there. */
  function segOf(p, g) { if (!g.seg) return g; var b = 0, k = 1e9; g.at.forEach(function (a, i) { var d = N.km(a.lat, a.lng, p.lat, p.lng); if (d < k) { k = d; b = i; } }); return g.seg[b]; }
  /* Minutes and best time for a place on one stretch, or null when it does not work there. */
  function tryAt(p, m, g, x) {
    var D = x.date, W = win(x, m), sg = segOf(p, g), a = 0, b = 0, w0 = W[2], w1 = W[3], km, min, lo, hi, best = W[4];
    if (g.kind === 'drive') {
      a = N.km(g.a.lat, g.a.lng, p.lat, p.lng); b = N.km(p.lat, p.lng, g.b.lat, g.b.lng); km = Math.max(0, a + b - N.km(g.a.lat, g.a.lng, g.b.lat, g.b.lng)); if (km > 7) return null;
      min = km * 1.32 / 42 * 60; lo = hi = g.from + (g.to - g.from) * a / Math.max(0.1, a + b) + min / 2; if (lo < w0 || lo > w1) return null;
    } else {
      km = dist(p, g); var lim = g.kind === 'near' ? 8 : g.kind === 'air' ? 0.9 : 1.2; if (km > lim || g.kind === 'near' && km <= 1.2) return null;
      min = g.kind === 'near' ? km * 1.32 / 42 * 60 + 4 : km * 1.3 / 4.5 * 60; lo = Math.max(w0, sg.from + (km < 0.12 ? 0 : min)); hi = Math.min(w1, sg.to - (g.n === 'late' ? 0 : min)); if (lo > hi) return null;
    }
    var at = Math.min(hi, Math.max(lo, best)), op = openAt(p, D, at);
    if (op === 'closed' && p.wk) {
      var available = (p.wk[dow(D)] || []).map(function (w) {
        return [Math.max(lo, w[0]), Math.min(hi, w[2] || w[1] - 25)];
      }).filter(function (w) { return w[0] <= w[1]; });
      available.forEach(function (w) {
        var t = Math.min(w[1], Math.max(w[0], best));
        if (op === 'closed' || Math.abs(t - best) < Math.abs(at - best)) { at = t; op = 'open'; }
      });
    } else {
      for (var t = lo; op === 'closed' && t <= hi; t += 15) if (openAt(p, D, t) !== 'closed') { at = t; op = openAt(p, D, t); }
    }
    if (op === 'closed') return null; if (m === 'supper' && !p.spot && !suits(p, m, D, at)) return null;
    var hst = g.kind !== 'drive' && short4(m, g, sg, lo); return { p: p, g: g, n: sg.n, a: a, b: b, at: at, km: km, min: min, op: op, hasty: hst, sc: (hst ? 9 : 0) + min + Math.abs(at - best) * 0.08 + (op === 'open' ? 0 : 4) + (g.kind === 'drive' ? 2 : 0) };
  }
  /* Lunch or dinner at a stop needs half an hour before you leave it. A shorter one only shows when the rest of the day has next to nothing. */
  function short4(m, g, sg, lo) { return (m === 'lunch' || m === 'dinner') && g.kind === 'stop' && sg.to - lo < 30; }
  function fit(p, m, x) { var b = null; stretch(x).forEach(function (g) { var f = tryAt(p, m, g, x); if (f && (!b || f.sc < b.sc)) b = f; }); return b; }

  /* Shops without a map position. The town in the Japanese name says where they are, and our own saved places say where that town is. */
  var AREA = [['成田空港', 'Narita Airport', '#narita-t1', 2], ['那珂湊', 'Nakaminato', /Nakaminato/], ['水戸', 'Mito', /^Mito/], ['大子|袋田', 'Daigo', /^Daigo/], ['那須', 'Nasu', /^Nasu/], ['大内宿', 'Ouchijuku', /Ouchijuku/], ['会津若松', 'Aizuwakamatsu', /^Aizu-?wakamatsu(?:, |$)/i], ['米沢', 'Yonezawa', /^(?:Yonezawa|Marunouchi, Yonezawa|Higashi, Yonezawa)/], ['一関', 'Ichinoseki', /^(?:Ichinoseki|Omachi, Ichinoseki)/], ['盛岡', 'Morioka', /^Morioka/], ['花巻', 'Hanamaki', '#osawa-marukan-shokudo'], ['大館', 'Odate', /Odate/], ['弘前', 'Hirosaki', /^Hirosaki(?:,|$)/], ['深浦', 'Fukaura', /Fukaura/], ['象潟', 'Kisakata', /Kisakata/], ['酒田', 'Sakata', /Sakata/], ['鶴岡', 'Tsuruoka', /^Tsuruoka(?:,|$)/], ['新潟|万代', 'Niigata', /Niigata(?: City)?$/], ['相川', 'Aikawa', /Aikawa/], ['小木', 'Ogi', /^Ogi/], ['直江津', 'Naoetsu', /^Naoetsu/], ['十日町', 'Tokamachi', /^(?:Tokamachi|Honcho, Tokamachi)/], ['沼田', 'Numata', /^Numata/], ['軽井沢', 'Karuizawa', /Karuizawa/], ['横川', 'Yokokawa', /Yokokawa/], ['北杜|清泉|萌木', 'Kiyosato', /Kiyosato/], ['甲府', 'Kofu', /^Kofu/], ['富士宮', 'Fujinomiya', /^Fujinomiya/], ['吉田うどん|富士吉田', 'Fujiyoshida', /^Fujiyoshida/], ['河口湖|不動', 'Kawaguchiko', /kawaguchiko/i], ['越中島|門前仲町|富岡店', 'Monzen-nakacho', /^Monzen-nakacho/], ['浜松', 'Hamamatsu', /^Hamamatsu/], ['焼津', 'Yaizu', /^Yaizu/], ['静岡', 'Shizuoka', /^Shizuoka/], ['沼津', 'Numazu', /^Numazu/], ['三島', 'Mishima', /^Mishima/], ['伊東', 'Ito', /^Ito(?:,|$)/], ['秩父', 'Chichibu', /^Chichibu/], ['高崎', 'Takasaki', /^Takasaki/], ['長崎', 'Nagasaki', /^Nagasaki/], ['阿蘇', 'Aso', /^Aso/], ['熊本', 'Kumamoto', /^Kumamoto/], ['鹿児島|天文館', 'Kagoshima', /^Kagoshima/], ['宮崎', 'Miyazaki', /^Miyazaki/], ['神保町', 'Jinbocho', '#tokyo-jinbocho'], ['根津|谷中', 'Yanaka and Nezu', '#tokyo-yanaka'], ['浅草', 'Asakusa', /^Asakusa/], ['神田', 'Kanda', '#tokyo-biryani-osawa'], ['高円寺', 'Koenji', '#tokyo-koenji']].map(function (a) {
    var L = typeof a[2] === 'string' ? [P[a[2].slice(1)]].filter(Boolean) : R.places.filter(function (p) { return p.lat != null && a[2].test(p.town || ''); }), mid = function (k) { var v = L.map(function (p) { return p[k]; }).sort(function (q, r) { return q - r; }); return v[Math.floor(v.length / 2)]; };
    return L.length ? { rx: new RegExp(a[0]), name: a[1], lat: mid('lat'), lng: mid('lng'), r: a[3] || (/^(?:Yanaka|Jinbocho|Asakusa|Kanda|Koenji|Monzen)/.test(a[1]) ? 1.6 : 3.5) } : null;
  }).filter(Boolean);
  /* Two names in one, or a kind of shop instead of a shop, is nothing you can look up. */
  var VAGUE = /\/| or |half-board|kaiseki|buffet|izakaya$|teishoku$|onsen dinner|in-flight|seafood$|soba by|cafes$|pottery/i, pool = null;
  /* Ideas we found on the map (js/spots.js) have a position, so they get minutes and join the day like a saved place. */
  var SPOT = window.NBSPOT || { ideas: {}, air: {}, late: [], near: [], bare: [] };
  /* Open hours from a page we opened (js/shops.js). They sit on the idea and on its map point, so a closed day or a late hour takes it off the list. */
  var SHOP = window.NBSHOP || { h: {}, more: [] }, DAYN = ['Sundays', 'Mondays', 'Tuesdays', 'Wednesdays', 'Thursdays', 'Fridays', 'Saturdays'];
  function dow(D) { return new Date(D + 'T00:00:00Z').getUTCDay(); }
  function hoursOn(o) { var q = SHOP.h[o.id]; if (!q) return o; o.w = q[0].d || [q[0], q[0], q[0], q[0], q[0], q[0], q[0]]; o.hn = q[1]; o.hu = q[2]; o.ck = 1; if (o.pos) o.pos.wk = o.w; return o; }
  function isOpen(w, D, at) { return (w[dow(D)] || []).some(function (v) { return at >= v[0] && at <= (v[2] || v[1] - 25); }); }
  function wkText(o, D) {
    var w = o.w[dow(D)] || [], n = o.hn ? '. ' + o.hn : '', end = function (t) { return t === 1440 ? 'midnight' : toH(t % 1440); }; if (!w.length) return 'Closed on ' + DAYN[dow(D)] + n;
    if (w[0][0] === 0 && w[0][1] === 1440) return 'Open 24 hours' + n; var lo = w.every(function (v) { return v[2] && v[3] !== 0; });
    return 'Open ' + w.map(function (v) { return toH(v[0]) + ' to ' + end(v[1]); }).join(' and ') + (lo ? '. Last order ' + w.map(function (v) { return end(v[2]); }).join(' and ') : '') + n;
  }
  function till(o, D, at) { var v = (o.w[dow(D)] || []).filter(function (q) { return at >= q[0] && at < q[1]; })[0]; return !v ? '' : v[0] === 0 && v[1] === 1440 ? 'Open 24 hours' : 'Open until ' + (v[1] === 1440 ? 'midnight' : toH(v[1] % 1440)); }
  function spotAt(id, n, ja, lat, lng) { return { id: id, name: n, ja: ja, lat: lat, lng: lng, hours: '', types: ['restaurant'], sources: [], spot: 1 }; }
  function spotOn(o) { var a = SPOT.air[o.id], s = SPOT.ideas[o.id], t = P['narita-t1']; if (a && t) { o.pos = spotAt(o.id, o.n, o.ja, t.lat, t.lng); o.hr = a; } else if (s) { if (s[3]) o.ja = s[3]; o.gsi = s[2] === 'gsi'; o.pos = spotAt(o.id, o.n, o.ja, s[0], s[1]); } hoursOn(o); }
  /* Open times of a late place for one day, in minutes. Null when the map has none. */
  function lateOn(o, D) { return o.w ? o.w[new Date(D + 'T00:00:00Z').getUTCDay()] || [] : null; }
  function lateText(o, D, at) { var w = lateOn(o, D); if (!w) return 'Hours not checked'; var q = w.filter(function (v) { return at >= v[0] && at < v[1]; })[0] || w[w.length - 1]; if (!q) return 'Hours not checked'; return (q[0] === 0 && q[1] === 1440 ? 'Open 24 hours' : 'Open until ' + toH(q[1] % 1440)) + ' on the map. Not checked'; }
  function slug(t) { return 'i-' + plain(t).replace(/ /g, '-').slice(0, 60); }
  /* Hours that stand only in the text of an idea: "9:30 to 16:00", "11:00 to 18:00, last order 17:30". They only move or drop the suggested time. */
  function textHours(t) {
    var m = function (s) { var q = s.split(':'); return +q[0] * 60 + +q[1]; }, w = [];
    String(t || '').replace(/(\d{1,2}:\d\d) (?:to|and|until) (\d{1,2}:\d\d|midnight)(?:,? \(?last (?:food )?orders? (\d{1,2}:\d\d))?/gi, function (_, a, b, c) { var o = m(a), e = b === 'midnight' ? 1440 : m(b); if (e < o) e += 1440; w.push(c ? [o, e, m(c) < o ? m(c) + 1440 : m(c)] : [o, e]); return _; });
    return w.length ? [w, w, w, w, w, w, w] : null;
  }
  function ideaPool() {
    if (pool) return pool; pool = []; var seen = {}, names = R.places.filter(isFood).map(function (p) { return plain(short(p)); });
    var add = function (o) { var W1 = plain(o.n).split(' '), w = W1.slice(0, 2).join(' '), k = o.m + ':' + plain(o.n); if (seen[k] || VAGUE.test(o.n) || /\bLook for it in\b/.test(o.t || '') || o.ja && pool.some(function (q) { return q.m === o.m && q.ja === o.ja; })) return; if (!o.src && (names.some(function (n) { return (' ' + n + ' ').indexOf(' ' + w + ' ') >= 0 || W1[0].length > 5 && !/^(?:restaurant|kaitenzushi|izakaya|bakery|trattoria|tonkatsu)$/.test(W1[0]) && n.split(' ').indexOf(W1[0]) >= 0; }) || pool.some(function (q) { return q.m === o.m && plain(q.n).split(' ')[0] === plain(o.n).split(' ')[0]; }))) return; seen[k] = 1; o.id = slug(o.n); o.tags = tagText(o.n + ' ' + (o.ja || ''), o.t); spotOn(o); pool.push(o); };
    Object.keys(M.food || {}).forEach(function (b) { M.food[b].forEach(function (l) { var c = R.centres.filter(function (z) { return z.block === b; })[0]; add({ n: l[1], ja: l[2], t: l[3], src: l[4], shut: l[5] || [], near: l[6] || '', m: { Morning: 'breakfast', Eat: 'dinner', Buy: 'snack' }[l[0]], block: b, area: c ? { name: N.name(b), lat: c.lat, lng: c.lng, r: 3.5 } : null }); }); });
    var CM = C.curatedAll(); Object.keys(CM).forEach(function (k) { ['lunch', 'dinner'].forEach(function (m) { (CM[k][m] || []).forEach(function (o) { var ar = AREA.filter(function (a) { return a.rx.test(o.q || ''); })[0]; if (ar) add({ n: o.name, ja: o.q, t: o.spec || '', src: o.src || '', shut: [], m: m, area: ar }); }); }); });
    SPOT.late.forEach(function (l) { pool.push(hoursOn({ id: l.i, n: l.n, ja: l.ja, t: l.t, src: '', shut: [], m: 'supper', w: l.w, shop: l.s, late: 1, area: { name: '', lat: l.at[0], lng: l.at[1], r: 1.2 }, pos: spotAt(l.i, l.n, l.ja, l.at[0], l.at[1]), tags: l.s ? [] : tagText(l.n + ' ' + l.ja, l.t) })); });
    SPOT.late.filter(function (l) { return l.d; }).map(function (l) { return { i: l.i, n: l.n, ja: l.ja, t: l.t, at: l.at, w: l.w, m: ['dinner'] }; }).concat(SPOT.near || [], SHOP.more).forEach(function (l) { l.m.forEach(function (m) { if (pool.some(function (q) { return q.m === m && q.pos && q.ja === l.ja && q.pos.lat === l.at[0]; })) return; pool.push(hoursOn({ id: l.i, n: l.n, ja: l.ja, t: l.t, src: '', shut: [], m: m, w: l.w, map: 1, gsi: /^x-/.test(l.i), area: { name: '', lat: l.at[0], lng: l.at[1], r: 1.2 }, pos: spotAt(l.i, l.n, l.ja, l.at[0], l.at[1]), tags: tagText(l.n + ' ' + l.ja, l.t) })); }); });
    /* A dinner place that serves until 22:30 or later is a late one too, when it is known to be near that hotel. */
    pool.filter(function (o) { return o.ck && o.m === 'dinner' && !o.map && (o.pos || o.block) && o.w.some(function (d) { return d.some(function (v) { return (v[2] || v[1] - 30) >= 1330; }); }) && !pool.some(function (q) { return q.m === 'supper' && (q.id === o.id || q.ja === o.ja); }); }).forEach(function (o) { var c = {}; Object.keys(o).forEach(function (k) { c[k] = o[k]; }); c.m = 'supper'; pool.push(c); });
    Object.keys(LASTSHOP).forEach(function (hotel) { LASTSHOP[hotel].forEach(function (l) {
      if (l.km <= 1.5 || !l.at || !l.hours) return;
      var id = slug(l.n), pos = spotAt(id, l.n, l.ja, l.at[0], l.at[1]), w = Array(7).fill([l.hours]);
      pool.push({ id: id, n: l.n, ja: l.ja, t: l.kind, m: 'lastshop', ck: 1, w: w, hu: l.hu, hn: l.note, pos: pos, tags: [] });
    }); });
    return pool;
  }
  function ideaById(id) { return ideaPool().filter(function (o) { return o.id === id; })[0] || null; }
  function ideaAt(o, m, x) {
    var W = win(x, m), best = null; if (!o.area || o.shut.indexOf((new Date(x.date + 'T00:00:00Z').getUTCDay())) >= 0) return null;
    if (o.pos) {
      var tw = o.w ? !o.ck && o.w : textHours(o.t), point = tw ? Object.assign({}, o.pos, { wk: tw }) : o.pos;
      best = fit(point, m, x); if (!best) return null;
      if (o.hr && (best.at < o.hr[0] || best.at > o.hr[1])) return null;
      return { o: o, g: best.g, n: best.n, a: best.a, b: best.b, at: best.at, km: best.km, min: best.min, hasty: best.hasty, op: o.hr ? 'open' : o.ck ? best.op : 'unknown', sc: best.sc + (o.hr ? -4 : o.ck ? (o.shop ? 2 : m === 'supper' ? -1 : 2) : o.late ? (o.shop ? 3 : 0) : o.src ? 3 : o.map ? (o.w ? 5 : 8) : 7) };
    }
    stretch(x).forEach(function (g) {
      var sg = segOf(o.area, g), lo = Math.max(W[2], sg.from), hi = Math.min(W[3], sg.to); if (lo > hi || g.kind === 'near') return;
      if (o.block && g.block !== o.block && m !== 'snack') return; if (o.block && m === 'breakfast' && g.key !== 'start') return;
      var d = g.kind === 'drive' ? (Math.max(0, N.km(g.a.lat, g.a.lng, o.area.lat, o.area.lng) + N.km(o.area.lat, o.area.lng, g.b.lat, g.b.lng) - N.km(g.a.lat, g.a.lng, g.b.lat, g.b.lng))) : dist(o.area, g); if (d > (o.block && g.block === o.block ? 9 : o.area.r)) return;
      var at = Math.min(hi, Math.max(lo, W[4])), hw = o.ck ? o.w : textHours(o.t); if (hw && !isOpen(hw, x.date, at)) { for (at = lo; at <= hi && !isOpen(hw, x.date, at);) at += 15; if (at > hi) return; } var sc = d * 3 + Math.abs(at - W[4]) * 0.08 + (g.kind === 'drive' ? 3 : 0); if (!best || sc < best.sc) best = { o: o, g: g, n: sg.n, at: at, sc: sc + 10 + (o.src ? 0 : o.ck ? 2 : 6), op: o.ck ? 'open' : 'unknown', hasty: short4(m, g, sg, lo) };
    });
    return best;
  }
  /* One meal on one day: the options sorted into the stretches they belong to, in the order of the day. */
  var bdMemo = { r: null, by: {} };
  function board(x, m) {
    var r = C.route(); if (bdMemo.r !== r) bdMemo = { r: r, by: {} }; var k = x.date + m; if (bdMemo.by[k]) return bdMemo.by[k];
    var on = {}, onN = {}, s = C.state(), by = {}, mm = m; (x.places || []).forEach(function (id) { on[id] = 1; }); (x.late || []).forEach(function (q) { on[q.id] = 1; }); Object.keys(on).forEach(function (id) { if (P[id] && P[id].own) onN[P[id].name] = 1; });
    var put = function (f) { if (!f) return; var g = by[f.g.key] = by[f.g.key] || { g: f.g, L: [], lo: 1440, hi: 0 }; g.L.push(f); g.lo = Math.min(g.lo, f.at); g.hi = Math.max(g.hi, f.at); };
    R.places.forEach(function (p) { if (on[p.id] || (s.places[p.id] || {}).st === 'no' || !eats(p, mm)) return; put(fit(p, m, x)); });
    ideaPool().forEach(function (o) { if (o.m === m && !onN[o.n]) put(ideaAt(o, m, x)); });
    /* Less than 8 minutes before the last order is too tight, and a shop stands in the list once. */
    var all = Object.keys(by).flatMap(function (q) { return by[q].L; }).sort(function (a, b) { return a.sc - b.sc; });
    all.forEach(function (f, i) {
      var w = f.p ? f.p.wk : f.o.ck ? f.o.w : null, v = w && (w[dow(x.date)] || []).filter(function (q) { return f.at >= q[0] && f.at <= (q[2] || q[1]); })[0]; if (v && (v[2] || v[1] - 25) - f.at < 8) f.hasty = true;
      var ja = (f.p || f.o).ja, at = f.p || f.o.pos; if (ja && all.some(function (h, j) { var ht = h.p || h.o.pos; return j < i && !h.dup && (h.p || h.o).ja === ja && (!at || !ht || at.lat == null || ht.lat == null || /店$/.test(ja) || N.km(at.lat, at.lng, ht.lat, ht.lng) < 0.3); })) f.dup = 1;
    });
    Object.keys(by).forEach(function (q) { by[q].L = by[q].L.filter(function (f) { return !f.dup; }); if (!by[q].L.length) delete by[q]; });
    var calmN = 0; Object.keys(by).forEach(function (q) { by[q].L.forEach(function (f) { if (!f.hasty) calmN++; }); }); if (calmN > 1) Object.keys(by).forEach(function (q) { by[q].L = by[q].L.filter(function (f) { return !f.hasty; }); if (!by[q].L.length) delete by[q]; });
    var chain = function (f) {
      var p = f.p || f.o.pos, n = f.p ? f.p.name : f.o.n;
      var brand = /^(Hanamaru Udon|Marugame Seimen|Freshness Burger)\b/i.exec(n);
      return p && p.lat != null && brand ? { p: p, name: brand[0].toLowerCase() } : null;
    };
    var retained = [], duplicates = new Set();
    Object.keys(by).flatMap(function (q) { return by[q].L; }).sort(function (a, b) { return a.sc - b.sc; }).forEach(function (f) {
      var k = chain(f); if (!k) return;
      if (retained.some(function (q) { return q.name === k.name && N.km(q.p.lat, q.p.lng, k.p.lat, k.p.lng) <= 1; })) duplicates.add(f);
      else retained.push(k);
    });
    var L = stretch(x).map(function (g) { return by[g.key]; }).filter(Boolean).filter(function (g) {
      g.L = g.L.filter(function (f) { return !duplicates.has(f); }).sort(function (a, b) { return a.sc - b.sc; });
      return g.L.length;
    });
    if (L.length > 1) { var W = MN[m], pick = L.slice().sort(function (a, b) { return (a.L[0].sc - b.L[0].sc) - Math.min(3, a.L.length) + Math.min(3, b.L.length); })[0]; pick.best = 1; }
    return bdMemo.by[k] = L;
  }

  /* ---------- shortlist: a heart on a place, kept with the plan ----------
     Kept in state.stopStatus as "2027-05-18:short:lunch:id", because the sync server already lets that field through. */
  function sKey(D, m, id) { return D + ':short:' + m + ':' + id; }
  function shortIds(D, m) { var s = C.state().stopStatus || {}, p = D + ':short:' + m + ':'; return Object.keys(s).filter(function (k) { return k.indexOf(p) === 0 && s[k] === 'short'; }).map(function (k) { return k.slice(p.length); }).filter(function (id) { return P[id] || ideaById(id); }); }
  function isShort(D, m, id) { return (C.state().stopStatus || {})[sKey(D, m, id)] === 'short'; }
  function shortList(x, m) { return shortIds(x.date, m).filter(function (id) { return !(x.places || []).concat((x.late || []).map(function (q) { return q.id; })).some(function (o) { return o === id; }); }).map(function (id) { var o = P[id] ? null : ideaById(id), f = o ? ideaAt(o, m, x) : fit(P[id], m, x); return f || { p: P[id], o: o, g: null, op: 'unknown' }; }); }
  function mName(x, m) { return m === 'lunch' && x.type === 'arrival' ? 'First meal after landing' : MN[m][1]; }
  function heart(x, m, id, nm) { if (C.isF()) return isShort(x.date, m, id) ? '<span class="fd-h1" title="On the shortlist">' + HEART + '<span class="vh">On the shortlist</span></span>' : ''; var on = isShort(x.date, m, id); return '<button type="button" class="fd-heart" data-fd="heart" data-d="' + x.date + '" data-m="' + m + '" data-id="' + esc(id) + '" data-k="h-' + m + esc(id) + '" aria-pressed="' + on + '" aria-label="Shortlist ' + esc(nm) + ' for ' + MN[m][1].toLowerCase() + '">' + HEART + '<span class="fh-t">' + (on ? 'Shortlisted' : 'Shortlist') + '</span></button>'; }

  /* ---------- cards ---------- */
  var JA = { breakfast: '\u671d\u98df', lunch: '\u663c\u98df', snack: '\u304a\u3084\u3064', dinner: '\u5915\u98df', supper: '\u591c\u98df' };
  var HEART = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20s-7.5-4.7-7.5-10.2A4.3 4.3 0 0 1 12 7.2a4.3 4.3 0 0 1 7.5 2.6C19.5 15.3 12 20 12 20z"/></svg>', CHECK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
  var MI = { drive: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 16.5v-4l2.2-5.2h12.6l2.2 5.2v4zM3.5 12.5h17"/><circle cx="7.5" cy="16.8" r="1.9"/><circle cx="16.5" cy="16.8" r="1.9"/></svg>', stop: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="13" cy="4.5" r="1.8"/><path d="M9 21l2.5-6L9.5 12l1-4.5 4 1.5 1 3 2.5 1M13 13l2 3 1 5M7 12l3.5-4.5"/></svg>', air: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10.5 13.5L3 11l1.5-1.5 7.5.5 4.5-4.5c1-1 3-1.5 3.5-1s0 2.5-1 3.5L14.5 12.5l.5 7.5L13.5 21.5l-2.5-7.5-3.5 3 .2 2.3L6.5 20.5 5 18l-2.5-1.5 1.2-1.2 2.3.2z"/></svg>', bed: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 19V6M3.5 16h17v3M20.5 16v-3a3 3 0 0 0-3-3H10v6"/><circle cx="6.8" cy="11.8" r="1.8"/></svg>' }; MI.near = MI.drive;
  /* Only 1 in 20 food places has a free photo, so every food picture is a drawing. The photo is on the page of the place. */
  function pic(p, o, tg) { return window.NBDISH.art(window.NBDISH.keyOf(tg, p, o && o.t)); }
  /* "Two minutes from the hotel" was written for the hotel on the plan. With another hotel it goes away. */
  function planHotel(b) { var a = N.stayOf(b, C.state()), d = N.stayOf(b, N.defaultState()); return !!a && !!d && a.name === d.name; }
  function mins(f) {
    if (f.o && !f.o.pos) return 'In ' + f.o.area.name + (f.o.near && planHotel(f.o.block) ? '. ' + f.o.near : ''); if (!f.g) return 'Not on the way at this time'; var k = f.g.kind, n = Math.max(1, Math.round(f.min));
    if (k === 'air' && f.km < 0.9) return 'In the terminal'; if (k === 'drive') { var A = f.g.a, B = f.g.b; return (n < 3 ? 'On the way' : 'About ' + n + ' min extra by car') + (f.a < 2.5 ? ', near ' + (A.bed ? inn(A) : tiny(A)) : f.b < 2.5 ? ', near ' + (B.bed ? inn(B) : tiny(B)) : ', about ' + Math.max(5, Math.round(f.a * 1.32 / 5) * 5) + ' km into the drive'); } if (k === 'near') return 'About ' + n + ' min by car';
    var H1 = k === 'bed' && f.g.at[0]; return f.km < 0.12 ? H1 ? H1.guess ? 'In the middle of town' : 'Right by the hotel' : 'Right here' : 'About ' + n + ' min on foot' + (H1 && H1.guess ? ' from the middle of town' : '');
  }
  /* A hotel you typed in without a position is not on the map, so we start from the middle of town and say so. */
  function inn(h) { return h.guess ? 'the middle of town' : 'the hotel'; }
  /* What it serves, then its hours: from its page, or from the map with a warning. Older ideas have checked hours in their own words. */
  function ideaText(o, D, at) { var t = String(o.t || '').trim(), h = o.ck ? (/\d:\d\d/.test(t) && isOpen(o.w, D, at) ? '' : wkText(o, D)) : o.late || o.map ? lateText(o, D, at) : ''; return t && h ? t.replace(/\.$/, '').replace(/^[a-z]/, function (c) { return c.toUpperCase(); }) + '. ' + h : t || h || 'Not checked'; }
  function card(x, m, f) {
    var p = f.p, o = f.o, id = p ? p.id : o.id, nm = p ? p.name : o.n, ja = p ? p.ja : o.ja, D = x.date, tg = p ? tags(p) : o.tags, rp = repeats(D, id, tg), F0 = C.isF();
    var hrs = p ? hoursOf(p, f.op, D, f.at) : ideaText(o, D, f.at || MN[m][4]);
    return '<li class="fc' + (isShort(D, m, id) ? ' is-short' : '') + '" data-card="' + esc(id) + '">' + pic(p, o, tg) + heart(x, m, id, nm) + '<div class="fc-b">' + '<span class="fc-d">' + (tg.length ? tg.slice(0, 2).map(function (k) { return esc(dishName(k)); }).join(', ') : 'Place to eat') + '</span>' +
      (p ? '<button type="button" class="fc-n" data-act="place" data-id="' + esc(id) + '">' + esc(short(p)) + '</button>' : '<b class="fc-n">' + esc(nm) + '</b>') + (ja && ja !== nm ? '<span class="fc-ja" lang="ja">' + esc(ja) + '</span>' : '') +
      '<span class="fc-w">' + esc(mins(f)) + '</span><span class="fc-h' + (f.op === 'open' ? ' open' : '') + '">' + esc(hrs) + '</span>' + (o && !o.src && !o.late && !o.map && !o.ck ? '<span class="fc-u">' + (o.pos ? 'Hours not checked' : 'Only a name to look up') + '</span>' : '') +
      (rp.length ? '<span class="fd-rep"><b>Repeat:</b> ' + esc(repText(D, rp)) + '</span>' : '') + '</div><div class="fc-a">' +
      (o ? '<a class="btn small" href="https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(o.ja || o.n) + '" target="_blank" rel="noopener">Map<span class="vh"> of ' + esc(nm) + '</span></a>' + (/^https?:/.test(o.src || '') ? '<a class="btn small" href="' + ea(o.src) + '" target="_blank" rel="noopener">Source<span class="vh"> for ' + esc(nm) + '</span></a>' : o.hu ? '<a class="btn small" href="' + ea(o.hu) + '" target="_blank" rel="noopener">Hours page<span class="vh"> of ' + esc(nm) + '</span></a>' : '') + (F0 ? '' : o.pos ? '<button type="button" class="btn small fc-add" data-fd="spot" data-idea="' + esc(o.id) + '" data-n="' + (f.g ? f.n : '') + '" data-d="' + D + '" data-m="' + m + '" aria-label="Add ' + esc(nm) + ' to the day">Add to the day</button>' : '<button type="button" class="btn small fc-add" data-fd="idea" data-idea="' + esc(o.id) + '" data-n="' + (f.g ? f.n : '') + '" data-d="' + D + '" data-m="' + m + '" data-name="' + esc(o.n) + '" data-q="' + esc(o.ja || o.n) + '" data-dish="' + esc(tg[0] ? dishName(tg[0]) : '') + '" aria-label="Add to the day: ' + esc(nm) + '">Add to the day</button>') :
        '<a class="btn small" href="https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(p.ja || p.name) + '" target="_blank" rel="noopener">Map<span class="vh"> of ' + esc(nm) + '</span></a>' + (F0 ? '' : '<button type="button" class="btn small fc-add" data-fd="add" data-d="' + D + '" data-id="' + esc(id) + '" data-n="' + (f.g ? f.n : ((gapFor(x, gaps(x), null, m) || {}).n ?? '')) + '" data-m="' + m + '" aria-label="Add ' + esc(nm) + ' to the day">Add to the day</button>')) + '</div></li>';
  }
  function groupHtml(x, m, q, i, max) {
    var g = q.g, W = win(x, m), a = Math.max(g.from, W[2]), b = Math.min(g.n === 'late' ? W[3] : g.to, W[3]), L = q.L, cap = max || 6, tm = g.kind === 'drive' ? 'about ' + toH(q.lo) : toH(a) === toH(b) ? 'about ' + toH(a) : toH(a) + ' to ' + toH(b);
    return '<section class="fg fg-' + g.kind + (q.best ? ' best' : '') + '" data-g="' + g.key + '"><header class="fg-h"><span class="fg-i">' + MI[g.kind] + '</span><div><h4>' + esc(g.title) + '</h4><p>' + esc(g.sub) + '</p></div><span class="fg-t">' + tm + (q.best ? '<b>Best fit</b>' : '') + '</span></header><ul class="fcs" data-sx="' + m + '-' + g.key + '">' + L.slice(0, cap).map(function (f) { return card(x, m, f); }).join('') + '</ul>' +
      (L.length > cap ? '<details class="fd-more" data-optkey="fd:' + x.date + ':' + m + ':' + g.key + '"><summary>' + (L.length - cap) + ' more here</summary><ul class="fcs" data-sx="' + m + '-' + g.key + '-b">' + L.slice(cap, 24).map(function (f) { return card(x, m, f); }).join('') + '</ul></details>' : '') + '</section>';
  }
  function row(x, q, m, G, inSheet) {
    var p = q.p, D = x.date, tg = tags(p), rp = repeats(D, p.id, tg);
    return '<li class="fd-row"><span class="fd-ph">' + pic(p, null, tg) + '</span><div class="fd-b"><button type="button" class="link-btn fd-n" data-act="place" data-id="' + esc(p.id) + '">' + esc(p.name) + '</button>' + (p.ja && p.ja !== p.name ? '<span class="fd-ja" lang="ja">' + esc(p.ja) + '</span>' : '') + dishes(tg) +
      '<span class="fd-w">' + far(q) + '.</span><span class="fd-h' + (q.op === 'open' ? '' : ' no') + '">' + esc(hoursOf(p, q.op, D)) + '</span>' + (rp.length ? '<span class="fd-rep"><b>Repeat:</b> ' + esc(repText(D, rp)) + '</span>' : '') + '</div>' +
      (C.isF() ? '' : '<button type="button" class="btn small" data-fd="add" data-d="' + D + '" data-id="' + esc(p.id) + '" data-n="' + q.g.n + '" data-m="' + m + '" aria-label="Add ' + esc(p.name) + '">Add</button>') + '</li>';
  }
  function gapName(x, g, G) { return g.n === 'early' ? 'At the airport, before ' + (port(x) || { before: 'the car' }).before : g.n === 'late' ? 'After check-in at ' + (G.h1 ? G.h1.name : 'the hotel') : !g.n ? 'Before ' + (g.b ? short(g.b) : 'the first stop') : 'After ' + short(g.a || P[x.places[g.n - 1]]); }
  function far(q) {
    var km = q.ex < 10 ? q.ex.toFixed(1) : Math.round(q.ex);
    if (q.g.early) return q.ex < 0.9 ? 'In the terminal' : 'About ' + km + ' km from the terminal, in a straight line';
    if (q.g.late) return q.ex < 0.15 ? 'Right by the hotel' : 'About ' + km + ' km from the hotel, in a straight line';
    return q.ex < 1 ? 'Right on the way' : 'About ' + km + ' km extra, in a straight line';
  }
  /* The sentence of the hours that covers this time, "Main service 11:00 to 18:00" at 10:55, else the first one. */
  function hourPart(t, at) {
    var S = t.split('. '), hit = function (s) { var w = textHours(s); return w && w[0].some(function (v) { return at >= v[0] - 15 && at <= (v[2] || v[1]); }); };
    return at == null || !textHours(S[0]) || hit(S[0]) ? S[0] : S.filter(hit)[0] || S[0];
  }
  function hoursOf(p, op, D, at) { var h = /^(akita-akai-bunko|shimabara-himematsuya)$/.test(p.id) && C.hours(p, D); if (p.id === 'akita-akai-bunko' && !h) return 'Hours not checked for this day'; var t = hourPart(String(p.hours || ''), at); if (t.length > 80) t = t.slice(0, 80).replace(/[,;]?\s+\S*$/, ''); t = t.replace(/\s*\([^)]*$/, '').replace(/[,.\s]+$/, ''); if (h && h.openMin != null && h.closeMin != null) t = 'Open ' + toH(h.openMin) + ' to ' + toH(h.closeMin); return N.closedOn(p, D) ? 'Closed that day' : op === 'open' ? t : p.hours && op === 'closed' ? 'Shut at that time. ' + t : 'Hours not checked'; }
  function dishes(tg) { return tg.length ? '<span class="fd-d">' + tg.map(function (k) { return esc(dishName(k)); }).join(', ') + '</span>' : ''; }

  /* ---------- what is on the plan for each meal ---------- */
  function mealAt(t) { return t < 630 ? 'breakfast' : t < 660 ? 'snack' : t <= 880 ? 'lunch' : t < 1020 ? 'snack' : t < 1260 ? 'dinner' : 'supper'; }
  function mealsOn(x) {
    var q = C.dayPlan(x), by = {}; q.stops.forEach(function (s) { by[s.id] = s; });
    return planned().filter(function (e) { return e.d === x.date; }).map(function (e) { var s = by[e.id], k = P[e.id] && (C.cat(e.id, P[e.id], false, null) || {}).key; return { e: e, at: s && s.arr, meal: e.meal || (k === 'snack' || (k && k !== 'meal' && s && !(s.arr >= 660 && s.arr <= 855)) ? 'snack' : s ? mealAt(s.arr) : 'lunch') }; });
  }
  function inc(x, m) {
    var prev = C.route().days[x.i - 1], d = m === 'breakfast' ? prev : m === 'dinner' ? x : null; if (!d || !d.night) return null;
    var s = N.stayOf(d.night.block, C.state()), q = C.stayMeals(s, s && P[s.place]), v = m === 'breakfast' ? q.breakfast : q.dinner; return v ? { v: v, t: m === 'breakfast' ? q.bText : q.dText } : null;
  }
  function included(x, m) { var v = inc(x, m); return !v ? '' : v.v === true ? '<p class="fd-inc">' + CHECK + '<span>' + esc(v.t) + '. You only need a place if you want to eat out.</span></p>' : '<p class="fd-inc opt">' + esc(v.t) + '.</p>'; }
  function status(x, m) {
    var on = mealsOn(x).filter(function (o) { return o.meal === m; }), sh = shortList(x, m), v = inc(x, m);
    if (on.length) return { s: 'plan', on: on, sh: sh }; if (sh.length) return { s: 'short', on: on, sh: sh }; if (v && v.v === true) return { s: 'inc', on: on, sh: sh, t: v.t };
    if (x.type === 'arrival' && m === 'breakfast') return { s: 'na', t: 'On the plane', on: on, sh: sh }; if (x.type === 'flight' && (m === 'dinner' || m === 'supper')) return { s: 'na', t: 'On the plane', on: on, sh: sh };
    return { s: 'none', on: on, sh: sh };
  }
  function openBtn(D, n, label, meal) { return '<button type="button" class="btn small fd-open" data-fd="open" data-d="' + D + '"' + (n == null ? '' : ' data-n="' + n + '"') + (meal ? ' data-m="' + meal + '"' : '') + '>' + esc(label) + '</button>'; }

  /* The plate row: the meals of a day side by side. On the Days page it opens the choice, on the Food page it jumps down to the meal. */
  function plates(x, where) {
    var L = MEALS.filter(function (m) { return m[0] !== 'supper' || status(x, 'supper').s !== 'none' || bare(x) || where === 'food' && live(x) && board(x, 'supper').length > 0; });
    return '<div class="plates" data-n="' + L.length + '">' + L.map(function (m) {
      var k = m[0], s = status(x, k), it = s.s === 'plan' ? s.on[0].e : null, f = s.s === 'short' ? s.sh[0] : null, p = it ? P[it.id] : f && f.p, tg = it ? it.tags : f ? (f.p ? tags(f.p) : f.o.tags) : [], nB = s.s === 'none' && where === 'day' && live(x) ? board(x, k).reduce(function (a, g) { return a + g.L.length; }, 0) : 0;
      var img = s.s === 'plan' || s.s === 'short' ? pic(p, f && f.o, tg) : s.s === 'inc' ? window.NBDISH.art('hotel') : s.s === 'na' ? '<span class="dish none">' + MI.air + '</span>' : '<span class="dish none">' + PLUS + '</span>';
      var txt = s.s === 'plan' ? esc(it.name.replace(/\s*\([^)]*\)?\s*$/, '')) + (s.on.length > 1 ? '</small><small class="pl-m">and ' + (s.on.length - 1) + ' more' : '') : s.s === 'short' ? (C.isF() ? s.sh.length + ' shortlisted' : s.sh.length > 1 ? 'Pick 1 of ' + s.sh.length : 'Shortlisted') : s.s === 'inc' ? 'At the hotel' : s.s === 'na' ? s.t : nB ? nB + (nB === 1 ? ' idea' : ' ideas') : 'Choose';
      var inner = img + (s.s === 'plan' || s.s === 'inc' ? '<span class="pl-ok">' + CHECK + '</span>' + (s.s === 'plan' && s.sh.length ? '<span class="pl-n left">' + s.sh.length + '</span>' : '') : s.s === 'short' ? '<span class="pl-n">' + s.sh.length + '</span>' : '') + '<b>' + (k === 'lunch' && x.type === 'arrival' ? 'First meal' : m[1]) + '</b><small>' + txt + '</small>';
      return s.s === 'na' && (!live(x) || !board(x, k).length) || (C.isF() && where === 'day') ? '<div class="pl pl-' + s.s + '">' + inner + '</div>' : '<button type="button" class="pl pl-' + s.s + '" data-fd="' + (where === 'day' ? 'meal' : 'goto') + '" data-d="' + x.date + '" data-m="' + k + '" data-k="pl-' + k + '">' + inner + '</button>';
    }).join('') + '</div>';
  }

  /* ---------- the Food tab ---------- */
  function onPlan(x, m, mine) {
    var D = x.date; return mine.length ? '<ul class="fd-on">' + mine.map(function (o) { var id = o.e.id, rp = repeats(D, id, o.e.tags), ib = !P[id] && ideaById(id); return '<li><span class="fd-ph">' + pic(P[id], ib, o.e.tags) + '</span><span class="fd-b"><span class="fd-now">On the plan</span> <b>' + esc(o.e.name) + '</b>' + dishes(o.e.tags) + (o.at != null ? '<span class="fd-w">About ' + C.fmtClock(o.at) + '</span>' : '') + (rp.length ? '<span class="fd-rep"><b>Repeat:</b> ' + esc(repText(D, rp)) + '</span>' : '') + '</span>' + (C.isF() || !P[id] && ((C.state().dayMeals || {})[D] || {})[m] !== id ? '' : !P[id] ? '<button type="button" class="btn small" data-fd="drop" data-m="' + m + '" data-d="' + D + '" aria-label="Remove ' + esc(o.e.name) + '">Remove</button>' : '<button type="button" class="btn small" data-fd="edit" data-id="' + esc(id) + '" data-d="' + D + '" aria-label="Change ' + esc(o.e.name) + '">Change</button>') + '</li>'; }).join('') + '</ul>' : '';
  }
  function searchHere(x, m) {
    var G = stretch(x), W = win(x, m), g = null; G.forEach(function (q) { if (q.n === 'late' ? m === 'dinner' || m === 'supper' : q.from <= W[4] && m !== 'supper') g = g && g.n === 'late' ? g : q; }); g = g || G[0]; if (!g) return '';
    var c = g.kind === 'drive' ? g.b : g.at[0], word = { breakfast: 'breakfast', lunch: 'restaurants', snack: 'cafes and sweets', dinner: 'restaurants', supper: 'late night food' }[m];
    return '<a class="btn small" href="https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(word + ' near ' + c.lat.toFixed(4) + ',' + c.lng.toFixed(4)) + '" target="_blank" rel="noopener">Search Google Maps here</a>';
  }
  /* Why a meal has no ideas: you may be on a train or a boat, or nothing we saved is close. */
  function nothing(x, m) {
    var q = C.dayPlan(x), t = q.leave, W = win(x, m), way = ''; q.stops.forEach(function (s) { if (t <= W[4] && s.arr > W[4] && s.arr - t > 40) way = tiny(P[s.id]); t = s.dep; }); if (!way && q.eta && t <= W[4] && q.eta > W[4] + 30) way = 'the hotel';
    return way && !q.car ? 'You are on the way to ' + way + ' about then. Buy something to eat before you set off.' : way ? 'You are driving to ' + way + ' about then, and nothing we saved is on that road.' : m === 'supper' ? bare(x) ? BARE : 'Nothing we saved near the hotel is open this late.' : 'Nothing we saved fits this part of the day.';
  }
  /* On the Food page a hearted card stays where it is. In the sheet on the Days page the shortlist you came with goes first (top = its ids). */
  function mealBody(x, m, max, top, food) {
    var B = board(x, m), onB = {}, seen = {}; B.forEach(function (g) { g.L.forEach(function (f) { onB[f.p ? f.p.id : f.o.id] = 1; }); });
    var sh = shortList(x, m).filter(function (f) { var id = f.p ? f.p.id : f.o.id; return top ? top.indexOf(id) >= 0 : !onB[id]; }); sh.forEach(function (f) { seen[f.p ? f.p.id : f.o.id] = 1; });
    var empty = !B.length && !sh.length, shops = m === 'supper' && bare(x);
    var tail = shops && (food && !daytimeShops(x) || empty && !food) ? status(x, m).s === 'plan' ? '' : bareShops(x) : empty && (inc(x, m) || {}).v !== true ? '<p class="fd-none">' + esc(nothing(x, m)) + '</p>' : '';
    return (sh.length ? '<section class="fg fg-short"><header class="fg-h"><span class="fg-i">' + HEART + '</span><div><h4>Your shortlist</h4><p>' + (C.isF() ? 'Ben is choosing between these.' : 'Add one and it joins the day.') + '</p></div></header><ul class="fcs" data-sx="' + m + '-short">' + sh.map(function (f) { return card(x, m, f); }).join('') + '</ul></section>' : '') +
      B.map(function (g, i) { var L = g.L.filter(function (f) { return !seen[f.p ? f.p.id : f.o.id]; }); return L.length ? groupHtml(x, m, { g: g.g, L: L, lo: g.lo, hi: g.hi, best: g.best }, i, max) : ''; }).join('') + tail;
  }
  function view(h) {
    var days = C.route().days, D = h && h.arg && C.dayOf(h.arg) ? h.arg : C.curDay() && C.dayOf(C.curDay()) ? C.curDay() : days[0].date, x = C.dayOf(D), on = mealsOn(x), F = C.isF(), pv = days[x.i - 1], nx = days[x.i + 1]; C.setDay(D);
    var H = C.nav() + '<h2>Food by day</h2><div class="fd-head"><div class="fd-day"><a class="btn" ' + (pv ? 'href="#/food/' + pv.date + '"' : 'aria-disabled="true"') + ' aria-label="Day before">&lsaquo;</a><label><span class="vh">Day</span><select data-fd-day>' + days.map(function (d) { return '<option value="' + d.date + '"' + (d.date === D ? ' selected' : '') + '>' + N.fmt(d.date) + ', ' + esc(C.baseName(d)) + '</option>'; }).join('') + '</select></label><a class="btn" ' + (nx ? 'href="#/food/' + nx.date + '"' : 'aria-disabled="true"') + ' aria-label="Day after">&rsaquo;</a></div>' + C.ribbon(D, '#/food/') + '</div>' +
      '<section class="fd-top">' + plates(x, 'food') + '<p class="fd-lead">' + (F ? 'What Ben has in mind for each meal.' : 'Tap a heart to shortlist. It shows up on the day at the right time, and you pick the winner there.') + ' <a href="#/itinerary/days/' + D + '">Open this day</a></p></section>';
    H += MEALS.map(function (m) {
      var k = m[0], mine = on.filter(function (o) { return o.meal === k; }), st = status(x, k), W = win(x, k), na = st.s === 'na' && !board(x, k).length, body = na ? '' : mealBody(x, k, 0, null, true);
      return '<section class="fd-meal" id="fd-' + k + '" data-s="' + st.s + '"><header class="fm-h"><b class="fm-j" lang="ja" aria-hidden="true">' + JA[k] + '</b><div><h3>' + mName(x, k) + '</h3><span class="fm-t">' + toH(W[2]) + ' to ' + toH(W[3]) + '</span></div>' + (st.sh.length ? '<a class="fm-n" href="#/itinerary/days/' + D + '" data-k="fmn-' + k + '">' + HEART + '<b>' + st.sh.length + '</b><span>' + (F ? 'shortlisted' : 'on your day') + '</span></a>' : '<span class="fm-n none" aria-hidden="true">' + HEART + '</span>') + '</header>' + (na ? '<p class="fd-none">' + (x.type === 'arrival' ? 'You are on the plane until 08:55. The first meal is below.' : 'You are on the plane.') + '</p>' : included(x, k) + onPlan(x, k, mine) + ((st.s === 'inc' || st.s === 'plan' && !st.sh.length) && board(x, k).length ? '<details class="fd-out" data-optkey="fdout:' + D + ':' + k + '"><summary>' + (st.s === 'inc' ? 'Eat out instead' : 'Other places') + ', ' + board(x, k).reduce(function (a, g) { return a + g.L.length; }, 0) + (board(x, k).reduce(function (a, g) { return a + g.L.length; }, 0) === 1 ? ' idea' : ' ideas') + '</summary>' + body + '</details>' : body)) +
        (na ? '' : '<p class="fd-acts">' + (F ? '' : randBtn(x, k) + mapBtn(x, k) + openBtn(D, null, 'Add your own ' + W[1].toLowerCase(), k)) + searchHere(x, k) + '</p>') + '</section>';
    }).join('');
    if (daytimeShops(x)) H += '<section class="fd-meal"><h3>Buy food before the village shops close</h3>' + (H.indexOf(BARE) >= 0 ? lastShops(x) : bareShops(x)) + '</section>';
    return H + '<p class="small muted fd-foot">Each place sits in one group only, the part of the day where it costs the least time. Minutes are estimates from the straight-line distance, so check the route before you go. A card with an Hours page button has its open times from that page, opened on 26 December 2026. Other late times come from the map and are not checked. Positions are from the map, &copy; OpenStreetMap contributors, or from the street address, Geospatial Information Authority of Japan.</p>' + trip();
  }
  function trip() {
    var all = planned(), by = {}, H = '', days = C.route().days; all.forEach(function (q) { q.tags.forEach(function (k) { if (DL[k] && DL[k][3]) return; (by[k] = by[k] || []).push(q); }); });
    var rep = Object.keys(by).filter(function (k) { return by[k].length > 1; }), lk = function (q) { return '<a href="#/food/' + q.d + '">' + N.fmt(q.d) + '</a> ' + esc(q.name); };
    H += '<details class="fd-trip" id="fd-trip" data-optkey="fdtrip"><summary><h3>Food on the plan, whole trip</h3></summary>' + (rep.length ? '<div class="fd-warn"><b>You eat these more than once</b><ul>' + rep.map(function (k) { return '<li><b>' + esc(dishName(k)) + ':</b> ' + by[k].map(lk).join(', ') + '</li>'; }).join('') + '</ul></div>' : '<p>No dish is on the plan twice.</p>');
    return H + '<ul class="fd-all">' + days.map(function (x) { var L = all.filter(function (q) { return q.d === x.date; }), n = MEALS.reduce(function (a, m) { return a + shortList(x, m[0]).length; }, 0); return '<li><a href="#/food/' + x.date + '">' + N.fmt(x.date) + '</a><span>' + (L.length ? L.map(function (q) { return esc(q.name) + (q.tags.length ? ' <i>' + q.tags.map(function (k) { return esc(dishName(k)); }).join(', ') + '</i>' : ''); }).join('<br>') : '<span class="muted">Nothing chosen yet</span>') + (n ? '<br><i>' + n + ' on the shortlist</i>' : '') + '</span></li>'; }).join('') + '</ul><p class="small muted">The dish is read from the name and the notes, so check a warning before you drop a place. Ice cream and coffee never warn.</p></details>';
  }

  /* ---------- on the day page ---------- */
  var PLUS = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>', FORK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3v7a2 2 0 0 0 4 0V3M9 12v9M17 21v-7h-2.5V8c0-3 1.5-5 2.5-5z"/></svg>';
  function gapRow(D, n) { var x = C.dayOf(D); return slotRow(x, n) + '<li class="ds-add' + (n === 'late' ? '' : ' ds-add-other') + '"><span></span><button type="button" data-fd="open" data-d="' + D + '" data-n="' + n + '">' + PLUS + (n === 'late' ? 'Add dinner or supper' : 'Add food here') + '</button></li>'; }
  /* One quiet line after check-in: what the map says is open late near this hotel. */
  function lateLink(x) {
    if (!live(x) || !x.night || status(x, 'supper').s === 'plan') return '';
    var k = C.isF() ? 0 : board(x, 'supper').reduce(function (a, g) { return a + g.L.length; }, 0);
    return (k ? '<button type="button" class="ds-late" data-fd="meal" data-d="' + x.date + '" data-m="supper">Open late ' + ((bedPt(x) || {}).guess ? 'in town' : 'near the hotel') + ', ' + k + (k === 1 ? ' place' : ' places') + '</button>' : '') + (bare(x) ? '<div class="ds-last">' + bareShops(x) + '</div>' : '');
  }
  var BARE = 'The map shows no convenience store within about 1 km of this hotel. Buy snacks before you check in.';
  var LASTSHOP = {
    'juniko-furofushi': [{ n: 'MaxValu Fukaura', ja: 'マックスバリュ深浦店', kind: 'Supermarket', at: [40.65600, 139.93884], km: 10, hours: [480, 1260], hu: 'https://aeontohoku.co.jp/stores/fukaura', note: 'Winter hours are different.' }],
    'hijiori-maruya-ryokan': [
      { n: 'Kaneyama Shoten', ja: 'カネヤマ商店', kind: 'Village shop with food and drinks', where: 'In the hot spring village', hours: [360, 1110], hu: 'https://www.yukoyuko.net/onsen/spot/s0001262' },
      { n: 'Hoteiya Shoten', ja: 'ほていや商店', kind: 'Village shop with food and drinks', where: 'In the hot spring village', hours: [330, 1080], hu: 'https://rurubu.jp/andmore/spot/80004930', note: 'Shorter hours in winter.' }
    ],
    'ogi-hotel-portside-mame': [
      { n: 'A-Coop Ogi', ja: 'エーコープ 小木店', kind: 'Supermarket', at: [37.8164907, 138.2758599], km: 0.6 },
      { n: 'Tanpopo', ja: 'たんぽぽ', kind: 'Supermarket', at: [37.8192266, 138.2855621], km: 0.6 }
    ]
  };
  function bare(x, h) { h = h || bedPt(x); return h && !h.guess && SPOT.bare.find(function (id) { var p = P[id]; return p && N.km(p.lat, p.lng, h.lat, h.lng) < 0.15; }); }
  function daytimeShops(x) {
    var shops = LASTSHOP[bare(x)];
    return shops && shops.every(function (l) { return l.hours && l.hours[1] <= MN.supper[2]; });
  }
  function bareShops(x) { return '<p class="small muted fd-last-lead">' + BARE + '</p>' + lastShops(x); }
  function lastShops(x) {
    var h = bedPt(x), L = LASTSHOP[bare(x, h)]; if (!L) return '';
    var pl = x.places || [], a = P[pl[pl.length - (C.bedStop(x) ? 2 : 1)]], eta = C.dayPlan(x).eta;
    return '<ul class="fd-last">' + L.map(function (l) {
      var p = l.at && { lat: l.at[0], lng: l.at[1] }, far = p && N.km(p.lat, p.lng, h.lat, h.lng) > 1.5, way = far && a && a.lat != null && extra(p, { a: a, b: h }) < 4;
      var where = l.where || (way ? 'On the way, about ' + l.km + ' km before the hotel' : 'About ' + l.km + ' km from the hotel');
      var at = eta == null ? null : eta + (far ? -l.km * 1.5 : 10), hours = l.hours ? 'Open ' + toH(l.hours[0]).replace(/^0/, '') + ' to ' + toH(l.hours[1]).replace(/^0/, '') : 'Hours not checked';
      var when = !l.hours || at == null ? '' : at < l.hours[0] || at >= l.hours[1] ? ' Shut when you get there at about ' + toH(at) + '.' : far ? ' You pass at about ' + toH(at) + '.' : '';
      return '<li><b>' + esc(l.n) + '</b> <span lang="ja">' + esc(l.ja) + '</span><p>' + esc(l.kind) + '. ' + esc(where) + '. ' + hours + '.' + (l.note ? ' ' + esc(l.note) : '') + when + '</p><div class="fd-last-acts"><a class="btn small" href="https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(l.ja) + '" target="_blank" rel="noopener">Map</a>' + (l.hu ? '<a class="btn small" href="' + ea(l.hu) + '" target="_blank" rel="noopener">Hours page</a>' : '') + (way && !C.isF() ? '<button type="button" class="btn small" data-fd="spot" data-idea="' + slug(l.n) + '" data-d="' + x.date + '" data-m="supper" data-n="' + pl.length + '">Add to the day</button>' : '') + '</div></li>';
    }).join('') + '</ul>';
  }
  function itemOf(x, id) { return (x.items || []).filter(function (q) { return q.id === id; })[0]; }
  function stopActs(x, id) { var it = itemOf(x, id), p = P[id]; if (!p) return ''; var X0 = C.dayOf(x.date), on = X0 && isFood(p) ? mealsOn(X0).filter(function (o) { return o.e.id === id; })[0] : null, m = it && it.meal || on && on.meal, alt = m && X0 ? shortList(X0, m).length : 0, mine = p.own || it && it.meal; if (!mine && !alt) return ''; return '<div class="fd-chg">' + (alt ? '<button type="button" class="btn small fd-swap" data-fd="meal" data-d="' + x.date + '" data-m="' + m + '" data-swap="' + esc(id) + '" aria-label="Swap ' + esc(p.name) + ' for another on the shortlist">Swap, ' + alt + ' on the shortlist</button>' : '') + (!mine ? '' : '<button type="button" class="btn small" data-fd="edit" data-d="' + x.date + '" data-id="' + esc(id) + '" aria-label="Change ' + esc(p.name) + '">Change</button><button type="button" class="btn small" data-fd="del" data-d="' + x.date + '" data-id="' + esc(id) + '" aria-label="Remove ' + esc(p.name) + '">Remove</button>') + '</div>'; }
  /* Small picks inside the timeline. The shortlist first, else the three best fits. */
  function picks(x, m, n) {
    var D = x.date, sh = shortList(x, m), own = sh.length > 0, B = [], F0 = C.isF(); if (live(x)) board(x, m).forEach(function (g) { if (n !== 'early' || g.g.n === 'early') B = B.concat(g.L); }); if (n === 'early') sh = sh.filter(function (f) { return f.n === 'early'; }); own = sh.length > 0; var L = own ? sh : B.filter(function (f) { return f.p || f.o.pos; }).sort(function (a, b) { return a.sc - b.sc; }).slice(0, 3); if (!L.length && !own && F0) return '';
    return '<div class="pk' + (own ? ' own' : '') + '">' + (L.length ? '<ul class="pks">' + L.map(function (f) { var p = f.p, o = f.o, id = p ? p.id : o.id, nm = p ? short(p) : o.n, tg = p ? tags(p) : o.tags; return '<li>' + pic(p, o, tg) + '<span class="pk-b">' + (p ? '<button type="button" class="link-btn" data-act="place" data-id="' + esc(id) + '">' + esc(nm) + '</button>' : '<b>' + esc(nm) + '</b>') + '<small>' + esc(mins(f)) + (f.g && f.g.kind === 'drive' ? ', about ' + toH(f.at) : '') + (m === 'lunch' && n !== 'early' && n !== 'late' && n !== 'break' ? '. Adds about ' + (40 + (f.min ? Math.round(f.min * (f.g.kind === 'drive' ? 1 : 2) / 5) * 5 : 0)) + ' min' : '') + (o && o.pos && !o.hr ? '. ' + (o.ck ? till(o, x.date, f.at) || wkText(o, x.date) : 'Hours not checked') : '') + '</small></span>' + (F0 ? '' : p ? '<button type="button" class="btn small' + (own ? ' primary' : '') + '" data-fd="add" data-d="' + D + '" data-id="' + esc(id) + '" data-n="' + (f.g ? f.n : ((gapFor(x, gaps(x), null, m) || {}).n ?? '')) + '" data-m="' + m + '" aria-label="Choose ' + esc(nm) + ' for ' + MN[m][1].toLowerCase() + '">Choose</button>' : o.pos ? '<button type="button" class="btn small' + (own ? ' primary' : '') + '" data-fd="spot" data-idea="' + esc(o.id) + '" data-n="' + (f.g ? f.n : '') + '" data-d="' + D + '" data-m="' + m + '" aria-label="Choose ' + esc(nm) + ' for ' + MN[m][1].toLowerCase() + '">Choose</button>' : '<button type="button" class="btn small" data-fd="idea" data-idea="' + esc(o.id) + '" data-n="' + (f.g ? f.n : '') + '" data-d="' + D + '" data-m="' + m + '" data-name="' + esc(o.n) + '" data-q="' + esc(o.ja || o.n) + '" data-dish="' + esc(tg[0] ? dishName(tg[0]) : '') + '" aria-label="Choose ' + esc(nm) + ' for ' + MN[m][1].toLowerCase() + '">Choose</button>') + '</li>'; }).join('') + '</ul>' : '') +
      (F0 ? '' : '<button type="button" class="btn small pk-all" data-fd="meal" data-d="' + D + '" data-m="' + m + '">' + (B.length ? 'See all ' + B.length + ' ideas for ' + MN[m][1].toLowerCase() : 'Look for ' + MN[m][1].toLowerCase()) + '</button>') + '</div>';
  }
  function slotLi(x, m, t, n) { var own = shortList(x, m).length, F0 = C.isF(); if (F0 && !own) return ''; return '<li class="ds-row ds-slot' + (own ? ' own' : '') + '" data-rowkey="slot:' + m + '"><span class="ds-time">' + (t ? '~' + toH(t) : '') + '</span><div class="ds-body"><div class="ds-name">' + (m === 'lunch' && x.type === 'arrival' ? 'First meal' : MN[m][1]) + (own ? '<span class="ds-slot-n">' + HEART + own + '</span>' : '') + '</div>' + noonNote(x, m, own) + slotIdeas(x, m, n, own) + '</div></li>'; }
  /* The clock already has a meal around noon, so say where, and that another place costs time. */
  function noonNote(x, m, own) {
    var q = m === 'lunch' && !own ? C.dayPlan(x).noon : ''; if (!q) return '';
    return '<div class="ds-sub">' + (q === 'ferry' ? 'The plan is to eat on the ferry.' : 'The stop at ' + esc(short(P[q])) + ' counts as lunch.') + ' Another place adds its own time.</div>';
  }
  /* An open meal is one line. The ideas come when you ask, or at once when you have a shortlist. */
  function slotIdeas(x, m, n, own) {
    var c = live(x) ? board(x, m).reduce(function (a, g) { return a + g.L.length; }, 0) : 0, lead = '<div class="ds-sub">' + pickLead(x, m) + '</div>', p = picks(x, m, n);
    return !own && c ? '<details class="ds-ideas" data-optkey="ideas:' + x.date + ':' + m + '"><summary>Not chosen yet, ' + c + (c === 1 ? ' idea' : ' ideas') + '</summary>' + lead + p + '</details>' : lead + p;
  }
  /* Which open meals show at gap n. Lunch and dinner always show until they are chosen, the others only with a shortlist. */
  function slotRow(x, n) {
    var lb = C.dayPlan(x).lunch; return MEALS.map(function (md) {
      var m = md[0], st = status(x, m); if (st.s === 'plan' || st.s === 'inc' || m === 'lunch' && lb) return '';
      if (!st.sh.length && (st.s !== 'none' || m !== 'lunch' && m !== 'dinner')) return '';
      var at = slotAt(x, m); return at && String(at.n) === String(n) ? slotLi(x, m, at.t, n) : '';
    }).join('');
  }
  function slotAt(x, m) {
    if (m === 'lunch' && (x.type === 'flight' || x.date === '2027-06-05' && port(x))) {
      var ap = port(x);
      return ap ? { n: 'early', t: ap.t } : null;
    }
    var sh = shortList(x, m).filter(function (f) { return f.g; })[0], W = MN[m]; if (sh) return { n: sh.n, t: sh.at }; if (m === 'dinner' && x.night || m === 'supper') return { n: 'late', t: Math.max(W[4], (C.dayPlan(x).eta || 1080) + 20) };
    var bL = live(x) ? board(x, m) : [], b = bL.filter(function (g) { return g.best; })[0] || bL[0]; if (b) return { n: b.L[0].n, t: b.L[0].at };
    var G = gaps(x), g = null; G.L.forEach(function (q) { if (!q.late && !q.early && q.t <= W[4] + 30) g = q; }); g = g || G.L[0]; return g ? { n: g.n, t: 0 } : null;
  }
  function pickLead(x, m) { return !shortList(x, m).length && live(x) && !board(x, m).length ? esc(nothing(x, m)) : shortList(x, m).length ? (C.isF() ? 'On the shortlist' : 'Pick one from your shortlist') : 'Not chosen yet. These fit best'; }
  function dots(x) { return ['breakfast', 'lunch', 'dinner'].filter(function (m) { var s = status(x, m).s; return s === 'plan' || s === 'inc' || s === 'na'; }).length; }
  /* Only the day you look at gets the full ideas. The other 30 sheets are hidden, so they stay light. */
  function live(x) { return !C.curDay() || C.curDay() === x.date; }
  function lunchBreak(x) { return status(x, 'lunch').s === 'plan' ? '' : slotIdeas(x, 'lunch', 'break', shortList(x, 'lunch').length); }
  /* Meals outside the day clock: at the airport before the car, and after check-in. */
  function lateRows(x, eta, early) {
    var ap = early ? port(x) : null, h = early ? ap && ap.p : bedPt(x), spot = early ? 'the terminal' : h ? inn(h) : 'the hotel', H = (x.late || []).filter(function (q) { return !q.early === !early; }).map(function (q) {
      var p = P[q.id], km = h ? N.km(h.lat, h.lng, p.lat, p.lng) : null, t = early ? ap && (q.meal === 'breakfast' && !ap.dep ? 600 : ap.t) : Math.max(q.meal === 'supper' ? 1260 : 1080, (eta || 1080) + 20), op = t == null ? 'unknown' : openAt(p, x.date, t), clock = t == null ? '' : '~' + C.fmtClock(Math.round(t / 5) * 5);
      return '<li class="ds-row ds-stop ds-est ds-cat-meal ds-latef" data-rowkey="stop:' + esc(q.id) + '"><span class="ds-time">' + clock + '<small>' + (early ? MN[q.meal] ? MN[q.meal][1].toLowerCase() : 'lunch' : q.meal === 'supper' ? 'supper' : 'dinner') + '</small></span><div class="ds-body"><div class="ds-name"><button data-act="place" data-id="' + esc(q.id) + '">' + esc(p.name) + '</button></div><div class="ds-sub">' + (km == null ? '' : km < 0.1 ? 'Right by ' + spot + '. ' : 'About ' + (km < 1 ? Math.round(km * 20) * 50 + ' m' : km.toFixed(1) + ' km') + ' from ' + spot + ', in a straight line. ') + (p.own ? '' : esc(hoursOf(p, op, x.date)) + '. ') + (h ? '<a class="ds-directions" href="https://www.google.com/maps/dir/?api=1&origin=' + h.lat + ',' + h.lng + '&destination=' + p.lat + ',' + p.lng + '&travelmode=' + (km != null && km > 1.5 && C.dayPlan(x).car ? 'driving' : 'walking') + '" target="_blank" rel="noopener">Directions</a>' : '') + flag(x.date, q.id) + '</div>' + (C.isF() ? '' : stopActs({ date: x.date, items: [{ id: q.id, meal: q.meal }] }, q.id)) + '</div></li>';
    }).join('');
    if (early) return H + (ap ? slotRow(x, 'early') : '');
    var link = lateLink(x); return H + (C.isF() ? slotRow(x, 'late') : gapRow(x.date, 'late')) + (link ? '<li class="ds-last-f"><details class="ds-ideas" data-optkey="shops:' + x.date + '"><summary>' + (bare(x) ? 'No shop near this hotel, buy snacks first' : 'Open late near the hotel') + '</summary>' + link + '</details></li>' : '');
  }
  /* The meals of the day right under the sign. */
  function dayMeals(x) {
    if (x.date === C.curDay() || !C.curDay()) later(x.date); var D = x.date;
    return '<section class="ds-section fd-card" id="ds-' + D + '-meals"><h4>Meals today</h4>' + plates(x, 'day') + '<p class="fd-link"><a href="#/food/' + D + '">All food for this day</a></p></section>';
  }
  /* Saved places that are on no day yet, and pass close to this one. */
  function savedNear(x) {
    if (C.isF()) return ''; var s = C.state(), used = {}; C.route().days.forEach(function (d) { (d.places || []).forEach(function (id) { used[id] = 1; }); (d.late || []).forEach(function (q) { used[q.id] = 1; }); });
    var G = gaps(x), L = Object.keys(s.places || {}).filter(function (id) { var v = s.places[id]; return P[id] && P[id].lat != null && !P[id].hotel && !used[id] && (v.st === 'short' || v.st === 'pick') && !N.closedOn(P[id], x.date); }).map(function (id) { var b = null; G.L.forEach(function (g) { if (g.late || g.early || !g.a && !g.b) return; var ex = extra(P[id], g); if (ex <= (g.car ? 12 : 2.5) && (!b || ex < b.ex)) b = { id: id, g: g, ex: ex }; }); return b; }).filter(Boolean).sort(function (a, b) { return a.ex - b.ex; }).slice(0, 4);
    return L.length ? '<section class="ds-section sv" id="ds-' + x.date + '-saved"><h4>Saved places close to this day</h4><p class="small muted">From your list in Explore. Not on any day yet.</p><ul class="pks">' + L.map(function (q) { var p = P[q.id]; return '<li>' + pic(p, null, tags(p)) + '<span class="pk-b"><button type="button" class="link-btn" data-act="place" data-id="' + esc(q.id) + '">' + esc(short(p)) + '</button><small>' + esc(gapName(x, q.g, G)) + '. ' + far(q) + '</small></span><button type="button" class="btn small" data-fd="saved" data-d="' + x.date + '" data-id="' + esc(q.id) + '" data-n="' + q.g.n + '" aria-label="Add ' + esc(p.name) + ' to this day">Add</button></li>'; }).join('') + '</ul></section>' : '';
  }
  /* On a place's own sheet: the days and meals it fits best, one tap to shortlist it there. */
  function goodOn(id) {
    var p = P[id]; if (C.isF() || !p || p.own || p.hotel || p.lat == null || !isFood(p)) return ''; var L = [];
    C.route().days.forEach(function (x) { if ((x.places || []).indexOf(id) >= 0) return; var b = null; ['breakfast', 'lunch', 'snack', 'dinner'].forEach(function (m) { if (!eats(p, m)) return; var f = fit(p, m, x), st = status(x, m).s, sc = f && f.sc + (st === 'inc' ? 25 : st === 'plan' ? 12 : 0); if (f && (!b || sc < b.sc)) b = { x: x, m: m, f: f, sc: sc }; }); if (b) L.push(b); });
    L = L.sort(function (a, b) { return a.sc - b.sc; }).slice(0, 4).sort(function (a, b) { return a.x.i - b.x.i; }); if (!L.length) return '';
    return '<section class="good"><h3>Good on ' + (L.length === 1 ? 'this day' : 'these days') + '</h3><p class="small muted">Tap to put it on the shortlist for that meal.</p><ul>' + L.map(function (q) { var D = q.x.date, on = isShort(D, q.m, id); return '<li><button type="button" class="good-b" data-fd="heart" data-d="' + D + '" data-m="' + q.m + '" data-id="' + esc(id) + '" data-k="g-' + D + q.m + '" aria-pressed="' + on + '">' + HEART + '<span><b>' + N.fmt(D) + ', ' + MN[q.m][1].toLowerCase() + '</b><small>' + (on ? 'On the shortlist' : esc(mins(q.f))) + '</small></span></button></li>'; }).join('') + '</ul></section>';
  }
  function artOf(p) { return p && isFood(p) && !p.hotel ? window.NBDISH.art(window.NBDISH.keyOf(tags(p), p)) : ''; }
  /* The same choice as on the Food page, in a sheet over the day. */
  var top = [];
  function pool4(x, m) { var L = []; board(x, m).forEach(function (g) { L = L.concat(g.L); }); return L.sort(function (a, b) { return a.sc - b.sc; }).slice(0, 8).map(function (f) { return f.p ? f.p.id : f.o.id; }).filter(function (id) { return !isShort(x.date, m, id); }); }
  function randBtn(x, m) { return !C.isF() && pool4(x, m).length > 1 ? '<button type="button" class="btn small" data-fd="rand" data-d="' + x.date + '" data-m="' + m + '" data-k="rand-' + m + '">Pick for me</button>' : ''; }
  function rand(D, m) {
    var L = pool4(C.dayOf(D), m), id = L[Math.floor(Math.random() * L.length)]; if (!id) return; top.unshift(id); var nm = P[id] ? short(P[id]) : ideaById(id).n;
    C.commit(function (s) { s.stopStatus = s.stopStatus || {}; s.stopStatus[sKey(D, m, id)] = 'short'; }, 'How about ' + nm + '? It is on your shortlist for ' + MN[m][1].toLowerCase() + '.');
    var e = document.querySelector((C.sheet.open ? '#sheet' : '#main') + ' [data-card="' + CSS.escape(id) + '"]'); if (e) { e.scrollIntoView({ behavior: C.calm() ? 'auto' : 'smooth', block: 'center', inline: 'center' }); if (window.NBMOTION) window.NBMOTION.pop((C.sheet.open ? '#sheet' : '#main') + ' [data-card="' + CSS.escape(id) + '"] .dish > *'); }
  }
  var swq = null;
  function openMeal(D, m, swap) { top = shortIds(D, m); swq = swap || null; C.openSheet(function () { var x = C.dayOf(D); if (!x) return ''; var mine = mealsOn(x).filter(function (o) { return o.meal === m; }); return C.sheetHead(mName(x, m), N.fmt(D)) + '<div class="sheet-body fd-pickm">' + included(x, m) + onPlan(x, m, mine) + (mine.length && P[mine[0].e.id] ? '<label class="fd-swapq"><input type="checkbox" data-swapq="' + esc(swap || mine[0].e.id) + '"' + (swq === (swap || mine[0].e.id) ? ' checked' : '') + '> <span>Swap it. The new place takes the spot of ' + esc(short(P[swap || mine[0].e.id])) + ', which goes back to your shortlist.</span></label>' : '') + mealBody(x, m, 8, top) + '<p class="fd-acts">' + randBtn(x, m) + mapBtn(x, m) + openBtn(D, null, 'Add your own ' + MN[m][1].toLowerCase(), m) + searchHere(x, m) + '</p></div>'; }); }

  /* ---------- one meal on a map ----------
     The stops or the hotel of that part of the day are dots, each place is a number, and the list under the map has the same numbers. */
  var mm = null, mmPins = [];
  function spotOf(f) { return f.p || f.o && f.o.pos || null; }
  function mmList(x, m) { var L = []; board(x, m).forEach(function (q) { q.L.filter(spotOf).slice(0, 9).forEach(function (f) { L.push({ f: f, g: q.g }); }); }); return L.slice(0, 24); }
  function mapBtn(x, m) { return !C.isF() && mmList(x, m).length > 1 ? '<button type="button" class="btn small" data-fd="map" data-d="' + x.date + '" data-m="' + m + '" data-k="map-' + m + '">See on a map</button>' : ''; }
  function openMap(D, m) {
    C.openSheet(function () {
      var x = C.dayOf(D); if (!x) return ''; var last = null, H = ''; mmList(x, m).forEach(function (q, i) {
        var f = q.f, p = f.p, o = f.o, id = p ? p.id : o.id, nm = p ? short(p) : o.n; if (q.g !== last) { H += (last ? '</ol>' : '') + '<h3 class="mm-g">' + esc(q.g.title) + '</h3><ol class="mm-l">'; last = q.g; }
        H += '<li data-mm="' + i + '"><button type="button" class="mm-b" data-fd="mm" data-i="' + i + '" aria-label="Show ' + esc(nm) + ' on the map"><i>' + (i + 1) + '</i><span><b>' + esc(nm) + '</b><small>' + esc(mins(f)) + (f.op === 'open' ? '' : '. Hours not checked') + '</small></span></button>' + heart(x, m, id, nm) +
          '<button type="button" class="btn small" data-fd="' + (p ? 'add' : 'spot') + '" data-d="' + D + '" data-m="' + m + '" data-n="' + (f.g ? f.n : '') + '" ' + (p ? 'data-id' : 'data-idea') + '="' + esc(id) + '" aria-label="Add ' + esc(nm) + ' to the day">Add</button></li>';
      });
      return C.sheetHead(mName(x, m) + ' on a map', N.fmt(D)) + '<div class="sheet-body fd-pickm mm"><div class="mm-map" data-d="' + D + '" data-m="' + m + '" role="group" aria-label="Map of the ideas"></div>' + H + (last ? '</ol>' : '') + '<p class="small muted">Dots are your stops and hotel. The list has every place on the map.</p></div>';
    });
  }
  function drawMM() {
    var el = C.sheet.querySelector('.mm-map'); if (!el || el.dataset.on) return; el.dataset.on = 1; if (mm) { try { mm.remove(); } catch (e) { /* gone */ } mm = null; } mmPins = [];
    if (!window.L) { el.innerHTML = '<p class="maperr">The map did not load. The list below still works.</p>'; return; }
    var x = C.dayOf(el.dataset.d), pts = [], seen = {}; mm = L.map(el, { scrollWheelZoom: false, zoomAnimation: false }); C.addTiles(mm, el);
    mmList(x, el.dataset.m).forEach(function (q, i) {
      (q.g.at || [q.g.a, q.g.b]).forEach(function (s) { var k = s.lat + ',' + s.lng; if (seen[k]) return; seen[k] = 1; pts.push([s.lat, s.lng]); L.circleMarker([s.lat, s.lng], { radius: 8, color: '#fff', weight: 3, fillColor: '#1F2428', fillOpacity: 1 }).addTo(mm).bindTooltip(s.bed ? s.guess ? 'Middle of town' : 'Hotel' : esc(tiny(s)), { permanent: Object.keys(seen).length < 5, direction: 'bottom', offset: [0, 6] }); });
      var p = spotOf(q.f); pts.push([p.lat, p.lng]); mmPins[i] = L.marker([p.lat, p.lng], { keyboard: false, icon: L.divIcon({ className: 'rpin sm mm-p', html: '<span>' + (i + 1) + '</span>', iconSize: [26, 26], iconAnchor: [13, 13] }) }).addTo(mm).on('click', function () { focusMM(i, false); });
    });
    var fitB = function () { try { mm.invalidateSize(); mm.fitBounds(L.latLngBounds(pts).pad(0.12), { maxZoom: 17 }); } catch (e) { /* closed */ } }; if (pts.length) { mm.setView(pts[0], 15); fitB(); requestAnimationFrame(fitB); }
  }
  function focusMM(i, pan) {
    var li = C.sheet.querySelector('[data-mm="' + i + '"]'), pin = mmPins[i]; C.sheet.querySelectorAll('.mm-l li.on').forEach(function (e) { e.classList.remove('on'); }); mmPins.forEach(function (q) { var e = q && q.getElement(); if (e) e.classList.remove('on'); });
    if (pin) { var e = pin.getElement(); if (e) e.classList.add('on'); pin.setZIndexOffset(900); if (pan && mm) mm.setView(pin.getLatLng(), Math.max(16, mm.getZoom()), { animate: false }); } if (li) { li.classList.add('on'); if (!pan) li.scrollIntoView({ block: 'center', behavior: C.calm() ? 'auto' : 'smooth' }); else { var el = C.sheet.querySelector('.mm-map'); if (el) el.scrollIntoView({ block: 'nearest' }); } }
  }
  /* The sheet is drawn again after every change, so the map is too. */
  new MutationObserver(drawMM).observe(C.sheet, { childList: true });

  /* ---------- adding and changing ---------- */
  var F = null, picker = null;
  function gapFor(x, G, n, meal) {
    var g = n == null ? null : G.L.filter(function (q) { return String(q.n) === String(n); })[0]; if (g) return g;
    if (meal === 'dinner' || meal === 'supper') { g = G.L.filter(function (q) { return q.late; })[0]; if (g) return g; }
    var W = MN[meal || 'lunch']; G.L.forEach(function (q) { if (!q.late && !q.early && q.t <= W[4]) g = q; }); return g || G.L[0];
  }
  function open(o) {
    if (C.isF()) return; if (o.n === '') o.n = null; var x = C.dayOf(o.d); if (!x) return; var G = gaps(x), g = gapFor(x, G, o.n, o.m); if (!g) { C.toast('This day has no stop to add food to.'); return; }
    F = { D: o.d, n: String(g.n), meal: o.m || (g.late ? 'dinner' : mealAt(g.t + 20)), q: o.q || '', res: null, pick: o.pick || null, id: o.id || null, warn: null, msg: '', busy: false, name: o.name || '', dish: o.dish || '', swap: o.swap || null, idea: o.idea || '' };
    C.openSheet(sheetHtml); after(); if (o.q) search();
  }
  function openEdit(id, D) {
    var p = P[id], x = D ? C.dayOf(D) : C.route().days.filter(function (d) { return (d.places || []).indexOf(id) >= 0 || (d.late || []).some(function (q) { return q.id === id; }); })[0]; if (!p) return;
    if (!x) { C.toast('This place is not on a day right now.'); return; }
    var lt = (x.late || []).filter(function (q) { return q.id === id; })[0], it = itemOf(x, id), ix = (x.places || []).indexOf(id), c = p.own ? (C.state().custom || []).filter(function (q) { return q.id === id; })[0] : null, m = lt ? lt.meal : it && it.meal, s = C.dayPlan(x).stops.filter(function (q) { return q.id === id; })[0];
    if (C.isF()) { C.openSheet(function () { return C.sheetHead(p.name) + '<div class="sheet-body stack"><p>' + esc(p.dish || 'Added by Ben') + '</p><p><a class="btn primary" href="' + ea(N.mapsUrl(p)) + '" target="_blank" rel="noopener">Open in Google Maps</a></p></div>'; }); return; }
    F = { D: x.date, n: lt ? (lt.early ? 'early' : 'late') : String(Math.max(0, ix)), meal: m || mealAt(s ? s.arr : 735), q: '', res: null, id: id, edit: 1, pick: c ? { name: c.name, dish: N.ownDish(c), note: c.note || '', url: c.url || '', lat: p.lat, lng: p.lng } : null, warn: null, msg: '' };
    C.openSheet(sheetHtml); after();
  }
  function sheetHtml() {
    if (F && F.edit && !P[F.id]) return C.sheetHead('Place removed') + '<div class="sheet-body"><p>This place is no longer on the plan.</p></div>';
    var x = C.dayOf(F.D); if (!x) return C.sheetHead('Add food') + '<div class="sheet-body"><p>This date is not in the trip.</p></div>';
    var G = gaps(x), saved = F.edit && P[F.id] && !P[F.id].own;
    var H = C.sheetHead(F.edit ? 'Change ' + P[F.id].name : 'Add food', N.fmt(F.D)) + '<div class="sheet-body stack fd-sheet">';
    if (F.warn) return H + warnHtml() + '</div>';
    H += '<div class="fd-set"><div><label class="f" for="fd-n">Where in the day</label><select id="fd-n" data-fd-set="n">' + G.L.filter(function (g) { return !(F.edit && g.n !== 'late' && g.n > 0 && x.places[g.n - 1] === F.id); }).map(function (g) { return '<option value="' + g.n + '"' + (String(g.n) === F.n ? ' selected' : '') + '>' + esc(gapName(x, g, G)) + (g.late ? '' : ', about ' + C.fmtClock(Math.round(g.t / 5) * 5)) + '</option>'; }).join('') + '</select></div>' +
      '<div><label class="f" for="fd-m">Meal</label><select id="fd-m" data-fd-set="meal">' + MEALS.map(function (m) { return '<option value="' + m[0] + '"' + (m[0] === F.meal ? ' selected' : '') + '>' + m[1] + '</option>'; }).join('') + '</select></div></div>';
    if (saved) return H + '<p><a class="btn small" href="' + ea(N.mapsUrl(P[F.id])) + '" target="_blank" rel="noopener">Open in Google Maps</a></p><div class="row"><button type="button" class="btn primary" data-fd="save">Save</button><button type="button" class="btn danger" data-fd="del" data-d="' + F.D + '" data-id="' + esc(F.id) + '">Remove</button></div></div>';
    if (F.pick) return H + pickHtml() + '</div>';
    return H + '<form id="fd-find" class="fd-find"><label class="f" for="fd-q">Name, dish or Google Maps link</label><div class="fd-qr"><input id="fd-q" type="search" autocomplete="off" enterkeyhint="search" value="' + esc(F.q) + '" placeholder="Ramen, a shop name or a link"><button class="btn primary" type="submit">Search</button></div></form><div id="fd-list" aria-live="polite">' + listHtml() + '</div>' +
      '<p class="fd-acts"><button type="button" class="btn small" data-fd="tap">Point to it on the map</button></p></div>';
  }
  function curGap() { var x = C.dayOf(F.D), G = gaps(x); return { x: x, G: G, g: gapFor(x, G, F.n, F.meal) }; }
  function listHtml() {
    var u = curGap(), x = u.x, g = u.g, q = plain(F.q), url = /https?:\/\//i.test(F.q), H = F.msg ? '<p class="fd-msg">' + esc(F.msg) + '</p>' : '';
    var on = {}; (x.places || []).forEach(function (id) { on[id] = 1; });
    if (F.res) H += F.res.length ? '<h3>Found on OpenStreetMap</h3><ul class="fd-list">' + F.res.map(function (r, i) { var ex = extra(r, g); return '<li class="fd-row idea"><div class="fd-b"><b class="fd-n">' + esc(r.name) + '</b><span class="fd-w">' + esc([r.kind, r.city].filter(Boolean).join(', ')) + '. ' + far({ g: g, ex: ex }) + '.</span></div><button type="button" class="btn small" data-fd="use" data-i="' + i + '" aria-label="Use ' + esc(r.name) + '">Use this</button></li>'; }).join('') + '</ul><p class="small muted">Names and positions are from OpenStreetMap, found with Photon. Hours are not checked.</p>' : '';
    if (url) return H;
    var L = R.places.filter(function (p) { return isFood(p) && !p.hotel && p.lat != null && !on[p.id] && (!q || plain([p.name, p.ja, p.town, p.order, p.special, tags(p).map(dishName).join(' ')].join(' ')).indexOf(q) >= 0); }).map(function (p) { var at = when(p, g, F.meal); return { p: p, g: g, at: at, ex: extra(p, g), op: openAt(p, x.date, at) }; })
      .filter(function (o) { return o.ex <= (g.car ? (q ? 40 : 12) : (q ? 12 : 2.5)) && (q || o.op !== 'closed'); }).sort(function (a, b) { return a.ex + (a.op === 'open' ? 0 : a.op === 'closed' ? 20 : 1.5) - b.ex - (b.op === 'open' ? 0 : b.op === 'closed' ? 20 : 1.5); });
    return H + (L.length ? '<h3>On your saved list, near here</h3><ul class="fd-list">' + L.slice(0, 8).map(function (o) { return row(x, o, F.meal, u.G, true); }).join('') + '</ul>' : '<p class="fd-none">' + (q ? 'Nothing on your saved list matches. ' + (F.res ? '' : 'Tap Search to look on OpenStreetMap.') : 'Nothing saved is close to this point. Search by name, or point to it on the map.') + '</p>');
  }
  function pickHtml() {
    var k = F.pick;
    return '<form id="fd-pick" class="stack"><p class="fd-tap">' + (k.lat == null ? '<b>Tap the map where the place is.</b> The line shows your way at this point of the day.' : 'Check the pin. Tap the map or drag the pin to move it.') + '</p><div id="fd-map" class="fd-map" role="region" aria-label="Map to place the pin"></div>' +
      '<div><label class="f" for="fd-name">Name</label><input id="fd-name" name="name" type="text" autocomplete="off" required value="' + esc(k.name || '') + '"></div>' +
      '<div><label class="f" for="fd-dish">What you will eat</label><input id="fd-dish" name="dish" type="text" autocomplete="off" maxlength="60" value="' + esc(k.dish || '') + '" placeholder="Pork katsudon" aria-describedby="fd-dh"><p id="fd-dh" class="small muted">This is what the repeat warning checks.</p></div>' +
      '<div><label class="f" for="fd-note">Note <span class="opt-l">optional, only on this phone</span></label><input id="fd-note" name="note" type="text" autocomplete="off" value="' + esc(k.note || '') + '"></div>' +
      (k.url ? '<p><a class="btn small" href="' + ea(k.url) + '" target="_blank" rel="noopener">Open your link</a></p>' : '') +
      '<div class="row"><button type="submit" class="btn primary">' + (F.edit ? 'Save' : 'Add to the day') + '</button>' + (F.edit ? '<button type="button" class="btn danger" data-fd="del" data-d="' + F.D + '" data-id="' + esc(F.id) + '">Remove</button>' : '<button type="button" class="btn" data-fd="back">Back to the list</button>') + '</div></form>';
  }
  function warnHtml() {
    var w = F.warn;
    return '<div class="fd-warn" role="alert"><h3>You already have this on the plan</h3><p>You are adding <b>' + esc(w.name) + '</b> to ' + N.fmt(F.D) + '. Already there:</p><ul>' + w.L.slice(0, 5).map(function (r) { return '<li><b>' + esc(r.why) + '</b> ' + (r.q.d === F.D ? 'today' : 'on ' + N.fmt(r.q.d)) + ', ' + esc(r.q.name) + '</li>'; }).join('') + '</ul></div><div class="row"><button type="button" class="btn primary" data-fd="anyway">Add it anyway</button><button type="button" class="btn" data-fd="other">Pick something else</button></div>';
  }
  function redraw(foc) { if (!C.sheet.open) return; C.sheet.innerHTML = sheetHtml(); after(); var f = foc && C.sheet.querySelector(foc); if (f) f.focus(); }
  function list() { var e = document.getElementById('fd-list'); if (e) e.innerHTML = listHtml(); }
  function after() { if (picker) { try { picker.remove(); } catch (e) { /* gone */ } picker = null; } var el = document.getElementById('fd-map'); if (el && F && F.pick) mapIn(el); }
  function mapIn(el) {
    if (!window.L) { el.innerHTML = '<p class="maperr">The map did not load. You need a signal for this step.</p>'; return; }
    var g = curGap().g, k = F.pick, m = picker = L.map(el, { scrollWheelZoom: false, zoomAnimation: false }), pin = null, pts = [g.a, g.b].filter(Boolean).map(function (p) { return [p.lat, p.lng]; }), geo = g.a && g.b && C.geo(g.a, g.b, 'car');
    C.addTiles(m, el);
    if (pts.length > 1 && !g.late) L.polyline(geo ? C.decode(geo.g) : pts, { color: '#0066B3', weight: 5, opacity: 0.8, dashArray: geo ? null : '6 8' }).addTo(m);
    pts.forEach(function (q, i) { L.circleMarker(q, { radius: 7, color: '#0066B3', fillColor: '#fff', fillOpacity: 1, weight: 3 }).addTo(m).bindTooltip(esc(short(i && g.b || g.a || g.b))); });
    var set = function (la, ln) {
      k.lat = +la.toFixed(5); k.lng = +ln.toFixed(5);
      if (pin) { pin.setLatLng([la, ln]); return; }
      pin = L.marker([la, ln], { draggable: true, title: 'The place', icon: L.divIcon({ className: 'rpin cat-meal late', html: '<span>' + FORK + '</span>', iconSize: [34, 34], iconAnchor: [17, 17] }) }).addTo(m); pin.on('dragend', function () { var q = pin.getLatLng(); set(q.lat, q.lng); });
    };
    m.on('click', function (e) { set(e.latlng.lat, e.latlng.lng); });
    if (k.lat != null) { m.setView([k.lat, k.lng], 15); set(k.lat, k.lng); } else if (pts.length > 1 && !g.late) m.fitBounds(L.latLngBounds(pts).pad(0.15), { maxZoom: 15 }); else m.setView(pts[0] || [36, 138], 15);
    requestAnimationFrame(function () { try { m.invalidateSize(); if (k.lat != null) m.setView([k.lat, k.lng], 15); } catch (e) { /* closed */ } });
  }
  /* Photon (photon.komoot.io), only when Search is tapped. The same search is not sent twice. */
  var seenQ = {}, KIND = ['amenity:restaurant', 'amenity:cafe', 'amenity:fast_food', 'amenity:bar', 'amenity:pub', 'amenity:food_court', 'amenity:ice_cream', 'shop:bakery', 'shop:confectionery', 'shop:pastry', 'amenity:marketplace'];
  function linkIn(t) {
    var u = (/https?:\/\/\S+/i.exec(t) || [''])[0], ll = C.parseLL(u || t); if (!u && !ll) return null;
    var nm = /\/maps\/place\/([^/@?]+)/.exec(u), name = t.replace(u, '').trim(); try { if (nm) name = decodeURIComponent(nm[1].replace(/\+/g, ' ')); } catch (e) { /* odd link */ }
    if (/^-?[\d.]+\s*,/.test(name)) name = ''; return { name: name, url: u, lat: ll ? ll.lat : null, lng: ll ? ll.lng : null };
  }
  function search() {
    var t = F.q.trim(), k = linkIn(t), ask = F, g = curGap().g, o = g.a || g.b; if (!t) return;
    if (k) {
      if (k.lat != null) { F.pick = k; redraw('#fd-name'); return; }
      if (!k.name) { F.pick = { name: F.name, dish: F.dish, url: k.url, lat: null, lng: null }; redraw(); C.toast('A short link does not hold the position. Tap the map, or go back and search by name.'); return; }
      t = k.name; F.url = k.url;
    }
    var key = t + '|' + (o ? o.lat.toFixed(1) + ',' + o.lng.toFixed(1) : ''); F.msg = 'Searching...'; F.res = null; list();
    var done = function (L) { if (F !== ask) return; F.msg = L ? L.length ? '' : 'OpenStreetMap has no match near here. Try the Japanese name, a Google Maps link, or point to it on the map.' : 'The search did not answer. You need a signal for this. You can still point to it on the map.'; F.res = L || []; list(); };
    if (seenQ[key]) { done(seenQ[key]); return; }
    var bb = o ? '&bbox=' + [o.lng - 0.45, o.lat - 0.35, o.lng + 0.45, o.lat + 0.35].map(function (v) { return v.toFixed(3); }).join(',') : '';
    fetch('https://photon.komoot.io/api/?limit=10&q=' + encodeURIComponent(t) + (o ? '&lat=' + o.lat.toFixed(3) + '&lon=' + o.lng.toFixed(3) + '&zoom=13' : '') + bb + KIND.map(function (c) { return '&osm_tag=' + c; }).join('')).then(function (r) { if (!r.ok) throw new Error('search'); return r.json(); }).then(function (j) {
      var L = (j.features || []).filter(function (f) { return f.properties && f.properties.name && f.properties.countrycode === 'JP'; }).map(function (f) { var p = f.properties; return { name: p.name, kind: String(p.osm_value || '').replace(/_/g, ' ').replace(/^./, function (c) { return c.toUpperCase(); }), city: p.city || p.district || p.county || '', lat: f.geometry.coordinates[1], lng: f.geometry.coordinates[0] }; });
      L.sort(function (a, b) { return extra(a, g) - extra(b, g); }); seenQ[key] = L; done(L);
    }).catch(function () { done(null); });
  }
  /* A place of your own keeps its day in its own record, a place from the lists in state.places. */
  function ownRec(s, id) { return (s.custom || []).filter(function (c) { return c.id === id; })[0] || null; }
  function put(ed, s, id, n, meal) {
    var x = C.dayOf(F.D), pl = (x.places || []), k0 = +n - 1, ref, was = ed.items.filter(function (q) { return q.id === id; })[0]; while (k0 >= 0 && (pl[k0] === id || pl[k0] === F.swap)) k0--; ref = k0 >= 0 ? pl[k0] : null;
    ed.items = ed.items.filter(function (q) { return q.id !== id; });
    var at = ref ? ed.items.findIndex(function (q) { return q.id === ref; }) + 1 : 0, nb = ref ? ed.items[at - 1] : ed.items[0];
    if (n === 'late') ed.items.push({ id: id, slot: 'evening', late: 1, meal: meal }); else if (n === 'early') ed.items.unshift({ id: id, slot: 'morning', late: 1, early: 1, meal: meal }); else ed.items.splice(at, 0, { id: id, slot: nb && nb.slot || 'morning', meal: meal });
    if (was && was.time) delete was.time; if (meal && s.stopStatus) delete s.stopStatus[sKey(F.D, meal, id)];
    s.dayMeals = s.dayMeals || {}; var dm = s.dayMeals[F.D] = s.dayMeals[F.D] || {}; ['lunch', 'dinner'].forEach(function (k) { if (dm[k] === id) delete dm[k]; }); if (meal === 'lunch' || meal === 'dinner') dm[meal] = id; if (!Object.keys(dm).length) delete s.dayMeals[F.D];
    var ks = Object.keys(s.stopStatus || {}); if (n !== 'late' && n !== 'early' && ks.some(function (k) { return k.indexOf(F.D + ':') === 0 && s.stopStatus[k] === 'confirmed'; })) s.stopStatus[F.D + ':' + id] = 'confirmed';
  }
  function save(skipWarn) {
    var k = F.pick, id = F.id || 'c-' + Date.now().toString(36), D = F.D, n = F.n, meal = F.meal, x = C.dayOf(D), G = gaps(x), g = gapFor(x, G, n, meal), nm = k ? k.name : P[id].name, tg = k ? tags({ own: 1, name: k.name, dish: k.dish || '' }) : tags(P[id]);
    if (!skipWarn && !F.edit) { var L = repeats(D, id, tg); if (L.length) { F.warn = { name: nm + (k && k.dish ? ', ' + k.dish : ''), L: L }; redraw('[data-fd="other"]'); return; } }
    var stay = F.edit, sw = F.swap, where = gapName(x, g, G).replace(/^./, function (c) { return c.toLowerCase(); });
    C.editDay(D, function (ed, s) {
      if (k) {
        var rec = (s.custom || []).filter(function (c) { return c.id === id; })[0]; if (!rec) { rec = { id: id, status: 'idea' }; s.custom.push(rec); }
        rec.name = k.name; rec.type = 'food' + (k.dish ? ':' + k.dish : ''); rec.lat = k.lat; rec.lng = k.lng; rec.url = k.url || ''; rec.note = k.note || ''; rec.date = D; rec.block = x.night ? x.night.block : x.blocks && x.blocks[0] || '';
        Object.keys(s.dayEdit).forEach(function (o) { if (o !== D) s.dayEdit[o].items = s.dayEdit[o].items.filter(function (q) { return q.id !== id; }); });
      } else if (ownRec(s, id)) ownRec(s, id).date = D;
      else if (n !== 'late' && n !== 'early') { var pp = s.places[id] || {}; if (!pp.st || pp.st === 'no') pp.st = 'pick'; pp.date = D; s.places[id] = pp; }
      else if (s.places[id] && s.places[id].date === D) s.places[id].date = null;
      if (F.idea && meal && s.stopStatus) delete s.stopStatus[sKey(D, meal, F.idea)];
      if (sw && sw !== id) { var or = ownRec(s, sw); if (or) or.date = null; ed.items = ed.items.filter(function (q) { return q.id !== sw; }); if (s.places[sw] && s.places[sw].date === D) s.places[sw].date = null; var dm = (s.dayMeals || {})[D] || {}; ['lunch', 'dinner'].forEach(function (k2) { if (dm[k2] === sw) delete dm[k2]; }); if (meal) { s.stopStatus = s.stopStatus || {}; s.stopStatus[sKey(D, meal, sw)] = 'short'; delete s.stopStatus[D + ':' + sw]; } }
      put(ed, s, id, n, meal);
    }, (stay ? 'Saved ' : 'Added ') + nm + ', ' + where + '.');
    C.sheet.close(); show(id);
  }
  /* An idea with a position joins the day in one tap, as a place of your own. */
  function takeSpot(d) {
    var o = ideaById(d.idea), x = C.dayOf(d.d), sw = swapped(), open0 = C.sheet.open; if (!o || !o.pos || !x) return;
    var n = o.m === 'lastshop' && C.bedStop(x) ? x.places.length - 1 : d.n || null, g = gapFor(x, gaps(x), n, d.m); if (!g) { C.toast('This day has no stop to add food to.'); return; }
    var dish = o.tags && o.tags[0] ? dishName(o.tags[0]) : '', note = o.m === 'lastshop' ? o.ja + '. ' + wkText(o, d.d).replace(/\.?$/, '.') : o.hr ? o.t : (o.ja ? o.ja + '. ' : '') + (o.gsi ? 'Position from the street address. ' : 'Position from OpenStreetMap. ') + (o.ck ? wkText(o, d.d) + '. Checked on its page in December 2026.' : 'Hours not checked.');
    F = { D: d.d, n: String(g.n), meal: d.m, q: '', id: null, edit: 0, swap: sw, idea: o.id, fromTab: 1, name: o.n, dish: dish, pick: { name: o.n, dish: dish, url: o.src && /^https?:/.test(o.src) ? o.src : o.hu || '', note: note, lat: o.pos.lat, lng: o.pos.lng } };
    var L = repeats(d.d, '', tags({ own: 1, name: o.n, dish: dish })); if (L.length) { F.warn = { name: o.n + (dish ? ', ' + dish : ''), L: L }; if (open0) redraw('[data-fd="other"]'); else C.openSheet(sheetHtml); return; } save(true);
  }
  function show(id) {
    var e = document.querySelector('.day-sheet:not([hidden]) [data-rowkey="stop:' + CSS.escape(id) + '"]'); if (!e) return;
    e.scrollIntoView({ block: 'center' }); e.classList.add('fd-new'); setTimeout(function () { e.classList.remove('fd-new'); }, 2600);
  }
  function del(D, id) {
    var nm = P[id] ? P[id].name : 'the place', own = P[id] && P[id].own;
    C.editDay(D, function (ed, s) {
      ed.items = ed.items.filter(function (q) { return q.id !== id; });
      if (own) s.custom = s.custom.filter(function (c) { return c.id !== id; }); else if (s.places[id] && s.places[id].date === D) s.places[id].date = null;
      var dm = (s.dayMeals || {})[D]; if (dm) ['lunch', 'dinner'].forEach(function (k) { if (dm[k] === id) delete dm[k]; }); if (s.stopStatus) delete s.stopStatus[D + ':' + id];
    }, 'Removed ' + nm + '.');
    if (C.sheet.open) C.sheet.close();
  }

  /* The tick in the meal sheet: the place to take off the day when another goes on. */
  function swapped() { var c = C.sheet.open && C.sheet.querySelector('[data-swapq]'); return c && c.checked ? c.dataset.swapq : null; }
  function pressHeart(b, d) {
    var on = isShort(d.d, d.m, d.id), nm = P[d.id] ? short(P[d.id]) : (ideaById(d.id) || {}).n || 'the place'; if (!on && window.NBMOTION) window.NBMOTION.fly(b.closest('.fc'), ['#fd-' + d.m + ' .fm-n', '[data-k="pl-' + d.m + '"] .dish']);
    C.commit(function (s) { s.stopStatus = s.stopStatus || {}; if (on) delete s.stopStatus[sKey(d.d, d.m, d.id)]; else s.stopStatus[sKey(d.d, d.m, d.id)] = 'short'; }, on ? nm + ' is off the shortlist.' : 'Shortlisted ' + nm + ' for ' + MN[d.m][1].toLowerCase() + ' on ' + N.fmt(d.d) + '.'); if (!on && window.NBMOTION) window.NBMOTION.pop('[data-k="h-' + d.m + d.id.replace(/"/g, '') + '"] svg');
  }
  document.addEventListener('change', function (e) { var c = e.target; if (c && c.dataset && c.dataset.swapq) swq = c.checked ? c.dataset.swapq : null; });
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-fd]'); if (!b) return; var d = b.dataset; if (C.isF() && d.fd !== 'goto') return;
    if (d.fd === 'open') open({ d: d.d, n: d.n, m: d.m });
    else if (d.fd === 'add') { if (!F || !C.sheet.open || b.closest('.fd-pickm')) { F = { D: d.d, n: d.n, meal: d.m, q: '', swap: swapped() }; if (b.closest('.fd-pickm')) C.sheet.close(); } F.id = d.id; F.pick = null; F.edit = 0; if (!C.sheet.open) { F.n = d.n; F.fromTab = 1; } if (!C.sheet.open && repeats(F.D, d.id, tags(P[d.id])).length) { F.warn = { name: P[d.id].name, L: repeats(F.D, d.id, tags(P[d.id])) }; C.openSheet(sheetHtml); return; } save(); }
    else if (d.fd === 'idea') open({ d: d.d, n: d.n, m: d.m, q: d.q, name: d.name, dish: d.dish, idea: d.idea, swap: swapped() });
    else if (d.fd === 'spot') takeSpot(d);
    else if (d.fd === 'map') openMap(d.d, d.m);
    else if (d.fd === 'mm') focusMM(+d.i, true);
    else if (d.fd === 'heart') pressHeart(b, d);
    else if (d.fd === 'rand') rand(d.d, d.m);
    else if (d.fd === 'meal') openMeal(d.d, d.m, d.swap);
    else if (d.fd === 'goto') { var gt = document.getElementById('fd-' + d.m); if (gt) gt.scrollIntoView({ behavior: C.calm() ? 'auto' : 'smooth', block: 'start' }); }
    else if (d.fd === 'saved') { F = { D: d.d, n: d.n, id: d.id }; C.editDay(d.d, function (ed, s) { var pp = s.places[d.id] || {}; pp.st = 'pick'; pp.date = d.d; s.places[d.id] = pp; put(ed, s, d.id, d.n, undefined); }, 'Added ' + short(P[d.id]) + ' to ' + N.fmt(d.d) + '.'); show(d.id); }
    else if (d.fd === 'edit') openEdit(d.id, d.d);
    else if (d.fd === 'del') del(d.d, d.id);
    else if (d.fd === 'drop') C.commit(function (s) { var dm = (s.dayMeals || {})[d.d]; if (dm) { delete dm[d.m]; if (!Object.keys(dm).length) delete s.dayMeals[d.d]; } }, 'Removed from ' + MN[d.m][1].toLowerCase() + ' on ' + N.fmt(d.d) + '.');
    else if (d.fd === 'save') save();
    else if (d.fd === 'tap') { F.pick = { name: F.name || (linkIn(F.q) ? '' : F.q), dish: F.dish, url: F.url || '', lat: null, lng: null }; redraw(); }
    else if (d.fd === 'use') { var r = F.res[+d.i]; F.pick = { name: r.name, dish: F.dish, url: F.url || '', lat: r.lat, lng: r.lng }; redraw('#fd-dish'); }
    else if (d.fd === 'back') { F.pick = null; redraw('#fd-q'); }
    else if (d.fd === 'anyway') { F.warn = null; save(true); }
    else if (d.fd === 'other') { F.warn = null; if (F.fromTab) { C.sheet.close(); return; } if (F.pick) redraw('#fd-dish'); else { F.id = null; redraw('#fd-q'); } }
  });
  document.addEventListener('submit', function (e) {
    if (e.target.id === 'fd-find') { e.preventDefault(); F.q = document.getElementById('fd-q').value; search(); }
    if (e.target.id === 'fd-pick') {
      e.preventDefault(); var fd = new FormData(e.target), k = F.pick; ['name', 'dish', 'note'].forEach(function (f) { k[f] = String(fd.get(f) || '').trim(); });
      if (!k.name) { C.toast('Give it a name first.'); return; } if (k.lat == null) { C.toast('Tap the map where the place is first.'); return; } save();
    }
  });
  document.addEventListener('input', function (e) { if (e.target.id === 'fd-q' && F) { F.q = e.target.value; F.res = null; F.msg = ''; list(); } });
  document.addEventListener('change', function (e) {
    if (e.target.matches && e.target.matches('[data-fd-day]')) { location.hash = '#/food/' + e.target.value; return; }
    var k = e.target.dataset && e.target.dataset.fdSet; if (!k || !F) return; F[k] = e.target.value;
    if (k === 'n') { var g = curGap().g; F.meal = g.late ? (F.meal === 'supper' ? 'supper' : 'dinner') : mealAt(g.t + 20); var ms = document.getElementById('fd-m'); if (ms) ms.value = F.meal; }
    list();
  });

  /* ---------- the real road to a new stop ---------- */
  /* The built file has the roads between the planned stops. For a day Ben changed, the missing roads come from the same OSRM
     services the file was built with, one a second, and are kept on this device. */
  var KEY = 'nb-roads', roads = {}, bad = {}, tmr = null, run = false;
  try { roads = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { roads = {}; }
  function merge() { var G = window.NB_DRIVE; if (!G) return; Object.keys(roads).forEach(function (k) { var w = k[0] === 'w', b = w ? G.walk = G.walk || {} : G.seg = G.seg || {}; if (!b[k.slice(2)]) b[k.slice(2)] = roads[k]; }); }
  merge();
  function later(D) { clearTimeout(tmr); tmr = setTimeout(function () { fill(D); }, 500); }
  function fill(D) {
    var x = C.dayOf(D), d = x && C.drive(D); if (run || !d || navigator.onLine === false || !(x.edited || (x.places || []).some(function (id) { return P[id].own; }))) return;
    var L = d.hops.filter(function (h) { var k = (h.k === 'walk' ? 'w:' : 'c:') + N.driveKey(h.a, h.b); return (h.k === 'car' || h.k === 'walk') && h.km > 0.05 && !C.geo(h.a, h.b, h.k) && !bad[k]; }).slice(0, 12), got = 0; if (!L.length) return;
    run = true;
    var step = function () {
      var h = L.shift(); if (!h) { run = false; if (got) { try { var ks = Object.keys(roads); while (ks.length > 150) delete roads[ks.shift()]; localStorage.setItem(KEY, JSON.stringify(roads)); } catch (e) { /* full or private */ } if (!C.sheet.open) C.render(); } return; }
      var w = h.k === 'walk', key = N.driveKey(h.a, h.b), kk = (w ? 'w:' : 'c:') + key;
      fetch('https://' + (w ? 'routing.openstreetmap.de/routed-foot' : 'router.project-osrm.org') + '/route/v1/driving/' + h.a.lng + ',' + h.a.lat + ';' + h.b.lng + ',' + h.b.lat + '?overview=simplified&geometries=polyline').then(function (r) { if (!r.ok) throw new Error('road'); return r.json(); }).then(function (j) {
        var t = j.routes && j.routes[0], km = t && t.distance / 1000; if (!t || km > h.km * 6 + 3) { bad[kk] = 1; return; }
        roads[kk] = { g: t.geometry, km: Math.round(km * 10) / 10, min: Math.max(1, Math.round(t.duration / 60)) }; merge(); got++;
      }).catch(function () { bad[kk] = 1; }).then(function () { setTimeout(step, 1100); });
    };
    step();
  }

  return { view: view, gapRow: gapRow, flag: flag, stopActs: stopActs, lateRows: lateRows, dayMeals: dayMeals, savedNear: savedNear, goodOn: goodOn, artOf: artOf, earlyRows: function (x) { return lateRows(x, null, true); }, port: port, slotAt: slotAt, shortList: shortList, lunchBreak: lunchBreak, pickLead: pickLead, dots: dots, stretch: stretch, board: board, status: status, ideas: ideaPool, openBtn: openBtn, openEdit: openEdit, open: open, fork: FORK, tags: tags, tagText: tagText, planned: planned, repeats: repeats, options: function (D, m) { var x = C.dayOf(D), o = []; board(x, m).forEach(function (g) { g.L.forEach(function (f) { if (f.p) o.push(f); }); }); return o.sort(function (a, b) { return a.sc - b.sc; }); } };
};
