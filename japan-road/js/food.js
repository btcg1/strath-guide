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
      (x.places || []).forEach(function (id) { if (isFood(P[id])) put(id, short(P[id]), tags(P[id]), mealIn(id)); });
      (x.late || []).forEach(function (q) { put(q.id, short(P[q.id]), tags(P[q.id]), q.meal); });
      (x.custom || []).forEach(function (c) { if (/^food/.test(c.type || '')) { var dt = N.ownDish(c), tg = tagText(c.name, dt); put(c.id, c.name, tg.length || !dt ? tg : ['x:' + plain(dt)], ''); } });
      var dm = (s.dayMeals || {})[D] || {};
      ['lunch', 'dinner'].forEach(function (m) {
        var v = dm[m]; if (!v || v === 'flex' || /^hotel:/.test(v)) return;
        if (P[v]) { put(v, short(P[v]), tags(P[v]), m); return; }
        var c = (dm[m === 'lunch' ? 'customLunch' : 'customDinner'] || []).filter(function (q) { return q.id === v; })[0]; if (c) put(c.id, c.name, tagText(c.name, c.note), m);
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
    return Object.keys(by).map(function (w) { return w + ' again. Also ' + by[w].slice(0, 3).map(function (q) { return (q.d === D ? 'today' : 'on ' + N.fmt(q.d)) + ' (' + q.name + ')'; }).join(' and ') + (by[w].length > 3 ? ' and ' + (by[w].length - 3) + ' more' : '') + '.'; }).join(' ');
  }
  function flag(D, id) { var p = P[id]; if (!isFood(p)) return ''; var L = repeats(D, id, tags(p)); return L.length ? ' <span class="fd-rep"><b>Repeat:</b> ' + esc(repText(D, L)) + '</span>' : ''; }

  /* ---------- where you are at each time ---------- */
  function bedPt(x) {
    if (!x || !x.night) return null;
    var s = N.stayOf(x.night.block, C.state()), sp = s && s.place && P[s.place], cc = R.centres.filter(function (z) { return z.block === x.night.block; })[0];
    var q = s && s.lat != null && s.lng != null ? { lat: +s.lat, lng: +s.lng } : sp && sp.lat != null ? sp : cc;
    return q ? { lat: q.lat, lng: q.lng, name: s && s.name || N.name(x.night.block), bed: 1 } : null;
  }
  function gaps(x) {
    var q = C.dayPlan(x), by = {}, pl = (x.places || []).slice(), prev = C.route().days[x.i - 1], h0 = bedPt(prev), h1 = bedPt(x), out = [], t = q.leave;
    q.stops.forEach(function (s) { by[s.id] = s; }); if (C.bedStop(x)) pl.pop();
    for (var n = 0; n <= pl.length; n++) {
      var a = n ? P[pl[n - 1]] : h0, b = n < pl.length ? P[pl[n]] : h1;
      if (n && by[pl[n - 1]]) t = by[pl[n - 1]].dep;
      if ((x.type === 'arrival' && !n) || (x.type === 'flight' && n === pl.length)) continue;
      out.push({ n: n, a: a && a.lat != null ? a : null, b: b && b.lat != null ? b : null, t: t, car: q.car });
    }
    if (h1) out.push({ n: 'late', a: h1, b: h1, t: q.eta || 1080, late: 1, car: q.car });
    return { L: out, eta: q.eta, leave: q.leave, car: q.car, h0: h0, h1: h1 };
  }
  function reach(p, g) { if (!g.a) return 0; var d = N.km(g.a.lat, g.a.lng, p.lat, p.lng); return g.car && !(g.late && d <= 1.2) ? d < 0.3 ? 5 : d * 1.32 / 42 * 60 + 8 : d <= 1.5 ? d * 1.3 / 4.5 * 60 : d / 18 * 60 + 10; }
  function extra(p, g) {
    if (g.late) return N.km(g.a.lat, g.a.lng, p.lat, p.lng);
    if (g.a && g.b) return Math.max(0, N.km(g.a.lat, g.a.lng, p.lat, p.lng) + N.km(p.lat, p.lng, g.b.lat, g.b.lng) - N.km(g.a.lat, g.a.lng, g.b.lat, g.b.lng));
    var o = g.a || g.b; return o ? 2 * N.km(o.lat, o.lng, p.lat, p.lng) : 999;
  }
  function openAt(p, D, at) {
    if (N.closedOn(p, D)) return 'closed';
    var h = C.hours(p, D), raw = String(p.hours || '') + ' ' + (p.time || '');
    if (!h) return (/dinner only|evening only/i.test(raw) && at < 1000) || (/lunch only/i.test(raw) && at > 900) ? 'closed' : 'unknown';
    var end = h.lastEntryMin || h.closeMin; if (end != null && h.openMin != null && end <= h.openMin) end += 1440;
    if (h.openMin != null && at < h.openMin - 15) return 'closed'; if (end != null && at > end - 15) return 'closed';
    if (h.windows && h.windows.length > 1 && !h.windows.some(function (w) { return at >= w[0] - 15 && at <= (w[1] <= w[0] ? w[1] + 1440 : w[1]) - 15; })) return 'closed';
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
  /* The best place in the day for this food and meal, or null when it does not make sense. */
  function fit(p, m, G, D) {
    var best = null, W = MN[m];
    G.L.forEach(function (g) {
      if (!g.a && !g.b) return; if (g.late ? m !== 'dinner' && m !== 'supper' : m === 'supper') return;
      var at = when(p, g, m), ex = extra(p, g), cap = g.car ? (g.late ? 8 : 12) : 2.5;
      if (at < W[2] || at > W[3] || ex > cap) return;
      var op = openAt(p, D, at); if (op === 'closed' || !suits(p, m, D, at)) return;
      var sc = ex + Math.abs(at - W[4]) * 0.05 + (op === 'open' ? 0 : 1.5);
      if (!best || sc < best.sc) best = { p: p, g: g, at: at, ex: ex, op: op, sc: sc };
    });
    return best;
  }
  function options(x, m, G) {
    var on = {}, s = C.state(); (x.places || []).forEach(function (id) { on[id] = 1; }); (x.late || []).forEach(function (q) { on[q.id] = 1; });
    return R.places.filter(function (p) { return isFood(p) && !p.hotel && p.lat != null && !on[p.id] && (s.places[p.id] || {}).st !== 'no'; }).map(function (p) { return fit(p, m, G, x.date); }).filter(Boolean).sort(function (a, b) { return a.sc - b.sc; });
  }
  function gapName(x, g, G) { return g.n === 'late' ? 'After check-in at ' + (G.h1 ? G.h1.name : 'the hotel') : !g.n ? 'Before ' + (g.b ? short(g.b) : 'the first stop') : 'After ' + short(g.a || P[x.places[g.n - 1]]); }
  function far(q) {
    var km = q.ex < 10 ? q.ex.toFixed(1) : Math.round(q.ex);
    if (q.g.late) return q.ex < 0.15 ? 'Right by the hotel' : 'About ' + km + ' km from the hotel, in a straight line';
    return q.ex < 1 ? 'Right on the way' : 'About ' + km + ' km extra, in a straight line';
  }
  function hoursOf(p, op, D) { var t = String(p.hours || '').split('. ')[0]; if (t.length > 80) t = t.slice(0, 80).replace(/[,;]?\s+\S*$/, ''); t = t.replace(/\s*\([^)]*$/, '').replace(/[,.\s]+$/, ''); return N.closedOn(p, D) ? 'Closed that day' : op === 'open' ? t : p.hours && op === 'closed' ? 'Shut at that time. ' + t : 'Hours not checked'; }

  /* ---------- rows ---------- */
  function dishes(tg) { return tg.length ? '<span class="fd-d">' + tg.map(function (k) { return esc(dishName(k)); }).join(', ') + '</span>' : ''; }
  function row(x, q, m, G, inSheet) {
    var p = q.p, D = x.date, ph = R.photos[p.id], tg = tags(p), rp = repeats(D, p.id, tg);
    return '<li class="fd-row"><span class="fd-ph">' + (ph ? C.pimg(ph, { sizes: '72px', alt: '' }) : FORK) + '</span><div class="fd-b"><button type="button" class="link-btn fd-n" data-act="place" data-id="' + esc(p.id) + '">' + esc(p.name) + '</button>' + (p.ja && p.ja !== p.name ? '<span class="fd-ja" lang="ja">' + esc(p.ja) + '</span>' : '') + dishes(tg) +
      '<span class="fd-w">' + (inSheet ? '' : esc(gapName(x, q.g, G)) + ', about ' + C.fmtClock(Math.round(q.at / 5) * 5) + '. ') + far(q) + '.</span><span class="fd-h' + (q.op === 'open' ? '' : ' no') + '">' + esc(hoursOf(p, q.op, D)) + '</span>' + (rp.length ? '<span class="fd-rep"><b>Repeat:</b> ' + esc(repText(D, rp)) + '</span>' : '') + '</div>' +
      (C.isF() ? '' : '<button type="button" class="btn small" data-fd="add" data-d="' + D + '" data-id="' + esc(p.id) + '" data-n="' + q.g.n + '" data-m="' + m + '" aria-label="Add ' + esc(p.name) + '">Add</button>') + '</li>';
  }
  function ideas(x, m) {
    var prev = C.route().days[x.i - 1], out = [], wd = new Date(x.date + 'T00:00:00Z').getUTCDay(), add = function (b, kind) { (b && (M.food || {})[b] || []).forEach(function (l) { if (l[0] === kind && (l[5] || []).indexOf(wd) < 0) out.push({ n: l[1], ja: l[2], t: l[3], src: l[4] }); }); };
    if (m === 'breakfast' && prev && prev.night) add(prev.night.block, 'Morning'); if (m === 'dinner' && x.night) add(x.night.block, 'Eat'); if (m === 'snack' && x.night) add(x.night.block, 'Buy');
    if (m === 'lunch' || m === 'dinner') { var c = C.curated(x.date) || (x.night && C.curated(x.night.block)) || null; (c && c[m] || []).forEach(function (o) { if (!out.some(function (q) { return q.n === o.name; })) out.push({ n: o.name, ja: o.q, t: (o.spec || '') + (o.src ? '' : ' Only a name to look up. Not checked.'), src: o.src }); }); }
    return out;
  }
  function ideaRow(x, o, m) {
    var tg = tagText(o.n + ' ' + (o.ja || ''), o.t), rp = repeats(x.date, 'idea', tg);
    return '<li class="fd-row idea"><div class="fd-b"><b class="fd-n">' + esc(o.n) + '</b>' + (o.ja ? '<span class="fd-ja" lang="ja">' + esc(o.ja) + '</span>' : '') + dishes(tg) + '<span class="fd-w">' + esc(String(o.t).trim()) + '</span><span class="fd-l"><a href="https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(o.ja || o.n) + '" target="_blank" rel="noopener">Map<span class="vh"> of ' + esc(o.n) + '</span></a>' + (/^https?:/.test(o.src || '') ? '<a href="' + ea(o.src) + '" target="_blank" rel="noopener">Source<span class="vh"> for ' + esc(o.n) + '</span></a>' : '') + '</span>' + (rp.length ? '<span class="fd-rep"><b>Repeat:</b> ' + esc(repText(x.date, rp)) + '</span>' : '') + '</div>' +
      (C.isF() ? '' : '<button type="button" class="btn small" data-fd="idea" data-d="' + x.date + '" data-m="' + m + '" data-name="' + esc(o.n) + '" data-q="' + esc(o.ja || o.n) + '" data-dish="' + esc(tg[0] ? dishName(tg[0]) : '') + '" aria-label="Find and add ' + esc(o.n) + '">Find and add</button>') + '</li>';
  }
  function mealAt(t) { return t < 630 ? 'breakfast' : t < 660 ? 'snack' : t <= 880 ? 'lunch' : t < 1020 ? 'snack' : t < 1260 ? 'dinner' : 'supper'; }
  function mealsOn(x, G) {
    var q = C.dayPlan(x), by = {}; q.stops.forEach(function (s) { by[s.id] = s; });
    return planned().filter(function (e) { return e.d === x.date; }).map(function (e) { var s = by[e.id], k = P[e.id] && (C.cat(e.id, P[e.id], false, null) || {}).key; return { e: e, at: s && s.arr, meal: e.meal || (k === 'snack' || (k && k !== 'meal' && s && !(s.arr >= 660 && s.arr <= 855)) ? 'snack' : s ? mealAt(s.arr) : 'lunch') }; });
  }
  function whereText(x, m, G) {
    var W = MN[m], near = null;
    if (m === 'breakfast') return G.h0 ? 'You leave ' + G.h0.name + ' at ' + C.fmtClock(G.leave) + '.' : 'You start the day on the plane.';
    if ((m === 'dinner' || m === 'supper') && G.h1 && G.eta <= W[3]) return (G.eta ? 'You reach ' + G.h1.name + ' at about ' + C.fmtClock(Math.round(G.eta / 5) * 5) + '.' : 'Tonight is ' + G.h1.name + '.');
    G.L.forEach(function (g) { if (!g.late && g.t <= W[4]) near = g; }); if (!near) near = G.L[0]; if (!near) return '';
    return 'At about ' + C.fmtClock(W[4]) + ' you are ' + (near.a && near.b && near.a !== near.b ? 'after ' + short(near.a) + ' and before ' + short(near.b) : 'near ' + short(near.a || near.b)) + '.';
  }
  function included(x, m, G) {
    var prev = C.route().days[x.i - 1], d = m === 'breakfast' ? prev : m === 'dinner' ? x : null; if (!d || !d.night) return '';
    var s = N.stayOf(d.night.block, C.state()), q = C.stayMeals(s, s && P[s.place]), v = m === 'breakfast' ? q.breakfast : q.dinner;
    return v === true ? '<p class="fd-inc">' + esc(m === 'breakfast' ? q.bText : q.dText) + '.</p>' : v === 'opt' ? '<p class="fd-inc opt">' + esc(q.dText) + '.</p>' : '';
  }
  function openBtn(D, n, label, meal) { return '<button type="button" class="btn small fd-open" data-fd="open" data-d="' + D + '"' + (n == null ? '' : ' data-n="' + n + '"') + (meal ? ' data-m="' + meal + '"' : '') + '>' + esc(label) + '</button>'; }

  /* ---------- the Food tab ---------- */
  function view(h) {
    var days = C.route().days, D = h && h.arg && C.dayOf(h.arg) ? h.arg : C.curDay() && C.dayOf(C.curDay()) ? C.curDay() : days[0].date, x = C.dayOf(D), G = gaps(x), on = mealsOn(x, G), F = C.isF();
    var pv = days[x.i - 1], nx = days[x.i + 1];
    var H = C.nav() + '<h2>Food by day</h2><div class="fd-day"><a class="btn" ' + (pv ? 'href="#/food/' + pv.date + '"' : 'aria-disabled="true"') + ' aria-label="Day before">&lsaquo;</a><label><span class="vh">Day</span><select data-fd-day>' + days.map(function (d) { return '<option value="' + d.date + '"' + (d.date === D ? ' selected' : '') + '>' + N.fmt(d.date) + ', ' + esc((d.plan && d.plan.title) || d.title || '') + '</option>'; }).join('') + '</select></label><a class="btn" ' + (nx ? 'href="#/food/' + nx.date + '"' : 'aria-disabled="true"') + ' aria-label="Day after">&rsaquo;</a></div>' +
      '<p class="fd-lead">What fits each meal, from where you are at that time. <a href="#/itinerary/days/' + D + '">See the whole day</a></p>';
    H += MEALS.map(function (m) {
      var k = m[0], mine = on.filter(function (o) { return o.meal === k; }), L = options(x, k, G), I = ideas(x, k), g = null; G.L.forEach(function (q) { if (q.late ? k === 'dinner' || k === 'supper' : q.t <= m[4] && k !== 'supper') g = q; }); g = g || G.L[0];
      var c = g && (g.a || g.b), word = { breakfast: 'breakfast', lunch: 'restaurants', snack: 'cafes and sweets', dinner: 'restaurants', supper: 'late night food' }[k], rows = L.map(function (q) { return row(x, q, k, G); }).concat(I.map(function (o) { return ideaRow(x, o, k); }));
      return '<section class="fd-meal" id="fd-' + k + '"><h3>' + m[1] + '</h3><p class="fd-where">' + esc(whereText(x, k, G)) + '</p>' + included(x, k, G) +
        (mine.length ? '<ul class="fd-on">' + mine.map(function (o) { var id = o.e.id, rp = repeats(D, id, o.e.tags); return '<li><span class="fd-b"><span class="fd-now">On the plan</span> <b>' + esc(o.e.name) + '</b>' + dishes(o.e.tags) + (o.at != null ? '<span class="fd-w">About ' + C.fmtClock(o.at) + '</span>' : '') + (rp.length ? '<span class="fd-rep"><b>Repeat:</b> ' + esc(repText(D, rp)) + '</span>' : '') + '</span>' + (F || !P[id] ? '' : '<button type="button" class="btn small" data-fd="edit" data-id="' + esc(id) + '" data-d="' + D + '" aria-label="Change ' + esc(o.e.name) + '">Change</button>') + '</li>'; }).join('') + '</ul>' : '') +
        (rows.length ? '<ul class="fd-list">' + rows.slice(0, 4).join('') + '</ul>' + (rows.length > 4 ? '<details class="fd-more" data-optkey="fd:' + D + ':' + k + '"><summary>' + (rows.length - 4) + ' more for ' + m[1].toLowerCase() + '</summary><ul class="fd-list">' + rows.slice(4, 30).join('') + '</ul></details>' : '') : '<p class="fd-none">Nothing on the saved list fits here' + (k === 'supper' ? ' this late' : '') + '.</p>') +
        '<p class="fd-acts">' + (F ? '' : openBtn(D, null, 'Add your own ' + m[1].toLowerCase(), k)) + (c ? '<a class="btn small" href="https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(word + ' near ' + c.lat.toFixed(4) + ',' + c.lng.toFixed(4)) + '" target="_blank" rel="noopener">Search Google Maps here</a>' : '') + '</p></section>';
    }).join('');
    return H + trip();
  }
  function trip() {
    var all = planned(), by = {}, H = ''; all.forEach(function (q) { q.tags.forEach(function (k) { if (DL[k] && DL[k][3]) return; (by[k] = by[k] || []).push(q); }); });
    var rep = Object.keys(by).filter(function (k) { return by[k].length > 1; }), lk = function (q) { return '<a href="#/food/' + q.d + '">' + N.fmt(q.d) + '</a> ' + esc(q.name); };
    H += '<section class="fd-trip" id="fd-trip"><h3>Food on the plan, whole trip</h3>' + (rep.length ? '<div class="fd-warn"><b>You eat these more than once</b><ul>' + rep.map(function (k) { return '<li><b>' + esc(dishName(k)) + ':</b> ' + by[k].map(lk).join(', ') + '</li>'; }).join('') + '</ul></div>' : '<p>No dish is on the plan twice.</p>');
    return H + '<ul class="fd-all">' + C.route().days.map(function (x) { var L = all.filter(function (q) { return q.d === x.date; }); return '<li><a href="#/food/' + x.date + '">' + N.fmt(x.date) + '</a><span>' + (L.length ? L.map(function (q) { return esc(q.name) + (q.tags.length ? ' <i>' + q.tags.map(function (k) { return esc(dishName(k)); }).join(', ') + '</i>' : ''); }).join('<br>') : '<span class="muted">Nothing chosen yet</span>') + '</span></li>'; }).join('') + '</ul><p class="small muted">The dish is read from the name and the notes, so check a warning before you drop a place. Ice cream and coffee never warn.</p></section>';
  }

  /* ---------- on the day page ---------- */
  var PLUS = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>', FORK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3v7a2 2 0 0 0 4 0V3M9 12v9M17 21v-7h-2.5V8c0-3 1.5-5 2.5-5z"/></svg>';
  function gapRow(D, n) { return '<li class="ds-add"><span></span><button type="button" data-fd="open" data-d="' + D + '" data-n="' + n + '">' + PLUS + (n === 'late' ? 'Add dinner or supper' : 'Add food here') + '</button></li>'; }
  function itemOf(x, id) { return (x.items || []).filter(function (q) { return q.id === id; })[0]; }
  function stopActs(x, id) { var it = itemOf(x, id), p = P[id]; if (!p || !(p.own || it && it.meal)) return ''; return '<div class="fd-chg"><button type="button" class="btn small" data-fd="edit" data-d="' + x.date + '" data-id="' + esc(id) + '" aria-label="Change ' + esc(p.name) + '">Change</button><button type="button" class="btn small" data-fd="del" data-d="' + x.date + '" data-id="' + esc(id) + '" aria-label="Remove ' + esc(p.name) + '">Remove</button></div>'; }
  function lateRows(x, eta) {
    var h = bedPt(x), H = (x.late || []).map(function (q) {
      var p = P[q.id], km = h ? N.km(h.lat, h.lng, p.lat, p.lng) : null, t = Math.max(q.meal === 'supper' ? 1260 : 1080, (eta || 1080) + 20), op = openAt(p, x.date, t);
      return '<li class="ds-row ds-stop ds-est ds-cat-meal ds-latef" data-rowkey="stop:' + esc(q.id) + '"><span class="ds-time">~' + C.fmtClock(Math.round(t / 5) * 5) + '<small>' + (q.meal === 'supper' ? 'supper' : 'dinner') + '</small></span><div class="ds-body"><div class="ds-name"><button data-act="place" data-id="' + esc(q.id) + '">' + esc(p.name) + '</button></div><div class="ds-sub">' + (km == null ? '' : km < 0.1 ? 'Right by the hotel. ' : 'About ' + (km < 1 ? Math.round(km * 20) * 50 + ' m' : km.toFixed(1) + ' km') + ' from the hotel, in a straight line. ') + (p.own ? '' : esc(hoursOf(p, op, x.date)) + '. ') + (h ? '<a class="ds-directions" href="https://www.google.com/maps/dir/?api=1&origin=' + h.lat + ',' + h.lng + '&destination=' + p.lat + ',' + p.lng + '&travelmode=' + (km != null && km > 1.5 && C.dayPlan(x).car ? 'driving' : 'walking') + '" target="_blank" rel="noopener">Directions</a>' : '') + flag(x.date, q.id) + '</div>' + (C.isF() ? '' : stopActs({ date: x.date, items: [{ id: q.id, meal: q.meal }] }, q.id)) + '</div></li>';
    }).join('');
    return H + (C.isF() ? '' : gapRow(x.date, 'late'));
  }
  function dayCard(x) {
    if (x.date === C.curDay() || !C.curDay()) later(x.date);
    var L = mealsOn(x), D = x.date;
    return '<section class="ds-section fd-card"><h4>Food today</h4>' + (L.length ? '<ul class="plain">' + L.map(function (o) { return '<li><span class="k">' + MN[o.meal][1] + '</span><span>' + esc(o.e.name) + flag(D, o.e.id) + '</span></li>'; }).join('') + '</ul>' : '<p class="small muted">No food stop on this day yet.</p>') + '<p><a class="btn" href="#/food/' + D + '">Food for every meal today</a></p></section>';
  }

  /* ---------- adding and changing ---------- */
  var F = null, picker = null;
  function gapFor(x, G, n, meal) {
    var g = n == null ? null : G.L.filter(function (q) { return String(q.n) === String(n); })[0]; if (g) return g;
    if (meal === 'dinner' || meal === 'supper') { g = G.L.filter(function (q) { return q.late; })[0]; if (g) return g; }
    var W = MN[meal || 'lunch']; G.L.forEach(function (q) { if (!q.late && q.t <= W[4]) g = q; }); return g || G.L[0];
  }
  function open(o) {
    if (C.isF()) return; var x = C.dayOf(o.d); if (!x) return; var G = gaps(x), g = gapFor(x, G, o.n, o.m); if (!g) { C.toast('This day has no stop to add food to.'); return; }
    F = { D: o.d, n: String(g.n), meal: o.m || (g.late ? 'dinner' : mealAt(g.t + 20)), q: o.q || '', res: null, pick: o.pick || null, id: o.id || null, warn: null, msg: '', busy: false, name: o.name || '', dish: o.dish || '' };
    C.openSheet(sheetHtml); after(); if (o.q) search();
  }
  function openEdit(id, D) {
    var p = P[id], x = D ? C.dayOf(D) : C.route().days.filter(function (d) { return (d.places || []).indexOf(id) >= 0 || (d.late || []).some(function (q) { return q.id === id; }); })[0]; if (!p) return;
    if (!x) { C.toast('This place is not on a day right now.'); return; }
    var lt = (x.late || []).filter(function (q) { return q.id === id; })[0], it = itemOf(x, id), ix = (x.places || []).indexOf(id), c = p.own ? (C.state().custom || []).filter(function (q) { return q.id === id; })[0] : null, m = lt ? lt.meal : it && it.meal, s = C.dayPlan(x).stops.filter(function (q) { return q.id === id; })[0];
    if (C.isF()) { C.openSheet(function () { return C.sheetHead(p.name) + '<div class="sheet-body stack"><p>' + esc(p.dish || 'Added by Ben') + '</p><p><a class="btn primary" href="' + ea(N.mapsUrl(p)) + '" target="_blank" rel="noopener">Open in Google Maps</a></p></div>'; }); return; }
    F = { D: x.date, n: lt ? 'late' : String(Math.max(0, ix)), meal: m || mealAt(s ? s.arr : 735), q: '', res: null, id: id, edit: 1, pick: c ? { name: c.name, dish: N.ownDish(c), note: c.note || '', url: c.url || '', lat: p.lat, lng: p.lng } : null, warn: null, msg: '' };
    C.openSheet(sheetHtml); after();
  }
  function sheetHtml() {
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
    pts.forEach(function (q, i) { L.circleMarker(q, { radius: 7, color: '#0066B3', fillColor: '#fff', fillOpacity: 1, weight: 3 }).addTo(m).bindTooltip(short(i && g.b || g.a || g.b)); });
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
  function put(ed, s, id, n, meal) {
    var x = C.dayOf(F.D), pl = (x.places || []), ref = n === 'late' || !+n ? null : pl[+n - 1], was = ed.items.filter(function (q) { return q.id === id; })[0]; if (ref === id) ref = pl[+n - 2] || null;
    ed.items = ed.items.filter(function (q) { return q.id !== id; });
    var at = ref ? ed.items.findIndex(function (q) { return q.id === ref; }) + 1 : 0, nb = ref ? ed.items[at - 1] : ed.items[0];
    if (n === 'late') ed.items.push({ id: id, slot: 'evening', late: 1, meal: meal }); else ed.items.splice(at, 0, { id: id, slot: nb && nb.slot || 'morning', meal: meal });
    if (was && was.time) delete was.time;
    s.dayMeals = s.dayMeals || {}; var dm = s.dayMeals[F.D] = s.dayMeals[F.D] || {}; ['lunch', 'dinner'].forEach(function (k) { if (dm[k] === id) delete dm[k]; }); if (meal === 'lunch' || meal === 'dinner') dm[meal] = id; if (!Object.keys(dm).length) delete s.dayMeals[F.D];
    var ks = Object.keys(s.stopStatus || {}); if (n !== 'late' && ks.some(function (k) { return k.indexOf(F.D + ':') === 0 && s.stopStatus[k] === 'confirmed'; })) s.stopStatus[F.D + ':' + id] = 'confirmed';
  }
  function save(skipWarn) {
    var k = F.pick, id = F.id || 'c-' + Date.now().toString(36), D = F.D, n = F.n, meal = F.meal, x = C.dayOf(D), G = gaps(x), g = gapFor(x, G, n, meal), nm = k ? k.name : P[id].name, tg = k ? tags({ own: 1, name: k.name, dish: k.dish || '' }) : tags(P[id]);
    if (!skipWarn && !F.edit) { var L = repeats(D, id, tg); if (L.length) { F.warn = { name: nm + (k && k.dish ? ', ' + k.dish : ''), L: L }; redraw('[data-fd="other"]'); return; } }
    var stay = F.edit, where = gapName(x, g, G).replace(/^./, function (c) { return c.toLowerCase(); });
    C.editDay(D, function (ed, s) {
      if (k) {
        var rec = (s.custom || []).filter(function (c) { return c.id === id; })[0]; if (!rec) { rec = { id: id, status: 'idea' }; s.custom.push(rec); }
        rec.name = k.name; rec.type = 'food' + (k.dish ? ':' + k.dish : ''); rec.lat = k.lat; rec.lng = k.lng; rec.url = k.url || ''; rec.note = k.note || ''; rec.date = D; rec.block = x.night ? x.night.block : x.blocks && x.blocks[0] || '';
        Object.keys(s.dayEdit).forEach(function (o) { if (o !== D) s.dayEdit[o].items = s.dayEdit[o].items.filter(function (q) { return q.id !== id; }); });
      } else if (n !== 'late') { var pp = s.places[id] || {}; if (!pp.st || pp.st === 'no') pp.st = 'pick'; pp.date = D; s.places[id] = pp; }
      else if (s.places[id] && s.places[id].date === D) s.places[id].date = null;
      put(ed, s, id, n, meal);
    }, (stay ? 'Saved ' : 'Added ') + nm + ', ' + where + '.');
    C.sheet.close(); show(id);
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

  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-fd]'); if (!b || C.isF()) return; var d = b.dataset;
    if (d.fd === 'open') open({ d: d.d, n: d.n, m: d.m });
    else if (d.fd === 'add') { if (!F || !C.sheet.open) F = { D: d.d, n: d.n, meal: d.m, q: '' }; F.id = d.id; F.pick = null; F.edit = 0; if (!C.sheet.open) { F.n = d.n; F.fromTab = 1; } if (!C.sheet.open && repeats(F.D, d.id, tags(P[d.id])).length) { F.warn = { name: P[d.id].name, L: repeats(F.D, d.id, tags(P[d.id])) }; C.openSheet(sheetHtml); return; } save(); }
    else if (d.fd === 'idea') open({ d: d.d, m: d.m, q: d.q, name: d.name, dish: d.dish });
    else if (d.fd === 'edit') openEdit(d.id, d.d);
    else if (d.fd === 'del') del(d.d, d.id);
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

  return { view: view, gapRow: gapRow, flag: flag, stopActs: stopActs, lateRows: lateRows, dayCard: dayCard, openBtn: openBtn, openEdit: openEdit, open: open, fork: FORK, tags: tags, tagText: tagText, planned: planned, repeats: repeats, options: function (D, m) { var x = C.dayOf(D); return options(x, m, gaps(x)); } };
};
