/* Northbound 2027: the On the road page. Today at a glance, weather, places near you, Japanese to show people, yen, packing,
   help numbers, map and calendar files, and moving the plan to another device.
   app.js calls window.NBR(ctx) once. Nothing here changes the plan, except when you load a saved copy yourself. */
window.NBR = function (C) {
  'use strict';
  var N = C.N, M = C.M, R = C.R, P = C.P, esc = C.esc;
  var pickDay = null, near = null, gpsRun = 0, nearKind = 'food', wxBusy = false;
  var clock = function (m) { m = Math.round(m); return ('0' + Math.floor(m / 60) % 24).slice(-2) + ':' + ('0' + m % 60).slice(-2); };
  var days = function () { return C.route().days; };
  var short = function (n) { return String(n).replace(/\s*\(.*$/, ''); };
  var first = function () { return days()[0].date; }, last = function () { return days()[days().length - 1].date; };
  function dayOf(d) { return days().filter(function (x) { return x.date === d; })[0] || null; }
  function curDay() { var t = C.todayIso(); return dayOf(pickDay) || dayOf(t) || days()[0]; }
  function gap(a, b) { return Math.round((Date.parse(b) - Date.parse(a)) / 864e5); }
  function jstMin() { var d = new Date(Date.now() + 9 * 36e5); return d.getUTCHours() * 60 + d.getUTCMinutes(); }
  function spot(id) { return P[id] && P[id].lat != null ? P[id] : null; }
  function dayPt(x) { var b = x.night && C.basePt(x.night.block), s = (x.places || []).map(spot).filter(Boolean); return b && b.lat != null ? b : s[s.length - 1] || null; }

  /* ---------- now ---------- */
  function nowCard(home) {
    var t = C.todayIso(), on = !!dayOf(t), x = home ? dayOf(t) : curDay(); if (!x) return '';
    var pl = C.dayPlan(x), live = x.date === t, m = jstMin(), next = null;
    if (live) next = pl.stops.filter(function (s) { return s.dep > m; })[0] || null;
    var w = wxOf(x.date), head = live ? 'Today, day ' + (x.i + 1) + ' of ' + days().length : N.fmt(x.date) + ', day ' + (x.i + 1);
    var h = '<section class="panel rd-now" id="rd-now"><p class="rd-k">' + esc(head) + '</p><h3>' + esc((x.plan && x.plan.title) || x.title) + '</h3>';
    if (!on && !home) h += '<p class="small muted">' + (t < first() ? gap(t, first()) + ' days to go. This card follows the clock once the trip starts. Until then, pick any day to try it.' : 'The trip is over. Pick any day to look back.') + '</p>';
    if (!home) h += '<label class="rd-pick"><span>Day</span><select data-rd-day>' + days().map(function (d) { return '<option value="' + d.date + '"' + (d === x ? ' selected' : '') + '>' + esc(N.fmt(d.date)) + (d.date === t ? ' (today)' : '') + '</option>'; }).join('') + '</select></label>';
    h += '<dl class="rd-line"><div><dt>Leave</dt><dd>' + clock(pl.leave) + '</dd></div>' + (pl.stops.length ? '<div><dt>' + (next ? 'Next stop' : 'First stop') + '</dt><dd>' + clock((next || pl.stops[0]).arr) + '</dd></div>' : '') + (pl.stay ? '<div><dt>At the hotel</dt><dd>' + clock(pl.eta) + '</dd></div>' : '') + (w ? '<div><dt>' + esc(w.t) + '</dt><dd>' + Math.round(w.max) + '\u00b0</dd></div>' : '') + '</dl>';
    var show = next || pl.stops[0];
    if (show) h += '<p class="rd-next"><span>' + (next ? 'Next' : 'Starts with') + '</span><button class="link-btn" data-act="place" data-id="' + esc(show.id) + '">' + esc(short(P[show.id].name)) + '</button></p>';
    if (pl.stay) h += C.hotelArrival(x, pl.eta);
    h += '<div class="row">' + (show ? '<a class="btn primary" href="' + esc(N.mapsUrl(P[show.id])) + '" target="_blank" rel="noopener">Directions</a>' : '') + '<a class="btn" href="#/itinerary/days/' + x.date + '">Open the day</a>' + (pl.stay ? '<button class="btn" data-rd="hotel" data-d="' + x.date + '">Hotel in Japanese</button>' : '') + '<button class="btn" data-rd="send" data-d="' + x.date + '">Share this day</button>' + (home ? '<a class="btn quiet" href="#/road">On the road</a>' : '') + '</div>';
    if (w && w.rain >= 60) h += '<p class="small rd-wet">Rain is likely (' + w.rain + '%). The day page has a rain plan.</p>';
    return h + '</section>';
  }
  function dayText(x) {
    var pl = C.dayPlan(x), L = ['Northbound, ' + N.fmt(x.date) + ', day ' + (x.i + 1), (x.plan && x.plan.title) || x.title, '', 'Leave ' + clock(pl.leave)];
    pl.stops.forEach(function (s) { L.push('About ' + clock(s.arr) + ' ' + short(P[s.id].name)); if (pl.lunch && pl.lunch.after === s.id) L.push('About ' + clock(pl.lunch.at) + ' Lunch break'); });
    if (pl.stay) L.push('About ' + clock(pl.eta) + ' ' + pl.stay.name);
    L.push('', C.dayUrl(x.date)); return L.join('\n');
  }
  function send(x) {
    var t = dayText(x), copy = function () { if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(function () { C.toast('Day copied. Paste it into your chat.'); }, function () { C.toast('Copy is blocked here.'); }); else C.toast('Copy is blocked here.'); };
    if (navigator.share && matchMedia('(pointer: coarse)').matches) navigator.share({ title: 'Northbound, ' + N.fmt(x.date), text: t }).catch(function (e) { if (e && e.name !== 'AbortError') copy(); }); else copy();
  }

  /* ---------- weather (Open-Meteo, CC BY 4.0). Only the town's position is sent. ---------- */
  var WK = 'northbound-wx', WMO = [[0, 'Clear'], [2, 'Partly cloudy'], [3, 'Cloudy'], [48, 'Fog'], [57, 'Drizzle'], [67, 'Rain'], [77, 'Snow'], [82, 'Showers'], [86, 'Snow showers'], [99, 'Thunderstorm']];
  function wxLoad() { try { var a = JSON.parse(C.lsGet(WK) || 'null'); return a && a.days ? a : null; } catch (e) { return null; } }
  function wxOf(d) { var a = wxLoad(), q = a && a.days[d]; var x = dayOf(d); if (!q || typeof q.max !== 'number' || typeof q.min !== 'number' || !x || q.at !== spotKey(x)) return null; return { t: (WMO.filter(function (z) { return q.code <= z[0]; })[0] || [0, 'Forecast'])[1], max: q.max, min: q.min, rain: typeof q.rain === 'number' ? q.rain : null, wind: +q.wind || 0 }; }
  function spotKey(x) { var p = dayPt(x); return p ? p.lat.toFixed(2) + ',' + p.lng.toFixed(2) : ''; }
  function wxDays() { var t = C.todayIso(), end = N.add(t, 15); return days().filter(function (x) { return x.date >= t && x.date <= end && dayPt(x); }); }
  function wxFetch(force) {
    var L = wxDays(), a = wxLoad(); if (!L.length || wxBusy || (!force && a && Date.now() - a.at < 3 * 36e5 && L.every(function (x) { return !a.days[x.date] || a.days[x.date].at === spotKey(x); }))) return;
    var pts = [], ix = {}; L.forEach(function (x) { var p = dayPt(x), k = p.lat.toFixed(2) + ',' + p.lng.toFixed(2); if (ix[k] == null) { ix[k] = pts.length; pts.push(p); } });
    wxBusy = true;
    fetch('https://api.open-meteo.com/v1/forecast?latitude=' + pts.map(function (p) { return p.lat.toFixed(2); }).join(',') + '&longitude=' + pts.map(function (p) { return p.lng.toFixed(2); }).join(',') + '&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,wind_speed_10m_max&timezone=Asia%2FTokyo&forecast_days=16')
      .then(function (r) { if (!r.ok) throw new Error('http ' + r.status); return r.json(); })
      .then(function (j) {
        var A = Array.isArray(j) ? j : [j], out = {};
        L.forEach(function (x) { var p = dayPt(x), d = (A[ix[p.lat.toFixed(2) + ',' + p.lng.toFixed(2)]] || {}).daily, i = d ? d.time.indexOf(x.date) : -1; if (i >= 0 && d.temperature_2m_max[i] != null) out[x.date] = { at: spotKey(x), code: d.weather_code[i], max: d.temperature_2m_max[i], min: d.temperature_2m_min[i], rain: d.precipitation_probability_max[i], wind: d.wind_speed_10m_max[i] }; });
        C.lsSet(WK, JSON.stringify({ at: Date.now(), days: out })); wxBusy = false; if (/^#\/(road|start)$/.test(location.hash || '#/start')) C.render();
      }).catch(function () { wxBusy = false; if (force) C.toast('No forecast right now. Check your signal and try again.'); });
  }
  function wxView() {
    var L = wxDays(), a = wxLoad(), h = '<section class="panel" id="rd-wx"><h3>Weather</h3>';
    if (!L.length) return h + '<p>' + (C.todayIso() > last() ? 'The trip is over.' : 'The forecast reaches 16 days ahead, so it starts here on ' + N.fmt(N.add(first(), -15), true) + '. It follows the town you sleep in each night.') + '</p></section>';
    var rows = L.map(function (x) { var w = wxOf(x.date); return '<li><a href="#/itinerary/days/' + x.date + '"><b>' + esc(N.fmt(x.date)) + '</b><span>' + esc(x.night ? N.name(x.night.block) : 'Fly home') + '</span><span class="rd-w">' + (w ? esc(w.t) : 'No data yet') + '</span>' + (w ? '<span class="num">' + Math.round(w.max) + '\u00b0 / ' + Math.round(w.min) + '\u00b0</span><span class="num' + (w.rain >= 60 ? ' rd-wet' : '') + '">' + (w.rain == null ? 'Rain chance not given' : 'Rain ' + w.rain + '%') + '</span>' : '') + '</a></li>'; }).join('');
    return h + '<ul class="plain rd-wx">' + rows + '</ul><div class="row"><button class="btn small" data-rd="wx">Refresh</button></div><p class="small muted">' + (a ? 'Read ' + esc(new Date(a.at).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })) + '. ' : '') + 'Forecast by <a href="https://open-meteo.com/" target="_blank" rel="noopener">Open-Meteo</a>, CC BY 4.0. Beyond a week it is only a guide.</p></section>';
  }

  /* ---------- near me ---------- */
  var KINDS = [['food', 'Food'], ['sight', 'Sights'], ['bath', 'Baths'], ['shop', 'Shops']];
  function kindOf(p) { var k = C.kind(p), t = p.types || []; return p.hotel || k === 'stay' || t.indexOf('transport') >= 0 ? null : t.indexOf('bath') >= 0 ? 'bath' : k === 'meal' || k === 'snack' ? 'food' : k === 'shop' ? 'shop' : 'sight'; }
  function nearHotel() { var q = C.dayPlan(curDay()).stay, qp = q && spot(q.place) || dayPt(curDay()); if (qp) near = { hotel: true, lat: qp.lat, lng: qp.lng, name: (q && q.name) || qp.name }; }
  function nearList() {
    var ok = null; if (C.isF()) { ok = {}; days().forEach(function (x) { if (x.night) ok[x.night.block] = 1; (x.places || []).concat(C.optIds(x)).forEach(function (id) { if (P[id]) ok[P[id].block] = 1; }); }); }
    return R.places.filter(function (p) { return p.lat != null && C.live(p) && kindOf(p) === nearKind && (!ok || ok[p.block]); }).map(function (p) { return { p: p, km: N.km(near.lat, near.lng, p.lat, p.lng) }; }).sort(function (a, b) { return a.km - b.km; }).slice(0, 10);
  }
  function nearView() {
    var h = '<section class="panel" id="rd-near"><h3>Near me</h3><p>Finds the closest researched places. It works without signal, and your position never leaves this phone.</p><div class="row"><button class="btn primary" data-rd="gps">Use my position</button><button class="btn" data-rd="nearhotel">Near the hotel on ' + esc(N.fmt(curDay().date)) + '</button></div>';
    if (near) {
      var D = curDay().date, L = nearList();
      h += '<p class="small muted">Closest to ' + esc(near.name) + '. Distances are straight lines.</p><div class="rd-seg" role="group" aria-label="Kind of place">' + KINDS.map(function (k) { return '<button class="btn small" data-rd="kind" data-k0="' + k[0] + '" aria-pressed="' + (nearKind === k[0]) + '">' + k[1] + '</button>'; }).join('') + '</div><ul class="plain rd-near">' + L.map(function (q) {
        var shut = N.closedOn(q.p, D); return '<li><button class="link-btn" data-act="place" data-id="' + esc(q.p.id) + '">' + esc(short(q.p.name)) + '</button><span class="num">' + (q.km < 1 ? Math.max(50, Math.round(q.km * 20) * 50) + ' m' : q.km.toFixed(q.km < 10 ? 1 : 0) + ' km') + '</span><span class="small muted rd-hrs">' + (shut ? 'Closed on ' + esc(N.fmt(D)) : q.p.hours ? esc(q.p.hours) : 'Hours not checked') + '</span></li>'; }).join('') + '</ul>' + (L.length && L[0].km > 60 ? '<p class="small">You are far from the route, so these are not really close.</p>' : '');
    }
    return h + '</section>';
  }

  /* ---------- Japanese to show people ---------- */
  var SAY = [
    ['Driving', [['\u30ec\u30ae\u30e5\u30e9\u30fc\u6e80\u30bf\u30f3\u3001\u304a\u9858\u3044\u3057\u307e\u3059\u3002', 'Regyuraa mantan, onegai shimasu', 'Regular, full tank, please'], ['\u99d0\u8eca\u5834\u306f\u3069\u3053\u3067\u3059\u304b\u3002', 'Chuushajou wa doko desu ka', 'Where is the car park?'], ['\u3053\u3053\u306b\u505c\u3081\u3066\u3082\u3044\u3044\u3067\u3059\u304b\u3002', 'Koko ni tomete mo ii desu ka', 'May I park here?'], ['\u3053\u306e\u4f4f\u6240\u307e\u3067\u304a\u9858\u3044\u3057\u307e\u3059\u3002', 'Kono juusho made onegai shimasu', 'To this address, please']]],
    ['Eating and paying', [['\u4e09\u4eba\u3067\u3059\u3002', 'San-nin desu', 'Three people'], ['\u4e00\u4eba\u3067\u3059\u3002', 'Hitori desu', 'One person'], ['\u4e88\u7d04\u3057\u3066\u3044\u307e\u3059\u3002', 'Yoyaku shite imasu', 'I have a booking'], ['\u304a\u3059\u3059\u3081\u306f\u4f55\u3067\u3059\u304b\u3002', 'Osusume wa nan desu ka', 'What do you recommend?'], ['\u3053\u308c\u3092\u304f\u3060\u3055\u3044\u3002', 'Kore o kudasai', 'This one, please'], ['\u30ab\u30fc\u30c9\u3067\u6255\u3048\u307e\u3059\u304b\u3002', 'Kaado de haraemasu ka', 'Can I pay by card?'], ['\u304a\u4f1a\u8a08\u3092\u304a\u9858\u3044\u3057\u307e\u3059\u3002', 'Okaikei o onegai shimasu', 'The bill, please']]],
    ['Hotels and sights', [['\u30c1\u30a7\u30c3\u30af\u30a4\u30f3\u3092\u304a\u9858\u3044\u3057\u307e\u3059\u3002', 'Chekku-in o onegai shimasu', 'Check in, please'], ['\u8377\u7269\u3092\u9810\u304b\u3063\u3066\u3082\u3089\u3048\u307e\u3059\u304b\u3002', 'Nimotsu o azukatte moraemasu ka', 'Could you keep my bag?'], ['\u30b3\u30a4\u30f3\u30e9\u30f3\u30c9\u30ea\u30fc\u306f\u3042\u308a\u307e\u3059\u304b\u3002', 'Koin randorii wa arimasu ka', 'Is there a coin laundry?'], ['\u30c8\u30a4\u30ec\u306f\u3069\u3053\u3067\u3059\u304b\u3002', 'Toire wa doko desu ka', 'Where is the toilet?'], ['\u5199\u771f\u3092\u64ae\u3063\u3066\u3082\u3044\u3044\u3067\u3059\u304b\u3002', 'Shashin o totte mo ii desu ka', 'May I take a photo?']]],
    ['Trouble', [['\u52a9\u3051\u3066\u304f\u3060\u3055\u3044\u3002', 'Tasukete kudasai', 'Please help me'], ['\u6551\u6025\u8eca\u3092\u547c\u3093\u3067\u304f\u3060\u3055\u3044\u3002', 'Kyuukyuusha o yonde kudasai', 'Please call an ambulance'], ['\u8b66\u5bdf\u3092\u547c\u3093\u3067\u304f\u3060\u3055\u3044\u3002', 'Keisatsu o yonde kudasai', 'Please call the police'], ['\u8eca\u304c\u6545\u969c\u3057\u307e\u3057\u305f\u3002', 'Kuruma ga koshou shimashita', 'The car has broken down'], ['\u9053\u306b\u8ff7\u3044\u307e\u3057\u305f\u3002', 'Michi ni mayoimashita', 'I am lost'], ['\u82f1\u8a9e\u3092\u8a71\u305b\u308b\u4eba\u306f\u3044\u307e\u3059\u304b\u3002', 'Eigo o hanaseru hito wa imasu ka', 'Does anyone speak English?'], ['\u30d1\u30b9\u30dd\u30fc\u30c8\u3092\u306a\u304f\u3057\u307e\u3057\u305f\u3002', 'Pasupooto o nakushimashita', 'I lost my passport']]]
  ];
  /* More phrases by situation, with a likely answer, and an email for the car shop that Ben sends himself. */
  if (M.say && M.say.groups) SAY = SAY.concat(M.say.groups);
  function mailView() {
    var m = M.say && M.say.mail; if (!m || C.isF()) return '';
    return '<details class="rd-say"><summary>Email to the car shop, not sent</summary><p class="small">' + esc(m.en) + '</p><p lang="ja"><b>' + esc(m.subject) + '</b></p><pre class="rd-mail" lang="ja">' + esc(m.body) + '</pre><div class="row"><button class="btn small" data-rd="mail">Copy the email</button></div></details>';
  }
  /* Fourteen lists are hard to scan, so they sit under four headings. A new list lands in the last one. */
  var SAYG = [['Car and ferry', ['Driving', 'Picking up the car', 'Fuel', 'The ferry with the car']], ['Eating', ['Eating and paying', 'Small restaurants']], ['Hotels, baths, trains and sights', ['Hotels and sights', 'At the inn', 'Baths', 'Trains and buses']], ['Problems, phone and small talk', []]];
  function sayGroup(t) { var g = SAYG.filter(function (z) { return z[1].indexOf(t) >= 0; })[0]; return (g || SAYG[SAYG.length - 1])[0]; }
  function sayView() {
    return '<section class="panel" id="rd-say"><h3>Say it in Japanese</h3><p>Tap a line to show it in large letters.</p>' + SAYG.map(function (z) { return '<h4 class="rd-sg">' + z[0] + '</h4>' + SAY.map(function (g, i) { return [g, i]; }).filter(function (q) { return sayGroup(q[0][0]) === z[0]; }).map(function (q) { var g = q[0], i = q[1];
      return '<details class="rd-say"' + (i ? '' : ' open') + '><summary>' + g[0] + '</summary><ul class="plain">' + g[1].map(function (s, k) { return '<li><button data-rd="say" data-g="' + i + '" data-n="' + k + '"><b>' + esc(s[2]) + '</b><span lang="ja">' + s[0] + '</span><small>' + esc(s[1]) + '</small></button></li>'; }).join('') + '</ul></details>'; }).join('') + (z[0] === SAYG[0][0] ? mailView() : ''); }).join('') + '</section>';
  }
  function bigCard(title, ja, sub, foot, ans, ph) { return function () { return C.sheetHead(title) + '<div class="rd-big"><p class="rd-ja" lang="ja">' + esc(ja) + '</p>' + (sub ? '<p class="rd-addr" lang="ja">' + esc(sub) + '</p>' : '') + (foot ? '<p class="muted">' + esc(foot) + '</p>' : '') + (ans ? '<p class="rd-ans"><small>They may answer</small><span lang="ja">' + esc(ans[0]) + '</span><span class="muted">' + esc(ans[1]) + '</span></p>' : '') + (ph ? '<p>' + tel(ph[0], 'Call ' + ph[0]) + '</p>' : '') + '</div>'; }; }
  function placeCard(id) { var p = P[id]; if (!p) return; C.openSheet(bigCard('Show this', p.ja || p.name, p.address || '', p.name)); }

  /* ---------- yen ---------- */
  function fx() { return +((C.state().budget || {}).fx) || 120; }
  function yenView() {
    var f = fx(); return '<section class="panel" id="rd-yen"><h3>Yen to dollars</h3><div class="rd-yen"><label>Yen<input id="rd-y" type="text" inputmode="numeric" autocomplete="off" value="1000" data-rd-yen></label><span aria-hidden="true">=</span><output for="rd-y" id="rd-s">' + N.sgd(1000 / f) + '</output></div><p class="small muted">Uses the budget rate, ' + f + ' yen to one Singapore dollar. Quick check: ' + [500, 3000, 10000].map(function (y) { return N.yen(y) + ' is ' + N.sgd(y / f); }).join(', ') + '.</p></section>';
  }

  /* ---------- packing ---------- */
  var PK = 'northbound-pack', PACK = [
    ['Papers and money', ['Passport', 'International Driving Permit, the paper one', 'Singapore driving licence', 'Visit Japan Web codes, saved as pictures', 'Hotel bookings, saved on the phone', 'Travel insurance number', 'Two bank cards, kept apart', 'Yen in cash for small shops']],
    ['Phone and car', ['eSIM or roaming set up', 'Power bank, in hand luggage', 'Plug adapter, two flat pins', 'Phone holder and car charger', 'Offline copy of this planner', 'Sunglasses for the driver']],
    ['Clothes', ['Rain jacket', 'Warm layer for the mountain roads', 'Shoes for long stairs', 'Small towel for baths', 'Clothes for about five days, then laundry']],
    ['Health', ['Own medicine, with the prescription', 'Tablets for the ferry, if you get seasick', 'Sunscreen']]];
  function packed() { try { var a = JSON.parse(C.lsGet(PK) || '{}'); return a && typeof a === 'object' ? a : {}; } catch (e) { return {}; } }
  function packView() {
    var on = packed(), all = 0, n = 0, h = PACK.map(function (g) { return '<fieldset><legend>' + g[0] + '</legend>' + g[1].map(function (t) { all++; if (on[t]) n++; return '<label class="rd-ck"><input type="checkbox" data-rd-pack="' + esc(t) + '"' + (on[t] ? ' checked' : '') + '><span>' + esc(t) + '</span></label>'; }).join('') + '</fieldset>'; }).join('');
    return '<section class="panel" id="rd-pack"><h3>Packing</h3><p class="rd-bar"><progress max="' + all + '" value="' + n + '"></progress><span id="rd-pn">' + n + ' of ' + all + ' packed</span></p><details class="rd-say"' + (C.todayIso() <= first() && n ? ' open' : '') + '><summary>Open the list</summary><div class="rd-pack">' + h + '</div></details><p class="small muted">Ticks are saved in this browser only.</p></section>';
  }

  /* ---------- help ---------- */
  function tel(n, lab) { return '<a class="btn" href="tel:' + n.replace(/[^+#\d]/g, '').replace('#', '%23') + '">' + esc(lab || n) + '</a>'; }
  function helpView() {
    var L = [['Ambulance or fire', '119', 'Say kyuukyuu for an ambulance or kaji for a fire.'], ['Police', '110', 'Also call after any car accident, then call the rental shop.'], ['Breakdown on the road', '#8139', 'JAF, 24 hours. From other phones 0570-00-8139. Call the rental shop first, its cover may include this.'], ['Visitor hotline', '050-3816-2787', 'Japan National Tourism Organization, 24 hours, for accidents and travel trouble.'], ['Singapore Embassy, urgent', '+81-90-5258-3252', 'Outside office hours. Office number +81-3-3586-9111, 5-12-3 Roppongi, Tokyo.']];
    return '<section class="panel" id="rd-help"><h3>If something goes wrong</h3><ul class="plain rd-help">' + L.map(function (q) { return '<li><div><b>' + q[0] + '</b><span class="small muted">' + q[2] + '</span></div>' + tel(q[1]) + '</li>'; }).join('') + '</ul><p class="small muted">Read on 22 Dec 2026 from <a href="https://www.japan.travel/en/plan/hotline/" target="_blank" rel="noopener">JNTO</a>, <a href="https://english.jaf.or.jp/call-road-service/call-jaf" target="_blank" rel="noopener">JAF</a> and the <a href="https://tokyo.mfa.gov.sg/contact-us/" target="_blank" rel="noopener">Singapore Embassy</a>. Check them again before you fly.</p></section>';
  }

  /* ---------- files to take away ---------- */
  var xml = function (s) { return String(s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); };
  function kml() {
    var mark = function (n, d, p) { return '<Placemark><name>' + xml(n) + '</name><description>' + xml(d) + '</description><Point><coordinates>' + p.lng + ',' + p.lat + ',0</coordinates></Point></Placemark>'; };
    return '<?xml version="1.0" encoding="UTF-8"?>\n<kml xmlns="http://www.opengis.net/kml/2.2"><Document><name>Northbound 2027</name>' + days().map(function (x) {
      var pl = C.dayPlan(x), h = pl.stops.filter(function (s) { return spot(s.id); }).map(function (s, i) { return mark((i + 1) + '. ' + P[s.id].name, N.fmt(x.date) + ', about ' + clock(s.arr) + '. ' + (P[s.id].ja || ''), P[s.id]); }).join('');
      var b = pl.stay && spot(pl.stay.place); if (b) h += mark('Hotel: ' + pl.stay.name, N.fmt(x.date) + ', about ' + clock(pl.eta) + '. ' + (b.address || ''), b);
      return '<Folder><name>' + xml(N.fmt(x.date)) + '</name>' + h + '</Folder>'; }).join('\n') + '</Document></kml>';
  }
  function ics() {
    var ie = function (s) { return String(s).replace(/\r\n?/g, '\n').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n'); };
    var fold = function (l) { var o = '', n = 0; Array.from(l).forEach(function (ch) { var c = ch.codePointAt(0), w = c < 128 ? 1 : c < 2048 ? 2 : c < 65536 ? 3 : 4; if (n + w > 72) { o += '\r\n '; n = 1; } o += ch; n += w; }); return o; };
    var now = new Date().toISOString().replace(/[-:]|\.\d+/g, ''), d8 = function (d) { return d.replace(/-/g, ''); };
    return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Northbound//Trip days//EN', 'CALSCALE:GREGORIAN', 'X-WR-CALNAME:Northbound 2027'].concat([].concat.apply([], days().map(function (x) {
      var pl = C.dayPlan(x); return ['BEGIN:VEVENT', 'UID:day-' + x.date + '@northbound-planner', 'DTSTAMP:' + now, 'DTSTART;VALUE=DATE:' + d8(x.date), 'DTEND;VALUE=DATE:' + d8(N.add(x.date, 1)), 'TRANSP:TRANSPARENT', 'SUMMARY:' + ie('Day ' + (x.i + 1) + ': ' + ((x.plan && x.plan.title) || x.title)), 'DESCRIPTION:' + ie(dayText(x))].concat(pl.stay ? ['LOCATION:' + ie(pl.stay.name)] : []).concat(['END:VEVENT']).map(fold); }))).concat(['END:VCALENDAR', '']).join('\r\n');
  }

  /* ---------- move the plan to another device ---------- */
  var MAIN = 'nb-japan-2027-road-v1', KEYS = [MAIN, 'northbound-split-v1', PK, 'northbound-stamps-v1'], OLD = 'northbound-before-move', MAXB = 400000;
  function bundle() { var o = { app: 'northbound', v: 1, at: new Date().toISOString(), keys: {} }; KEYS.forEach(function (k) { o.keys[k] = C.lsGet(k) || null; }); if (!o.keys[MAIN]) o.keys[MAIN] = JSON.stringify(C.state()); return JSON.stringify(o); }
  function clean(v) {
    if (typeof v === 'string') return /^(javascript|vbscript|data:(text|image|application)\/)/i.test(v.replace(/[\u0000-\u0020]/g, '').replace(/^((?:java|vb)script)(?!:).*$/i, '')) ? '' : v;
    if (Array.isArray(v)) return v.map(clean);
    if (v && typeof v === 'object') { var o = {}; Object.keys(v).forEach(function (k) { if (k !== '__proto__' && k !== 'constructor' && k !== 'prototype') o[k] = clean(v[k]); }); return o; }
    return v;
  }
  /* A part that the file does not name stays as it is here. A part named as null was empty. The file from Book, Export holds the plan alone. */
  function readBundle(t, max) {
    if (t.length > (max || MAXB)) throw new Error('big'); var o = JSON.parse(t), out = {};
    if (o && o.v === 1 && !o.app && o.choice) { var q = { app: 'northbound', v: 1, at: '', keys: {} }; q.keys[MAIN] = t; o = q; } if (!o || o.app !== 'northbound' || o.v !== 1 || !o.keys) throw new Error('not ours');
    KEYS.forEach(function (k) { if (o.keys[k] === null) out[k] = null; if (typeof o.keys[k] !== 'string') return; var v = JSON.parse(o.keys[k]); if (!v || typeof v !== 'object' || (k === 'northbound-split-v1') !== Array.isArray(v)) return; out[k] = JSON.stringify(clean(v)); });
    if (!out[MAIN] || !JSON.parse(out[MAIN]).choice) throw new Error('no plan'); return { at: String(o.at || '').slice(0, 10) || 'this file', keys: out };
  }
  /* A load replaces all three saved parts. What was here is kept first, and put back if the browser refuses a write. */
  function setAll(m) { return KEYS.every(function (k) { try { if (m[k] === undefined) return true; if (m[k] === null) localStorage.removeItem(k); else localStorage.setItem(k, m[k]); return true; } catch (e) { return false; } }); }
  function snapshot() { var m = {}; KEYS.forEach(function (k) { m[k] = C.lsGet(k) || null; }); return m; }
  function apply(m) {
    var before = snapshot(), kept = true; try { localStorage.setItem(OLD, JSON.stringify(before)); } catch (e) { kept = false; }
    if (!kept || !setAll(m)) { KEYS.forEach(function (k) { if (m[k] !== undefined) localStorage.removeItem(k); }); setAll(before); C.toast('This browser has no room to save the plan. Nothing was changed.'); return; }
    C.loaded(); location.hash = '#/start'; location.reload();
  }
  function b64(u) { var s = ''; u.forEach(function (c) { s += String.fromCharCode(c); }); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
  /* Stops reading once the text is larger than a real plan can be. */
  function pipe(bytes, S) {
    var rd = new Blob([bytes]).stream().pipeThrough(S).getReader(), parts = [], n = 0;
    return (function next() { return rd.read().then(function (r) {
      if (r.done) { var u = new Uint8Array(n), at = 0; parts.forEach(function (q) { u.set(q, at); at += q.length; }); return u; }
      n += r.value.length; if (n > MAXB * 3) { rd.cancel(); throw new Error('big'); } parts.push(r.value); return next(); }); })();
  }
  function moveLink() {
    if (!window.CompressionStream) { C.toast('This browser cannot make the link. Use the file instead.'); return; }
    var t = bundle(); if (t.length > MAXB) { C.toast('The plan is too big for a link. Use the file instead.'); return; }
    pipe(new TextEncoder().encode(t), new CompressionStream('deflate-raw')).then(function (u) { var link = C.pageUrl() + '?for=ben#/move/' + b64(u); return navigator.clipboard.writeText(link).then(function () { C.toast('Link copied. Open it on your other device. Only send it to yourself.'); }); }).catch(function () { C.toast('Copy is blocked here. Use the file instead.'); });
  }
  function moveView(h) {
    if (C.isF()) return '<h2>Move the plan</h2><p>This page is only in Ben\'s view.</p>';
    return '<h2>Move the plan to this device</h2><section class="panel"><h3>Load the plan from your link</h3><p>This replaces the route, bookings, split costs and packing ticks saved in this browser. The old ones are kept, so you can go back on the On the road page.</p><p>Only do this with a link you made yourself.</p><div class="row"><button class="btn primary" data-rd="moveok">Load it here</button><a class="btn quiet" href="#/start">Cancel</a></div></section>';
  }
  function moveOk() {
    var d = (location.hash.split('/move/')[1] || ''), bad = function () { C.toast('This link is damaged. Make a new one on the other device.'); };
    if (!/^[\w-]{20,200000}$/.test(d) || !window.DecompressionStream) { bad(); return; }
    try { var s = atob(d.replace(/-/g, '+').replace(/_/g, '/')), u = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); pipe(u, new DecompressionStream('deflate-raw')).then(function (b) { apply(readBundle(new TextDecoder().decode(b)).keys); }).catch(bad); } catch (e) { bad(); }
  }
  function takeView() {
    var F = C.isF(), h = '<section class="panel" id="rd-take"><h3>Take it with you</h3><ul class="plain rd-take">' +
      '<li><div><b>Map file</b><span class="small muted">Every stop and hotel with a known position, by day, for Google My Maps, Google Earth or Organic Maps.</span></div><button class="btn" data-rd="kml">Get the map</button></li>' +
      '<li><div><b>Calendar file</b><span class="small muted">One entry for each day, with the stops and the hotel.</span></div><button class="btn" data-rd="ics">Get the calendar</button></li>';
    if (!F) h += '<li><div><b>Your other device</b><span class="small muted">A link that carries your plan, bookings and split costs to your phone. Anyone with the link can read them, so only send it to yourself.</span></div><button class="btn" data-rd="link">Copy the link</button></li>' +
      '<li><div><b>Backup file</b><span class="small muted">Save everything you changed, or load it back.</span></div><span class="rd-two"><button class="btn" data-rd="save">Save</button><label class="btn">Load<input type="file" accept="application/json,.json" data-rd-file></label></span></li>' +
      (C.lsGet(OLD) ? '<li><div><b>Before the last load</b><span class="small muted">The plan this browser had before you loaded another one.</span></div><button class="btn" data-rd="undo">Put it back</button></li>' : '');
    return h + '</ul></section>';
  }

  /* ---------- the page ---------- */
  var SEC = [['rd-now', 'Now'], ['rd-near', 'Near me'], ['rd-say', 'Japanese'], ['rd-wx', 'Weather'], ['rd-yen', 'Yen'], ['rd-pack', 'Packing'], ['rd-help', 'Help'], ['rd-take', 'Files']];
  function view() {
    if (wxDays().length) setTimeout(wxFetch, 50);
    return '<h2>On the road</h2><nav class="rd-jump" aria-label="On this page">' + SEC.map(function (s) { return '<button class="btn small" data-rd="go" data-t="' + s[0] + '">' + s[1] + '</button>'; }).join('') + '</nav><div class="rd-grid">' + nowCard() + C.costs() + nearView() + sayView() + wxView() + yenView() + packView() + helpView() + takeView() + '</div>';
  }
  function homePanel() {
    if (dayOf(C.todayIso())) return nowCard(true);
    return '<section class="panel rd-home"><div><h3>On the road</h3><p>Places near you, Japanese to show people, weather, packing, help numbers, and map and calendar files.</p></div><a class="btn" href="#/road">Open</a></section>';
  }

  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-rd]'); if (!b) return;
    var k = b.getAttribute('data-rd'), x = dayOf(b.getAttribute('data-d')) || curDay();
    if (k === 'go') { var el = document.getElementById(b.getAttribute('data-t')); if (el) { el.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); var hd = el.querySelector('h3'); if (hd) { hd.tabIndex = -1; hd.focus({ preventScroll: true }); } } }
    else if (k === 'send') send(x);
    else if (k === 'hotel') { var st = C.dayPlan(x).stay, hp = st && P[st.place]; C.openSheet(bigCard('Show the hotel', (hp && hp.ja) || (st && st.name) || '', (hp && hp.address) || '', st ? st.name + ', night of ' + N.fmt(x.date) : '', null, st && (M.stayPhones || {})[st.name])); }
    else if (k === 'place') placeCard(b.getAttribute('data-id'));
    else if (k === 'say') { var s = SAY[+b.getAttribute('data-g')][1][+b.getAttribute('data-n')]; C.openSheet(bigCard('Show this', s[0], '', s[2].replace(/\.$/, '') + (/[?!)]$/.test(s[2]) ? '' : '.') + ' Say: ' + s[1].replace(/\.$/, '') + (/[?!]$/.test(s[1]) ? '' : '.'), s[3] ? [s[3], s[4]] : null)); }
    else if (k === 'mail') { var ml = M.say.mail.subject + '\n\n' + M.say.mail.body; if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(ml).then(function () { C.toast('Email copied. Put your name in before you send it.'); }, function () { C.toast('Could not copy. Select the text by hand.'); }); else C.toast('Could not copy. Select the text by hand.'); }
    else if (k === 'kind') { nearKind = b.getAttribute('data-k0'); C.render(); }
    else if (k === 'nearhotel') { gpsRun++; nearHotel(); C.render(); }
    else if (k === 'gps') {
      if (!navigator.geolocation) { C.toast('This browser has no position service.'); return; }
      C.toast('Looking for your position.'); var run = ++gpsRun;
      navigator.geolocation.getCurrentPosition(function (g) { if (run !== gpsRun) return; near = { lat: g.coords.latitude, lng: g.coords.longitude, name: 'you' + (g.coords.accuracy >= 1 ? ', within about ' + Math.round(g.coords.accuracy) + ' m' : '') }; C.render(); }, function () { if (run === gpsRun) C.toast('No position. Allow location for this site, or use the hotel.'); }, { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 });
    }
    else if (k === 'wx') wxFetch(true);
    else if (k === 'kml') C.download('northbound-2027.kml', kml(), 'application/vnd.google-earth.kml+xml');
    else if (k === 'ics') C.download('northbound-2027-days.ics', ics(), 'text/calendar');
    else if (k === 'save') C.download('northbound-backup-' + C.todayIso() + '.json', bundle(), 'application/json');
    else if (k === 'link') moveLink();
    else if (k === 'moveok') moveOk();
    else if (k === 'undo') { try { var old = JSON.parse(C.lsGet(OLD)); if (!old || !(MAIN in old)) throw new Error('old'); if (confirm('Put back the plan from before the last load?')) apply(old); } catch (e2) { C.toast('The old copy cannot be read.'); } }
  });
  document.addEventListener('input', function (e) {
    if (!e.target.hasAttribute || !e.target.hasAttribute('data-rd-yen')) return;
    var y = +String(e.target.value).replace(/[^\d]/g, ''), o = document.getElementById('rd-s'); if (o) o.textContent = N.sgd(y / fx());
  });
  document.addEventListener('change', function (e) {
    var t = e.target; if (!t.hasAttribute) return;
    if (t.hasAttribute('data-rd-day')) { pickDay = t.value; if (near && near.hotel) nearHotel(); C.render(); }
    else if (t.hasAttribute('data-rd-pack')) { var a = packed(), k = t.getAttribute('data-rd-pack'); if (t.checked) a[k] = 1; else delete a[k]; C.lsSet(PK, JSON.stringify(a)); var all = document.querySelectorAll('[data-rd-pack]'), n = document.querySelectorAll('[data-rd-pack]:checked').length, pr = document.querySelector('.rd-bar progress'); if (pr) pr.value = n; var pn = document.getElementById('rd-pn'); if (pn) pn.textContent = n + ' of ' + all.length + ' packed'; }
    else if (t.hasAttribute('data-rd-file') && t.files[0]) { var f = t.files[0]; if (f.size > 1500000) { C.toast('This file is too big to be a Northbound backup.'); return; } f.text().then(function (s) { var b = readBundle(s, 1500000); if (confirm('Load the backup from ' + b.at + '? It replaces the plan in this browser.')) apply(b.keys); }).catch(function () { C.toast('This is not a Northbound backup file.'); }); t.value = ''; }
  });
  return { view: view, moveView: moveView, homePanel: homePanel, placeCard: placeCard, kml: kml, ics: ics, dayText: dayText, bundle: bundle, readBundle: readBundle, SAY: SAY };
};
