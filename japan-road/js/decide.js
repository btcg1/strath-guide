/* Northbound 2027: Your choices. Every open decision in one place. Nothing counts as chosen until Ben taps it.
   app.js calls window.NBD(ctx) once. The choices use the same switches as the rest of the site. */
window.NBD = function (C) {
  'use strict';
  var N = C.N, M = C.M, P = C.P, R = C.R, esc = C.esc;
  var TABS = [['route', 'Route'], ['days', 'Days'], ['sleep', 'Hotels'], ['yr', 'YR'], ['extra', 'Extras']];
  var QS = { r1: 'Which northern route do you take?', shizuoka: 'How do you spend the days with YR?', solo: 'Where do you go after YR leaves?' };
  var PACE = { normal: ['Standard', '10 minutes extra at each stop.'], generous: ['Generous', '15 minutes extra at each stop, plus some traffic.'], extra: ['Extra safe', '25 minutes extra at each stop, plus heavy traffic.'] };
  var DRIVE = 250, REST = 30, FUEL = 20, LEAVE = ['06:00', '06:30', '07:00', '07:30'];
  var open = {}, num = {}, fillT = null;
  var S = function () { return C.state(); }, dec = function () { return S().decided || {}; };
  var short = function (id) { return P[id] ? P[id].name.replace(/\s*\(.*$/, '') : id; };
  var mins = function (t) { var p = String(t).split(':'); return +p[0] * 60 + +p[1]; };

  /* ---------- day choices ---------- */
  function idsOf(items) { return (Array.isArray(items) ? items : []).map(function (i) { return i && i.id; }).filter(function (id) { return P[id]; }).join(); }
  function editOf(s, D) { var x = C.dayOf(D), e = (s.dayEdit || {})[D]; return e && x && e.ctx === x.ctx && Array.isArray(e.items) ? e : null; }
  function madeBy(d, o, items) { var x = C.dayOf(d.d); return N.optHolds(o, x && x.plan && x.plan.places || [], idsOf(items).split(',').filter(Boolean)); }
  /* Every choice notes what it changed, so undo puts back exactly that and leaves other edits alone. */
  var STORES = ['stopStatus', 'stopDur', 'dayStart', 'dayEdit'];
  function put(s, id, st, k, v) {
    s[st] = s[st] || {}; s.decWas = s.decWas || {}; var o = s[st], had = Object.prototype.hasOwnProperty.call(o, k);
    (s.decWas[id] = Array.isArray(s.decWas[id]) ? s.decWas[id] : []).push({ s: st, k: k, had: had, was: had ? JSON.parse(JSON.stringify(o[k])) : null, set: v });
    if (v === undefined) delete o[k]; else o[k] = v;
  }
  function back(s, id, still, D) {
    var L = s.decWas && s.decWas[id]; if (!Array.isArray(L)) return false;
    L.slice().reverse().forEach(function (e) {
      if (!e || STORES.indexOf(e.s) < 0 || !/^[\w:.-]{1,120}$/.test(e.k) || e.k === '__proto__') return;
      var o = s[e.s] = s[e.s] || {};
      if (JSON.stringify(o[e.k]) !== JSON.stringify(e.set) && !(e.s === 'dayEdit' && e.set !== undefined && e.k === D && still && still(o[e.k]))) return;
      if (e.had) o[e.k] = e.was; else delete o[e.k];
    });
    delete s.decWas[id]; return true;
  }
  function backDay(s, d) { var o = d.opts.filter(function (q) { return q.id === (s.decided || {})[d.id]; })[0]; return back(s, d.id, function (e) { return !!(e && o && o.items && madeBy(d, o, e.items)); }, d.d); }
  function dayList() {
    return (M.decide || []).filter(function (d) { var x = C.dayOf(d.d), b = x && x.plan && x.plan.places || []; return x && d.need.every(function (id) { return b.indexOf(id) >= 0; }); });
  }
  function isOn(d, o) {
    var s = S(), x = C.dayOf(d.d), any = false, ok = true;
    if (o.items) return !!(x && x.edited && (idsOf(x.items) === o.items.join() || (dec()[d.id] === o.id && madeBy(d, o, x.items))));
    (o.skip || []).forEach(function (id) { any = true; if ((s.stopStatus || {})[d.d + ':' + id] !== 'skip') ok = false; });
    Object.keys(o.dur || {}).forEach(function (id) { any = true; if ((s.stopDur || {})[d.d + ':' + id] !== o.dur[id]) ok = false; });
    if (o.also) { var y = C.dayOf(o.also.d); if (!y || (y.places || []).indexOf(o.also.id) < 0) ok = false; }
    return any && ok;
  }
  /* The version the day shows now. null means the day was changed by hand. */
  function shown(d) {
    var on = d.opts.filter(function (o) { return !o.base && isOn(d, o); }), made = on.filter(function (o) { return o.items; })[0]; if (made) return made;
    var x = C.dayOf(d.d), s = S(), has = x ? idsOf(x.items).split(',') : [];
    if (x && x.edited && !(x.plan.places || []).every(function (id) { return has.indexOf(id) >= 0; })) return null;
    if (on.length) return on[0];
    return d.opts.some(function (o) { return (o.skip || []).some(function (id) { return (s.stopStatus || {})[d.d + ':' + id] === 'skip'; }); }) ? null : d.opts.filter(function (o) { return o.base; })[0];
  }
  function slotOf(id, i, n) { var t = P[id].types || []; return t.indexOf('bath') >= 0 ? 'evening' : t.indexOf('food') >= 0 ? 'lunch' : t.indexOf('cafe') >= 0 ? 'afternoon' : i < Math.ceil(n / 2) ? 'morning' : 'afternoon'; }
  function apply(s, d, o) {
    var D = d.d, x = C.dayOf(D), key = function (id) { return D + ':' + id; }, st = function (k) { return s[k] || {}; };
    s.decided = s.decided || {}; var had = backDay(s, d);
    d.opts.forEach(function (q) {
      (q.skip || []).forEach(function (id) { if (st('stopStatus')[key(id)] === 'skip') put(s, d.id, 'stopStatus', key(id), undefined); });
      Object.keys(q.dur || {}).forEach(function (id) { if (st('stopDur')[key(id)] === q.dur[id]) put(s, d.id, 'stopDur', key(id), undefined); });
      if (q.start && st('dayStart')[D] === q.start) put(s, d.id, 'dayStart', D, undefined);
    });
    if (o.items) {
      var mine = (s.custom || []).filter(function (c) { return c.date === D; }).map(function (c) { return { id: c.id, slot: 'any' }; });
      /* A stop that another choice moved to this day stays. */
      (M.decide || []).forEach(function (q) { q.opts.forEach(function (z) { if (z.also && z.also.d === D && s.decided[q.id] === z.id && o.items.indexOf(z.also.id) < 0) mine.push({ id: z.also.id, slot: 'evening' }); }); });
      put(s, d.id, 'dayEdit', D, { ctx: x.ctx, items: o.items.map(function (id, i) { return { id: id, slot: slotOf(id, i, o.items.length) }; }).concat(mine) });
    } else {
      /* Extra stops stay. A day that lost a stop of the first version goes back to that version. So does a day that still has the order of
         another option, or a synced option that came without its undo notes. Those two keep the stops he added. */
      var e = editOf(s, D), has = e ? idsOf(e.items).split(',') : [], first = x.plan.places || [];
      var kept = !!e && d.opts.some(function (q) { return q.items && q.items.length && madeBy(d, q, e.items) && (q.items.every(function (id) { return first.indexOf(id) >= 0; }) || !had && s.decided[d.id] === q.id); });
      if (e && (kept || !first.every(function (id) { return has.indexOf(id) >= 0; }))) {
        var more = !kept ? [] : e.items.filter(function (it) { return P[it.id] && first.indexOf(it.id) < 0 && !d.opts.some(function (q) { return (q.items || []).indexOf(it.id) >= 0; }); });
        put(s, d.id, 'dayEdit', D, more.length ? { ctx: x.ctx, items: first.map(function (id, i) { return { id: id, slot: slotOf(id, i, first.length) }; }).concat(more, e.items.filter(function (it) { return !P[it.id]; })) } : undefined);
      }
    }
    (o.skip || []).forEach(function (id) { put(s, d.id, 'stopStatus', key(id), 'skip'); });
    Object.keys(o.dur || {}).forEach(function (id) { put(s, d.id, 'stopDur', key(id), o.dur[id]); });
    if (o.start) put(s, d.id, 'dayStart', D, o.start);
    var y = o.also && C.dayOf(o.also.d);
    if (y) {
      var ye = editOf(s, o.also.d), yi = JSON.parse(JSON.stringify(ye ? ye.items : C.seed(y)));
      if (!yi.some(function (i) { return i.id === o.also.id; })) put(s, d.id, 'dayEdit', o.also.d, { ctx: y.ctx, items: yi.concat([{ id: o.also.id, slot: 'evening' }]) });
    }
    s.decided[d.id] = o.id;
  }
  function setEasy(on, D) {
    var K = C.easyKeys(); if (!K.length) return;
    C.commit(function (s) {
      s.decided = s.decided || {}; if (!D) back(s, 'easy');
      K.forEach(function (q) { if (D && q.d !== D) return; var is = (s.stopStatus || {})[q.k] === 'skip'; if (on && !is) put(s, 'easy', 'stopStatus', q.k, 'skip'); else if (!on && is) put(s, 'easy', 'stopStatus', q.k, undefined); });
      s.decided.easy = D ? 'mix' : on ? 'light' : 'full';
    }, D ? (on ? 'Skipped on ' : 'Kept on ') + N.fmt(D) + '.' : on ? 'Easier version is on.' : 'Your full list is on.');
  }
  function dayDone(d) { var w = dec()[d.id], n = shown(d); return !!w && (n === null || n.id === w); }

  /* ---------- hotels ---------- */
  function sleepList() {
    return C.route().stays.map(function (st) {
      var s = S(), b = st.block, h = N.stayOf(b, s) || {}, bk = (s.bookings || {})['stay:' + b], own = !!(s.customHotel && s.customHotel[b] && s.customHotel[b].name), pick = !!(s.hotel && N.hotelOk(b, s.hotel[b]));
      return { st: st, b: b, h: h, booked: !!(bk && bk.done), own: own, done: !!(bk && bk.done) || own || pick || dec()['h:' + b] === h.name };
    });
  }

  /* ---------- extra stops from Ben's own file ---------- */
  function extraList() {
    var seen = {}, added = function (r) { var x = r.date && C.dayOf(r.date); return !!x && (x.places || []).indexOf(r.id) >= 0 && (x.plan && x.plan.places || []).indexOf(r.id) < 0; };
    return C.listRows().filter(function (r) {
      if (!r.id || seen[r.id] || !(r.st === 'opt' || dec()['x:' + r.id] || added(r))) return false;
      seen[r.id] = 1; return true;
    }).map(function (r) {
      var x = C.dayOf(r.date || r.b.date), on = !!x && (x.places || []).indexOf(r.id) >= 0, w = dec()['x:' + r.id];
      return { id: r.id, d: x ? x.date : r.b.date, on: on, done: on || w === 'no' };
    });
  }
  /* A day with confirmed stops only counts the confirmed ones, so an added stop has to be confirmed there too. */
  function countIt(s, id, D) {
    var st = s.stopStatus = s.stopStatus || {};
    if (Object.keys(st).some(function (q) { return q.indexOf(D + ':') === 0 && st[q] === 'confirmed'; })) st[D + ':' + id] = 'confirmed'; else delete st[D + ':' + id];
  }
  function putExtra(s, id, D, add) {
      var x = C.dayOf(D); s.decided = s.decided || {}; s.dayEdit = s.dayEdit || {};
      if (!x) return;
      var on = (x.places || []).indexOf(id) >= 0, ed = s.dayEdit[D];
      var pl = (s.places || {})[id];
      if (!add && pl && pl.date === D) { delete pl.date; if (pl.st === 'pick') delete pl.st; if (!pl.st && !pl.note) delete s.places[id]; }
      if (add !== on && (add || ed)) {
        if (!ed || ed.ctx !== x.ctx) ed = s.dayEdit[D] = { ctx: x.ctx, items: C.seed(x) };
        if (add) {
          var cur = ed.items.filter(function (i) { return P[i.id]; }).map(function (i) { return i.id; }), at = N.bestInsertIndex(cur, id, null, null);
          var k = at < cur.length ? ed.items.findIndex(function (i) { return i.id === cur[at]; }) : ed.items.length;
          ed.items.splice(k, 0, { id: id, slot: (ed.items[Math.min(k, ed.items.length - 1)] || {}).slot || 'any' });
          countIt(s, id, D);
        } else {
          ed.items = ed.items.filter(function (i) { return i.id !== id; });
          if (idsOf(ed.items) === (x.plan && x.plan.places || []).join() && !ed.items.some(function (i) { return !P[i.id]; })) delete s.dayEdit[D];
        }
      }
      s.decided['x:' + id] = add ? 'add' : 'no';
  }
  function setExtra(id, D, add) {
    C.commit(function (s) { putExtra(s, id, D, add); }, add ? 'Added to ' + N.fmt(D) + ': ' + short(id) + '.' : 'Left out: ' + short(id) + '.');
  }

  /* ---------- YR's last day ---------- */
  function yr() { var y = S().yr || {}, l = dec()['yr-leave']; return { leave: LEAVE.indexOf(l) >= 0 ? l : '', air: y.air || '', term: y.term || '', fly: y.fly || '16:00' }; }

  /* ---------- counting ---------- */
  function groups() {
    var g = {}, y = yr();
    g.route = M.stages.filter(function (s) { return s.options.length > 1; }).map(function (s) { return { id: 'r:' + s.id, q: QS[s.id] || s.title, done: !N.chosen(S(), s.id).draft }; });
    if (C.easyKeys().length) g.route.push({ id: 'easy', q: 'How full are the car days?', done: !!dec().easy });
    g.route.push({ id: 'pace', q: 'How much spare time do you want?', done: !!dec().pace });
    g.days = dayList().map(function (d) { return { id: d.id, q: d.q, done: dayDone(d) }; });
    g.sleep = sleepList().map(function (z) { return { id: 'h:' + z.b, q: 'Where do you sleep in ' + N.name(z.b) + '?', done: z.done }; });
    g.yr = (C.yrAway() ? [] : [{ id: 'yr-leave', q: 'When does YR leave Ito on 4 June?', done: !!y.leave }]).concat([{ id: 'yr-fly', q: 'Which flight does YR take home?', done: !!(y.air && y.term) }]);
    g.extra = extraList().map(function (e) { return { id: 'x:' + e.id, q: short(e.id), done: e.done }; });
    return g;
  }
  function tally(L) { return { done: L.filter(function (q) { return q.done; }).length, n: L.length }; }
  function count(g) { g = g || groups(); return tally(TABS.reduce(function (a, t) { return t[0] === 'extra' ? a : a.concat(g[t[0]]); }, [])); }

  /* ---------- drawing ---------- */
  function pic(id) { var ph = id && R.photos[id], p = id && P[id]; return '<span class="dc-ph">' + (ph ? C.pimg(ph, { sizes: '72px', alt: '' }) : p ? window.NBSCENE.art(p) : '') + '</span>'; }
  function row(id, o) {
    return '<li class="dc-o' + (o.on ? ' on' : '') + (o.picked ? ' got' : '') + (o.ph ? '' : ' dc-np') + '">' + (o.ph ? pic(o.ph) : '') + '<div class="dc-tx">' + (o.on && !o.picked ? '<span class="dc-now">On the plan now</span>' : '') + '<b>' + esc(o.t) + '</b>' + (o.n != null ? '<span class="dc-n" data-dc-n="' + esc(o.nk) + '">' + (o.n || '\u00a0') + '</span>' : '') + (o.s ? '<small>' + esc(o.s) + '</small>' : '') + (o.more || '') + '</div>' +
      '<div class="dc-go"><button type="button" class="btn small' + (o.on && !o.picked ? ' dc-stay' : '') + '" ' + o.act + ' data-k="dc-' + esc(id) + '" aria-pressed="' + !!o.picked + '">' + (o.picked ? 'Chosen' : o.on ? 'Keep this' : 'Choose') + '<span class="vh"> ' + esc(o.t) + '</span></button></div></li>';
  }
  function card(id, q, when, done, answer, body, foot, fixed) {
    if (done && !open[id]) return '<section class="panel dc dc-done" id="dc-' + esc(id.replace(':', '-')) + '"><div><small>' + (when ? esc(when) + '. ' : '') + esc(q) + '</small><b>' + esc(answer) + '</b></div><button type="button" class="btn small" data-dc="open" data-id="' + esc(id) + '" data-k="dc-' + esc(id) + '">Change<span class="vh">: ' + esc(q) + '</span></button></section>';
    return '<section class="panel dc" id="dc-' + esc(id.replace(':', '-')) + '"><div class="dc-h">' + (when ? '<p>' + esc(when) + '</p>' : '') + '<span class="tag ' + (done ? 'inroute' : 'draft') + '">' + (done ? 'Your choice' : 'Not chosen yet') + '</span></div><h3>' + esc(q) + '</h3>' + body +
      (foot || done ? '<div class="row">' + (foot || '') + (done && !fixed ? '<button type="button" class="btn quiet small" data-dc="clear" data-id="' + esc(id) + '">Undo this choice</button>' : '') + '</div>' : '') + '</section>';
  }
  function kmTxt(q) { return q.full + ' full day' + (q.full === 1 ? '' : 's') + (q.km ? ', ' + q.km.toLocaleString('en-GB') + ' km' : ''); }
  function stageKey(sid) { return 'r|' + sid + '|' + C.key(); }
  function routeTab() {
    var h = M.stages.filter(function (s) { return s.options.length > 1; }).map(function (s) {
      var c = N.chosen(S(), s.id), done = !c.draft, D = num[stageKey(s.id)];
      return card('r:' + s.id, QS[s.id] || s.title, '', done, c.opt.short || c.opt.label, '<ul class="plain dc-l">' + s.options.filter(function (o) { return (S().status || {})[s.id + ':' + o.id] !== 'no' || o.id === c.opt.id; }).map(function (o) {
        var n = o.blocks.length, base = n + ' hotel' + (n === 1 ? '' : 's');
        return row('r:' + s.id, { t: o.short || o.label, ph: o.photo, on: c.opt.id === o.id, picked: done && c.opt.id === o.id, nk: s.id + '|' + o.id, n: base + (D && D[o.id] ? ', ' + kmTxt(D[o.id]) : ''),
          act: 'data-dc="route" data-s="' + esc(s.id) + '" data-o="' + esc(o.id) + '"', more: '<button type="button" class="link-btn" data-act="opt" data-s="' + esc(s.id) + '" data-o="' + esc(o.id) + '">What you get and give up</button>' });
      }).join('') + '</ul>', '<a class="btn quiet small" href="#/route/' + esc(s.id) + '">Compare side by side</a>');
    }).join('');
    if (C.easyKeys().length) {
      var E = C.easyData(), K = C.easyKeys(), st = S().stopStatus || {}, off = K.filter(function (q) { return st[q.k] === 'skip'; }).length, w = dec().easy, now = E.on ? 'light' : off ? 'mix' : 'full';
      h += card('easy', 'How full are the car days?', '', !!w, now === 'light' ? 'Easier version' : now === 'full' ? 'My full list' : 'Your own mix, ' + off + ' stop' + (off === 1 ? '' : 's') + ' skipped',
        '<ul class="plain dc-l">' + row('easy', { t: 'My full list', s: E.full + ' full days. Every stop from your file stays.', ph: 'hirosaki-apple-park', on: now === 'full', picked: !!w && now === 'full', act: 'data-dc="easy" data-v="0"' }) +
        row('easy', { t: 'Easier version', s: E.light + ' full day' + (E.light === 1 ? '' : 's') + '. It skips ' + E.any + ' short stops, ' + C.fmtDur(E.gain) + ' in all.', ph: 'juniko-furofushi', on: now === 'light', picked: !!w && now === 'light', act: 'data-dc="easy" data-v="1"' }) + '</ul>' +
        '<details data-optkey="dc-ez"' + (now === 'mix' ? ' open' : '') + '><summary>Or decide day by day</summary><ul class="plain dc-ez">' + E.days.map(function (x) {
          var on = x.ids.every(function (id) { return st[x.d + ':' + id] === 'skip'; }), b = function (v, t) { return '<button type="button" data-dc="ez" data-d="' + x.d + '" data-v="' + v + '" data-k="ez' + x.d + v + '" aria-pressed="' + (on === !!v) + '">' + t + '<span class="vh"> ' + esc(x.ids.map(short).join(' and ')) + '</span></button>'; };
          return '<li><span><b>' + N.fmt(x.d) + '</b><small>' + esc(x.ids.map(short).join(' and ')) + '</small></span><span class="dc-two" role="group" aria-label="' + N.fmt(x.d) + '">' + b(0, 'Keep') + b(1, 'Skip') + '</span></li>';
        }).join('') + '</ul></details>');
    }
    var pc = PACE[S().paceBuf] ? S().paceBuf : 'generous', pd = !!dec().pace;
    h += card('pace', 'How much spare time do you want?', '', pd, PACE[pc][0], '<ul class="plain dc-l">' + ['normal', 'generous', 'extra'].map(function (k) {
      return row('pace', { t: PACE[k][0], s: PACE[k][1], on: pc === k, picked: pd && pc === k, act: 'data-dc="pace" data-v="' + k + '"' });
    }).join('') + '</ul>');
    return h;
  }
  function dayKey(d, o) { return 'd|' + d.id + '|' + o.id + '|' + C.key(); }
  /* A day that ends at a new hotel says so, and warns when it is after the last check-in on the hotel page. */
  function newBed(D) { var x = C.dayOf(D), p = C.dayOf(N.add(D, -1)); return !!(x && x.night && !(p && p.night && p.night.block === x.night.block)); }
  function late(D, eta) { var x = C.dayOf(D), h = x && x.night && newBed(D) && N.stayOf(x.night.block, S()), r = h && (M.stayRules || {})[h.name]; return r && r.l && eta > r.l ? '. Last check-in is ' + C.fmtClock(r.l) : r && r.ld && eta >= r.ld - 30 ? '. With dinner, check in by ' + C.fmtClock(r.ld) : ''; }
  function clock(v, o, D) {
    if (o.clk) return o.clk;
    if (o.rough === 2) return 'Travel time not checked';
    if (!v || v.eta == null) return '\u00a0';
    if (o.rough) return 'Back by about ' + C.fmtClock(v.eta) + ', rough';
    var sun = v.sunsetMargin;
    return 'Leave ' + C.fmtClock(v.leave) + (newBed(D) ? ', hotel by ' : ', back by ') + C.fmtClock(v.eta) +
      (sun == null ? '' : sun === 0 ? '. Arrive at sunset' : '. Arrive ' + Math.abs(sun) + ' min' + (sun > 0 ? ' before' : ' after') + ' sunset') + late(D, v.eta);
  }
  function daysTab() {
    var L = dayList(); if (!L.length) return '<p>No day choices on this route.</p>';
    return L.map(function (d) {
      var done = dayDone(d), n = shown(d), foot = '<a class="btn quiet small" href="#/itinerary/days/' + d.d + '">See the day</a>';
      return card(d.id, d.q, N.fmt(d.d), done, n ? n.t : 'Changed on the day page', (n ? '' : '<p class="small">You changed this day yourself. Choosing here replaces your version.</p>') + '<ul class="plain dc-l">' + d.opts.map(function (o) {
        var v = num[dayKey(d, o)], free = o.items && !o.items.length;
        return row(d.id, { t: o.t, s: o.s, ph: o.ph, on: !!n && n.id === o.id, picked: done && !!n && n.id === o.id, nk: d.id + '|' + o.id, n: free ? null : v || o.clk || o.rough === 2 ? clock(v, o, d.d) : '', more: o.src ? '<a class="dc-src" href="' + esc(o.src[1]) + '" target="_blank" rel="noopener">' + esc(o.src[0]) + '</a>' + (o.src2 ? '<a class="dc-src" href="' + esc(o.src2[1]) + '" target="_blank" rel="noopener">' + esc(o.src2[0]) + '</a>' : '') : '', act: 'data-dc="day" data-id="' + esc(d.id) + '" data-o="' + esc(o.id) + '"' });
      }).join('') + '</ul>', foot);
    }).join('');
  }
  function sleepTab() {
    return '<p class="muted">Rates are what the research found for one person. Check them before you book.</p>' + sleepList().map(function (z) {
      var st = z.st, when = N.fmt(st.checkIn) + ', ' + st.nights + ' night' + (st.nights === 1 ? '' : 's'), id = 'h:' + z.b, sel = C.hotelSelect(z.b);
      var fixed = z.booked ? 'You ticked this hotel as booked. Untick it on the Book page before you change it.' : z.own ? 'You added this hotel yourself. Change it under Rooms.' : '';
      return card(id, N.name(z.b), when, z.done, z.h.name + (z.booked ? ', booked' : ''), '<div class="dc-hotel"><p><b>' + esc(z.h.name) + '</b>' + (z.h.rateYen ? '<span class="num">About ' + N.yen(z.h.rateYen) + ' a night</span>' : '') + '</p>' + (fixed ? '<p class="small muted">' + fixed + '</p>' : sel || '<p class="small muted">No other hotel is researched here yet.</p>') + '</div>',
        (fixed ? '<a class="btn small" href="#/book' + (z.booked ? '' : '/stays') + '" data-k="dc-' + esc(id) + '">' + (z.booked ? 'Open bookings' : 'Open rooms') + '</a>' : '<button type="button" class="btn small" data-dc="keep" data-id="' + esc(z.b) + '" data-k="dc-' + esc(id) + '">Choose this one<span class="vh"> in ' + esc(N.name(z.b)) + '</span></button>') + (z.h.place && P[z.h.place] ? '<button type="button" class="btn quiet small" data-act="place" data-id="' + esc(z.h.place) + '">See the hotel</button>' : '') + (fixed ? '' : '<a class="btn quiet small" href="#/book/stays">Add your own</a>'), !!fixed);
    }).join('');
  }
  function yrTab() {
    var y = yr(), fl = mins(y.fly), h = '';
    if (C.yrAway()) h += '<section class="panel dc"><h3>YR drives to Narita on 3 June</h3><p>On this route YR drops you in Ito and sleeps near Narita. The car is due back by 13:30 on 4 June.</p></section>';
    else h += card('yr-leave', 'When does YR leave Ito on 4 June?', 'Fri 4 June', !!y.leave, 'Leave at ' + y.leave, '<ul class="plain dc-l">' + LEAVE.map(function (t) {
      var at = mins(t) + DRIVE + REST + FUEL, gap = fl - at;
      return row('yr-leave', { t: 'Leave at ' + t, n: 'Car back at about ' + C.fmtClock(at), nk: '', s: gap > 0 ? C.fmtDur(gap) + ' between the car return and the flight.' : 'This is after the flight leaves.', ph: null, on: (y.leave || '07:00') === t, picked: y.leave === t, act: 'data-dc="yleave" data-v="' + t + '"' });
    }).join('') + '</ul><p class="small muted">197 km and about 4 h 10 min, with one 30 minute stop and 20 minutes to fill the tank. Weekday traffic is not counted. The car is due by 13:30, so 07:30 is the latest safe start.</p>');
    h += '<section class="panel dc" id="dc-yr-fly"><div class="dc-h"><p>Fri 4 June</p><span class="tag ' + (y.air && y.term ? 'inroute' : 'draft') + '">' + (y.air && y.term ? 'Filled in' : 'Not filled in yet') + '</span></div><h3>Which flight does YR take home?</h3><div class="dc-form">' +
      '<div><label class="f" for="dy-air">Airline</label><input type="text" id="dy-air" maxlength="40" autocomplete="off" data-dc-yr="air" value="' + esc(y.air) + '"></div>' +
      '<div><label class="f" for="dy-term">Terminal</label><select id="dy-term" data-dc-yr="term"><option value="">Not known yet</option>' + ['1', '2', '3'].map(function (t) { return '<option value="' + t + '"' + (y.term === t ? ' selected' : '') + '>Terminal ' + t + '</option>'; }).join('') + '</select></div>' +
      '<div><label class="f" for="dy-fly">Leaves at</label><input type="time" id="dy-fly" data-dc-yr="fly" value="' + esc(y.fly) + '"></div></div><p class="small muted">Saved in this browser only. No booking numbers here.</p><p class="small">The car shop is open from 9:00 to 18:00. Its free shuttle stops at Terminals 1 and 2. For Terminal 3, change to the free link bus at Terminal 2. <a href="https://www.2525r.com/contents/data/dnr/narita/pop_narita.html" target="_blank" rel="noopener">Shuttle page</a></p></section>';
    return h;
  }
  function extraTab() {
    var L = extraList(), cur = '', h = ''; if (!L.length) return '<p>Every stop from your file is already on the plan.</p>';
    L.sort(function (a, b) { return a.d < b.d ? -1 : a.d > b.d ? 1 : 0; });
    L.forEach(function (e) {
      if (e.d !== cur) { h += (cur ? '</ul></section>' : '') + '<section class="panel dc"><h3><a href="#/itinerary/days/' + e.d + '">' + N.fmt(e.d) + '</a><span class="dc-end" data-dc-n="e|' + e.d + '">' + (num['e|' + e.d + '|' + C.key()] || '\u00a0') + '</span></h3><ul class="plain dc-ez">'; cur = e.d; }
      var b = function (v, t, on) { return '<button type="button" data-dc="extra" data-id="' + esc(e.id) + '" data-d="' + e.d + '" data-v="' + v + '" data-k="x' + v + esc(e.id) + '" aria-pressed="' + on + '">' + t + '<span class="vh"> ' + esc(short(e.id)) + '</span></button>'; };
      h += '<li><span><button type="button" class="link-btn" data-act="place" data-id="' + esc(e.id) + '">' + esc(short(e.id)) + '</button><small data-dc-n="x|' + esc(e.id) + '|' + e.d + '|' + (e.on ? 1 : 0) + '">' + (num['x|' + e.id + '|' + C.key()] || '\u00a0') + '</small></span><span class="dc-two dc-xb" role="group" aria-label="' + esc(short(e.id)) + '">' + b(1, e.on ? 'Added' : 'Add', e.on) + b(0, 'Leave out', !e.on && dec()['x:' + e.id] === 'no') + '</span></li>';
    });
    return '<p class="muted">Your file marks these as optional. They do not count as open choices.</p>' + h + '</ul></section>';
  }
  function bar(c) { return '<div class="dc-p"><p><b>' + c.done + ' of ' + c.n + '</b> chosen</p><span class="dc-bar" aria-hidden="true"><i style="width:' + (c.n ? Math.round(c.done / c.n * 100) : 0) + '%"></i></span></div>'; }
  /* One tap for a tab he agrees with. Each choice can still be changed or undone on its own. */
  function keepBar(t, c) {
    var n = c.n - c.done; if (n < 2 || t === 'yr' || t === 'extra') return '';
    return '<section class="panel dc-keep"><p>Happy with what is shown? This marks the ' + n + ' open choices on this tab as yours. You can still change each one.</p><button type="button" class="btn" data-dc="all" data-t="' + t + '" data-k="dc-all">Keep all ' + n + ' as shown</button></section>';
  }
  function keepAll(t) {
    var n = 0;
    C.commit(function (s) {
      s.decided = s.decided || {}; s.decWas = s.decWas || {};
      var set = function (id, v) { s.decided[id] = v; s.decWas[id] = []; n++; };
      if (t === 'route') {
        M.stages.forEach(function (q) { var c = q.options.length > 1 && N.chosen(S(), q.id); if (c && c.draft) { s.choice = s.choice || {}; s.choice[q.id] = c.opt.id; n++; } });
        if (C.easyKeys().length && !dec().easy) { var K = C.easyKeys(), off = K.filter(function (q) { return (S().stopStatus || {})[q.k] === 'skip'; }).length; set('easy', C.easyData().on ? 'light' : off ? 'mix' : 'full'); }
        if (!dec().pace) { var p = PACE[S().paceBuf] ? S().paceBuf : 'generous'; s.decided.pace = p; s.decWas.pace = [{ was: S().paceBuf }]; n++; }
      } else if (t === 'days') dayList().forEach(function (d) { var o = !dayDone(d) && shown(d); if (o) set(d.id, o.id); });
      else if (t === 'sleep') sleepList().forEach(function (z) { if (!z.done && z.h.name) { s.decided['h:' + z.b] = z.h.name; n++; } });
    }, 'Kept as shown.');
  }
  /* The long tabs get a menu that goes straight to one question. */
  function jump(t, L) {
    if ((t !== 'days' && t !== 'sleep') || L.length < 6) return '';
    var left = tally(L), D = {}; dayList().forEach(function (d) { D[d.id] = N.fmt(d.d) + ': '; });
    return '<label class="dc-jump"><span>Go to a question</span><select data-dc-jump><option value="">' + (left.n - left.done) + ' of ' + left.n + ' still open</option>' + L.map(function (q) { return '<option value="' + esc(q.id) + '">' + (q.done ? '\u2713 ' : '') + esc((D[q.id] || '') + (t === 'sleep' ? N.name(q.id.slice(2)) : q.q)) + '</option>'; }).join('') + '</select></label>';
  }
  document.addEventListener('change', function (e) {
    var s = e.target; if (!s.matches || !s.matches('[data-dc-jump]') || !s.value) return;
    var el = document.getElementById('dc-' + s.value.replace(':', '-')); s.value = ''; if (!el) return;
    el.setAttribute('tabindex', '-1'); el.focus({ preventScroll: true }); el.scrollIntoView({ block: 'start' });
  });
  function view(h) {
    var g = groups(), t = TABS.some(function (q) { return q[0] === h.arg; }) ? h.arg : 'route', c = tally(g[t]), nx = TABS.filter(function (q) { return q[0] !== t && g[q[0]].some(function (z) { return !z.done; }); })[0];
    clearTimeout(fillT); fillT = setTimeout(fill, 60);
    return '<h2>Your choices</h2><p class="lede">Nothing is chosen for you. Each question marks what is on the plan now. Keep it or choose another.</p>' + (C.iosTab() ? '<p class="small">Safari on an iPhone deletes saved choices after 7 days without use. Add the site to the Home Screen and choose there.</p>' : '') + bar(count(g)) +
      '<nav class="seg dc-tabs" aria-label="Kinds of choices">' + TABS.map(function (q) { var k = tally(g[q[0]]); return '<a href="#/decide/' + q[0] + '"' + (q[0] === t ? ' aria-current="page"' : '') + '>' + q[1] + '<small>' + k.done + '/' + k.n + '</small></a>'; }).join('') + '</nav>' + jump(t, g[t]) +
      { route: routeTab, days: daysTab, sleep: sleepTab, yr: yrTab, extra: extraTab }[t]() + keepBar(t, c) +
      (c.done === c.n && nx ? '<p class="dc-next"><a class="btn primary" href="#/decide/' + nx[0] + '">Next: ' + nx[1] + '</a></p>' : '');
  }
  function panel() {
    var g = groups(), c = count(g), nx = [];
    ['route', 'days', 'yr'].forEach(function (t) { g[t].forEach(function (q) { if (!q.done && nx.length < 3) nx.push([t, q]); }); });
    return '<section class="panel dc-start"><h3>Next choices</h3>' + (nx.length ? '<ul class="plain bk-more">' + nx.map(function (z) { return '<li><a href="#/decide/' + z[0] + '"><span><b>' + esc(z[1].q) + '</b></span>' + C.icon('chev') + '</a></li>'; }).join('') + '</ul>' : '<p>The big choices are made.</p>') + '<div class="row"><a class="btn primary" href="#/decide">See every choice</a></div></section>';
  }
  /* The numbers take a moment, so they fill in one by one after the page is drawn. */
  function fill() {
    if (!/^#\/decide/.test(location.hash)) return;
    var els = [].slice.call(document.querySelectorAll('[data-dc-n]')), job = null, k = C.key();
    els.some(function (el) {
      var a = el.dataset.dcN.split('|'); if (!a[0]) return false;
      if (a[0] === 'e') { if (num['e|' + a[1] + '|' + k] == null) { job = function () { var v = C.simDay(a[1], function () {}); num['e|' + a[1] + '|' + k] = v && v.eta != null ? 'Hotel by ' + C.fmtClock(v.eta) + late(a[1], v.eta) : ''; }; return true; } el.textContent = num['e|' + a[1] + '|' + k] || '\u00a0'; return false; }
      if (a[0] === 'x') {
        var xk = 'x|' + a[1] + '|' + k, ek = 'e|' + a[2] + '|' + k;
        if (num[xk] == null) { job = function () { var on = a[3] === '1', w = C.simDay(a[2], function (s) { putExtra(s, a[1], a[2], !on); }), b = C.simDay(a[2], function (s) { if (on) countIt(s, a[1], a[2]); }), m = w && b && w.eta != null && b.eta != null ? Math.round((on ? b.eta - w.eta : w.eta - b.eta) / 5) * 5 : null; num[xk] = m == null ? '' : m > 0 ? 'About ' + C.fmtDur(m) + ' more' : 'No extra time'; }; return true; }
        el.textContent = num[xk] || '\u00a0'; return false;
      }
      if (N.STAGE[a[0]]) { var sk = stageKey(a[0]); if (!num[sk]) { job = function () { num[sk] = C.stageNums(N.STAGE[a[0]]); }; return true; } var q = num[sk][a[1]], bl = N.option(N.STAGE[a[0]], a[1]).blocks.length; if (q) el.textContent = bl + ' hotel' + (bl === 1 ? '' : 's') + ', ' + kmTxt(q); return false; }
      var d = (M.decide || []).filter(function (z) { return z.id === a[0]; })[0], o = d && d.opts.filter(function (z) { return z.id === a[1]; })[0]; if (!o) return false;
      var dk = dayKey(d, o); if (!num[dk]) { job = function () { num[dk] = C.simDay(d.d, function (s) { apply(s, d, o); }) || {}; }; return true; }
      el.textContent = clock(num[dk], o, d.d); return false;
    });
    if (job) { try { job(); } catch (e) { return; } fillT = setTimeout(fill, 16); }
  }
  function clear(id) {
    delete open[id];
    var d = (M.decide || []).filter(function (z) { return z.id === id; })[0];
    C.commit(function (s) {
      s.decided = s.decided || {};
      if (id.indexOf('r:') === 0) { var sid = id.slice(2); delete s.choice[sid]; Object.keys(s.status || {}).forEach(function (k) { if (k.indexOf(sid + ':') === 0 && s.status[k] === 'use') delete s.status[k]; }); }
      else if (id.indexOf('h:') === 0) { var b = id.slice(2); if (s.hotel) delete s.hotel[b]; }
      else if (id === 'easy') { if (!back(s, 'easy')) C.easyKeys().forEach(function (q) { if ((s.stopStatus || {})[q.k] === 'skip') delete s.stopStatus[q.k]; }); }
      else if (id === 'pace') { var pw = s.decWas && s.decWas.pace && s.decWas.pace[0]; s.paceBuf = pw && PACE[pw.was] ? pw.was : 'generous'; }
      else if (d && !backDay(s, d) && shown(d)) apply(s, d, d.opts.filter(function (o) { return o.base; })[0]);
      if (s.decWas) delete s.decWas[id];
      delete s.decided[id];
    }, 'Choice undone.');
  }
  document.addEventListener('click', function (ev) {
    var b = ev.target.closest && ev.target.closest('[data-dc]'); if (!b || C.isF()) return;
    var k = b.dataset.dc, id = b.dataset.id, v = b.dataset.v;
    if (k === 'open') { open[id] = 1; C.render(); }
    else if (k === 'clear') clear(id);
    else if (k === 'route') { delete open['r:' + b.dataset.s]; var c = N.chosen(S(), b.dataset.s); if (!c.draft && c.opt.id === b.dataset.o) C.render(); else C.use(b.dataset.s, b.dataset.o); }
    else if (k === 'easy') { delete open.easy; setEasy(v === '1'); }
    else if (k === 'ez') { open.easy = 1; setEasy(v === '1', b.dataset.d); }
    else if (k === 'pace') { delete open.pace; C.commit(function (s) { s.decWas = s.decWas || {}; if (!s.decided || !s.decided.pace) s.decWas.pace = [{ was: s.paceBuf }]; s.paceBuf = v; s.decided = s.decided || {}; s.decided.pace = v; }, 'Spare time: ' + PACE[v][0] + '.'); }
    else if (k === 'day') { var d = M.decide.filter(function (z) { return z.id === id; })[0], o = d.opts.filter(function (z) { return z.id === b.dataset.o; })[0]; delete open[id]; C.commit(function (s) { apply(s, d, o); }, 'Chosen: ' + o.t + '.'); }
    else if (k === 'keep') { delete open['h:' + id]; C.commit(function (s) { s.decided = s.decided || {}; s.decided['h:' + id] = N.stayOf(id, s).name; }, 'Hotel chosen for ' + N.name(id) + '. Book it on the Book page.'); }
    else if (k === 'yleave') { delete open['yr-leave']; C.commit(function (s) { s.decided = s.decided || {}; s.decided['yr-leave'] = v; }, 'YR leaves Ito at ' + v + '.'); }
    else if (k === 'all') keepAll(b.dataset.t);
    else if (k === 'extra') setExtra(id, b.dataset.d, v === '1');
  });
  document.addEventListener('change', function (ev) {
    var t = ev.target, k = t.getAttribute && t.getAttribute('data-dc-yr'); if (!k || C.isF()) return;
    var v = String(t.value || ''); v = k === 'air' ? v.replace(/[^\w .&-]/g, '').trim().slice(0, 40) : k === 'term' ? (/^[123]$/.test(v) ? v : '') : /^\d{2}:\d{2}$/.test(v) ? v : '16:00';
    C.commit(function (s) { s.yr = s.yr || {}; s.yr[k] = v; }, 'Saved.');
  });
  return { view: view, panel: panel, count: count, yr: yr, setEasy: setEasy };
};
