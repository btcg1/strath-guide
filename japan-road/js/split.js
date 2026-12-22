/* Northbound 2027: the cost splitter. Who paid, who shares it, and who pays whom at the end.
   app.js calls window.NBS(ctx) once. Costs stay in this browser. They never go to the sync service.
   A costs link carries the list inside the link itself, so it is only seen by people who get the link. */
window.NBS = function (C) {
  'use strict';
  var N = C.N, esc = C.esc, KEY = 'northbound-split-v1', WHO = ['Ben', 'YR', 'JZ'], LEFT = { JZ: '2027-05-31', YR: '2027-06-04' };
  var CATS = [['food', 'Food'], ['fuel', 'Fuel'], ['tolls', 'Tolls'], ['parking', 'Parking'], ['room', 'Room'], ['ferry', 'Ferry'], ['ticket', 'Tickets'], ['shop', 'Shopping'], ['other', 'Other']];
  var catName = function (k) { return (CATS.filter(function (c) { return c[0] === k; })[0] || CATS[8])[1]; };
  var F = null, openId = null, undo = null, filter = 'all', msg = '';

  /* ---------- the list ---------- */
  function okDate(d) { return /^20\d\d-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(d) ? d : ''; }
  function guess(w) { w = String(w).toLowerCase(); return /fuel|petrol|gas\b/.test(w) ? 'fuel' : /toll|etc/.test(w) ? 'tolls' : /park/.test(w) ? 'parking' : /room|hotel|inn\b/.test(w) ? 'room' : /ferry/.test(w) ? 'ferry' : /ticket|entry/.test(w) ? 'ticket' : /dinner|lunch|food|breakfast|konbini/.test(w) ? 'food' : 'other'; }
  function clean(e) {
    if (!e || typeof e !== 'object') return null;
    var yen = Math.round(+e.yen); if (!(yen > 0 && yen < 1e8) || WHO.indexOf(e.by) < 0 || !Array.isArray(e.for)) return null;
    var who = WHO.filter(function (w) { return e.for.indexOf(w) >= 0; }); if (!who.length) return null;
    var o = { id: String(e.id || '').replace(/[^a-z0-9]/gi, '').slice(0, 24) || 'x' + yen, what: String(e.what || '').slice(0, 60), yen: yen, date: okDate(e.date) || '2027-05-18', by: e.by, for: who };
    if (e.kind === 'paid') { if (who.length !== 1 || who[0] === e.by) return null; o.kind = 'paid'; }
    else o.cat = CATS.some(function (c) { return c[0] === e.cat; }) ? e.cat : guess(o.what);
    if (e.parts && typeof e.parts === 'object') {
      var p = {}, t = 0, good = true; who.forEach(function (w) { var v = +e.parts[w]; if (!(v >= 0) || v % 1) good = false; p[w] = v; t += v; });
      if (good && t === yen) { o.parts = p; o.mode = e.mode === 'shares' ? 'shares' : 'exact'; if (o.mode === 'shares' && e.w && typeof e.w === 'object') { o.w = {}; WHO.forEach(function (w) { o.w[w] = Math.max(0, Math.min(20, Math.round(+e.w[w]) || 0)); }); } }
    }
    if (e.sgd > 0 && e.sgd < 1e6) o.sgd = Math.round(e.sgd * 100) / 100;
    return o;
  }
  function load() { try { var a = JSON.parse(C.lsGet(KEY) || '[]'); return Array.isArray(a) ? a.map(clean).filter(Boolean) : []; } catch (e) { return []; } }
  function store(a, note) { undo = { list: load() }; msg = note || ''; C.lsSet(KEY, JSON.stringify(a)); }
  /* Whole yen only, so the balances always add up to zero. The odd yen goes to whoever paid. */
  function spread(yen, w, by) {
    var who = WHO.filter(function (x) { return w[x] > 0; }), W = 0, out = {}, left = yen; who.forEach(function (x) { W += w[x]; });
    who.forEach(function (x) { out[x] = Math.floor(yen * w[x] / W); left -= out[x]; });
    who.slice().sort(function (a, b) { return (b === by) - (a === by); }).forEach(function (x) { if (left > 0) { out[x]++; left--; } });
    return out;
  }
  function parts(e) { if (e.parts) return e.parts; var w = {}; e.for.forEach(function (x) { w[x] = 1; }); return spread(e.yen, w, e.by); }
  function settle(a) {
    var z = function () { return { Ben: 0, YR: 0, JZ: 0 }; }, bal = z(), paid = z(), own = z(), total = 0, cat = {};
    a.forEach(function (e) {
      var p = parts(e); bal[e.by] += e.yen; WHO.forEach(function (w) { bal[w] -= p[w] || 0; });
      if (e.kind === 'paid') return;
      total += e.yen; paid[e.by] += e.yen; WHO.forEach(function (w) { own[w] += p[w] || 0; }); cat[e.cat] = (cat[e.cat] || 0) + e.yen;
    });
    var b = Object.assign({}, bal), pay = [];
    var owe = WHO.filter(function (w) { return b[w] < 0; }).sort(function (p, q) { return b[p] - b[q]; }), get = WHO.filter(function (w) { return b[w] > 0; }).sort(function (p, q) { return b[q] - b[p]; });
    owe.forEach(function (o) { get.forEach(function (g) { var v = Math.min(-b[o], b[g]); if (v > 0) { pay.push({ from: o, to: g, yen: v }); b[o] += v; b[g] -= v; } }); });
    return { bal: bal, pay: pay, paid: paid, own: own, total: total, cat: cat };
  }
  function fx() { return +((C.state().budget || {}).fx) || 120; }
  function sg(y) { return N.sgd(y / fx()); }
  function dayWord(d) { return N.fmt(d); }

  /* ---------- the link ---------- */
  function enc(s) { return btoa(unescape(encodeURIComponent(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
  function dec(s) { return decodeURIComponent(escape(atob(s.replace(/-/g, '+').replace(/_/g, '/')))); }
  function pack(a) {
    return enc(JSON.stringify({ v: 1, d: C.todayIso(), e: a.map(function (e) {
      var m = 0; e.for.forEach(function (w) { m |= 1 << WHO.indexOf(w); });
      return [e.id, e.what, e.yen, e.date, WHO.indexOf(e.by), m, e.kind === 'paid' ? 'paid' : e.cat].concat(e.parts ? [WHO.map(function (w) { return e.parts[w] || 0; }), e.mode === 'shares' ? 1 : 0] : []);
    }) }));
  }
  /* A link can come from anyone, so every field is checked before it is shown. */
  function unpack(s) {
    try {
      if (!/^[A-Za-z0-9_-]{4,60000}$/.test(s)) return null;
      var o = JSON.parse(dec(s)); if (!o || o.v !== 1 || !Array.isArray(o.e)) return null;
      var seen = {}, list = o.e.slice(0, 500).map(function (r) {
        if (!Array.isArray(r)) return null;
        var e = { id: r[0], what: r[1], yen: r[2], date: r[3], by: WHO[r[4]], for: WHO.filter(function (w, i) { return r[5] & (1 << i); }) };
        if (r[6] === 'paid') e.kind = 'paid'; else e.cat = r[6];
        if (Array.isArray(r[7])) { e.parts = {}; WHO.forEach(function (w, i) { e.parts[w] = r[7][i]; }); e.mode = r[8] ? 'shares' : 'exact'; }
        e = clean(e); if (!e || seen[e.id]) return null; seen[e.id] = 1; return e;
      }).filter(Boolean);
      return { at: okDate(o.d), list: list };
    } catch (e) { return null; }
  }
  function link() { return C.pageUrl() + '?for=friends#/split/' + pack(load()); }
  function text() {
    var a = load(), s = settle(a);
    return 'Northbound costs so far: ' + N.yen(s.total) + '\n' + (s.pay.length ? s.pay.map(function (p) { return p.from + ' pays ' + p.to + ' ' + N.yen(p.yen) + ' (about ' + sg(p.yen) + ')'; }).join('\n') : 'All square');
  }

  /* ---------- the form ---------- */
  function here(d) { return d < '2027-05-18' ? WHO.slice() : WHO.filter(function (w) { return !LEFT[w] || d <= LEFT[w]; }); }
  function fresh() {
    var a = load().filter(function (e) { return e.kind !== 'paid'; }), l = a[a.length - 1], d = C.todayIso(), f = here(d); if (f.length < 2) f = ['Ben', 'YR'];
    return { id: null, amt: '', cur: 'JPY', cat: 'food', by: l ? l.by : 'Ben', on: f, touched: false, mode: 'equal', w: { Ben: 1, YR: 1, JZ: 1 }, ex: {}, what: '', date: d, more: false };
  }
  function num(v) { v = parseFloat(String(v).replace(/[,\s¥$]/g, '')); return v > 0 ? v : 0; }
  function yenOf() { var v = num(F.amt); return Math.round(F.cur === 'SGD' ? v * fx() : v); }
  function calc() {
    var y = yenOf(), w = {}, r = { yen: y, parts: null, err: '' };
    if (!F.on.length) { r.err = 'Pick who shares it.'; return r; }
    if (F.mode === 'exact') {
      var t = 0, k = F.cur === 'SGD' ? fx() : 1, p = {}; F.on.forEach(function (x) { p[x] = num(F.ex[x]); t += p[x]; });
      var gap = num(F.amt) - t; if (Math.abs(gap) > .004) { r.err = (gap > 0 ? money(gap) + ' still to give out' : money(-gap) + ' too much'); return r; }
      var left = y; F.on.forEach(function (x) { p[x] = Math.round(p[x] * k); left -= p[x]; }); var big = F.on.slice().sort(function (a, b) { return p[b] - p[a]; })[0]; p[big] += left; r.parts = p; return r;
    }
    F.on.forEach(function (x) { w[x] = F.mode === 'shares' ? F.w[x] : 1; });
    if (!F.on.some(function (x) { return w[x] > 0; })) { r.err = 'Give at least one share.'; return r; }
    r.parts = spread(y, w, F.by); return r;
  }
  function money(v) { return F.cur === 'SGD' ? 'S$' + v.toFixed(2) : N.yen(Math.round(v)); }
  function face(w, big) { return '<span class="sp-f sp-' + w + (big ? ' big' : '') + '" aria-hidden="true">' + w.slice(0, 2) + '</span>'; }
  function pick(k, v, on, inner) { return '<button type="button" class="sp-p" data-sp="' + k + '" data-v="' + v + '" aria-pressed="' + on + '">' + inner + '</button>'; }
  function preview() {
    var r = calc(); if (!r.yen) return '<p class="sp-each muted">Type the amount to see what each person pays.</p>';
    if (r.err) return '<p class="sp-each sp-err">' + esc(r.err) + '</p>';
    var v = F.on.map(function (w) { return r.parts[w] || 0; }), same = v.every(function (x) { return Math.abs(x - v[0]) <= 1; });
    if (F.on.length === 1 && F.on[0] === F.by) return '<p class="sp-each muted">Only ' + F.by + ' shares this, so nobody owes anything.</p>';
    return '<p class="sp-each">' + (same && F.on.length > 1 ? '<span>Each pays</span> <b class="num">' + N.yen(Math.min.apply(null, v)) + '</b> <small class="muted">about ' + sg(v[0]) + '</small>' : F.on.map(function (w, i) { return '<span class="sp-one">' + face(w) + '<b class="num">' + N.yen(v[i]) + '</b></span>'; }).join('')) + '</p>';
  }
  function addLabel() { var y = yenOf(); return (F.id ? 'Save' : 'Add') + (y ? ' ' + N.yen(y) : ''); }
  function form() {
    var room = planRoom();
    return '<form class="panel sp-form" data-sp-form><h3>' + (F.id ? 'Change this cost' : 'Add a cost') + '</h3>' +
      '<div class="sp-amt"><div class="sp-cur" role="group" aria-label="Currency">' + pick('cur', 'JPY', F.cur === 'JPY', '¥') + pick('cur', 'SGD', F.cur === 'SGD', 'S$') + '</div><input id="sp-amt" type="text" inputmode="decimal" enterkeyhint="done" autocomplete="off" aria-label="Amount" placeholder="0" value="' + esc(F.amt) + '"></div>' +
      '<p class="sp-conv small muted" id="sp-conv">' + conv() + '</p>' +
      '<div class="sp-cats" role="group" aria-label="What for">' + CATS.map(function (c) { return pick('cat', c[0], F.cat === c[0], ico(c[0]) + c[1]); }).join('') + '</div>' +
      (room ? '<p class="sp-sug"><button type="button" class="link-btn" data-sp="room">Use the planned price for ' + esc(room.name) + ', ' + N.yen(room.yen) + '</button></p>' : '') +
      '<div class="sp-two"><fieldset><legend>Who paid?</legend><div class="sp-who">' + WHO.map(function (w) { return pick('by', w, F.by === w, face(w) + '<span>' + w + '</span>'); }).join('') + '</div></fieldset>' +
      '<fieldset><legend>Who shares it?</legend><div class="sp-who">' + WHO.map(function (w) { return pick('on', w, F.on.indexOf(w) >= 0, face(w) + '<span>' + w + '</span>'); }).join('') + '</div></fieldset></div>' +
      '<div class="sp-mode" role="group" aria-label="How to split">' + [['equal', 'Equally'], ['shares', 'By shares'], ['exact', 'Exact amounts']].map(function (m) { return pick('mode', m[0], F.mode === m[0], m[1]); }).join('') + '</div>' + modeBox() +
      '<div id="sp-prev" aria-live="polite">' + preview() + '</div>' +
      '<details class="sp-more"' + (F.more || F.id ? ' open' : '') + '><summary>Note and date <span class="small muted">' + esc(dayWord(F.date)) + '</span></summary><div class="sp-two"><label class="f">Note<input id="sp-what" type="text" maxlength="60" placeholder="' + catName(F.cat) + '" value="' + esc(F.what) + '"></label><label class="f">Date<input id="sp-date" type="date" value="' + F.date + '"></label></div></details>' +
      '<div class="row sp-go"><button class="btn primary" type="submit" id="sp-add">' + addLabel() + '</button>' + (F.id ? '<button type="button" class="btn quiet" data-sp="cancel">Cancel</button>' : '') + '</div></form>';
  }
  function modeBox() {
    if (F.mode === 'shares') return '<ul class="plain sp-sh">' + F.on.map(function (w) { return '<li>' + face(w) + '<span>' + w + '</span><button type="button" class="btn" data-sp="less" data-v="' + w + '" aria-label="One share less for ' + w + '">-</button><b class="num" aria-live="polite">' + F.w[w] + '</b><button type="button" class="btn" data-sp="plus" data-v="' + w + '" aria-label="One share more for ' + w + '">+</button></li>'; }).join('') + '</ul>';
    if (F.mode === 'exact') return '<ul class="plain sp-sh">' + F.on.map(function (w) { return '<li>' + face(w) + '<label for="sp-x-' + w + '">' + w + '</label><input id="sp-x-' + w + '" data-sp-x="' + w + '" type="text" inputmode="decimal" autocomplete="off" placeholder="0" value="' + esc(F.ex[w] || '') + '"></li>'; }).join('') + '</ul>';
    return '';
  }
  function conv() { var y = yenOf(); return !y ? 'Rate: S$1 is ¥' + fx() + '. Change it in Budget.' : F.cur === 'SGD' ? N.yen(y) + ' at ¥' + fx() + ' to S$1' : 'About ' + sg(y); }
  /* The planned room for the chosen date, times the people sharing it. A planning figure, so the form says to check it. */
  function planRoom() {
    if (F.cat !== 'room' || F.id || F.amt) return null;
    var r = C.roomOn(F.date); if (!r || !r.yen) return null; var n = F.on.length; return n > 1 ? { name: r.name, yen: r.yen * n } : null;
  }
  var ICO = {
    food: 'M7 3v7a2.5 2.5 0 0 0 2.5 2.5V21M5 3v5M9 3v5M17 3c-2 1.5-2.5 4-2.5 7H17v11', fuel: 'M5 21V5a2 2 0 0 1 2-2h5a2 2 0 0 1 2 2v16M3.500 21h12M7 8h5M14 11h2a1.500 1.500 0 0 1 1.500 1.500V17a1.500 1.500 0 0 0 3 0V9l-3-3',
    tolls: 'M3 21V9l9-5 9 5v12M3 13h18M8 21v-8M16 21v-8', parking: 'M5 3h14v18H5zM10 17V7h3a3 3 0 0 1 0 6h-3', room: 'M3 19V6M3 15h18v4M21 15v-2a4 4 0 0 0-4-4h-7v6M6.500 11.500h.01', ferry: 'M4 14l8-3 8 3-2 5H6zM8 12.500V7h8v5.500M12 7V4M3 21c2 0 2-1 4.500-1s2.500 1 4.500 1 2-1 4.500-1 2.500 1 4.500 1',
    ticket: 'M3 8a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-2a2 2 0 0 0 0-4zM14 6v12', shop: 'M5 8h14l-1 13H6zM9 8V6a3 3 0 0 1 6 0v2', other: 'M6 12h.01M12 12h.01M18 12h.01', paid: 'M4 12l5 5L20 6'
  };
  function ico(k) { return '<svg class="sp-i" viewBox="0 0 24 24" aria-hidden="true"><path d="' + (ICO[k] || ICO.other) + '"/></svg>'; }

  /* ---------- the answer ---------- */
  function answer(a, s, ro) {
    var top = Math.max.apply(null, WHO.map(function (w) { return Math.abs(s.bal[w]); })) || 1;
    var h = '<section class="panel sp-ans"><h3>' + (!a.length ? 'Who owes whom' : s.pay.length ? 'To settle up' : 'All square') + '</h3>';
    if (!a.length) return ro ? h + '<p>No costs yet.</p></section>' : '<p class="sp-none">Nobody owes anything yet. Add the first cost.</p>';
    h += s.pay.length ? '<ul class="plain sp-pay">' + s.pay.map(function (p, i) { return '<li>' + face(p.from, 1) + '<svg class="sp-arr" viewBox="0 0 34 12" aria-hidden="true"><path d="M1 6h31M27 1l5 5-5 5"/></svg>' + face(p.to, 1) + '<p><span><b>' + p.from + '</b> pays <b>' + p.to + '</b></span><strong class="num">' + N.yen(p.yen) + '</strong><small class="muted">about ' + sg(p.yen) + '</small></p>' + (ro ? '' : '<button class="btn" data-sp="settled" data-v="' + i + '">Mark paid</button>') + '</li>'; }).join('') + '</ul>' : '<p>Nobody owes anything right now.</p>';
    h += '<ul class="plain sp-bars" aria-label="Balance for each person">' + WHO.map(function (w) {
      var b = s.bal[w], pc = Math.round(Math.abs(b) / top * 50);
      return '<li><span class="sp-n">' + w + '</span><span class="sp-t" aria-hidden="true"><i class="' + (b < 0 ? 'neg' : 'pos') + '" style="width:' + pc + '%"></i></span><span class="sp-b num">' + (b > 0 ? 'gets back ' + N.yen(b) : b < 0 ? 'owes ' + N.yen(-b) : 'even') + '</span></li>';
    }).join('') + '</ul>';
    return h + (ro ? '' : '<div class="row"><button class="btn" data-sp="send">Send the costs link</button><button class="btn quiet" data-sp="copy">Copy as text</button></div>') + '</section>';
  }
  function totals(a, s) {
    if (!s.total) return '';
    var ks = CATS.filter(function (c) { return s.cat[c[0]]; }).sort(function (p, q) { return s.cat[q[0]] - s.cat[p[0]]; }), mx = s.cat[ks[0][0]];
    return '<section class="panel"><h3>Where the money went</h3><p class="sp-tot"><b class="num">' + N.yen(s.total) + '</b> <span class="muted">shared so far, about ' + sg(s.total) + '</span></p><ul class="plain sp-cat">' + ks.map(function (c) { return '<li>' + ico(c[0]) + '<span>' + c[1] + '</span><span class="sp-t one" aria-hidden="true"><i style="width:' + Math.max(2, Math.round(s.cat[c[0]] / mx * 100)) + '%"></i></span><b class="num">' + N.yen(s.cat[c[0]]) + '</b></li>'; }).join('') + '</ul>' +
      '<div class="tw"><table class="t sp-tab"><thead><tr><th>Person</th><th class="num">Paid</th><th class="num">Own share</th></tr></thead><tbody>' + WHO.map(function (w) { return '<tr><td>' + w + '</td><td class="num">' + N.yen(s.paid[w]) + '</td><td class="num">' + N.yen(s.own[w]) + '</td></tr>'; }).join('') + '</tbody></table></div></section>';
  }
  function forWord(e) { return e.for.length === 3 ? 'everyone' : e.for.length === 1 && e.for[0] === e.by ? 'only ' + e.by : e.for.join(' and '); }
  function row(e, ro) {
    var p = parts(e), on = openId === e.id, paid = e.kind === 'paid';
    var title = paid ? e.by + ' paid ' + e.for[0] + ' back' : e.what || catName(e.cat);
    var h = '<li class="sp-row' + (on ? ' on' : '') + '"><button class="sp-line" data-sp="open" data-v="' + e.id + '" aria-expanded="' + on + '">' + ico(paid ? 'paid' : e.cat) + '<span><b>' + esc(title) + '</b><small class="muted">' + (paid ? 'Settled' : e.by + ' paid for ' + forWord(e)) + '</small></span><b class="num">' + N.yen(e.yen) + '</b></button>';
    if (on) h += '<div class="sp-det"><p class="small">' + (paid ? '' : e.for.map(function (w) { return w + ' ' + N.yen(p[w] || 0); }).join(', ') + '. ') + (e.sgd ? 'Entered as S$' + e.sgd.toFixed(2) + '.' : 'About ' + sg(e.yen) + '.') + '</p>' + (ro ? '' : '<div class="row">' + (paid ? '' : '<button class="btn" data-sp="edit" data-v="' + e.id + '">Change</button>') + '<button class="btn danger" data-sp="del" data-v="' + e.id + '">Delete</button></div>') + '</div>';
    return h + '</li>';
  }
  function history(a, ro) {
    if (!a.length) return '';
    var show = a.filter(function (e) { return filter === 'all' || e.by === filter || e.for.indexOf(filter) >= 0; }), by = {};
    show.forEach(function (e, i) { (by[e.date] = by[e.date] || []).push([i, e]); });
    return '<section class="panel"><h3>All costs <span class="small muted">' + a.length + '</span></h3>' + (a.length > 5 ? '<div class="sp-mode" role="group" aria-label="Show costs for">' + ['all'].concat(WHO).map(function (w) { return pick('filter', w, filter === w, w === 'all' ? 'All' : w); }).join('') + '</div>' : '') +
      Object.keys(by).sort().reverse().map(function (d) { var t = 0; by[d].forEach(function (x) { if (x[1].kind !== 'paid') t += x[1].yen; }); return '<h4 class="sp-day"><span>' + esc(dayWord(d)) + '</span><span class="num muted">' + (t ? N.yen(t) : '') + '</span></h4><ul class="plain">' + by[d].reverse().map(function (x) { return row(x[1], ro); }).join('') + '</ul>'; }).join('') +
      (ro ? '' : '<div class="row"><button class="btn quiet" data-sp="csv">Download as a spreadsheet</button></div>') + '</section>';
  }

  /* ---------- pages ---------- */
  function inner() {
    if (!F) F = fresh(); var a = load(), s = settle(a);
    return '<p class="sp-msg" role="status"' + (msg ? '' : ' hidden') + '><span>' + esc(msg) + '</span>' + (undo ? '<button class="btn small" data-sp="undo">Undo</button>' : '') + '</p>' + '<div class="sp-grid' + (a.length ? '' : ' one') + '"><div>' + answer(a, s) + form() + '</div><div>' + history(a) + totals(a, s) + '</div></div><p class="small muted">Costs stay in this browser. Move them to another phone with the backup on the On the road page. Nothing here changes the budget.</p>';
  }
  function view() { return '<div id="split">' + inner() + '</div>'; }
  function shared(data, friends) {
    var o = data && unpack(data);
    if (!o) return '<section class="panel"><h3>Shared costs</h3><p>' + (data ? 'This costs link is broken or was cut short. Ask for a new one.' : 'Ask Ben for the costs link. It opens the list here.') + '</p></section>';
    var s = settle(o.list), mine = friends ? {} : load().reduce(function (m, e) { m[e.id] = 1; return m; }, {}), add = o.list.filter(function (e) { return !mine[e.id]; });
    return '<div id="split" data-ro="' + esc(data) + '"><p class="muted">Costs shared by link' + (o.at ? ', made on ' + esc(N.fmt(o.at)) : '') + '. New costs need a new link.</p>' + (friends || !add.length ? '' : '<section class="panel quiet"><p>' + add.length + ' of these costs ' + (add.length === 1 ? 'is' : 'are') + ' not in your own list.</p><button class="btn primary" data-sp="merge">Add ' + (add.length === 1 ? 'it' : 'them') + ' to my list</button></section>') +
      '<div class="sp-grid"><div>' + answer(o.list, s, true) + totals(o.list, s) + '</div><div>' + history(o.list, true) + '</div></div></div>';
  }
  function k0(k) { return k === '#sp-amt'; }
  function paint(keep) {
    var el = document.getElementById('split'); if (!el) return; var mo = el.querySelector('.sp-more'); if (mo && F && !F.id && !k0(keep)) F.more = mo.open; var ro = el.getAttribute('data-ro'), ae = document.activeElement, k = keep || (ae && ae.getAttribute && ae.getAttribute('data-sp') ? '[data-sp="' + ae.getAttribute('data-sp') + '"]' + (ae.dataset.v ? '[data-v="' + ae.dataset.v + '"]' : '') : '');
    if (ro) { var t = document.createElement('div'); t.innerHTML = shared(ro, C.isF()); el.replaceWith(t.firstChild); el = document.getElementById('split'); } else el.innerHTML = inner();
    var f = k && el.querySelector(k); if (f) f.focus({ preventScroll: true });
  }
  function live() { var p = document.getElementById('sp-prev'), c = document.getElementById('sp-conv'), b = document.getElementById('sp-add'); if (p) p.innerHTML = preview(); if (c) c.textContent = conv(); if (b) b.textContent = addLabel(); }
  function toTop(sel) { var x = document.querySelector(sel); if (x) x.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); }
  function submit() {
    var r = calc(); if (!r.yen) { C.toast('Type the amount first.'); var i = document.getElementById('sp-amt'); if (i) i.focus(); return; } if (r.err) { C.toast(r.err); return; }
    var who = F.on.filter(function (w) { return r.parts[w] > 0; }), e = { id: F.id || 'c' + Date.now().toString(36), what: F.what.trim() || catName(F.cat), yen: r.yen, date: F.date, by: F.by, for: who, cat: F.cat };
    if (F.mode !== 'equal') { e.parts = {}; who.forEach(function (w) { e.parts[w] = r.parts[w]; }); e.mode = F.mode; if (F.mode === 'shares') e.w = Object.assign({}, F.w); }
    if (F.cur === 'SGD') e.sgd = num(F.amt);
    var a = load(), at = a.map(function (x) { return x.id; }).indexOf(F.id); if (at >= 0) a[at] = e; else a.push(e);
    store(a, (F.id ? 'Saved ' : 'Added ') + e.what + ', ' + N.yen(e.yen) + '.'); F = fresh(); F.by = e.by; F.date = e.date; paint('#sp-amt'); toTop('#split');
  }
  function edit(e) {
    F = fresh(); F.id = e.id; F.cat = e.cat; F.by = e.by; F.on = e.for.slice(); F.what = e.what === catName(e.cat) ? '' : e.what; F.date = e.date; F.touched = true;
    F.cur = e.sgd ? 'SGD' : 'JPY'; F.amt = e.sgd ? e.sgd.toFixed(2) : String(e.yen);
    if (e.parts) { F.mode = e.mode === 'shares' && e.w ? 'shares' : 'exact'; if (e.w) F.w = Object.assign({}, e.w); if (F.mode === 'exact') { F.cur = 'JPY'; F.amt = String(e.yen); e.for.forEach(function (w) { F.ex[w] = String(e.parts[w]); }); } }
  }
  function copy(t, ok) { if (navigator.clipboard) navigator.clipboard.writeText(t).then(function () { C.toast(ok); }, function () { C.toast('Could not copy.'); }); else C.toast('Could not copy.'); }
  function csv() {
    var q = function (v) { v = String(v); if (/^[=+\-@]/.test(v)) v = "'" + v; return '"' + v.replace(/"/g, '""') + '"'; };
    return '\ufeffDate,What,Type,Paid by,Yen,Ben share,YR share,JZ share\r\n' + load().sort(function (p, r) { return p.date < r.date ? -1 : 1; }).map(function (e) { var p = parts(e); return [e.date, q(e.what || 'Paid back'), e.kind === 'paid' ? 'Paid back' : catName(e.cat), e.by, e.yen, p.Ben || 0, p.YR || 0, p.JZ || 0].join(','); }).join('\r\n') + '\r\n';
  }
  document.addEventListener('click', function (ev) {
    var b = ev.target.closest && ev.target.closest('[data-sp]'); if (!b || !b.closest('#split')) return;
    var k = b.dataset.sp, v = b.dataset.v, a, e; if (!F) F = fresh();
    if (k === 'open') { openId = openId === v ? null : v; paint(); return; }
    if (k === 'filter') { filter = v; paint(); return; }
    if (k === 'merge' && !C.isF()) { var o = unpack(b.closest('#split').getAttribute('data-ro')); if (!o) return; a = load(); var ids = {}; a.forEach(function (x) { ids[x.id] = 1; }); o.list.forEach(function (x) { if (!ids[x.id]) a.push(x); }); store(a, 'Costs added from the link.'); location.hash = '#/book/split'; return; }
    if (b.closest('[data-ro]')) return;
    if (k === 'cur') F.cur = v; else if (k === 'cat') F.cat = v; else if (k === 'by') F.by = v; else if (k === 'mode') { F.mode = v; }
    else if (k === 'on') { var i = F.on.indexOf(v); if (i >= 0) F.on.splice(i, 1); else F.on = WHO.filter(function (w) { return w === v || F.on.indexOf(w) >= 0; }); F.touched = true; }
    else if (k === 'plus') F.w[v] = Math.min(20, F.w[v] + 1); else if (k === 'less') F.w[v] = Math.max(0, F.w[v] - 1);
    else if (k === 'room') { var r = planRoom(); if (r) { F.cur = 'JPY'; F.amt = String(r.yen); F.what = r.name.slice(0, 60); C.toast('This is the planning price. Change it to what you paid.'); } }
    else if (k === 'cancel') F = fresh();
    else if (k === 'undo') { if (undo) { C.lsSet(KEY, JSON.stringify(undo.list)); undo = null; msg = 'Undone.'; } }
    else if (k === 'settled') { a = load(); var p = settle(a).pay[+v]; if (!p) return; a.push({ id: 'p' + Date.now().toString(36), what: 'Paid back', yen: p.yen, date: C.todayIso(), by: p.from, for: [p.to], kind: 'paid' }); store(a, p.from + ' paid ' + p.to + ' ' + N.yen(p.yen) + '.'); }
    else if (k === 'del') { a = load(); e = a.filter(function (x) { return x.id === v; })[0]; if (!e) return; store(a.filter(function (x) { return x.id !== v; }), 'Deleted ' + (e.what || 'the cost') + '.'); openId = null; if (F.id === v) F = fresh(); paint('[data-sp="undo"]'); toTop('#split'); return; }
    else if (k === 'edit') { e = load().filter(function (x) { return x.id === v; })[0]; if (!e) return; edit(e); paint('#sp-amt'); toTop('.sp-form'); return; }
    else if (k === 'copy') { copy(text(), 'Copied.'); return; }
    else if (k === 'csv') { C.download('northbound-costs.csv', csv(), 'text/csv'); return; }
    else if (k === 'send') { var u = link(); if (navigator.share) navigator.share({ title: 'Northbound costs', text: text(), url: u }).catch(function () { /* closed */ }); else copy(text() + '\n' + u, 'Copied the total and the link.'); return; }
    paint();
  });
  document.addEventListener('input', function (ev) {
    var t = ev.target; if (!F || !t.closest || !t.closest('#split')) return;
    if (t.id === 'sp-amt') F.amt = t.value; else if (t.id === 'sp-what') F.what = t.value; else if (t.dataset.spX) F.ex[t.dataset.spX] = t.value; else return;
    live(); var sg0 = t.id === 'sp-amt' && document.querySelector('.sp-sug'); if (sg0) sg0.hidden = !!F.amt;
  });
  document.addEventListener('change', function (ev) {
    if (!F || ev.target.id !== 'sp-date') return; var d = okDate(ev.target.value); if (!d) return; F.date = d; F.more = true;
    if (!F.touched) { var h = here(d); if (h.length > 1) F.on = h; } paint('#sp-date');
  });
  document.addEventListener('submit', function (ev) { if (ev.target.hasAttribute && ev.target.hasAttribute('data-sp-form')) { ev.preventDefault(); submit(); } });
  function quick() { var a = load(), s = settle(a); return '<section class="panel sp-quick"><h3>Shared costs</h3><p>' + (s.pay.length ? s.pay.map(function (p) { return '<b>' + p.from + '</b> pays <b>' + p.to + '</b> <span class="num">' + N.yen(p.yen) + '</span>'; }).join('<br>') : a.length ? 'All square.' : 'Log what each of you pays and see who owes whom.') + '</p><a class="btn" href="#/book/split">Add a cost</a></section>'; }
  return { view: view, shared: shared, quick: quick, text: text, reset: function () { F = null; openId = null; undo = null; msg = ''; } };
};
