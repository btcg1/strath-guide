/* Northbound 2027 planner UI. Plain JS, renders from state on every change. */
(function () {
  var N = window.NB, M = N.M, R = N.R, P = N.P;
  var KEY = 'nb-japan-2027-road-v1';
  var main = document.getElementById('main'), sheet = document.getElementById('sheet'), toastEl = document.getElementById('toast');
  var state = load(), route = null, undo = [], maps = [], mapCfgs = [], sheetFn = null, pending = null, toastT = null;
  var MODE = { rail: 'Local train', shinkansen: 'Shinkansen', 'limited-express': 'Limited express', bus: 'Bus', ferry: 'Ferry', jetfoil: 'Jetfoil', walk: 'Walk', taxi: 'Taxi', shuttle: 'Shuttle', monorail: 'Monorail', metro: 'Metro', coach: 'Coach' };
  var TYPES = 'walk architecture industry rail food cafe stay festival nature museum transport viewpoint bath market weather photo boat cars'.split(' ');
  var FIT = { high: 'High fit', good: 'Good fit', detour: 'Detour', optional: 'Optional' };
  var PACE = { gentle: 'Gentle', light: 'Light', medium: 'Medium', full: 'Full' };

  /* ---------- whose view (11 Dec 2026) ----------
     Ben sees the whole trip. YR and JZ see the shared loop and Shizuoka days and their own share of the costs.
     Ben's link carries his route choices only. Notes, booking ticks and budget figures never leave his browser. */
  var SPLIT = '2027-06-04', FR = 'YR and JZ', WHOKEY = 'nb-road-who';
  var SHARE_KEYS = ['choice', 'status', 'nights', 'places', 'custom', 'dayPlan', 'karuizawa', 'hotel', 'customHotel', 'wash', 'dayEdit', 'stopStatus', 'dayStart', 'stopDur', 'paceBuf', 'dayMeals', 'stopCat', 'friendNote', 'decided'];
  var SYNC_URL = 'https://northbound-sync.btcg1.workers.dev';
  var SYNC_KEY_STORAGE = 'nb-road-sync-key', SYNC_REV_STORAGE = 'nb-road-sync-rev', SYNC_DIRTY_STORAGE = 'nb-road-sync-dirty';
  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* private mode */ } }
  function lsDel(k) { try { localStorage.removeItem(k); } catch (e) { /* private mode */ } }
  var syncState = { status: 'idle', rev: +(lsGet(SYNC_REV_STORAGE) || 0), updatedAt: '', err: '', lastPull: 0 }, syncPushT = null, syncDirty = lsGet(SYNC_DIRTY_STORAGE) === '1', syncInFlight = false, syncSeq = 0, syncConflict = null;
  function setSyncDirty(dirty) {
    syncDirty = dirty;
    if (dirty) lsSet(SYNC_DIRTY_STORAGE, '1'); else lsDel(SYNC_DIRTY_STORAGE);
  }
  function syncUrl() { return window.__NB_SYNC_URL || (location.protocol === 'file:' ? '' : SYNC_URL); }
  function getSyncKey() { return lsGet(SYNC_KEY_STORAGE) || ''; }
  function setSyncKey(v) { if (v) lsSet(SYNC_KEY_STORAGE, v); else lsDel(SYNC_KEY_STORAGE); }
  var SOLO_BLOCKS_F = { ito: 1, 'ito-base': 1, shimoda: 1, hamamatsu: 1, chichibu: 1, tomioka: 1, kiryu: 1, shima: 1, kusatsu: 1, sawara: 1, choshi: 1, kobe: 1, okayama: 1, onomichi: 1, nagasaki: 1, kumamoto: 1, kagoshima: 1, miyazaki: 1, takachiho: 1, tokyo: 1, 'tokyo-extra': 1, tsurunoyu: 1 };
  function filterFields(obj, keep) {
    var out = {};
    Object.keys(obj || {}).forEach(function (k) { if (keep(k)) out[k] = obj[k]; });
    return out;
  }
  function sharedDate(d) { return /^2027-\d\d-\d\d$/.test(d || '') && d >= M.trip.start && d < SPLIT; }
  function sharedPlace(p) {
    if (!p) return false;
    var blocks = carBlocks();
    return [p.block].concat(p.alsoBlocks || []).some(function (b) { return blocks.includes(b) && !SOLO_BLOCKS_F[b]; });
  }
  function sharePayloadForFriends() {
    var p = sharePayload();
    var stages = M.budget.car.stages, blocks = carBlocks();
    var away = yrAway(), keepDate = function (d) { return sharedDate(d) && !(away && d === '2027-06-03'); };
    var customIds = new Set(p.custom.map(function (c) { return c.id; }));
    var keepBlock = function (b) { return blocks.includes(b) && !SOLO_BLOCKS_F[b]; };
    var keepPlace = function (c, v) { return c && (c.date ? keepDate(c.date) : sharedPlace(v || c)); };
    p.choice = filterFields(p.choice, function (k) { return stages.includes(k); });
    p.status = filterFields(p.status, function (k) { return stages.includes(k.split(':')[0]); });
    ['hotel', 'customHotel', 'nights'].forEach(function (k) { p[k] = filterFields(p[k], keepBlock); });
    ['dayEdit', 'dayStart', 'dayMeals', 'stopStatus', 'stopDur', 'dayPlan', 'wash'].forEach(function (k) {
      p[k] = filterFields(p[k], function (id) { return keepDate(id.split(':')[0]); });
    });
    delete p.karuizawa;
    p.custom = p.custom.filter(function (c) { return keepPlace(c); });
    /* Friends only get the marks for the shared days, hotels and routes. */
    p.decided = filterFields(p.decided, function (k) {
      var d = /^d(\d{2})(\d{2})$/.exec(k);
      return d ? keepDate('2027-' + d[1] + '-' + d[2]) : k.indexOf('h:') === 0 ? keepBlock(k.slice(2)) : k === 'r:r1' || k === 'r:shizuoka' || k === 'yr-leave';
    });
    p.places = filterFields(p.places, function (id) {
      return P[id] && keepPlace(p.places[id], P[id]) && (!customIds.has(id) || p.custom.some(function (c) { return c.id === id; }));
    });
    p.stopCat = filterFields(p.stopCat, function (id) {
      return !!p.places[id] || p.custom.some(function (c) { return c.id === id; }) ||
        (!customIds.has(id) && !(state.places[id] || {}).date && sharedPlace(P[id]));
    });
    return p;
  }
  var WHO = (function () {
    var f = null; try { f = new URLSearchParams(location.search).get('for'); } catch (e) { /* old browser */ }
    if (f === 'friends' || f === 'ben') { try { localStorage.setItem(WHOKEY, f); } catch (e) { /* private mode */ } return f; }
    try { return localStorage.getItem(WHOKEY) || 'ben'; } catch (e) { return 'ben'; }
  })();
  function isF() { return WHO === 'friends'; }
  function STG() { var cs = (M.budget.car && M.budget.car.stages) || []; return isF() ? M.stages.filter(function (s) { return cs.indexOf(s.id) >= 0; }) : M.stages; }
  function b64e(t) { return btoa(unescape(encodeURIComponent(t))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
  function b64d(t) { t = t.replace(/-/g, '+').replace(/_/g, '/'); while (t.length % 4) t += '='; return decodeURIComponent(escape(atob(t))); }
  function pageUrl() { return location.href.split('#')[0].split('?')[0]; }
  function sharePayload() {
    var o = {};
    SHARE_KEYS.forEach(function (k) {
      if (k === 'places') {
        var pl = {};
        Object.keys(state.places || {}).forEach(function (id) {
          var v = state.places[id];
          if (!v || (!v.st && !v.date)) return;
          var c = {}; if (v.st) c.st = v.st; if (v.date) c.date = v.date;
          pl[id] = c;
        });
        o[k] = pl;
      } else if (k === 'custom') {
        o[k] = (state.custom || []).map(function (c) { var x = {}; ['id', 'name', 'type', 'block', 'date', 'addr', 'url', 'lat', 'lng'].forEach(function (f) { if (c[f] !== undefined) x[f] = c[f]; }); return x; });
      } else o[k] = state[k];
    });
    return o;
  }
  function shareLink() {
    return pageUrl() + '?for=friends&plan=' + b64e(JSON.stringify(sharePayloadForFriends())) + '#/start';
  }
  function applyCloudData(cloud, quiet) {
    if (!cloud || !cloud.data || typeof cloud.data !== 'object') return false;
    var inc = cloud.data, prevPlaces = state.places || {}, prevCustom = {};
    (state.custom || []).forEach(function (c) { if (c && c.id) prevCustom[c.id] = c; });
    var m = merge(Object.assign({}, state, inc));
    if (inc.places) {
      var mergedPlaces = {};
      Object.keys(m.places || {}).forEach(function (id) {
        var base = Object.assign({}, m.places[id]);
        if (prevPlaces[id] && prevPlaces[id].note) base.note = prevPlaces[id].note;
        mergedPlaces[id] = base;
      });
      Object.keys(prevPlaces).forEach(function (id) {
        if (!mergedPlaces[id] && prevPlaces[id] && prevPlaces[id].note) mergedPlaces[id] = { note: prevPlaces[id].note };
      });
      m.places = mergedPlaces;
    }
    if (inc.custom) {
      m.custom = (m.custom || []).map(function (c) {
        var old = c && c.id && prevCustom[c.id];
        if (!old) return c;
        var merged = Object.assign({}, c);
        if (old.note !== undefined) merged.note = old.note;
        if (old.cost !== undefined) merged.cost = old.cost;
        if (old.costStatus !== undefined) merged.costStatus = old.costStatus;
        return merged;
      });
    }
    SHARE_KEYS.forEach(function (k) { if (inc[k] !== undefined) state[k] = m[k]; });
    save();
    syncState.rev = cloud.rev || 0;
    syncState.updatedAt = cloud.updatedAt || '';
    syncState.status = 'synced';
    syncState.err = '';
    lsSet(SYNC_REV_STORAGE, String(syncState.rev));
    if (!quiet) toast('Loaded latest cloud plan.');
    return true;
  }
  function refreshSyncPills() {
    document.querySelectorAll('.sync-pill').forEach(function (el) {
      var tmp = document.createElement('div');
      tmp.innerHTML = syncBadgeHtml();
      if (tmp.firstChild) el.replaceWith(tmp.firstChild);
    });
  }
  function pullCloud(force) {
    var u = syncUrl();
    if (!u || typeof fetch !== 'function') return Promise.resolve(false);
    if (syncInFlight || (!isF() && syncConflict && !force)) return Promise.resolve(false);
    if (syncDirty && !force) return isF() ? Promise.resolve(false) : pushCloud(false, false);
    var reqSeq = syncSeq, key = getSyncKey();
    var endpoint = u + '/plan' + (isF() ? '?scope=friends' : '');
    return fetch(endpoint, { cache: 'no-store' }).then(function (res) {
      if (!res.ok) throw new Error('HTTP ' + res.status);
      return res.json();
    }).then(function (cloud) {
      if (reqSeq !== syncSeq || key !== getSyncKey() || syncDirty && !force || syncInFlight || (cloud && (cloud.rev || 0) < syncState.rev)) return false;
      syncState.lastPull = Date.now();
      syncState.updatedAt = (cloud && cloud.updatedAt) || syncState.updatedAt;
      syncState.err = '';
      if (cloud && cloud.data && ((cloud.rev || 0) > syncState.rev || (force && (cloud.rev || 0) > 0))) {
        return useCloudPlan(cloud, !force);
      }
      syncState.status = (getSyncKey() || isF()) ? 'synced' : 'local';
      refreshSyncPills();
      return false;
    }).catch(function () {
      if (key !== getSyncKey()) return false;
      syncState.status = 'offline';
      syncState.err = 'Offline. Changes stay in this browser.';
      refreshSyncPills();
      return false;
    });
  }
  function useCloudPlan(cloud, quiet) {
    if (!applyCloudData(cloud, quiet)) return false;
    clearTimeout(syncPushT);
    syncSeq++;
    syncConflict = null;
    setSyncDirty(false);
    render();
    return true;
  }
  function pushCloud(manual, keepalive, forceOverwrite) {
    var u = syncUrl(), key = getSyncKey();
    if (isF() || !u || typeof fetch !== 'function') return Promise.resolve(false);
    if (!key) { syncState.status = 'local'; refreshSyncPills(); return Promise.resolve(false); }
    if (syncInFlight) return syncInFlight.then(function () {
      if (getSyncKey() !== key || !(forceOverwrite || keepalive && syncDirty && !syncConflict)) return false;
      return pushCloud(manual, keepalive, forceOverwrite);
    });
    if (syncConflict && !forceOverwrite) {
      syncState.status = 'conflict';
      if (manual) { render(); toast('Two copies differ. Choose which one to keep.'); } else refreshSyncPills();
      return Promise.resolve(false);
    }
    var reqSeq = syncSeq;
    syncState.status = 'syncing';
    syncState.err = '';
    refreshSyncPills();
    var bodyObj = { data: sharePayload(), baseRev: syncState.rev };
    if (forceOverwrite) bodyObj.force = true;
    syncInFlight = fetch(u + '/plan', {
      method: 'PUT',
      keepalive: !!keepalive,
      headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + key },
      body: JSON.stringify(bodyObj)
    }).then(function (res) {
      if (key !== getSyncKey()) return false;
      if (res.status === 401) {
        syncState.status = 'auth';
        syncState.err = 'Sync key was rejected. Check your key.';
        render();
        toast('Wrong sync key. Nothing saved online.');
        return false;
      }
      if (res.status === 409) {
        return res.json().then(function (out) {
          if (key !== getSyncKey()) return false;
          syncState.status = 'conflict';
          syncConflict = out;
          syncState.err = 'Newer cloud plan found (rev ' + (out && out.rev || '?') + '). Choose which copy to keep.';
          render();
          if (manual) toast('Sync conflict: newer cloud plan found.');
          return false;
        });
      }
      if (!res.ok) throw new Error('HTTP ' + res.status);
      return res.json().then(function (out) {
        if (key !== getSyncKey()) return false;
        syncConflict = null;
        syncState.rev = out.rev || syncState.rev;
        syncState.updatedAt = out.updatedAt || new Date().toISOString();
        lsSet(SYNC_REV_STORAGE, String(syncState.rev));
        if (reqSeq === syncSeq) {
          setSyncDirty(false);
          syncState.status = 'synced';
          syncState.err = '';
          refreshSyncPills();
          if (manual) { render(); toast('Synced online.'); }
        } else refreshSyncPills();
        return true;
      });
    }).catch(function () {
      if (key !== getSyncKey()) return false;
      syncState.status = 'offline';
      syncState.err = 'Offline. Saved in this browser.';
      refreshSyncPills();
      if (manual) toast('Offline right now. Saved in this browser.');
      return false;
    }).then(function (ok) {
      syncInFlight = false;
      if (ok && syncDirty && reqSeq !== syncSeq) {
        clearTimeout(syncPushT);
        syncPushT = setTimeout(function () { if (syncDirty) pushCloud(false, false); }, 450);
      }
      return ok;
    });
    return syncInFlight;
  }
  function scheduleCloudPush() {
    if (isF()) return;
    setSyncDirty(true);
    syncSeq++;
    if (!syncUrl() || !getSyncKey()) return;
    clearTimeout(syncPushT);
    syncPushT = setTimeout(function () { pushCloud(false, false); }, 450);
  }
  function flushCloudPush() {
    if (isF() || !syncUrl() || !getSyncKey()) return;
    if (!syncDirty || syncConflict) return;
    clearTimeout(syncPushT);
    syncPushT = null;
    pushCloud(false, true);
  }
  function syncBadgeHtml() {
    if (!syncUrl()) return '';
    var tip = syncState.updatedAt ? ' title="Last synced: ' + esc(syncState.updatedAt.slice(0, 16).replace('T', ' ')) + ' UTC (rev ' + syncState.rev + ')"' : '';
    if (isF()) {
      if (syncState.status === 'synced' && syncState.rev > 0) return '<span class="sync-pill is-synced" role="status"' + tip + '>Live synced</span>';
      if (syncState.status === 'offline') return '<span class="sync-pill is-offline" role="status">Offline</span>';
      return '';
    }
    var key = getSyncKey();
    if (!key) return '<a class="sync-pill is-local" href="#/start">Local only</a>';
    if (syncState.status === 'conflict') return '<a class="sync-pill is-auth" href="#/start" role="status">Sync conflict</a>';
    if (syncState.status === 'syncing') return '<span class="sync-pill is-syncing" role="status">Syncing...</span>';
    if (syncState.status === 'auth') return '<a class="sync-pill is-auth" href="#/start" role="status">Wrong sync key</a>';
    if (syncState.status === 'offline') return '<span class="sync-pill is-offline" role="status">Offline</span>';
    return '<span class="sync-pill is-synced" role="status"' + tip + '>Synced online</span>';
  }
  var planNote = (function () {
    var q = null; try { q = new URLSearchParams(location.search).get('plan'); } catch (e) { return ''; }
    if (!q) return '';
    try { var o = JSON.parse(b64d(q)), m = merge(Object.assign({}, state, o)); SHARE_KEYS.forEach(function (k) { if (o[k] !== undefined) state[k] = m[k]; }); save(); }
    catch (e) { return 'This link did not load. Ask Ben for a new one.'; }
    try { history.replaceState(null, '', pageUrl() + '?for=' + WHO + location.hash); } catch (e) { /* file:// */ }
    return 'Ben\'s latest plan is loaded.';
  })();
  /* YR sleeps in Ito on 3 June when the route has a twin there. On the other routes YR drives to Narita that evening. */
  function yrAway(r) { return ((r || route).days || []).some(function (x) { return x.date === '2027-06-03' && !(x.night && x.night.block === 'ito-twin'); }); }
  function friendRoute(r) {
    var away = yrAway(r);
    var days = r.days.filter(function (x) { return x.date < SPLIT; }).map(function (x) {
      if (x.date !== '2027-06-03' || !away) return x;
      var dropHatoya = function (a) { return (a || []).filter(function (id) { return id !== 'ito-hatoya'; }); };
      var pl = Object.assign({}, x.plan || {}, {
        title: 'Mishima, Nirayama and drive towards Narita',
        places: dropHatoya(x.plan && x.plan.places),
        note: 'Drive from Mishima via Nirayama furnaces to Ito, drop Ben at Ito Station Hotel, then YR drives towards Narita (197 km, about 4 h 10 min, ETC toll ¥5,480) to return the car by 13:30 on 4 June and fly at 16:00. Airline and terminal unverified.'
      });
      return Object.assign({}, x, { night: null, places: dropHatoya(x.places), plan: pl });
    });
    var L = r.laundry, ln = L.nights.filter(function (n) { return n.date < SPLIT; }), lw = L.washes.filter(function (w) { return w.date < SPLIT; }), lg = L.gaps.filter(function (g) { return g.from < SPLIT; }).map(function (g) { return g.to <= SPLIT ? g : Object.assign({}, g, { to: SPLIT, days: N.diff(g.from, SPLIT) }); });
    var laundry = Object.assign({}, L, { nights: ln, washes: lw, gaps: lg, longest: lg.reduce(function (a, g) { return Math.max(a, g.days); }, 0), coinCount: lw.filter(function (w) { return w.f === 'coin'; }).length });
    return Object.assign({}, r, { days: days, stays: r.stays.filter(function (s) { return s.checkIn < SPLIT && s.block !== 'ito' && s.block !== 'ito-base'; }), conflicts: r.conflicts.filter(function (c) { return c.kind === 'port'; }), laundry: laundry });
  }
  function frText(t) { return t; }
  var FKEEP = ['car', 'fuel', 'tolls', 'parking', 'transfers', 'outings', 'local', 'meals', 'fees', 'fujiq', 'ikawa', 'laundry'];
  function jzYen() { var y = 0; N.budgetByDay(route, state).rows.forEach(function (x) { if (x.date < '2027-05-31') y += x.yen; }); return y; }
  function yrNaritaRoom() {
    var yn = (state.bookings && state.bookings.yrnarita) || {}, p = yn.price, hasP = p != null && p !== '' && !isNaN(+p) && +p >= 0;
    return {
      yen: hasP ? +p : 7450,
      hasPrice: hasP,
      done: !!yn.done,
      status: hasP ? 'booked' : yn.done ? 'quoted' : 'estimate'
    };
  }
  function fBudget() {
    var B = N.budget(route, state, { days: route.days.length }), lines = B.lines.filter(function (l) { return l.yen !== 0 && (/^room:/.test(l.id) || FKEEP.indexOf(l.id) >= 0); }), y = 0, unk = [];
    /* YR sleeps near Narita on 3 June, after the Ito drop. Not in the route, so added here. */
    if (yrAway()) {
      var yr = yrNaritaRoom();
      lines.push({ id: 'yr-narita', label: 'Room near Narita for YR, 3 June, 1 night', yen: yr.yen, status: yr.status, note: yr.hasPrice ? 'Your paid room price from Bookings.' : yr.done ? 'Marked booked in Bookings (estimate 7,450 yen shown until price is entered).' : 'Rakuten, 13 Dec 2026: Toyoko Inn Narita Airport Honkan, twin for one, 7,450 yen. Not booked. Only YR pays this, JZ does not.', group: 'Rooms' });
    }
    lines.forEach(function (l) { if (l.yen == null) unk.push(l.label); else y += l.yen; });
    return { lines: lines, yen: y, fx: B.fx, unknown: unk };
  }
  var BOOKSPLIT = 'Each of you books your own flights. Ben has not yet said who books the rest: the rooms, car, ferries, tours and trains. Ask Ben before you book any of them, so nothing is booked twice.';
  function myBookings() {
    var bk = N.bookings(route, state);
    if (isF() && yrAway()) { var yn = state.bookings.yrnarita || {}; bk = bk.concat([{ id: 'yrnarita', kind: 'Room', title: 'Room near Narita for YR', when: N.fmt('2027-06-03') + ' for 1 night', note: 'Only YR needs this. Rakuten, 13 Dec 2026: Toyoko Inn Narita Airport Honkan 7,450 yen, Hotel R9 The Yard Narita Airport West 7,700 yen. Not booked.', status: 'estimate', done: !!yn.done, price: yn.price, memo: yn.memo || '' }]); }
    return isF() ? bk.filter(function (b) { return /^(stay:|car$|ferry:|tatakokan$|kiyotsu$|ikawa$|fujiq$|melon$|tokiwa$|yrnarita$)/.test(b.id) && (!/^stay:/.test(b.id) || !SOLO_BLOCKS_F[b.id.slice(5)]); }) : bk;
  }
  function fStart() {
    var F = fBudget(), days = route.days, bk = myBookings(), todo = bk.filter(function (b) { return !b.done; }), html = '';
    html += '<section class="panel start-hero"><p class="eyebrow">18 May to 3 June 2027</p><h2>Hi YR and JZ</h2>' + tripSign() +
      '<p class="lede">You all drive the northern loop together. JZ takes the Chuo Highway Bus from Kofu to Shinjuku on Mon 31 May. ' + (yrAway() ? 'YR drives on with Ben to Ito on Thu 3 June, then sleeps near Narita.' : 'YR drives on with Ben and sleeps in Ito on Thu 3 June.') + ' YR flies home from Narita on Fri 4 June.</p>' +
      '<p class="stats"><span><b>' + days.length + '</b> days</span><span><b>13</b> shared loop nights</span><span><b>' + (yrAway() ? 3 : 4) + '</b> nights for Ben and YR</span></p>' +
      (state.friendNote ? '<blockquote class="fnote"><p>' + esc(state.friendNote) + '</p><footer>Ben</footer></blockquote>' : '') +
      '<div class="meter"><div class="meter-top"><span>YR planning share through 3 June, flights not included</span><b>' + N.yen(F.yen) + '</b></div><p class="small muted">About ' + N.sgd(F.yen / F.fx) + '. JZ leaves from Kofu on 31 May (bus ~¥2,300 separate). JZ\'s loop share through 30 May is about ' + N.yen(jzYen()) + '.</p></div>' +
      '<div class="row"><a class="btn primary" href="#/itinerary/days/' + days[0].date + '">Open day 1</a><a class="btn quiet" href="#/book/budget">How your share is worked out</a> ' + syncBadgeHtml() + '</div></section>';
    var groups = [], cur = null;
    days.forEach(function (x) {
      var sy = x.night && route.stays.filter(function (y) { return y.block === x.night.block; })[0], sg = sy ? sy.stage : (cur ? cur.sg : null);
      if (!cur || cur.sg !== sg) { cur = { sg: sg, items: [] }; groups.push(cur); }
      cur.items.push('<li><a href="#/itinerary/days/' + x.date + '"><span class="gd">' + N.fmt(x.date) + '</span><span class="gt">' + esc(x.plan.short || x.plan.title) + (x.date >= '2027-05-31' ? ' (YR & Ben, Kofu south)' : '') + '</span><span class="gn">' + (x.night ? esc(N.name(x.night.block)) : '') + '</span></a></li>');
    });
    html += TL().view();
    html += RD().homePanel();
    html += '<section class="panel"><h3>The plan at a glance</h3>' + groups.map(function (g) { return '<h4 class="gh">' + esc(N.STAGE[g.sg] ? N.STAGE[g.sg].title : '') + '</h4><ol class="glance">' + g.items.join('') + '</ol>'; }).join('') + '</section>';
    var a = days[0], at = a && a.transfer;
    html += '<section class="panel"><h3>Day 1: meet at Narita</h3><p>Ben lands at Terminal 1 at ' + esc(M.trip.out.arr || '') + '. Be at Terminal 1 before ' + (a ? fmtClock(dayClock(a).leave) : '12:25') + ' on Tue 18 May. That is when all three leave for the car, which is ready at 13:30. ' + esc(at && at.estNote ? at.estNote : '') + '</p><p>Your own flights are not on this page. Tell Ben when you land.</p></section>' +
      '<section class="panel"><h3>When you leave</h3><ul class="plain also"><li><b>JZ:</b> bus from Kofu to Shinjuku on Mon 31 May. It takes about 2 h.</li><li><b>YR:</b> the car goes back at Narita at 13:30 on Fri 4 June. The plan is a flight at about 16:00.</li></ul></section>';
    html += '<section class="panel"><h3>What to book</h3>' + (todo.length ? '<ul class="plain next-bk">' + todo.slice(0, 4).map(function (b) { return '<li><span class="tag">' + esc(b.kind) + '</span> <b>' + esc(b.title) + '</b><br><span class="small muted">' + esc(b.when) + '</span></li>'; }).join('') + '</ul>' : '<p>All booked.</p>') +
      '<div class="row"><a class="btn primary" href="#/book">All bookings</a><a class="btn quiet" href="#/dates">Important dates</a><a class="btn quiet" href="#/book/stays">Where you sleep</a><a class="btn quiet" href="#/book/tickets">Cheaper tickets</a></div></section>';
    html += '<section class="panel"><h3>Good to know</h3><ul class="plain also"><li>' + (syncUrl() ? 'This page pulls Ben\'s live plan automatically when opened. Reload or switch back to see the latest updates.' : 'This page shows Ben\'s plan from a shared link. Ask Ben for a new link when the route changes.') + '</li><li>Ticks, prices and notes you type stay on this phone only.</li><li><a href="#/discover">Explore places</a>: every sight, meal and bath on the way.</li></ul></section>';
    html += X().offlinePanel();
    return '<h2 class="vh">YR and JZ\'s plan</h2>' + html;
  }
  /* A long note of a budget line stays folded, a short one shows. */
  function costNote(n) { return !n ? '' : n.length > 90 ? '<details class="cn"><summary>Note</summary><span class="small muted">' + esc(n) + '</span></details>' : '<br><span class="small muted">' + esc(n) + '</span>'; }
  function fBudgetView() {
    var F = fBudget(), groups = {};
    F.lines.forEach(function (l) { (groups[l.group] = groups[l.group] || []).push(l); });
    var h = '<section class="panel"><h3>YR planning share</h3><p class="tot">' + N.yen(F.yen) + '</p><p class="small">About ' + N.sgd(F.yen / F.fx) + ' at ¥' + F.fx + ' to S$1. JZ shares the loop through 30 May (and pays the ¥2,300 highway bus from Kofu to Shinjuku on 31 May alone). Shizuoka costs (31 May to 3 June) are split 2 ways for Ben and YR.</p><p class="small"><b>JZ, loop only (18 to 30 May): about ' + N.yen(jzYen()) + ' (S$' + Math.round(jzYen() / F.fx).toLocaleString('en-US') + ').</b> Plus about ¥2,300 for the bus from Kofu to Shinjuku on 31 May.</p><p class="small muted">Flights, travel insurance, mobile data, shopping, car parks with no checked fee, and the fuel and tolls of the 4 June drive to Narita are outside this figure.</p>' +
      (F.unknown.length ? '<p class="flag warn small">Unknown and left out: ' + esc(F.unknown.join(', ')) + '.</p>' : '') + '</section>';
    h += '<section class="panel"><h3>The lines</h3><div class="cost-groups">' +
      Object.keys(groups).map(function (g) { var gl = groups[g]; return '<details class="cost-group" data-optkey="bud:f:' + esc(g) + '"><summary><b>' + esc(g) + '</b><span class="small muted">' + gl.length + ' line' + (gl.length === 1 ? '' : 's') + '</span><b class="cg-sum">' + N.yen(gl.reduce(function (a, l) { return a + (l.yen || 0); }, 0)) + '</b></summary><table class="tbl share-t"><thead><tr><th scope="col">Item</th><th scope="col" class="num">Yen</th><th scope="col">Status</th></tr></thead><tbody>' + gl.map(function (l) { return '<tr><td>' + esc(l.label) + costNote(l.note) + '</td><td class="num">' + N.yen(l.yen) + '</td><td>' + st(l.status) + '</td></tr>'; }).join('') + '</tbody></table></details>'; }).join('') +
      '</div><p class="share-sum"><b>Your share</b><b>' + N.yen(F.yen) + '</b></p></section>';
    var D = N.budgetByDay(route, state), yrDay = yrNaritaRoom();
    if (yrAway()) D.rows.forEach(function (x) { if (x.date === '2027-06-03') { x.parts.room += yrDay.yen; x.yen += yrDay.yen; } });
    h += '<section class="panel"><h3>By day</h3><div class="cmp-wrap" tabindex="0" role="region" aria-label="Your budget by day"><table class="tbl"><thead><tr><th scope="col">Date</th><th scope="col" class="num">Day</th><th scope="col" class="num">Room</th><th scope="col" class="num">Travel</th><th scope="col" class="num">Food</th><th scope="col" class="num">Fees</th></tr></thead><tbody>' +
      D.rows.map(function (x) { return '<tr><th scope="row"><a href="#/itinerary/days/' + x.date + '">' + N.fmt(x.date) + '</a></th><td class="num"><b>' + N.yen(x.yen) + '</b></td><td class="num">' + N.yen(x.parts.room) + '</td><td class="num">' + N.yen(x.parts.travel) + '</td><td class="num">' + N.yen(x.parts.food) + '</td><td class="num">' + N.yen(x.parts.fees) + '</td></tr>'; }).join('') +
      '</tbody></table></div><p class="small muted">The per-day travel column includes the paid car share on 18 May, and estimated tolls and fuel on driving days.</p></section>';
    return h;
  }

  /* Cheaper tickets and road savings (13 Dec 2026). Only figures checked on the cited page. who: all, ben or friends. */
  var PRESS = 'https://www.jreast.co.jp/press/2026/20260807_ho02.pdf';
  var TIPS = [
    { who: 'all', when: 'Weekend drives (22, 23, 29, 30 May)', t: 'Ask Nico Nico for an ETC card', b: 'Rural expressways have given ordinary cars with ETC 30 percent off at weekends. The rule for May 2027 could not be confirmed, so the budget does not count on it. From 4 February 2027 the late-night discount comes back as mileage points, which a rental card does not collect for you.', s: 'Maybe 30 percent of a weekend toll', src: 'https://www.e-nexco.co.jp/pressroom/head_office/2026/1204/00016904.html', sn: 'NEXCO East, 4 Dec 2026', st: 'dated', chk: '24 Dec 2026' },
    { who: 'all', when: 'The Sado crossings', t: 'Sado ferries: join the Sadomaru Club before you book', b: 'The club is free and has its own ferry fare for people who sleep on Sado. A normal booking cannot be changed to it later. From April to June 2026 a car of 4 to 5 m was ¥15,180 and each adult ¥3,130, so ¥24,570 each way for the three of you. The normal fares read for October to December 2026 come to ¥29,620 and ¥31,720. You book in the club app, from two months until three days before you sail.', s: 'About ¥12,000 for both crossings, if the 2027 fares are close to these', src: 'https://sadomaru.sado-dmo.com/files/sadomaru_2026_0605.pdf', sn: 'Sadomaru Club rules, June 2026', st: 'dated', chk: '24 Dec 2026' },
    { who: 'all', when: 'Every driving day', t: 'Michi-no-Eki roadside stations and Toyoko Inn Club', b: 'Michi-no-Eki roadside stations offer free rest parking and affordable local lunches (avoiding pricey tourist traps). For hotel stays on the road and solo legs, compare the Toyoko Inn price with Booking.com before you book. The Toyoko Inn Club gives 5 percent off your own room, costs ¥1,500 to join and gives a free night after ten.', s: 'Free parking and local-price meals', src: 'https://www.michi-no-eki.jp/', sn: 'Michi-no-Eki official portal', st: 'official-latest' },
    { who: 'all', when: 'Every long train', t: 'Book a month ahead', b: 'Shinkansen seats go on sale one month before the train at 10:00 JST. Eki-net also takes requests from 14:00 one week before that and books them when sales open, without a promise of a seat.', s: 'Better seats, and the sale fares when they run', src: PRESS, sn: 'JR East press release, 7 Aug 2026', st: 'official-latest' },
    { who: 'ben', when: 'Solo Shinkansen days', t: 'Tokaido Shinkansen: no paper pickup from April 2027', b: 'Smart EX stops paper ticket pickup on 31 Mar 2027. From 1 Apr 2027 you board with a QR ticket or an IC card.', s: 'No saving. Avoids a problem at the gate', src: 'https://smart-ex.jp/en/topics/detail/?id=897', sn: 'Smart EX notice', st: 'official-latest' },
    { who: 'ben', when: 'Tokyo days (12 to 17 June)', t: 'Tokyo Subway Ticket', b: '¥1,000 for 24 hours, ¥1,500 for 48 hours and ¥2,000 for 72 hours on all Tokyo Metro and Toei subway lines. JR lines are not included.', s: 'Worth it on days with 4 or more subway rides (judgement)', src: 'https://www.tokyometro.jp/en/ticket/travel/index.html', sn: 'Tokyo Metro: Tokyo Subway Ticket', st: 'official-latest' }
  ];
  function ticketsView() {
    var list = TIPS.filter(function (x) { return isF() ? x.who !== 'ben' : true; }), h = '';
    h += '<section class="panel"><h3>Cheaper tickets</h3><p class="small">' + (isF() ? 'Ways to pay less on your trains and the ferries. ' : 'Ways to pay less on trains, buses and ferries, checked on 11 and 24 Dec 2026. ') + 'Each card says when it applies and what it saves.</p></section>';
    if (!isF()) { var B = N.budget(route, state); h += !B.pass.ten.yen && route.days.some(function (x) { return x.night && x.night.block === 'kagoshima'; }) ? '<section class="panel tip"><p class="eyebrow">Whole trip</p><h4>' + (B.south && B.south.save > 0 ? 'Only one rail pass pays, in Kyushu' : 'You need no rail pass on this route') + '</h4><p>You go north by car and fly to Kyushu, so a JR East pass has nothing to cover.</p>' + (B.south ? '<p>From ' + N.fmt(B.south.from) + ' the trains to Kagoshima (' + N.yen(B.south.rail) + ') and Ibusuki (about ' + N.yen(B.south.out) + ') cost about ' + N.yen(B.south.rail + B.south.out) + '. The 3-day Southern Kyushu pass is ' + N.yen(B.south.yen) + ' and covers reserved seats. It is for visitors with a temporary visitor stamp.</p><p>JR says the price in its online shop differs. Compare it there before you buy.</p><p class="small"><b>Saves:</b> ' + (B.south.save > 0 ? 'about ' + N.yen(B.south.save) + ' at the station price.' : 'nothing. Buy single tickets.') + '</p>' : '') + '<p class="small muted"><a href="https://www.jrkyushu.co.jp/english/railpass/railpass.html" target="_blank" rel="noopener">JR Kyushu, pass prices</a> Checked 1 Jan 2027.</p></section>' : '<section class="panel tip"><p class="eyebrow">Whole trip</p><h4>The JR passes do not pay</h4><p>Your busiest 5 days of JR East fares come to ' + N.yen(B.pass.five.yen) + ' against ' + N.yen(M.budget.pass5) + ' for the 5-day JR EAST PASS. The busiest 10 days come to ' + N.yen(B.pass.ten.yen) + ' against ' + N.yen(M.budget.pass10) + '.</p><p class="small"><b>Saves:</b> the pass price. Buy single tickets.</p><p class="small muted">From your route. ' + esc(M.budget.passNote) + '</p></section>'; }
    return h + list.map(function (x) {
      return '<section class="panel tip"><p class="eyebrow">' + esc(isF() && x.whenF ? x.whenF : x.when) + (!isF() && x.who === 'friends' ? ', for YR and JZ' : '') + '</p><h4>' + esc(x.t) + '</h4><p>' + esc(isF() && x.bF ? x.bF : x.b) + '</p><p class="small"><b>Saves:</b> ' + esc(x.s) + '</p>' +
        '<p class="small muted"><a href="' + ea(x.src) + '" target="_blank" rel="noopener">' + esc(x.sn) + '</a>' + (x.src2 ? ', <a href="' + ea(x.src2) + '" target="_blank" rel="noopener">' + esc(x.sn2) + '</a>' : '') + ' ' + st(x.st) + ' Checked ' + (x.chk || '11 Dec 2026') + '.</p></section>';
    }).join('');
  }
  function contBtn() {
    var d = STG().filter(function (s) { return N.chosen(state, s.id).draft; })[0], nx = route.days.filter(function (x) { return !(state.done && state.done[x.date]); })[0];
    var td = route.days.filter(function (x) { return x.date === todayIso(); })[0];
    if (td) return '<a class="btn primary" href="#/itinerary/days/' + td.date + '">Open today</a>';
    if (d) return '<a class="btn primary" href="#/itinerary/days/' + route.days[0].date + '">Open day 1</a>';
    return nx ? '<a class="btn primary" href="#/itinerary/days/' + nx.date + '">Continue with ' + N.fmt(nx.date) + '</a>' : '<a class="btn primary" href="#/book">Go to bookings</a>';
  }
  function hasLocalSharedEdits() {
    var def = N.defaultState(), cur = sharePayload();
    return ['choice', 'status', 'nights', 'places', 'custom', 'dayPlan', 'karuizawa', 'hotel', 'customHotel', 'wash', 'dayEdit', 'stopStatus', 'dayStart', 'stopDur', 'paceBuf', 'dayMeals', 'stopCat', 'friendNote', 'decided'].some(function (k) {
      return JSON.stringify(cur[k]) !== JSON.stringify(def[k]);
    });
  }
  function syncPanel() {
    if (!syncUrl()) return '';
    var key = getSyncKey(), badge = syncBadgeHtml();
    var conflictBox = syncConflict
      ? '<div class="sync-conflict"><p class="small"><b>Sync conflict:</b> Cloud has rev ' + esc(syncConflict.rev || '?') + (syncConflict.updatedAt ? ' (' + esc(syncConflict.updatedAt.slice(0, 16).replace('T', ' ')) + ' UTC)' : '') + '. Choose which copy to keep:</p><div class="row"><button type="button" class="btn small primary" data-act="sync-take-cloud">Load cloud plan</button><button type="button" class="btn small" data-act="sync-force-push">Keep mine and push</button></div></div>'
      : '';
    var body = key
      ? '<p class="small">Connected on this browser. Every route, hotel, stop confirmation, leaving time, stay duration, meal choice and category syncs automatically across your devices and YR and JZ\'s read-only view.</p>' +
        (syncState.err && !syncConflict ? '<p class="flag small">' + esc(syncState.err) + '</p>' : '') +
        conflictBox +
        (syncState.updatedAt ? '<p class="small muted">Last synced: ' + esc(syncState.updatedAt.slice(0, 16).replace('T', ' ')) + ' UTC (rev ' + syncState.rev + ')</p>' : '') +
        '<div class="row"><button class="btn primary" data-act="sync-now">Sync now</button><button class="btn quiet" data-act="sync-off">Disconnect</button></div>'
      : '<p class="small">Enter your Sync key once on your laptop and phone so confirmations and route choices auto-sync online.</p>' +
        (syncState.err ? '<p class="flag small">' + esc(syncState.err) + '</p>' : '') +
        '<form id="syncform" class="sync-form"><label class="vh" for="sync-key-in">Sync key</label><input id="sync-key-in" name="key" type="password" autocomplete="off" placeholder="Enter your Sync key" required><button class="btn primary" type="submit">Connect and sync</button></form>';
    return '<section class="panel" id="sync-panel"><div class="ds-tl-head"><h3>Cloud auto-sync</h3>' + badge + '</div>' + body +
      '<p class="small muted">Private notes, booking references and budget figures stay offline in this browser only.</p></section>';
  }
  function sharePanel() {
    return '<section class="panel"><h3>YR and JZ\'s page</h3><p class="small">They see the shared loop to Kofu on 30 May, then YR only through Shizuoka from Kofu on 31 May. Ben\'s solo weeks stay out.</p>' +
      '<label class="f" for="fnote">A note for them, shown on their Start page</label><textarea id="fnote" rows="3" data-bind="fnote" placeholder="Optional">' + esc(state.friendNote || '') + '</textarea>' +
      '<div class="row"><button class="btn primary" data-act="share">Copy their link</button><button class="btn quiet" data-act="who" data-w="friends">Preview their view</button></div>' +
      '<p class="small muted">' + (syncUrl() ? 'When Cloud auto-sync is connected, YR and JZ get live updates automatically on their ?for=friends link.' : 'The link carries your current route choices. Send a new link after you change the route.') + '</p></section>';
  }

  /* ---------- state ---------- */
  function load() {
    try { var s = JSON.parse(localStorage.getItem(KEY)); if (s && s.v === 1) return merge(s); } catch (e) { /* fresh */ }
    return N.defaultState();
  }
  function cleanCustomHotel(ch) {
    var o = {};
    if (ch && typeof ch === 'object' && !Array.isArray(ch)) {
      Object.keys(ch).forEach(function (b) {
        var v = ch[b];
        if (M.blocks[b] && v && typeof v === 'object' && v.name) o[b] = Object.assign({}, v, { url: okUrl(v.url) ? v.url : '' });
      });
    }
    return o;
  }
  function merge(s) { var d = N.defaultState(); Object.keys(d).forEach(function (k) { if (s[k] != null) d[k] = s[k]; }); d.budget = Object.assign(N.defaultState().budget, s.budget || {}); d.hotel = cleanHotel(s.hotel); d.customHotel = cleanCustomHotel(s.customHotel); d.custom = cleanCustom(d.custom); d.decided = cleanPlain(d.decided, 80); d.yr = cleanPlain(d.yr, 40); if (d.yr.leave) { if (!d.decided['yr-leave']) d.decided['yr-leave'] = d.yr.leave; delete d.yr.leave; } if (!d.decWas || typeof d.decWas !== 'object' || Array.isArray(d.decWas)) d.decWas = {}; d.dayEdit = cleanEdit(d.dayEdit); return d; }
  function cleanEdit(h) { var o = {}; if (h && typeof h === 'object') Object.keys(h).forEach(function (k) { var e = h[k]; if (/^\d{4}-\d\d-\d\d$/.test(k) && e && Array.isArray(e.items)) { e.items = e.items.filter(function (it) { return it && typeof it.id === 'string'; }); o[k] = e; } }); return o; }
  function cleanPlain(h, n) { var o = {}; if (h && typeof h === 'object' && !Array.isArray(h)) Object.keys(h).slice(0, 300).forEach(function (k) { if (/^[\w:.-]{1,80}$/.test(k) && k !== '__proto__' && typeof h[k] === 'string') o[k] = h[k].slice(0, n); }); return o; }
  /* Shared links can carry any text, so only http and https links are kept or shown. */
  function okUrl(u) { return /^https?:\/\//i.test(String(u || '')); }
  function eu(u) { return okUrl(u) ? String(u).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }) : '#'; }
  function cleanCustom(a) { return (Array.isArray(a) ? a : []).filter(function (x) { return x && typeof x === 'object'; }).map(function (x) { return x.url && !okUrl(x.url) ? Object.assign({}, x, { url: '' }) : x; }); }
  function cleanHotel(h) { var o = {}; if (h && typeof h === 'object') Object.keys(h).forEach(function (b) { if (N.hotelOk(b, h[b])) o[b] = h[b]; }); return o; }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { toast('Could not save in this browser.'); } }
  function commit(fn, msg) { undo.push(JSON.stringify(state)); if (undo.length > 40) undo.shift(); fn(state); save(); render(); scheduleCloudPush(); if (msg) toast(msg, true); }
  function doUndo() { if (!undo.length) { toast('Nothing to undo.'); return; } state = JSON.parse(undo.pop()); save(); render(); scheduleCloudPush(); toast('Last change undone.'); }

  /* ---------- helpers ---------- */
  /* A web address keeps every character. Other text goes through esc. */
  function ea(u) { return okUrl(u) ? eu(u) : esc(u); }
  function esc(s) { return String(s == null ? '' : s).replace(/—/g, ',').replace(/;/g, '.').replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  /* Multi-platform search links for a stay's dates and group: Booking.com, Trip.com, Rakuten Travel, Airbnb and official site. */
  function bkLink(s, b) {
    if (!b || !b.name) return '';
    var n = (M.blocks[s.block] && M.blocks[s.block].group) || (/three|3 adults/i.test(b.room || '') ? 3 : /for two|2 adults/i.test(b.room || '') ? 2 : s.checkIn < '2027-05-31' ? 3 : 1);
    var q = b.name.replace(/\s*\([^)]*\)/g, '').trim(), city = N.name(s.block).split(',')[0];
    var bkUrl = 'https://www.booking.com/searchresults.html?ss=' + encodeURIComponent(q) + '&checkin=' + s.checkIn + '&checkout=' + s.checkOut + '&group_adults=' + n + '&no_rooms=1&group_children=0';
    var tripUrl = 'https://www.trip.com/hotels/list?cityName=' + encodeURIComponent(city) + '&checkIn=' + s.checkIn + '&checkOut=' + s.checkOut + '&adult=' + n + '&keyword=' + encodeURIComponent(q);
    var rkUrl = 'https://search.travel.rakuten.co.jp/ds/undated/search?f_keyword=' + encodeURIComponent(q);
    var airUrl = 'https://www.airbnb.com/s/' + encodeURIComponent(city + ', Japan') + '/homes?checkin=' + s.checkIn + '&checkout=' + s.checkOut + '&adults=' + n;
    var offUrl = N.stayLink(b);
    var parts = [];
    if (!/airbnb/i.test(b.name + ' ' + (b.rateNote || '').slice(0, 8))) {
      parts.push('<a class="small" href="' + ea(bkUrl) + '" target="_blank" rel="noopener" aria-label="Search Booking.com for ' + n + (n > 1 ? ' adults' : ' adult') + '">Booking.com</a>');
      parts.push('<a class="small" href="' + ea(tripUrl) + '" target="_blank" rel="noopener">Trip.com</a>');
      parts.push('<a class="small" href="' + ea(rkUrl) + '" target="_blank" rel="noopener" aria-label="Search Rakuten, no dates set">Rakuten</a>');
    }
    parts.push('<a class="small" href="' + ea(airUrl) + '" target="_blank" rel="noopener" aria-label="Search Airbnb in this area">Airbnb</a>');
    if (offUrl) parts.push('<a class="small" href="' + ea(offUrl) + '" target="_blank" rel="noopener">' + esc(b.custom ? 'Your link' : N.linkName(offUrl)) + '</a>');
    return '<br><span class="bk-links">' + parts.join('') + '</span>';
  }
  function st(code) { return code ? '<span class="st st-' + esc(code) + '">' + esc(N.STATUS_LABEL[code] || code) + '</span>' : ''; }
  function colour(block) { var b = M.blocks[block]; return b && M.regions[b.region] ? M.regions[b.region].colour : '#CBD3D1'; }
  function ink(block) { var b = M.blocks[block]; return b ? M.regions[b.region].ink : '#17232B'; }
  function nights(n) { return n + ' night' + (n === 1 ? '' : 's'); }
  /* Day notes read one item per line: a new line after each full stop that starts a new sentence. */
  function noteList(t, cls) { var l = String(t).replace(/([.!?])\s+(?=[A-Z0-9¥(])/g, function (all, mark, at) { return mark + '\n'; }).replace(/Yahoo!\n/g, 'Yahoo! ').split('\n').filter(function (x) { return x.trim(); }); return l.length < 2 ? '<p' + (cls ? ' class="' + cls + '"' : '') + '>' + esc(t) + '</p>' : '<ul class="plan-lines' + (cls ? ' ' + cls : '') + '">' + l.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>'; }
  /* first departure to last arrival of a leg, for day outings without a stated total */
  function legSpan(leg) { var s = (leg && leg.steps || []).filter(function (x) { return x.mode !== 'walk'; }); if (s.length < 2) return 0;
    var a = s[0].dep, b = s[s.length - 1].arr; if (!/^\d{1,2}:\d\d$/.test(a || '') || !/^\d{1,2}:\d\d$/.test(b || '')) return 0; var m = function (t) { var p = t.split(':'); return +p[0] * 60 + +p[1]; }, d = m(b) - m(a); return d > 0 ? d : 0; }
  function hm(min) { if (!min) return 'time unknown'; var h = Math.floor(min / 60), m = min % 60; return (h ? h + ' h' : '') + (m ? ' ' + m + ' min' : ''); }
  function md(text) {
    var out = [], list = null;
    String(text || '').split(/\n/).forEach(function (ln) {
      var l = esc(ln).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
      if (/^\s*- /.test(ln)) { if (!list) { list = []; } list.push('<li>' + l.replace(/^\s*- /, '') + '</li>'); return; }
      if (list) { out.push('<ul class="ticks">' + list.join('') + '</ul>'); list = null; }
      if (l.trim()) out.push('<p>' + l + '</p>');
    });
    if (list) out.push('<ul class="ticks">' + list.join('') + '</ul>');
    return out.join('');
  }
  /* Self-hosted photo with a 640 and 1280 px srcset. Falls back to the Commons thumbnail until a photo is self-hosted. */
  function pimg(ph, o) {
    if (!ph) return '';
    o = o || {};
    var L = ph.local, sz = ph.size;
    return '<img src="' + esc(L ? (o.big ? L.hero : L.card) : ph.src) + '"' +
      (L ? ' srcset="' + esc(L.card) + ' 640w, ' + esc(L.hero) + ' ' + (sz ? sz[0] : 1280) + 'w" sizes="' + (o.sizes || '100vw') + '"' : '') +
      (sz ? ' width="' + sz[0] + '" height="' + sz[1] + '"' : '') + ' alt="' + esc(o.alt != null ? o.alt : ph.caption) + '"' +
      (o.eager ? ' fetchpriority="high"' : ' loading="lazy"') + ' decoding="async"' + (o.cls ? ' class="' + o.cls + '"' : '') + (o.extra || '') + '>';
  }
  function photo(id, cls) {
    var ph = R.photos[id]; if (!ph) return '';
    return '<figure class="ph ' + (cls || '') + '" style="margin:0">' + pimg(ph, { sizes: '(min-width: 760px) 720px, 100vw', extra: ' onerror="this.closest(\'figure\').remove()"' }) +
      '<figcaption class="credit">' + esc(ph.caption) + '. Photo: <a href="' + ea(ph.page) + '" target="_blank" rel="noopener">' + esc(ph.author) + ', ' + esc(ph.license) + '</a></figcaption></figure>';
  }
  /* No free photo of our own: send people to the place on Google Maps, where its photos are. Nothing is copied. */
  function stand(p) { return FD().artOf(p) || window.NBSCENE.art(p); }
  /* The picture of a place card. A photo and a drawing get the same box, and the line under it sits in the same spot. */
  function cover(p) {
    var ph = R.photos[p.id];
    return '<figure class="cv' + (ph ? '' : ' cv-d') + '">' + (ph ? pimg(ph, { sizes: '(min-width: 640px) 360px, 112px', extra: ' onerror="this.style.visibility=\'hidden\'"' }) : stand(p)) + '<figcaption class="credit cv-l">' +
      (ph ? 'Photo: <a href="' + ea(ph.page) + '" target="_blank" rel="noopener">' + esc(ph.author) + ', ' + esc(ph.license) + '</a>' : 'Drawing. <a href="' + ea(N.mapsUrl(p)) + '" target="_blank" rel="noopener">Photos on Google Maps</a>') + '</figcaption></figure>';
  }
  function gPhoto(p, cls) {
    var spot = p.mapsKind === 'coords';
    return '<a class="btn gphoto ' + (cls || '') + '" href="' + ea(N.mapsUrl(p)) + '" target="_blank" rel="noopener"><svg class="tmi" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="6" width="18" height="13" rx="2"/><circle cx="12" cy="12.5" r="3.5"/><path d="M8.5 6l1.5-2h4l1.5 2"/></svg><span>' + (spot ? 'See the spot on Google Maps' : 'See photos on Google Maps') + '</span></a>';
  }
  function srcLinks(ids) {
    return (ids || []).map(function (id) { var s = N.SRC[id]; if (s && /example\.invalid/.test(s.url)) return '<li>Older notes with no web page behind them. Not checked.</li>'; return s ? '<li><a href="' + ea(s.url) + '" target="_blank" rel="noopener">' + esc(s.title) + '</a> ' + st(s.status) + (s.effective ? ' <span class="muted small">Effective ' + esc(s.effective) + '. Checked ' + esc(s.checked) + '.</span>' : '') + (s.open ? '<br><span class="small muted">Still to check: ' + esc(s.open) + '</span>' : '') + '</li>' : ''; }).join('');
  }
  function hashParts() {
    var h = (location.hash || '#/start').replace(/^#\/?/, '').split('/');
    var view = h[0] === 'explore' ? 'discover' : h[0] || 'start', arg = h[1] || '';
    if (view === 'itinerary' && (arg === 'drive' || arg === 'road')) return { view: arg, arg: '', arg2: '' };
    if (view === 'itinerary' && arg && !Object.prototype.hasOwnProperty.call(IT, arg)) view = 'start';
    if (view !== 'vote' && !Object.prototype.hasOwnProperty.call(VIEWS, view)) view = 'start';
    var arg2 = '';
    try { arg2 = decodeURIComponent(h[2] || ''); } catch (e) { view = 'start'; }
    if (view === 'itinerary' && arg2 && route && !route.days.some(function (d) { return d.date === arg2; })) view = 'start';
    return { view: view, arg: arg, arg2: arg2 };
  }
  /* Screen readers only notice a change in a region that is always there, so messages are also written into #say. */
  function say(msg) { var el = document.getElementById('say'); if (!el) return; el.textContent = ''; setTimeout(function () { el.textContent = msg; }, 80); }
  /* The same control after a redraw: found by its tag and its data attributes. */
  function keySel(el) {
    if (!el || el === document.body || !el.attributes) return '';
    var a = [].filter.call(el.attributes, function (q) { return /^data-/.test(q.name) && q.value.length < 120; }).map(function (q) { return '[' + q.name + '=' + JSON.stringify(q.value) + ']'; }).join('');
    return a ? el.tagName.toLowerCase() + a : '';
  }
  function refocus(root, sel) { var n = null; try { n = sel && root.querySelector(sel); } catch (e) { /* no match */ } if (n) n.focus({ preventScroll: true }); return !!n; }
  function sheetLevels(root) { var up = []; root.querySelectorAll('h2,h3,h4,h5,h6').forEach(function (h) { var n = +h.tagName.charAt(1); while (up.length && up[up.length - 1] >= n) up.pop(); var l = 2 + up.length; up.push(n); if (l !== n) h.setAttribute('aria-level', l); }); }
  function drawSheet() { var k = sheet.contains(document.activeElement) ? keySel(document.activeElement) : ''; sheet.innerHTML = sheetFn(); sheetLevels(sheet); if (k && !sheet.contains(document.activeElement)) refocus(sheet, k); }
  document.addEventListener('click', function (e) { var k = e.target.closest && e.target.closest('a.skip'); if (k) { e.preventDefault(); main.setAttribute('tabindex', '-1'); main.focus(); } });
  function toast(msg, withUndo) {
    toastEl.innerHTML = '<span>' + esc(msg) + '</span>' + (withUndo === 'reload' ? '<button class="btn small" data-act="new-version">Reload</button>' : withUndo ? '<button class="btn small" data-act="undo">Undo</button>' : '');
    say(msg); toastEl.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(function () { toastEl.classList.remove('on'); }, withUndo === 'reload' ? 15000 : 6000);
  }
  function stageStays(sid) { return route.stays.filter(function (s) { return s.stage === sid; }); }
  function blocksOf(o) { return o.blocks.map(function (b) { return b[0]; }); }
  function optStatus(sid, oid) { return state.status[sid + ':' + oid] || null; }

  /* ---------- render loop ---------- */
  /* The header grows when it wraps on phones, so sticky offsets follow its real height. */
  /* Safari can run this before the styles are there and would keep an unstyled bar of 448 px, so the bar is measured again whenever its size changes. */
  var hhWatch = null;
  function setHH() { var t = document.querySelector('.top'); if (t && !hhWatch && window.ResizeObserver) { hhWatch = new ResizeObserver(function () { if (t.offsetHeight) document.documentElement.style.setProperty('--hh', t.offsetHeight + 'px'); }); hhWatch.observe(t); } if (t) document.documentElement.style.setProperty('--hh', t.offsetHeight + 'px'); return t ? t.offsetHeight : 64; }
  function plainSheetText(root) {
    root.querySelectorAll('.day-sheet').forEach(function (card) {
      var walk = document.createTreeWalker(card, NodeFilter.SHOW_TEXT), nodes = [], node;
      while ((node = walk.nextNode())) nodes.push(node);
      nodes.forEach(function (n) { n.nodeValue = n.nodeValue.replace(/\u2014/g, ', ').replace(/\s*;\s*/g, '. '); });
    });
  }
  /* Long paragraphs show their first lines and a More button. The words stay in the page for search and screen readers. */
  var openLong = {};
  function longKey(p) { return location.hash.split('/').slice(0, 3).join('/') + p.textContent.slice(0, 48); }
  function tidyLong(root) {
    var cap = innerWidth < 700 ? 150 : 330;
    root.querySelectorAll('p').forEach(function (p) {
      if (p.classList.contains('clamp') || p.textContent.length < cap || p.closest('[role="alert"], [role="status"], .flag, .rd-now, button, dialog, form, .toast, .leaflet-container, .places')) return;
      if (p.querySelector('button, input, select')) return;
      /* A second long paragraph right after a cut one shares its button. */
      var pb = p.previousElementSibling; if (pb && pb.classList.contains('more-t')) { p.classList.add('clamp', 'join'); p.classList.toggle('open', pb.getAttribute('aria-expanded') === 'true'); p.after(pb); return; }
      p.classList.add('clamp'); var b = document.createElement('button'), on = !!openLong[longKey(p)];
      b.type = 'button'; b.className = 'more-t'; b.setAttribute('data-act', 'more-t'); b.setAttribute('aria-expanded', String(on)); b.textContent = on ? 'Less' : 'More'; p.classList.toggle('open', on); p.after(b);
    });
  }
  window.addEventListener('resize', setHH);
  var baseTitle = document.title;
  function render() {
    N.syncOwn(state); route = N.buildRoute(state); if (isF()) route = friendRoute(route);
    document.body.classList.toggle('for-friends', isF());
    var now = new Date(), localDay = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
    var todayTab = !wide() && route.days.some(function (x) { return x.date === localDay; });
    var chTab = document.querySelector('.tabs [data-tab="route"]');
    if (chTab) {
      chTab.setAttribute('href', todayTab ? '#/road' : isF() ? '#/route' : '#/decide');
      chTab.toggleAttribute('data-today-tab', todayTab);
      chTab.lastChild.textContent = todayTab ? 'Today' : 'Choose';
    }
    document.querySelectorAll('[data-act="who"]').forEach(function (x) { if (x.closest('.who')) x.setAttribute('aria-pressed', String(x.dataset.w === WHO)); });
    CTX.start = isF() ? 'Road trip with Ben' : 'Home';
    var h = hashParts();
    var tab = TABOF[h.view] || h.view; if (h.view === 'itinerary' && h.arg && h.arg !== 'days' && IT[h.arg]) tab = 'book';
    document.body.classList.toggle('days-edit', daysEdit());
    requestAnimationFrame(edges);
    document.querySelectorAll('.tabs a').forEach(function (a) { var near = { options: 'route', list: 'route', dates: 'book', drive: 'itinerary', road: 'itinerary', food: 'itinerary' }[tab]; if (near === a.dataset.tab) a.setAttribute('data-near', ''); else a.removeAttribute('data-near'); if ((a.hasAttribute('data-today-tab') ? 'road' : a.dataset.tab) === tab && (!todayTab || tab !== 'road' || a === chTab)) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    /* On a phone the bar has no link for Food or the drive, so the lit tab is named as the current section. */
    var cur = document.querySelector('.tabs a[aria-current]'); if (!cur || !cur.offsetParent && !cur.getClientRects().length) document.querySelectorAll('.tabs a[data-near]').forEach(function (a) { a.setAttribute('aria-current', 'true'); });
    renderSummary(); var hh = setHH();
    var fk = document.activeElement && document.activeElement.getAttribute && document.activeElement.getAttribute('data-k');
    var curCard = main.querySelector('.day-sheet:not([hidden])');
    var keepDay = !jumpTo && curCard ? curCard.id : '';
    var keepY = window.scrollY;
    var keepMapShown = !!(keepDay && curCard.querySelector('.ds-map-wrap.shown'));
    var scrollAnc = null;
    if (keepDay && keepY > 20) {
      var rows = curCard.querySelectorAll('[data-rowkey]');
      for (var ri = 0; ri < rows.length; ri++) {
        var rTop = rows[ri].getBoundingClientRect().top;
        if (rTop >= hh - 8) { scrollAnc = { key: rows[ri].getAttribute('data-rowkey'), top: rTop }; break; }
      }
    }
    maps.forEach(function (m) { try { m.remove(); } catch (e) { /* gone */ } }); maps = []; mapCfgs = [];
    var openOpts = {};
    main.querySelectorAll('details[data-optkey][open]').forEach(function (el) { openOpts[el.dataset.optkey] = 1; });
    var v = h.view === 'vote' ? VIEWS.discover : (VIEWS[h.view] || VIEWS.start);
    var out = oneTitle(v(h), h), mv = window.NBMOTION && window.NBMOTION.before(main); main.innerHTML = isF() ? frText(out) : out; levels(main); plainSheetText(main); tidyLong(main);
    Object.keys(openOpts).forEach(function (ok) {
      var dt = main.querySelector('details[data-optkey="' + ok.replace(/"/g, '') + '"]');
      if (dt) dt.open = true;
    });
    if (keepMapShown && keepDay) {
      var newCard = main.querySelector('#' + keepDay);
      var mw = newCard && newCard.querySelector('.ds-map-wrap');
      var mb = newCard && newCard.querySelector('[data-act="show-map"]');
      if (mw) mw.classList.add('shown');
      if (mb) mb.textContent = 'Hide map';
    }
    var vi = h.view === 'itinerary' && (!IT[h.arg] || h.arg === 'days') ? route.days.filter(function (x) { return x.date === curDay; })[0] : null;
    var ctxNow = document.getElementById('ctx'); if (ctxNow) ctxNow.textContent = vi ? N.fmt(curDay) + ', Day ' + (vi.i + 1) + ' of ' + route.days.length : (tab === 'book' ? CTX.book : (CTX[h.view] || CTX[tab] || CTX.start));
    if (sheet.open && sheetFn) { var sc = sheet.scrollTop; drawSheet(); sheet.scrollTop = sc; }
    mountMaps(document); document.querySelectorAll('.day-sheet:not([hidden]) .ds-map-wrap .rmap').forEach(function (el) { if (wide() || el.closest('.ds-map-wrap').classList.contains('shown')) mountRoute(el); }); document.querySelectorAll('[data-pmap]').forEach(mountPlaceMap); document.querySelectorAll('[data-dmap]').forEach(mountDrive);
    if (h.view !== 'place') document.title = pageTitle(h);
    startHero(); fitHero();
    if (fk) { var el = document.querySelector('[data-k="' + fk.replace(/"/g, '') + '"]'), shut = el; while (shut && (shut = shut.parentElement && shut.parentElement.closest('details:not([open])'))) if (!(shut.firstElementChild || shut).contains(el)) el = shut.firstElementChild; if (el) el.focus({ preventScroll: true }); }
    if (jumpTo) { var jid = 'd-' + jumpTo; jumpTo = null; setTimeout(function () { var jd = document.getElementById(jid); if (jd) { jd.scrollIntoView(); jd.setAttribute('tabindex', '-1'); jd.focus({ preventScroll: true }); } }, 0); }
    else if (keepDay && main.querySelector('#' + keepDay + ':not([hidden])')) {
      var nc = main.querySelector('#' + keepDay);
      var anc = scrollAnc && nc && nc.querySelector('[data-rowkey="' + scrollAnc.key.replace(/"/g, '') + '"]');
      if (anc) {
        var deltaY = anc.getBoundingClientRect().top - scrollAnc.top;
        if (Math.abs(deltaY) > 1) window.scrollTo(0, Math.max(0, window.scrollY + deltaY));
      } else if (keepY > 0) {
        window.scrollTo(0, keepY);
      }
    }
    if (mv) window.NBMOTION.after(main, mv);
  }

  /* Each page has one main heading (h1), the first thing in the page. */
  /* A page whose sections start at h3 tells a screen reader they are the second level, so no rank is skipped. */
  function levels(root) { if (!root.querySelector('h2')) root.querySelectorAll('h3,h4,h5').forEach(function (q) { q.setAttribute('aria-level', +q.tagName.charAt(1) - 1); }); }
  function pageTitle(h) {
    var t = h.view !== 'itinerary' && main.querySelector('h1:not(.vh)');
    var ctxEl = document.getElementById('ctx'); if (h.view === 'start' || !(t || ctxEl)) return baseTitle;
    return (t || ctxEl).textContent.replace(/\s+/g, ' ').trim() + ' | Northbound 2027';
  }
  function oneTitle(t, h) {
    if (/<h1\b/.test(t)) return t;
    if (/^\s*(<nav\b[^>]*>[\s\S]*?<\/nav>)?\s*<h2\b/.test(t)) return t.replace(/<h2\b([^>]*)>([\s\S]*?)<\/h2>/, '<h1$1>$2</h1>');
    return '<h1 class="vh">' + esc(CTX[h.view] || CTX.start) + '</h1>' + t;
  }

  /* ---------- look: hero crossfade, kanji font subset, ink filter ---------- */
  var heroT = null, heroPaused = false, jumpTo = null;
  var CTX = { start: 'Home', food: 'Food by day', road: 'On the road', move: 'Move your plan', list: 'Your list against the plan', decide: 'Your choices', route: 'Choose your route', options: 'All choices on one page', itinerary: 'Each day', book: 'Book and budget', drive: 'The whole drive', dates: 'Important dates', discover: 'Explore places', research: 'Research and sources', place: 'Place' };
  var TABOF = { start: 'start', road: 'road', move: 'start', route: 'route', decide: 'route', options: 'route', itinerary: 'itinerary', book: 'book', drive: 'drive', dates: 'dates', discover: 'discover', research: 'discover', place: 'discover', split: 'book' };
  var calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function wide() { return window.matchMedia ? window.matchMedia('(min-width: 900px)').matches : false; }
  /* On wide screens the station sign hangs off the photo. A long sign is taller, so lift the title above it. */
  function fitHero() { document.querySelectorAll('.hero').forEach(function (h) { var e = h.querySelector('.eki'), t = h.querySelector('.hero-tx'); if (!e || !t) return; t.style.bottom = getComputedStyle(e).position === 'absolute' ? Math.max(96, e.offsetHeight - 34 + 18) + 'px' : ''; }); }
  function startHero() {
    clearInterval(heroT); heroT = null;
    var imgs = main.querySelectorAll('.hero-ph img');
    if (imgs.length < 2 || heroPaused || calm) return;
    heroT = setInterval(function () {
      if (document.hidden) return;
      var cur = main.querySelector('.hero-ph img.on'), all = [].slice.call(main.querySelectorAll('.hero-ph img'));
      if (!cur || all.length < 2) { clearInterval(heroT); return; }
      var nx = all[(all.indexOf(cur) + 1) % all.length];
      cur.classList.remove('on'); nx.classList.add('on');
      var cap = main.querySelector('[data-hero-cap]'), by = main.querySelector('[data-hero-by]');
      if (cap) cap.textContent = nx.getAttribute('data-cap');
      if (by) { by.textContent = nx.getAttribute('data-by'); by.href = nx.getAttribute('data-page'); }
    }, 6500);
  }
  (function look() {
    var seen = {}, chars = '';
    var add = function (s) { String(s || '').replace(/[　-鿿]/g, function (ch) { if (!seen[ch]) { seen[ch] = 1; chars += ch; } return ch; }); };
    M.stages.forEach(function (s) { add(s.ja); s.options.forEach(function (o) { add(o.ja); }); });
    Object.keys(M.blocks).forEach(function (b) { add(M.blocks[b].ja); });
    add('北成田空港新青森');
    var l = document.createElement('link'); l.rel = 'stylesheet';
    l.href = 'https://fonts.googleapis.com/css2?family=Shippori+Mincho+B1:wght@700;800&display=swap&text=' + encodeURIComponent(chars);
    document.head.appendChild(l);
    var d = document.createElement('div'); d.setAttribute('aria-hidden', 'true'); d.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
    d.innerHTML = '<svg width="0" height="0"><filter id="ink" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="7" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="1.6" result="d"/><feComponentTransfer in="n" result="m"><feFuncA type="table" tableValues="1 1 .55 1"/></feComponentTransfer><feComposite in="d" in2="m" operator="in"/></filter></svg>';
    document.body.appendChild(d);
  })();
  /* Swipe the day photo left or right to change day. Arrow keys do the same on a desktop. */
  (function swipe() {
    var sx = 0, sy = 0, el = null, dx = 0, on = false;
    var go = function (k) { var a = document.querySelector('[data-k="' + k + '"]'); if (a) location.hash = a.getAttribute('href'); };
    main.addEventListener('pointerdown', function (e) { var ph = e.target.closest && e.target.closest('[data-swipe]'); if (!ph || e.button > 0 || e.target.closest('a')) return; el = ph.closest('.dcard'); sx = e.clientX; sy = e.clientY; dx = 0; on = false; });
    main.addEventListener('pointermove', function (e) {
      if (!el) return; dx = e.clientX - sx;
      if (!on && Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(e.clientY - sy)) on = true;
      if (on && !calm) { el.style.transition = 'none'; el.style.transform = 'translateX(' + dx * 0.6 + 'px) rotate(' + dx / 80 + 'deg)'; }
    });
    var end = function () { if (!el) return; var c = el; el = null; c.style.transition = ''; c.style.transform = ''; if (on && Math.abs(dx) > 60) go(dx < 0 ? 'dnext' : 'dprev'); };
    main.addEventListener('pointerup', end); main.addEventListener('pointercancel', end);
    document.addEventListener('keydown', function (e) {
      if (!/^#\/itinerary\/days/.test(location.hash) || sheet.open || e.altKey || e.ctrlKey || e.metaKey || /INPUT|TEXTAREA|SELECT/.test((e.target || {}).tagName || '')) return;
      if (e.key === 'ArrowRight') go('dnext'); else if (e.key === 'ArrowLeft') go('dprev');
    });
  })();
  function renderSummary() {
    if (isF()) { document.getElementById('summary').innerHTML = '<a class="chip" href="#/book/budget">Your share ' + N.yen(fBudget().yen) + '</a>'; return; }
    var B = N.budget(route, state), probs = route.conflicts.filter(function (c) { return c.level === 'problem'; }).length;
    var nEst = B.lines.filter(function (l) { return l.status === 'estimate' || l.status === 'unknown'; }).length;
    var html = (route.balance === 0 ? '' : '<span class="chip wide-only problem">' + route.total + ' of 30 nights</span>') +
      (route.tokyoFull >= 3 ? '' : '<span class="chip wide-only warn">' + route.tokyoFull + ' Tokyo days</span>') +
      '<details class="est"><summary class="chip">' + (B.allIn == null ? 'Est. not complete' : 'Est. ' + N.sgd(B.allIn)) + '</summary><div class="est-pop">' +
      '<p class="eyebrow">How this estimate is built</p><dl class="facts">' +
      '<dt>Flights</dt><dd>' + (state.budget.flightSgd == null ? 'Unknown, left out' : N.sgd(state.budget.flightSgd) + ', what you paid') + '</dd>' +
      '<dt>In Japan</dt><dd>' + N.yen(B.groundYen) + ' at ¥' + B.fx + ' to S$1, plus insurance S$' + B.insurance + '</dd>' +
      '<dt>Range</dt><dd>' + (B.allIn == null ? 'Needs the flight cost' : N.sgd(B.high) + ' to ' + N.sgd(B.low) + ' as the yen moves') + '</dd>' +
      '<dt>Certainty</dt><dd>' + nEst + ' of ' + B.lines.length + ' cost lines are planning estimates</dd>' +
      '<dt>Route</dt><dd>' + route.total + ' of 30 nights, ' + route.tokyoFull + ' Tokyo days</dd></dl>' +
      '<a class="btn small" href="#/book/budget">Open the budget</a></div></details>' +
      (route.conflicts.length ? '<a class="chip ' + (probs ? 'problem' : 'warn') + '" href="#/route/issues">' + route.conflicts.length + ' to fix</a>' : '');
    document.getElementById('summary').innerHTML = html;
  }

  /* ---------- maps ---------- */
  var DISC_EXTRA_BLOCKS = { hitachi: 'Hitachi', hachimantai: 'Hachimantai', towada: 'Towada', oga: 'Oga Peninsula', mutsu: 'Mutsu & Shimokita', takada: 'Takada & Joetsu', murakami: 'Murakami', yurihonjo: 'Yurihonjo', shinjo: 'Shinjo', owani: 'Owani', osawa: 'Osawa Onsen', tsurunoyu: 'Tsurunoyu (Nyuto)', sado: 'Sado (general)' };
  function discBlockName(b) { return M.blocks[b] ? N.name(b) : (DISC_EXTRA_BLOCKS[b] || b); }
  function centresFor(blocks) {
    var c = R.centres.filter(function (x) { return blocks.indexOf(x.block) >= 0; });
    if (c.length) return c;
    var pts = R.places.filter(function (p) { return p.lat != null && (blocks.indexOf(p.block) >= 0 || (p.alsoBlocks || []).some(function (b) { return blocks.indexOf(b) >= 0; })); });
    if (pts.length) return [{ block: blocks[0], name: discBlockName(blocks[0]), lat: pts[0].lat, lng: pts[0].lng }];
    return R.centres.filter(function (x) { return x.block === 'tokyo'; }).slice(0, 1);
  }
  function mapBox(key, blocks, title) {
    var cs = centresFor(blocks), ci = Math.min(state.centre[key] || 0, cs.length - 1), c = cs[ci];
    var pins = R.places.filter(function (p) { return [p.block].concat(p.alsoBlocks || []).some(function (b) { return blocks.indexOf(b) >= 0; }); })
      .map(function (p) { var s = state.places[p.id] || {}; return { id: p.id, name: p.name, ja: p.ja, lat: p.lat, lng: p.lng, addr: p.address, url: N.mapsUrl(p), area: p.mapsKind === 'area', approx: /approx/i.test(p.coordSource), mine: s.st === 'pick' || s.st === 'short', no: s.st === 'no', km: N.km(c.lat, c.lng, p.lat, p.lng) }; })
      .concat(state.custom.filter(function (x) { return x.lat && x.lng && blocks.indexOf(x.block) >= 0; }).map(function (x) { return { id: x.id, custom: true, name: x.name, ja: '', lat: +x.lat, lng: +x.lng, addr: x.addr || '', url: x.url || '', mine: true, km: N.km(c.lat, c.lng, +x.lat, +x.lng) }; }))
      .filter(function (p) { return !p.no; })
      .sort(function (a, b) { return a.km - b.km; });
    var idx = mapCfgs.push({ c: c, pins: pins }) - 1;
    var inside = pins.filter(function (p) { return p.km <= 5; }).length;
    return '<section class="mapbox" aria-label="' + esc(title || 'Map') + '">' +
      '<h3>' + esc(title || 'Map') + '</h3>' +
      '<p class="small muted">Circle is 5 km straight-line distance from the active centre, not walking distance. ' + inside + ' of ' + pins.length + ' places are inside it. Faded pins are outside.</p>' +
      '<div class="centres" role="group" aria-label="Map centre">' + cs.map(function (x, i) { return '<button class="btn small" data-act="centre" data-key="' + esc(key) + '" data-i="' + i + '" data-k="c-' + esc(key) + '-' + i + '" aria-pressed="' + (i === ci) + '">' + esc(x.name) + '</button>'; }).join('') + '</div>' +
      '<div class="map" data-mapi="' + idx + '" role="region" aria-label="Map around ' + esc(c.name) + '"></div>' +
      '<details><summary>Linked list by distance from ' + esc(c.name) + ' (works without the map)</summary><ul class="plain maplist">' + pins.map(function (p) {
        return '<li class="' + (p.km > 5 ? 'out' : '') + '"><span>' + (p.custom ? '<b>Mine:</b> ' + esc(p.name) : '<button class="btn quiet small" data-act="place" data-id="' + esc(p.id) + '">' + esc(p.name) + '</button>') + (p.approx ? ' <span class="st st-unverified">pin approximate</span>' : '') + (p.url ? ' <a href="' + ea(p.url) + '" target="_blank" rel="noopener">Maps</a>' : '') + '</span><span class="km">' + p.km.toFixed(1) + ' km ' + (p.km <= 5 ? 'inside' : 'outside') + '</span></li>';
      }).join('') + '</ul></details></section>';
  }
  function addTiles(m, el, warnMsg) {
    var tl = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 18, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' }).addTo(m);
    if (warnMsg) {
      var errs = 0;
      tl.on('tileerror', function () { if (++errs === 3) el.insertAdjacentHTML('beforebegin', '<p class="flag warn small">' + warnMsg + '</p>'); });
    }
    return tl;
  }
  function mountMaps(root) {
    root.querySelectorAll('[data-mapi]').forEach(function (el) {
      var cfg = mapCfgs[+el.dataset.mapi]; if (!cfg) return;
      if (!window.L) { el.innerHTML = '<p class="maperr">The map library did not load. The linked list below has every place and its distance.</p>'; return; }
      try {
        var m = L.map(el, { scrollWheelZoom: false, tap: true }); maps.push(m);
        m.fitBounds(L.latLng(cfg.c.lat, cfg.c.lng).toBounds(10000), { padding: [8, 8] });
        addTiles(m, el, 'Map tiles are not loading. Pins still show, and the list below works.');
        var circ = L.circle([cfg.c.lat, cfg.c.lng], { radius: 5000, color: '#0059A0', weight: 2, fillOpacity: 0.05 }).addTo(m);
        L.circleMarker([cfg.c.lat, cfg.c.lng], { radius: 5, color: '#17232B', fillColor: '#fff', fillOpacity: 1, weight: 3 }).bindTooltip('Centre: ' + esc(cfg.c.name)).addTo(m);
        cfg.pins.forEach(function (p) {
          var out = p.km > 5;
          L.circleMarker([p.lat, p.lng], { radius: p.mine ? 8 : 6, color: out ? '#8A979D' : (p.mine ? '#B5541A' : '#0059A0'), fillColor: out ? '#D5DCDE' : (p.mine ? '#E07B1E' : '#0059A0'), fillOpacity: out ? 0.55 : 0.9, weight: 2 })
            .bindPopup('<b>' + esc(p.name) + '</b>' + (p.ja ? '<br><span lang="ja">' + esc(p.ja) + '</span>' : '') + (p.addr ? '<br><span class="small">' + esc(p.addr) + '</span>' : '') + '<br>' + p.km.toFixed(1) + ' km from ' + esc(cfg.c.name) + (out ? ' (outside 5 km)' : '') + (p.approx ? '<br>Pin is approximate.' : '') +
              '<br>' + (p.url ? '<a href="' + eu(p.url) + '" target="_blank" rel="noopener">Open in Google Maps' + (p.area ? ' (area)' : '') + '</a>' : '') + (p.custom ? '' : ' <button class="btn quiet small" data-act="place" data-id="' + esc(p.id) + '">Details</button> <a href="' + placeHref(p.id) + '" target="_blank" rel="noopener">Full page</a>'))
            .addTo(m);
        });
      } catch (e) { el.innerHTML = '<p class="maperr">The map could not start. Use the list below.</p>'; }
    });
  }

  /* ---------- shared pieces ---------- */
  var JA_EXTRA = { narita: '成田空港' };
  function jaName(b) { return M.blocks[b] ? M.blocks[b].ja : (JA_EXTRA[b] || ''); }
  function dm(d) { var p = d.split('-'); return +p[1] + '.' + +p[2]; }
  function heroPhotos(stage) {
    var c = N.chosen(state, stage.id), ids = [];
    [c.opt].concat(stage.options).forEach(function (o) { if (o.photo && R.photos[o.photo] && ids.indexOf(o.photo) < 0 && (o === c.opt || optStatus(stage.id, o.id) !== 'no')) ids.push(o.photo); });
    return ids.slice(0, 5);
  }
  /* Stage hero: photo crossfade, the stage's bases in vertical kanji, and the ekimeihyo board with the bases before and after. */
  function stageHero(stage) {
    var ss = stageStays(stage.id), all = route.stays, first = ss[0], last = ss[ss.length - 1];
    var prev, next;
    if (first) { prev = all[all.indexOf(first) - 1]; next = all[all.indexOf(last) + 1]; }
    else { var before = all.filter(function (s) { return +s.stage.slice(1) < stage.n; }), after = all.filter(function (s) { return +s.stage.slice(1) > stage.n; }); prev = before[before.length - 1]; next = after[0]; }
    var reg = M.regions[stage.region], ids = wide() ? heroPhotos(stage) : [];
    var bases = ss.length && ss.length <= 4 ? ss.map(function (s) { return jaName(s.block); }) : stage.ja.split('・').slice(0, 2);
    var dates = first ? N.fmt(first.checkIn) + ' to ' + N.fmt(last.checkOut) + ', ' + nights(ss.reduce(function (a, s) { return a + s.nights; }, 0)) : 'No nights in this stage';
    var h = '<section class="hero' + (ids.length ? '' : ' nophoto') + '" aria-labelledby="hero-h" style="--line:' + reg.colour + ';--line-ink:' + reg.ink + '">' +
      '<div class="hero-ph">' + ids.map(function (id, i) { var ph = R.photos[id]; return pimg(ph, { big: true, sizes: '(min-width: 900px) 1060px, 100vw', eager: i === 0, cls: i === 0 ? 'on' : '', extra: ' data-cap="' + esc(ph.caption) + '" data-by="' + esc(ph.author + ', ' + ph.license) + '" data-page="' + esc(ph.page) + '"' }); }).join('') +
      '<p class="tate n' + bases.length + (bases.length === 1 && bases[0].length > 4 ? ' long' : '') + '" lang="ja" aria-hidden="true">' + bases.map(esc).join('<br>') + '</p>' +
      '<div class="hero-tx"><p class="eyebrow">Stage ' + stage.n + ' of ' + STG().length + '</p><h2 id="hero-h">' + esc(stage.title) + '</h2><p class="hero-dates">' + esc(dates) + '</p></div></div>' +
      '<div class="eki"><div class="nm"><span class="kanji" lang="ja">' + esc(stage.ja) + '</span><span class="romaji">' + esc(stage.romaji.toUpperCase()) + '</span></div>' +
      '<div class="band"><a class="prev" href="' + bandHref(prev, true) + '"><span class="vh">Before: </span>' + (prev ? esc(N.name(prev.block)) : 'Narita') + '</a><a class="next" href="' + bandHref(next, false) + '"><span class="vh">After: </span>' + (next ? esc(N.name(next.block)) : (isF() ? 'Narita, home' : 'Narita, flight home')) + '</a></div></div>';
    if (ids.length) {
      var ph0 = R.photos[ids[0]];
      h += '<div class="hero-cap"><p>In the photo: <span data-hero-cap>' + esc(ph0.caption) + '</span>. Photo: <a data-hero-by href="' + ea(ph0.page) + '" target="_blank" rel="noopener">' + esc(ph0.author + ', ' + ph0.license) + '</a></p>' +
        (ids.length > 1 ? '<button class="btn small" data-act="hero-pause" aria-pressed="' + !!heroPaused + '">' + (heroPaused ? 'Play' : 'Pause') + '</button>' : '') + '</div>';
    }
    return h + '</section>';
  }
  /* Stamp card. Each stage is an original round ink stamp: chosen stages are inked with their dates, drafts are an outline. */
  function rail(cur) {
    return '<nav class="stamps" aria-label="Stages" style="--sn:' + STG().length + '">' + STG().map(function (s) {
      var c = N.chosen(state, s.id), ss = stageStays(s.id), d = ss.length ? dm(ss[0].checkIn) + '-' + dm(ss[ss.length - 1].checkOut) : '';
      return '<a href="#/route/' + s.id + '" ' + (s.id === cur ? 'aria-current="step"' : '') + ' class="' + (c.draft ? '' : 'chosen') + '">' +
        '<svg viewBox="0 0 64 64" aria-hidden="true"><circle class="ring" cx="32" cy="32" r="29"/><circle class="ring2" cx="32" cy="32" r="25.5"/>' +
        '<text class="no" x="32" y="17">' + String(s.n).padStart(2, '0') + '</text><text class="kj' + (s.ja.split('・')[0].length > 3 ? ' kj-s' : '') + '" x="32" y="38" lang="ja">' + esc(s.ja.split('・')[0]) + '</text><text class="dt" x="32" y="51">' + esc(d) + '</text></svg>' +
        '<span class="nm">' + esc(s.romaji.split(',')[0]) + '</span><span class="vh">Stage ' + s.n + ', ' + esc(s.title) + ', ' + (c.draft ? 'working draft' : 'chosen') + '</span></a>';
    }).join('') + '</nav>';
  }
  /* Whole trip as a route line. Each base is a station, nights are ticks, a tap opens that day in the itinerary. */
  /* The sign's before and after ends lead on: to that stage when it can be shown here, else to that day. */
  function bandHref(st, before) {
    if (!st) return '#/itinerary/days/' + (before ? route.days[0].date : route.days[route.days.length - 1].date);
    return STG().some(function (x) { return x.id === st.stage; }) ? '#/route/' + esc(st.stage) : '#/itinerary/days/' + esc(st.checkIn);
  }
  function lineMap(sid) {
    var term = function (t) { return '<li><span class="term" style="--c:#A79E8F"><span class="dot"></span><span class="k" lang="ja">成田</span><span class="en">Narita, ' + t + '</span></span></li>'; };
    var tr = {}, used = {}; (route.days || []).forEach(function (x) { if (x.transfer && !x.transfer.missing) tr[x.date] = x.transfer; });
    var ol = '<ol class="line-map">' + term('arrive') + route.stays.map(function (s) {
      var t = tr[s.checkIn], k = t ? tmKind(t.mode) : null; if (k) used[k] = 1;
      return '<li class="' + (sid && s.stage === sid ? 'cur' : '') + '" style="--c:' + colour(s.block) + '"><a href="#/itinerary/days/' + esc(s.checkIn) + '" data-act="goday" data-d="' + esc(s.checkIn) + '"><span class="dot"></span><span class="k" lang="ja">' + esc(jaName(s.block)) + '</span><span class="en"><span class="lmn">' + esc(N.name(s.block).split(',')[0]) + '</span>' + (k ? '<span class="lmt" style="--tc:' + TM[k].c + '">' + tmIcon(k) + '<span><span class="vh">Get there by ' + TM[k].w + ', </span>' + (t.min ? hm(t.min).trim() : TM[k].w) + '</span></span>' : '') + '<span class="d">' + N.fmt(s.checkIn).replace(/^\w+ /, '') + (s.nights > 1 ? '<span class="nn">' + nights(s.nights) + '</span>' : '<span class="vh">, ' + nights(s.nights) + '</span>') + '</span></span></a></li>';
    }).join('') + term('fly home') + '</ol>';
    return ol + '<p class="lm-key"><span>Tap a stop to open that day.</span>' + Object.keys(used).map(function (k) { return '<span class="lmt" style="--tc:' + TM[k].c + '">' + tmIcon(k) + '<span>' + TM[k].w + '</span></span>'; }).join('') + '<span class="muted">The symbol and time under each stop show how you reach that base. Line colours mark the regions. The red dot is the stage you are looking at, squares are Narita.</span></p>';
  }
  function basesText(o) {
    if (!o.blocks.length) return o.id === 'niigatadirect' ? 'No mainland night' : 'No extra night';
    return o.blocks.map(function (b) { return N.name(b[0]) + ' ' + nights(b[1]); }).join(', then ');
  }
  function optTags(sid, o) {
    var c = N.chosen(state, sid), t = [];
    if (c.opt.id === o.id) t.push(c.draft ? '<span class="tag draft">In route, working draft</span>' : '<span class="tag inroute">In route, your choice</span>');
    if (o.conditional) t.push('<span class="tag cond">Conditional</span>');
    var s = optStatus(sid, o.id);
    if (s === 'short') t.push('<span class="tag short">Shortlisted</span>');
    if (s === 'no') t.push('<span class="tag no">Not interested</span>');
    return t.join(' ');
  }
  function statusButtons(sid, oid) {
    if (isF()) return '';
    var c = N.chosen(state, sid), s = optStatus(sid, oid), inUse = c.opt.id === oid && !c.draft;
    return '<div class="row" role="group" aria-label="Route status">' +
      '<button class="btn st-use" data-act="use" data-s="' + sid + '" data-o="' + oid + '" data-k="use-' + sid + oid + '" aria-pressed="' + inUse + '">' + (inUse ? 'In my route' : c.opt.id === oid && c.draft ? 'Confirm as my choice' : 'Use in my route') + '</button>' +
      '<button class="btn" data-act="ostatus" data-v="short" data-s="' + sid + '" data-o="' + oid + '" data-k="short-' + sid + oid + '" aria-pressed="' + (s === 'short') + '">Shortlist</button>' +
      '<button class="btn st-no" data-act="ostatus" data-v="no" data-s="' + sid + '" data-o="' + oid + '" data-k="no-' + sid + oid + '" aria-pressed="' + (s === 'no') + '">Not interested</button></div>';
  }
  /* One look for every way of travelling: a colour, a symbol and a word. The day map lines use the same colours. */
  var TM = {
    walk: { c: '#2F6B3A', w: 'Walk', i: '<circle cx="13" cy="4" r="1.7"/><path d="M10.5 21l2.2-6.2-2.4-2.6 1.1-4.4 3.1 2.6 3 .9M10.3 8.4L7 10.2l-.9 3.6M12.7 14.8l2.6 6.2"/>' },
    car: { c: '#0066B3', w: 'Car', i: '<path d="M3.5 16.5v-4l2.2-5.2h12.6l2.2 5.2v4zM3.5 12.5h17"/><circle cx="7.5" cy="16.8" r="1.9"/><circle cx="16.5" cy="16.8" r="1.9"/>' },
    train: { c: '#1F2428', w: 'Train', i: '<rect x="6" y="3" width="12" height="13.5" rx="3"/><path d="M6 10h12M9 21l1.6-4.5M15 21l-1.6-4.5"/><circle cx="9.2" cy="13.3" r=".8"/><circle cx="14.8" cy="13.3" r=".8"/>' },
    bus: { c: '#7A4E9C', w: 'Bus', i: '<rect x="4.5" y="3.5" width="15" height="14" rx="2.5"/><path d="M4.5 11h15M7.5 17.5V20M16.5 17.5V20"/><circle cx="8" cy="14.5" r=".8"/><circle cx="16" cy="14.5" r=".8"/>' },
    ferry: { c: '#127C86', w: 'Ferry', i: '<path d="M3 14.5l2 4h14l2-4zM6.5 14.5V10h11v4.5M9.5 10V6.5h4.5l1.5 3.5"/><path d="M3 21.5c2 0 2-1 4.5-1s2.5 1 4.5 1 2-1 4.5-1 2.5 1 4.5 1"/>' },
    plane: { c: '#4A4A4A', w: 'Flight', i: '<path d="M2.5 13.5l19-6.5-2 3.2-7 3 1.6 6-2.6 1.1-3-6-4 1.5-1.6-1.2z"/>' }
  };
  function tmKind(m) { m = String(m || '').toLowerCase(); return /walk/.test(m) ? 'walk' : /car|taxi|driv/.test(m) ? 'car' : /bus|coach|shuttle/.test(m) ? 'bus' : /ferry|jetfoil|boat/.test(m) ? 'ferry' : /fl(y|ight)|plane/.test(m) ? 'plane' : 'train'; }
  function tmIcon(k) { return '<svg class="tmi" viewBox="0 0 24 24" aria-hidden="true">' + TM[k].i + '</svg>'; }
  function tmBadge(m, label) { var k = tmKind(m); return '<span class="tm" style="--tc:' + TM[k].c + '">' + tmIcon(k) + '<span>' + esc(label || MODE[m] || TM[k].w) + '</span></span>'; }
  function gmMode(k) { return k === 'walk' ? 'walking' : k === 'car' || k === 'ferry' ? 'driving' : 'transit'; }
  function dirUrl(a, b, mode) { return 'https://www.google.com/maps/dir/?api=1&origin=' + a.lat + ',' + a.lng + '&destination=' + b.lat + ',' + b.lng + '&travelmode=' + mode; }
  /* Where a base is on the map: tonight's room if it has a pin, else the airport or the area centre. */
  function basePt(b) {
    var sy = M.blocks[b] && M.blocks[b].stay ? N.stayOf(b, state) : null, p = sy && P[sy.place];
    if (p && p.lat != null) return { lat: p.lat, lng: p.lng, name: sy.name };
    if (b === 'narita' && P['narita-t1']) return { lat: P['narita-t1'].lat, lng: P['narita-t1'].lng, name: 'Narita Airport' };
    var c = centresFor([b])[0]; return c ? { lat: c.lat, lng: c.lng, name: c.name } : null;
  }
  /* A journey as a card: how you travel, from and to, the key facts spaced out, what happens one item per line, then clear links. */
  /* A car day costs nothing extra on the day: car, fuel and tolls are shared in the budget. */
  function tCost(t) { return tmKind(t.mode) === 'car' && !t.yen ? 'In the shared car budget' : t.yen == null ? 'Fare not checked' : N.yen(t.yen); }
  function transferHtml(t, compact, onTicket) {
    if (!t) return '';
    if (t.missing) return '<div class="flag">No transfer data for ' + esc(t.label) + '. This pairing is not part of a researched route. Check the stage choices.</div>';
    var leg = t.leg, k = tmKind(t.mode), ends = (t.key || '').split('>'), two = ends.length === 2, a = two ? basePt(ends[0]) : null, b = two ? basePt(ends[1]) : null;
    var h = '<article class="jcard' + (onTicket ? ' on-ticket' : '') + '" style="--tc:' + TM[k].c + '">';
    if (!onTicket) {
      var seen = {}, badges = (leg ? leg.steps.map(function (x) { return x.mode; }) : [t.mode]).filter(function (m) { var q = tmKind(m) + (MODE[m] || m); if (seen[q]) return false; seen[q] = 1; return true; });
      h += '<div class="jhead"><div class="jmodes">' + badges.map(function (m) { return tmBadge(m); }).join('') + '</div>' +
        '<p class="jroute">' + (t.customLabel ? esc(t.label) : two ? '<span>' + esc(N.name(ends[0])) + '</span><span class="jarrow" aria-hidden="true">→</span><span class="vh"> to </span><span>' + esc(N.name(ends[1])) + '</span>' : esc(t.label)) + '</p></div>';
    }
    h += '<dl class="jfacts"><div><dt>Door to door</dt><dd>' + (t.min || legSpan(t.leg) ? 'About ' + hm(t.min || legSpan(t.leg)) : 'See the steps') + '</dd></div><div><dt>Your cost</dt><dd>' + tCost(t) + '</dd></div><div><dt>How sure</dt><dd>' + (t.firm ? st(t.status) : '<span class="st st-judgement">Planning estimate</span>') + '</dd></div>' + (t.jr ? '<div><dt>JR East pass</dt><dd>Covered (judgement)</dd></div>' : '') + '</dl>';
    if (t.estNote) h += '<h4 class="jh">What happens</h4>' + noteList(t.estNote);
    if (leg) h += legBody(leg);
    else if (!t.firm && !t.estNote && !t.note) h += '<p class="small muted">Times not checked yet. ' + esc(M.transferNote || '') + '</p>';
    if (a && b) h += '<div class="jlinks"><a class="btn jbtn" href="' + ea(dirUrl(a, b, gmMode(k))) + '" target="_blank" rel="noopener">' + tmIcon(k) + '<span>Google Maps ' + (k === 'walk' ? 'walking' : gmMode(k) === 'driving' ? 'driving' : 'train and bus') + ' route: ' + esc(a.name) + ' to ' + esc(b.name) + '</span></a></div>';
    return h + '</article>';
  }
  /* A researched leg: each step with its times, platform, fare and booking, then backup and sources, all visible. */
  function legBody(leg) {
    return '<h4 class="jh">Step by step</h4><ol class="jsteps">' + leg.steps.map(function (x) {
      var k = tmKind(x.mode);
      return '<li style="--tc:' + TM[k].c + '"><div class="jt">' + (x.frequent ? '<b>Any</b><small>' + esc(x.frequent) + '</small>' : (x.dep && /^\d{1,2}:\d\d$/.test(x.dep) ? '<b>' + esc(x.dep) + '</b>' : x.dep ? '<small>see times</small>' : '') + (x.arr ? '<small>arrive ' + esc(x.arr) + '</small>' : '')) + '</div><div class="jb">' + tmBadge(x.mode, x.service || null) +
        '<p class="jfrom">' + esc(x.from || '') + (x.to ? ' <span aria-hidden="true">→</span><span class="vh"> to</span> ' + esc(x.to) : '') + '</p>' +
        (x.platform ? '<p class="small"><b>Platform:</b> ' + esc(x.platform) + '</p>' : '') +
        (x.depPlatform || x.arrPlatform ? '<p class="jpl">' + (x.depPlatform ? '<span><b>Leaves from platform ' + esc(x.depPlatform) + '</b></span>' : '') + (x.arrPlatform ? '<span>Arrives at platform ' + esc(x.arrPlatform) + '</span>' : '') + '</p>' : '') +
        (x.dep && !x.frequent && !/^\d{1,2}:\d\d$/.test(x.dep) ? '<p class="small"><b>Runs:</b> ' + esc(x.dep) + '</p>' : '') + (x.frequent ? '<p class="small">Trains run ' + esc(x.frequent) + ', so take any one' + (x.arr ? ' and reach ' + esc(x.to) + ' by ' + esc(x.arr) : '') + '.</p>' : '') + (x.startsHere ? '<p class="small muted">The train starts at this station.</p>' : '') + (x.operator ? '<p class="small muted">' + esc(x.operator) + '</p>' : '') +
        (x.fareYen ? '<p class="small"><b>Fare:</b> ' + N.yen(x.fareYen) + (x['class'] ? ', ' + esc(x['class']) : '') + '</p>' : '') +
        (x.reserve ? '<p class="small"><b>Book:</b> ' + esc(x.reserve) + '</p>' : '') + (x.pay ? '<p class="small"><b>Pay:</b> ' + esc(x.pay) + '</p>' : '') +
        (x.walkMin ? '<p class="small"><b>Walk:</b> ' + esc(x.walkMin) + ' min</p>' : '') + (x.note ? noteList(x.note, 'small') : '') +
        (x.book && N.SRC[x.book] ? '<p class="small"><a class="jbook" href="' + ea(N.SRC[x.book].url) + '" target="_blank" rel="noopener">' + esc(x.bookLabel || 'Book a seat: ' + N.SRC[x.book].title) + '</a></p>' : '') + '</div></li>';
    }).join('') + '</ol>' +
      ((leg.changes || []).length ? '<h4 class="jh">Changes and stops</h4><ul class="jchg">' + leg.changes.map(function (c) {
        return '<li><b>' + esc(c.at) + '</b><span>' + (c.stop ? 'Stop of ' + hm(c.min).trim() + '. ' : 'Change, ' + hm(c.min).trim() + ' to make it. ') + 'Arrive ' + esc(c.arrive) + (c.arrPlatform ? ' at platform ' + esc(c.arrPlatform) : '') + (c.walkMin ? ', walk about ' + esc(c.walkMin) + ' min to the other station' : '') +
          ', then ' + esc(c.next) + ' leaves ' + esc(c.leave) + (c.depPlatform ? ' from platform ' + esc(c.depPlatform) : '') + '.</span></li>';
      }).join('') + '</ul>' : '') +
      ((leg.backups || []).length ? '<h4 class="jh">If you miss it</h4>' + leg.backups.map(function (b) {
        return '<div class="jbk"><p><b>' + esc(b['for']) + '</b></p><ol>' + b.options.map(function (o) { return '<li>' + esc(o) + '</li>'; }).join('') + '</ol></div>';
      }).join('') : '') +
      '<dl class="jmore"><dt>Times valid for</dt><dd>' + esc(leg.validFor) + '</dd>' + (leg.backup && !(leg.backups || []).length ? '<dt>Backup</dt><dd>' + esc(leg.backup) + '</dd>' : '') +
      (leg.weakLink ? '<dt>Weakest link</dt><dd>' + esc(leg.weakLink) + '</dd>' : '') + (leg.lastReturn ? '<dt>Last return</dt><dd>' + esc(leg.lastReturn) + '</dd>' : '') +
      (leg.luggage ? '<dt>Luggage</dt><dd>' + esc(leg.luggage) + '</dd>' : '') + '</dl>' +
      (function () { var bk = (leg.sources || []).filter(function (id) { return /^src-book-|^src-sk-reserve$/.test(id); }), tt = (leg.sources || []).filter(function (id) { return bk.indexOf(id) < 0; });
        return (bk.length ? '<h4 class="jh">Book</h4><ul class="jsrc">' + bk.map(function (id) { var s = N.SRC[id]; return s ? '<li><a href="' + ea(s.url) + '" target="_blank" rel="noopener">' + esc(s.title) + '</a>' + (s.open ? ' <span class="small muted">' + esc(s.open) + '</span>' : '') + '</li>' : ''; }).join('') + '</ul>' : '') +
          (tt.length ? '<h4 class="jh">Timetables and sources</h4><ul class="jsrc">' + srcLinks(tt) + '</ul>' : ''); })();
  }
  function legHtml(leg) { return transferHtml({ label: leg.title, mode: leg.steps[0] && leg.steps[0].mode, min: leg.totalMin, yen: leg.fareYen, firm: true, status: leg.status, leg: leg }, true); }

  /* ---------- place cards ---------- */
  function placeWhere(id) {
    var ps = N.placeState(id, route, state), out = [];
    if (ps.scheduled && ps.scheduled.length) out.push('<span class="tag inroute">On ' + ps.scheduled.map(function (d) { return N.fmt(d); }).join(', ') + '</span>');
    else if (ps.st === 'pick' || ps.st === 'short') out.push('<span class="tag">Unassigned</span>');
    if (!ps.inRoute && !(ps.scheduled && ps.scheduled.length)) out.push('<span class="tag cond">Out of the active route</span>');
    if (ps.date && !ps.dateOk) out.push('<span class="tag no">Date ' + N.fmt(ps.date) + ' no longer fits</span>');
    (ps.scheduled || []).forEach(function (d) { var c = N.closedOn(P[id], d); if (c) out.push('<span class="tag no">Closed on ' + N.fmt(d) + '</span>'); });
    return out.join(' ');
  }
  /* On a card: one row with the day, Save and Hide. The place page keeps every button. */
  function placeActions(id, card) {
    if (isF()) return '';
    var s = state.places[id] || {}, p = P[id], blocks = [p.block].concat(p.alsoBlocks || []), matchDates = [];
    route.stays.forEach(function (st) { if (blocks.indexOf(st.block) >= 0) for (var k = 0; k <= st.nights; k++) { var d = N.add(st.checkIn, k); if (matchDates.indexOf(d) < 0 && d <= M.trip.end) matchDates.push(d); } });
    var allDates = (route.days || []).map(function (x) { return x.date; });
    var otherDates = allDates.filter(function (d) { return matchDates.indexOf(d) < 0; });
    if (s.date && matchDates.indexOf(s.date) < 0 && otherDates.indexOf(s.date) < 0) matchDates.unshift(s.date);
    var optHtml = function (list) { return list.map(function (d) { return '<option value="' + d + '"' + (s.date === d ? ' selected' : '') + '>' + N.fmt(d) + '</option>'; }).join(''); };
    var btn = function (v, label, cls) { return '<button class="btn small ' + cls + '" data-act="pstatus" data-id="' + esc(id) + '" data-v="' + v + '" data-k="p' + v + '-' + esc(id) + '" aria-pressed="' + (s.st === v) + '">' + label + '<span class="vh"> ' + esc(p.name) + '</span></button>'; };
    if (card) return '<div class="row pl-act pl-c" role="group" aria-label="My status for ' + esc(p.name) + '"><label class="vh" for="d-' + esc(id) + '">Day for ' + esc(p.name) + '</label><select id="d-' + esc(id) + '" data-bind="pdate" data-id="' + esc(id) + '" data-k="pd-' + esc(id) + '"><option value="">' + ((N.placeState(id, route, state).scheduled || []).length ? 'Day: as planned' : 'Add to a day') + '</option>' +
      (matchDates.length ? '<optgroup label="Matching trip days">' + optHtml(matchDates) + '</optgroup>' : '') + (otherDates.length ? '<optgroup label="All other trip days">' + optHtml(otherDates) + '</optgroup>' : '') + '</select>' +
      (s.st === 'pick' ? btn('pick', 'Picked', 'st-use') : btn('short', s.st === 'short' ? 'Saved' : 'Save', '')) + btn('no', s.st === 'no' ? 'Hidden' : 'Hide', 'st-no') + '</div>';
    return '<div class="row pl-act" role="group" aria-label="My status for ' + esc(p.name) + '">' +
      ['pick', 'short', 'no'].map(function (v) { return '<button class="btn small ' + (v === 'no' ? 'st-no' : v === 'pick' ? 'st-use' : '') + '" data-act="pstatus" data-id="' + esc(id) + '" data-v="' + v + '" data-k="p' + v + '-' + esc(id) + '" aria-pressed="' + (s.st === v) + '">' + { pick: 'Pick', short: 'Shortlist', no: 'Not interested' }[v] + '</button>'; }).join('') +
      '<label class="vh" for="d-' + esc(id) + '">Day for ' + esc(p.name) + '</label><select id="d-' + esc(id) + '" data-bind="pdate" data-id="' + esc(id) + '" data-k="pd-' + esc(id) + '"><option value="">' + ((N.placeState(id, route, state).scheduled || []).length ? 'Day: as planned' : 'Assign to day...') + '</option>' +
      (matchDates.length ? '<optgroup label="Matching trip days">' + optHtml(matchDates) + '</optgroup>' : '') +
      (otherDates.length ? '<optgroup label="All other trip days">' + optHtml(otherDates) + '</optgroup>' : '') +
      '</select></div>';
  }
  /* Places as photo cards with room to breathe: photo, name, town and why it is worth it. The first few show, the rest open on a tap. */
  function pcard(id) {
    var p = P[id], ph = R.photos[id];
    return '<li><button class="pcard" data-act="place" data-id="' + esc(id) + '"><span class="pcimg">' + (ph ? pimg(ph, { sizes: '(min-width: 760px) 240px, 50vw', alt: '' }) : '<span aria-hidden="true" lang="ja">' + esc((p.ja || p.name).slice(0, 1)) + '</span>') + '</span>' +
      '<span class="pcb"><b>' + esc(p.name) + '</b><small>' + esc(p.town || '') + (p.types && p.types[0] ? ' · ' + esc(p.types[0]) : '') + '</small>' + (p.special ? '<span class="pcs">' + esc(p.special) + '</span>' : '') + '</span></button></li>';
  }
  function cardGrid(ids, show) {
    ids = ids.filter(function (id) { return P[id]; }); show = show || ids.length;
    var a = ids.slice(0, show), b = ids.slice(show);
    return '<ul class="pcards">' + a.map(pcard).join('') + '</ul>' + (b.length ? '<details class="pmore"><summary>Show ' + b.length + ' more</summary><ul class="pcards">' + b.map(pcard).join('') + '</ul></details>' : '');
  }
  function parkingMapsUrl(p) {
    if (!p) return '';
    if (p.parkingLot) {
      if (p.parkingLot.url) return p.parkingLot.url;
      if (p.parkingLot.lat != null && p.parkingLot.lng != null) return 'https://www.google.com/maps/search/?api=1&query=' + p.parkingLot.lat + ',' + p.parkingLot.lng;
      if (p.parkingLot.query) return 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(p.parkingLot.query);
    }
    return p.mapsKind === 'coords' || p.lat == null ? (p.lat != null ? 'https://www.google.com/maps/search/?api=1&query=' + p.lat + ',' + p.lng : '') : N.mapsUrl(p);
  }
  function parkingInfo(id, p, isCarDay, isBed) {
    /* No car that day, so no parking warnings. */
    if (p && isCarDay === false) return { kind: 'none', cls: 'ds-pk-none', short: 'Train or walk', detail: 'Reached by train, bus, or foot on this plan.', extraDelay: false, mapsUrl: '' };
    if (!p) {
      return isCarDay === false
        ? { kind: 'none', cls: 'ds-pk-none', short: 'Train or walk', detail: 'No car planned on this day. Check nearby coin parking if driving.', extraDelay: false, mapsUrl: '' }
        : { kind: 'unk', cls: 'ds-pk-unk', short: 'Verify public lot', detail: 'Custom stop. Check exact lot on Google Maps before arriving.', extraDelay: true, mapsUrl: '' };
    }
    if (p.parkingLot && p.parkingLot.name) {
      var pl = p.parkingLot;
      /* Only a lot with a proof page may show a fee as a fact. */ var kind0 = pl.lane ? 'none' : pl.free ? 'free' : pl.warn ? 'warn' : pl.proof ? 'paid' : 'unk', cls0 = 'ds-pk-' + kind0;
      var tip0 = pl.proof || pl.lane ? '' : 'Look for a fee sign when you park';
      var sh0 = (pl.fee || 'Fee not checked') + ' \u00b7 ' + pl.name + (pl.walk ? ' (' + pl.walk + ')' : '');
      var det0 = pl.name + (pl.ja ? ' (' + pl.ja + ')' : '') + '. ' + (pl.fee || '') + (pl.walk ? ', ' + pl.walk : '') + (pl.warn ? '. ' + pl.warn : '') + (pl.note ? '. ' + pl.note : '');
      return { kind: kind0, cls: cls0, short: sh0, detail: det0, more: [pl.ja, pl.warn, pl.note, tip0].filter(Boolean).join('. '), extraDelay: !pl.easy, mapsUrl: parkingMapsUrl(p) };
    }
    var raw = (p.parking || (p.hotel && p.hotel.parking) || '').trim();
    if (!raw) {
      var cand = [p.access, p.notes, p.fee, p.hotel && p.hotel.note].filter(Boolean).join('. ');
      var parts = cand.split(/(?<=[.!?\u3002])\s+/).filter(function (s) { return /park|lot|space|car park|pull-off|garage|coin|\u99d0\u8eca/i.test(s); });
      if (parts.length) raw = parts.join(' ');
    }
    raw = raw.replace(/[;\u2014\u2013]/g, ',').trim();
    var pUrl = parkingMapsUrl(p);
    if (!raw) {
      if (id === 'fujiq-highland') return { kind: 'paid', cls: 'ds-pk-paid', short: 'Official Fuji-Q lot, fee not checked', detail: 'Official Fuji-Q Highland lot.', extraDelay: true, mapsUrl: pUrl };
      return isCarDay === false
        ? { kind: 'none', cls: 'ds-pk-none', short: 'Train or walk', detail: 'Reached by train, bus, or foot on this plan.', extraDelay: false, mapsUrl: '' }
        : { kind: 'unk', cls: 'ds-pk-unk', short: 'Verify public lot', detail: 'Public parking lot not verified yet. Tap to search in Google Maps.', extraDelay: true, mapsUrl: pUrl };
    }
    var short = '', cls = 'ds-pk-unk', kind = 'unk', extraDelay = false;
    if (/car-free|no direct.*park|park at senzu|no car access|train only|shuttle only/i.test(raw)) {
      kind = 'none'; cls = 'ds-pk-none'; short = /train only|car-free/i.test(raw) ? 'Train or walk' : 'Train / park at Senzu';
    } else if (/no dedicated|no hotel|permanently closed|no parking on the narrow|tiny pull-off|pull-off|2 to 3|3 to 5|6 spaces|centre closes|closes to cars/i.test(raw)) {
      kind = 'warn'; cls = 'ds-pk-warn'; extraDelay = true;
      short = 'Verify nearby public lot';
    } else {
      var hasFree = /\bfree\b|\u7121\u6599/i.test(raw);
      var hasPaid = /¥\s*\d|\d+\s*yen|\bpaid\b|\bcoin\b|\bpartner\b|\bvoucher\b|\bmeter\b/i.test(raw);
      if (hasFree && /^free\b/i.test(raw) && !hasPaid) {
        kind = 'free'; cls = 'ds-pk-free';
        var sp = raw.match(/~?(\d+(?:\s*to\s*\d+)?)\s*(?:car\s*)?spaces/i);
        short = sp ? 'Free lot (~' + sp[1] + ' spaces)' : isBed ? 'Free guest parking' : 'Free public lot';
        extraDelay = /busy|queue|narrow/i.test(raw);
      } else if (hasFree && hasPaid) {
        var yp0 = raw.match(/¥[\d,]+/);
        kind = 'paid'; cls = 'ds-pk-paid';
        short = yp0 ? 'Free alt or ' + yp0[0] + ' lot' : 'Public lots nearby';
        extraDelay = /busy|queue|city|coin|partner/i.test(raw);
      } else if (hasPaid) {
        kind = 'paid'; cls = 'ds-pk-paid';
        var yn = raw.match(/¥[\d,]+\/night/i), y1 = raw.match(/¥[\d,]+/);
        short = yn ? 'Paid ' + yn[0] : y1 ? 'Paid ~' + y1[0] : 'Public coin lot';
        extraDelay = true;
      } else {
        kind = 'unk'; cls = 'ds-pk-unk';
        short = /shuttle/i.test(raw) ? 'Airport / rental shuttle' : 'Verify public lot';
      }
    }
    if (p.parkingUnchecked && kind !== 'none') return { kind: 'unk', cls: 'ds-pk-unk', short: 'Parking not checked', detail: 'Not checked on an official page. Older note: ' + raw, extraDelay: extraDelay, mapsUrl: pUrl };
    return { kind: kind, cls: cls, short: short, detail: raw, extraDelay: extraDelay, mapsUrl: pUrl };
  }
  /* The fee is plain, only the name of the lot looks like a link. */
  function pkText(t) { var i = t.indexOf(' \u00b7 '); return (i > 0 ? '<b class="pk-f">' + esc(t.slice(0, i)) + '</b> \u00b7 ' : '') + '<span class="pk-l">' + esc(i > 0 ? t.slice(i + 3) : t) + '\u00a0\u2197</span>'; }
  function parkPillHtml(pk, compact) {
    if (!pk || pk.short === 'Train or walk') return '';
    var cls = (compact ? 'opark' : 'ds-park') + ' ' + pk.cls;
    if (pk.kind === 'none' && pk.mapsUrl) return '<a class="' + cls + '" href="' + ea(pk.mapsUrl) + '" target="_blank" rel="noopener">' + esc(pk.short.replace(' \u00b7 ', '. ')) + '</a>';
    if (pk.mapsUrl) {
      return '<a class="' + cls + ' ds-park-link" href="' + ea(pk.mapsUrl) + '" target="_blank" rel="noopener" title="' + esc(pk.detail) + ' (Click to open in Google Maps)"><span class="p-s">P</span><span class="vh">: </span><span>' + pkText(pk.short.replace(/\((\d+)\s?m walk\)/g, '(about $1 min walk)')) + '</span></a>';
    }
    return '<span class="' + cls + '" title="' + esc(pk.detail) + '"><span class="p-s">P</span><span class="vh">: </span><span>' + esc(pk.short) + '</span></span>';
  }
  var TYPE_LABEL = {
    architecture: 'Architecture',
    walk: 'Walk & Town',
    photo: 'Photo spot',
    nature: 'Nature & Gorge',
    transport: 'Transport & Hub',
    rail: 'Rail & Trains',
    museum: 'Museum',
    industry: 'Industry & Heritage',
    stay: 'Stay / Inn',
    food: 'Local Food',
    festival: 'Festival',
    bath: 'Onsen & Bath',
    boat: 'Boat & Ferry',
    market: 'Market',
    weather: 'Weather / Scenic',
    viewpoint: 'Viewpoint',
    cars: 'Cars & Motor',
    cafe: 'Cafe & Kissaten'
  };
  var PREF_KANJI_MAP = { '北海道': 'Hokkaido', '青森県': 'Aomori', '岩手県': 'Iwate', '宮城県': 'Miyagi', '秋田県': 'Akita', '山形県': 'Yamagata', '福島県': 'Fukushima', '茨城県': 'Ibaraki', '栃木県': 'Tochigi', '群馬県': 'Gunma', '埼玉県': 'Saitama', '千葉県': 'Chiba', '東京都': 'Tokyo', '神奈川県': 'Kanagawa', '新潟県': 'Niigata', '富山県': 'Toyama', '石川県': 'Ishikawa', '福井県': 'Fukui', '山梨県': 'Yamanashi', '長野県': 'Nagano', '岐阜県': 'Gifu', '静岡県': 'Shizuoka', '愛知県': 'Aichi', '兵庫県': 'Hyogo', '岡山県': 'Okayama', '広島県': 'Hiroshima', '香川県': 'Kagawa', '愛媛県': 'Ehime', '長崎県': 'Nagasaki', '熊本県': 'Kumamoto', '鹿児島県': 'Kagoshima', '宮崎県': 'Miyazaki' };
  var PREF_RX = /(北海道|青森県|岩手県|宮城県|秋田県|山形県|福島県|茨城県|栃木県|群馬県|埼玉県|千葉県|東京都|神奈川県|新潟県|富山県|石川県|福井県|山梨県|長野県|岐阜県|静岡県|愛知県|兵庫県|岡山県|広島県|香川県|愛媛県|長崎県|熊本県|鹿児島県|宮崎県)/;
  var BLOCK_PREF_FALLBACK = { yaizu: 'Shizuoka', ito: 'Shizuoka', 'ito-base': 'Shizuoka', numazu: 'Shizuoka', shimoda: 'Shizuoka', hamamatsu: 'Shizuoka', tokyo: 'Tokyo', 'shizuoka-tokyo': 'Tokyo', choshi: 'Chiba', sawara: 'Chiba', soga: 'Chiba', mito: 'Ibaraki', hitachi: 'Ibaraki', daigo: 'Ibaraki', kofu: 'Yamanashi', aikawa: 'Niigata', okayama: 'Kagawa', onomichi: 'Ehime', kobe: 'Hyogo', nagasaki: 'Nagasaki', kumamoto: 'Kumamoto', kagoshima: 'Kagoshima', miyazaki: 'Miyazaki' };
  function placePrefecture(p) {
    if (!p) return '';
    var m = String(p.address || '').match(PREF_RX);
    if (m && PREF_KANJI_MAP[m[1]]) return PREF_KANJI_MAP[m[1]];
    if (/静岡市|静岡県/.test(p.address || '') || p.id === 'yaizu-tamiya-hq' || p.id === 'ito-gakunan-train') return 'Shizuoka';
    if (/横須賀|神奈川県/.test(p.address || '')) return 'Kanagawa';
    if (/日立/.test(p.address || '')) return 'Ibaraki';
    return BLOCK_PREF_FALLBACK[p.block] || '';
  }
  var DISC_REGIONS = [
    { key: 'kanto', label: 'Chiba & Ibaraki', c: '#E3B505' },
    { key: 'fukushima', label: 'Fukushima & Miyagi', c: '#D97706' },
    { key: 'iwate', label: 'Iwate', c: '#3D4F9A' },
    { key: 'north', label: 'Akita & Aomori', c: '#B5423A' },
    { key: 'yamagata', label: 'Yamagata & Shonai', c: '#4F8A3C' },
    { key: 'sado', label: 'Sado Island', c: '#B8902A' },
    { key: 'niigata', label: 'Niigata Mainland', c: '#2E7D32' },
    { key: 'gunma', label: 'Gunma, Nagano & Fuji', c: '#2F5D9B' },
    { key: 'shizuoka', label: 'Shizuoka & Izu', c: '#E07B1E' },
    { key: 'tokyo', label: 'Tokyo', c: '#6DA544' },
    { key: 'kyushu', label: 'Kyushu (solo flight opt)', c: '#D97706' },
    { key: 'setouchi', label: 'Setouchi & Chichibu (solo alt)', c: '#64748B' }
  ];
  var DISC_REG_MAP = {}; DISC_REGIONS.forEach(function (r) { DISC_REG_MAP[r.key] = r; });
  var DROPPED_BLOCKS = { toyama: 1, kanazawa: 1, nagoya: 1, takayama: 1 };
  function placeRegionGroup(p) {
    if (!p) return DISC_REG_MAP.kanto;
    var pref = placePrefecture(p), b = p.block || '';
    if (DROPPED_BLOCKS[b] || /^(Toyama|Ishikawa|Aichi|Gifu)$/.test(pref)) return { key: 'archive', label: 'Dropped Regions (Chubu)', c: '#78716C' };
    if (/^(ryotsu|ogi|aikawa|sado)$/.test(b)) return DISC_REG_MAP.sado;
    if (pref === 'Chiba' || pref === 'Ibaraki') return DISC_REG_MAP.kanto;
    if (pref === 'Tokyo' || pref === 'Kanagawa') return DISC_REG_MAP.tokyo;
    if (pref === 'Fukushima' || pref === 'Miyagi' || pref === 'Tochigi') return DISC_REG_MAP.fukushima;
    if (pref === 'Iwate') return DISC_REG_MAP.iwate;
    if (pref === 'Akita' || pref === 'Aomori') return DISC_REG_MAP.north;
    if (pref === 'Yamagata') return DISC_REG_MAP.yamagata;
    if (pref === 'Niigata') return DISC_REG_MAP.niigata;
    if (pref === 'Gunma' || pref === 'Nagano' || pref === 'Yamanashi') return DISC_REG_MAP.gunma;
    if (pref === 'Shizuoka') return DISC_REG_MAP.shizuoka;
    if (/^(Nagasaki|Kumamoto|Kagoshima|Miyazaki)$/.test(pref)) return DISC_REG_MAP.kyushu;
    return DISC_REG_MAP.setouchi;
  }
  var PLACE_CATS = {
    activity: { key: 'activity', label: 'Activity', short: 'Activity', c: '#6A4C86' },
    shop: { key: 'shop', label: 'Shop / Roadside', short: 'Shop / Roadside', c: '#1F6F78' },
    sight_quick: { key: 'sight_quick', label: 'Quick sight (pic & go)', short: 'Quick sight', c: '#2F5D9B' },
    sight_deep: { key: 'sight_deep', label: 'Walk / Museum (>20m)', short: 'Walk / Museum', c: '#4F6B2A' },
    meal: { key: 'meal', label: 'Food (meal)', short: 'Meal', c: '#B0502A' },
    snack: { key: 'snack', label: 'Dessert / snack', short: 'Dessert / snack', c: '#A63D64' }
  };
  var CAT_IDS = {
    activity: 'fujiq-highland aizu-nasu-buggy-park gunma-agattan-railbike odate-railbike tabayama-roller-slide sado-tarai-yajima sado-tarai-shukunegi sado-tarai-rikiya sado-dragon-cave sado-tatakokan sado-senkaku tokyo-daikanyama-tsite hachimantai-shin-tamagawa hijiori-caldera-onsenkan minakami-hoshi-onsen senzu-station okuoikojo-station tsuruoka-tenjin yamanashi-hottarakashi yamanashi-makiba-park ibusuki-saraku nagasaki-gunkanjima-port'.split(' '),
    shop: 'juniko-kasose-ikayakimura hijiori-onsen-market hachinohe-tatehana hachinohe-mutsuminato nakaminato-market hokota-melon-no-mori niigata-ponshukan matsunoyama-uonuma-sato oirase-garlic-center-takko aomori-aspam karuizawa tsuchizaki-selion karuizawa-ginza'.split(' '),
    snack: 'aizu-nasu-candy-castle aizu-nasu-cheese-garden aizu-nasu-minamigaoka hirosaki-taisho-roman hirosaki-apple-park hitachi-station ito-sweet-house-wakaba sado-coffee-hiyoriyama shizuoka-foret-chameikan tokyo-jinbocho yamanashi-seisen-ryo'.split(' '),
    meal: 'morioka-azumaya-ekimae morioka-azumaya-honten osawa-marukan-shokudo oshu-gyusho-ogata yonezawa-beef-tokiwa yonezawa-beef-bekoya niigata-ootoya-meike shizuoka-ootoya-kakitagawa tokyo-ootoya-etchujima sado-shikisai-ajiyoshi ito-mishima-sakuraya yaizu-nagisa yaizu-uogashi-shokudo fujieda-rairaitei tokyo-biryani-osawa tokyo-unatetsu morioka-wakana nyuto-sato-yosuke-honten karuizawa-oginoya-yokokawa nagasaki-shinchi'.split(' '),
    sight_quick: 'narita-toho-shrine oarai-isosaki hitachi-hoshiimo-shrine hitachi-sakatsura-shrine hitachi-izura-rokkakudo hitachi-ryujin-bridge aizu-sazaedo zao-okama oirase-hakka-pass oirase-kankodai hirosaki-tomita-shimizu tsugaru-tsuru-no-maihashi juniko-senjojiki-coast chokai-sanjin-water chokai-dohara-falls morioka-daiji-shimizu iwate-kanazawa-shimizu niigata-bandai-bridge sado-onogame sado-donden sado-benkei-rock ryotsu-iwakubi-tanada matsunoyama-hoshitoge matsunoyama-misashima-station tsutsuishi-station niigata-ryugakubo gunma-hakoshima-spring karuizawa-kumoba fujinomiya-jinba-falls okutama-ogouchi-dam yonezawa-shirakawa-submerged ryogoku-tsuribashi yaizu-shimada-horaibashi shimizu-nihondaira shimizu-miho mishima-skywalk ogi-pillow-lava hachinohe-samekado-lighthouse sakata-maruike-sama daigo-tsukimachi-waterfall mito-art-tower tokyo-st-marys urayama-dam mishima-kakitagawa karuizawa-shiraito-falls karuizawa-megane-bridge yamanashi-jr-highest yamanashi-higashizawa-bridge kagoshima-shiroyama'.split(' ')
  };
  var CAT_ANCHORS = 'narita-t1 niigata-port-terminal sado-ryotsu-port sado-ogi-port naoetsu-port doai-ropeway-base shimoda-station hamamatsu-station chichibu-station'.split(' ');
  function placeCategory(id, p, isBed, custom) {
    if (isBed || CAT_ANCHORS.indexOf(id) >= 0) return null;
    var ov = state && state.stopCat && state.stopCat[id];
    if (ov && PLACE_CATS[ov]) return PLACE_CATS[ov];
    if (custom) {
      if (custom.type === 'food') return /cafe|sweet|dessert|bakery|snack|ice cream|cake|coffee|tea/i.test(custom.name || '') ? PLACE_CATS.snack : PLACE_CATS.meal;
      return PLACE_CATS.sight_quick;
    }
    if (!p) return null;
    var t = p.types || [], txt = (p.name || '') + ' ' + (p.special || '');
    if (CAT_IDS.activity.indexOf(id) >= 0 || ((t.indexOf('bath') >= 0 || t.indexOf('boat') >= 0 || t.indexOf('festival') >= 0) && id !== 'hijiori-onsen-market' && id !== 'ito-tokaikan') || /(?:buggy|railbike|roller slide|amusement park|tub boat|tarai-bune|boat tour|morning cruise|day-use bath)/i.test(txt)) return PLACE_CATS.activity;
    if (/^(?:michi-|mh-)/.test(id) || CAT_IDS.shop.indexOf(id) >= 0 || t.indexOf('market') >= 0 || /michi-no-eki|roadside station|manhole card|souvenir|shotengai|ponshukan|uonuma no sato|garlic center/i.test(txt)) return PLACE_CATS.shop;
    if (CAT_IDS.snack.indexOf(id) >= 0 || (t.indexOf('cafe') >= 0 && id !== 'daigo-tsukimachi-waterfall' && id !== 'karuizawa-kyu-mikasa') || (t.indexOf('food') >= 0 && id !== 'osawa-marukan-shokudo' && id !== 'ichinoseki-genbikei-kakko' && /sweet|bakery|cheesecake|apple pie|soft serve|dairy|parlour|tea room|kissaten|coffee|cake|candy|gelato|pudding|pastry|dessert|snack/i.test(txt))) return PLACE_CATS.snack;
    if (CAT_IDS.meal.indexOf(id) >= 0 || (t.indexOf('food') >= 0 && !/^(?:ichinoseki-genbikei-kakko|tokyo-yanaka|tokyo-monzen-nakacho|tokyo-koenji|tokyo-tateishi|tokyo-shimbashi-ekimae)$/.test(id))) return PLACE_CATS.meal;
    if (CAT_IDS.sight_quick.indexOf(id) >= 0 || (t.indexOf('museum') < 0 && !/trail|hike|gorge|climb|steps|castle|village|park|garden|ruins|mine|prison|detention/i.test(txt) && defaultStayMin(id, p, false, null) <= 35)) return PLACE_CATS.sight_quick;
    return PLACE_CATS.sight_deep;
  }
  function catPillHtml(cat) {
    if (!cat) return '';
    return '<span class="cat-pill cat-' + cat.key + '">' + esc(cat.label) + '</span>';
  }
  function catCtrlHtml(id, cat, label) {
    if (!cat) return '';
    if (isF()) return catPillHtml(cat);
    var keys = ['activity', 'shop', 'sight_quick', 'sight_deep', 'meal', 'snack'];
    return '<select class="cat-sel cat-' + cat.key + '" data-bind="stop-cat" data-id="' + esc(id) + '" data-k="cat-' + esc(id) + '" aria-label="Category for ' + esc(label || 'stop') + '">' +
      keys.map(function (ck) { var c = PLACE_CATS[ck]; return '<option value="' + ck + '"' + (ck === cat.key ? ' selected' : '') + '>' + esc(c.label) + '</option>'; }).join('') +
      '</select>';
  }
  function stayMeals(stay, p) {
    if (!stay) return { breakfast: false, dinner: false, bText: 'No hotel stay', dText: 'No hotel stay', stayBadge: '', stayCls: 'hm-none' };
    var nm = stay.name || (p && p.name) || 'Hotel';
    var blob = [nm, stay.rateNote, stay.room, p && p.special, p && p.notes, p && p.hotel && p.hotel.rateNote].filter(Boolean).join(' ');
    var bfOnlyPlan = /breakfast-only/i.test(blob);
    var hasFullMeals = !bfOnlyPlan && (/okukujikan|itoen|maruya|hatoya|hamasenso|genbei|kyukamura|shirakawaya|miharuya/i.test(nm) || /half-board|dinner buffet|dinner and breakfast|breakfast and dinner/i.test(blob));
    if (hasFullMeals && /rate for that night is not checked/i.test(stay.rateNote || '')) {
      return { breakfast: true, dinner: true, bText: 'Breakfast planned (' + nm + '), check the rate', dText: 'Dinner planned (' + nm + '), check the rate', stayBadge: 'Meals: Dinner and breakfast planned, check the rate', stayCls: 'hm-both' };
    }
    if (hasFullMeals) {
      return { breakfast: true, dinner: true, bText: 'Breakfast included (' + nm + ')', dText: 'Dinner included (' + nm + ')', stayBadge: 'Meals: Dinner & breakfast included', stayCls: 'hm-both' };
    }
    if (bfOnlyPlan) {
      return { breakfast: true, dinner: 'opt', bText: 'Breakfast included (' + nm + ')', dText: 'Optional hotel half-board dinner (' + nm + ') or dine out', stayBadge: 'Meals: Breakfast incl. (dinner optional)', stayCls: 'hm-bf' };
    }
    if (/toyoko inn|route-inn|fujisan station hotel|kuretake|free breakfast|free buffet breakfast|with breakfast/i.test(blob)) {
      return { breakfast: true, dinner: false, bText: 'Free breakfast included (' + nm + ')', dText: 'No hotel dinner (eat out)', stayBadge: 'Meals: Free breakfast included', stayCls: 'hm-bf' };
    }
    return { breakfast: false, dinner: false, bText: 'No hotel breakfast (room only)', dText: 'No hotel dinner (room only)', stayBadge: 'Meals: Room only (eat out)', stayCls: 'hm-none' };
  }
  function placeCard(id, opts) {
    var p = P[id]; if (!p) return '';
    opts = opts || {};
    var h = p.hotel, pref = !opts.full ? placePrefecture(p) : '', regG = !opts.full ? placeRegionGroup(p) : null;
    var hasPh = !!R.photos[id];
    var pc = placeCategory(id, p, !!h, null);
    var catChip = pc ? catPillHtml(pc) + ' ' : (h ? '<span class="cat-pill cat-stay">Stay / Ryokan</span> ' : '');
    var heroHead = '';
    if (!opts.nophoto) {
      heroHead = opts.full && hasPh ? photo(id) : cover(p);
    }
    return '<article class="place' + (hasPh ? ' has-photo' : ' no-photo') + (!opts.full ? ' is-clickable" data-card-place="' + esc(id) + '" tabindex="0" role="button"' : '"') + ' id="pl-' + esc(id) + '">' + heroHead + '<div class="bd">' +
      '<h4>' + esc(p.name) + '<span class="ja" lang="ja">' + esc(p.ja) + '</span></h4>' +
      '<p class="meta">' + (pref ? '<span class="loc-pill">' + esc(pref) + '</span>' : '') + '<span>' + esc(p.town) + '</span> ' + catChip + (p.tabelog ? '<span class="tb-badge">Tabelog ' + Number(p.tabelog).toFixed(2) + '</span> ' : '') + (opts.full ? ' <span class="tag">' + esc(FIT[p.fit] || p.fit) + '</span> ' + st(p.status) + (p.isNew ? ' <span class="tag rec">New lead</span>' : '') + ' ' + p.types.map(function (t) { return '<span class="tag">' + esc(t) + '</span>'; }).join(' ') : ' <span class="tag">' + esc(TYPE_LABEL[p.types[0]] || p.types[0] || '') + '</span>' + (/unverified|unknown/.test(p.status) ? st(p.status) : '')) + '</p>' +
      '<p>' + esc(p.special) + '</p>' +
      (opts.full && p.blogNote ? '<p class="small" style="color:var(--sea)"><b>Local blog note:</b> ' + esc(p.blogNote) + '</p>' : '') +
      '<dl class="facts">' +
      (opts.full && p.tabelogNote ? '<dt>Tabelog</dt><dd>' + esc(p.tabelogNote) + '</dd>' : '') +
      (opts.full && p.time ? '<dt>Time</dt><dd>' + esc(p.time) + '</dd>' : '') + (opts.full && p.fee ? '<dt>Fee</dt><dd>' + esc(p.fee) + '</dd>' : '') + (p.hours ? '<dt>Hours</dt><dd>' + esc(p.hours) + '</dd>' : '') +
      (p.closed ? '<dt>Closed</dt><dd>' + esc(p.closed.note || '') + '</dd>' : '') + (opts.full && p.effort ? '<dt>Return</dt><dd>' + esc(p.effort) + '</dd>' : '') +
      (opts.full && p.access ? '<dt>Access</dt><dd>' + esc(p.access) + '</dd>' : '') +
      (function () { var pk = parkingInfo(id, p, null, !!h); return '<dt>Parking</dt><dd>' + parkPillHtml(pk, false) + ' ' + esc(!opts.full ? '' : pk.more != null ? pk.more : pk.detail) + (opts.full && parkingMapsUrl(p) ? ' <a href="' + ea(parkingMapsUrl(p)) + '" target="_blank" rel="noopener">Open lot in Google Maps</a>' : '') + '</dd>'; }()) +
      (opts.full && p.order ? '<dt>Order</dt><dd>' + esc(p.order).replace(/[\u3040-\u30ff\u3400-\u9fff][\u3005\u3040-\u30ff\u3400-\u9fff]*/g, '<span lang="ja">$&</span>') + '</dd>' : '') +
      (opts.full && p.backup ? '<dt>Backup</dt><dd>' + esc(p.backup) + '</dd>' : '') + (opts.full && p.photoTip ? '<dt>Photo</dt><dd>' + esc(p.photoTip) + '</dd>' : '') +
      (h && !opts.full && h.toilet ? '<dt>Toilet</dt><dd>' + esc(h.toilet) + (h.toilet === 'shared' ? ' <span class="tag no">Shared toilet</span>' : '') + '</dd>' : '') +
      (h && !opts.full && h.washer ? '<dt>Laundry</dt><dd>' + esc(h.washer) + '</dd>' : '') + (h && !opts.full && h.rateYen ? '<dt>' + (h.group ? 'Your third a night' : 'Rate') + '</dt><dd>' + N.yen(h.rateYen) + '</dd>' : '') +
      (h && opts.full ? '<dt>Room</dt><dd>' + esc(h.room || 'not stated') + '</dd><dt>Toilet</dt><dd>' + esc(h.toilet || '?') + (h.toilet === 'shared' ? ' <span class="tag no">Shared toilet</span>' : '') + '</dd><dt>Bath</dt><dd>' + esc(h.bath || '?') + '</dd><dt>Laundry</dt><dd>' + esc(h.washer || '?') + (h.drying ? ', ' + esc(h.drying) : '') + '</dd>' + (h.rateYen ? '<dt>' + (h.group ? 'Your third a night' : 'Rate') + '</dt><dd>' + N.yen(h.rateYen) + ' ' + esc(h.rateNote || '') + '</dd>' : '') + (h.checkin ? '<dt>Check-in</dt><dd>' + esc(h.checkin) + '</dd>' : '') + (h.booking ? '<dt>Book</dt><dd><a href="' + ea(h.booking) + '" target="_blank" rel="noopener">Direct booking page</a></dd>' : '') : '') +
      (opts.full ? '<dt>Address</dt><dd lang="ja">' + esc(p.address) + '</dd>' : '') + '</dl>' +
      '<p class="row">' + (opts.full ? fullLink(id, 'small primary') + '<a class="btn small" href="' + ea(N.mapsUrl(p)) + '" target="_blank" rel="noopener">Open in Google Maps' + (p.mapsKind === 'area' ? ' (area overview)' : p.mapsKind === 'coords' ? ' (exact point)' : '') + '</a>' : '<button class="btn quiet small" data-act="place" data-id="' + esc(id) + '">Details, map and sources</button>') + '</p>' +
      (opts.full ? (/approx/i.test(p.coordSource) ? '<p class="small"><span class="st st-unverified">Pin approximate</span> ' + esc(p.coordSource) + '</p>' : '<p class="small muted">Pin: ' + esc(p.coordSource) + '</p>') : '') +
      (opts.full && p.notes ? '<p class="small">' + esc(p.notes) + '</p>' : '') +
      (opts.full ? '<h4>Sources</h4><ul class="small ticks">' + srcLinks(p.sources) + '</ul>' : '') +
      '<p class="where">' + placeWhere(id) + '</p></div>' + (isF() ? '' : '<div class="acts">' + placeActions(id, !opts.full) + '</div>') + '</article>';
  }
  var sheetPrev = null;
  /* C7 part 2: choose the hotel for a base (from the sheet of a hotel place, or the Nights table) */
  function hotelPickBtn(p) {
    if (isF() || !p.hotel) return '';
    var bs = [p.block].concat(p.alsoBlocks || []).filter(function (b, i, a) { return M.blocks[b] && a.indexOf(b) === i; });
    var live = bs.filter(function (b) { return !route || route.stays.some(function (s) { return s.block === b; }); });
    function back(b) { return ' <button class="btn quiet small" data-act="hotel-pick" data-b="' + esc(b) + '" data-id="">Back to the draft stay in ' + esc(N.name(b)) + '</button>'; }
    if (p.hotel.notForTrip) return '<p class="small muted hotel-pick">Not offered as your hotel: ' + esc(p.hotel.notForTrip) +
      bs.filter(function (b) { return state.hotel && state.hotel[b] === p.id; }).map(back).join('') + '</p>';
    if (!bs.length) return '';
    if (!live.length) return '<p class="small muted hotel-pick">This hotel is for ' + esc(bs.map(function (b) { return N.name(b); }).join(' or ')) + ', which is not on your route now.</p>';
    return '<p class="hotel-pick">' + live.map(function (b) {
      var pick = N.hotelOk(b, state.hotel && state.hotel[b]) ? state.hotel[b] : '', on = pick === p.id, draft = !pick && M.blocks[b].stay.place === p.id, where = esc(N.name(b));
      return '<button class="btn' + (on || draft ? '' : ' primary') + '" data-act="hotel-pick" data-b="' + esc(b) + '" data-id="' + esc(p.id) + '" aria-pressed="' + (on || draft) + '">' +
        (on ? 'Your hotel in ' + where : draft ? 'Draft stay in ' + where : 'Use as my hotel in ' + where) + '</button>' + (on ? back(b) : '');
    }).join(' ') +
      '<span class="small muted"> Laundry here: ' + esc(N.washShort(p.hotel.washer, p.hotel.laundryService)) + '. The laundry rule and budget use the hotel you choose.</span></p>';
  }
  /* The pin itself comes first (!3d !4d, or a query with numbers). The part after @ is only the middle of the screen. */
  function parseMapsLatLng(url) {
    var s = String(url || ''); try { s = decodeURIComponent(s); } catch (e) { /* keep as it is */ }
    var n = '(-?\\d+(?:\\.\\d+)?)', m = new RegExp('!3d' + n + '!4d' + n).exec(s) || new RegExp('[?&](?:q|query|ll|destination)=' + n + ',\\s*\\+?' + n).exec(s) || new RegExp('/(?:place|search|dir)/' + n + ',\\s*\\+?' + n).exec(s) || new RegExp('^\\s*' + n + '\\s*,\\s*' + n + '\\s*$').exec(s) || new RegExp('@' + n + ',' + n).exec(s);
    if (!m) return null;
    var la = +m[1], ln = +m[2];
    if (!isFinite(la) || !isFinite(ln) || la < 20 || la > 50 || ln < 120 || ln > 155) return null;
    return { lat: +la.toFixed(5), lng: +ln.toFixed(5) };
  }
  function baseZoneHtml(day, nextDay) {
    if ([day, nextDay].some(function (d) { return d && (d.type === 'flight' || d.type === 'arrival' || d.transfer && tmKind(d.transfer.mode) === 'plane'); })) return '';
    var bz = N.bestBaseZone && N.bestBaseZone(day, nextDay, state);
    if (!bz) return '';
    return '<details class="ds-base-zone" data-optkey="bz:' + esc(day.date) + '"><summary><span>Best base area (5 km radius)</span><small>' + (bz.overlap ? 'Overlap fits within 5 km of both' : bz.spanKm + ' km between end &amp; next start') + '</small></summary>' +
      '<div class="ds-bz-in"><p class="small">Balanced between tonight\'s last stop (<b>' + esc(bz.endStop) + '</b>, ~' + bz.distEndKm + ' km away) and tomorrow\'s first stop (<b>' + esc(bz.nextStop) + '</b>, ~' + bz.distNextKm + ' km away).' + (bz.curStayKm != null ? ' Tonight\'s stay sits ~' + bz.curStayKm + ' km from this hub.' : '') + '</p>' +
      '<a class="btn small primary" href="' + ea(bz.mapsUrl) + '" target="_blank" rel="noopener">Search hotels in this 5 km area\u00a0\u2197</a></div></details>';
  }
  function customHotelEditor(block, optKey) {
    if (isF() || !block || !M.blocks[block]) return '';
    var ch = (state.customHotel && state.customHotel[block]) || {};
    var on = !!(ch && ch.name);
    var wk = optKey || ('ch:' + block);
    return '<details class="ch-form-wrap" data-optkey="' + esc(wk) + '"' + (on ? ' open' : '') + '><summary>' + (on ? '\u2713 Custom stay: ' + esc(ch.name) : '+ Use my own hotel / Google Maps link') + '</summary>' +
      '<form class="ch-form" data-b="' + esc(block) + '">' +
      '<label class="ch-f"><span>Hotel name</span><input name="name" type="text" required value="' + esc(ch.name || '') + '"></label>' +
      '<label class="ch-f"><span>Google Maps link</span><input name="url" type="url" value="' + esc(ch.url || '') + '"></label>' +
      '<div class="ch-row2"><label class="ch-f"><span>Latitude, optional</span><input name="lat" type="number" step="any" value="' + (ch.lat != null ? esc(ch.lat) : '') + '"></label><label class="ch-f"><span>Longitude, optional</span><input name="lng" type="number" step="any" value="' + (ch.lng != null ? esc(ch.lng) : '') + '"></label></div>' +
      '<div class="ch-row2"><label class="ch-f"><span>Yen each, per night</span><input name="rateYen" type="number" min="0" step="100" value="' + (ch.rateYen != null ? esc(ch.rateYen) : '') + '"></label>' +
      '<label class="ch-f"><span>Laundry</span><select name="washer"><option value="unknown"' + (!ch.washer || ch.washer === 'unknown' ? ' selected' : '') + '>Not known</option><option value="inroom"' + (ch.washer === 'inroom' ? ' selected' : '') + '>In-room washer</option><option value="coin"' + (ch.washer === 'coin' ? ' selected' : '') + '>Coin laundry</option><option value="none"' + (ch.washer === 'none' ? ' selected' : '') + '>No laundry</option></select></label></div>' +
      '<label class="small ch-hb"><input type="checkbox" name="halfBoard" value="1"' + (ch.halfBoard ? ' checked' : '') + '> Half-board dinner &amp; breakfast included</label>' +
      '<div class="row"><button type="submit" class="btn small primary">Save custom stay</button>' + (on ? '<button type="button" class="btn small danger" data-act="custom-hotel-del" data-b="' + esc(block) + '">Revert to default</button>' : '') + '</div>' +
      '<p class="small muted">A long Google Maps link fills in the position by itself. A short maps.app.goo.gl link does not, so type the latitude and longitude to see the hotel on the route map.</p>' +
      '</form></details>';
  }
  function hotelSelect(block) {
    if (isF()) return '';
    var base = M.blocks[block].stay, hs = N.hotelsFor(block).filter(function (p) { return p.id !== base.place; }), cur = N.hotelOk(block, state.hotel && state.hotel[block]) ? state.hotel[block] : '';
    if (!hs.length) return '';
    return '<label class="f small" for="ht-' + block + '">Choose the hotel<span class="vh"> in ' + esc(N.name(block)) + '</span></label><select class="ht-sel" id="ht-' + block + '" data-bind="hotel" data-b="' + block + '">' +
      '<option value=""' + (cur ? '' : ' selected') + '>Draft stay: ' + esc(base.name) + '</option>' +
      hs.map(function (p) { return '<option value="' + esc(p.id) + '"' + (cur === p.id ? ' selected' : '') + '>' + esc(p.name) + ' (' + esc(N.washShort(p.hotel.washer, p.hotel.laundryService)) + ')</option>'; }).join('') + '</select>';
  }
  function openPlace(id) {
    if (P[id] && P[id].own) { FD().openEdit(id); return; }
    sheetPrev = sheet.open && sheetFn ? sheetFn : null;
    var back = sheetPrev;
    openSheet(function () { var p = P[id]; return sheetHead(p.name, '<span lang="ja">' + esc(p.ja) + '</span>') + '<div class="sheet-body">' + (back ? '<p><button class="btn small" data-act="sheet-back">Back</button></p>' : '') + FD().goodOn(id) + placeCard(id, { full: true }) + hotelPickBtn(p) + '</div>'; });
  }
  /* Photos and links for the places named in an option bullet */
  function officialSrc(p) { var best = null; (p.sources || []).forEach(function (sid) { var x = N.SRC[sid]; if (x && !best && (x.status === 'pub2027' || x.status === 'official-latest')) best = x; }); return best; }
  function refList(sid, oid, k, i) {
    var rf = M.refs && M.refs[sid + '.' + oid], ids = (rf && rf[k] && rf[k][i] || []).filter(function (id) { return P[id]; });
    if (!ids.length) return '';
    return '<ul class="refs">' + ids.map(function (id) {
      var p = P[id], ph = R.photos[id], off = officialSrc(p);
      return '<li class="ref">' + (ph ? '<img src="' + esc(ph.local ? ph.local.card : ph.src.replace('/960px-', '/330px-')) + '" alt="' + esc(ph.caption) + '" width="88" height="66" loading="lazy" decoding="async" onerror="this.remove()">' : '') + '<span class="rt" aria-hidden="true">No photo yet</span>' +
        '<div class="rb"><button class="btn quiet small" data-act="place" data-id="' + esc(id) + '">' + esc(p.name) + '</button>' +
        '<span class="rl"><a class="btn small" href="' + ea(N.mapsUrl(p)) + '" target="_blank" rel="noopener" aria-label="Google Maps: ' + esc(p.name) + '">Map</a>' + (off ? '<a class="btn small" href="' + ea(off.url) + '" target="_blank" rel="noopener" aria-label="Official page: ' + esc(p.name) + '">Official page</a>' : '') + '</span>' +
        (ph ? '<span class="cr">Photo: ' + esc(ph.author) + ', ' + esc(ph.license) + ', <a href="' + ea(ph.page) + '" target="_blank" rel="noopener">Commons</a></span>' : '') + '</div></li>';
    }).join('') + '</ul>';
  }

  /* ---------- sheet ---------- */
  function sheetHead(title, sub) { return '<div class="sheet-head"><h2 id="sheet-title">' + esc(title) + (sub ? ' <span class="small muted" style="font-weight:400">' + sub + '</span>' : '') + '</h2><button class="btn" data-act="close" aria-label="Close">Close</button></div>'; }
  function openSheet(fn) { if (!sheet.open) sheetFrom = keySel(document.activeElement); sheetFn = fn; sheet.innerHTML = fn(); sheetLevels(sheet); if (!sheet.open) sheet.showModal(); sheet.scrollTop = 0; mountMaps(sheet); var f = sheet.querySelector('h2'); if (f) { f.setAttribute('tabindex', '-1'); f.focus(); } }
  var sheetFrom = '';
  function closeSheet() { if (sheet.open) sheet.close(); sheetFn = null; pending = null; }
  sheet.addEventListener('close', function () { sheetFn = null; pending = null; sheetPrev = null; var k = sheetFrom; sheetFrom = ''; if (k) setTimeout(function () { if (!sheet.open && (!document.activeElement || document.activeElement === document.body)) refocus(main, k); }, 0); });

  function optionSheet(sid, oid) {
    var stage = N.STAGE[sid], o = N.option(stage, oid), pv = N.preview(state, sid, oid), bl = blocksOf(o);
    var my = pv.after.stays.filter(function (s) { return s.stage === sid; });
    var tr = pv.after.days.filter(function (x) { return x.transfer && bl.some(function (b) { return x.transfer.key.split('>').indexOf(b) >= 0; }); });
    var notes = R.notes.filter(function (n) { return bl.indexOf(n.block) >= 0; });
    var html = sheetHead(o.label, '<span lang="ja">' + esc(o.ja) + '</span>') + '<div class="sheet-body stack">' + photo(o.photo) +
      '<p>' + optTags(sid, o) + '</p><p><b>' + esc(o.verdict) + '</b></p>' + statusButtons(sid, oid) +
      '<p class="small muted">Opening this sheet does not change your route. Use in my route shows what moves before anything changes.</p>' +
      '<div class="two"><div><h3>What you gain</h3><ul class="ticks">' + o.gains.map(function (g, i) { return '<li>' + esc(g) + refList(sid, oid, 'g', i) + '</li>'; }).join('') + '</ul></div>' + (o.loses.length ? '<div><h3>What you give up</h3><ul class="ticks">' + o.loses.map(function (g, i) { return '<li>' + esc(g) + refList(sid, oid, 'l', i) + '</li>'; }).join('') + '</ul></div>' : '') + '</div>' +
      '<dl class="facts">' + (isF() ? '' : '<dt>Best for you if</dt><dd>' + esc(o.bestIf) + '</dd>') + '<dt>Nights</dt><dd>' + esc(basesText(o)) + '</dd><dt>Cost</dt><dd>' + esc(o.cost) + '</dd><dt>Extra time</dt><dd>' + esc(o.time) + '</dd><dt>Hotel moves</dt><dd>' + o.moves + '</dd>' + (o.weak ? '<dt>Weakest link</dt><dd>' + esc(o.weak) + '</dd>' : '') + (o.later ? '<dt>Later stages</dt><dd>' + esc(o.later) + '</dd>' : '') + '</dl>' +
      (my.length ? '<h3>Dates if you use it</h3><ul class="ticks">' + my.map(function (s) { return '<li>' + esc(N.name(s.block)) + ': ' + N.fmt(s.checkIn) + ' to ' + N.fmt(s.checkOut) + ', ' + nights(s.nights) + '</li>'; }).join('') + '</ul>' + (pv.after.balance ? '<p class="flag warn small">With this option alone the route has ' + pv.after.total + ' nights. Use in my route offers a night change to rebalance.</p>' : '') : '') +
      (tr.length ? '<h3>Transfers</h3>' + tr.map(function (x) { return '<p class="small" style="margin:8px 0 0"><b>' + N.fmt(x.date) + '</b></p>' + transferHtml(x.transfer, true); }).join('') : '');
    bl.forEach(function (b) {
      var ps = R.places.filter(function (p) { return p.block === b || (p.alsoBlocks || []).indexOf(b) >= 0; }).sort(function (a, c) { return 'hgdo'.indexOf(a.fit[0]) - 'hgdo'.indexOf(c.fit[0]); });
      var plan = M.plans[b];
      html += '<details' + (bl.length === 1 ? ' open' : '') + '><summary>' + esc(N.name(b)) + ': ' + ps.length + ' researched places</summary><div class="in">' +
        (plan ? '<h4>Day plans here</h4><ul class="plan-lines">' + [plan.arrive].concat(plan.days || []).filter(Boolean).map(function (t) { return '<li>' + esc(t.title) + '</li>'; }).join('') + '</ul>' : '') +
        '<h4>Places</h4>' + cardGrid(ps.map(function (p) { return p.id; }), 6) +
        '<p><a class="btn small" href="#/discover/' + b + '" data-act="close-nav">See ' + esc(N.name(b)) + ' in Explore</a></p></div></details>';
    });
    if (notes.length) html += '<h3>Research notes</h3>' + notes.map(function (n) { return '<details><summary>' + esc(n.title) + '</summary><div class="in">' + md(n.body) + '<ul class="small ticks">' + srcLinks(n.sources) + '</ul></div></details>'; }).join('');
    if (bl.length) html += mapBox('opt-' + sid + oid, bl, 'Map: ' + o.label);
    return html + '</div>';
  }

  /* ---------- choosing with a preview ---------- */
  function startUse(sid, oid) {
    var o = N.option(N.STAGE[sid], oid), cur = N.chosen(state, sid);
    if (cur.opt.id === oid && !cur.draft) { toast('Already in your route.'); return; }
    var bal = {};
    ((state.balApplied || {})[sid] || []).forEach(function (b) { bal[b[0]] = (bal[b[0]] || 0) - b[1]; });
    (o.balance || []).forEach(function (b) { bal[b[0]] = (bal[b[0]] || 0) + b[1]; });
    var balList = Object.keys(bal).filter(function (k) { return bal[k]; }).map(function (k) { return [k, bal[k]]; });
    var port = null;
    if (sid === 's3' && N.chosen(state, 's2').opt.port !== o.entry) port = { stage: 's2', to: N.gatewayFor(o.entry) };
    if (sid === 's2' && N.chosen(state, 's3').opt.entry !== o.port) port = { stage: 's3', to: o.port === 'niigata' ? 'aikawa4' : 'split5' };
    if (port) {
      ((state.balApplied || {})[port.stage] || []).forEach(function (b) { bal[b[0]] = (bal[b[0]] || 0) - b[1]; });
      (N.option(N.STAGE[port.stage], port.to).balance || []).forEach(function (b) { bal[b[0]] = (bal[b[0]] || 0) + b[1]; });
      balList = Object.keys(bal).filter(function (k) { return bal[k]; }).map(function (k) { return [k, bal[k]]; });
    }
    pending = { sid: sid, oid: oid, bal: balList, useBal: balList.length > 0, port: port, usePort: !!port };
    if (cur.opt.id === oid && !balList.length && !port) { commit(function (s) { s.choice[sid] = oid; s.status[sid + ':' + oid] = 'use'; }, 'Now your choice: ' + o.label + '.'); return; }
    openSheet(previewSheet);
  }
  function pendingExtras() {
    var p = pending, ex = [];
    if (p.useBal) ex.push(function (s) { p.bal.forEach(function (b) { s.nights[b[0]] = (s.nights[b[0]] || 0) + b[1]; if (!s.nights[b[0]]) delete s.nights[b[0]]; }); s.balApplied = s.balApplied || {}; s.balApplied[p.sid] = N.option(N.STAGE[p.sid], p.oid).balance || []; if (p.port && p.usePort) s.balApplied[p.port.stage] = N.option(N.STAGE[p.port.stage], p.port.to).balance || []; });
    if (p.usePort) ex.push(function (s) { s.choice[p.port.stage] = p.port.to; });
    return ex;
  }
  function previewSheet() {
    var p = pending, o = N.option(N.STAGE[p.sid], p.oid), pv = N.preview(state, p.sid, p.oid, pendingExtras()), a = pv.after;
    function stay(s) { return esc(N.name(s.block)) + ' ' + N.fmt(s.checkIn) + ', ' + nights(s.nights); }
    var h = sheetHead('Before you change: ' + o.label) + '<div class="sheet-body stack">' +
      '<p>This is what moves if <b>' + esc(o.label) + '</b> goes into your route. Nothing has changed yet.</p>';
    if (p.port) { var po = N.option(N.STAGE[p.port.stage], p.port.to); h += '<label class="flag info" style="display:flex;gap:10px;align-items:flex-start"><input type="checkbox" data-bind="pv-port" ' + (p.usePort ? 'checked' : '') + ' style="width:24px;height:24px;flex:none"> <span><b>Also switch ' + esc(N.STAGE[p.port.stage].title) + ' to ' + esc(po.label) + '.</b> The ferry port must match: ' + esc(p.sid === 's3' ? 'this Sado option enters from ' + (o.entry === 'naoetsu' ? 'Naoetsu to Ogi' : 'Niigata to Ryotsu') : 'this gateway reaches ' + (o.port === 'naoetsu' ? 'Naoetsu' : 'Niigata')) + '. Leave it unticked to keep a visible conflict.</span></label>'; }
    if (p.bal.length) h += '<label class="flag info" style="display:flex;gap:10px;align-items:flex-start"><input type="checkbox" data-bind="pv-bal" ' + (p.useBal ? 'checked' : '') + ' style="width:24px;height:24px;flex:none"> <span><b>Also adjust nights:</b> ' + p.bal.map(function (b) { return esc(N.name(b[0])) + ' ' + (b[1] > 0 ? '+' : '') + b[1]; }).join(', ') + '. You can pick other blocks later in the night editor.</span></label>';
    h += '<dl class="facts"><dt>Nights</dt><dd>' + a.total + ' of 30' + (a.balance ? ' <span class="tag no">Unbalanced</span>' : ' <span class="tag inroute">Balanced</span>') + '</dd><dt>Full Tokyo days</dt><dd>' + a.tokyoFull + '</dd><dt>Longest laundry gap</dt><dd>' + a.laundry.longest + ' days</dd></dl>';
    if (pv.added.length) h += '<h3>New stays</h3><ul class="ticks">' + pv.added.map(function (s) { return '<li>' + stay(s) + '</li>'; }).join('') + '</ul>';
    if (pv.removed.length) h += '<h3>Stays that leave the route</h3><ul class="ticks">' + pv.removed.map(function (s) { return '<li>' + stay(s) + '</li>'; }).join('') + '</ul>';
    if (pv.moved.length) h += '<details><summary>' + pv.moved.length + ' stays change dates or nights</summary><div class="in"><ul class="ticks">' + pv.moved.map(function (m) { return '<li>' + esc(N.name(m.s.block)) + ': ' + N.fmt(m.b.checkIn) + ', ' + nights(m.b.nights) + ' becomes ' + N.fmt(m.s.checkIn) + ', ' + nights(m.s.nights) + '</li>'; }).join('') + '</ul></div></details>';
    if (pv.lostT.length || pv.newT.length) h += '<h3>Transfers replaced</h3><ul class="ticks">' + pv.lostT.map(function (k) { return '<li>Out: ' + esc((M.transfers[k] && M.transfers[k].label) || k.split('>').map(N.name).join(' to ')) + '</li>'; }).join('') + pv.newT.map(function (k) { return '<li>In: ' + esc((M.transfers[k] && M.transfers[k].label) || k.split('>').map(N.name).join(' to ')) + '</li>'; }).join('') + '</ul>';
    if (pv.fallout.length) h += '<h3>Your picks affected</h3><p class="small">They stay saved as unassigned or out of route. Nothing is deleted.</p><ul class="ticks">' + pv.fallout.map(function (id) { return '<li>' + esc(P[id] ? P[id].name : id) + '</li>'; }).join('') + '</ul>';
    var probs = a.conflicts.filter(function (c) { return c.level === 'problem'; });
    if (probs.length) h += '<h3>Still to fix after this</h3>' + probs.map(function (c) { return '<p class="flag">' + esc(c.text) + '</p>'; }).join('');
    h += '<div class="row"><button class="btn primary" data-act="apply">Apply change</button><button class="btn" data-act="close">Cancel</button></div></div>';
    return h;
  }
  function applyPending() {
    var p = pending, ex = pendingExtras(), o = N.option(N.STAGE[p.sid], p.oid);
    closeSheet();
    commit(function (s) { s.choice[p.sid] = p.oid; s.status[p.sid + ':' + p.oid] = 'use'; ex.forEach(function (f) { f(s); }); }, 'In your route: ' + o.label + '.');
  }

  /* ---------- night editor ---------- */
  function nightEditor() {
    var b = route.balance, flex = function (s) { return M.blocks[s.block].flexible ? 0 : 1; };
    var list = route.stays.slice().sort(function (a, c) { return flex(a) - flex(c); });
    var h = '<p class="balance">' + route.total + ' of 30 nights ' + (b === 0 ? '<span class="tag inroute">Balanced</span>' : '<span class="tag no">' + (b > 0 ? b + ' over' : -b + ' short') + '</span>') + '</p>';
    if (b > 0) h += '<p class="small">Take ' + nights(b) + ' from (flexible blocks first):</p><div class="row">' + list.filter(function (s) { return s.nights > 1; }).map(function (s) { return '<button class="btn small" data-act="night" data-b="' + s.block + '" data-d="-1" data-k="tk-' + s.block + '">' + esc(N.name(s.block)) + ' &minus;1</button>'; }).join('') + '</div>';
    if (b < 0) h += '<p class="small">Add ' + nights(-b) + ' to (flexible blocks first):</p><div class="row">' + list.map(function (s) { return '<button class="btn small" data-act="night" data-b="' + s.block + '" data-d="1" data-k="ad-' + s.block + '">' + esc(N.name(s.block)) + ' +1</button>'; }).join('') + '</div>';
    if (b !== 0) h += '<p class="small muted">An unbalanced draft stays editable. The export will say it is not final.</p>';
    h += '<div class="nights" style="margin-top:10px">' + route.stays.map(function (s, i) {
      var rg = s.stage, pv = i ? route.stays[i - 1].stage : '';
      return (rg !== pv ? '<p class="nreg">' + esc((M.stages.filter(function (x) { return x.id === rg; })[0] || {}).title || '') + '</p>' : '') + '<div class="n"><div><span class="nm">' + esc(N.name(s.block)) + '</span> ' + (M.blocks[s.block].flexible ? '<span class="tag">Flexible</span>' : '') + (s.delta ? ' <span class="tag short">' + (s.delta > 0 ? '+' : '') + s.delta + ' from plan</span>' : '') + '<div class="dt">' + N.fmt(s.checkIn) + ' to ' + N.fmt(s.checkOut) + '</div></div>' +
        '<div class="stepper"><button class="btn small" data-act="night" data-b="' + s.block + '" data-d="-1" data-k="m-' + s.block + '" aria-label="One night fewer in ' + esc(N.name(s.block)) + '">&minus;</button><output aria-live="polite">' + s.nights + '</output><button class="btn small" data-act="night" data-b="' + s.block + '" data-d="1" data-k="p-' + s.block + '" aria-label="One more night in ' + esc(N.name(s.block)) + '">+</button></div></div>';
    }).join('') + '</div>' + (Object.keys(state.nights).some(function (k) { return state.nights[k]; }) ? '<p style="margin-top:10px"><button class="btn small" data-act="nights-reset">Reset night changes</button></p>' : '');
    return h;
  }

  function issuesPanel() {
    if (!route.conflicts.length) return '';
    return '<section class="panel" id="issues" aria-labelledby="iss-h"><h3 id="iss-h">To fix (' + route.conflicts.length + ')</h3>' + route.conflicts.map(function (c) {
      var fix = c.fix ? ' <button class="btn small" data-act="fixport" data-s="' + c.fix.stage + '" data-o="' + c.fix.to + '">Switch the gateway to ' + esc(N.option(N.STAGE[c.fix.stage], c.fix.to).label) + '</button>' : '';
      return '<div class="flag ' + (c.level === 'problem' ? '' : 'warn') + '"><b>' + (c.level === 'problem' ? 'Problem' : 'Check') + ':</b> ' + esc(c.text) + fix + '</div>';
    }).join('') + route.notes.map(function (n) { return '<p class="small muted">' + esc(n) + '</p>'; }).join('') + '</section>';
  }

  /* ---------- views ---------- */
  var VIEWS = {}, NBXI = null;
  function X() {
    return NBXI || (NBXI = window.NBX({ say: say, isF: isF, N: N, M: M, R: R, P: P, esc: esc, decodeLine: decodeLine, driveDays: driveDays, basePt: basePt, tmKind: tmKind, jaName: jaName, nights: nights, wide: wide, todayIso: todayIso, toast: toast, sheetHead: sheetHead, lsGet: lsGet, lsSet: lsSet,
      route: function () { return route; }, state: function () { return state; }, optIds: function (x) { return (x.extras || []).filter(function (id) { return (x.places || []).indexOf(id) < 0; }); } }));
  }
  function dayPhotoId(places, plan) { return firstPhoto(places.filter(function (id) { return !/^(narita-(t1|niconico)|mito-kairakuen)$/.test(id); })) || firstPhoto(places) || firstPhoto(plan.places || []); }
  /* js/tripline.js: the slider on the Start page */
  var NBTI = null;
  function TL() {
    return NBTI || (NBTI = window.NBT({ N: N, esc: esc, todayIso: todayIso, dayPlan: dayPlan, driveDays: driveDays, route: function () { return route; },
      key: function () { return JSON.stringify([WHO, state.choice, state.nights, state.dayEdit, state.dayPlan, state.stopStatus, state.dayStart, state.stopDur, state.paceBuf, state.hotel, state.customHotel, state.karuizawa, state.custom.length]); },
      photo: function (x) { var id = dayPhotoId(x.places || [], x.plan || {}); return id && R.photos[id] || null; }, pimg: function (ph) { return pimg(ph, { sizes: '(min-width: 700px) 320px, 120px', alt: '' }); } }));
  }
  /* js/split.js: who paid, who owes whom */
  var NBSI = null;
  function SP() {
    return NBSI || (NBSI = window.NBS({ N: N, esc: esc, isF: isF, todayIso: todayIso, toast: toast, lsGet: lsGet, lsSet: lsSet, download: download, pageUrl: pageUrl, state: function () { return state; },
      roomOn: function (d) {
        if (d >= SPLIT) return null;
        var st = route.stays.filter(function (s) { return s.checkIn <= d && d < s.checkOut; })[0]; if (!st) return null;
        var s = N.stayOf(st.block, state); return s && s.rateYen ? { name: s.name, yen: s.rateYen } : null;
      } }));
  }
  VIEWS.split = function (h) { return h.arg || isF() ? '<h2>Shared costs</h2>' + SP().shared(h.arg, isF()) : VIEWS.book({ view: 'book', arg: 'split' }); };
  /* js/onroad.js: the On the road page */
  var NBRI = null;
  function RD() {
    return NBRI || (NBRI = window.NBR({ state: function () { return state; }, loaded: function () { if (getSyncKey()) setSyncDirty(true); }, costs: function () { return isF() ? '' : SP().quick(); }, N: N, M: M, R: R, P: P, esc: esc, live: function (p) { return placeRegionGroup(p).key !== 'archive'; }, isF: isF, basePt: basePt, todayIso: todayIso, toast: toast, sheetHead: sheetHead, openSheet: openSheet, lsGet: lsGet, lsSet: lsSet, download: download, render: render, pageUrl: pageUrl, dayPlan: dayPlan, kind: function (p) { return (placeCategory(p.id, p, false, null) || {}).key; },
      route: function () { return route; }, state: function () { return state; }, hotelArrival: hotelArrival, optIds: function (x) { return (x.extras || []).filter(function (id) { return (x.places || []).indexOf(id) < 0; }); },
      dayUrl: function (d) { return (d <= '2027-06-03' ? friendsUrlBase() : pageUrl()) + '#/itinerary/days/' + d; } }));
  }
  function friendsUrlBase() { return pageUrl() + '?for=friends'; }
  /* One day's clock in plain numbers, the same one the day sheet shows. */
  function dayPlan(x) {
    var places = x.places || [], t = x.transfer, prev = route.days[x.i - 1], stay = x.night ? N.stayOf(x.night.block, state) : null, prior = prev && prev.night ? N.stayOf(prev.night.block, state) : null;
    var sc = buildDaySchedule(x, x.plan || {}, places, t && t.leg ? t.leg.steps : [], prior, stay, dayRoute(x).dp, optStops(x)), b = sc.confCount ? sc.main : sc.all;
    return { leave: sc.startMin, stops: places.filter(function (id) { return b.byId[id] && P[id]; }).map(function (id) { return { id: id, arr: b.byId[id].arr, dep: b.byId[id].dep }; }), lunch: b.lunch, noon: b.noon || '', idle: b.idle || 0, eta: b.hotelEta, stay: stay, car: sc.isCarDay, sunsetMargin: sunsetMargin(x, b.hotelEta) };
  }
  function skipRows(x, now) {
    var D = x.date, keep = state.stopStatus || {}, bed = now.stay && now.stay.place;
    return (x.places || []).filter(function (id) { return P[id] && id !== bed && !(P[id].types || []).some(function (t) { return t === 'transport'; }); }).map(function (id) {
      var k = D + ':' + id, off = keep[k] === 'skip', had = keep[k];
      state.stopStatus = Object.assign({}, keep); if (off) delete state.stopStatus[k]; else state.stopStatus[k] = 'skip';
      var e; try { e = dayPlan(x).eta; } catch (er) { e = null; } state.stopStatus = keep; if (!had) delete keep[k];
      return { id: id, off: off, gain: e == null || now.eta == null ? 0 : off ? e - now.eta : now.eta - e };
    }).sort(function (a, b) { return (b.off - a.off) || b.gain - a.gain; });
  }
  /* Which stop to drop on a full day, and how much earlier you reach the hotel. Uses the same clock as the day page. */
  function lighterSheet(D) {
    var x = route.days.filter(function (q) { return q.date === D; })[0]; if (!x) return '';
    var now = dayPlan(x);
    var rows = skipRows(x, now);
    var out = now.eta != null ? now.eta - now.leave : null;
    return sheetHead('A lighter ' + N.fmt(D)) + '<div class="sheet-body"><div class="lt-top"><p><small class="muted">Leave</small><b class="num">' + fmtClock(now.leave) + '</b></p><p><small class="muted">At the hotel</small><b class="num">' + (now.eta != null ? fmtClock(now.eta) : 'n/a') + '</b></p><p><small class="muted">Time out</small><b class="num">' + (out != null ? fmtDur(out) : 'n/a') + '</b></p></div><p>Turn a stop off to see the new times. Turn it on again whenever you like.</p><ul class="plain lt-l">' + rows.map(function (r) {
      return '<li' + (r.off ? ' class="off"' : '') + '><span><b>' + esc(P[r.id].name.replace(/\s*\(.*$/, '')) + '</b>' + (easySkip(r.id, D) ? ' <em class="lt-s">Suggested</em>' : '') + '<small class="muted">' + (r.off ? 'Skipped' + (r.gain > 0 ? ', gives you ' + fmtDur(r.gain) : '') : r.gain >= 5 ? 'Skip it to arrive ' + fmtDur(r.gain) + ' earlier' : 'Hardly changes the day') + '</small></span><button class="sw" role="switch" aria-checked="' + !r.off + '" data-act="lighter-skip" data-d="' + D + '" data-id="' + esc(r.id) + '" aria-label="Keep ' + esc(P[r.id].name) + '"><i></i></button></li>';
    }).join('') + '</ul></div>';
  }
  /* The easier version: one tap skips a short list of stops on the longest car days. The full list stays and comes back with one tap. */
  function easyKeys() {
    var out = []; (M.easy || []).forEach(function (e) { var x = route.days.filter(function (q) { return q.date === e.d; })[0]; if (x) e.skip.forEach(function (id) { if ((x.places || []).indexOf(id) >= 0) out.push({ k: e.d + ':' + id, d: e.d, id: id, why: e.why }); }); });
    return out;
  }
  function easySkip(id, D) { return easyKeys().some(function (q) { return q.d === D && q.id === id; }); }
  var easyMemo = { k: '', v: null };
  function easyData() {
    var K = easyKeys(), key = TL().key() + K.length; if (easyMemo.k === key) return easyMemo.v;
    var was = state.stopStatus, full = Object.assign({}, was || {}), light = Object.assign({}, was || {}), pick = function () { return TL().data().map(function (q) { return { d: q.d, load: q.load, eta: q.eta, out: q.out }; }); };
    K.forEach(function (q) { if (full[q.k] === 'skip') delete full[q.k]; light[q.k] = 'skip'; });
    var a, b; try { state.stopStatus = full; a = pick(); state.stopStatus = light; b = pick(); } finally { state.stopStatus = was; }
    var by = function (L, d) { return L.filter(function (q) { return q.d === d; })[0] || {}; }, n = function (L) { return L.filter(function (q) { return q.load === 'full'; }).length; };
    var days = []; K.forEach(function (q) { var x = days.filter(function (z) { return z.d === q.d; })[0]; if (!x) { x = { d: q.d, ids: [], why: q.why, from: by(a, q.d).eta, to: by(b, q.d).eta }; days.push(x); } x.ids.push(q.id); });
    easyMemo = { k: key, v: { on: K.length > 0 && K.every(function (q) { return (was || {})[q.k] === 'skip'; }), any: K.length, full: n(a), light: n(b), days: days, gain: days.reduce(function (s, x) { return s + Math.max(0, (x.from || 0) - (x.to || 0)); }, 0) } };
    return easyMemo.v;
  }
  function easyPanel() {
    if (isF() || !easyKeys().length) return '';
    var E = easyData(), btn = function (v, t, s) { return '<button type="button" data-act="easy" data-v="' + v + '" data-k="easy' + v + '" aria-pressed="' + (E.on === !!v) + '"><b>' + t + '</b><small>' + s + '</small></button>'; };
    return '<section class="panel easy"><h3>How full should the car days be?</h3><div class="easy-sw" role="group" aria-label="How full the car days are">' + btn(0, 'My full list', E.full + ' full days') + btn(1, 'Easier version', E.light + ' full day' + (E.light === 1 ? '' : 's')) + '</div>' +
      '<details data-optkey="easy"><summary>' + (E.on ? 'What is skipped' : 'What it skips') + ', ' + E.any + ' stops, ' + fmtDur(E.gain) + ' less</summary><ul class="plain easy-l">' + E.days.map(function (x) {
        return '<li><a href="#/itinerary/days/' + x.d + '"><span><b>' + N.fmt(x.d) + '</b><small>' + x.ids.map(function (id) { return esc(P[id].name.replace(/\s*\(.*$/, '')); }).join(' and ') + '. ' + esc(x.why) + '</small></span><span class="num">' + (x.from != null && x.to != null && x.from - x.to <= 20 ? 'More rest' : x.from != null && x.to != null ? '<s>' + fmtClock(x.from) + '</s> ' + fmtClock(x.to) : '') + '</span></a></li>';
      }).join('') + '</ul><p class="small muted">The times are when you reach the hotel. You can switch back at any time.</p></details></section>';
  }
  /* js/decide.js: every open decision in one place */
  var NBDI = null;
  function DC() {
    return NBDI || (NBDI = window.NBD({ iosTab: function () { return X().iosTab(); }, N: N, M: M, P: P, R: R, esc: esc, isF: isF, yrAway: yrAway, state: function () { return state; }, route: function () { return route; }, commit: commit, render: render, dayOf: dayOf, seed: seedItems, pimg: pimg, icon: icon,
      hotelSelect: hotelSelect, easyKeys: easyKeys, easyData: easyData, use: startUse, key: function () { return TL().key(); }, stageNums: glanceData, listRows: function () { return X().listRows(); }, fmtClock: fmtClock, fmtDur: fmtDur,
      simDay: function (D, fn) { var was = state, wr = route, x; try { state = JSON.parse(JSON.stringify(state)); fn(state); route = N.buildRoute(state); x = dayOf(D); return x ? dayPlan(x) : null; } finally { state = was; route = wr; } } }));
  }
  function yrLeave() { return DC().yr().leave || '07:00'; }
  function yrFly() { return isF() ? '16:00' : DC().yr().fly; }
  function setEasy(on) { DC().setEasy(on); }
  VIEWS.decide = function (h) { return isF() ? '<h2>Your choices</h2><p>This page is only in Ben\'s view.</p>' : DC().view(h); };
  /* js/food.js: food for each day by meal, adding a stop at any point, and the repeat warning */
  var NBFI = null;
  function FD() {
    return NBFI || (NBFI = window.NBF({ N: N, M: M, P: P, R: R, esc: esc, ea: ea, isF: isF, state: function () { return state; }, route: function () { return route; }, commit: commit, render: render, dayOf: dayOf, editDay: editDay, pimg: pimg, fmtClock: fmtClock, fmtDur: fmtDur,
      openSheet: openSheet, sheet: sheet, sheetHead: sheetHead, addTiles: addTiles, maps: function () { return maps; }, hours: parseHoursInfo, cat: placeCategory, stayMeals: stayMeals, dayPlan: dayClock, ends: function (x) { return dayEndpoints(x, state); }, curDay: function () { return curDay; }, setDay: function (d) { curDay = d; }, curated: function (k) { return CURATED_MEALS[k] || null; }, curatedAll: function () { return CURATED_MEALS; }, ribbon: ribbon, baseName: function (x) { return x.night ? N.name(x.night.block) : 'Narita'; }, calm: function () { return calm; }, toast: toast, parseLL: parseMapsLatLng, nav: function () { return daysNav('food'); }, drive: driveFor, geo: geoOf, decode: decodeLine, bedStop: bedStopOf }));
  }
  VIEWS.food = function (h) { return FD().view(h); };
  /* The day clock, worked out once for each version of the plan. */
  var clk = { r: null, by: {} };
  function dayClock(x) { if (clk.r !== route) clk = { r: route, by: {} }; return clk.by[x.date] || (clk.by[x.date] = dayPlan(x)); }
  /* The whole trip as one road, a day at a time. The same strip sits on Days and on Food, so you never lose your place. */
  function ribbon(D, base) {
    var meals = /food/.test(base);
    var seen = '';
    return '<nav class="rib' + (meals ? '' : ' no-m') + '" aria-label="Pick a day" data-rib="' + D + '"><ol>' + route.days.map(function (x, k) {
      var b = x.night ? x.night.block : 'narita', first = b !== seen, nx = route.days[k + 1], last = !nx || !nx.night || nx.night.block !== b, car = !!(driveFor(x.date) || { hops: [] }).hops.some(function (h) { return h.k === 'car'; }), m = FD().dots(x); seen = b;
      return '<li class="' + (car ? 'car' : 'rail') + (first ? ' f' : '') + (last ? ' l' : '') + '"><a href="' + base + x.date + '"' + (x.date === D ? ' aria-current="date"' : '') + (state.done && state.done[x.date] ? ' class="done"' : '') + ' aria-label="' + esc(N.fmt(x.date)) + ', ' + esc(x.night ? N.name(b) : 'flight home') + (meals && m ? ', ' + m + ' of 3 meals set' : '') + '"><small>' + N.fmt(x.date).slice(0, 3) + '</small><b>' + +x.date.slice(8) + '</b>' + (meals ? '<i class="rib-m" data-m="' + m + '" aria-hidden="true"><u></u><u></u><u></u></i>' : '') + '<span lang="ja" aria-hidden="true">' + (first ? esc(x.night ? jaName(b) : '\u6210\u7530') : '') + '</span></a></li>';
    }).join('') + '</ol>' + [['l', -1, 'Earlier days', '&lsaquo;'], ['r', 1, 'Later days', '&rsaquo;']].map(function (q) { return '<button type="button" class="rib-go ' + q[0] + '" data-rib-go="' + q[1] + '" aria-label="' + q[2] + '">' + q[3] + '</button>'; }).join('') + '' + (meals ? '<p class="rib-k"><i class="rib-m" data-m="3" aria-hidden="true"><u></u><u></u><u></u></i>Green dots: breakfast, lunch and dinner that are set</p>' : '') + '</nav>';
  }
  /* The day as one bar: the sky from sunrise to sunset, your stops, the drives between them and the hotel. */
  function dayBar(x, sun, places) {
    var q = dayClock(x); if (q.leave == null || !q.stops.length) return '';
    var end = Math.max(q.eta || 0, q.stops[q.stops.length - 1].dep), t0 = x.type === 'arrival' ? 535 : q.leave, a = Math.floor((t0 - 15) / 60) * 60, b = Math.min(1440, Math.ceil((Math.max(end, Math.min(sun ? sun.set : 1110, end + 120)) + 45) / 60) * 60), w = b - a, pc = function (m) { return ((Math.max(a, Math.min(b, m)) - a) / w * 100).toFixed(2); }, H = '', t = q.leave, say = [], lastA = -1e4, gapA = w * (wide() ? .022 : .06);
    var sky = sun ? 'linear-gradient(90deg, var(--sky-n) ' + pc(sun.rise - 50) + '%, var(--sky-d) ' + pc(sun.rise) + '%, var(--sky-m) ' + pc(sun.rise + 60) + '%, var(--sky-m) ' + pc(sun.set - 75) + '%, var(--sky-d) ' + pc(sun.set) + '%, var(--sky-n) ' + pc(sun.set + 45) + '%)' : 'var(--sky-m)', n = 0;
    var span = function (cls, m0, m1, inner, key) { return '<span class="gl-b ' + cls + '" style="left:' + pc(m0) + '%;width:' + (pc(m1) - pc(m0)).toFixed(2) + '%;--i:' + (n++) + '"' + (key ? ' data-gl="' + esc(key) + '"' : '') + '>' + inner + '</span>'; };
    q.stops.forEach(function (s) { var k = places.indexOf(s.id) + 1; if (s.arr - t > 3) H += span('go' + (q.car ? ' car' : ''), t, s.arr, ''); H += span('at cat-' + ((placeCategory(s.id, P[s.id], false, null) || {}).key || 'none'), Math.max(s.arr, lastA + gapA), Math.max(s.dep, Math.max(s.arr, lastA + gapA) + 5), '<b>' + k + '</b>', 'stop:' + s.id); lastA = Math.max(s.arr, lastA + gapA); say.push(fmtClock(s.arr) + ' ' + P[s.id].name.replace(/\s*\(.*$/, '')); t = Math.max(t, s.dep); });
    if (q.eta && q.stay && q.eta > t + 3) H += span('go' + (q.car ? ' car' : ''), t, q.eta, '');
    if (x.type === 'arrival') H = '<span class="gl-b go fly" style="left:' + pc(535) + '%;width:' + (pc(q.leave) - pc(535)).toFixed(2) + '%;--i:0"></span>' + H;
    if (q.eta && q.stay) H += '<span class="gl-bed" style="left:' + pc(q.eta) + '%" data-gl="bed"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 19V6M3.5 16h17v3M20.5 16v-3a3 3 0 0 0-3-3H10v6"/><circle cx="6.8" cy="11.8" r="1.8"/></svg></span>';
    var hrs = ''; for (var stp = w > 600 ? 180 : 120, m = Math.ceil((a + 1) / stp) * stp; m < b; m += stp) hrs += '<i style="left:' + pc(m) + '%">' + m / 60 + ':00</i>';
    return '<div class="gl" role="img" aria-label="The day in one line. Leave ' + fmtClock(q.leave) + ', ' + esc(say.join(', ')) + (q.eta && q.stay ? ', hotel about ' + fmtClock(q.eta) : '') + '."><div class="gl-sky" style="background:' + sky + '">' + (sun && sun.rise > a ? '<span class="gl-sun" style="left:' + pc(sun.rise) + '%"></span>' : '') + (sun && sun.set < b ? '<span class="gl-sun set" style="left:' + pc(sun.set) + '%"></span>' : '') + '</div><div class="gl-road">' + H + '</div><div class="gl-h">' + hrs + '</div></div>';
  }
  function bedStopOf(x) { var s = x && x.night ? N.stayOf(x.night.block, state) : null, pl = x && x.places || [], id = pl[pl.length - 1]; return !!(s && id && !(x.custom && x.custom.length) && P[id] && s.place === id); }
  VIEWS.road = function () { return daysNav('road') + RD().view(); };
  /* On a phone the bar holds five items, so the drive and the road tools sit with the days. */
  function daysNav(cur) { return '<nav class="seg days3" aria-label="Days and driving">' + [['days', '#/itinerary/days', 'Each day'], ['food', '#/food', 'Food'], ['drive', '#/drive', 'Whole drive'], ['road', '#/road', 'On the road']].map(function (t) { return '<a href="' + t[1] + '"' + (t[0] === cur ? ' aria-current="page"' : '') + '>' + t[2] + '</a>'; }).join('') + '</nav>'; }
  VIEWS.move = function (h) { return RD().moveView(h); };
  function placeHref(id) { return '#/place/' + encodeURIComponent(id); }
  function fullLink(id, cls) { return '<a class="btn ' + (cls || 'small') + ' fullpage" href="' + placeHref(id) + '" target="_blank" rel="noopener">Open full page</a>'; }
  /* Where the trip sleeps on a date: the stay that covers that night. */
  function carBlocks() { var cs = (M.budget.car && M.budget.car.stages) || [], out = []; M.stages.forEach(function (s) { if (cs.indexOf(s.id) >= 0) s.options.forEach(function (o) { blocksOf(o).forEach(function (b) { if (out.indexOf(b) < 0) out.push(b); }); }); }); return out; }
  function lastStay(d) { return route.stays.filter(function (s) { return s.checkOut === d; })[0] || null; }
  function stayOn(d) { return route.stays.filter(function (s) { return s.checkIn <= d && d < s.checkOut; })[0] || null; }
  function optionsWith(p) {
    var bl = [p.block].concat(p.alsoBlocks || []), out = [];
    var inPlan = function (b) { var pl = M.plans[b]; if (!pl) return false; var t = [pl.arrive].concat(pl.days || []); Object.keys(pl.arriveFrom || {}).forEach(function (k) { t.push(pl.arriveFrom[k]); }); return t.some(function (x) { return x && (x.places || []).indexOf(p.id) >= 0; }); };
    M.stages.forEach(function (stg) { stg.options.forEach(function (o) { if (blocksOf(o).some(function (b) { return bl.indexOf(b) >= 0 || inPlan(b); })) out.push({ sid: stg.id, stage: stg, o: o }); }); });
    return out;
  }
  /* A place as its own page: big photo, why go, the facts, where it sits in the trip, a map with nearby places, directions and sources. */
  VIEWS.place = function (h) {
    var id = ''; try { id = h.arg ? decodeURIComponent(h.arg) : ''; } catch (e) { id = ''; }
    var p = Object.prototype.hasOwnProperty.call(P, id) ? P[id] : null;
    if (!p) { document.title = baseTitle; return '<section class="stack"><p class="flag warn">No place with this link. It may have been renamed.</p><p><a class="btn" href="#/discover">Explore places</a></p></section>'; }
    var ps = N.placeState(id, route, state), days = (ps.scheduled || []).slice().sort(), ph = Object.prototype.hasOwnProperty.call(R.photos, id) ? R.photos[id] : null;
    var first = days[0], sy = first ? (stayOn(first) || lastStay(first)) : null, base = sy ? basePt(sy.block) : basePt(p.block);
    /* On a day you change hotel, start from the new hotel only for stops within 20 km of it. Everything else is reached from last night's hotel. */
    if (first && base && p.lat != null) { var bi = route.days.findIndex(function (x) { return x.date === first; }), pv = bi > 0 && route.days[bi - 1].night, b0 = pv && basePt(pv.block); if (b0 && b0.lat != null && (N.km(base.lat, base.lng, p.lat, p.lng) > 20 || N.km(b0.lat, b0.lng, p.lat, p.lng) < N.km(base.lat, base.lng, p.lat, p.lng))) base = b0; }
    var carDay = first ? first <= '2027-06-03' : carBlocks().indexOf(p.block) >= 0, mode = carDay ? 'driving' : 'transit';
    var near = R.places.filter(function (q) { return q.id !== id && !q.hotel && q.lat != null && p.lat != null; }).map(function (q) { return { id: q.id, km: N.km(p.lat, p.lng, q.lat, q.lng) }; })
      .filter(function (x) { return x.km <= 15; }).sort(function (a, b) { return a.km - b.km; }).slice(0, 14)
      .sort(function (a, b) { return (R.photos[a.id] ? 0 : 1) - (R.photos[b.id] ? 0 : 1) || a.km - b.km; }).slice(0, 8);
    var idx = mapCfgs.push({ place: id, near: near.map(function (x) { return x.id; }) }) - 1;
    var opts = optionsWith(p), cl = days.map(function (d) { var c = N.closedOn(p, d); return c ? '<p class="flag small"><b>Closed on ' + N.fmt(d) + ':</b> ' + esc(c) + '</p>' : ''; }).join('');
    var fact = function (k, v) { return v ? '<div><dt>' + k + '</dt><dd>' + esc(v) + '</dd></div>' : ''; };
    var html = '<article class="ppage">' +
      '<p class="pp-back"><a href="#/discover" data-act="pp-back">Back</a></p>' +
      (ph ? '<figure class="pp-hero">' + pimg(ph, { big: true, sizes: '(min-width: 900px) 960px, 100vw', alt: p.name }) + '<figcaption class="credit">' + esc(ph.caption) + '. Photo: <a href="' + ea(ph.page) + '" target="_blank" rel="noopener">' + esc(ph.author) + ', ' + esc(ph.license) + '</a></figcaption></figure>' : '<figure class="pp-hero pp-dr">' + stand(p) + '<figcaption class="credit">A drawing, because there is no free photo yet. <a href="' + ea(N.mapsUrl(p)) + '" target="_blank" rel="noopener">See photos on Google Maps</a></figcaption></figure>') +
      '<header class="pp-head"><h1>' + esc(p.name) + '</h1>' + (p.ja ? '<p class="pp-ja" lang="ja">' + esc(p.ja) + '</p>' : '') +
      '<p class="meta"><span>' + esc(p.town || '') + '</span> ' + (function () { var pc = placeCategory(id, p, !!p.hotel, null); return pc ? catPillHtml(pc) + ' ' : ''; }()) + (p.types || []).map(function (t) { return '<span class="tag">' + esc(t) + '</span>'; }).join(' ') + ' ' + st(p.status) + '</p></header>' +
      '<div class="pp-acts"><a class="btn primary" href="' + ea(N.mapsUrl(p)) + '" target="_blank" rel="noopener">Open in Google Maps</a><button class="btn" data-rd="place" data-id="' + esc(id) + '">Show in Japanese</button>' +
      (base && p.lat != null ? '<a class="btn" href="' + ea(dirUrl(base, p, mode)) + '" target="_blank" rel="noopener">Directions from ' + esc(base.name) + (carDay ? ' by car' : ' by train and bus') + '</a>' : '') + '</div>' +
      '<section class="pp-sec"><h2>Why go</h2><p class="pp-why">' + esc(p.special || '') + '</p>' + cl + '</section>' +
      '<section class="pp-sec"><h2>Plan the visit</h2><dl class="pp-facts">' + fact('Time needed', p.time) + fact('Hours', p.hours) + fact('Closed', p.closed && p.closed.note) + fact('Fee', p.fee) +
        fact('Best time and photos', p.photoTip) + fact('Access', p.access) +
        (function () { var pk = parkingInfo(id, p, carDay, !!p.hotel); return '<div><dt>Parking</dt><dd>' + parkPillHtml(pk, false) + ' ' + esc(pk.more != null ? pk.more : pk.detail) + (parkingMapsUrl(p) ? ' <a href="' + ea(parkingMapsUrl(p)) + '" target="_blank" rel="noopener">Find parking in Google Maps</a>' : '') + '</dd></div>'; }()) +
        fact('In the day', p.order) + fact('If it does not work', p.backup) + '</dl>' +
        (p.address ? '<p class="small">Address: <span lang="ja">' + esc(p.address) + '</span></p>' : '') + (p.notes ? '<p class="small muted">' + esc(p.notes) + '</p>' : '') + '</section>' +
      '<section class="pp-sec"><h2>On your trip</h2>' +
        (days.length ? '<ul class="pp-days">' + days.map(function (d) { var s2 = stayOn(d); return '<li><a href="#/itinerary/days/' + d + '">' + N.fmt(d) + '</a>' + (s2 ? ' <span class="muted">night in ' + esc(N.name(s2.block)) + '</span>' : ' <span class="muted">last day of the trip</span>') + '</li>'; }).join('') + '</ul>' : '<p>' + (isF() ? 'Not on a day of the current route.' : 'Not on a day of your current route yet. Pick it below, or choose a route option that passes here.') + '</p>') +
        (!isF() && opts.length ? '<h3>Route options that pass here</h3><ul class="pp-opts">' + opts.map(function (x) { var c = N.chosen(state, x.sid); return '<li><button class="rlink" data-act="opt" data-s="' + esc(x.sid) + '" data-o="' + esc(x.o.id) + '">Stage ' + esc(x.stage.n) + ': ' + esc(x.o.label) + '</button>' + (c.opt.id === x.o.id ? ' <span class="tag inroute">In your route</span>' : '') + '</li>'; }).join('') + '</ul>' : '') +
        '<h3>On your plan</h3><p class="where">' + placeWhere(id) + '</p>' + placeActions(id) + '</section>' +
      (p.lat != null ? '<section class="pp-sec"><h2>Map</h2><div class="map pmap" data-pmap="' + idx + '" role="region" aria-label="Map of ' + esc(p.name) + ' and places nearby"></div>' +
        '<p class="small muted">' + (/approx/i.test(p.coordSource || '') ? 'The pin is approximate. ' : '') + 'The star is this place. Numbered pins match the Nearby cards below. Tap a pin for its page.</p>' +
        '<details class="gmap-embed"><summary>Open interactive Google Maps view</summary><div class="gmap-frame"><iframe title="Google Maps view of ' + esc(p.name) + '" loading="lazy" referrerpolicy="no-referrer-when-downgrade" src="https://maps.google.com/maps?q=' + encodeURIComponent(N.mapsQuery(p)) + '&amp;z=15&amp;output=embed"></iframe></div></details></section>' : '') +
      (near.length ? '<section class="pp-sec"><h2>Nearby</h2><ul class="pcards pp-near">' + near.map(function (x, ni) { var q = P[x.id], qp = R.photos[x.id]; return '<li><a class="pcard" href="' + placeHref(x.id) + '"><span class="pcimg"><span class="pord">' + (ni + 1) + '</span>' + (qp ? pimg(qp, { sizes: '(min-width: 760px) 240px, 50vw', alt: '' }) : '<span aria-hidden="true" lang="ja">' + esc((q.ja || q.name).slice(0, 1)) + '</span>') + '</span><span class="pcb"><b>' + esc(q.name) + '</b><small>' + x.km.toFixed(1) + ' km away' + (q.types && q.types[0] ? ' · ' + esc(q.types[0]) : '') + '</small></span></a></li>'; }).join('') + '</ul></section>' : '') +
      '<section class="pp-sec"><h2>Sources</h2><ul class="small ticks">' + srcLinks(p.sources) + '</ul></section></article>';
    document.title = p.name + ' | Northbound road trip';
    return html;
  };
  function mountPlaceMap(el) {
    var cfg = mapCfgs[+el.dataset.pmap]; if (!cfg) return;
    if (!window.L) { el.innerHTML = '<p class="maperr">The map library did not load. Use Open in Google Maps above.</p>'; return; }
    try {
      var p = P[cfg.place], m = L.map(el, { scrollWheelZoom: false, tap: true }); maps.push(m);
      addTiles(m, el);
      var pts = [[p.lat, p.lng]];
      var mk = [];
      cfg.near.forEach(function (nid, i) { var q = P[nid]; pts.push([q.lat, q.lng]); mk.push(L.marker([q.lat, q.lng], { title: q.name, icon: L.divIcon({ className: 'npin', html: '<span>' + (i + 1) + '</span>', iconSize: [26, 26], iconAnchor: [13, 13] }) })); mk[mk.length - 1]._n = i + 1; mk[mk.length - 1]._cls = 'npin'; mk[mk.length - 1].bindPopup('<b>' + esc(q.name) + '</b><br><a href="' + placeHref(nid) + '">Full page</a> · <a href="' + ea(N.mapsUrl(q)) + '" target="_blank" rel="noopener">Google Maps</a>').addTo(m); });
      var star = L.marker([p.lat, p.lng], { title: p.name, zIndexOffset: 1000, icon: L.divIcon({ className: 'rpin', html: '<span>★</span>', iconSize: [30, 30], iconAnchor: [15, 15] }) }); star._n = '★'; mk.unshift(star); star.bindPopup('<b>' + esc(p.name) + '</b><br><a href="' + ea(N.mapsUrl(p)) + '" target="_blank" rel="noopener">Open in Google Maps</a>').addTo(m);
      var fit = function () { if (pts.length > 1) m.fitBounds(L.latLngBounds(pts).pad(0.15), { maxZoom: 15 }); else m.setView(pts[0], 14); };
      m.on('zoomend', function () { spreadPins(m, mk); });
      fit(); spreadPins(m, mk); requestAnimationFrame(function () { if (!el.isConnected || maps.indexOf(m) < 0) return; try { m.invalidateSize(); fit(); spreadPins(m, mk); } catch (e) { /* map gone */ } });
      phoneDrag(m, el);
    } catch (e) { el.innerHTML = '<p class="maperr">The map could not start. Use Open in Google Maps above.</p>'; }
  }
  VIEWS.route = function (h) {
    var vis = function (id) { return !!N.STAGE[id] && STG().indexOf(N.STAGE[id]) >= 0; };
    var sid = vis(h.arg) ? h.arg : (vis(state.stage) ? state.stage : STG()[0].id);
    if (vis(h.arg)) state.stage = h.arg;
    var stage = N.STAGE[sid], c = N.chosen(state, sid), html = '';

    if (!isF()) html += '<p class="dc-back"><a class="btn quiet small" href="#/decide">All your choices</a></p>';
    html += rail(sid);
    if (h.arg === 'issues' || route.conflicts.some(function (x) { return x.level === 'problem'; })) html += issuesPanel();
    html += stageHero(stage);
    var fN = isF() ? route.days.filter(function (x) { return x.date < SPLIT; }).length : route.total;
    var tail = '<details class="panel line"' + (wide() ? ' open' : '') + '><summary>' + (isF() ? 'Your trip line: ' : 'Whole trip line: ') + route.stays.length + ' bases, ' + fN + ' nights</summary><div class="in" style="padding-left:0">' + lineMap(sid) + '<p class="small"><a href="#/drive">See the whole drive on a map, with the roads and both ferries</a></p></div></details>';
    if (!isF()) tail += '<details class="panel" ' + (route.balance ? 'open' : '') + '><summary>Night editor: ' + route.total + ' of 30 nights</summary><div class="in" style="padding-left:0">' + nightEditor() + '</div></details>';
    html += '<p class="lede">' + esc(stage.intro) + '</p>';
    var F1 = isF(), vis = stage.options.filter(function (o) { return c.opt.id === o.id || !F1 && optStatus(sid, o.id) !== 'no'; }), hid = F1 ? [] : stage.options.filter(function (o) { return optStatus(sid, o.id) === 'no' && c.opt.id !== o.id; });
    if (!F1) html += glance(stage);
    html += '<div class="cards ' + (vis.length > 3 ? 'four' : '') + '">' + vis.map(function (o) { return optCard(sid, o); }).join('') + '</div>';
    if (hid.length) html += '<p class="small">Hidden as not interested: ' + hid.map(function (o) { return esc(o.label) + ' <button class="btn small" data-act="ostatus" data-v="" data-s="' + sid + '" data-o="' + o.id + '">Restore</button>'; }).join(' ') + '</p>';
    if (!F1) html += '<details class="panel" style="border-top:1px solid var(--rule)"><summary>Compare all options side by side</summary><div class="in" style="padding-left:0">' + compare(stage) + '</div></details>';
    html += tail; if (stage.deep) html += sadoDeep();
    var bl = blocksOf(c.opt);
    if (bl.length) html += '<div class="panel">' + mapBox('st-' + sid, bl, 'Stage map: ' + c.opt.label) + '</div>';
    if (!isF()) html += '<section class="panel"><label class="f" for="note-' + sid + '">My notes for this stage (kept in this browser)</label><textarea id="note-' + sid + '" data-bind="note" data-s="' + sid + '" placeholder="Anything to remember about this stage">' + esc(state.notes[sid] || '') + '</textarea></section>';
    var i = STG().indexOf(stage), prev = STG()[i - 1], next = STG()[i + 1];
    html += '<nav class="row" aria-label="Stage navigation" style="justify-content:space-between">' + (prev ? '<a class="btn" href="#/route/' + prev.id + '">Back to ' + esc(prev.title) + '</a>' : '<span></span>') + (next ? '<a class="btn primary" href="#/route/' + next.id + '">Continue to ' + esc(next.title) + '</a>' : '<a class="btn primary" href="#/itinerary/days">Continue to my itinerary</a>') + '</nav>';
    return html;
  };
  /* The routes of one stage at a glance: hotels, driving and how full each day is. The numbers come from the same day plans as the day pages.
     They are filled in after the first paint, because each route has to be planned once. */
  var glanceMemo = {};
  function glanceKey(sid) { return sid + TL().key(); }
  function glanceList(stage) { var c = N.chosen(state, stage.id); return stage.options.filter(function (o) { return optStatus(stage.id, o.id) !== 'no' || c.opt.id === o.id; }); }
  function glanceData(stage) {
    var K = glanceKey(stage.id); if (glanceMemo[K]) return glanceMemo[K];
    var wasC = state.choice, wasR = route, out = {};
    try {
      glanceList(stage).forEach(function (o) {
        state.choice = Object.assign({}, wasC); state.choice[stage.id] = o.id; route = N.buildRoute(state); if (isF()) route = friendRoute(route);
        var L = TL().data().filter(function (x) { return x.st === stage.id; });
        out[o.id] = { days: L.map(function (x) { return x.load; }), full: L.filter(function (x) { return x.load === 'full'; }).length, km: Math.round(L.reduce(function (s, x) { return s + (x.km || 0); }, 0) / 10) * 10 };
      });
    } finally { state.choice = wasC; route = wasR; }
    glanceMemo = {}; glanceMemo[K] = out; return out;
  }
  function glanceRows(stage, D) {
    var c = N.chosen(state, stage.id), car = !D || Object.keys(D).some(function (k) { return D[k].km > 0; });
    return glanceList(stage).map(function (o) {
      var q = D && D[o.id], on = o.id === c.opt.id, n = o.blocks.reduce(function (a, b) { return a + b[1]; }, 0);
      return '<li' + (on ? ' class="on"' : '') + '><button type="button" data-act="opt" data-s="' + stage.id + '" data-o="' + o.id + '" data-k="gl-' + stage.id + o.id + '"><span class="gl-n"><b>' + esc(o.short || o.label) + '</b>' + (on ? '<em>Your route</em>' : '') + '</span>' +
        '<span class="gl-b" aria-hidden="true">' + (q ? q.days : new Array(n + 1).join('x').split('').map(function () { return ''; })).map(function (l) { return '<i class="' + l + '"></i>'; }).join('') + '</span>' +
        '<span class="gl-m"><span>' + o.blocks.length + ' hotel' + (o.blocks.length === 1 ? '' : 's') + '</span><span>' + (q ? q.full + ' full day' + (q.full === 1 ? '' : 's') : '\u00a0') + '</span><span>' + (q ? (q.km ? q.km.toLocaleString('en-GB') + ' km' : car ? 'No car' : '') : '\u00a0') + '</span></span></button></li>';
    }).join('');
  }
  function glance(stage) {
    if (glanceList(stage).length < 2) return '';
    var D = glanceMemo[glanceKey(stage.id)];
    if (!D) setTimeout(function () { var el = document.getElementById('glance-l'); if (el && el.dataset.s === stage.id) el.innerHTML = glanceRows(stage, glanceData(stage)); }, 40);
    return '<section class="panel tl gl" aria-labelledby="gl-h"><h3 id="gl-h">The routes at a glance</h3><ul class="plain" id="glance-l" data-s="' + stage.id + '">' + glanceRows(stage, D) + '</ul><ul class="tl-key"><li><i class="chill"></i>Easy day</li><li><i class="steady"></i>Steady day</li><li><i class="full"></i>Full day</li></ul></section>';
  }
  function optHighlights(o) {
    var bl = blocksOf(o), txt = (o.label + ' ' + o.verdict).toLowerCase(), chips = [];
    chips.push(o.blocks.reduce(function (a, b) { return a + b[1]; }, 0) + ' nights');
    chips.push(o.moves + ' base' + (o.moves === 1 ? '' : 's'));
    if (bl.indexOf('hijiori') >= 0 || /hijiori/.test(txt)) chips.push('Hijiori Onsen');
    if (bl.indexOf('hachinohe') >= 0 || /hachinohe/.test(txt)) chips.push('Sunday market');
    if (/2 full sado|sado full day|three sado/.test(txt)) chips.push('2+ Sado days');
    if (bl.indexOf('kawaguchiko') >= 0 || /fuji-q/.test(txt)) chips.push('Fuji-Q');
    if (/spring/.test(txt)) chips.push('Natural springs');
    if (bl.indexOf('shima') >= 0 || bl.indexOf('kusatsu') >= 0) chips.push('Gunma loop');
    if (bl.indexOf('sawara') >= 0 && bl.indexOf('choshi') >= 0) chips.push('Sawara & Choshi');
    return '<div class="opt-chips">' + chips.map(function (c, i) { return '<span class="ochip' + (i >= 2 ? ' hi' : '') + '">' + esc(c) + '</span>'; }).join('') + '</div>';
  }
  /* The long label without the short name in front of it. */
  function optLong(o) { var p = o.short + ': ', t = o.label.indexOf(p) === 0 ? o.label.slice(p.length) : o.label; return t.charAt(0).toUpperCase() + t.slice(1); }
  function optCard(sid, o) {
    var c = N.chosen(state, sid), inr = c.opt.id === o.id;
    return '<article class="opt ' + (inr ? 'inroute' : '') + '"><button class="hit" data-act="opt" data-s="' + sid + '" data-o="' + o.id + '" data-k="opt-' + sid + o.id + '" aria-label="Open details for ' + esc(o.label) + '">' +
      '<div class="ph">' + pimg(R.photos[o.photo], { sizes: '(min-width: 1100px) 330px, (min-width: 640px) 46vw, 100vw', extra: ' onerror="this.remove()"' }) + '<span class="nophoto" lang="ja" aria-hidden="true">' + esc(o.ja) + '</span></div>' +
      '<div class="bd"><h3>' + esc(o.short || o.label) + '<span class="ja" lang="ja">' + esc(o.ja) + '</span></h3>' + (o.short ? '<p class="opt-l">' + esc(optLong(o)) + '</p>' : '') + '<div class="tags">' + optTags(sid, o) + '</div>' +
      optHighlights(o) +
      '<p class="bases">' + esc(basesText(o)) + (o.balance ? ' <span class="muted">(route rebalances)</span>' : '') + '</p><p>' + esc(o.verdict) + '</p></div></button>' +
      (R.photos[o.photo] ? '<p class="credit">Photo: <a href="' + ea(R.photos[o.photo].page) + '" target="_blank" rel="noopener">' + esc(R.photos[o.photo].author) + ', ' + esc(R.photos[o.photo].license) + '</a></p>' : '') +
      (isF() ? '' : '<div class="foot">' + (optStatus(sid, o.id) !== 'short' ? '<button class="btn small" data-act="ostatus" data-v="short" data-s="' + sid + '" data-o="' + o.id + '" data-k="cs-' + sid + o.id + '">Shortlist</button>' : '<button class="btn small" aria-pressed="true" data-act="ostatus" data-v="short" data-s="' + sid + '" data-o="' + o.id + '" data-k="cs-' + sid + o.id + '">Shortlisted</button>') + '</div>') + '</article>';
  }
  function compare(stage) {
    var c = N.chosen(state, stage.id), os = stage.options.filter(function (o) { return optStatus(stage.id, o.id) !== 'no' || c.opt.id === o.id; });
    var rows = [['What you gain', function (o) { return o.gains.length ? '<ul>' + o.gains.map(function (g) { return '<li>' + esc(g) + '</li>'; }).join('') + '</ul>' : ''; }],
      ['What you give up', function (o) { return o.loses.length ? '<ul>' + o.loses.map(function (g) { return '<li>' + esc(g) + '</li>'; }).join('') + '</ul>' : 'None stated'; }],
      ['Best for you if', function (o) { return esc(o.bestIf); }], ['Nights', function (o) { return esc(basesText(o)); }],
      ['Cost', function (o) { return esc(o.cost); }], ['Extra time', function (o) { return esc(o.time); }], ['Hotel moves', function (o) { return String(o.moves); }],
      ['Weakest link', function (o) { return o.weak ? esc(o.weak) : 'Not specified'; }], ['Later stages', function (o) { return esc(o.later); }]];
    return '<p class="small muted">Your route is shaded. Differences are highlighted.</p><div class="cmp-wrap" tabindex="0" role="region" aria-label="Comparison of ' + esc(stage.title) + ' options"><table class="cmp"><thead><tr><th scope="col">Stage ' + stage.n + '</th>' + os.map(function (o) { return '<th scope="col" class="' + (o.id === c.opt.id ? 'cur' : '') + '">' + esc(o.label) + (o.id === c.opt.id ? '<br><span class="tag inroute">In route</span>' : '') + '</th>'; }).join('') + '</tr></thead><tbody>' +
      rows.filter(function (r) { return os.some(function (o) { return r[1](o); }); }).map(function (r) { var base = r[1](c.opt); return '<tr><th scope="row">' + r[0] + '</th>' + os.map(function (o) { var v = r[1](o); return '<td class="' + (o.id === c.opt.id ? 'cur' : (v !== base ? 'diff' : '')) + '">' + v + '</td>'; }).join('') + '</tr>'; }).join('') +
      '<tr><th scope="row">Status</th>' + os.map(function (o) { return '<td class="' + (o.id === c.opt.id ? 'cur' : '') + '"><button class="btn small" data-act="opt" data-s="' + stage.id + '" data-o="' + o.id + '">Open</button></td>'; }).join('') + '</tr></tbody></table></div>';
  }
  function sadoDeep() {
    var legs = ['naoetsu-ogi-ferry', 'ogi-naoetsu-ferry', 'niigata-ryotsu-ferry', 'ryotsu-niigata-ferry', 'ryotsu-aikawa-bus', 'ogi-aikawa-bus'].map(function (id) { return N.LEG[id]; }).filter(Boolean);
    var core = ['sado-kitazawa', 'sado-kirarium', 'sado-gold-mine', 'sado-kyomachi', 'sado-bugyosho', 'sado-shukunegi'], boats = ['sado-tarai-rikiya', 'sado-tarai-yajima', 'sado-tarai-shukunegi'], opt = ['sado-senkaku', 'sado-sawata-beach', 'sado-toki-park', 'sado-tatakokan'];
    var notes = R.notes.filter(function (n) { return ['ogi', 'aikawa', 'ryotsu'].indexOf(n.block) >= 0; });
    function chips(ids) { return cardGrid(ids); }
    return '<section class="panel" aria-labelledby="sado-h"><h3 id="sado-h">Sado planning view</h3>' +
      '<p class="small">Two port pairs. <b>Naoetsu to Ogi</b> (Kogane Maru car ferry, one sailing pattern, 25 Mar to 23 Nov 2027) and <b>Niigata to Ryotsu</b> (car ferry and jetfoil, all year, more sailings). Kirarium is the visitor centre in Aikawa town. The gold mine is a separate site up the hill.</p>' +
      '<h4>Core sights</h4>' + chips(core) + '<h4>Tub boats compared</h4><div class="cmp-wrap" tabindex="0" role="region" aria-label="Tub boat operators"><table class="cmp"><thead><tr><th scope="col">Operator</th><th scope="col">Where you board</th><th scope="col">Fee</th><th scope="col">Hours and season</th><th scope="col">Notes</th></tr></thead><tbody>' +
      boats.filter(function (id) { return P[id]; }).map(function (id) { var p = P[id]; return '<tr><th scope="row"><button class="btn quiet small" data-act="place" data-id="' + id + '">' + esc(p.name) + '</button></th><td lang="ja">' + esc(p.address) + '</td><td>' + esc(p.fee || 'not stated') + '</td><td>' + esc(p.hours || 'not stated') + '</td><td>' + esc(p.notes || p.special) + ' ' + st(p.status) + '</td></tr>'; }).join('') + '</tbody></table></div>' +
      '<h4>Optional</h4>' + chips(opt) +
      '<h4>Crossings and island buses</h4>' + legs.map(legHtml).join('') +
      '<h4>Island notes</h4>' + notes.map(function (n) { return '<details><summary>' + esc(n.title) + '</summary><div class="in">' + md(n.body) + '<ul class="small ticks">' + srcLinks(n.sources) + '</ul></div></details>'; }).join('') +
      mapBox('sado', ['ogi', 'aikawa', 'ryotsu'], 'Sado map: switch between Ogi, Shukunegi, Aikawa, Sawata and Ryotsu') + '</section>';
  }

  VIEWS.options = function () {
    if (isF()) return '<h2>Open options</h2><p>This page is only in Ben\'s view.</p>';
    var h = '<h2>Open options</h2>';
    STG().forEach(function (s) {
      var c = N.chosen(state, s.id);
      var open = s.options.filter(function (o) { return optStatus(s.id, o.id) !== 'no' && o.id !== c.opt.id; });
      h += '<section class="panel"><h3>' + s.n + '. ' + esc(s.title) + '</h3><p>In route: <b>' + esc(c.opt.label) + '</b> ' + (c.draft ? '<span class="tag draft">Working draft</span>' : '<span class="tag inroute">Your choice</span>') + '</p>' +
        (open.length ? '<ul class="plain">' + open.map(function (o) { return '<li class="ol-row"><div><b>' + esc(o.label) + '</b> ' + optTags(s.id, o) + '<p class="small ol-f">' + esc(o.time) + '</p><p class="small muted">' + esc(o.verdict) + '</p></div><button class="btn small" data-act="opt" data-s="' + s.id + '" data-o="' + o.id + '" aria-label="Compare and choose ' + esc(o.label) + '">Compare</button></li>'; }).join('') + '</ul>' : '<p class="small muted">No other open options here.</p>') + '</section>';
    });
    var mine = Object.keys(state.places).filter(function (id) { return P[id] && state.places[id].st && state.places[id].st !== 'no'; });
    h += '<section class="panel"><h3>My picks and shortlist (' + (mine.length + state.custom.length) + ')</h3>' + (mine.length ? '<div class="places">' + mine.map(function (id) { return placeCard(id, { nophoto: true }); }).join('') + '</div>' : '<p class="small muted">Pick or shortlist places in Explore or from any day card.</p>') +
      (state.custom.length ? '<h4>My own places</h4>' + customList() : '') + '</section>';
    var exO = [], exP = Object.keys(state.places).filter(function (id) { return P[id] && state.places[id].st === 'no'; });
    STG().forEach(function (s) { s.options.forEach(function (o) { if (optStatus(s.id, o.id) === 'no') exO.push([s, o]); }); });
    h += '<section class="panel"><h3>Not interested (' + (exO.length + exP.length) + ')</h3>' + (exO.length + exP.length ? '<ul class="plain">' + exO.map(function (x) { return '<li class="row" style="justify-content:space-between;padding:4px 0"><span>' + esc(x[0].title) + ': <b>' + esc(x[1].label) + '</b></span><button class="btn small" data-act="ostatus" data-v="" data-s="' + x[0].id + '" data-o="' + x[1].id + '">Restore</button></li>'; }).join('') +
      exP.map(function (id) { return '<li class="row" style="justify-content:space-between;padding:4px 0"><span>' + esc(P[id].name) + ' <span class="muted small">' + esc(N.name(P[id].block)) + '</span></span><button class="btn small" data-act="pstatus" data-id="' + id + '" data-v="no">Restore</button></li>'; }).join('') + '</ul>' : '<p class="small muted">Nothing excluded.</p>') + '</section>';
    return h;
  };

  /* ---------- Start, steps and Book (11 Dec 2026 redesign): one home page, one place per job ---------- */
  function progress() {
    var dec = STG().filter(function (s) { return !N.chosen(state, s.id).draft; }).length;
    var bk = myBookings(), bkDone = bk.filter(function (b) { return b.done; }).length;
    var dDone = route.days.filter(function (d) { return state.done && state.done[d.date]; }).length;
    return { dec: dec, nst: STG().length, bk: bk, bkDone: bkDone, dDone: dDone, nd: route.days.length };
  }
  VIEWS.start = function () {
    if (isF()) return fStart();
    var g = progress(), B = N.budget(route, state), cap = (M.budget && M.budget.ceilingSgd) || 7000, html = '', over = B.allIn != null && B.allIn > cap;
    var D = driveDays(), kmT = 0, drv = 0; D.forEach(function (x) { kmT += x.km; drv += x.drive; });
    var td = todayIso(), todo = g.bk.filter(function (b) { return !b.done; }).sort(function (a, b) { return (a.date || '9999') < (b.date || '9999') ? -1 : (a.date || '9999') > (b.date || '9999') ? 1 : 0; });
    var soon = todo.filter(function (b) { return !b.date || b.date >= td; }), next1 = (soon.length ? soon : todo)[0], openN = openNow(g.bk), first = openN && next1 ? { title: openN + (openN === 1 ? ' booking is' : ' bookings are') + ' open now', when: DC().count().done < DC().count().n ? 'Choose your route and hotels first, because they change the list.' : (function (n) { return n ? 'Next to open: ' + n.title + '. ' + n.when : 'Nothing else opens later.'; })(todo.filter(function (b) { return !b.by && (b.opens || b.date) && !bkIsOpen(b); })[0]) } : next1;
    html += X().hero(first ? { href: '#/book', title: first.title, when: first.when } : null, (!isF() && todayIso() < route.days[0].date && DC().count().done < DC().count().n ? '<a class="btn at-go" href="#/decide">Make your choices</a>' + contBtn().replace('btn primary', 'btn at-ghost') : contBtn().replace('btn primary', first && todayIso() < route.days[0].date ? 'btn at-ghost' : 'btn at-go')));
    var dq = DC().count(), task = function (href, t, sub, a, b) { return '<li><a class="tk" href="' + href + '"><span><b>' + t + '</b><small>' + sub + '</small></span><span class="tk-s' + (b && a >= b ? ' done">Done' : '">' + a + ' of ' + b) + '</span><i class="tk-bar" aria-hidden="true"><u style="--v:' + (b ? Math.min(1, a / b).toFixed(3) : 0) + '"></u></i></a></li>'; };
    html += '<section class="panel tasks"><h3>Getting ready</h3><ul class="plain">' +
      task('#/decide', 'Your choices', 'Route, days, hotels and YR\'s flight', dq.done, dq.n) +
      task('#/itinerary/days', 'Check each day', nights(route.total) + ' in ' + route.stays.length + ' places', g.dDone, g.nd) +
      task('#/book', 'Book rooms, ferries and tickets', 'In the order they open', g.bkDone, g.bk.length) +
      '<li><a class="tk" href="#/book/budget"><span><b>Budget</b><small>' + (B.allIn == null ? 'A price is missing' : over ? N.sgd(B.allIn - cap) + ' over ' + N.sgd(cap) : N.sgd(cap - B.allIn) + ' under ' + N.sgd(cap)) + '</small></span><span class="tk-s">' + (B.allIn == null ? 'Not complete' : N.sgd(B.allIn)) + '</span></a></li>' +
      (kmT ? '<li><a class="tk" href="#/drive"><span><b>The whole drive</b><small>' + hm(drv).trim() + ' over ' + D.length + ' days</small></span><span class="tk-s">' + Math.round(kmT).toLocaleString('en-US') + ' km</span></a></li>' : '') + '</ul></section>';
    html += DC().panel();
    html += TL().view();
    html += easyPanel();
    html += RD().homePanel();
    if (route.conflicts.length) html += issuesPanel();
    html += '<div class="start2"><section class="panel"><h3>' + (todo.length > 1 ? 'After that' : 'Do next') + '</h3>' + (todo.length ? '<ul class="plain todo">' + (soon.length ? soon : todo).slice(todo.length > 1 ? 1 : 0, 5).map(function (b) { return '<li><b>' + esc(b.title) + '</b><span class="small muted">' + esc(b.when) + '</span></li>'; }).join('') + '</ul>' : '<p>Everything is booked.</p>') +
      '<div class="row"><a class="btn primary" href="#/book">Open bookings</a><a class="btn quiet" href="#/dates">Important dates</a></div></section>' +
      '<section class="panel"><h3>Your route</h3><ol class="choices">' + STG().map(function (s) { var c = N.chosen(state, s.id), oph = c.opt.photo && R.photos[c.opt.photo];
        return '<li><a href="#/route/' + s.id + '">' + (oph ? '<span class="c-th">' + pimg(oph, { sizes: '56px', alt: '' }) + '</span>' : '<span class="c-th" lang="ja" aria-hidden="true">' + esc(s.ja.slice(0, 1)) + '</span>') + '<span class="ct">' + esc(s.title) + ', ' + s.options.length + (s.options.length === 1 ? ' plan' : ' plans') + '</span><span class="cv">' + esc(c.opt.label) + '</span><span class="tag ' + (c.draft ? 'draft' : 'inroute') + '">' + (c.draft ? 'Not chosen yet' : 'Your choice') + '</span></a></li>'; }).join('') + '</ol>' +
      '<div class="row"><a class="btn quiet" href="#/options">Shortlist and hidden options</a></div></section></div>';
    var LR = X().listRows(), Ln = { on: 0, moved: 0, opt: 0, out: 0 }; LR.forEach(function (q) { Ln[q.st === 'bed' ? 'on' : q.st]++; });
    if (LR.length) html += '<section class="panel"><h3>Your 22 December file</h3><p>' + (Ln.on + Ln.moved) + ' of your ' + LR.length + ' stops are on the plan. ' + (Ln.opt ? Ln.opt + ' more are optional on their day. ' : '') + (Ln.out ? Ln.out + (Ln.out === 1 ? ' is left out. ' : ' are left out. ') : '') + 'Each day says what moved and why.</p><div class="row"><a class="btn" href="#/list">Check the full list</a></div></section>';
    html += syncPanel();
    html += sharePanel();
    html += X().offlinePanel();
    html += '<section class="panel quiet"><h3>Also here</h3><ul class="plain also"><li><a href="#/discover">Explore places</a>: every researched sight, meal and bath, with what is already on your days.</li><li><a href="#/research">Research and sources</a>: the notes and every page the research used.</li><li><a href="#/book/export">Export</a>: the whole plan as one Markdown file.</li></ul><p class="small muted">' + (syncUrl() ? 'Confirmed stops and route choices sync automatically when connected. Private notes and budget entries stay in this browser.' : 'Changes save on this device. Connect sync to use them on another device.') + '</p></section>';
    return '<h2 class="vh">Home</h2>' + html;
  };
  VIEWS.list = function () { return '<h2>Your list</h2>' + (isF() ? '<p>This page is only in Ben\'s view.</p>' : X().listView()); };
  /* Five tabs in one row. The pages people open once or twice sit behind More. */
  function moreItems() { return [['stamps', 'Stamp book', 'One stamp for each town you sleep in'], ['tickets', 'Cheaper tickets', 'Passes and discounts worth buying'], ['laundry', 'Laundry', 'Which nights have a washer'], ['dates', 'Important dates', 'When to book, pay and check in']].concat(isF() ? [] : [['export', 'Export', 'The whole plan as one text file']]); }
  function bookNav(cur, cls) {
    var tabs = [['bookings', 'Bookings'], ['stays', 'Rooms'], ['budget', isF() ? 'Your share' : 'Budget']].concat(isF() ? [] : [['split', 'Split']]), more = moreItems().filter(function (m) { return m[0] === cur; })[0];
    return '<nav class="' + cls + ' book5" aria-label="Book sections">' + tabs.map(function (t) { return '<a href="#/book/' + t[0] + '"' + (t[0] === cur ? ' aria-current="page"' : '') + '>' + t[1] + '</a>'; }).join('') + '<a href="#/book/more"' + (more || cur === 'more' ? ' aria-current="page"' : '') + '>More</a></nav>' + (more ? '<p class="bk-back"><a href="#/book/more">More</a> <span aria-hidden="true">/</span> ' + more[1] + '</p>' : '');
  }
  function lookPanel() { return '<section class="panel look"><h3>Light or dark</h3><div class="look-b" role="group" aria-label="Light or dark">' + [['auto', 'Like my phone'], ['light', 'Light'], ['dark', 'Dark']].map(function (l) { return '<button type="button" data-theme-set="' + l[0] + '" aria-pressed="false"><i class="lk-' + l[0] + '" aria-hidden="true"></i>' + l[1] + '</button>'; }).join('') + '</div></section>'; }
  function moreView() { return lookPanel() + '<section class="panel"><h3 class="vh">More</h3><ul class="plain bk-more"><li><button type="button" data-act="poster"><span><b>Trip poster</b><small class="muted">The whole route as a picture to save</small></span>' + icon('chev') + '</button></li>' + moreItems().map(function (m) { return '<li><a href="#/' + (m[0] === 'dates' ? 'dates' : 'book/' + m[0]) + '"><span><b>' + m[1] + '</b><small class="muted">' + m[2] + '</small></span>' + icon('chev') + '</a></li>'; }).join('') + '</ul></section>'; }
  VIEWS.book = function (h) {
    var sub = ['bookings', 'stays', 'budget', 'tickets', 'laundry', 'more', 'stamps'].concat(isF() ? [] : ['split', 'export']).indexOf(h.arg) >= 0 ? h.arg : (h.arg === 'nights' ? 'stays' : 'bookings');
    var body = sub === 'more' ? moreView() : sub === 'stamps' ? SK().view() : sub === 'stays' ? IT.nights(h) : sub === 'budget' && isF() ? fBudgetView() : sub === 'tickets' ? ticketsView() : sub === 'split' ? SP().view() : IT[sub](h);
    return '<h2 class="vh">Book and budget</h2>' + bookNav(sub, 'seg') + body;
  };
  function exploreNav(cur) {
    return '<nav class="seg exp2" aria-label="Explore sections"><a href="#/discover"' + (cur === 'places' ? ' aria-current="page"' : '') + '>Places</a><a href="#/research"' + (cur === 'research' ? ' aria-current="page"' : '') + '>Research and sources</a></nav>';
  }

  VIEWS.itinerary = function (h) {
    var tabs = [['days', 'Days'], ['nights', 'Nights'], ['budget', 'Budget'], ['laundry', 'Laundry'], ['bookings', 'Bookings'], ['export', 'Export']];
    var sub = IT[h.arg] ? h.arg : 'days', cur = tabs.filter(function (t) { return t[0] === sub; })[0][1];
    var links = tabs.map(function (t) { return '<a href="#/itinerary/' + t[0] + '"' + (t[0] === sub ? ' aria-current="page"' : '') + '>' + t[1] + '</a>'; }).join('');
    var tools = '<details class="tools"><summary><span class="tl0">Plan tools</span><b>' + cur + '</b>' + icon('chev') + '</summary><nav class="tools-menu" aria-label="Plan tools">' + links + '</nav></details>' +
      '<nav class="seg tools-seg" aria-label="Plan tools">' + links + '</nav>';
    if (sub !== 'days') return VIEWS.book({ view: 'book', arg: sub });
    return daysNav('days') + '<h2 class="vh">Each day</h2>' + IT.days(h, '');
  };
  var IT = {};
  IT.days = function (h, tools) {
    var ds = route.days.map(function (x) { return x.date; });
    if (h && ds.indexOf(h.arg2) >= 0) curDay = h.arg2;
    if (ds.indexOf(curDay) < 0) curDay = ds[0];
    var i = ds.indexOf(curDay), dir = prevDayIdx == null || prevDayIdx === i ? 0 : (i > prevDayIdx ? 1 : -1);
    var now = Date.now(), quick = dir !== 0 && now - lastDayT < 350;
    if (dir) lastDayT = now;
    if (firstDeck) { dir = 'in'; firstDeck = false; }
    prevDayIdx = i;
    var bk = myBookings(), prev = ds[i - 1], next = ds[i + 1], nd = ds.filter(function (d) { return state.done && state.done[d]; }).length;
    var arw = function (dd, k, lab, path) { return dd ? '<a class="btn dsw-b" href="#/itinerary/days/' + dd + '" data-k="' + k + '" aria-label="' + lab + ', ' + N.fmt(dd) + '"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + path + '"/></svg></a>' : '<span class="dsw-b off" aria-hidden="true"></span>'; };
    var sw = '<nav class="dsw" aria-label="Days">' + arw(prev, 'dprev', 'Previous day', 'M15 5l-7 7 7 7') +
      '<button class="dsw-c" data-act="alldays" aria-expanded="false" aria-controls="alldays"><b>' + N.fmt(curDay) + '</b><span>Day ' + (i + 1) + ' of ' + ds.length + '</span></button>' +
      arw(next, 'dnext', 'Next day', 'M9 5l7 7-7 7') + '</nav>';
    var all = '<div class="alldays" id="alldays" hidden><p class="small muted">' + nd + ' of ' + ds.length + ' days planned. Green dots: breakfast, lunch and dinner that are set.</p><ol class="dgrid">' + route.days.map(function (x, k) {
      return '<li><a href="#/itinerary/days/' + x.date + '" class="' + (k === i ? 'cur' : '') + (state.done && state.done[x.date] ? ' done' : '') + '"' + (k === i ? ' aria-current="date"' : '') + '><span class="dd">' + N.fmt(x.date).replace(/^\w+ /, '') + '</span><span class="dk" lang="ja">' + esc(x.night ? jaName(x.night.block) : '成田') + '</span></a></li>';
    }).join('') + '</ol></div>';
    var html = '<div class="dview"><div class="dtop">' + tools + sw + '</div>' + all + ribbon(curDay, '#/itinerary/days/') + '<div class="deck" data-dir="' + (quick ? 0 : dir) + '">' + route.days.map(function (x) { return dayCard(x, bk); }).join('') + '</div>' + holidayPanel() + '</div>';
    return html;
  };
  /* 24 Dec 2026: what to know on the road, food near the hotel and the last check-in. Text and links are in extra-1224.js. */
  function pendMeal(ids, sched) { return sched && sched.confCount ? ids.filter(function (id) { var im = sched.itemsById[id], q = sched.all.byId[id]; return P[id] && im && im.meal && !sched.main.byId[id] && q && q.arr >= 630 && q.arr <= 870; })[0] || null : null; }
  function lastIn(x) { var h = x && x.night && N.stayOf(x.night.block, state); return h && (M.stayRules || {})[h.name] || {}; }
  /* The hotel number, for a call and as the target in a Japanese car navigation. */
  function stayPhone(stay, car) { var t = stay && (M.stayPhones || {})[stay.name]; return t ? '<dt>Phone</dt><dd><a href="tel:' + esc(t[0]) + '">' + esc(t[0]) + '</a><br><span class="small muted">' + (car ? 'Try this number in the car navigation. ' : '') + '<a href="' + ea(t[1]) + '" target="_blank" rel="noopener">Source</a></span></dd>' : ''; }
  function newBed(x) {
    var prev = dayOf(N.add(x.date, -1));
    return !!(x.night && !(prev && prev.night && prev.night.block === x.night.block));
  }
  function sunsetMargin(x, eta) {
    var stay = newBed(x) && N.stayOf(x.night.block, state);
    var pt = stay && stay.name === 'Koganezaki Furofushi Onsen' && (P[stay.place] || basePt(x.night.block));
    return pt && eta != null ? Math.round(X().sun(x.date, pt.lat, pt.lng).set) - Math.round(eta) : null;
  }
  /* The one stop that would bring you there in time, never taken off by itself. */
  function lateFix(x, late) {
    var now = dayPlan(x), rows = skipRows(x, now).filter(function (r) { return !r.off && r.gain >= late; }), q = rows.filter(function (r) { return easySkip(r.id, x.date); })[0] || rows[rows.length - 1];
    return (q ? ' Without ' + esc(P[q.id].name.replace(/\s*\(.*$/, '')) + ' you arrive at about ' + fmtClock(now.eta - q.gain) + '.' : '') + ' <button class="link-btn" data-act="lighter" data-d="' + x.date + '">See what you can skip</button>';
  }
  function hotelArrival(x, eta) {
    var r = lastIn(x), sun = sunsetMargin(x, eta);
    if (!newBed(x)) r = { tel: r.tel };
    var details = (r.l ? 'Last check-in is ' + fmtClock(r.l) + '. ' : '') +
      (r.ld ? 'Check in by ' + fmtClock(r.ld) + (/dinner optional/.test(stayMeals(N.stayOf(x.night.block, state)).stayBadge || '') ? ' if you book dinner there. ' : ' for dinner. ') : '') +
      (r.tel ? '<a href="tel:' + esc(r.tel) + '">Call ' + esc(r.tel) + '</a>' : '');
    var warnings = [[r.ld, 'dinner'], [r.l, 'last check-in']].map(function (entry) {
      var margin = entry[0] - eta;
      if (eta == null || !entry[0] || margin > 30) return '';
      return '<p role="status" class="ds-ferry-warn">' + (margin < 0 ? 'Arrival is ' + fmtDur(-margin) + ' after' : margin === 0 ? 'Arrival is at' : 'Only ' + fmtDur(margin) + ' before') + ' the ' + entry[1] + ' deadline.' + (margin < 0 && !isF() ? lateFix(x, -margin) : '') + '</p>';
    }).join('');
    return (details ? '<p class="small ds-check-in">' + details + '</p>' : '') + warnings +
      (sun == null ? '' : '<p class="small">Arrival at ' + fmtClock(eta) + (sun === 0 ? ' is at sunset.' : ' is ' + Math.abs(sun) + ' min' + (sun > 0 ? ' before' : ' after') + ' sunset.') + '</p>');
  }
  function noteFold(x, id, title, small, body) { return '<details class="ds-fold" id="ds-' + x.date + '-' + id + '" data-optkey="fold:' + esc(x.date) + ':' + id + '"><summary><span>' + title + '</span><small>' + small + '</small></summary><div class="ds-in">' + body + '</div></details>'; }
  function fillUp(l) { return l[0] === 'Fuel' && /Fill up/.test(l[1]); }
  function roadLines(x, sched) {
    var q = sched ? (M.road || []).filter(function (r) { return r.d === x.date && !r.free === !!sched.isCarDay && r.need.some(function (id) { return (x.places || []).indexOf(id) >= 0; }); })[0] : null; if (!q) return [];
    /* A line can have its own condition: a stop that is still on, or @town for where you sleep. */
    var on = function (id) { return id[0] === '@' ? !!x.night && x.night.block === id.slice(1) : (x.places || []).indexOf(id) >= 0 && (state.stopStatus || {})[x.date + ':' + id] !== 'skip'; }, L = q.L.filter(function (l) { return !l[3] || l[3].some(on); }); L.free = q.free; return L;
  }
  function roadFold(x, sched) {
    var L0 = roadLines(x, sched), L = L0.filter(function (l) { return !fillUp(l); }), q = { free: L0.free }; if (!L.length) return '';
    var ks = L.map(function (l) { return { Fuel: 'fuel', Stop: 'a place to stop', Road: 'tolls and closures', Car: 'the car pick-up', Eat: 'food', Bus: 'buses', Boat: 'the ferry', Pay: 'how to pay', Bag: 'bags', See: 'something to see', News: 'news' }[l[0]]; }).filter(function (k, i, a) { return a.indexOf(k) === i; }).join(', ');
    return noteFold(x, 'road', q.free ? 'Getting around today' : 'On the road today', ks, '<ul class="plain ds-notes">' + L.map(function (l) { return '<li><span class="k">' + l[0] + '</span><span>' + esc(l[1]) + '<span class="ds-nl"><a href="' + ea(l[2]) + '" target="_blank" rel="noopener">Source<span class="vh"> for ' + esc(l[1].slice(0, 40)) + '</span></a></span></span></li>'; }).join('') + '</ul><p class="small muted">Read from 23 to 27 Dec 2026. ' + (q.free ? 'Times can change by 2027.' : 'Check closures again the week before.') + '</p>');
  }
  /* The planner's own guess for a train or bus leg, as there is no timetable behind it. */
  function rideMin(hp, id, sched, prev) {
    var B = sched && sched.all && sched.all.byId || {}, q = hp.k === 'train' && !hp.g && B[id], p = B[prev];
    /* Only when the plan really goes from the stop above to this one. */
    if (!q || !p || Object.keys(B).some(function (k) { return k !== id && k !== prev && B[k].arr >= p.dep && B[k].arr < q.arr; })) return '';
    var m = q.drive; return m ? ', very roughly ' + m5(m) + ' min' : ''; }
  function holidayPanel() {
    var cal = M.calendar || []; if (!cal.length) return '';
    return '<details class="panel hols" id="d-hol"><summary>Holidays and school breaks (' + cal.length + ')</summary><div class="in"><ul class="plain">' + cal.map(function (c) {
      var src = (c.sources || []).map(function (id) { var x = N.SRC[id]; return x ? '<a href="' + ea(x.url) + '" target="_blank" rel="noopener">' + esc(x.publisher) + '</a>' : ''; }).filter(Boolean).join(', ');
      return '<li class="hol-row ' + c.level + '"><b>' + esc(c.title) + '</b> <span class="muted small">' + esc(c.when) + '</span> ' + st(c.status) + '<br><span class="small">' + esc(c.body) + (src ? ' Source: ' + src + '.' : '') + '</span></li>';
    }).join('') + '</ul></div></details>';
  }
  /* ---------- day editing ---------- */
  var SLOTS = N.SLOTS, edQ = '', edAll = false, edSlot = 'morning', edT = null;
  function dayOf(dt) { return route.days.filter(function (d) { return d.date === dt; })[0]; }
  function dayEndpoints(x, s) {
    if (!x) return { startPt: null, endPt: null, isCarDay: false };
    var prev = route.days[x.i - 1], cs = (M.budget.car && M.budget.car.stages) || [];
    var carAM = x.date <= '2027-06-03' && !!(prev && prev.night && cs.indexOf(prev.night.stage) >= 0);
    var carPM = x.date <= '2027-06-03' && !!(x.night && cs.indexOf(x.night.stage) >= 0);
    var stPt = function (st) {
      if (!st) return null;
      var ss = N.stayOf(st.block, s), sp = ss && ss.place && P[ss.place], cc = R.centres.filter(function (z) { return z.block === st.block; })[0];
      return sp && sp.lat != null ? sp : cc || null;
    };
    return { startPt: carAM ? stPt(prev.night) : null, endPt: carPM ? stPt(x.night) : null, isCarDay: carAM || carPM };
  }
  function itemName(x, it) { if (P[it.id]) return P[it.id].name; var c = state.custom.filter(function (cc) { return cc.id === it.id; })[0]; return c ? c.name : it.id; }
  function seedItems(x) {
    if (x.edited) return x.items.map(function (it) { return Object.assign({}, it); });
    var out = [], food = 0, plain = x.places.filter(function (id) { var t = P[id].types; return !(t.indexOf('food') >= 0 || t.indexOf('cafe') >= 0 || t.indexOf('bath') >= 0); }), half = Math.ceil(plain.length / 2);
    x.places.forEach(function (id) {
      var t = P[id].types, slot;
      if (t.indexOf('bath') >= 0) slot = 'evening';
      else if (t.indexOf('food') >= 0) slot = food++ ? 'evening' : 'lunch';
      else if (t.indexOf('cafe') >= 0) slot = 'afternoon';
      else slot = plain.indexOf(id) < half ? 'morning' : 'afternoon';
      out.push({ id: id, slot: slot });
    });
    x.custom.forEach(function (c) { out.push({ id: c.id, slot: 'any' }); });
    return out;
  }
  function editDay(dt, fn, msg) {
    var x = dayOf(dt); if (!x) return;
    commit(function (s) {
      s.dayEdit = s.dayEdit || {};
      var ed = s.dayEdit[dt];
      if (!ed || ed.ctx !== x.ctx) ed = s.dayEdit[dt] = { ctx: x.ctx, items: seedItems(x) };
      fn(ed, s);
    }, msg);
  }
  function clearDayMeal(s, date, id) {
    var meals = (s.dayMeals || {})[date];
    if (!meals) return;
    if (id == null) { delete s.dayMeals[date]; return; }
    ['lunch', 'dinner'].forEach(function (m) { if (meals[m] === id) delete meals[m]; });
    if (!Object.keys(meals).length) delete s.dayMeals[date];
  }
  function assignPlace(s, id, date) {
    var p = s.places[id] || { st: 'pick' }, prev = p.date;
    p.date = date || null;
    if (!p.st || date && p.st === 'no') p.st = 'pick';
    s.places[id] = p;
    if (prev && prev !== date) {
      var old = (s.dayEdit || {})[prev];
      if (old) old.items = old.items.filter(function (it) { return it.id !== id; });
      clearDayMeal(s, prev, id);
    }
    var day = dayOf(date), place = P[id];
    if (!day || !place || day.places.includes(id) || (day.extras || []).includes(id)) return;
    var blocks = [place.block].concat(place.alsoBlocks || []);
    if (route.stays.some(function (stay) { return blocks.includes(stay.block) && date >= stay.checkIn && date <= stay.checkOut; })) return;
    s.dayEdit = s.dayEdit || {};
    var items = seedItems(day), ep = dayEndpoints(day, s);
    var ids = items.filter(function (it) { return !it.late && P[it.id]; }).map(function (it) { return it.id; });
    var next = ids[N.bestInsertIndex(ids, id, ep.startPt, ep.endPt)];
    items.splice(next ? items.findIndex(function (it) { return it.id === next; }) : items.length, 0, { id: id, slot: 'any' });
    s.dayEdit[date] = { ctx: day.ctx, items: items };
  }
  function sortSlot(items, slot) {
    var idx = [], its = [];
    items.forEach(function (it, i) { if (it.slot === slot) { idx.push(i); its.push(it); } });
    var timed = its.filter(function (it) { return it.time; }).sort(function (a, b) { return a.time < b.time ? -1 : a.time > b.time ? 1 : 0; }), rest = its.filter(function (it) { return !it.time; });
    timed.concat(rest).forEach(function (it, k) { items[idx[k]] = it; });
  }
  function slotsHtml(x) {
    return '<div class="slots">' + SLOTS.map(function (sl) {
      var its = x.items.filter(function (it) { return it.slot === sl[0]; }); if (!its.length) return '';
      return '<div class="sl"><h4>' + sl[1] + '</h4><ul class="plain">' + its.map(function (it) {
        var t = it.time ? '<span class="tm">' + esc(it.time) + '</span> ' : '';
        if (P[it.id]) { var cl = N.closedOn(P[it.id], x.date); return '<li class="' + (cl ? 'closed' : '') + '">' + t + '<button class="btn quiet small" data-act="place" data-id="' + it.id + '">' + esc(P[it.id].name) + (cl ? ' (closed)' : '') + '</button></li>'; }
        var c = x.custom.filter(function (cc) { return cc.id === it.id; })[0]; if (!c) return '';
        return '<li>' + t + '<b>My place:</b> ' + esc(c.name) + (c.url ? ' <a href="' + eu(c.url) + '" target="_blank" rel="noopener">Maps</a>' : '') + (c.note ? '<br><span class="small muted">' + esc(c.note) + '</span>' : '') + '</li>';
      }).join('') + '</ul></div>';
    }).join('') + '</div>';
  }
  function dayEditor(dt) {
    var x = dayOf(dt);
    if (!x) return sheetHead('Edit day') + '<div class="sheet-body"><p>This date is not in the trip.</p></div>';
    var items = seedItems(x), used = items.map(function (it) { return it.id; });
    var epEd = dayEndpoints(x, state);
    var edOpt = x.places.length >= 2 && dt !== '2027-06-02' ? N.optimizeStopOrder(x.places, epEd.startPt, epEd.endPt, { date: dt }) : null;
    var h = sheetHead('Edit ' + N.fmt(dt), esc(x.plan.title)) + '<div class="sheet-body stack">' +
      '<p class="small muted">Changes save as you go and can be undone. Bases for this day: ' + esc(x.blocks.map(N.name).join(', ')) + '. ' + (x.edited ? 'This day is edited by you.' : 'This is the planner\'s plan. Your first change saves it as your own.') + '</p>' +
      (!isF() && edOpt && edOpt.changed && edOpt.savedKm >= 1.0 ? '<p><button class="btn small primary" data-act="day-opt-order" data-d="' + dt + '">Auto-optimize order (save about ' + (edOpt.savedKm < 10 ? edOpt.savedKm.toFixed(1) : Math.round(edOpt.savedKm)) + ' km)</button></p>' : '');
    SLOTS.forEach(function (sl) {
      var its = items.filter(function (it) { return it.slot === sl[0]; });
      h += '<section class="slot"><h3>' + sl[1] + ' <span class="small muted">(' + its.length + ')</span></h3>';
      if (!its.length) h += '<p class="small muted">Nothing here yet.</p>';
      else h += '<ol class="edl">' + its.map(function (it, k) {
        var nm = itemName(x, it), id = esc(it.id), cl = P[it.id] && N.closedOn(P[it.id], dt);
        return '<li><div class="nm"><span>' + esc(nm) + (P[it.id] ? '' : ' <span class="tag">My place</span>') + (cl ? ' <span class="tag no">Closed: ' + esc(cl) + '</span>' : '') + '</span>' +
          '<button class="btn small st-no" data-act="ed-del" data-d="' + dt + '" data-id="' + id + '" aria-label="Remove ' + esc(nm) + ' from this day">Remove</button></div><div class="ctl">' +
          '<label class="vh" for="et-' + id + '">Time for ' + esc(nm) + '</label><input id="et-' + id + '" type="time" data-bind="ed-time" data-d="' + dt + '" data-id="' + id + '" data-k="et-' + id + '" value="' + esc(it.time || '') + '">' +
          '<label class="vh" for="es-' + id + '">Slot for ' + esc(nm) + '</label><select id="es-' + id + '" data-bind="ed-slot" data-d="' + dt + '" data-id="' + id + '" data-k="es-' + id + '">' + SLOTS.map(function (o) { return '<option value="' + o[0] + '"' + (o[0] === it.slot ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select>' +
          '<button class="btn small" data-act="ed-move" data-d="' + dt + '" data-id="' + id + '" data-dir="-1" data-k="eu-' + id + '" aria-label="Move ' + esc(nm) + ' earlier"' + (k === 0 ? ' disabled' : '') + '>&uarr;</button>' +
          '<button class="btn small" data-act="ed-move" data-d="' + dt + '" data-id="' + id + '" data-dir="1" data-k="ed-' + id + '" aria-label="Move ' + esc(nm) + ' later"' + (k === its.length - 1 ? ' disabled' : '') + '>&darr;</button></div></li>';
      }).join('') + '</ol>';
      h += '</section>';
    });
    var q = edQ.toLowerCase();
    var cands = R.places.filter(function (p) {
      if (used.indexOf(p.id) >= 0 || (state.places[p.id] || {}).st === 'no') return false;
      var near = [p.block].concat(p.alsoBlocks || []).some(function (b) { return x.blocks.indexOf(b) >= 0; });
      if (!edAll && !near) return false;
      return !q || (p.name + ' ' + p.ja + ' ' + p.town + ' ' + p.types.join(' ')).toLowerCase().indexOf(q) >= 0;
    }).sort(function (a, b) { var na = x.blocks.indexOf(a.block) >= 0 ? 0 : 1, nb = x.blocks.indexOf(b.block) >= 0 ? 0 : 1; return na - nb || 'hgdo'.indexOf(a.fit[0]) - 'hgdo'.indexOf(b.fit[0]); });
    var shown = cands.slice(0, 40);
    var mine = state.custom.filter(function (c) { return used.indexOf(c.id) < 0 && (!q || c.name.toLowerCase().indexOf(q) >= 0); });
    h += '<section class="slot add"><h3>Add a place</h3><div class="filters">' +
      '<div><label class="f" for="ed-slot-add">Add to</label><select id="ed-slot-add" data-bind="ed-addslot" data-k="ed-addslot">' + SLOTS.map(function (o) { return '<option value="' + o[0] + '"' + (o[0] === edSlot ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select></div>' +
      '<div class="wide"><label class="f" for="ed-q">Search</label><input id="ed-q" type="search" data-bind="ed-q" data-d="' + dt + '" value="' + esc(edQ) + '" placeholder="Name, town or type"></div></div>' +
      '<label class="row" style="gap:10px"><input type="checkbox" data-bind="ed-all" data-k="ed-all" ' + (edAll ? 'checked' : '') + ' style="width:24px;height:24px"> Show places from every base, not only ' + esc(x.blocks.map(N.name).join(' and ')) + '</label>' +
      '<p class="small muted">' + cands.length + ' place' + (cands.length === 1 ? '' : 's') + (cands.length > shown.length ? ', first ' + shown.length + ' shown. Search to narrow.' : '.') + '</p>' +
      '<ul class="plain addl">' + shown.map(function (p) { return '<li><button class="btn small" data-act="ed-add" data-d="' + dt + '" data-id="' + esc(p.id) + '" aria-label="Add ' + esc(p.name) + '">Add</button><span><b>' + esc(p.name) + '</b> <span class="small muted">' + esc(p.town) + ', ' + esc(N.name(p.block)) + '. ' + esc(FIT[p.fit] || p.fit) + '. ' + esc(p.types.join(', ')) + '</span>' + (N.closedOn(p, dt) ? ' <span class="tag no">Closed that day</span>' : '') + '</span></li>'; }).join('') + '</ul>' +
      (mine.length ? '<h4>My own places</h4><ul class="plain addl">' + mine.map(function (c) { return '<li><button class="btn small" data-act="ed-add" data-d="' + dt + '" data-id="' + esc(c.id) + '" aria-label="Add ' + esc(c.name) + '">Add</button><span><b>' + esc(c.name) + '</b> <span class="small muted">' + (c.date ? 'Now on ' + N.fmt(c.date) + '. Adding moves it here.' : 'Unassigned') + '</span></span></li>'; }).join('') + '</ul>' : '<p class="small muted">Your own places from Discover also show here.</p>') + '</section>';
    h += '<div class="row"><button class="btn primary" data-act="close">Done</button>' + (x.edited ? '<button class="btn" data-act="ed-reset" data-d="' + dt + '">Go back to the planner\'s plan</button>' : '') + '</div></div>';
    return h;
  }

  /* Chain lookout: nearest branch of each chain within 3.5 km of the day's places, hotel or base stations. Mentai Park items show on nights in their base. */
  var CHAIN = { marugame: 'Marugame Seimen', hanamaru: 'Hanamaru Udon', freshness: 'Freshness Burger', 'mentai-park': 'Mentai Park Izu', 'mentai-shop': 'Mentai Park Ito shop' };
  var CHAIN_NEAR = { 'mentai-park': 'optional detour from Mishima', 'mentai-shop': 'taxi from Hatoya' };
  function lookout(x) {
    var anchors = [], best = {}, nb = x.night ? x.night.block : null;
    (x.places || []).forEach(function (id) { var p = P[id]; if (p && !p.chain && p.lat) anchors.push(p); });
    if (nb) {
      var so = N.stayOf(nb, state), sp = so && P[so.place];
      if (sp) anchors.push(sp);
      R.centres.forEach(function (c) { if (c.block === nb && !/Narita/.test(c.name)) anchors.push(c); });
    }
    R.places.forEach(function (p) {
      if (!p.chain) return;
      if (CHAIN_NEAR[p.chain]) { if (p.block === nb) best[p.chain] = { p: p }; return; }
      anchors.forEach(function (a) { var d = N.km(a.lat, a.lng, p.lat, p.lng); if (d <= 3.5 && (!best[p.chain] || d < best[p.chain].d)) best[p.chain] = { p: p, a: a, d: d }; });
    });
    var items = Object.keys(CHAIN).filter(function (k) { return best[k]; }).map(function (k) { return best[k]; });
    if (!items.length) return '';
    return '<p class="small lookout"><b>Lookout:</b> ' + items.map(function (b) {
      var an = b.a ? String(b.a.name).replace(/ \([^)]*\)$/, '') : '';
      var where = CHAIN_NEAR[b.p.chain] || (b.d < 0.2 ? 'by ' + an : 'about ' + (Math.round(b.d * 10) / 10) + ' km from ' + an);
      return '<a href="' + ea(N.mapsUrl(b.p)) + '" target="_blank" rel="noopener">' + esc(CHAIN[b.p.chain]) + '</a> (' + esc(where) + ')';
    }).join(', ') + '. ' + (items.some(function (b) { return !CHAIN_NEAR[b.p.chain]; }) ? '<span class="muted">Chain branches from OpenStreetMap, ' + st('unverified') + ' Straight-line distances.</span>' : '') + '</p>';
  }
  /* ---------- day planner ---------- */
  var curDay = null, prevDayIdx = null, lastDayT = 0, firstDeck = true, selPlace = {}, lastSavedStop = '', lastSavedT = null;
  var ICON = {
    chev: '<path d="M9 5l7 7-7 7"/>',
    pen: '<path d="M4 20l4.5-1 10-10a2.1 2.1 0 0 0-3-3l-10 10z"/>',
    plus: '<path d="M12 5v14M5 12h14"/>'
  };
  function icon(k) { return '<svg viewBox="0 0 24 24" aria-hidden="true">' + ICON[k] + '</svg>'; }
  function isFood(id) { var t = (P[id] && P[id].types) || []; return t.indexOf('food') >= 0 || t.indexOf('cafe') >= 0; }
  function firstPhoto(ids) { for (var i = 0; i < ids.length; i++) if (R.photos[ids[i]]) return ids[i]; return null; }
  function stagesOn(date) {
    return STG().filter(function (s) {
      var ss = stageStays(s.id), d;
      if (ss.length) d = ss[0].checkIn;
      else { var before = route.stays.filter(function (x) { return +x.stage.slice(1) < s.n; }); d = before.length ? before[before.length - 1].checkOut : route.days[0].date; }
      return d === date;
    });
  }
  /* Walking routes: the day's places split into groups that sit within 2.5 km of the one before, each group as a Google Maps walking route. */
  /* The day in order: numbered stops, and between them how you get there. Straight-line distance picks walk (1.2 km or less),
     car on car days, or train and bus. The long hop of a train or ferry transfer takes the transfer's mode. */
  /* Road and footpath shapes from data/drive-geo.js (tools/build_drive.js). Car times get the usual 25 percent. */
  function geoOf(a, b, k) { var G = window.NB_DRIVE; if (!G || !a || !b) return null; var key = N.driveKey(a, b); return k === 'walk' ? (G.walk || {})[key] || null : k === 'car' ? (G.seg || {})[key] || null : k === 'ferry' ? (G.ferry || {})[key] || null : null; }
  function m5(min) { return Math.max(5, Math.round(min / 5) * 5); }
  var dpCache = { r: null, by: {} };
  function driveFor(dt) { if (dpCache.r !== route) { dpCache.r = route; dpCache.by = {}; N.drivePath(route, state, (window.NB_DRIVE || {}).pins).forEach(function (d) { dpCache.by[d.date] = d; }); } return dpCache.by[dt] || null; }
  /* Optional stops (the plan's extras) set where they fit on the day's route, with the time each one adds. Car days price the
     detour on the road data (best place in the day's order). Other days use the walk to the nearest stop. Over 45 min extra
     travel, or far from every stop on a train day, makes it low priority. */
  function optStops(x) {
    var ids = (x.places || []).filter(function (id) { return P[id] && P[id].lat != null; }), d = driveFor(x.date), out = [];
    function carCost(a, b) {
      var km = N.km(a.lat, a.lng, b.lat, b.lng);
      if (km < 0.05) return { min: 0, k: 'car' };
      var g = geoOf(a, b, 'car');
      if (g) return { min: g.min * 1.25, k: 'car' };
      if (km <= 1.5) return { min: Math.max(1, km * 1.3 / 25 * 60), k: 'car' };
      return null;
    }
    (x.extras || []).forEach(function (id) {
      var e = P[id]; if (!e || e.lat == null) return;
      var o = { id: id, after: 0, add: null, mode: 'off', km: null, low: false };
      if (d) {
        d.hops.forEach(function (h, i) {
          if (h.k !== 'car') return;
          var c1 = carCost(h.a, e), c2 = carCost(e, h.b), c0 = carCost(h.a, h.b); if (!c1 || !c2 || !c0) return;
          var add = c1.min + c2.min - c0.min;
          if (o.add == null || add < o.add) { o.add = Math.max(0, add); o.mode = 'car'; o.hop = i; }
        });
        if (o.add == null) {
          var sd = null;
          d.hops.forEach(function (h, i) {
            if (h.k !== 'car') return;
            var s = N.km(h.a.lat, h.a.lng, e.lat, e.lng) + N.km(e.lat, e.lng, h.b.lat, h.b.lng) - h.km;
            if (sd == null || s < sd) { sd = s; o.hop = i; }
          });
          o.km = sd;
        }
        if (o.hop != null) for (var j = o.hop; j >= 0; j--) { var pa = d.hops[j].a, at = pa.id ? ids.indexOf(pa.id) : -1; if (at >= 0) { o.after = at + 1; break; } }
        if (o.add == null && o.km == null && ids.length) {
          var nr = null; ids.forEach(function (sid, i) { var km = N.km(P[sid].lat, P[sid].lng, e.lat, e.lng); if (!nr || km < nr.km) nr = { i: i, km: km }; });
          o.after = nr.i + 1; o.km = nr.km;
          var cOut = carCost(P[ids[nr.i]], e), cBack = carCost(e, P[ids[nr.i]]);
          if (cOut && cBack) { o.add = cOut.min + cBack.min; o.mode = 'car'; }
        }
      } else if (ids.length) {
        var near = null; ids.forEach(function (sid, i) { var km = N.km(P[sid].lat, P[sid].lng, e.lat, e.lng); if (!near || km < near.km) near = { i: i, km: km }; });
        o.after = near.i + 1; o.km = near.km;
        if (near.km <= 1.2) { var g1 = geoOf(P[ids[near.i]], e, 'walk'), g2 = geoOf(e, P[ids[near.i]], 'walk'); o.mode = 'walk'; if (g1 && g2) o.add = g1.min + g2.min; }
        else o.mode = 'ride';
      }
      var tm = function (m) { return hm(m < 5 ? 5 : m5(m)).trim(); }, txt;
      if (o.add != null) {
        var ra = o.add < 5 ? 0 : m5(o.add); o.low = ra > 45;
        txt = !ra ? 'Right on the way' : (ra <= 20 ? 'On the way, adds about ' : ra <= 45 ? 'Small detour, adds about ' : 'Adds about ') + tm(o.add) + (o.mode === 'walk' ? (d ? ' on foot' : ' on foot, there and back') : ' of driving');
      } else if (o.mode === 'walk') txt = 'A short walk from stop ' + o.after;
      else if (o.mode === 'ride') { o.low = o.km > 5; txt = 'About ' + (o.km < 10 ? o.km.toFixed(1) : Math.round(o.km)) + ' km from ' + (o.low ? 'the nearest stop' : 'stop ' + o.after + ', so take a bus or taxi'); }
      else { o.low = o.km == null || o.km > 15; txt = o.km == null ? 'Off today\'s route' : 'About ' + Math.round(o.km) + ' km off the route'; }
      if (id === 'shizuoka-fujinomiya-whc') txt = 'The centre is in Fujinomiya and opens at 09:00';
      if (/^(kagoshima-aquarium|kagoshima-senganen)$/.test(id) && ids.includes('kagoshima-sakurajima')) {
        o.after = ids.indexOf('kagoshima-sakurajima') + 1;
        txt = 'On the mainland. Take the 15 min ferry from Sakurajima and allow time to wait';
      }
      o.text = txt + (/^(about )?[\d.]+( to [\d.]+)? ?(h|min|hours?|minutes?)$/i.test(e.time || '') ? '. Plan ' + e.time + ' there.' : '.');
      out.push(o);
    });
    return out.sort(function (a, b) { return (a.low - b.low) || (a.low ? (a.add || 1e4) - (b.add || 1e4) : a.after - b.after || (a.add || 0) - (b.add || 0)); });
  }
  function optRows(opts, x, k, sel) { return opts.map(function (o, n) { return prow(o.id, x, false, k, n, sel, o); }).join(''); }
  function lowHtml(opts, x, k) { return opts.length ? '<h4 class="jh">Low priority</h4><p class="small muted">Optional, but each one adds a lot of travel to the day.</p><ul class="prows" aria-label="Low priority">' + optRows(opts, x, k, null) + '</ul>' : ''; }
  /* The plan's own stops in order, with each optional stop placed after the stop it fits behind. */
  function plListOpt(ids, x, k, sel, opts) {
    if (!opts || !opts.length) return plList(ids, x, false, k, sel);
    var ord = function (id) { return (x.places || []).indexOf(id) + 1; }, rows = [], used = {};
    var put = function (o) { used[o.id] = 1; rows.push(prow(o.id, x, false, k, rows.length, sel, o)); };
    opts.forEach(function (o) { if (!ids.length || ids.every(function (id) { return ord(id) > o.after; })) put(o); });
    ids.forEach(function (id, n) { rows.push(prow(id, x, false, k, rows.length, sel)); var on = ord(id), nx = n + 1 < ids.length ? ord(ids[n + 1]) : 1e9; opts.forEach(function (o) { if (!used[o.id] && o.after >= on && o.after < nx) put(o); }); });
    opts.forEach(function (o) { if (!used[o.id]) put(o); });
    return '<ul class="prows" aria-label="Places">' + rows.join('') + '</ul>';
  }
  function stageOn(D) { var y = route.stays.filter(function (z) { return z.checkIn <= D && D < z.checkOut; })[0]; return y ? y.stage : null; }
  function dayRoute(x) {
    var cs = (M.budget.car && M.budget.car.stages) || [], prev = route.days[x.i - 1], t = x.transfer && !x.transfer.missing ? x.transfer : null;
    var carAM = x.date <= '2027-06-03' && !!prev && cs.indexOf(stageOn(prev.date)) >= 0, carPM = x.date <= '2027-06-03' && cs.indexOf(stageOn(x.date)) >= 0, tk = t ? tmKind(t.mode) : null;
    var stops = (x.places || []).filter(function (id) { return P[id] && P[id].lat != null; }).map(function (id, i) { return { id: id, p: P[id], n: i + 1 }; }), hops = [], crossed = false;
    for (var i = 1; i < stops.length; i++) {
      var a = stops[i - 1].p, b = stops[i].p, d = N.km(a.lat, a.lng, b.lat, b.lng), k, lab, tr = false, g = null;
      if (t && tk !== 'car' && !crossed && d > 25 && a.block !== b.block) { k = tk; tr = true; crossed = true; lab = (t.customLabel ? t.label : (MODE[t.mode] || TM[k].w)) + (t.min ? ', about ' + hm(t.min).trim() + ' door to door' : ''); var fs = k === 'ferry' && t.leg ? t.leg.steps.filter(function (s) { return tmKind(s.mode) === 'ferry' && s.dep && s.arr; })[0] : null; if (fs) lab = 'Ferry ' + fs.dep + ' to ' + fs.arr + (t.min ? ', about ' + hm(t.min).trim() + ' door to door' : ''); }
      else {
        if (t && tk === 'car' && d > 25 && a.block !== b.block) crossed = true;
        var car = t ? (crossed ? carPM : carAM) : carPM; k = d <= (car ? 0.8 : 1.2) ? 'walk' : car ? 'car' : 'train';
        lab = k === 'train' ? 'Train or bus' : (k === 'walk' ? 'Walk, about ' : 'Drive, at least ') + (d < 1 ? Math.max(50, Math.round(d * 20) * 50) + ' m' : d.toFixed(1) + ' km');
        g = geoOf(a, b, k);
        if (g) lab = k === 'walk' ? 'Walk, ' + (g.km < 1 ? Math.max(50, Math.round(g.km * 20) * 50) + ' m' : g.km.toFixed(1) + ' km') + ', about ' + g.min + ' min' : 'Drive, ' + (g.km < 10 ? g.km.toFixed(1) : Math.round(g.km)) + ' km, about ' + hm(m5(g.min * 1.25)).trim();
      }
      hops.push({ k: k, lab: lab, tr: tr, g: g, url: dirUrl(a, b, gmMode(k)) });
    }
    return { stops: stops, hops: hops, dp: driveFor(x.date), date: x.date, late: (x.late || []).filter(function (q) { return P[q.id] && P[q.id].lat != null; }) };
  }
  /* Chained Google Maps links (12 Dec 2026). Google chains stops for driving and walking, not for trains, buses or ferries
     ("not available for public transit"), and its app takes up to 9 stops after the start, so one link holds at most 10 points.
     Car days run from last night's hotel to tonight's (or the car pickup and return stations). Each train or ferry hop splits the day. */
  function chainLinks(r) {
    var num = {}; r.stops.forEach(function (s) { num[s.id] = s.n; });
    var dp = r.dp, pts = dp ? dp.pts : r.stops.map(function (s) { return { id: s.id, name: s.p.name, lat: s.p.lat, lng: s.p.lng, kind: 'stop' }; });
    var ks = dp ? dp.hops.map(function (hp) { return hp.k; }) : r.hops.map(function (hp) { return hp.tr ? 'tr' : hp.k; });
    if (pts.length < 2 || ks.length !== pts.length - 1) return '';
    var runs = [], cur = null;
    ks.forEach(function (k, i) {
      if (pts[i + 1].id === 'narita-niconico' || k !== 'car' && k !== 'walk') { cur = null; return; }
      if (!cur) { cur = { p: [pts[i]], car: false }; runs.push(cur); }
      cur.p.push(pts[i + 1]);
      if (k === 'car') cur.car = true;
    });
    var p0 = pts[0], pz = pts[pts.length - 1], same = p0.kind === 'bed' && pz.kind === 'bed' && N.km(p0.lat, p0.lng, pz.lat, pz.lng) <= 0.05;
    var nm = function (q) { if (q.kind === 'stop' && num[q.id]) return 'stop ' + num[q.id]; if (q.kind === 'bed') return same ? 'your hotel' : q === pz ? 'tonight\'s hotel' : 'last night\'s hotel'; return q.name; };
    var ll = function (q) { return q.lat + ',' + q.lng; }, links = [];
    runs.forEach(function (run) {
      if (!run.car) return;  /* walks have their own links from walkRoutes, grouped by distance */
      var ends = run.p[0].kind !== 'stop' || run.p[run.p.length - 1].kind !== 'stop';
      if (run.p.length < 3 && !ends) return;  /* one hop between two stops already has its own link */
      var parts = []; for (var s0 = 0; s0 < run.p.length - 1; s0 += 9) parts.push(run.p.slice(s0, s0 + 10));
      parts.forEach(function (pc, pi) {
        var a = pc[0], z = pc[pc.length - 1], mid = pc.slice(1, -1), mn = mid.map(function (q) { return num[q.id]; }).filter(Boolean), v = run.car ? 'Drive' : 'Walk';
        var txt = a.kind === 'stop' && z.kind === 'stop' && num[a.id] && num[z.id] ? v + ' stops ' + num[a.id] + (num[z.id] - num[a.id] === 1 ? ' and ' : ' to ') + num[z.id] :
          v + ' from ' + nm(a) + (mn.length ? ' through ' + (mn.length === 1 ? 'stop ' + mn[0] : 'stops ' + mn[0] + (mn.length === 2 ? ' and ' : ' to ') + mn[mn.length - 1]) : '') + ' to ' + nm(z);
        var url = 'https://www.google.com/maps/dir/?api=1&travelmode=' + (run.car ? 'driving' : 'walking') + '&origin=' + ll(a) + '&destination=' + ll(z) + (mid.length ? '&waypoints=' + encodeURIComponent(mid.map(ll).join('|')) : '');
        links.push('<div class="ds-drive-item"><a class="btn jbtn ext" href="' + ea(url) + '" target="_blank" rel="noopener">' + (runs.filter(function (q) { return q.car; }).length === 1 && parts.length === 1 ? 'Open the drive in Maps' : 'Drive, part ' + (links.length + 1)) + '</a><small>' + esc(txt.replace(/^Drive from /, '').replace(/^Drive /, '')) + '</small></div>');
      });
    });
    if (!links.length) return '';
    return '<div class="ds-drive-buttons">' + links.join('') + '</div>';
  }
  function routeHtml(x) {
    var r = dayRoute(x); if (!r.stops.length) return '';
    var used = {}, wk = 0;
    if (r.dp) { r.dp.hops.forEach(function (hp) { if (hp.k === 'walk') wk += hp.km; else used[hp.k + (hp.k === 'ferry' || hp.k === 'train' ? ':tr' : '')] = 1; }); if (wk >= 0.25) used.walk = 1; }
    else r.hops.forEach(function (hp) { used[hp.k + (hp.tr ? ':tr' : '')] = 1; });
    var opts = optStops(x), defer = []; r.opts = opts;
    var oli = function (o) { return '<li class="ropt"><span class="rn o" aria-hidden="true">+</span><span class="rs"><span><span class="oeye">Optional</span><button class="rlink rname" data-act="place" data-id="' + esc(o.id) + '">' + esc(P[o.id].name) + '</button></span><small>' + esc(o.text) + '</small></span><button class="btn small" data-act="v-add" data-d="' + x.date + '" data-id="' + esc(o.id) + '">Add</button></li>'; }, good = opts.filter(function (o) { return !o.low; }), low = opts.filter(function (o) { return o.low; });
    var idx = mapCfgs.push({ route: r }) - 1, h = '<h4 class="jh">Order of the day</h4><ol class="rtl">';
    r.stops.forEach(function (s, i) {
      if (i) { var hp = r.hops[i - 1]; h += '<li class="rhop" style="--tc:' + TM[hp.k].c + '">' + tmIcon(hp.k) + '<span class="rl">' + esc(hp.lab) + '</span><span class="ra">' + (hp.tr ? '<button class="rlink" data-act="step" data-d="' + x.date + '" data-t="move">Train and ferry steps in Move</button>' : '') + '<a class="rlink" href="' + ea(hp.url) + '" target="_blank" rel="noopener">Directions in Google Maps</a></span></li>'; }
      if (!i) good.filter(function (o) { return o.after < 1; }).forEach(function (o) { h += oli(o); });
      if (i) { defer.forEach(function (o) { h += oli(o); }); defer = []; }
      h += '<li class="rstop"><span class="rn">' + s.n + '</span><span class="rs"><button class="rlink rname" data-act="place" data-id="' + esc(s.id) + '">' + esc(s.p.name) + '</button><small>' + esc(s.p.town || '') + (isFood(s.id) ? ' · food' : '') + '</small></span></li>';
      var nh = r.hops[i], here = good.filter(function (o) { return o.after === s.n || (i === r.stops.length - 1 && o.after > s.n); });
      if (nh && nh.tr) defer = here; else { here.forEach(function (o) { h += oli(o); }); defer = []; }
    });
    h += '</ol>';
    if (low.length) h += '<p class="small rlow"><b>Low priority:</b> ' + low.map(function (o) { return '<button class="rlink" data-act="place" data-id="' + esc(o.id) + '">' + esc(P[o.id].name) + '</button> (' + esc(o.text.split('.')[0].replace(/^Adds/, 'adds')) + ')'; }).join(', ') + '.</p>';
    h += chainLinks(r);
    if (r.stops.length > 1 || (r.dp && r.dp.hops && r.dp.hops.length)) h += '<div class="map rmap" data-rmap="' + idx + '" role="region" aria-label="Map of the day in order"></div><p class="rlegend">' + Object.keys(used).map(function (u) { var k = u.split(':')[0], lg = /:tr$/.test(u); return '<span style="--tc:' + TM[k].c + '"><i class="sw' + (k === 'walk' ? ' dash' : lg ? ' long' : k !== 'car' ? ' str' : '') + '"></i>' + TM[k].w + (lg ? ', long journey' : k === 'train' ? ' or bus, drawn straight' : k === 'bus' ? ', drawn straight' : '') + '</span>'; }).join('') + (r.dp && r.dp.pts.some(function (q) { return q.kind === 'station'; }) ? '<span><i class="ssw"></i>' + (r.dp.carAM ? 'Station where the car goes back' : 'Station where you pick up the car') + '</span>' : '') + (r.dp ? '<span><i class="hsw"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 11l8-6.5 8 6.5"/><path d="M6.5 9.5V19h11V9.5"/></svg></i>Your bed' + (r.dp.pts[0].kind === 'bed' && r.dp.pts[r.dp.pts.length - 1].kind === 'bed' && N.km(r.dp.pts[0].lat, r.dp.pts[0].lng, r.dp.pts[r.dp.pts.length - 1].lat, r.dp.pts[r.dp.pts.length - 1].lng) > 0.05 ? ' (dashed: last night)' : '') + '</span>' : '') + (opts.length ? '<span><i class="osw">+</i>Optional stop</span>' : '') + '</p><p class="small muted">Numbers follow the order above. ' + (r.dp && r.dp.hops.some(function (hp) { return !!geoOf(hp.a, hp.b, hp.k); }) || r.hops.some(function (hp) { return hp.g; }) ? 'Cached road shapes are shown where available. Missing hops are drawn straight. Use Directions for live routes.' : 'Lines on the map are straight. Use Directions for live routes.') + ' Tap Directions for live times.</p>';
    return h;
  }
  function mountRoute(el) {
    if (el._m) { el._m.invalidateSize(); return; }
    var cfg = mapCfgs[+el.dataset.rmap]; if (!cfg || !cfg.route) return;
    if (!window.L) { el.innerHTML = '<p class="maperr">The map library did not load. The list above has the order and directions.</p>'; return; }
    try {
      var r = cfg.route, m = L.map(el, { scrollWheelZoom: false, tap: true, zoomAnimation: false }); maps.push(m); el._m = m;
      addTiles(m, el);
      var pts = r.stops.map(function (s) { return [s.p.lat, s.p.lng]; });
      var dp = r.dp;
      if (dp) dp.hops.forEach(function (h) { var k = h.k, g = geoOf(h.a, h.b, k), lg = k === 'ferry' || k === 'train'; L.polyline(g ? decodeLine(g.g) : [[h.a.lat, h.a.lng], [h.b.lat, h.b.lng]], { color: TM[k].c, weight: lg ? 3 : 5, opacity: 0.9, dashArray: k === 'walk' ? '2 9' : lg ? '10 8' : null }).addTo(m); });
      else r.hops.forEach(function (hp, i) { var sl = !hp.tr && hp.k !== 'walk' && hp.k !== 'car'; L.polyline(hp.g ? decodeLine(hp.g.g) : [pts[i], pts[i + 1]], { color: TM[hp.k].c, weight: hp.tr ? 3 : sl ? 4 : 5, opacity: 0.9, dashArray: hp.k === 'walk' ? '2 9' : hp.tr ? '10 8' : sl ? '6 6' : null }).addTo(m); });
      var mk = [], HS = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 11l8-6.5 8 6.5"/><path d="M6.5 9.5V19h11V9.5"/></svg>';
      var addMk = function (ll, cls, n, sz, title, z) { var x = L.marker(ll, { title: title, zIndexOffset: z || 0, icon: L.divIcon({ className: cls, html: '<span>' + n + '</span>', iconSize: [sz, sz], iconAnchor: [sz / 2, sz / 2] }) }); x._cls = cls; x._n = n; x._sz = sz; mk.push(x); return x.addTo(m); };
      r.stops.forEach(function (s, i) { var sc = placeCategory(s.id, s.p, false, null); addMk(pts[i], 'rpin' + (sc ? ' cat-' + sc.key : ''), s.n, 30, s.p.name, 400).bindPopup('<b>' + s.n + '. ' + esc(s.p.name) + '</b>' + (s.p.ja ? '<br><span lang="ja">' + esc(s.p.ja) + '</span>' : '') + '<br><a href="' + ea(N.mapsUrl(s.p)) + '" target="_blank" rel="noopener">Open in Google Maps</a>' + (s.p.own ? '' : ' · <a href="' + placeHref(s.id) + '" target="_blank" rel="noopener">Full page</a>')); });
      /* A meal at Haneda before the flight is far from the day's map, so it stays off it. */
      var day = dayOf(r.date), bed = day && day.night && N.stayOf(day.night.block, state);
      var hotel = bed && (P[bed.place] || (bed.lat != null ? bed : basePt(day.night.block)));
      var lastPt = hotel && hotel.lat != null ? [hotel.lat, hotel.lng] : pts[pts.length - 1];
      var lateL = (r.late || []).filter(function (q) {
        var anchor = q.early ? pts[0] : lastPt;
        return !anchor || N.km(P[q.id].lat, P[q.id].lng, anchor[0], anchor[1]) < 120;
      });
      lateL.forEach(function (q) { var p = P[q.id]; addMk([p.lat, p.lng], 'rpin cat-meal late', FD().fork, 30, p.name, 380).bindPopup('<b>' + (q.early ? 'Before the car: ' : q.meal === 'supper' ? 'Supper: ' : 'Dinner: ') + esc(p.name) + '</b><br><a href="' + ea(N.mapsUrl(p)) + '" target="_blank" rel="noopener">Open in Google Maps</a>'); });
      if (dp) {
        var p0 = dp.pts[0], pz = dp.pts[dp.pts.length - 1], same = p0.kind === 'bed' && pz.kind === 'bed' && N.km(p0.lat, p0.lng, pz.lat, pz.lng) <= 0.05;
        dp.pts.forEach(function (p, i) {
          if (p.kind === 'bed' && i === dp.pts.length - 1) addMk([p.lat, p.lng], 'hpin', HS, 26, p.stay || p.name, 300).bindPopup('<b>' + (same ? 'Your bed: ' : 'Tonight: ') + esc(p.stay || p.name) + '</b>');
          else if (p.kind === 'bed' && i === 0 && !same) addMk([p.lat, p.lng], 'hpin start', HS, 26, p.stay || p.name, 250).bindPopup('<b>Last night: ' + esc(p.stay || p.name) + '</b>');
          else if (p.kind === 'station') addMk([p.lat, p.lng], 'dsta', '', 14, p.name, 200).bindTooltip((dp.carAM ? 'Car back: ' : 'Car pickup: ') + esc(p.name));
        });
      }
      var om = [], PLUS = '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M6 2.5v7M2.5 6h7"/></svg>';
      (r.opts || []).forEach(function (o) { var p = P[o.id], ox = L.marker([p.lat, p.lng], { title: 'Optional: ' + p.name, zIndexOffset: -100, icon: L.divIcon({ className: 'rpin opt' + (o.low ? ' low' : ''), html: '<span>' + PLUS + '</span>', iconSize: [22, 22], iconAnchor: [11, 11] }) }); ox._cls = 'rpin opt' + (o.low ? ' low' : ''); ox._n = PLUS; ox._sz = 22; om.push(ox); ox.addTo(m).bindPopup('<b>Optional: ' + esc(p.name) + '</b><br>' + esc(o.text) + (isF() ? '' : '<br><button class="btn small" data-act="v-add" data-d="' + r.date + '" data-id="' + esc(o.id) + '">Add to this day</button>')); });
      var ti = -1; r.hops.forEach(function (hp, i) { if (hp.tr) ti = i; });
      var focus = dp ? pts.concat([dp.pts[0], dp.pts[dp.pts.length - 1]].map(function (p) { return [p.lat, p.lng]; })) : pts;
      var all = (dp ? pts.concat(dp.pts.map(function (p) { return [p.lat, p.lng]; })) : pts).concat((r.opts || []).map(function (o) { return [P[o.id].lat, P[o.id].lng]; })).concat(lateL.map(function (q) { return [P[q.id].lat, P[q.id].lng]; })), fb = L.latLngBounds(focus).pad(0.15);
      var fit = function (q) { m.fitBounds(L.latLngBounds(q).pad(0.06), { maxZoom: 15, paddingTopLeft: [24, 52], paddingBottomRight: [24, 34] }); };
      var fitFocus = function () { fit(focus); var vb = m.getBounds().pad(0.25), fbb = L.latLngBounds(focus), near = all.filter(function (q) { return !fbb.contains(q) && vb.contains(q); }); if (near.length) { focus = focus.concat(near); fit(focus); } };
      var SP = { small: true, extra: om };
      m.on('zoomend', function () { spreadPins(m, mk, SP); });
      var whole = false, bt = null, lz = dp && dp.pts[dp.pts.length - 1], bedLL = lz && lz.kind === 'bed' ? L.latLng(lz.lat, lz.lng) : null;
      var lab = function () { if (bt) bt.textContent = whole ? 'Zoom to the stops' : bedLL && !m.getBounds().contains(bedLL) ? 'Show tonight\'s bed too' : 'Show the whole day'; };
      if (all.some(function (q) { return !fb.contains(q); })) {
        var C = L.control({ position: 'topright' });
        C.onAdd = function () { bt = L.DomUtil.create('button', 'rmapbtn'); bt.type = 'button'; bt.textContent = 'Show the whole day'; L.DomEvent.disableClickPropagation(bt); bt.onclick = function () { whole = !whole; fit(whole ? all : focus); lab(); }; return bt; };
        C.addTo(m);
      }
      fitFocus(); lab(); spreadPins(m, mk, SP);
      requestAnimationFrame(function () { if (!el.isConnected || maps.indexOf(m) < 0) return; try { m.invalidateSize(); if (whole) fit(all); else fitFocus(); lab(); spreadPins(m, mk, SP); } catch (e) { /* map gone */ } });
      phoneDrag(m, el);
    } catch (e) { el.innerHTML = '<p class="maperr">The map could not start. The list above has the order and directions.</p>'; }
  }
  /* Pins closer than a pin's width are fanned out in a small ring so every number shows. The true spot stays the anchor. */
  /* The biggest set of stops within 15 km of one stop. Used when it holds most of the day and a few stops lie far off. */
  function mainGroup(pts) {
    var best = pts;
    pts.forEach(function (p) { var g = pts.filter(function (q) { return N.km(p[0], p[1], q[0], q[1]) <= 15; }); if (g.length > (best === pts ? 0 : best.length)) best = g; });
    return best.length >= 3 && best.length < pts.length && best.length >= pts.length * 0.5 ? best : pts;
  }
  function spreadPins(m, mk, o) {
    if (!m._mapPane || !m._loaded || mk.some(function (x) { return !x._map; })) return;
    /* Pins that touch are pushed apart a little at a time, each only as far as it must go, so the map keeps its shape and order.
       Day maps (o.small) use smaller pins when zoomed far out. Optional pins (o.extra) move out from under the others, never the reverse. */
    o = o || {};
    var f = o.small && m.getZoom() <= 8 ? 0.8 : 1, sm = f < 1 ? ' sm' : '';
    var pts = mk.map(function (x) { return m.latLngToLayerPoint(x.getLatLng()); }), pos = pts.map(function (q) { return [q.x, q.y]; });
    var szOf = function (i) { return Math.round((mk[i]._sz || (mk[i]._cls === 'npin' ? 26 : 30)) * f); };
    var away = function (P, Q, need, shareP, k) {
      var dx = Q[0] - P[0], dy = Q[1] - P[1], dd = Math.hypot(dx, dy);
      if (dd >= need) return false;
      if (dd < 0.5) { var a = k * 2.39996; dx = Math.cos(a); dy = Math.sin(a); dd = 1; }
      var push = need - dd + 0.5, ux = dx / dd, uy = dy / dd;
      if (shareP) { P[0] -= ux * push / 2; P[1] -= uy * push / 2; Q[0] += ux * push / 2; Q[1] += uy * push / 2; } else { Q[0] += ux * push; Q[1] += uy * push; }
      return true;
    };
    for (var it = 0; it < 60; it++) {
      var moved = false;
      for (var i = 0; i < pos.length; i++) for (var j = i + 1; j < pos.length; j++) if (away(pos[i], pos[j], (szOf(i) + szOf(j)) / 2 + 3, true, i * 5 + j * 3)) moved = true;
      if (!moved) break;
    }
    var put = function (x, P0, P, sz) {
      var ox = Math.round(P[0] - P0.x), oy = Math.round(P[1] - P0.y), hf = sz / 2, off = Math.abs(ox) + Math.abs(oy) > 2;
      x.setIcon(L.divIcon({ className: (x._cls || 'rpin') + sm + (off ? ' fan' : ''), html: '<span>' + x._n + '</span>', iconSize: [sz, sz], iconAnchor: [hf - ox, hf - oy], popupAnchor: [ox, oy - hf] }));
    };
    mk.forEach(function (x, i) { put(x, pts[i], pos[i], szOf(i)); });
    var ex = o.extra || [];
    if (ex.length) {
      var ep = ex.map(function (x) { return m.latLngToLayerPoint(x.getLatLng()); }), eq = ep.map(function (q) { return [q.x, q.y]; }), es = Math.round(22 * f);
      for (it = 0; it < 40; it++) {
        moved = false;
        for (var e = 0; e < eq.length; e++) {
          for (i = 0; i < pos.length; i++) if (away(pos[i], eq[e], (es + szOf(i)) / 2 + 2, false, e * 7 + i)) moved = true;
          for (j = e + 1; j < eq.length; j++) if (away(eq[e], eq[j], es + 2, true, e * 3 + j)) moved = true;
        }
        if (!moved) break;
      }
      /* Still covered (a dense cluster): try spots in rings around the true place and take the first free one. */
      var clear = function (Q, e) { return pos.every(function (P, i) { return Math.hypot(P[0] - Q[0], P[1] - Q[1]) >= (es + szOf(i)) / 2 + 2; }) && eq.every(function (P, j) { return j === e || Math.hypot(P[0] - Q[0], P[1] - Q[1]) >= es + 2; }); };
      eq.forEach(function (Q, e) { if (clear(Q, e)) return; for (var rr = es; rr <= 90; rr += 6) for (var s = 0; s < 16; s++) { var a = s * Math.PI / 8, C = [ep[e].x + rr * Math.cos(a), ep[e].y + rr * Math.sin(a)]; if (clear(C, e)) { eq[e] = C; return; } } });
      ex.forEach(function (x, k) { put(x, ep[k], eq[k], es); });
    }
  }
  /* On phones a map in the page should not catch the scroll: one tap on the map unlocks dragging. */
  function phoneDrag(m, el) {
    if (!(L.Browser.mobile || L.Browser.touch && !window.matchMedia('(pointer: fine)').matches)) return;
    m.dragging.disable();
    var hint = L.DomUtil.create('div', 'maphint', el); hint.textContent = 'Tap the map to move it';
    m.once('click', function () { m.dragging.enable(); if (hint.parentNode) hint.parentNode.removeChild(hint); });
  }
  function walkRoutes(ids, r) {
    var carHop = {};
    if (r && r.dp && r.dp.hops) r.dp.hops.forEach(function (hp) { if (hp.k === 'car' && hp.a && hp.b) carHop[hp.a.id + '>' + hp.b.id] = 1; });
    else if (r && r.hops && r.stops) r.hops.forEach(function (hp, i) { if (hp.k === 'car' && r.stops[i] && r.stops[i + 1]) carHop[r.stops[i].id + '>' + r.stops[i + 1].id] = 1; });
    var pts = ids.map(function (id) { return P[id]; }).filter(function (p) { return p && p.lat != null && p.lng != null; }), groups = [], g = [];
    pts.forEach(function (p) { if (g.length && (N.km(g[g.length - 1].lat, g[g.length - 1].lng, p.lat, p.lng) > 2.5 || carHop[g[g.length - 1].id + '>' + p.id])) { groups.push(g); g = []; } g.push(p); });
    if (g.length) groups.push(g);
    var parts = []; groups.filter(function (x) { return x.length > 1; }).forEach(function (x) { for (var s0 = 0; s0 < x.length - 1; s0 += 9) parts.push(x.slice(s0, s0 + 10)); });  /* the app takes 9 stops after the start */
    return parts.map(function (x) {
      var q = function (p) { return p.lat + ',' + p.lng; }, mid = x.slice(1, -1);
      return { from: x[0].name, to: x[x.length - 1].name, n: x.length, url: 'https://www.google.com/maps/dir/?api=1&travelmode=walking&origin=' + q(x[0]) + '&destination=' + q(x[x.length - 1]) + (mid.length ? '&waypoints=' + encodeURIComponent(mid.map(q).join('|')) : '') };
    });
  }
  function mineRec(id) { return state.custom.filter(function (y) { return y.id === id; })[0]; }
  function noteOf(id, mine) { if (mine) { var c = mineRec(id); return (c && c.note) || ''; } return (state.places[id] || {}).note || ''; }
  function plList(ids, x, mine, k, sel) {
    return ids.length ? '<ul class="prows" aria-label="' + (mine ? 'My places' : 'Places') + '">' + ids.map(function (id, n) { return prow(id, x, mine, k, n, sel); }).join('') + '</ul>' : '';
  }
  /* One place as a 72 px row: thumbnail, name and a note marker. Tap opens its photo, words, map link and note editor. */
  function prow(id, x, mine, k, n, sel, opt) {
    var c = mine ? mineRec(id) : null; if (mine && !c) return '';
    var p = mine ? null : P[id], nm = mine ? c.name : p.name, nt = noteOf(id, mine), cl = !mine && N.closedOn(p, x.date), ph = !mine && R.photos[id];
    var on = sel === (mine ? 'm:' : '') + id, ord = mine ? 0 : (x.places || []).indexOf(id) + 1;
    if (opt) ord = 0;
    return '<li class="prow' + (cl ? ' closed' : '') + (mine ? ' mine' : '') + (opt ? ' opt' + (opt.low ? ' low' : '') : '') + '" style="--r:' + (n || 0) + '"><button class="prb' + (on ? ' sel' : '') + '" data-act="psel" data-d="' + x.date + '" data-t="' + k + '" data-id="' + esc(id) + '"' + (mine ? ' data-mine="1"' : '') + (on ? ' aria-current="true"' : '') + '>' +
      '<span class="pth">' + (ph ? pimg(ph, { sizes: '80px', alt: '' }) : mine ? '<span aria-hidden="true">' + esc(nm.slice(0, 1)) + '</span>' : stand(p)) + (ord ? '<span class="pord"><span class="vh">Stop </span>' + ord + '</span>' : '') + '</span>' +
      '<span class="pnm">' + (opt ? '<span class="oeye">Optional</span>' : '') + '<b>' + esc(nm) + '</b><small>' + esc(mine ? 'My place' : cl ? 'Closed that day' : (p.town || '')) + '</small>' + (opt ? '<span class="otag">' + esc(opt.text) + '</span>' + (opt.cat || opt.park || opt.preview ? '<span class="ometa">' + (opt.cat ? catPillHtml(opt.cat) : '') + (opt.park ? parkPillHtml(opt.park, true) : '') + (opt.preview ? '<span class="otime' + (opt.preview.over || opt.preview.over6pm ? ' over' : '') + '">' + esc(opt.preview.text) + '</span>' : '') + '</span>' : '') : '') +
      '<span class="nmark" data-note-for="' + esc(id) + '"' + (nt ? '' : ' hidden') + '>' + icon('pen') + '<span>' + esc(nt) + '</span></span></span>' + icon('chev') + '</button>' + (opt && !isF() ? '<button class="btn small" data-act="v-add" data-d="' + x.date + '" data-id="' + esc(id) + '">Add</button>' : '') + '</li>';
  }
  function noteBox(id, mine, key, nm) {
    return '<label class="f" for="pn-' + key + '">My note on ' + esc(nm) + '</label><textarea id="pn-' + key + '" rows="3" data-bind="pnote" data-id="' + esc(id) + '" data-mine="' + (mine ? 1 : '') + '" placeholder="Your note, saved in this browser">' + esc(noteOf(id, mine)) + '</textarea>';
  }
  /* The words behind a place row: photo, description, map link and the note editor. A sheet on a phone, beside the list on a desktop. */
  function placeDetail(id, mine, D, k, inSheet) {
    var key = D + '-' + k + '-' + id;
    if (mine) {
      var c = mineRec(id); if (!c) return '';
      var url = c.url || (c.addr ? 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(c.addr) : '');
      return '<div class="pdet"><div class="pd-ph mine"><span aria-hidden="true">' + esc(c.name.slice(0, 1)) + '</span></div>' + (inSheet ? '' : '<p class="eyebrow">My place</p><h4>' + esc(c.name) + '</h4>') +
        (url ? '<p class="row"><a class="btn" href="' + eu(url) + '" target="_blank" rel="noopener">Open in Google Maps</a></p>' : '') +
        noteBox(id, true, key, c.name) + '<p class="row"><button class="btn" data-act="custom-unday" data-id="' + esc(id) + '">Take off this day</button><button class="btn quiet danger" data-act="custom-del" data-id="' + esc(id) + '">Delete it</button></p><p class="small muted">Taken off a day, it stays in My places in Explore.</p></div>';
    }
    var p = P[id], ph = R.photos[id], cl = N.closedOn(p, D);
    return '<div class="pdet">' + (ph ? '<div class="pd-ph">' + pimg(ph, { big: true, sizes: '(min-width: 900px) 360px, 100vw' }) + '</div><p class="credit">Photo: <a href="' + ea(ph.page) + '" target="_blank" rel="noopener">' + esc(ph.author + ', ' + ph.license) + '</a></p>' : '<div class="pd-ph">' + stand(p) + '</div><p class="nophoto">' + gPhoto(p, 'small') + '</p>') +
      (inSheet ? '' : '<h4>' + esc(p.name) + (p.ja ? '<span class="ja" lang="ja">' + esc(p.ja) + '</span>' : '') + '</h4>') +
      (function () { var pc = placeCategory(id, p, !!p.hotel, null); return pc ? '<p style="margin:0 0 6px">' + catCtrlHtml(id, pc, p.name) + '</p>' : ''; }()) +
      (cl ? '<p class="flag small"><b>Closed that day.</b> ' + esc(cl) + '</p>' : '') +
      (p.special ? '<p>' + esc(p.special) + '</p>' : '') +
      ((function () { var pk = parkingInfo(id, p, null, !!p.hotel); return '<dl class="facts">' + (p.time ? '<dt>Time</dt><dd>' + esc(p.time) + '</dd>' : '') + (p.hours ? '<dt>Hours</dt><dd>' + esc(p.hours) + '</dd>' : '') + (p.fee ? '<dt>Fee</dt><dd>' + esc(p.fee) + '</dd>' : '') + '<dt>Parking</dt><dd>' + parkPillHtml(pk, false) + ' ' + esc(pk.more != null ? pk.more : pk.detail) + (parkingMapsUrl(p) ? ' <a href="' + ea(parkingMapsUrl(p)) + '" target="_blank" rel="noopener">Find parking</a>' : '') + '</dd></dl>'; })()) +
      '<p class="row">' + fullLink(id, '') + '<a class="btn" href="' + ea(N.mapsUrl(p)) + '" target="_blank" rel="noopener">Open in Google Maps</a><button class="btn quiet" data-act="place" data-id="' + esc(id) + '">Quick look</button></p>' +
      noteBox(id, false, key, p.name) + '</div>';
  }
  /* Place rows, and on a desktop the chosen place beside them, so the list stays in view. */
  function listWithDetail(x, k, ids, mineIds, opts) {
    opts = opts || [];
    var D = x.date, sel = selPlace[D + '-' + k], all = ids.concat(opts.map(function (o) { return o.id; })).concat(mineIds.map(function (m) { return 'm:' + m; }));
    var side = D === curDay && wide() && all.length;
    if (side && all.indexOf(sel) < 0) sel = all[0];
    var list = plListOpt(ids, x, k, side ? sel : null, opts) + plList(mineIds, x, true, k, side ? sel : null);
    if (!side) return list;
    var mine = sel.indexOf('m:') === 0;
    return '<div class="psplit"><div class="plist">' + list + '</div><aside class="pdside" id="pd-' + D + '-' + k + '" aria-label="Chosen place">' + placeDetail(mine ? sel.slice(2) : sel, mine, D, k) + '</aside></div>';
  }
  function qadd(x, kind) {
    var k = x.date + '-' + kind, lab = kind === 'eat' ? 'Add my own food stop' : 'Add my own place';
    return '<div class="qwrap"><button class="btn qopen" data-act="qopen" aria-expanded="false" aria-controls="qf-' + k + '">' + icon('plus') + lab + '</button>' +
      '<form class="qadd" id="qf-' + k + '" hidden data-d="' + x.date + '" data-b="' + (x.night ? x.night.block : '') + '" data-type="' + (kind === 'eat' ? 'food' : 'note') + '"><p class="qh">' + lab + '</p>' +
      '<label class="f" for="qn-' + k + '">Name</label><input id="qn-' + k + '" name="name" type="text" autocomplete="off" required>' +
      '<label class="f" for="qu-' + k + '">Google Maps link <span class="opt-l">optional</span></label><input id="qu-' + k + '" name="url" type="url" inputmode="url" autocomplete="off">' +
      '<label class="f" for="qt-' + k + '">Note <span class="opt-l">optional</span></label><input id="qt-' + k + '" name="note" type="text" autocomplete="off">' +
      '<div class="qbtns"><button class="btn primary" type="submit">Add to this day</button><button class="btn quiet" type="button" data-act="qopen" aria-controls="qf-' + k + '">Cancel</button></div></form></div>';
  }
  /* Route choice on the day a stage starts: current choice first, two more, then the rest on tap. */
  function chooseHtml(st0) {
    return st0.map(function (s) {
      var c = N.chosen(state, s.id), os = s.options.filter(function (o) { return optStatus(s.id, o.id) !== 'no' || c.opt.id === o.id; });
      os = os.filter(function (o) { return o.id === c.opt.id; }).concat(os.filter(function (o) { return o.id !== c.opt.id; }));
      return '<div class="rchoose"><p class="eyebrow">Stage ' + s.n + ' route</p><h4>' + esc(s.title) + '</h4><ul class="rcs">' + os.map(function (o, n) {
        var p2 = R.photos[o.photo], nn = o.blocks.reduce(function (a, b) { return a + b[1]; }, 0), cur = c.opt.id === o.id;
        return '<li class="rc' + (cur ? ' cur' : '') + '" style="--r:' + n + '"' + (n > 2 ? ' data-more hidden' : '') + '><button class="rcb" data-act="opt" data-s="' + s.id + '" data-o="' + o.id + '">' +
          '<span class="rph">' + (p2 ? pimg(p2, { sizes: '(min-width: 900px) 240px, 100vw', alt: '' }) : '<span lang="ja">' + esc(o.ja) + '</span>') +
          (cur ? '<span class="tag ' + (c.draft ? 'draft' : 'inroute') + '">' + (c.draft ? 'Shown now' : 'Your choice') + '</span>' : '') + '</span>' +
          '<span class="rnm">' + esc(o.label) + '</span><span class="rfacts"><span class="rk">Nights</span><span>' + nn + (o.balance ? ', route rebalances' : '') + '</span><span class="rk">Where</span><span>' + esc(basesText(o)) + '</span><span class="rk">Travel</span><span>' + esc(o.time) + '</span></span></button></li>';
      }).join('') + '</ul>' + (os.length > 3 ? '<button class="btn rmore" data-act="rmore">Show all ' + os.length + ' options</button>' : '') + '</div>';
    }).join('');
  }
  /* Which step a booking action belongs to, by its words. */
  function bkStep(title, has) {
    var k = /hotel|room|ryokan|\binn\b|minshuku|guesthouse|\bstay\b/i.test(title) ? 'stay' : /dinner|lunch|breakfast|restaurant|table|biryani|unagi|sushi|cafe|kissaten/i.test(title) ? 'eat' : /train|ferry|bus|seat|ticket|express|shinkansen|flight|pass|jetfoil|railbike/i.test(title) ? 'move' : 'see';
    return has[k] ? k : 'see';
  }
  var BUF_CFG = {
    normal: { key: 'normal', label: 'Standard (+10m/stop)', carMult: 1.25, fallbackKmh: 48, parkStd: 10, parkBig: 15, minCar: 5 },
    generous: { key: 'generous', label: 'Generous (+15m/stop + traffic)', carMult: 1.40, fallbackKmh: 40, parkStd: 15, parkBig: 20, minCar: 10 },
    extra: { key: 'extra', label: 'Extra safe (+25m/stop + heavy traffic)', carMult: 1.55, fallbackKmh: 35, parkStd: 25, parkBig: 30, minCar: 10 }
  };
  function ceil5(m) { return Math.ceil(m / 5) * 5; }
  function parseClock(s) {
    var m = String(s || '').trim().match(/^(\d{1,2}):(\d{2})$/);
    if (!m) return null;
    var hh = +m[1], mm = +m[2];
    if (hh > 24 || hh === 24 && mm !== 0 || mm > 59) return null;
    return hh * 60 + mm;
  }
  /* A row that scrolls sideways fades at the edge while more is hidden there. */
  function edges() {
    document.querySelectorAll('main nav.seg, .rd-jump, .disc-cats, .theme-bar, .sp-cats, .rib ol').forEach(function (el) {
      var f = function () { el.classList.toggle('more-r', el.scrollLeft + el.clientWidth < el.scrollWidth - 6); el.classList.toggle('more-l', el.scrollLeft > 6); };
      f(); if (!el.dataset.edge) { el.dataset.edge = 1; el.addEventListener('scroll', f, { passive: true }); }
    });
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-rib-go]'), ol = b && b.parentNode.querySelector('ol');
    if (ol) ol.scrollBy({ left: +b.dataset.ribGo * ol.clientWidth * .7, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    /* The arrow goes away at the end of the strip. The focus then moves to the last day there. */
    if (ol) setTimeout(function () { var act = document.activeElement; if (getComputedStyle(b).display === 'none' && (act === b || act === document.body)) { var L = ol.querySelectorAll('a, button'), t = L[+b.dataset.ribGo > 0 ? L.length - 1 : 0]; if (t) t.focus({ preventScroll: true }); } }, 700);
  });
  function fmtClock(min) {
    if (min == null || isNaN(min)) return '';
    var d = Math.floor(min / 1440), r = Math.round(min) % 1440;
    if (r < 0) r += 1440;
    var h = Math.floor(r / 60), m = r % 60;
    return (h < 10 ? '0' : '') + h + ':' + (m < 10 ? '0' : '') + m + (d > 0 ? ' (+' + d + 'd)' : '');
  }
  function fmtDur(min) {
    if (min == null || isNaN(min) || min <= 0) return '0 min';
    if (min < 5) return Math.round(min) + ' min';
    var r = Math.max(5, Math.round(min / 5) * 5);
    var h = Math.floor(r / 60), m = r % 60;
    return (h ? h + ' h' : '') + (m ? (h ? ' ' : '') + m + ' min' : '');
  }
  function defaultStartMin(x, plan, stepList) {
    var ps = parseClock(plan.startAt);
    if (ps != null) return ps;
    if (x.type === 'arrival') return 13 * 60 + 30;
    if (x.type === 'flight') { var fd = (stepList || []).map(function (s) { return parseClock(s.dep); }).filter(function (m) { return m != null; })[0]; return fd != null ? fd - 10 : 12 * 60 + 25; }
    var first = (x.places || [])[0] || '';
    if (first === 'hijiori-onsen-market') return 5 * 60 + 30;
    if (first === 'hachinohe-tatehana' || first === 'hachinohe-mutsuminato') return 6 * 60;
    if (first === 'tokyo-daikanyama-tsite' || /daikanyama/i.test(first)) return 6 * 60 + 30;
    if (x.date === '2027-05-19' || x.date === '2027-05-20' || x.date === '2027-05-27') return 8 * 60;
    if (first === 'akita-inu-no-sato') return 9 * 60 + 15;
    if (first === 'sado-kitazawa') return 8 * 60 + 30;
    var fs = (stepList || []).filter(function (s) { return tmKind(s.mode) === 'ferry' && parseClock(s.dep) != null; })[0];
    if (fs) return Math.max(4 * 60 + 30, Math.min(9 * 60 + 30, parseClock(fs.dep) - 60));
    return driveFor(x.date) ? 8 * 60 + 30 : 9 * 60;
  }
  function stopActivityClass(id, p, isBed, custom) {
    if (isBed || id === 'narita-t1') return 'checkin';
    var name = (p && p.name) || (custom && custom.name) || '';
    var hours = (p && p.hours) || '';
    var sp = (p && p.special) || '';
    var blob = [id, name, sp, hours].join(' ');
    if (/\b(yokocho|night view|nighttime|light-up|illumination|illuminated|yoimiya|night garden|night bar|firefly|night cruise)\b/i.test(blob) || /^\s*(?:1[789]|2[0-3]):\d\d/.test(hours) || /starting in the evening/i.test(hours)) return 'night';
    var foodLike = (p && (p.types || []).indexOf('food') >= 0) || (custom && custom.type === 'food');
    if (foodLike && !/morning market|melon-no-mori|tea room|kakko|dango|bakery|dairy|cheese garden|ponshukan/i.test(blob)) {
      if (/(?:to|until)\s*(?:2[0-3]|0[0-3]):\d\d|last\s*(?:food\s*)?order\s*(?:19:30|2[0-3]:\d\d)|\bdinner\b/i.test(hours) || /\b(ootoya|yakiniku|izakaya|steak|gyukatsu|ramen|kiritanpo|horumon|dinner|hinaiya|mochidaya|marugen|pairon|bekoya|tokiwa|ogata)\b/i.test(blob)) return 'dinner';
    }
    return 'activity';
  }
  var SKIP_HOURS_IDS = { 'narita-t1': 1, 'niigata-port-terminal': 1, 'sado-ryotsu-port': 1, 'sado-ogi-port': 1, 'naoetsu-port': 1, 'sado-senkaku': 1, 'oshu-gyusho-ogata': 1, 'daigo-tsukimachi-waterfall': 1 };
  function parseHoursInfo(p, isoDate) {
    if (!p || SKIP_HOURS_IDS[p.id]) return null;
    if (p.id === 'hijiori-onsen-market') return { openMin: 330, closeMin: 450, lastEntryMin: null, windows: [[330, 450]], isOrder: false };
    var rawH = String(p.hours || '').trim(), h = '';
    if (rawH) {
      if (/example only|not published|hours.*not checked|dining hours not checked|^not checked\.?$/i.test(rawH)) return null;
      if (/open 24 hours|open outdoors|open-air|open grounds|crossing allowed all day|bridge crossing possible at any time|grounds open daily|no visiting hours are posted/i.test(rawH)) return null;
      h = rawH;
    } else if (p.special) {
      var sp = String(p.special);
      if (/phone enquiries|coin lockers|hours.*not checked/i.test(sp)) return null;
      if (/\d{1,2}:\d{2}\s*(?:to|-)\s*\d{1,2}:\d{2}/i.test(sp)) h = sp;
    }
    if (!h) return null;
    var dt = new Date(isoDate + 'T00:00:00Z'), wd = dt.getUTCDay(), isWknd = wd === 0 || wd === 6;
    if (/weekdays?/i.test(h) && /weekends?|sat[, ]*sun/i.test(h)) {
      var seg = isWknd ? h.match(/(?:weekends?|sat[^.]*sun)[^.]*/i) : h.match(/weekdays?[^.]*/i);
      if (seg) h = seg[0];
    }
    if (p.id === 'akita-akai-bunko') {
      if (wd === 0) h = h.split('. ')[0];
      else if (wd <= 4) h = h.split('. ')[1] || h;
      else return null;
    }
    if (p.id === 'shimabara-himematsuya') h = h.split('. ')[!isWknd && [5, 6].includes(dt.getUTCMonth()) ? 1 : 0];
    if (wd === 0 && /Sunday often lunch only/i.test(h)) h = h.split(/\s+and\s+(?=\d{1,2}:\d{2})/i)[0];
    var breakAt = /stops (\d{1,2}:\d{2}) to (\d{1,2}:\d{2}) on weekdays/i.exec(h);
    if (breakAt) h = h.replace(breakAt[0], '');
    h = h.replace(/(?:Dec|Nov|Oct)\s+to\s+(?:Feb|Mar|Apr|5\s*Jan)[^.;)]*/gi, '')
      .replace(/\(8:00 to 16:00 in early spring[^)]*\)/gi, '')
      .replace(/or to 16:30 while night road restrictions[^.]*/gi, '')
      .replace(/toilets 24 hours/gi, '');
    if (/(?:museum|direct shop|goshuin)\s+[^.]*\d{1,2}:\d{2}/i.test(h)) {
      h = h.replace(/,\s*(?:restaurant|diner)\s+\d{1,2}:\d{2}\s*(?:to|-)\s*\d{1,2}:\d{2}/gi, '');
    }
    var windows = [];
    var sunM = h.match(/(\d{1,2}:\d{2})\s*to\s*sunset/i);
    if (sunM) {
      var oSun = parseClock(sunM[1]);
      if (oSun != null) windows.push([oSun, 1125]);
    }
    var rg = /(\d{1,2}:\d{2})\s*(?:to|-)\s*(?:about\s+|approx\.?\s+|~)?(\d{1,2}:\d{2})/g, rm, windowEnds = [];
    while ((rm = rg.exec(h)) !== null) {
      var oM = parseClock(rm[1]), cM = parseClock(rm[2]);
      if (oM != null && cM != null && cM < oM && (cM === 0 || oM >= 360 && cM <= 360)) cM += 1440;
      if (oM != null && cM != null && cM > oM) {
        windows.push([oM, cM]);
        windowEnds.push(rg.lastIndex);
      }
    }
    var singleClose = null;
    if (!windows.length) {
      var uc = h.match(/(?:until|closes)\s*(?:about\s+|approx\.?\s+|~)?(\d{1,2}:\d{2})/i);
      if (uc) singleClose = parseClock(uc[1]);
    }
    var openMin = windows.length ? windows[0][0] : null;
    var closeMin = windows.length ? windows[windows.length - 1][1] : singleClose;
    var lastEntryMin = null;
    var limits = Array.from(h.matchAll(/last\s+(?:[a-z-]+\s+){0,2}(?:entry|admission|food\s+order|order)\s*(?:is\s*|at\s*)?(\d{1,2}:\d{2})/gi));
    if (limits.length) {
      lastEntryMin = parseClock(limits[0][1]);
      if (closeMin >= 1440 && lastEntryMin != null && lastEntryMin < openMin) lastEntryMin += 1440;
      if (windows.length > 1 && windows.every(function (w, i) { return i === 0 || windows[i - 1][1] <= w[0]; })) {
        if (limits.length > 1 || limits[0].index < windowEnds[windowEnds.length - 1]) {
          lastEntryMin = null;
          limits.forEach(function (limit) {
            var i = windowEnds.findLastIndex(function (end) { return end <= limit.index; });
            if (i < 0) return;
            var t = parseClock(limit[1]), w = windows[i];
            if (t != null && w[1] >= 1440 && t < w[0]) t += 1440;
            if (t != null && t >= w[0] && t <= w[1]) w[2] = t;
          });
        }
      }
    }
    if (lastEntryMin == null) {
      var rcm = h.match(/(?:reception|trail\s+entry)\s+(?:to|closes|until)\s*~?(\d{1,2}:\d{2})/i);
      if (rcm) lastEntryMin = parseClock(rcm[1]);
    }
    if (lastEntryMin == null && closeMin != null) {
      var tsm = h.match(/tickets?\s+stop\s+(\d+)\s*min\s+before/i);
      if (tsm) lastEntryMin = closeMin - (+tsm[1]);
    }
    if (lastEntryMin == null) {
      var osm = h.match(/(\d{1,2}:\d{2})\s*\(order stop\)/i);
      if (osm) lastEntryMin = parseClock(osm[1]);
    }
    if (closeMin != null && lastEntryMin != null && lastEntryMin > closeMin) lastEntryMin = null;
    if (closeMin == null && lastEntryMin == null) return null;
    if (breakAt && !isWknd && windows.length === 1) {
      var from = parseClock(breakAt[1]), to = parseClock(breakAt[2]);
      if (openMin < from && from < to && to < closeMin) windows = [[openMin, from], [to, closeMin]];
    }
    return { openMin: openMin, closeMin: closeMin, lastEntryMin: lastEntryMin, windows: windows, isOrder: /order/i.test(h) };
  }
  function parseCloseMin(p, isoDate) {
    var info = parseHoursInfo(p, isoDate);
    return info ? (info.closeMin || info.lastEntryMin) : null;
  }
  var STAY_MIN_OV = {
    'hijiori-onsen-market': 75,
    'nagasaki-gunkanjima-port': 225,
    'sado-kitazawa': 45,
    'sado-gold-mine': 90,
    'sado-aikawa-detention': 40,
    'sado-senkaku': 50,
    'sado-benkei-rock': 25,
    'ryotsu-iwakubi-tanada': 35,
    'sado-shukunegi': 75,
    'sado-tarai-yajima': 45,
    'ichinoseki-genbikei-kakko': 45,
    'hiraizumi-chusonji': 90,
    'hitachi-oiwa-shrine': 75,
    'mito-kairakuen': 60,
    'hitachi-fukuroda-falls': 60,
    'daigo-tsukimachi-waterfall': 40,
    'tokyo-daikanyama-tsite': 75,
    'narita-toho-shrine': 25,
    'sawara-ono-canal': 60,
    'hokota-melon-no-mori': 30,
    'oarai-isosaki': 30,
    'hitachi-hoshiimo-shrine': 20,
    'hitachi-sakatsura-shrine': 25,
    'hitachi-station': 30,
    'hitachi-ryujin-bridge': 40,
    'hirosaki-tomita-shimizu': 20,
    'hirosaki-apple-park': 50,
    'akita-inu-no-sato': 45,
    'oirase-hakka-pass': 25,
    'tsugaru-tsuru-no-maihashi': 30,
    'karuizawa-onioshidashi': 60,
    'karuizawa-shiraito-falls': 35,
    'karuizawa-ginza': 60,
    'karuizawa-megane-bridge': 25,
    'gunma-usui-railway-park': 75,
    'karuizawa-oginoya-yokokawa': 35,
    'yamanashi-makiba-park': 50,
    'yamanashi-seisen-ryo': 35,
    'yamanashi-fuefukigawa-fruit': 60,
    'yamanashi-hottarakashi': 75,
    'gunma-ikaho-toy-museum': 75
  };
  function defaultStayMin(id, p, isBed, custom) {
    if (isBed || id === 'narita-t1') return 0;
    if (/^(?:niigata-port-terminal|sado-ryotsu-port|sado-ogi-port|naoetsu-port)$/.test(id)) return 30;
    if (id === 'fujiq-highland') return 360;
    if (STAY_MIN_OV[id]) return STAY_MIN_OV[id];
    if (id === 'tsuruoka-tenjin' || id === 'hitachi-seaside-park') return 150;
    if (id === 'morioka-azumaya-ekimae' || id === 'morioka-azumaya-honten') return 90;
    if (p && p.time) {
      var raw = String(p.time).split(/plus\b|with buses|including travel|including the return/i)[0];
      var m = raw.match(/(\d+(?:\.\d+)?)\s*(?:to|-)\s*(\d+(?:\.\d+)?)\s*h/i);
      if (m) return Math.min(360, Math.max(20, ceil5(((+m[1] + (+m[2])) / 2) * 60)));
      m = raw.match(/(\d+)\s*min\s*(?:to|-)\s*(\d+(?:\.\d+)?)\s*h/i);
      if (m) return Math.min(360, Math.max(20, ceil5(((+m[1]) + (+m[2]) * 60) / 2)));
      m = raw.match(/(\d+)\s*(?:to|-)\s*(\d+)\s*min/i);
      if (m) return Math.min(360, Math.max(20, ceil5(((+m[1]) + (+m[2])) / 2)));
      m = raw.match(/(\d+(?:\.\d+)?)\s*h/i);
      if (m) return Math.min(360, Math.max(20, ceil5(+m[1] * 60)));
      m = raw.match(/(\d+)\s*min/i);
      if (m) return Math.min(360, Math.max(20, ceil5(+m[1])));
      if (/full day/i.test(raw)) return 360;
      if (/half.?day/i.test(raw)) return 210;
    }
    if (custom) return custom.type === 'food' ? 75 : 60;
    var t = (p && p.types) || [];
    if (/shimizu|spring|water|mh-|manhole|toho-shrine/.test(id)) return 30;
    if (/^michi-/.test(id)) return 45;
    if (t.indexOf('festival') >= 0) return 150;
    if (t.indexOf('bath') >= 0) return 90;
    if (t.indexOf('food') >= 0 || t.indexOf('market') >= 0) return 75;
    if (t.indexOf('cafe') >= 0) return 45;
    if (t.indexOf('museum') >= 0 || t.indexOf('nature') >= 0 || t.indexOf('boat') >= 0 || t.indexOf('cars') >= 0 || t.indexOf('industry') >= 0) return p && p.fit === 'high' ? 75 : 60;
    return 45;
  }
  function stopParkMin(id, p, isBed, isCarDay, mode) {
    if (isBed || id === 'narita-t1' || /^(?:niigata-port-terminal|sado-ryotsu-port|sado-ogi-port|naoetsu-port|senzu-station)$/.test(id)) return 0;
    if (id === 'okuoikojo-station') return isCarDay ? 15 : 0;
    if (!isCarDay) return 5;
    var pk = parkingInfo(id, p, isCarDay, isBed);
    if (pk.extraDelay || /fujiq|tenjin|chusonji|kairakuen|seaside|gold-mine|ouchijuku|sawara|azumaya|fukuroda|okama|sankyo|tatehana|oshino|marukan/.test(id) || (p && p.types && (p.types.indexOf('festival') >= 0 || p.types.indexOf('market') >= 0))) return mode.parkBig;
    return mode.parkStd;
  }
  function parkingOpen(p) {
    var lot = p && p.parkingLot;
    var hours = lot && lot.proof && /(?:^|[, .])(?:opens? )?(\d{1,2}:\d{2})\s+to\s+\d{1,2}:\d{2}/i.exec((lot.fee || '') + ' ' + (lot.note || ''));
    return hours ? parseClock(hours[1]) : null;
  }
  function parkingReturn(id) {
    var lot = id === 'doai-station' && P[id] && P[id].parkingLot;
    var walk = lot && /^(\d+)m walk$/.exec(lot.walk || '');
    return walk ? +walk[1] : 0;
  }
  function hopTravelMin(a, b, isCarDay, mode, ferryInfo, toBed) {
    if (ferryInfo && a && b && a.id === ferryInfo.fromId && b.id === ferryInfo.toId) return { min: ferryInfo.dur, kind: 'ferry', ferryDep: ferryInfo.dep, ferryArr: ferryInfo.arr, approx: false };
    if (!a || !b || a.lat == null || b.lat == null) return { min: isCarDay ? 20 : 15, kind: isCarDay ? 'car' : 'walk', approx: true };
    var km = N.km(a.lat, a.lng, b.lat, b.lng);
    var queue = isCarDay && mode.queueId === b.id;
    if (queue && km < 1) return { min: 5, kind: 'car', approx: true };
    if (km < 0.05) return { min: 0, kind: 'walk', approx: false };
    if (!(isCarDay && toBed) && km <= (isCarDay ? 0.8 : 1.2)) {
      var gw = geoOf(a, b, 'walk');
      return { min: Math.max(5, ceil5(gw ? gw.min * 1.2 : km * 1.25 / 4 * 60)), kind: 'walk', approx: !gw };
    }
    if (isCarDay) {
      var gc = geoOf(a, b, 'car');
      if (gc) return { min: Math.max(mode.minCar, ceil5(gc.min * mode.carMult)), kind: 'car', approx: false, km: gc.km };
      var roadKm = km * 1.32, localKm = Math.min(35, roadKm), hwyKm = Math.max(0, roadKm - 35);
      var hwyKmh = mode.key === 'extra' ? 55 : mode.key === 'normal' ? 72 : 62;
      return { min: Math.max(mode.minCar, ceil5((localKm / mode.fallbackKmh + hwyKm / hwyKmh) * 60)), kind: 'car', approx: true, km: km };
    }
    /* The hop that covers most of a transfer (a flight, a long train) takes the transfer's own minutes. */
    if (mode.longMin && km >= mode.longKm) return { min: ceil5(mode.longMin), kind: 'train', approx: true, km: km, long: true };
    return { min: Math.max(15, ceil5(km * 1.25 / 45 * 60 + 15)), kind: 'train', approx: true, km: km };
  }
  function isExemptAfterSix(id, p, cls, hoursInfo) {
    if (cls === 'dinner' || cls === 'night' || cls === 'checkin' || EVENING_AT[id]) return true;
    if (p && p.afterSixOk || AFTER6[id]) return true;
    if (hoursInfo && hoursInfo.closeMin != null && hoursInfo.closeMin > 1080) return true;
    var hr = (p && p.hours) || '';
    if (!hoursInfo && /24 hours|always open|open daily|open anytime|open outdoors|coastal|bridge/i.test(hr)) return true;
    return false;
  }
  /* Stops that only make sense in the evening. The clock waits for them. */
  var BAG_DROP = 20;
  var EVENING_AT = { 'nagasaki-inasa': 19 * 60 + 45, 'takachiho-kagura': 20 * 60, 'tokyo-biryani-osawa': 18 * 60 };
  /* A day with no meal stop around noon gets a lunch break. A ferry or a long train or flight over noon counts as eating on the way. */
  var LUNCH_MIN = 40, EAT_AT = /^(karuizawa-ginza|tsuruoka-tenjin|nagasaki-chinatown|hitachi-station|narita-t1|tokyo-yanaka)$/, AFTER6 = { 'doai-station': 1, 'sado-senjojiki': 1 };
  function simSeq(seq, startMin, startPt, endPt, isCarDay, mode, ferryInfo) {
    var s = simRun(seq, startMin, startPt, endPt, isCarDay, mode, ferryInfo, false);
    if (mode.lunchStop && s.byId[mode.lunchStop]) {
      return seq.some(function (it) { return it.id === mode.chosenLunch; }) ? s : simRun(seq, startMin, startPt, endPt, isCarDay, mode, ferryInfo, true);
    }
    if (s.rideNoon && ferryInfo) s.noon = 'ferry';
    if (startMin > 690 || s.hotelEta < 810 || s.rideNoon) return s;
    var eatAt = seq.filter(function (it) { var q = s.byId[it.id]; return it.meal && q && (q.arr >= 630 || q.dep >= 720) && q.arr <= 870; })[0];
    if (eatAt) { s.noon = eatAt.id; return s; }
    return simRun(seq, startMin, startPt, endPt, isCarDay, mode, ferryInfo, true);
  }
  /* A leg with a real timetable: get to the platform, wait for the departure, ride, walk on. */
  function timedRide(tl, at) {
    var c = at + (tl.pre || 0), ride = (tl.pre || 0) + (tl.after || 0), wait = 0, miss = '';
    tl.segs.forEach(function (s) {
      if (!s.dep) { c += s.min || 0; ride += s.min || 0; return; }
      var q = s.dep.split(':'), w = s.arr.split(':'), d = +q[0] * 60 + +q[1], a = +w[0] * 60 + +w[1];
      if (c > d) miss = miss || s.dep; else wait += d - c;
      c = Math.max(c, d) + a - d; ride += a - d;
    });
    return { end: c + (tl.after || 0), ride: ride, wait: wait, miss: miss };
  }
  function simRun(seq, startMin, startPt, endPt, isCarDay, mode, ferryInfo, wantLunch) {
    var lunch = null, prevId = null, walkBack = 0, rideNoon = false, idle = 0;
    var eat = function (pt, beforeId) { lunch = { after: prevId, before: beforeId, at: curMin, dur: LUNCH_MIN, pt: pt || curPt }; curMin += LUNCH_MIN; totalStayMin += LUNCH_MIN; };
    var autoLunch = wantLunch && !seq.some(function (it) { return it.id === mode.lunchStop; });
    var noon = function (a, b) { if (Math.min(b, 840) - Math.max(a, 660) >= 45) rideNoon = true; };
    var curMin = startMin, curPt = startPt, totalDriveMin = 0, totalBufferMin = 0, totalStayMin = 0;
    var lastActEnd = null, lastStopEnd = startMin, over6pmCount = 0, maxOverEnd = null, ferryMissed = false, ferryCutoffTight = false, byId = {}, closeViolations = [], bagDrop = false, pickedUp = !mode.pickup;
    seq.forEach(function (it, ix) {
      var tr = hopTravelMin(curPt, it.pt, isCarDay, mode, ferryInfo && curPt && it.pt && ferryInfo.match(curPt, it.pt) ? Object.assign({}, ferryInfo, { fromId: curPt.id, toId: it.pt.id }) : null);
      if (!pickedUp && tr.kind === 'car') tr.kind = 'bus';
      if (prevId === 'kagoshima-sakurajima' && /^(kagoshima-aquarium|kagoshima-senganen)$/.test(it.id) && mode.sakurajimaReturn) {
        tr = { kind: 'ferry', min: Math.max(tr.min, mode.sakurajimaReturn) };
      }
      var pause = seq.slice(ix).find(function (q, offset) {
        if (!q.pz) return false;
        var predecessors = [].concat(q.pz.prev);
        return predecessors.includes(prevId) && !seq.slice(ix, ix + offset).some(function (before) { return predecessors.includes(before.id); });
      });
      var pauseBefore = pause && pause.pz;
      if (pauseBefore) { curMin += pauseBefore.min; totalStayMin += pauseBefore.min; idle += pauseBefore.min; }
      var tl = it.tl && (it.tl.prev === (prevId || 'bed') || byId[it.tl.prev] || it.tl.prev === 'bed' && it.tl.segs.some(function (s) { return s.mode === 'flight'; })) ? timedRide(it.tl, curMin) : null;
      if (tl) {
        noon(curMin, tl.end); walkBack = 0; totalDriveMin += tl.ride; totalBufferMin += tl.wait; curMin = tl.end; tr = { kind: 'timed', min: tl.ride };
        if (tl.miss) closeViolations.push({ id: it.id, name: it.name || it.id, status: 'missed', arr: curMin, dep: curMin, msg: 'Misses the ' + tl.miss + ' departure' });
        if (autoLunch && !lunch && curMin >= 660) eat(it.pt, it.id);
      } else if (tr.kind === 'ferry' && tr.ferryDep != null) {
        if (curMin > tr.ferryDep) ferryMissed = true;
        else if (mode.queueId === prevId ? byId[prevId].arr > ferryInfo.checkInMin : curMin > tr.ferryDep - 30) ferryCutoffTight = true;
        var wait = Math.max(0, tr.ferryDep - curMin);
        noon(tr.ferryDep, tr.ferryArr); walkBack = 0;
        curMin = Math.max(curMin, tr.ferryDep) + (tr.ferryArr - tr.ferryDep) + 15;
        totalDriveMin += (tr.ferryArr - tr.ferryDep);
        totalBufferMin += wait + 15;
      } else {
        if (isCarDay && tr.kind === 'car' && walkBack) { curMin += walkBack; totalBufferMin += walkBack; }
        walkBack = isCarDay && tr.kind === 'walk' ? walkBack + tr.min : 0;
        if (tr.long) noon(curMin, curMin + tr.min);
        curMin += tr.min;
        if (tr.kind !== 'walk') totalDriveMin += tr.min;
        if (autoLunch && !lunch && curMin >= 780) eat(it.pt, it.id);
        /* A new city: time to drop the bag before the first stop. */
        if (tr.long && it.cls !== 'checkin') { curMin += BAG_DROP; totalBufferMin += BAG_DROP; bagDrop = true; }
      }
      var pk = !pickedUp || (isCarDay && tr.kind === 'walk') || tl ? 0 : (it.parkMin || 0);
      if (pk && it.id === 'aizu-sazaedo' && it.lotOpen != null && curMin < it.lotOpen) {
        totalBufferMin += it.lotOpen - curMin;
        curMin = it.lotOpen;
      }
      curMin += pk;
      totalBufferMin += pk;
      if (wantLunch && !lunch && mode.lunchBefore && it.id === mode.lunchStop) eat(it.pt, it.id);
      if (EVENING_AT[it.id] && curMin < EVENING_AT[it.id]) { idle += EVENING_AT[it.id] - curMin; curMin = EVENING_AT[it.id]; }
      /* Up to 45 minutes early: wait for the doors to open. */
      var op0 = it.hoursInfo && it.hoursInfo.openMin;
      if (it.earliest != null) op0 = Math.max(it.earliest, op0 || 0);
      if (op0 != null && curMin < op0 && (it.earliest != null || op0 - curMin <= 45)) { totalBufferMin += op0 - curMin; curMin = op0; }
      var arr = curMin, dur = tr.kind === 'ferry' && /-port/.test(it.id) ? 5 : it.durMin, dep = arr + dur;
      totalStayMin += dur;
      curMin = dep;
      lastStopEnd = dep;
      var exempt = !!it.exemptAfterSix;
      var over6pm = !exempt && dep > 1080;
      var hi = it.hoursInfo, cMin = hi && hi.closeMin, leMin = hi && hi.lastEntryMin, oMin = hi && hi.openMin, wins = hi && hi.windows;
      var windowNow = wins && wins.find(function (w) { return arr >= w[0] && arr < w[1]; });
      if (windowNow && windowNow[2] != null) leMin = windowNow[2];
      var closeStatus = null, closeMsg = '';
      if (cMin != null && arr >= cMin) {
        closeStatus = 'closed';
        closeMsg = 'Closed on arrival (closes ' + fmtClock(cMin) + ')';
      } else if (leMin != null && arr > leMin) {
        closeStatus = 'last_entry';
        closeMsg = (hi.isOrder ? 'Past last order (' : 'Past last entry (') + fmtClock(leMin) + (cMin && cMin !== leMin ? ', closes ' + fmtClock(cMin) : '') + ')';
      } else if (wins && wins.length > 1) {
        for (var wi = 0; wi < wins.length - 1; wi++) {
          if (arr >= wins[wi][1] && arr < wins[wi + 1][0]) {
            closeStatus = 'mid_break';
            closeMsg = 'Closed for mid-day break (' + fmtClock(wins[wi][1]) + ' to ' + fmtClock(wins[wi + 1][0]) + ')';
            break;
          }
        }
      }
      var windowEnd = windowNow && windowNow[1] || cMin;
      if (!closeStatus && windowEnd != null && arr < windowEnd && dep > windowEnd) {
        closeStatus = 'past_close';
        closeMsg = 'Runs past closing time (closes ' + fmtClock(windowEnd) + ', ends ' + fmtClock(dep) + ')';
      }
      if (!closeStatus && oMin != null && arr < oMin - 5) {
        closeStatus = 'early';
        closeMsg = 'Not open yet (opens ' + fmtClock(oMin) + ', arrives ' + fmtDur(oMin - arr) + ' early)';
      }
      if (closeStatus && closeStatus !== 'early') {
        closeViolations.push({ id: it.id, name: it.name || it.id, status: closeStatus, arr: arr, dep: dep, closeMin: cMin, lastEntryMin: leMin, msg: closeMsg });
      }
      if (!exempt) lastActEnd = Math.max(lastActEnd || 0, dep);
      if (over6pm) { over6pmCount++; maxOverEnd = Math.max(maxOverEnd || 0, dep); }
      byId[it.id] = { arr: arr, dep: dep, dur: dur, park: pk, drive: tr.min, cls: it.cls, exempt: exempt, over6pm: over6pm, overBy: over6pm ? dep - 1080 : 0, closeMin: cMin, lastEntryMin: leMin, closeStatus: closeStatus, closeMsg: closeMsg, closeWarn: !!closeStatus, approxDrive: tr.approx, pauseBefore: pauseBefore };
      if (it.pt && it.pt.lat != null) curPt = it.pt;
      prevId = it.id;
      if (it.id === 'narita-niconico') { walkBack = 0; pickedUp = true; }
      if (pk && isCarDay) walkBack += parkingReturn(it.id);
      var nxt = seq[ix + 1], rush = nxt && nxt.tl && [].concat(nxt.tl.prev).indexOf(it.id) >= 0 && timedRide(nxt.tl, curMin + LUNCH_MIN).miss;
      if (!lunch && (autoLunch && curMin >= 660 && !rush || wantLunch && !mode.lunchBefore && it.id === mode.lunchStop)) eat();
    });
    var hotelEta = curMin;
    if (endPt && curPt) {
      var endTr = hopTravelMin(curPt, endPt, isCarDay, mode, ferryInfo && ferryInfo.match(curPt, endPt) ? Object.assign({}, ferryInfo, { fromId: curPt.id, toId: endPt.id }) : null, endPt.kind === 'bed');
      var eTl = endPt.tl && [].concat(endPt.tl.prev).indexOf(prevId) >= 0 ? timedRide(endPt.tl, curMin) : null;
      if (eTl) {
        hotelEta = eTl.end; totalDriveMin += eTl.ride; totalBufferMin += eTl.wait;
        if (eTl.miss) closeViolations.push({ id: 'stay', name: 'The way back', status: 'missed', arr: curMin, dep: curMin, msg: 'Misses the ' + eTl.miss + ' departure' });
      } else if (endTr.kind === 'ferry' && endTr.ferryDep != null) {
        if (curMin > endTr.ferryDep) ferryMissed = true;
        else if (curMin > endTr.ferryDep - 30) ferryCutoffTight = true;
        hotelEta = Math.max(curMin, endTr.ferryDep) + (endTr.ferryArr - endTr.ferryDep) + 15;
        totalDriveMin += (endTr.ferryArr - endTr.ferryDep);
      } else {
        if (isCarDay && endTr.kind === 'car' && walkBack) { curMin += walkBack; totalBufferMin += walkBack; }
        hotelEta = curMin + endTr.min;
        if (endTr.kind !== 'walk') totalDriveMin += endTr.min;
      }
    }
    return { startMin: startMin, idle: idle, lunch: lunch, rideNoon: rideNoon, bagDrop: bagDrop, hotelEta: hotelEta, lastActEnd: lastActEnd, lastStopEnd: lastStopEnd, over6pmCount: over6pmCount, maxOverEnd: maxOverEnd, ferryMissed: ferryMissed, ferryCutoffTight: ferryCutoffTight, closeViolations: closeViolations, closeFailCount: closeViolations.length, totalDriveMin: totalDriveMin, totalBufferMin: totalBufferMin, totalStayMin: totalStayMin, byId: byId };
  }
  function buildCompromisePlan(x, seq, startMin, defStart, startPt, endPt, isCarDay, mode, ferryInfo) {
    if (!seq || !seq.length) return null;
    var baseSim = simSeq(seq, startMin, startPt, endPt, isCarDay, mode, ferryInfo);
    if (!baseSim.over6pmCount && !baseSim.closeFailCount) return null;
    var minFloor = x.type === 'arrival' ? 13 * 60 + 30 : (ferryInfo ? Math.max(4 * 60 + 30, ferryInfo.dep - 90) : 7 * 60 + 30);
    var candStart = Math.max(minFloor, Math.min(startMin, defStart - 30));
    if (startMin > 8 * 60 && minFloor <= 8 * 60) candStart = 8 * 60;
    var minDurFor = function (it) {
      if (/^(?:niigata-port-terminal|sado-ryotsu-port|sado-ogi-port|naoetsu-port|senzu-station|okuoikojo-station)$/.test(it.id)) return it.durMin;
      var k = (it.cat && it.cat.key) || 'sight_deep';
      return k === 'sight_quick' ? 15 : k === 'shop' ? 20 : k === 'snack' ? 20 : k === 'sight_deep' ? 30 : k === 'activity' ? 40 : 40;
    };
    var cloneSeq = seq.map(function (it) { return Object.assign({}, it); });
    var sim = simSeq(cloneSeq, candStart, startPt, endPt, isCarDay, mode, ferryInfo);
    for (var pass = 0; pass < 4 && (sim.over6pmCount > 0 || sim.closeFailCount > 0); pass++) {
      var changed = false;
      cloneSeq.forEach(function (it) {
        var floor = minDurFor(it);
        if (it.durMin > floor) {
          var step = Math.min(15, it.durMin - floor);
          it.durMin -= step;
          changed = true;
        }
      });
      if (!changed) break;
      sim = simSeq(cloneSeq, candStart, startPt, endPt, isCarDay, mode, ferryInfo);
    }
    var trims = [];
    seq.forEach(function (orig, idx) {
      if (cloneSeq[idx].durMin < orig.durMin) trims.push({ id: orig.id, name: orig.name, from: orig.durMin, to: cloneSeq[idx].durMin, saved: orig.durMin - cloneSeq[idx].durMin });
    });
    var trimMin = trims.reduce(function (a, t) { return a + t.saved; }, 0);
    var skipCand = null;
    if ((sim.over6pmCount > 0 || sim.closeFailCount > 0) && cloneSeq.length > 1) {
      for (var j = cloneSeq.length - 1; j >= 0; j--) {
        if (!cloneSeq[j].exemptAfterSix && !/port|station/.test(cloneSeq[j].id)) { skipCand = cloneSeq[j]; break; }
      }
    }
    var parts = [];
    if (candStart < startMin) parts.push('Leave at ' + fmtClock(candStart) + ' (-' + fmtDur(startMin - candStart) + ')');
    if (trimMin > 0) parts.push('trim ' + trims.length + ' stay' + (trims.length === 1 ? '' : 's') + ' (-' + fmtDur(trimMin) + ')');
    if (!parts.length && !skipCand) return null;
    var endTxt = fmtClock(sim.lastActEnd || sim.hotelEta);
    parts.push(sim.over6pmCount === 0 && sim.closeFailCount === 0 ? 'finishes ' + endTxt + ' (before 18:00)' : (skipCand ? 'finishes ' + endTxt + ' (or skip ' + skipCand.name + ')' : 'finishes ' + endTxt));
    return {
      newStartMin: candStart,
      newStartStr: fmtClock(candStart).slice(0, 5),
      trims: trims,
      trimMin: trimMin,
      sim: sim,
      skipCand: skipCand,
      summary: parts.join(' \u00b7 ')
    };
  }
  function buildDaySchedule(x, plan, places, stepList, prior, stay, dp, opts) {
    var D = x.date, modeKey = BUF_CFG[state.paceBuf] ? state.paceBuf : 'generous', mode = BUF_CFG[modeKey];
    var defStart = defaultStartMin(x, plan, stepList);
    var savedStart = parseClock(state.dayStart && state.dayStart[D]);
    var startMin = savedStart != null ? savedStart : defStart;
    var startIsCustom = savedStart != null && savedStart !== defStart;
    var isCarDay = !!(dp && dp.hops && dp.hops.some(function (h) { return h.k === 'car'; }));
    var stayId = stay && stay.place, hasCustom = !!(x.custom && x.custom.length);
    var isBedEnd = function (id) { return !!(stay && !hasCustom && places.length && places[places.length - 1] === id && P[id] && stayId === id && (P[id].hotel || (P[id].types || []).indexOf('stay') >= 0 || P[id].name === stay.name)); };
    var stopSt = function (id) { return (state.stopStatus && state.stopStatus[D + ':' + id]) || ''; };
    var durOv = function (id, defDur) { var v = state.stopDur && state.stopDur[D + ':' + id]; return v != null && +v > 0 ? +v : defDur; };
    var startPt = dp && dp.pts && dp.pts[0] ? dp.pts[0] : (prior && prior.place && P[prior.place] && P[prior.place].lat != null ? P[prior.place] : null);
    var endPt = dp && dp.pts && dp.pts.length > 1 ? dp.pts[dp.pts.length - 1] : (stayId && P[stayId] && P[stayId].lat != null ? P[stayId] : null);
    if (!isCarDay && x.transfer && !x.transfer.missing && x.transfer.min && startPt && endPt && startPt.lat != null && endPt.lat != null) {
      var longKm = N.km(startPt.lat, startPt.lng, endPt.lat, endPt.lng) * 0.8;
      if (longKm > 25) mode = Object.assign({}, mode, { longMin: x.transfer.min, longKm: longKm });
    }
    var ferryStep = (stepList || []).filter(function (s) { return tmKind(s.mode) === 'ferry' && parseClock(s.dep) != null && parseClock(s.arr) != null; })[0] || (x.transfer && x.transfer.dep && x.transfer.arr && tmKind(x.transfer.mode) === 'ferry' ? x.transfer : null);
    var ferryInfo = null;
    if (ferryStep) {
      var fd = parseClock(ferryStep.dep), fa = parseClock(ferryStep.arr);
      if (fa < fd) fa += 1440;
      ferryInfo = {
        dep: fd, arr: fa, dur: fa - fd, checkInMin: plan.carQueue ? parseClock(plan.carQueue.by) : fd - 30,
        match: function (a, b) {
          var ab = (P[a.id] && P[a.id].block) || '', bb = (P[b.id] && P[b.id].block) || '';
          var sadoA = /^sado$|^ryotsu$|^ogi$|^aikawa$/.test(ab) || /^sado-|^ogi-|^aikawa-|^ryotsu-/.test(a.id || '');
          var sadoB = /^sado$|^ryotsu$|^ogi$|^aikawa$/.test(bb) || /^sado-|^ogi-|^aikawa-|^ryotsu-/.test(b.id || '');
          return sadoA !== sadoB && N.km(a.lat, a.lng, b.lat, b.lng) > 25;
        }
      };
    }
    if (plan.carQueue) mode = Object.assign({}, mode, { queueId: plan.carQueue.id });
    var returnLeg = plan.timed && plan.timed.stay;
    mode = Object.assign({}, mode, {
      pickup: x.type === 'arrival' && places.includes('narita-niconico'),
      lunchStop: plan.lunchBefore || plan.lunchAfter, lunchBefore: !!plan.lunchBefore,
      chosenLunch: ((state.dayMeals || {})[D] || {}).lunch,
      sakurajimaReturn: returnLeg && returnLeg.prev === 'kagoshima-sakurajima' && returnLeg.segs[0].min
    });
    var makeItem = function (id, ord, custom) {
      var p = custom ? null : P[id];
      var nm = custom ? custom.name : (p ? p.name : id);
      var cls = stopActivityClass(id, p, false, custom);
      var cat = placeCategory(id, p, false, custom);
      var defDur = (plan.stayMin && plan.stayMin[id]) || defaultStayMin(id, p, false, custom);
      var dur = durOv(id, defDur);
      var parkMin = stopParkMin(id, p, false, isCarDay, mode);
      var hoursInfo = custom ? null : parseHoursInfo(p, D);
      if (hoursInfo && p && p.closeMin != null && !hoursInfo.closeMin) hoursInfo.closeMin = p.closeMin;
      var closeMin = hoursInfo ? hoursInfo.closeMin : (p && p.closeMin) || null;
      var pt = custom ? (custom.lat != null ? { id: id, name: custom.name, lat: custom.lat, lng: custom.lng } : null) : (p ? { id: id, name: p.name, lat: p.lat, lng: p.lng } : null);
      var ty = (p && p.types) || [], meal = EAT_AT.test(id) || /^(Early l|L)unch\b/.test((plan.eat && plan.eat[id]) || '') || (custom ? custom.type === 'food' : ty.indexOf('food') >= 0 || ty.indexOf('market') >= 0 || ty.indexOf('festival') >= 0);
      return { id: id, pz: (plan.pause && plan.pause[id]) || null, tl: (plan.timed && plan.timed[id]) || null, earliest: parseClock(plan.earliest && plan.earliest[id]), name: nm, meal: meal, ord: ord, pt: pt, cls: cls, durMin: dur, defDur: defDur, parkMin: parkMin, lotOpen: parkingOpen(p), hoursInfo: hoursInfo, closeMin: closeMin, exemptAfterSix: isExemptAfterSix(id, p, cls, hoursInfo), pk: parkingInfo(id, p, isCarDay, false), cat: cat };
    };
    var dayItems = [];
    if (plan.timed && plan.timed.stay && endPt) endPt = Object.assign({}, endPt, { tl: plan.timed.stay });
    places.forEach(function (id, idx) {
      if (id === 'narita-t1' && idx === 0 && x.type === 'arrival') return;
      if (isBedEnd(id)) return;
      dayItems.push(makeItem(id, idx + 1, null));
    });
    (x.custom || []).forEach(function (c, ci) {
      dayItems.push(makeItem(c.id, places.length + ci + 1, c));
    });
    var confItems = dayItems.filter(function (it) { return stopSt(it.id) === 'confirmed'; });
    var activeItems = dayItems.filter(function (it) { return stopSt(it.id) !== 'skip'; });
    var mainSim = simSeq(confItems, startMin, startPt, endPt, isCarDay, mode, ferryInfo);
    var allSim = simSeq(activeItems, startMin, startPt, endPt, isCarDay, mode, ferryInfo);
    /* optional stops are timed against the day the page shows: confirmed stops, or the whole plan while nothing is confirmed */
    var baseItems = confItems.length ? confItems : activeItems, baseSim = confItems.length ? mainSim : allSim;
    var compromise = !isF() ? buildCompromisePlan(x, confItems.length ? confItems : activeItems, startMin, defStart, startPt, endPt, isCarDay, mode, ferryInfo) : null;
    var whatIf = {};
    var arrivalWarning = function (wi) {
      if (wi.ferryMissed) return 'Misses the ferry departure';
      if (wi.ferryCutoffTight) return 'Misses the vehicle check-in target at ' + fmtClock(ferryInfo.checkInMin);
      var rules = newBed(x) && lastIn(x);
      if (rules && rules.l && wi.hotelEta > rules.l) return 'Misses last check-in at ' + fmtClock(rules.l);
      if (rules && rules.ld && wi.hotelEta > rules.ld) return 'Misses check-in for dinner at ' + fmtClock(rules.ld);
      return '';
    };
    var previewWarning = function (wi, id) {
      var pushed = wi.closeViolations.find(function (v) {
        return (v.id !== id || v.status === 'missed') && !baseSim.closeViolations.some(function (old) { return old.id === v.id && old.status === v.status; });
      });
      var impact = pushed && (pushed.status === 'missed' ? pushed.msg : 'Pushes ' + pushed.name + ' past closing');
      var late = arrivalWarning(wi); if (late === arrivalWarning(baseSim)) late = '';
      return [wi.byId[id].closeMsg, impact, late].filter(Boolean).join('. ');
    };
    dayItems.forEach(function (it, pos) {
      var sv = stopSt(it.id);
      if (sv === 'confirmed' || sv === 'skip') return;
      var seq = [];
      dayItems.forEach(function (other, op) { if (op === pos || stopSt(other.id) === 'confirmed') seq.push(other); });
      var wi = simSeq(seq, startMin, startPt, endPt, isCarDay, mode, ferryInfo);
      var res = wi.byId[it.id];
      if (!res) return;
      var delta = Math.max(5, wi.hotelEta - mainSim.hotelEta);
      var closeMsg = previewWarning(wi, it.id);
      var closeBad = !!closeMsg;
      whatIf[it.id] = { arr: res.arr, dep: res.dep, dur: res.dur, deltaMin: delta, hotelEta: wi.hotelEta, over6pm: res.over6pm || (wi.over6pmCount > mainSim.over6pmCount), overEnd: res.over6pm ? res.dep : wi.maxOverEnd, cls: res.cls, closeStatus: res.closeStatus, closeBad: closeBad, closeMsg: closeMsg };
    });
    (opts || []).forEach(function (o) {
      var p = P[o.id];
      o.park = parkingInfo(o.id, p, isCarDay, false);
      o.cat = placeCategory(o.id, p, false, null);
      var oItem = makeItem(o.id, o.after + 0.5, null);
      var seq = baseItems.slice(), inserted = false;
      for (var i = 0; i < seq.length; i++) {
        if (seq[i].ord > o.after) { seq.splice(i, 0, oItem); inserted = true; break; }
      }
      if (!inserted) seq.push(oItem);
      var wi = simSeq(seq, startMin, startPt, endPt, isCarDay, mode, ferryInfo);
      var res = wi.byId[o.id];
      if (res) {
        var delta = wi.hotelEta - baseSim.hotelEta;
        var over = res.over6pm || (wi.over6pmCount > baseSim.over6pmCount);
        var endAt = res.over6pm ? res.dep : wi.maxOverEnd;
        var oCloseMsg = previewWarning(wi, o.id);
        var oCloseBad = !!oCloseMsg;
        o.preview = {
          arr: res.arr, dep: res.dep, deltaMin: delta, hotelEta: wi.hotelEta, over6pm: over, overEnd: endAt,
          closeBad: oCloseBad, closeMsg: oCloseMsg, over: over || oCloseBad,
          text: 'If added: ' + fmtClock(res.arr) + ' to ' + fmtClock(res.dep) + (oCloseBad ? ' (' + oCloseMsg + ')' : over ? ' (the last stop then ends at ' + fmtClock(endAt) + ', after 18:00)' : ' (' + (delta ? fmtDur(Math.abs(delta)) + (delta > 0 ? ' later' : ' earlier') : 'no extra time') + ', check-in ' + fmtClock(wi.hotelEta) + ')')
        };
      }
    });
    var itemsById = {}; dayItems.forEach(function (it) { itemsById[it.id] = it; });
    var hasDurOv = !!(state.stopDur && Object.keys(state.stopDur).some(function (k) { return k.indexOf(D + ':') === 0; }));
    return { startMin: startMin, defStart: defStart, startIsCustom: startIsCustom, hasDurOv: hasDurOv, compromise: compromise, mode: mode, isCarDay: isCarDay, main: mainSim, all: allSim, whatIf: whatIf, itemsById: itemsById, confCount: confItems.length, activeCount: activeItems.length, stopCount: dayItems.length, ferryCheckInMin: ferryInfo ? ferryInfo.checkInMin : null, bedPark: stayId && P[stayId] ? parkingInfo(stayId, P[stayId], isCarDay, true) : null };
  }
  var cmObj = function (nm, rt, sp, q, src) { return typeof nm === 'object' ? nm : { name: nm, rating: rt || '', spec: sp || '', q: q || nm, src: src || '' }; };
  /* Ideas an earlier draft typed in by hand. 24 Dec 2026: the scores, awards and open days had no source, so they are gone.
     An entry with a page at the end was read there. The rest are only names to look up. */
  var CURATED_MEALS = {
    '2027-05-18': {
      lunch: [
        cmObj('Kawatoyo at Narita Airport', '', 'Eel on rice. Terminal 1, floor 4, before security. 8:00 to last order 20:30.', '川豊 成田空港店', 'https://www.narita-airport.jp/ja/shop/shop-search/t1nc4f_kwty/'),
        cmObj('Matsudo Tomita Mentan', '', 'Thick dipping noodles. Terminal 1, floor 4, before security. 8:00 to last order 20:30.', '松戸富田麺旦 成田空港', 'https://www.narita-airport.jp/ja/shop/shop-search/t1nc4f_tomita/'),
        cmObj('Tsukiji Sushiiwa', '', 'Sushi. Terminal 1, floor 4, before security. 8:00 to last order 20:00.', '築地寿司岩 成田空港', 'https://www.narita-airport.jp/ja/shop/shop-search/t1nc4f_kwty/'),
        cmObj('Dashi Chazuke En', '', 'Rice in light broth. Terminal 1, floor 4, before security. 7:30 to last order 20:30.', 'だし茶漬け えん 成田空港', 'https://www.narita-airport.jp/ja/shop/shop-search/t1nc4f_kwty/'),
        cmObj('Keisei Yuzen', '', 'Japanese set meals. Terminal 1, floor 4, before security. 7:00 to last order 20:30.', '京成友膳 成田空港', 'https://www.narita-airport.jp/ja/shop/shop-search/t1nc4f_kwty/'),
        cmObj('Nagasaka Sarashina Nunoya Tahei', '', 'Buckwheat soba. Terminal 1, floor 4, before security. 10:00 to last order 19:30.', '永坂更科布屋太兵衛 成田空港', 'https://www.narita-airport.jp/ja/shop/shop-search/t1nc4f_kwty/'),
        cmObj('Tonkatsu Shinjuku Saboten', '', 'Pork cutlet. Terminal 1, floor 4, before security. 9:00 on weekdays, 10:00 on weekends, to last order 20:30.', 'とんかつ新宿さぼてん 成田空港', 'https://www.narita-airport.jp/ja/shop/shop-search/t1nc4f_kwty/')
      ],
      dinner: [
        cmObj('Tenmasa (Mito Sta.)', '', 'local izakaya & sashimi', 'てんまさ 水戸'),
        cmObj('Restaurant Iijima', '', 'Hitachi Wagyu steak', 'レストランイイジマ 水戸'),
        cmObj('Tonkatsu Hakkai', '', 'Rose Pork & Natto katsu', 'とんかつ 八戒 水戸')
      ]
    },
    daigo: {
      lunch: [
        cmObj('Kaitenzushi Morita Nakaminato No. 1', '', 'harbor conveyor sushi', '回転寿司森田 那珂湊'),
        cmObj('Tamaya Ryokan Daigo', '', 'Okukuji Shamo oyakodon', '玉屋旅館 茨城県大子町'),
        cmObj('Tonsuzu Daigo', '', 'local pork cutlet', 'とん鈴 茨城県大子町'),
        cmObj('Takimotoya Honten', '', 'waterfall-side shamo soba', '滝本屋本店 袋田')
      ],
      dinner: [cmObj('Hotel Okukujikan Buffet', '', 'half-board dinner & free-flow drinks', 'ホテル奥久慈館')]
    },
    aizu: {
      lunch: [
        cmObj('Soba Sekishin (Nasu)', '', 'stone-milled soba', '蕎麦 石心 那須'),
        cmObj('Bakery Penny Lane Nasu', '', '', 'ペニーレイン 那須店'),
        cmObj('Cafe Shirasagi-tei (Cheese Garden)', '', '', 'しらさぎ邸 那須'),
        cmObj('Misawaya Ouchijuku', '', 'whole leek negi-soba', '三澤屋 大内宿')
      ],
      dinner: [
        cmObj('Medetaiya Aizuwakamatsu', '', 'Aizu ramen + Sauce Katsudon', 'めでたいや 会津若松'),
        cmObj('Aizu Izakaya Kagota', '', 'local sake and kozuyu, a soup from Aizu', '籠太 会津若松'),
        cmObj('Tonkatsu Banban', '', 'Aizu Sauce Katsudon', 'とんかつ番番 会津若松')
      ]
    },
    ichinoseki: {
      lunch: [
        cmObj('Yonezawa Beef Tokiwa Honten', '', 'Yonezawa beef sukiyaki', '米沢牛 登起波 本店'),
        cmObj('Yonezawa Gyu Bekoya', '', 'charcoal wagyu grill', '米沢牛 べこや'),
        cmObj('Yoshitei Yonezawa', '', 'historic estate wagyu', '米沢牛 吉亭')
      ],
      dinner: [
        cmObj('Yakitori Sanpei', '', 'charcoal yakitori', 'やきとり山平 一関'),
        cmObj('Gyusho Ogata', '', 'Maesawa beef steak & yakiniku', '牛匠おがた 一関'),
        cmObj('Shochiku (Ichinoseki)', '', 'historic sauce katsudon', '松竹 一関')
      ]
    },
    odate: {
      lunch: [
        cmObj('Pyonpyonsha Morioka Ekimae', '', 'Morioka Reimen cold noodles', 'ぴょんぴょん舎 盛岡駅前店'),
        cmObj('Marukan 6F Dining Hall', '', 'retro 10-swirl soft serve', 'マルカンビル大食堂 花巻'),
        cmObj('Pairon Honten', '', 'Morioka Jajamen', '白龍 本店 盛岡'),
        cmObj('Azumaya Ekimae', '', 'Wanko Soba 100-bowl cert', '東家 駅前店 盛岡')
      ],
      dinner: [
        cmObj('Ganso Murasaki Odate', '', 'Hinai-jidori kiritanpo hotpot', '元祖むらさき 大館'),
        cmObj('Akita Hinaiya Odate Honten', '', 'oyakodon & yakitori', '秋田比内や 大館本店')
      ]
    },
    juniko: {
      lunch: [
        cmObj('Restaurant Yamazaki', '', 'Miracle Apple French', 'レストラン山崎 弘前'),
        cmObj('Takahashi Chukasoba', '', 'Niboshi sardine ramen', 'たかはし中華そば店 弘前'),
        cmObj('Taisho Roman Tea Room', '', 'apple pie flight in garden mansion', '大正浪漫喫茶室 弘前'),
        cmObj('Sanchu Shokudo', '', 'Tsugaru soba', '三忠食堂 弘前')
      ],
      dinner: [
        cmObj('Koganezaki Furofushi Onsen Dinner', '', 'half-board coastal kaiseki', '黄金崎不老ふ死温泉'),
        cmObj('Drive-in Shiokaze', '', 'coastal rock-oyster teishoku', 'ドライブイン汐風 深浦')
      ]
    },
    hijiori: {
      lunch: [
        cmObj('Tsuchida Suisan (Michi-no-Eki Kisakata)', '', 'fresh local rock oysters', '土田水産 象潟'),
        cmObj('Kachofugetsu Sakata Honten', '', 'shrimp wonton ramen', '花鳥風月 酒田本店'),
        cmObj('Mangetsu Honten Sakata', '', 'paper-thin Sakata wonton ramen', '満月 本店 酒田')
      ],
      dinner: [cmObj('Hijiori Onsen Ryokan Kaiseki', '', 'half-board sansai mountain dinner', '肘折温泉 丸屋旅館')]
    },
    niigata: {
      lunch: [
        cmObj('Komatsu Maguro Specialty Shop', '', 'Sakata port tuna bowls', '小松鮪専門店 酒田'),
        cmObj('Kaisen Donya Tobishima', '', 'portside boat-catch sashimi', '海鮮どんや とびしま 酒田'),
        cmObj('Midori Shokudo Tsuruoka', '', 'Shonai festival local diner', 'みどり食堂 鶴岡')
      ],
      dinner: [
        cmObj('Bandai Soba (Bus Center Curry)', '', 'yellow nostalgic standing curry', '万代そば 新潟'),
        cmObj('Kaitenzushi Benkei Bandai City', '', 'Sado-catch conveyor sushi', '弁慶 万代シテイ店')
      ]
    },
    ryotsu: { lunch: [cmObj('Benkei Sado Honten', '', 'local Sado catch sushi', '廻転寿司 弁慶 佐渡本店'), cmObj('Nagahamaso Sado', '', 'seafood teishoku', '魚道場 長浜荘 佐渡')], dinner: [cmObj('Aikawa Local Seafood Izakaya', '', 'Sado buri-katsudon near Kyomachi', '相川 居酒屋 佐渡')] },
    aikawa: { lunch: [cmObj('Benkei Sado Honten', '', 'Sado island sushi', '廻転寿司 弁慶 佐渡本店'), cmObj('Nagahamaso Sado', '', 'fisherman port set meal', '魚道場 長浜荘 佐渡')], dinner: [cmObj('Hotel Mancho / Aikawa Izakaya', '', 'Sado amberjack cutlet & local sake', 'ホテル万長 相川')] },
    sado: { lunch: [cmObj('Benkei Sado Honten', '', 'Sado sushi', '廻転寿司 弁慶 佐渡本店')], dinner: [cmObj('Sado Coastal Seafood Teishoku', '', 'fresh island catch', '佐渡 海鮮定食')] },
    ogi: { lunch: [cmObj('Shimafumi Bakery & Cafe', '', 'cliffside ocean wood-fired bread', 'しまふうみ 佐渡'), cmObj('Ajisai Sawata', '', 'Sado buri-katsudon', '味彩 佐渡')], dinner: [cmObj('Ogi Port Seafood / Izakaya', '', 'squid & crab by Ogi Wharf', '小木港 居酒屋 佐渡')] },
    minakami: { lunch: [cmObj('Gunchan Naoetsu', '', 'steps from ferry terminal', '軍ちゃん 直江津店'), cmObj('Nadai Kisoba Yujiya', '', 'Tokamachi Hegisoba', '由屋 十日町'), cmObj('Kojimaya Sohonten', '', 'seaweed-bound Hegisoba', '小嶋屋総本店 十日町')], dinner: [cmObj('Numata Tonkatsu Kaido (Tomita)', '', 'local Joshu pork katsu', 'とんかつトミタ 沼田')] },
    karuizawa: { lunch: [cmObj('Kawakami-an Honten (Kyu-Karuizawa)', '', '', '川上庵 本店 軽井沢'), cmObj('Trattoria Primo', '', '', 'プリモ 軽井沢'), cmObj('Oginoya Yokokawa', '', 'Toge no Kamameshi pot bento', 'おぎのや 横川店')], dinner: [cmObj('Sawamura Bakery & Restaurant', '', '', '沢村 旧軽井沢'), cmObj('Sonmin Shokudo', '', 'Hoshino area dining', '村民食堂 軽井沢')] },
    kofu: { lunch: [cmObj('Nakamura Farm (Kiyosato)', '', 'Kai-jidori oyakodon', '中村農場 北杜市'), cmObj('Moegi-no-Mura ROCK', '', 'signature highland beef curry', '萌木の村 ROCK'), cmObj('Seisen-ryo Jersey Hut', '', 'soft-serve & burger', '清泉寮')], dinner: [cmObj('Okuto Honten Kofu Ekimae', '', 'Kofu Torimotsuni', '奥藤本店 甲府駅前'), cmObj('Kosaku Kofu Ekimae', '', 'pumpkin Hoto noodle pot', '小作 甲府駅前店'), cmObj('Chiyoda Kofu', '', 'cold Ozara udon', 'ちよだ 甲府')] },
    's2-fujinomiya': { lunch: [cmObj('Okuto / Kosaku Kofu (early) or Mumesan', '', 'Fujinomiya yakisoba', 'むめさん 富士宮')], dinner: [cmObj('Mumesan / Omiya Yokocho', '', 'Fujinomiya yakisoba', 'お宮横丁 富士宮')] },
    's2-kawaguchiko': { lunch: [cmObj('Fujisan Station Hotel / Park Cafes', '', 'Fuji-Q park & Yoshida udon', '吉田うどん 富士吉田')], dinner: [cmObj('Hoto Fudo (Kawaguchiko)', '', 'signature iron-pot hoto', 'ほうとう不動 河口湖')] },
    kawaguchiko: { lunch: [cmObj('Yoshida Udon / Fuji-Q Cafes', '', 'firm hand-cut Yoshida udon', '吉田うどん')], dinner: [cmObj('Hoto Fudo', '', 'iron-pot hoto', 'ほうとう不動')] },
    's2-hamamatsu': { lunch: [cmObj('Ishimatsu Gyoza Honten', '', 'pan-fried circular gyoza', '石松餃子 本店 浜松'), cmObj('Unagi Maruhama', '', 'Lake Hamana eel by station', 'うなぎ丸浜 浜松')], dinner: [cmObj('Unagi Kantaro / Fukumitsu Gyoza', '', 'crispy Hamamatsu gyoza', '福みつ 浜松')] },
    's2-shimoda': { lunch: [cmObj('Dogashima Seaside Seafood', '', 'West Izu sashimi bowls', '堂ヶ島 海鮮')], dinner: [cmObj('Shimoda Hanamisaki Half-Board', '', 'included hotel dinner & breakfast', '下田伊東園ホテルはな岬')] },
    yaizu: { lunch: [cmObj('Kogawako Uogashi Shokudo', '', 'katsuo & tuna market canteen', '小川港魚河岸食堂 焼津'), cmObj('Shizuoka Oden Ogawa', '', 'black-broth oden', 'おがわ 静岡おでん')], dinner: [cmObj('Umibozu Honten (Shizuoka/Yaizu)', '', 'local oden & grilled bonito', '海ぼうず 静岡'), cmObj('Maguro Chaya', '', '', 'まぐろ茶屋 焼津')] },
    numazu: { lunch: [cmObj('Senzu Oigawa Mountain Soba', '', 'tea & soba by Senzu Station', '千頭駅 そば'), cmObj('KADODE OOIGAWA Green Tea Bar', '', '', 'KADODE OOIGAWA')], dinner: [cmObj('Numazu Fish Port Uogashi-zushi', '', 'fresh Suruga Bay sushi', '魚河岸鮨 沼津')] },
    'ito-base': { lunch: [cmObj('Unagi Sakuraya (Mishima)', '', 'charcoal unagi', 'うなぎ 桜家 三島'), cmObj('Unagi Suminobo', '', 'Mt. Fuji spring-water eel', 'すみの坊 三島')], dinner: [cmObj('Rakumiya Marugen (Ito)', '', 'Ito station uzuwa & kinmedai', 'まるげん 伊東'), cmObj('Marutaka Ito', '', 'raw golden eye snapper (kinmedai) from Ito', 'まるたか 伊東')] },
    ito: { lunch: [cmObj('Marutaka Ito', '', 'local sea bream and uzuwa, the local soda bonito', 'まるたか 伊東')], dinner: [cmObj('Hatoya Hotel Kaiseki Dinner', '', 'half-board retro Showa dinner', 'ハトヤホテル 伊東')] },
    shimoda: { lunch: [cmObj('Shimoda Port Kinmedai Teishoku', '', 'braised splendid alfonsino', '下田 金目鯛')], dinner: [cmObj('Shimoda Station Izakaya', '', 'grilled local catch', '下田駅 居酒屋')] },
    hamamatsu: { lunch: [cmObj('Ishimatsu Gyoza', '', 'circular cabbage gyoza', '石松餃子 浜松'), cmObj('Unagi Maruhama', '', 'Hamana eel', 'うなぎ丸浜 浜松')], dinner: [cmObj('Fukumitsu Gyoza', '', 'crispy Hamamatsu gyoza', '福みつ 浜松')] },
    chichibu: { lunch: [cmObj('Chichibu Waraji Katsudon (Yasudaya)', '', 'twin pork cutlets', '安田屋 秩父')], dinner: [cmObj('Matsuri-no-Yu Food Court', '', 'miso potato & butadon by Seibu station', '祭の湯 秩父')] },
    tomioka: { lunch: [cmObj('Tomioka Silk Soba', '', 'local mulberry & silk soba', '富岡 そば')], dinner: [cmObj('Takasaki Pasta (Shango)', '', 'Gunma style pasta', 'シャンゴ 高崎')] },
    nagasaki: { lunch: [cmObj('Kouzanrou Shinkan', '', 'Nagasaki Champon', '江山楼 新館 長崎'), cmObj('Shikairou', '', 'birthplace of Champon & Sara Udon', '四海樓 長崎')], dinner: [cmObj('Tsuruchan Honten', '', 'oldest Turkish Rice parlor in Kyushu', 'ツル茶ん 長崎'), cmObj('Shikairou', '', 'birthplace of Champon & Sara Udon', '四海樓 長崎')] },
    kumamoto: { lunch: [cmObj('Katsuretsutei Honten', '', 'black-pork tonkatsu', '勝烈亭 新市街本店 熊本'), cmObj('Imakin Shokudo (if Aso)', '', 'Akaushi beef bowl', 'いまきん食堂 阿蘇')], dinner: [cmObj('Kokutei Honten', '', 'Kumamoto garlic ramen', '黒亭 本店 熊本'), cmObj('Keika Ramen Honten', '', 'Tairoumen pork-rib ramen', '桂花ラーメン 本店 熊本')] },
    kagoshima: { lunch: [cmObj('Tonkatsu Kawakyu', '', 'thick Kurobuta cutlet', '川久 鹿児島'), cmObj('Tenmonkan Mujyaki', '', 'Shirokuma shaved ice dessert', 'むじゃき 天文館')], dinner: [cmObj('Zabon Ramen Chuo', '', 'light tonkotsu charred cabbage ramen', 'ざぼんラーメン 鹿児島'), cmObj('Kurokatsutei Chuo Honten', '', 'station-side Kurobuta katsu', '黒かつ亭 鹿児島中央')] },
    miyazaki: { lunch: [cmObj('Aji no Ogura Honten', '', 'inventor of Miyazaki Chicken Nanban', '味のおぐら 本店 宮崎')], dinner: [cmObj('Maruman Yakitori Honten', '', 'charcoal momoyaki jidori', '丸万焼鳥 本店 宮崎'), cmObj('Gunkei Kakushigura', '', 'jidori charcoal tataki', 'ぐんけい 宮崎')] },
    '2027-06-03': { lunch: [cmObj('Unagi Sakuraya (Mishima)', '', 'charcoal unagi', 'うなぎ 桜家 三島'), cmObj('Unagi Suminobo', '', 'Fuji spring-water unagi', 'すみの坊 三島')], dinner: [cmObj('Rakumiya Marugen Ito', '', 'Ito local kinmedai & uzuwa', 'まるげん 伊東'), cmObj('Marutaka Ito', '', 'sashimi teishoku', 'まるたか 伊東')] },
    '2027-06-12': { lunch: [cmObj('Udon Maruka Jinbocho', '', 'Sanuki udon', 'うどん 丸香 神保町'), cmObj('Ootoya Etchujima', '', 'balanced teishoku near stay', '大戸屋 越中島')], dinner: [cmObj('Monzen Chaya (Fukagawa Meshi)', '', 'historic clam rice', '門前茶屋 門前仲町'), cmObj('Uosan Sakaba', '', 'Monzen-nakacho izakaya', '魚三酒場 富岡店')] },
    '2027-06-13': { lunch: [cmObj('Nezu Kamachiku', '', 'kura storehouse udon', '根津 釜竹'), cmObj('Himitsudo (Yanaka)', '', 'shaved ice made from natural ice', 'ひみつ堂 谷中'), cmObj('Kayaba Coffee', '', 'old coffee shop, known for its egg sandwiches', 'カヤバ珈琲 谷中')], dinner: [cmObj('Asakusa Unatetsu (Station Store)', '', 'charcoal hitsumabushi unagi', '浅草 うな鐵'), cmObj('Uosan Sakaba', '', 'Monzen-nakacho seafood', '魚三酒場 富岡店')] },
    '2027-06-14': { lunch: [cmObj('Monzen Chaya', '', 'Fukagawa clam rice', '門前茶屋 門前仲町'), cmObj('Biryani Osawa (or Tateishi motsuyaki)', '', '', 'ビリヤニ大澤')], dinner: [cmObj('Uosan Sakaba', '', 'Monzen-nakacho harbor izakaya', '魚三酒場 富岡店'), cmObj('Ootoya Etchujima', '', 'healthy teishoku dinner', '大戸屋 越中島')] },
    '2027-06-15': { lunch: [cmObj('Bondy Jinbocho Honten', '', 'European curry', 'ボンディ 神保町本店'), cmObj('Ethiopia Curry Honten', '', 'spiced chicken curry', 'エチオピア 神保町')], dinner: [cmObj('Biryani Osawa (1-15-12 Uchikanda)', '', 'mutton biryani (book 7d prior 00:00 JST)', 'ビリヤニ大澤 神田')] },
    '2027-06-16': { lunch: [cmObj('Udon Maruka Jinbocho', '', 'Sanuki udon', 'うどん 丸香 神保町'), cmObj('Koenji Ramen / Shotengai Diner', '', 'local Koenji lunch', '高円寺 ランチ')], dinner: [cmObj('Monzen Chaya / Ootoya Etchujima', '', 'relaxed farewell dinner near stay', '門前仲町 夕食')] },
    '2027-06-17': { lunch: [cmObj('Kawatoyo at Narita Airport', '', 'Eel on rice. Terminal 1, floor 4, before security. 8:00 to last order 20:30.', '川豊 成田空港店', 'https://www.narita-airport.jp/ja/shop/shop-search/t1nc4f_kwty/'), cmObj('Matsudo Tomita Mentan', '', 'Thick dipping noodles. Terminal 1, floor 4, before security. 8:00 to last order 20:30.', '松戸富田麺旦 成田空港', 'https://www.narita-airport.jp/ja/shop/shop-search/t1nc4f_tomita/')], dinner: [cmObj('In-flight / Singapore Changi Arrival', '', 'ZIPAIR ZG053 dep 16:55 JST', '')] },
    tokyo: { lunch: [cmObj('Bondy Jinbocho / Udon Maruka', '', '', '神保町 ランチ')], dinner: [cmObj('Monzen Chaya / Ootoya Etchujima', '', 'local Fukagawa dinner', '門前仲町 夕食')] }
  };
  function daySaveTip(x, stay, places, isCarDay, sched) {
    var D = x.date;
    if (D === '2027-05-18') return 'Save yen: eat at Narita T1 4F landside before car pickup (around \u00a51,200 to \u00a52,200) and load an ETC card for expressway discounts.';
    if (D === '2027-05-31') return 'Save yen: JZ takes the direct Kofu to Shinjuku highway bus (\u00a52,300 online) instead of backtracking by car or JR express.';
    if (D === '2027-06-03') return 'Save yen: fuel and tolls after the Ito drop belong to YR\'s solo Narita return, not your trip split.';
    if (D > '2027-06-03' && !isCarDay) return 'Save yen: ride local trains and walk with IC card fare instead of taxis or passes on short urban hops.';
    if (stay && stay.halfBoard) return 'Save yen: dinner and breakfast are bundled in tonight\'s half-board rate, trimming out-of-pocket meal spend.';
    var freeLots = (places || []).filter(function (id) { var p = P[id]; return p && p.parkingLot && p.parkingLot.proof && p.parkingLot.free; });
    if (isCarDay && freeLots.length) return 'Save yen: ' + freeLots.length + ' stop' + (freeLots.length === 1 ? ' has' : 's have') + ' a free car park that a cited page confirms.';
    if (stay && /toyoko inn/i.test(stay.name || '')) return 'Save yen: free Toyoko Inn breakfast before check-out saves around \u00a5800 to \u00a51,200 per person.';
    return 'Save yen: pick roadside station markets or casual teishoku spots (~¥1,100 to ¥1,500) to balance special beef or seafood meals.';
  }
  function daySheetRow(kind, time, qualifier, name, sub, extra, number, rowKey, attrs) {
    return '<li class="ds-row ds-' + kind + '"' + (rowKey ? ' data-rowkey="' + esc(rowKey) + '"' : '') + (attrs ? ' ' + attrs : '') + '><span class="ds-time">' + (time ? esc(time) + (qualifier ? '<small>' + qualifier.replace('check-in', '<span class="nb">check-in</span>') + '</small>' : '') : '') + '</span><div class="ds-body"' + (number ? ' data-n="' + number + '"' : '') + '><div class="ds-name">' + name + '</div>' + (sub ? '<div class="ds-sub">' + sub + '</div>' : '') + (extra || '') + '</div></li>';
  }
  function daySheetStep(s) {
    var k = tmKind(s.mode), time = /^\d{1,2}:\d\d$/.test(s.dep || '') ? s.dep : '';
    var walk = k === 'walk', name = walk ? 'Walk ' + (s.walkMin ? esc(s.walkMin) + ' min, ' : '') + esc(s.from || '') + (s.to ? ' to ' + esc(s.to) : '') : tmBadge(s.mode, s.service || null);
    if (s.from && s.to) name = '<span class="ds-hop-line"><span>' + name + '</span><a class="ds-directions" href="https://www.google.com/maps/dir/?api=1&origin=' + encodeURIComponent(s.from) + '&destination=' + encodeURIComponent(s.to) + '&travelmode=' + gmMode(k) + '" target="_blank" rel="noopener">Directions</a></span>';
    var sub = (walk ? '' : '<span class="ds-stations">' + esc(s.from || '') + (s.to ? ' to ' + esc(s.to) : '') + '</span>') + (s.dep && !time ? 'Runs ' + esc(s.dep) + '. ' : '') + (s.arr ? 'Arrive ' + esc(s.arr) + '. ' : '') + (s.platform ? 'Platform ' + esc(s.platform) + '. ' : '') + (s.depPlatform ? 'Leave from platform ' + esc(s.depPlatform) + '. ' : '') + (s.arrPlatform ? 'Arrive at platform ' + esc(s.arrPlatform) + '. ' : '') + (s.note && !(walk && /walk between the two stations/i.test(s.note)) ? esc(s.note) : '');
    var more = (s.frequent ? '<p>Trains run ' + esc(s.frequent) + '.</p>' : '') + (s.operator || s.startsHere ? '<p class="ds-service-meta">' + (s.operator ? esc(s.operator) + '.' : '') + (s.startsHere ? (s.operator ? ' ' : '') + 'The train starts at this station.' : '') + '</p>' : '') + (s.fareYen ? '<p>Fare: ' + N.yen(s.fareYen) + (s['class'] ? ', ' + esc(s['class']) : '') + '</p>' : '') + (s.reserve ? '<p>Book: ' + esc(s.reserve) + '</p>' : '') + (s.pay ? '<p>Pay: ' + esc(s.pay) + '</p>' : '') + (s.book && N.SRC[s.book] ? '<a class="ds-book-link" href="' + ea(N.SRC[s.book].url) + '" target="_blank" rel="noopener">' + esc(s.bookLabel || N.SRC[s.book].title) + '</a>' : '');
    return daySheetRow('hop ' + k, time, '', name, sub, more);
  }
  function hopKm(h) { if (h.k !== 'car') return 0; var g = geoOf(h.a, h.b, 'car'); return g && g.km != null ? g.km : h.a && h.b && h.a.lat != null && h.b.lat != null ? N.km(h.a.lat, h.a.lng, h.b.lat, h.b.lng) * 1.32 : 0; }
  /* A sign shows one place twice, in Japanese and in Latin letters, so both have to name the same place. */
  var SIGN_EN = { juniko: 'Juniko', oirase: 'Oirase', yunohama: 'Yunohama Onsen', nyuto: 'Nyuto Onsen' };
  function townOf(b) { return { ja: String(jaName(b) || '').split(/[\u30fb\u3001\uff08(]/)[0], en: SIGN_EN[b] || N.name(b).replace(/\s*\(.*$/, '').split(/,| and | or /)[0].replace(/ (City|town|canals|peninsula)$/, '') }; }
  /* Car days open with Japan's direction and distance sign (106-A): the first stop, one on the way and tonight's town,
     with whole kilometres along the road from where the day starts. */
  function roadSign(dp, night) {
    var km = 0, L = [];
    ((dp && dp.hops) || []).forEach(function (h) { var d = hopKm(h); if (!d) return; km += d; var p = h.b.id && P[h.b.id], t = h.b.block ? townOf(h.b.block) : { ja: String((p && p.ja) || '').split(/[\u30fb\uff08(]/)[0], en: String(p ? p.name : h.b.name).replace(/\s*\(.*$/, '').split(/,| and /)[0] }; L.push({ t: t, km: km }); });
    if (L.length && night) L[L.length - 1].t = night.block === 'juniko' ? { ja: '深浦', en: 'Fukaura' } : townOf(night.block);
    L = L.filter(function (q, i) { return Math.round(q.km) > 0 && !(L[i + 1] && Math.round(L[i + 1].km) === Math.round(q.km)); });
    if (!L.length) return '';
    if (L.length > 3) { var mid = L.slice(1, -1).sort(function (a, b) { return Math.abs(a.km - km / 2) - Math.abs(b.km - km / 2); })[0]; L = [L[0], mid, L[L.length - 1]]; }
    return '<div class="sgn"><span class="sgn-a" aria-hidden="true"></span><ol aria-label="Kilometres by car from the start of the day">' + L.map(function (q) { return '<li><span>' + (q.t.ja ? '<b lang="ja"' + (q.t.ja.length > 9 ? ' class="l"' : '') + '>' + esc(q.t.ja) + '</b>' : '') + '<i>' + esc(q.t.en) + '</i></span><span class="sgn-k">' + Math.round(q.km) + '<small>km</small></span></li>'; }).join('') + '</ol></div>';
  }
  /* The shared loop on one sign: the northern turn, where JZ leaves and where YR drops Ben. Kilometres are the days added up. */
  function tripSign() {
    var km = 0, L = []; driveDays().forEach(function (d) { km += d.km; var x = route.days[d.i], b = x && x.night && x.night.block; if (b) L.push({ b: b, km: km, date: d.date, lat: (basePt(b) || {}).lat || 0 }); });
    if (!L.length) return '';
    var top = L.slice().sort(function (a, b) { return b.lat - a.lat; })[0], pick = L.filter(function (q, i) { return q === top || q.date === '2027-05-30' || i === L.length - 1; });
    return '<div class="sgn"><span class="sgn-a" aria-hidden="true"></span><ol aria-label="Kilometres by car from Narita">' + pick.map(function (q) { var t = townOf(q.b); return '<li><span><b lang="ja">' + esc(t.ja) + '</b><i>' + esc(t.en) + ', ' + N.fmt(q.date) + '</i></span><span class="sgn-k">' + Math.round(q.km).toLocaleString('en-US') + '<small>km</small></span></li>'; }).join('') + '</ol></div>';
  }
  /* Other days get a station name board: tonight's town, with the town before and the town after under the line. */
  function stationBoard(x) {
    var at = x.night && x.night.block, air = { ja: '\u6210\u7530\u7a7a\u6e2f', en: 'Narita Airport' }, near = function (step) { for (var i = x.i + step; i >= 0 && i < route.days.length; i += step) { var b = route.days[i].night && route.days[i].night.block; if (b && b !== at) return townOf(b).en; } return step < 0 ? 'Singapore' : at ? air.en : 'Singapore'; }, t = at ? townOf(at) : air;
    return '<div class="sta" style="--lc:' + esc(at ? colour(at) : '#0066B3') + '"><b lang="ja">' + esc(t.ja) + '</b><i>' + esc(t.en) + '</i><div class="sta-b"><span><span class="vh">Before: </span>\u2039 ' + esc(near(-1)) + '</span><span><span class="vh">After: </span>' + esc(near(1)) + ' \u203a</span></div></div>';
  }
  function daySheet(x, bk) {
    var D = x.date, plan = x.plan || {}, places = x.places || [], t = x.transfer, prev = route.days[x.i - 1];
    var stay = x.night ? N.stayOf(x.night.block, state) : null, prior = prev && prev.night ? N.stayOf(prev.night.block, state) : null;
    var r = dayRoute(x), dp = r.dp, phid = dayPhotoId(places, plan), ph = phid && R.photos[phid];
    var done = state.done && state.done[D], nextDay = route.days[x.i + 1], opts = optStops(x), st0 = stagesOn(D), watch = [];
    var tag = function (word, body) { watch.push('<p><span class="ds-tag ds-tag-' + word.toLowerCase() + '">' + word + '</span><span>' + body + '</span></p>'); };
    var stepList = t && t.leg ? t.leg.steps : [], seenLeg = t && t.leg && t.leg.id;
    var sched = buildDaySchedule(x, plan, places, stepList, prior, stay, dp, opts);
    var meals = { priorMeals: prior ? stayMeals(prior, prior.place && P[prior.place]) : null, stayMeals: stay ? stayMeals(stay, stay.place && P[stay.place]) : null };
    var otherLegs = (x.legs || []).filter(function (l) { return l.id !== seenLeg; });
    if (t && t.missing) tag('Check', 'No transfer data for ' + esc(t.label) + '. This pairing is not part of a researched route. Check the stage choices.');
    stepList.forEach(function (s) { if (s.note && /check.in|due back|counter cutoff/i.test(s.note)) { var ci = s.note.match(/check.in by (\d{1,2}:\d\d)/i); tag('Time', ci ? 'Ferry check-in closes ' + ci[1] : esc(s.note)); } });
    var fnId = Object.keys(M.ferryNext || {}).filter(function (id) { return places.indexOf(id) >= 0; })[0];
    if (sched.ferryCheckInMin && fnId) {
      var fn = M.ferryNext[fnId];
      tag('Time', '<b>' + (sched.mode.queueId ? 'Be in the car queue by ' : 'Check the car in by ') + fmtClock(sched.ferryCheckInMin) + ' for the ' + fn.dep + ' ferry.</b>' + (' If you miss it, the next one leaves at ' + fn.next + ' and lands at ' + fn.arr + '. Port: <a href="tel:' + fn.tel + '">' + fn.tel + '</a>. <a href="' + ea(fn.url) + '" target="_blank" rel="noopener">2027 timetable</a>'));
    }
    roadLines(x, sched).filter(fillUp).forEach(function (l) { tag('Fuel', esc(l[1]) + ' <a href="' + ea(l[2]) + '" target="_blank" rel="noopener">Source</a>'); });
    if (x.type === 'flight') tag('Time', '<b>Target arrival 14:00 to 14:15.</b> Counter cutoff 15:55. Backup: Skyliner from Ueno or the limousine bus.');
    if (x.editStale) tag('Check', '<b>Your edit for this date was made for another route</b> (' + esc((String(x.editStale.ctx || '').split(':')[1] || '').split(',').map(N.name).join(', ')) + '), so the planner\'s plan shows here. Your picks are kept as unassigned. <button class="btn small" data-act="ed-discard" data-d="' + D + '">Discard the old edit</button>');
    (x.closures || []).forEach(function (c) { tag('Closed', '<b>Closed that day:</b> ' + esc(c.text) + (c.id === 'kosaka-rail-park' ? ' Fix: Stage 6 draft gives Odate three nights so the railbike falls on Thursday.' : '')); });
    (x.events || []).forEach(function (e) { tag('Event', '<b>' + esc(e.ev.title) + '.</b> ' + esc(e.ev.note) + ' ' + (places.indexOf(e.ev.place) >= 0 ? 'It is on the plan for this day.' : e.here ? 'You are nearby.' : 'You are in ' + esc(N.name(e.base)) + ' that day. ' + esc(e.ev.fix)) + '<span class="ds-watch-status">' + st(e.ev.status) + '</span>'); });
    (x.cal || []).forEach(function (k) { tag('Holiday', k.full ? '<b>' + esc(k.c.title) + '.</b> ' + esc(k.c.body) + '<span class="ds-watch-status">' + st(k.c.status) + '</span>' : esc(k.c.short) + ' <a href="#/itinerary/days" data-act="jump" data-d="hol">More</a>'); });
    (bk || []).filter(function (b) { return b.date === D && b.id !== 'car'; }).forEach(function (b) { tag('Book', '<b>Booking action:</b> ' + esc(b.title) + '. ' + esc(b.when)); });
    (bk || []).filter(function (b) { return (b.id === 'car' && x.type === 'arrival') || (b.id === 'tatakokan' && places.indexOf('sado-tatakokan') >= 0) || (b.id === 'fujiq' && places.indexOf('fujiq-highland') >= 0) || (b.id.indexOf('ferry:') === 0 && (b.title.indexOf(N.fmt(D)) >= 0 || b.id === 'ferry:ogi' && D === '2027-05-22')); }).forEach(function (b) { tag(b.id === 'car' ? 'Time' : 'Book', '<b>' + esc(b.title) + '.</b> ' + esc(b.when)); });
    if (plan.warn && (plan.warn.left || []).length) {
      var wl = plan.warn.left.filter(function (id) { return P[id]; }), wa = (plan.warn.adds || []).filter(function (id) { return P[id]; }), ew = String(plan.warn.early || '8:00').replace(/^0/, '');
      var names = function (ids) { var z = ids.map(function (id) { return esc(P[id].name.replace(/\s*\(.*$/, '')); }); return z.length > 1 ? z.slice(0, -1).join(', ') + ' and ' + z[z.length - 1] : z.join(''); };
      var allIn = wa.length === wl.length && wa.every(function (id) { return wl.indexOf(id) >= 0; });
      tag('Check', '<b>Starting at 9:00 leaves out ' + names(wl) + '.</b> ' + (wa.length ? allIn ? 'Leave at ' + ew + ' to fit ' + (wl.length > 1 ? 'them' : 'it') + ' in.' : 'Leave at ' + ew + ' to add ' + names(wa) + '.' : wl.length > 1 ? 'They are optional stops below.' : 'It is an optional stop below.') + (plan.alt ? ' The early version is under Decisions.' : ''));
    }
    var vb = plan.isAlt ? plan.base : (plan.alt ? plan : null), decisions = '';
    if (vb && vb.alt) {
      var on = !!plan.isAlt, ver = function (v, active, id, other) { var ferry = String(v.title || '').match(/\d{1,2}:\d\d ferry/), start = v.startAt || '', label = ferry ? ferry[0] : start ? v.label || v.title : v.title, added = (v.places || []).filter(function (p) { return (other.places || []).indexOf(p) < 0; }), sub = (active ? 'In the plan' : 'Other version') + (start ? ', leave ' + start : '') + (added.length ? ', adds ' + added.length + ' stop' + (added.length === 1 ? '' : 's') : ''); return '<button class="ds-version' + (active ? ' on' : '') + '" data-act="pin" data-d="' + D + '" data-t="' + esc(id || '') + '" aria-pressed="' + active + '"><b>' + esc(label) + '</b><small>' + esc(sub) + '</small></button>'; };
      decisions += '<h4>Pick this day\'s version</h4><div class="ds-versions">' + ver(vb, !on, vb.id, vb.alt) + ver(vb.alt, on, vb.alt.id, vb) + '</div>';
      var gives = (plan.isAlt ? plan.gives : plan.version && plan.version.gives) || [];
      decisions += '<p class="small muted">' + (gives.length ? 'This version gives up: ' + gives.map(esc).join(', ') + '.' : 'This version leaves nothing out.') + '</p>';
    }
    if (st0.length) decisions += st0.map(function (s) { var c = N.chosen(state, s.id); return '<div class="ds-choice">Stage ' + s.n + ' route: <b>' + esc(c.opt.label) + '</b>' + (isF() ? '' : '<details><summary class="btn small">Change route</summary>' + chooseHtml([s]) + '</details>') + '</div>'; }).join('');
    var from = prior ? prior.name : x.type === 'arrival' ? M.trip.out.to : (t && t.key ? N.name(t.key.split('>')[0]) : 'Start');
    var to = stay ? stay.name : x.type === 'flight' ? M.trip.ret.to : isF() && D === '2027-06-03' && yrAway() ? 'YR: a room near Narita, ' + (yrNaritaRoom().done ? 'booked' : 'not booked yet') : 'No bed';
    var liveKm = sched.isCarDay ? (dp ? dp.hops.reduce(function (sum, h) { return sum + hopKm(h); }, 0) : (x.driveKm || 0)) : 0;
    var NOWTAG = '<!--now-->', journey = from === to ? 'Day out from <b>' + esc(from) + '</b>' : '<b>' + esc(from) + '</b> to <b>' + esc(to) + '</b>';
    var photoBox = '<div class="ds-photo' + (ph ? '' : ' nophoto') + '" data-swipe>' + (ph ? pimg(ph, { big: true, sizes: '(min-width: 900px) 900px, 100vw', eager: D === curDay }) : '') + (done ? '<span class="ds-planned">Planned</span>' : '') + (ph ? '<small class="ds-cr">Photo: <a href="' + ea(ph.page) + '" target="_blank" rel="noopener">' + esc(ph.author + ', ' + ph.license) + '</a></small>' : '') + '</div>' +
      '', header = '<header class="ds-head"><p class="ds-date">' + esc(N.fmt(D)) + '</p><h3>' + esc(plan.short || plan.title || x.title) + '</h3></header>', top = '<div class="ds-scene">' + photoBox + (sched.isCarDay && roadSign(dp, x.night) || stationBoard(x)) + '</div><div class="ds-side"><div class="ds-trip">' + (stay ? NOWTAG : '<p>' + journey + '</p>') + '<div class="ds-chips">' + (liveKm > 0 ? '<span>' + Math.round(liveKm) + ' km drive</span>' : '') + (t && t.min ? '<span>Travel about ' + hm(t.min).trim() + '</span>' : '') + (t && !t.missing && !(tmKind(t.mode) === 'car' && !t.yen) ? '<span>' + tCost(t) + ' ' + (t.yen == null ? '' : t.firm ? st(t.status) : '<span class="st st-judgement">Planning estimate</span>') + '</span>' : '') + (plan.pace ? '<span>Pace: ' + esc(plan.pace) + '</span>' : '') + (plan.walk ? '<span>Walk ' + esc(plan.walk) + ', estimated</span>' : '') + '</div></div>';
    var routeMarkup = routeHtml(x), mapAt = routeMarkup.indexOf('<div class="map rmap"'), mapHtml = mapAt >= 0 ? routeMarkup.slice(mapAt) : '';
    var links = chainLinks(r), walks = (sched.isCarDay && links && D !== '2027-06-02') ? [] : walkRoutes(places, r), walkLinks = walks.map(function (q, i) { return '<div class="ds-drive-item"><a class="btn jbtn ext" href="' + ea(q.url) + '" target="_blank" rel="noopener">' + (walks.length === 1 ? 'Walk in Google Maps' : 'Walk, part ' + (i + 1)) + '</a><small>' + esc(q.from) + ' to ' + esc(q.to) + '</small></div>'; }).join(''), mapN = ((links || '') + walkLinks).split('ds-drive-item').length - 1, tools = '<div class="ds-tools">' + (mapN ? '<details class="ds-links" data-optkey="links:' + D + '"><summary class="btn">Directions</summary><div class="ds-links-in">' + (links || '') + (walkLinks ? '<div class="ds-drive-buttons ds-walk-buttons">' + walkLinks + '</div>' : '') + '<p class="small muted">Opens best in the Google Maps app, which takes up to 9 stops. Trains, buses and ferries have their own Directions links in the timeline.</p></div></details>' : '') + (mapHtml ? '<button class="btn ds-showmap" data-act="show-map" data-d="' + D + '" aria-expanded="false" aria-controls="ds-' + D + '-map">Map</button>' : '') + '<button class="btn" data-rd="send" data-d="' + D + '">Share day</button>' + (isF() || places.length < 2 ? '' : '<button class="btn" data-act="lighter" data-d="' + D + '" aria-label="Make this day lighter">Easier day</button>') + '</div>';
    var optShown = {}, optionalAt = function (n) { optShown[n] = 1; return (gapOn(n) ? FD().gapRow(D, n) : '') + [false, true].map(function (low) { var group = opts.filter(function (o) { return !!o.low === low && o.after === n; }); if (!group.length) return ''; var id = places[n - 1], next = dp && dp.hops.filter(function (h) { return h.a.id === id; })[0], kind = next ? next.k : r.hops[n - 1] && r.hops[n - 1].k, where = kind === 'car' ? 'on this drive' : kind === 'walk' ? 'on this walk' : 'near here'; return '<li class="ds-options ds-options-' + esc(kind || 'near') + '"><span></span><details data-optkey="' + esc(D + ':' + n + ':' + (low ? 'low' : 'hi')) + '"><summary>' + group.length + (low ? ' low priority' : '') + ' optional stop' + (group.length === 1 ? '' : 's') + ' ' + where + '</summary><ul class="prows">' + optRows(group, x, 'see', null) + '</ul></details></li>'; }).join(''); };
    var pStayObj = stay && stay.place && P[stay.place] && P[stay.place].hotel;
    var rawToilet = stay ? (stay.toilet || (pStayObj && pStayObj.toilet) || '') : '';
    var toiletDisp = rawToilet === 'shared' ? 'Shared' : /^private$/i.test(rawToilet) ? 'Private' : rawToilet ? rawToilet : 'Not checked';
    var bedSub = stay ? (toiletDisp === 'Shared' ? 'Shared toilet' : toiletDisp === 'Private' ? 'Private toilet' : 'Check toilet') + ', ' + esc(N.stayLaundry(stay)).replace(/^no laundry$/i, 'no laundry') : '';
    var gapSeen = {}, gapOn = function (n) { if (gapSeen[n] || isF() || (x.type === 'arrival' && !n) || (x.type === 'flight' && n >= places.length) || (n === places.length && n && isBedStop(places[n - 1]))) return false; gapSeen[n] = 1; return true; };
    var isBedStop = function (id) { return !!(stay && !(x.custom && x.custom.length) && places.length && places[places.length - 1] === id && P[id] && stay.place === id && (P[id].hotel || (P[id].types || []).indexOf('stay') >= 0 || P[id].name === stay.name)); };
    var STOP_ST = [['', 'Unconfirmed'], ['confirmed', 'Confirmed'], ['maybe', 'Maybe'], ['skip', 'Skip']], STOP_LAB = { confirmed: 'Confirmed', maybe: 'Maybe', skip: 'Skip' };
    var stopKey = function (id) { return D + ':' + id; };
    var stopVal = function (id) { return (state.stopStatus && state.stopStatus[stopKey(id)]) || ''; };
    var stopCtrl = function (id, label) {
      var v = stopVal(id);
      if (isF()) return v ? '<span class="ds-st-badge ds-st-b-' + v + '">' + (v === 'confirmed' ? '\u2713 ' : '') + esc(STOP_LAB[v] || v) + '</span>' : '';
      return '<select class="ds-status ds-st-sel-' + (v || 'none') + '" data-bind="stop-status" data-d="' + esc(D) + '" data-id="' + esc(id) + '" data-k="st-' + esc(id) + '" aria-label="Route status for ' + esc(label) + '">' + STOP_ST.map(function (o) { return '<option value="' + o[0] + '"' + (v === o[0] ? ' selected' : '') + '>' + (o[0] === 'confirmed' ? '\u2713 ' : '') + o[1] + '</option>'; }).join('') + '</select>';
    };
    var stopCue = function (id) {
      var v = stopVal(id);
      if (lastSavedStop === stopKey(id)) return ' <span class="ds-saved-cue" role="status">\u2713 Saved</span>';
      if (v === 'confirmed') return ' <span class="ds-stored-tag">\u2713 Stored</span>';
      return '';
    };
    var startStr = fmtClock(sched.startMin);
    var leaveTimeCtrl = function (label) {
      if (isF()) return '';
      return '<div class="ds-leave-inline"><span class="ds-sl">' + esc(label) + '</span><button type="button" class="ds-tbtn" data-act="day-start-step" data-d="' + esc(D) + '" data-cur="' + sched.startMin + '" data-step="-15" data-k="lv-m-' + esc(D) + '" aria-label="Leave 15 minutes earlier">-15 min</button><input type="time" class="ds-start-in" data-bind="day-start" data-d="' + esc(D) + '" data-k="lv-in-' + esc(D) + '" value="' + esc(startStr) + '" step="900" aria-label="Leaving time for ' + esc(N.fmt(D)) + '"><button type="button" class="ds-tbtn" data-act="day-start-step" data-d="' + esc(D) + '" data-cur="' + sched.startMin + '" data-step="15" data-k="lv-p-' + esc(D) + '" aria-label="Leave 15 minutes later">+15 min</button>' + (sched.startIsCustom ? '<button type="button" class="ds-tbtn ds-treset" data-act="day-start-reset" data-d="' + esc(D) + '" data-k="lv-r-' + esc(D) + '">Reset</button>' : '') + '</div>';
    };
    var movableIds = places.filter(function (pid, pix) { return !(pid === 'narita-t1' && pix === 0 && x.type === 'arrival') && !isBedStop(pid); });
    var stop = function (id, n) {
      var p = P[id], sv = stopVal(id), sub = esc(p.town || '') + (isFood(id) ? ' \u00b7 food' : '');
      var bedStop = isBedStop(id);
      var isAirportAnchor = id === 'narita-t1' && x.type === 'arrival';
      if (bedStop) sub += (sub ? ' \u00b7 ' : '') + 'Tonight\'s stay' + (bedSub ? ', ' + bedSub : '');
      var itemMeta = sched.itemsById[id];
      var cat = itemMeta ? itemMeta.cat : placeCategory(id, p, bedStop, null);
      if (cat && !bedStop) sub = catCtrlHtml(id, cat, p.name) + ' ' + sub;
      var pk = itemMeta ? itemMeta.pk : parkingInfo(id, p, sched.isCarDay, bedStop);
      if (!(dp && dp.hops.some(function (h) { return h.k === 'walk' && h.b && h.b.id === id; }))) sub += ' ' + parkPillHtml(pk, false, p);
      if (bedStop) { var hmB = stayMeals(stay, p); if (hmB.stayBadge) sub += ' <span class="hm-pill ' + hmB.stayCls + '">' + esc(hmB.stayBadge) + '</span>'; }
      if (!isAirportAnchor) sub += stopCue(id);
      var st = sched.main.byId[id], as = sched.all.byId[id], wi = sched.whatIf[id];
      var clock = sched.confCount ? st : as, openLot = itemMeta && itemMeta.lotOpen;
      if (clock && clock.park > 0 && openLot != null && clock.arr - clock.park <= openLot) sub += '<div>The car park opens at ' + esc(fmtClock(openLot).replace(/^0/, '')) + '.</div>';
      var wins = itemMeta && itemMeta.hoursInfo && itemMeta.hoursInfo.windows;
      var breakText = wins && wins.length === 2 && wins[0][1] < wins[1][0] ? (id === 'ibusuki-saraku' ? 'Sand bath break ' : 'Midday break ') + fmtClock(wins[0][1]) + ' to ' + fmtClock(wins[1][0]) + '.' : '';
      if (breakText) sub += '<div>' + esc(breakText) + '</div>';
      var tmVal = plan.times && plan.times[id], tmQual = tmVal ? 'about' : '';
      var extraRow = '', rowCls = 'stop' + (sv ? ' ds-st-' + sv : '') + (cat && !bedStop ? ' ds-cat-' + cat.key : '');
      if (isAirportAnchor) {
        tmVal = startStr; tmQual = 'depart';
        extraRow = leaveTimeCtrl('Depart airport');
      } else if (bedStop && x.places && x.places[x.places.length - 1] === id) {
        var bedEst = sched.confCount === 0 && sched.activeCount > 0 ? sched.all.hotelEta : sched.main.hotelEta;
        tmVal = (sched.confCount === 0 && sched.activeCount > 0 ? '~' : '') + fmtClock(bedEst);
        tmQual = sched.confCount === 0 && sched.activeCount > 0 ? 'est. check-in' : 'check-in';
        if (bedEst > 1080) extraRow = '<div class="ds-trow"><span class="ds-tflag exempt">Check-in after 6pm OK</span></div>';
      } else if (sv === 'skip') {
        tmVal = 'Skip'; tmQual = '';
      } else if (sv === 'confirmed' && st) {
        tmVal = fmtClock(st.arr); tmQual = 'to ' + fmtClock(st.dep);
        if (st.over6pm) rowCls += ' ds-over7';
        if (st.closeStatus === 'closed' || st.closeStatus === 'last_entry' || st.closeStatus === 'mid_break') rowCls += ' ds-closed-hit';
        else if (st.closeStatus === 'past_close') rowCls += ' ds-close-over';
        var durHtml = isF() ? '<span class="ds-dur-ro">' + esc(fmtDur(st.dur)) + ' stay</span>' :
          '<span class="ds-dur-ctl"><button type="button" class="ds-dbtn" data-act="stop-dur" data-d="' + esc(D) + '" data-id="' + esc(id) + '" data-cur="' + st.dur + '" data-step="-15" data-k="dm-' + esc(id) + '" aria-label="Shorten stay at ' + esc(p.name) + ' by 15 minutes">-15 min</button><span>' + esc(fmtDur(st.dur)) + ' stay</span><button type="button" class="ds-dbtn" data-act="stop-dur" data-d="' + esc(D) + '" data-id="' + esc(id) + '" data-cur="' + st.dur + '" data-step="15" data-k="dp-' + esc(id) + '" aria-label="Extend stay at ' + esc(p.name) + ' by 15 minutes">+15 min</button></span>';
        var bufHtml = st.park > 0 ? '' : '';
        var hrsChip = !st.closeWarn && st.closeMin != null ? '<span class="ds-tbuf">Closes ' + esc(fmtClock(st.closeMin)) + '</span>' : '';
        var flagHtml = st.over6pm ? '<span class="ds-tflag over">Past 6:00 PM cutoff (ends ' + esc(fmtClock(st.dep)) + ')</span>' :
          (st.dep > 1080 && st.cls === 'dinner') ? '<span class="ds-tflag exempt">Dinner (after 6pm OK)</span>' :
          (st.dep > 1080 && st.cls === 'night') ? '<span class="ds-tflag exempt">Night activity (after 6pm OK)</span>' :
          (st.dep > 1080 && itemMeta && itemMeta.exemptAfterSix) ? '<span class="ds-tflag exempt">Open past 6pm</span>' : '';
        var closeHtml = st.closeWarn ? '<span class="ds-tflag ' + (st.closeStatus === 'early' ? 'warn' : 'over') + '">' + (st.closeStatus === 'early' ? esc(st.closeMsg) : 'Warning: ' + esc(st.closeMsg)) + '</span>' : '';
        extraRow = '<div class="ds-trow">' + durHtml + bufHtml + hrsChip + flagHtml + closeHtml + '</div>';
      } else if (wi) {
        if (sched.confCount === 0 && as) {
          rowCls += ' ds-est';
          tmVal = '~' + fmtClock(as.arr); tmQual = 'est.';
          var asBad = as.over6pm || (as.closeStatus && as.closeStatus !== 'early');
          var asTail = (as.closeStatus && as.closeStatus !== 'early')
            ? 'Warning: ' + esc(as.closeMsg) + (as.over6pm ? ' \u00b7 ends after 18:00' : '')
            : (as.over6pm ? 'ends after 18:00 (ends ' + esc(fmtClock(as.dep)) + ')' : (as.closeMin != null ? 'closes ' + esc(fmtClock(as.closeMin)) : ''));
          extraRow = '<div class="' + (asBad ? 'ds-whatif over' : 'ds-stay') + '"><b>' + esc(fmtDur(as.dur)) + ' here</b>, until ' + esc(fmtClock(as.dep)) + (asTail ? ' \u00b7 ' + asTail : '') + '</div>' + (plan.eat && plan.eat[id] ? '<div class="ds-eat">' + esc(plan.eat[id]) + '</div>' : '');
        } else {
          rowCls += ' ds-est';
          tmVal = 'maybe'; tmQual = '';
          var wiWarn = wi.over6pm || wi.closeBad;
          var wiTail = wi.closeBad ? 'Warning: ' + esc(wi.closeMsg) + (wi.over6pm ? ' \u00b7 ends after 18:00' : '') : (wi.over6pm ? 'moves the last stop to ' + esc(fmtClock(wi.overEnd)) + ' (ends after 18:00)' : 'adds +' + esc(fmtDur(wi.deltaMin)) + ', check-in ' + esc(fmtClock(wi.hotelEta)));
          extraRow = '<div class="ds-whatif' + (wiWarn ? ' over' : '') + '"><b>If confirmed:</b> ' + esc(fmtClock(wi.arr)) + ' to ' + esc(fmtClock(wi.dep)) + ' \u00b7 ' + wiTail + '</div>';
        }
      }
      if (x.type === 'flight' && id === 'narita-t1') extraRow = '<div class="ds-stay">Your flight leaves at ' + esc(M.trip.ret.dep.replace(/ [A-Z]+$/, '')) + '. The counter is open from 13:55 to 15:55.</div>';
      sub += FD().flag(D, id);
      var fdAct = isF() ? '' : FD().stopActs(x, id);
      var isAdded = !isF() && !fdAct && (x.added || []).indexOf(id) >= 0;
      var mvPos = movableIds.indexOf(id), canMove = !isF() && !isAirportAnchor && !bedStop && movableIds.length > 1 && mvPos >= 0;
      var moveCtrls = canMove
        ? '<span class="ds-mv-grp"><button type="button" class="ds-tbtn ds-mv" data-act="day-swap" data-d="' + esc(D) + '" data-id="' + esc(id) + '" data-dir="-1" aria-label="Move ' + esc(p.name) + ' earlier"' + (mvPos <= 0 ? ' disabled' : '') + '>&uarr;</button><button type="button" class="ds-tbtn ds-mv" data-act="day-swap" data-d="' + esc(D) + '" data-id="' + esc(id) + '" data-dir="1" aria-label="Move ' + esc(p.name) + ' later"' + (mvPos >= movableIds.length - 1 ? ' disabled' : '') + '>&darr;</button></span>'
        : '';
      var nmBtn = '<button data-act="place" data-id="' + esc(id) + '">' + esc(p.name) + '</button>';
      var acts = moveCtrls + (!isAirportAnchor && !bedStop ? stopCtrl(id, p.name) : '') + (isAdded ? '<button class="btn small ds-rm" data-act="v-unadd" data-d="' + D + '" data-id="' + esc(id) + '" aria-label="Remove ' + esc(p.name) + '">Remove</button>' : '');
      var nmHtml = acts ? '<span class="ds-stop-line">' + nmBtn + '<span class="ds-stop-acts">' + acts + '</span></span>' : nmBtn;
      var dragAttr = canMove ? 'draggable="true" data-drag-stop="1" data-d="' + esc(D) + '" data-id="' + esc(id) + '"' : '';
      return daySheetRow(rowCls, tmVal, tmQual, nmHtml, sub, extraRow + fdAct, n, 'stop:' + id, dragAttr);
    };
    var wbMin = 0;
    var hop = function (hp) {
      var g = geoOf(hp.a, hp.b, hp.k), km = g && g.km != null ? g.km : hp.km, min = g ? (hp.k === 'car' ? m5(g.min * 1.25) : g.min) : null;
      var amount = km == null ? '' : km < 1 ? Math.round(km * 1000) + ' m' : km.toFixed(1) + ' km';
      if (hp.k === 'car') { var tr = hopTravelMin(hp.a, hp.b, true, sched.mode, null); if (!min || tr.min > min) min = tr.min; }
      var name = (hp.k === 'car' ? 'Drive' : hp.k === 'walk' ? 'Walk' : TM[hp.k] ? TM[hp.k].w : 'Travel') + (amount ? ' ' + amount : '') + (min ? ', ' + (hp.k === 'car' ? 'allow ' : 'about ') + hm(min).trim() : '');
      var sub = '';
      if (hp.k === 'bus' && x.type === 'arrival') { name = 'Nico Nico shuttle, then walk to Toho Shrine'; }
      if (hp.k === 'car') {
        var toS = hp.b && hp.b.id && (sched.main.byId[hp.b.id] || sched.all.byId[hp.b.id]);
        var back = wbMin + parkingReturn(hp.a.id);
        if (back) sub = 'First walk back to the car, about ' + fmtDur(back) + '.';
        if (hp.b.id === sched.mode.queueId) sub += (sub ? ' ' : '') + 'Join the car queue by ' + fmtClock(sched.ferryCheckInMin) + '.';
        if (toS && toS.park > 0) sub += (sub ? ' ' : '') + 'Plus ' + toS.park + ' min to park and walk in.';
      }
      wbMin = sched.isCarDay && hp.k === 'walk' && hp.b.id !== 'narita-niconico' ? wbMin + hopTravelMin(hp.a, hp.b, true, sched.mode, null).min : 0;
      return daySheetRow('hop ' + hp.k, '', '', '<span class="ds-hop-line">' + esc(name) + '<a class="ds-directions" href="' + ea(dirUrl(hp.a, hp.b, gmMode(hp.k))) + '" target="_blank" rel="noopener">Directions</a></span>', esc(sub));
    };
    /* The lunch break the clock added, with the nearest places to eat that are open then. */
    var lunchRow = function (id, before) {
      var L = (sched.confCount ? sched.main : sched.all).lunch;
      if (!L || (before ? L.before !== id : L.before || L.after !== id)) return '';
      /* A meal stop you have not confirmed yet is still the plan for lunch. */
      var pend = pendMeal(places, sched); if (pend) return daySheetRow('lunch', '~' + fmtClock(L.at), 'est.', '<b>Lunch break</b>, ' + L.dur + ' min', 'Your lunch stop <button class="link-btn" data-act="place" data-id="' + esc(pend) + '">' + esc(P[pend].name.replace(/\s*\(.*$/, '')) + '</button> is still a maybe. Confirm it and this break goes away.');
      var fits = FD().lunchBreak(x);
      return daySheetRow('lunch', '~' + fmtClock(L.at), 'est.', '<b>' + (x.type === 'arrival' ? 'First meal after landing' : 'Lunch break') + '</b>, ' + L.dur + ' min', fits ? (fits.indexOf('ds-ideas') >= 0 ? '' : FD().pickLead(x, 'lunch')) : 'Your lunch is on the plan.', fits, null, 'slot:lunch');
    };
    var timedStep = function (s) { return /^\d{1,2}:\d\d$/.test(s.dep || ''); };
    var stepAt = function (s) { var dep = String(s.dep || '').match(/^(\d{1,2}):(\d\d)$/); if (dep && plan.times) { var at = +dep[1] * 60 + +dep[2], found = places.findIndex(function (id) { var v = String(plan.times[id] || '').match(/^(\d{1,2}):(\d\d)$/); return v && +v[1] * 60 + +v[2] >= at; }); if (found >= 0) return found; } return 0; };
    var byStop = {}, usedSteps = {}, omittedSteps = [];
    stepList.concat(otherLegs.reduce(function (a, l) { return a.concat(l.steps || []); }, [])).forEach(function (s) { var key = [s.dep, s.from, s.to].join('|'); if (usedSteps[key]) return; usedSteps[key] = 1; if ((plan.timed || {})['ito-komuroyama-misora'] && /Hatoya/.test(s.to || '') || D === '2027-06-12' && !s.dep && tmKind(s.mode) === 'plane' && s.note === (t && t.estNote)) return; if (D === '2027-06-05' && tmKind(s.mode) === 'walk' && /Hakkoda Maru|Wa Rasse/i.test((s.from || '') + ' ' + (s.to || '') + ' ' + (s.note || ''))) { omittedSteps.push(s); return; } var at = stepAt(s); if (at < 0) at = 0; (byStop[at] = byStop[at] || []).push(s); });
    var timeline = (isF() ? '' : '<details class="ds-food-toggle" data-optkey="food-gaps:' + esc(D) + '"><summary class="btn quiet small">Add food at another time</summary></details>') + '<ol class="ds-timeline">', lastStopId = null;
    if (x.type === 'arrival') timeline += daySheetRow('hop plane ds-first-flight', M.trip.out.dep, '', '<b>' + esc(M.trip.out.flight) + '</b> ' + esc(M.trip.out.from) + ' to ' + esc(M.trip.out.to) + ' ' + esc(M.trip.out.arr), isF() ? 'Ben\'s flight.' : '');
    else {
      var startHtml = prior && prior.place && P[prior.place] ? 'Leave <button data-act="place" data-id="' + esc(prior.place) + '">' + esc(prior.name) + '</button>' : esc(prior ? 'Leave ' + prior.name : 'Start ' + from);
      var startSub = (prior ? esc(N.name(prev.night.block)) : '') + (meals.priorMeals ? ' <span class="hm-pill ' + (meals.priorMeals.breakfast ? 'hm-bf' : 'hm-none') + '">' + esc(meals.priorMeals.bText.replace(/ \([^)]*\)$/, '')) + '</span>' : '');
      timeline += daySheetRow('start', fmtClock(sched.startMin), 'leave', startHtml, startSub, leaveTimeCtrl('Leave time'), null, 'start');
    }
    timeline += (x.type === 'flight' || FD().port(x) && FD().port(x).dep ? '' : FD().earlyRows(x)) + lunchRow(null) + optionalAt(0);
    if (dp) {
      var sn = 0, carShown = false;
      var emitStop = function (sid, hp) {
        var ix = places.indexOf(sid); if (ix < 0) return;
        (byStop[ix] || []).forEach(function (s) { if (usedSteps[[s.dep, s.from, s.to].join('|')] !== 2 && tmKind(s.mode) !== 'ferry' && !(dp && tmKind(s.mode) === 'car')) timeline += daySheetStep(s); });
        if (x.type === 'arrival' && ix > 0 && hp && hp.k !== 'bus') timeline += hop(hp);
        var stMatch = r.stops.filter(function (s) { return s.id === sid; })[0];
        timeline += lunchRow(sid, true) + stop(sid, stMatch ? stMatch.n : ix + 1) + lunchRow(sid);
        lastStopId = sid;
        timeline += optionalAt(ix + 1);
      };
      dp.pts.forEach(function (pt, i) {
        var hp = i && dp.hops[i - 1] ? dp.hops[i - 1] : null, pz = pt.id && ((sched.confCount ? sched.main : sched.all).byId[pt.id] || {}).pauseBefore;
        if (pz) timeline += daySheetRow('lunch', '', '', '<b>' + esc(pz.text) + '</b>, ' + pz.min + ' min', esc(pz.note || ''));
        if (hp) { if (hp.k === 'ferry') { wbMin = 0; var fs = stepList.filter(function (s) { return tmKind(s.mode) === 'ferry'; })[0]; timeline += fs ? daySheetStep(Object.assign({}, fs, { note: '' })) : (t && t.customLabel ? daySheetRow('hop ferry', '', '', '<span class="ds-hop-line">' + esc(t.label) + (t.dep ? ', ' + esc(t.dep) + ' to ' + esc(t.arr) : '') + '<a class="ds-directions" href="' + ea(dirUrl(hp.a, hp.b, gmMode('ferry'))) + '" target="_blank" rel="noopener">Directions</a></span>', '') : hop(hp)); if (fs) usedSteps[[fs.dep, fs.from, fs.to].join('|')] = 2; } else if (hp.k === 'bus' && x.type === 'arrival') timeline += hop(hp); else if (hp.k === 'bus') timeline += daySheetRow('hop bus', '', '', '<span class="ds-hop-line">Taxi or bus ' + (pt.kind === 'station' ? 'to the station' : 'to ' + esc(pt.name)) + '<a class="ds-directions" href="' + ea(dirUrl(hp.a, hp.b, 'transit')) + '" target="_blank" rel="noopener">Directions</a></span>', ''); else if (hp.k === 'train' && stepList.length || x.type === 'arrival' && pt.kind === 'stop') { /* The researched rail steps appear below. */ } else timeline += hop(hp); }
        if (pt.kind === 'stop' && pt.id && places.indexOf(pt.id) >= 0) { emitStop(pt.id, hp); (pt.coStops || []).forEach(function (sid) { emitStop(sid, null); }); }
        else if (pt.kind === 'bed' && pt.coStops && pt.coStops.length) { pt.coStops.forEach(function (sid) { emitStop(sid, null); }); }
        else if (pt.kind !== 'bed' && pt.kind !== 'stop' && pt.kind !== 'station' && pt.kind !== 'airport') { timeline += daySheetRow('arrival', '', '', esc(pt.name), ''); if (x.type === 'arrival') (byStop[0] || []).forEach(function (s) { timeline += daySheetStep(s); }); }
        if (pt.kind === 'airport' && x.type === 'arrival') { timeline += stop(pt.id, r.stops.filter(function (s) { return s.id === pt.id; })[0].n); (byStop[0] || []).forEach(function (s) { timeline += daySheetStep(s); }); }
      });
      (byStop[places.length] || []).forEach(function (s) { if (usedSteps[[s.dep, s.from, s.to].join('|')] !== 2) timeline += daySheetStep(s); });
    } else {
      if (t && !t.missing && !stepList.length && !(x.plan && x.plan.timed) && !r.hops.some(function (hp) { return hp.tr; })) {
        var tk = tmKind(t.mode), ends = (t.key || '').split('>'), aPt = ends.length === 2 ? basePt(ends[0]) : null, bPt = places.length && P[places[0]] && P[places[0]].lat != null ? P[places[0]] : (ends.length === 2 ? basePt(ends[1]) : null);
        var tName = '<span class="ds-hop-line"><span>' + tmBadge(t.mode, tk === 'train' ? 'Train' : null) + '</span>' + (aPt && bPt ? '<a class="ds-directions" href="' + ea(dirUrl(aPt, bPt, gmMode(tk))) + '" target="_blank" rel="noopener">Directions</a>' : '') + '</span>';
        var tSub = '<span class="ds-stations">' + esc(t.label) + '</span>' + (t.min ? 'About ' + hm(t.min).trim() + (sched.all && sched.all.bagDrop ? ', plus ' + BAG_DROP + ' min to drop your bag' + (t.key === 'kagoshima>tokyo' ? ' and 5 min to get to the first stop. ' : '. ') : '. ') : '') + (t.yen != null ? (t.firm ? 'Fare ' : 'Estimated fare ') + N.yen(t.yen) + '. ' : '') + (t.estNote && t.key !== 'kagoshima>tokyo' ? esc(t.estNote) : '');
        timeline += daySheetRow('hop ' + tk, '', '', tName, tSub);
      }
      places.forEach(function (id, i) {
        (byStop[i] || []).forEach(function (s) { timeline += daySheetStep(s); });
        var pq = ((sched.confCount ? sched.main : sched.all).byId[id] || {}).pauseBefore;
        if (pq) timeline += daySheetRow('lunch', '', '', '<b>' + esc(pq.text) + '</b>, ' + (pq.min >= 90 ? hm(pq.min).trim() : pq.min + ' min'), esc(pq.note || ''));
        var tq = plan.timed && plan.timed[id], airport = FD().port(x);
        var beforeFlight = airport && airport.dep && airport.stop === id;
        if (tq && (beforeFlight || (tq.prev === 'bed' ? i === 0 || tq.segs.some(function (s) { return s.mode === 'flight'; }) : places.slice(0, i).includes(tq.prev)))) {
          tq.segs.forEach(function (s) {
            if (beforeFlight && s.mode === 'flight') timeline += FD().earlyRows(x);
            timeline += daySheetStep(s);
          });
        } else if (i && r.hops[i - 1]) {
          var hp = r.hops[i - 1];
          if (!(hp.tr && stepList.length) && !(D === '2027-06-05' && stepList.length && hp.k !== 'walk' && !hp.g)) timeline += daySheetRow('hop ' + hp.k, '', '', '<span class="ds-hop-line">' + esc(hp.lab + rideMin(hp, id, sched, places[i - 1])) + '<a class="ds-directions" href="' + ea(hp.url) + '" target="_blank" rel="noopener">Directions</a></span>', '');
        }
        timeline += lunchRow(id, true) + stop(id, i + 1) + (x.type === 'flight' && id === 'narita-t1' ? FD().earlyRows(x) : '') + lunchRow(id) + optionalAt(i + 1);
        lastStopId = id;
      });
      (byStop[places.length] || []).forEach(function (s) { timeline += daySheetStep(s); });
      var tz = x.plan && x.plan.timed && x.plan.timed.stay; if (tz && [].concat(tz.prev).indexOf(places[places.length - 1]) >= 0) tz.segs.forEach(function (s) { timeline += daySheetStep(s); });
    }
    (x.custom || []).forEach(function (c) {
      var cv = stopVal(c.id), cCtrl = stopCtrl(c.id, c.name), cName = cCtrl ? '<span class="ds-stop-line"><span>' + esc(c.name) + '</span><span class="ds-stop-acts">' + cCtrl + '</span></span>' : esc(c.name);
      var cst = sched.main.byId[c.id], cas = sched.all.byId[c.id], cwi = sched.whatIf[c.id], cm = sched.itemsById[c.id];
      var cPk = cm ? cm.pk : parkingInfo(c.id, null, sched.isCarDay, false);
      var cCat = cm ? cm.cat : placeCategory(c.id, null, false, c);
      var cTm = '', cQual = '', cExtra = '', cCls = 'stop' + (cv ? ' ds-st-' + cv : '') + (cCat ? ' ds-cat-' + cCat.key : '');
      if (cv === 'skip') { cTm = 'Skip'; }
      else if (cv === 'confirmed' && cst) {
        cTm = fmtClock(cst.arr); cQual = 'to ' + fmtClock(cst.dep);
        if (cst.over6pm) cCls += ' ds-over7';
        var cDur = isF() ? '<span class="ds-dur-ro">' + esc(fmtDur(cst.dur)) + ' stay</span>' :
          '<span class="ds-dur-ctl"><button type="button" class="ds-dbtn" data-act="stop-dur" data-d="' + esc(D) + '" data-id="' + esc(c.id) + '" data-cur="' + cst.dur + '" data-step="-15" data-k="dm-' + esc(c.id) + '" aria-label="Shorten stay by 15 minutes">-15 min</button><span>' + esc(fmtDur(cst.dur)) + ' stay</span><button type="button" class="ds-dbtn" data-act="stop-dur" data-d="' + esc(D) + '" data-id="' + esc(c.id) + '" data-cur="' + cst.dur + '" data-step="15" data-k="dp-' + esc(c.id) + '" aria-label="Extend stay by 15 minutes">+15 min</button></span>';
        cExtra = '<div class="ds-trow">' + cDur + (cst.park > 0 ? '<span class="ds-tbuf">+' + cst.park + ' min to park</span>' : '') + (cst.over6pm ? '<span class="ds-tflag over">Past 6:00 PM cutoff (ends ' + esc(fmtClock(cst.dep)) + ')</span>' : '') + '</div>';
      } else if (cwi) {
        cCls += ' ds-est';
        if (sched.confCount === 0 && cas) {
          cTm = '~' + fmtClock(cas.arr); cQual = 'est.';
          cExtra = '<div class="ds-whatif' + (cas.over6pm ? ' over' : '') + '"><b>If you keep everything:</b> ' + esc(fmtClock(cas.arr)) + ' to ' + esc(fmtClock(cas.dep)) + ' \u00b7 ' + (cas.over6pm ? 'ends after 18:00' : esc(fmtDur(cas.dur)) + ' stay') + '</div>';
        } else {
          cTm = 'maybe'; cQual = '';
          cExtra = '<div class="ds-whatif' + (cwi.over6pm ? ' over' : '') + '"><b>If confirmed:</b> ' + esc(fmtClock(cwi.arr)) + ' to ' + esc(fmtClock(cwi.dep)) + ' \u00b7 ' + (cwi.over6pm ? 'moves the last stop to ' + esc(fmtClock(cwi.overEnd)) + ' (ends after 18:00)' : 'adds +' + esc(fmtDur(cwi.deltaMin)) + ', check-in ' + esc(fmtClock(cwi.hotelEta))) + '</div>';
        }
      }
      timeline += lunchRow(c.id, true) + daySheetRow(cCls, cTm, cQual, cName, (cCat ? catCtrlHtml(c.id, cCat, c.name) + ' ' : '') + 'My place ' + parkPillHtml(cPk, false) + stopCue(c.id), cExtra, null, 'custom:' + c.id) + lunchRow(c.id);
    });
    if (x.type === 'flight') timeline += daySheetRow('hop plane', M.trip.ret.dep, '', '<b>' + esc(M.trip.ret.flight) + '</b> ' + esc(M.trip.ret.from) + ' to ' + esc(M.trip.ret.to), 'Arrive ' + esc(M.trip.ret.arr));
    else if (stay && !isBedStop(lastStopId)) {
      var bMain = stay.place && P[stay.place] ? '<button data-act="place" data-id="' + esc(stay.place) + '">' + esc(stay.name) + '</button>' : stay.custom && stay.booking ? '<a href="' + eu(stay.booking) + '" target="_blank" rel="noopener">' + esc(stay.name) + '</a>' : esc(stay.name);
      var bEta = sched.confCount === 0 && sched.activeCount > 0 ? sched.all.hotelEta : sched.main.hotelEta;
      var bQual = sched.confCount === 0 && sched.activeCount > 0 ? 'est. check-in' : 'check-in';
      var bEtaTxt = (sched.confCount === 0 && sched.activeCount > 0 ? '~' : '') + fmtClock(bEta);
      var bSub = bedSub + (sched.bedPark ? ' ' + parkPillHtml(sched.bedPark, false, stay.place && P[stay.place]) : '') + (meals.stayMeals && meals.stayMeals.stayBadge ? ' <span class="hm-pill ' + meals.stayMeals.stayCls + '">' + esc(meals.stayMeals.stayBadge) + '</span>' : '') + (bEta ? (sched.confCount === 0 && sched.activeCount > 0 ? ' \u00b7 Estimate with every stop on this page' : ' \u00b7 Check-in after confirmed stops' + (bEta > 1080 ? ' (exempt from 6pm cutoff)' : '')) : '');
      timeline += daySheetRow('bed' + (sched.confCount === 0 && sched.activeCount > 0 ? ' ds-est' : ''), bEtaTxt, bQual, bMain, bSub, '', null, 'bed');
    }
    Object.keys(opts.reduce(function (m, o) { if (!optShown[o.after]) m[o.after] = 1; return m; }, {})).forEach(function (n) { timeline += optionalAt(+n); });
    if (x.night) timeline += FD().lateRows(x, sched.confCount === 0 && sched.activeCount > 0 ? sched.all.hotelEta : sched.main.hotelEta);
    timeline += '</ol>';
    var transfer = t ? transferHtml(t, true, false).replace(/<h4 class="jh">Step by step<\/h4><ol class="jsteps">[\s\S]*?<\/ol>/, '') : '';
    if (omittedSteps.length) transfer += '<p class="small">' + omittedSteps.map(function (s) { return esc(s.note || 'Walk from ' + s.from + ' to ' + s.to); }).join(' ') + '</p>';
    otherLegs.forEach(function (l) { transfer += '<h4>Day outing: ' + esc(l.title) + '</h4>' + legHtml(l).replace(/<h4 class="jh">Step by step<\/h4><ol class="jsteps">[\s\S]*?<\/ol>/, ''); });
    var wash = route.laundry.nights[x.i], yrNaritaTonight = isF() && D === '2027-06-03' && yrAway(), yrBk = yrNaritaTonight ? ((state.bookings || {}).yrnarita || {}) : null, yrRm = yrNaritaTonight ? yrNaritaRoom() : null, tonight = '<dl class="facts"><dt>Tonight</dt><dd>' + (stay ? esc(N.name(x.night.block)) : yrNaritaTonight ? 'Near Narita (YR only)' : x.type === 'flight' ? 'Flight ZG053 16:55' : 'No bed') + '</dd>' + (stay ? '<dt>Stay</dt><dd>' + (stay.place && P[stay.place] ? '<button class="link-btn" data-act="place" data-id="' + esc(stay.place) + '">' + esc(stay.name) + '</button>' : stay.custom && stay.booking ? '<a href="' + eu(stay.booking) + '" target="_blank" rel="noopener">' + esc(stay.name) + '</a>' : esc(stay.name)) + '</dd>' + (meals.stayMeals ? '<dt>Hotel meals</dt><dd><span class="hm-pill ' + meals.stayMeals.stayCls + '">' + esc(meals.stayMeals.stayBadge) + '</span></dd>' : '') + '<dt>Toilet</dt><dd>' + esc(toiletDisp) + '</dd>' + stayPhone(stay, sched.isCarDay) : yrNaritaTonight ? '<dt>Stay</dt><dd>Room near Narita for YR, ' + (yrBk.done ? 'booked' + (yrRm.status === 'booked' ? ' (' + N.yen(yrRm.yen) + ')' : '') : 'not booked yet') + '</dd>' : '') + (wash && wash.wash ? '<dt>Laundry</dt><dd>' + esc(N.facLabel(wash.f)) + (wash.ownPlan ? ' (your own plan, no laundry known here)' : '') + '</dd>' : '') + '</dl>' + (plan.luggage ? '<p><b>Luggage:</b> ' + esc(plan.luggage) + '</p>' : '') + (x.night ? baseZoneHtml(x, nextDay) + customHotelEditor(x.night.block, 'ch-day:' + D) : '');
    var notes = (x.title && x.title !== plan.title ? '<p>' + esc(x.title) + '</p>' : '') + (plan.note ? noteList(plan.note) : '') + (plan.more ? noteList(plan.more, 'small') : '') + lookout(x) + '<p class="meta">' + (plan.pace ? '<span>Pace: ' + esc(PACE[plan.pace] || plan.pace) + '</span>' : '') + (plan.walk ? '<span>Walking: ' + esc(plan.walk) + ', estimated</span>' : '') + '</p>' + (x.leave || []).map(function (l) { return '<p><b>Before leaving ' + esc(N.name(l.from)) + ':</b> ' + esc(l.title) + (l.note ? '. ' + esc(l.note) : '') + '</p>'; }).join('') + (x.stopover ? '<p><b>' + esc(x.stopover.title) + ' (+' + Math.round(x.stopover.extraMin / 60 * 10) / 10 + ' h, about ' + N.yen(x.stopover.extraYen + x.stopover.lockerYen) + ' more)</b> ' + st(x.stopover.status) + ' ' + esc(x.stopover.note) + ' ' + esc(x.stopover.ticket) + '</p>' : '');
    var pl = x.stay && M.plans[x.stay.block], others = pl && pl.days ? pl.days.filter(function (tp) { return tp.id !== plan.id; }) : [];
    var customIds = (x.custom || []).map(function (c) { return c.id; });
    var changes = (x.edited ? slotsHtml(x) : '') + (customIds.length ? '<h4>My places on this day</h4>' + plList(customIds, x, true, 'see') : '') + qadd(x, 'see') + (isF() ? '' : '<p>' + FD().openBtn(D, null, 'Add food to this day') + '</p>') + '<p><button class="btn" data-act="ed-open" data-d="' + D + '">' + (x.edited ? 'Edit this day again' : 'Edit this day') + '</button></p>' + (others.length ? '<h4>Other plans for this day</h4>' + others.map(function (tp) { return '<button class="btn small" data-act="pin" data-d="' + D + '" data-t="' + esc(tp.id) + '">' + esc(tp.title) + '</button>'; }).join('') : '') + (state.dayPlan && state.dayPlan[D] ? '<p><button class="btn small" data-act="pin" data-d="' + D + '" data-t="">Let the planner choose again</button></p>' : '') + (x.stay && x.stay.block === 'tokyo' ? '<button class="btn small" data-act="karuizawa" data-d="' + D + '">' + (state.karuizawa === D ? 'Karuizawa day trip is on (tap to remove)' : 'Make this a Karuizawa day trip') + '</button>' : '');
    var dn = (state.dayNote || {})[D] || '', options = '<label class="f" for="dn-' + D + '">My note for this day</label><textarea id="dn-' + D + '" rows="3" data-bind="daynote" data-d="' + D + '">' + esc(dn) + '</textarea>' + (done ? '<button class="btn" data-act="done" data-d="' + D + '">Mark as not planned</button>' : '');
    var fold = function (id, title, body, preview) { return '<details class="ds-fold" id="ds-' + D + '-' + id + '" data-optkey="fold:' + esc(D) + ':' + id + '"><summary><span>' + title + '</span><small>' + preview + '</small></summary><div class="ds-in">' + body + '</div></details>'; };
    var foot = done || isF() ? nextDay ? '<a class="btn primary" href="#/itinerary/days/' + nextDay.date + '">Next day</a>' : '<a class="btn primary" href="#/book/budget">See the budget</a>' : '<button class="btn primary" data-act="done" data-d="' + D + '">Mark this day planned</button>';
    var sBadge = syncBadgeHtml();
    var cDone = sched.confCount, cTot = sched.stopCount;
    var bulkBtns = !isF() && cTot > 0
      ? (cDone < sched.activeCount ? '<button type="button" class="btn small ds-bulk-btn" data-act="day-confirm-all" data-d="' + esc(D) + '" data-k="call-' + esc(D) + '">Confirm all</button>' : '') +
        (cDone > 0 ? '<button type="button" class="btn small ds-bulk-btn" data-act="day-clear-conf" data-d="' + esc(D) + '" data-k="cclr-' + esc(D) + '">Clear</button>' : '')
      : '';
    var tlMeta = (cTot > 0 || sBadge || bulkBtns) ? '<span class="ds-tl-meta">' + (cTot > 0 ? '<span class="ds-prog' + (cDone === cTot ? ' all' : cDone > 0 ? ' some' : '') + '">' + cDone + ' / ' + cTot + ' confirmed</span>' : '') + bulkBtns + sBadge + '</span>' : '';
    var tlHead = '<div class="ds-tl-head"><h4>The day in order</h4>' + (isF() ? '' : '<button type="button" class="btn small ds-edit-toggle" data-act="days-edit" aria-pressed="' + daysEdit() + '">' + (daysEdit() ? 'Done' : 'Edit day') + '</button>') + tlMeta + '</div>';
    var ms = sched.main, al = sched.all, meterEndMin = cDone > 0 ? ms.lastActEnd : al.lastStopEnd != null && al.lastStopEnd < 1080 ? al.lastStopEnd : al.lastActEnd;
    var bufPct = meterEndMin != null ? Math.min(100, Math.max(0, Math.round((meterEndMin - sched.startMin) / Math.max(60, 1080 - sched.startMin) * 100))) : 0;
    var mCls = cDone > 0
      ? (ms.over6pmCount > 0 ? 'over' : (ms.lastActEnd != null && ms.lastActEnd > 1035 ? 'tight' : 'ok'))
      : (al.over6pmCount > 0 ? 'over' : 'preview');
    var bufCtrl = isF() ? '<span class="ds-buf-ro">' + esc(sched.mode.label) + '</span>' :
      '<label class="ds-buf-wrap"><span class="vh">Buffer pace</span><select class="ds-buf-sel" data-bind="pace-buf" data-k="pbuf" aria-label="Timing buffer mode">' + ['generous', 'extra', 'normal'].map(function (k) { var o = BUF_CFG[k]; return '<option value="' + k + '"' + (sched.mode.key === k ? ' selected' : '') + '>' + esc(o.label) + '</option>'; }).join('') + '</select></label>';
    var ep = dayEndpoints(x, state);
    var canOpt = !!(ep.isCarDay && D !== '2027-06-02' && places.length >= 2);
    var routeOpt = canOpt ? N.optimizeStopOrder(places, ep.startPt, ep.endPt, { date: D }) : null;
    var hasOptSave = !!(routeOpt && routeOpt.changed && routeOpt.savedKm >= 1.0);
    var paceHtml = cDone > 0
      ? '<b>Confirmed:</b> ' + esc(fmtDur(ms.totalDriveMin + ms.totalBufferMin)) + ' drive & delays' +
        (ms.lastActEnd != null ? ' \u00b7 last daytime activity <b class="' + mCls + '">' + esc(fmtClock(ms.lastActEnd)) + '</b>' : '') +
        (stay ? ' \u00b7 check-in <b>' + esc(fmtClock(ms.hotelEta)) + '</b>' : '') +
        (sched.activeCount > cDone ? '<span class="ds-all-hint">If all ' + sched.activeCount + ' confirmed: last stop ' + esc(fmtClock(al.lastStopEnd)) + (al.over6pmCount ? ' (ends after 18:00)' : stay ? ', check-in ' + esc(fmtClock(al.hotelEta)) : '') + (al.closeFailCount ? ' \u00b7 ' + al.closeFailCount + ' close warning' : '') + '</span>' : '')
      : '<b>No stops confirmed yet</b>' +
        (sched.activeCount > 0 ? ' <span class="ds-all-pill">If all ' + sched.activeCount + ' active: end ' + esc(fmtClock(al.lastStopEnd)) + (stay ? ', check-in ' + esc(fmtClock(al.hotelEta)) : '') + (al.closeFailCount ? ', ' + al.closeFailCount + ' close warning' + (al.closeFailCount === 1 ? '' : 's') : '') + '</span>' : '') +
        '<span class="ds-all-hint">Drag stops or tap arrows to reorder, adjust leave time, or fit by 6:00 PM</span>';
    var topActionsHtml = '<div class="ds-sched-acts">' + bufCtrl +
      (!isF() && !hasOptSave ? '<button type="button" class="btn small ds-mini-btn" data-act="ed-open" data-d="' + esc(D) + '">Reorder</button>' : '') +
      (!isF() && x.edited ? '<button type="button" class="btn small ds-mini-btn" data-act="ed-reset" data-d="' + esc(D) + '">Reset order</button>' : '') +
      '</div>';
    var limitTxt = cDone > 0
      ? (ms.over6pmCount > 0
        ? 'Past 6:00 PM cutoff: ends ' + esc(fmtClock(ms.maxOverEnd)) + ' (+' + esc(fmtDur(ms.maxOverEnd - 1080)) + ')'
        : ms.lastActEnd != null
          ? esc(ms.lastActEnd >= 1080 ? 'At 6:00 PM cutoff' : fmtDur(1080 - ms.lastActEnd) + ' under 6:00 PM cutoff')
          : 'Dinner/night/after-6pm/check-in OK')
      : (al.over6pmCount > 0
        ? 'If all active: ends ' + esc(fmtClock(al.maxOverEnd)) + ' (past 6:00 PM cutoff)'
        : al.lastActEnd != null
          ? 'Last stop ends about ' + esc(fmtClock(al.lastStopEnd)) + (al.lastStopEnd < 1080 ? ', before 6:00 PM' : '')
          : '6:00 PM daytime cutoff');
    var optBarHtml = hasOptSave
      ? '<div class="ds-opt-bar has-save"><span><b>Less backtracking available</b> (saves about ' + esc(routeOpt.savedKm < 10 ? routeOpt.savedKm.toFixed(1) : String(Math.round(routeOpt.savedKm))) + ' km)</span>' +
        (isF() ? '' : '<span class="ds-opt-acts"><button type="button" class="btn small primary ds-opt-btn" data-act="day-opt-order" data-d="' + esc(D) + '">Optimize stop order</button><button type="button" class="btn small" data-act="ed-open" data-d="' + esc(D) + '">Reorder</button></span>') + '</div>'
      : '';
    var pIx = route.days.findIndex(function (z) { return z.date === x.date; }), pNt = pIx > 0 && route.days[pIx - 1].night, pBl = pNt && x.date === '2027-05-31' && M.blocks[pNt.block], partHtml = pBl && pBl.jzLeaves ? '<p class="ds-part">' + esc(pBl.jzLeaves) + '</p>' : '';
    var closeBannerHtml = ms.closeViolations && ms.closeViolations.length
      ? '<p class="ds-close-banner" role="alert"><b>Closing time warning:</b> ' + ms.closeViolations.map(function (v) { return esc(v.name) + ' (' + esc(v.msg.charAt(0).toLowerCase() + v.msg.slice(1)) + ', arrives ' + esc(fmtClock(v.arr)) + ')'; }).join(', ') + '. Leave earlier, shorten stays, or skip a stop.</p>'
      : '';
    var compHtml = !isF() && (sched.compromise || sched.startIsCustom || sched.hasDurOv)
      ? '<div class="ds-comp-bar">' +
          (sched.compromise ? '<span class="ds-comp-txt"><b>Realistic compromise:</b> ' + esc(sched.compromise.summary) + '</span>' : '<span class="ds-comp-txt">Custom start or stay durations applied</span>') +
          '<span class="ds-comp-acts">' +
            (sched.compromise ? '<button type="button" class="btn small primary" data-act="day-compromise" data-d="' + esc(D) + '">Fit by 6:00 PM</button>' : '') +
            (sched.startIsCustom || sched.hasDurOv ? '<button type="button" class="btn small" data-act="day-compromise-reset" data-d="' + esc(D) + '">Reset timings</button>' : '') +
          '</span></div>'
      : '';
    var catKeyHtml = '<div class="ds-cat-key" aria-label="Category colour guide">' + ['activity', 'shop', 'sight_quick', 'sight_deep', 'meal', 'snack'].map(function (ck) { var c = PLACE_CATS[ck]; return '<span><i class="ck-dot" style="background:' + c.c + '"></i>' + esc(c.label) + '</span>'; }).join('') + (isF() ? '' : '<span class="ds-cat-tip">Tap category pill to edit</span>') + '</div>';
    var ferryWarnMsg = ms.ferryMissed
      ? '<p class="ds-ferry-warn">Misses ferry departure: confirmed stops reach port after sailing time. Adjust start time earlier.</p>'
      : ms.ferryCutoffTight
        ? '<p class="ds-ferry-warn">Tight for vehicle check-in (target ' + esc(fmtClock(sched.ferryCheckInMin)) + '). Arrive earlier to load the car calmly.</p>'
        : (cDone === 0 && al.ferryMissed)
          ? '<p class="ds-ferry-warn">If all active kept: arrival misses ferry departure. Leave earlier.</p>'
          : (cDone === 0 && al.ferryCutoffTight)
            ? '<p class="ds-ferry-warn">If all active kept: tight for vehicle check-in (target ' + esc(fmtClock(sched.ferryCheckInMin)) + ').</p>'
            : '';
    var saveHintHtml = '<p class="small ds-save-tip">' + esc(daySaveTip(x, stay, places, sched.isCarDay, sched)) + '</p>';
    var simN = cDone > 0 ? ms : al, sunAt = (x.night && basePt(x.night.block)) || (P[places[places.length - 1]] || {}), sunT = sunAt.lat != null ? X().sun(D, sunAt.lat, sunAt.lng) : null, driveMin = simN.totalDriveMin, lastEnd = Object.keys(simN.byId || {}).reduce(function (m, id) { var q = simN.byId[id]; return q && q.dep != null && q.dep > m ? q.dep : m; }, 0);
    var lineHtml = '<dl class="ds-line"><div' + (stay ? ' class="ds-l-dup"' : '') + '><dt>Leave</dt><dd>' + esc(startStr) + '</dd></div>' + (lastEnd ? '<div class="ds-l-last"><dt>Last stop ends</dt><dd>' + esc(fmtClock(lastEnd)) + '</dd></div>' : '') + (stay ? '<div class="ds-l-dup"><dt>At the hotel</dt><dd>' + esc(fmtClock(simN.hotelEta)) + '</dd></div>' : '') + (sched.isCarDay && driveMin ? '<div><dt>On the road</dt><dd>' + esc(fmtDur(driveMin)) + '</dd></div>' : '') + (sunT ? '<div class="ds-l-sun"><dt>Sunrise, sunset</dt><dd>' + esc(fmtClock(sunT.rise)) + ', ' + esc(fmtClock(sunT.set)) + '</dd></div>' : '') + '</dl>';
    /* The two things you look for first: when to go and where the bed is. */
    top = top.replace(NOWTAG, function () { return '<dl class="ds-now"><div><dt>Leave</dt><dd><b>' + esc(startStr) + '</b><span>' + esc(from) + '</span></dd></div><div><dt>' + (from === to ? 'Back' : 'Tonight') + '</dt><dd><b>' + (simN.hotelEta != null ? '~' + esc(fmtClock(simN.hotelEta)) : '') + '</b><span>' + (from === to ? 'Same hotel' : esc(to)) + '</span></dd></div></dl>'; });
    var schedHtml = partHtml + '<div class="ds-sched">' + (D === curDay ? dayBar(x, sunT, places) : '') + lineHtml + (stay ? hotelArrival(x, simN.hotelEta) : '') + '<div class="ds-meter-row' + (mCls === 'preview' || mCls === 'ok' ? ' calm' : '') + '"><div class="ds-meter" aria-hidden="true"><i class="' + mCls + '" style="width:' + bufPct + '%"></i></div><div class="ds-meter-ends"><span class="ds-limit ' + mCls + (mCls === 'preview' || mCls === 'ok' ? ' calm' : '') + '">' + limitTxt + '</span></div></div>' + closeBannerHtml + ferryWarnMsg + '</div>';
    var adjOpen = !!(x.edited || sched.startIsCustom || sched.hasDurOv || sched.compromise);
    var adjustHtml = '<details class="ds-fold ds-adjust" id="ds-' + D + '-adjust" data-optkey="fold:' + esc(D) + ':adjust"' + (adjOpen ? ' open' : '') + '><summary><span>Adjust this day</span><small>order, start time, pace' + (hasOptSave ? ', a shorter order is ready' : '') + '</small></summary><div class="ds-in"><div class="ds-sched-top"><div class="ds-pace-line">' + paceHtml + '</div>' + topActionsHtml + '</div>' + optBarHtml + compHtml + catKeyHtml + saveHintHtml + '</div></details>';
    var wetQ = (M.wet || []).filter(function (w) { return w.d === D && w.need.some(function (id) { return places.indexOf(id) >= 0; }); })[0], wetL = wetQ ? wetQ.L.filter(function (l) { return !l[4] || places.indexOf(l[4]) < 0; }) : [];
    var movedL = plan.moved || [], rainB = X().rainHtml(x, wetL.map(function (l) { return l[4]; }));
    var wetH = wetL.length ? '<p><b>' + esc(wetQ.when) + ', go here:</b></p><ul class="plain rain-l wet-l">' + wetL.map(function (l) { return '<li>' + (l[4] && P[l[4]] ? '<button class="link-btn" data-act="place" data-id="' + esc(l[4]) + '">' + esc(l[0]) + '</button>' : '<b>' + esc(l[0]) + '</b>') + '<span class="small">' + esc(l[2]) + '</span><span class="ds-nl"><a href="https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(l[1]) + '" target="_blank" rel="noopener">Map<span class="vh"> of ' + esc(l[0]) + '</span></a> <a href="' + ea(l[3]) + '" target="_blank" rel="noopener">Source<span class="vh"> for ' + esc(l[0]) + '</span></a></span></li>'; }).join('') + '</ul>' : '';
    var movedHtml = movedL.length && !isF() && !x.edited ? '<section id="ds-' + D + '-moved"><h4>What moved and why</h4><ul class="ticks">' + movedL.map(function (m) { return '<li>' + esc(m) + '</li>'; }).join('') + '</ul></section>' : '';
    var bkL = places.filter(function (id) { return (M.backups || {})[id]; }), bkH = bkL.map(function (id) { return '<p><b>' + esc(P[id].name.replace(/\s*\(.*$/, '')) + ':</b> ' + esc(M.backups[id]) + '</p>'; }).join('');
    var rainFold = plan.rain || rainB || bkH || wetH ? fold('rain', bkH ? 'If it rains or plans break' : 'If it rains', wetH + bkH + (plan.rain ? '<p>' + esc(plan.rain) + '</p>' : '') + (rainB ? rainB.html : ''), (bkH ? 'what to do instead' + (rainB && rainB.n ? ', ' : '') : '') + (rainB && rainB.n ? rainB.n + ' indoor place' + (rainB.n === 1 ? '' : 's') + ' nearby' : bkH ? '' : 'what to change')) : '';
    return '<article class="day dcard day-sheet" id="d-' + D + '"' + (D === curDay ? '' : ' hidden') + '>' + header + '<div class="ds-top">' + top + tools + FD().dayMeals(x) + '</div></div>' + (watch.length ? '<section class="ds-section" id="ds-' + D + '-watch"><h4>Watch today</h4><div class="ds-watch">' + watch.join('') + '</div></section>' : '') + (decisions ? '<section class="ds-section" id="ds-' + D + '-decisions">' + decisions + '</section>' : '') + '<div class="ds-main"><div class="ds-left"><section class="ds-section ds-timeline-wrap" id="ds-' + D + '-timeline">' + tlHead + schedHtml + timeline + '</section>' + FD().savedNear(x) + adjustHtml + roadFold(x, sched) + (transfer && !(t && tmKind(t.mode) === 'car' && !otherLegs.length && !omittedSteps.length) ? fold('move', 'Ferry, train and fare details', transfer, 'fare, backups, sources') : '') + rainFold + (x.type === 'flight' ? '' : fold('tonight', 'Tonight', tonight, 'bed, 5 km base zone, custom stay, laundry')) + (isF() ? '' : fold('change', 'Add or change', changes + '<section id="ds-' + D + '-options"><h4>Day options</h4>' + options + '</section>', 'edit, note, status')) + fold('notes', 'Background notes', movedHtml + notes, 'plan, walks' + (movedHtml ? ', ' + movedL.length + ' change' + (movedL.length === 1 ? '' : 's') + ' from your file' : '')) + '<div class="ds-footer">' + foot + '</div></div>' + (mapHtml ? '<section class="ds-map-wrap" id="ds-' + D + '-map"><h4>Map of the day</h4>' + mapNote(mapHtml) + '</section>' : '') + '</div></article>';
  }
  /* The long note under the map opens on request. */
  function mapNote(h) { return h.replace(/<p class="small muted">(Numbers follow the order above[\s\S]*?)<\/p>/, '<details class="ds-mapnote"><summary>About this map</summary><p class="small muted">$1</p></details>'); }
  function dayCard(x, bk) { return daySheet(x, bk); }
  function openStep(D, on, scroll) {
    var sheetCard = document.getElementById('d-' + D);
    if (sheetCard) {
      var target = { stay: 'tonight', see: 'timeline', eat: 'timeline', walk: 'map', move: 'move' }[on] || 'timeline';
      var section = document.getElementById('ds-' + D + '-' + target);
      if (section && section.tagName === 'DETAILS') section.open = true;
      if (section && target === 'map') { section.classList.add('shown'); var mp = section.querySelector('.rmap'); if (mp) requestAnimationFrame(function () { mountRoute(mp); }); }
      if (section && scroll) section.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' });
    }
  }
  /* One stay on one line: when, where, meals, price. The rest opens below it. */
  function stayLine(key, date, n, base, hotel, badge, price, status, body) {
    return '<li><details class="stay" data-optkey="' + esc(key) + '"><summary><span class="sy-d"><b>' + esc(date) + '</b><small>' + esc(n) + '</small></span><span class="sy-n"><b>' + esc(base) + '</b><small>' + esc(hotel) + '</small></span><span class="sy-m">' + badge + '</span><span class="sy-p"><b>' + price + '</b> ' + status + '</span></summary><div class="sy-in">' + body + '</div></details></li>';
  }
  IT.nights = function () {
    return (isF() ? '' : '<details class="panel bk-fold" data-optkey="stays:nights"><summary><span>Night editor</span><small>' + route.total + ' of 30 nights</small></summary><div class="bk-fold-in">' + nightEditor() + '</div></details>') + '<section class="panel"><h3>Where you sleep</h3>' + (isF() ? '<p class="small muted">Where you sleep on the road trip. Loop nights (18 to 30 May) are for three, and Shizuoka nights from 31 May are for Ben and YR.' + (yrAway() ? ' YR also needs a room near Narita on 3 June after dropping Ben in Ito.' : ' YR sleeps in Ito on 3 June and leaves by ' + yrLeave() + ' on 4 June.') + ' The rate is per person a night. The Booking.com link searches each stay for its dates and the people in that room.</p>' : '') + '<p class="small muted"' + (isF() ? ' hidden' : '') + '>Booking.com Genius level 3 gives 10 to 20% off select stays, and free breakfast or a free upgrade at some. Each stay has a link that searches Booking.com for its dates and group. Sign in, then book there only if the price beats the rate shown for the same room, meals and cancellation terms.</p><ul class="stays">' +
      route.stays.map(function (s) {
        var b = N.stayOf(s.block, state), p = b.place && P[b.place], ht = p && p.hotel || {}, hmB = stayMeals(b, p), dl = function (k, v) { return '<div><dt>' + k + '</dt><dd>' + v + '</dd></div>'; };
        return stayLine('stay:' + s.block, N.fmt(s.checkIn), nights(s.nights), N.name(s.block), b.name, hmB.stayBadge ? '<span class="hm-pill ' + hmB.stayCls + '">' + esc(hmB.stayBadge.replace(/^Meals: /, '')) + '</span>' : '', b.rateYen == null ? 'Price unknown' : N.yen(b.rateYen), st(b.rateStatus || 'unknown'),
          '<dl class="sy-dl">' + dl('Room', esc(b.room || ht.room || 'not chosen')) +
          dl('Toilet, bath', esc(b.toilet === 'shared' || ht.toilet === 'shared' ? 'Shared toilet' : (ht.toilet ? ht.toilet + ' toilet' : 'Private toilet expected, check')) + (ht.bath ? ', ' + esc(ht.bath) : '')) +
          dl('Laundry', esc(N.stayLaundry(b)) + (b.washNote ? '<br><span class="small muted">' + esc(b.washNote) + '</span>' : '')) + '</dl>' +
          (p ? '<p class="sy-card"><button class="btn small" data-act="place" data-id="' + p.id + '">Photo, address and map<span class="vh"> of ' + esc(b.name) + '</span></button></p>' : b.custom && b.booking ? '<p class="sy-card"><a class="btn small" href="' + eu(b.booking) + '" target="_blank" rel="noopener">Hotel page</a></p>' : '') + bkLink(s, b) +
          (b.rateNote ? '<details class="st-more" data-optkey="st-r:' + s.block + '"><summary>About this rate</summary><p class="small muted">' + esc(b.rateNote) + '</p></details>' : '') +
          (isF() ? '' : '<details class="st-more" data-optkey="st-h:' + s.block + '"><summary>Change hotel</summary>' + hotelSelect(s.block) + customHotelEditor(s.block, 'ch-night:' + s.block) + '</details>'));
      }).join('') +
      (isF() && yrAway() ? (function () { var yr = yrNaritaRoom(), yn = (state.bookings || {}).yrnarita || {}; return stayLine('stay:yrnarita', 'Thu 3 Jun', '1 night', 'Near Narita (YR only)', 'Room near Narita for YR', '', N.yen(yr.yen), st(yr.status), '<p class="small muted">' + (yn.done ? 'Marked booked in Bookings.' : 'Not booked yet.') + ' Only YR pays this, JZ does not.</p>'); })() : '') +
      '</ul></section>';
  };
  /* C9: the budget by day. Day total and running S$ come first so they show on a phone without scrolling. */
  function budgetDays() {
    var D = N.budgetByDay(route, state), unk = D.rows.filter(function (x) { return x.unknown.length; }).length;
    function tot(label, yenV, sgdV, note) { return '<tr><th scope="row">' + label + '</th><td class="num">' + (yenV == null ? '' : '<b>' + (note === '+' && yenV > 0 ? '+' : '') + N.yen(yenV) + '</b>') + '</td><td class="num">' + (sgdV == null ? '' : N.sgd(sgdV)) + '</td><td colspan="4" class="small muted">' + (note && note !== '+' ? note : '') + '</td></tr>'; }
    return '<details class="panel bday bk-fold" data-optkey="bud:days"><summary><span>By day</span><small>' + D.rows.length + ' days, running S$ total, 3 dearest marked</small></summary><div class="bk-fold-in"><p class="small muted">The same planning figures, split by the day you spend them. Fees and coin laundry share a column. The three dearest days are marked. Food and fees are planning estimates, and so are some travel figures. A room figure is marked when it is an estimate.</p>' +
      '<div class="cmp-wrap" tabindex="0" role="region" aria-label="Budget by day"><table class="tbl"><thead><tr><th scope="col">Date</th><th scope="col" class="num">Day total</th><th scope="col" class="num">Running S$</th><th scope="col" class="num">Room</th><th scope="col" class="num">Travel<br><span class="small muted">partly estimates</span></th><th scope="col" class="num">Food<br><span class="small muted">estimate</span></th><th scope="col" class="num">Fees<br><span class="small muted">estimate</span></th></tr></thead><tbody>' +
      D.rows.map(function (x) {
        var hot = D.top.indexOf(x.date) >= 0, w = Math.round(x.yen / D.maxYen * 100);
        return '<tr' + (hot ? ' class="hot"' : '') + '><th scope="row"><a href="#/itinerary/days/' + x.date + '">' + N.fmt(x.date) + '</a><br><span class="small muted">' + esc(x.block ? N.name(x.block) : '') + (hot ? ', one of the dearest' : '') + '</span>' +
          (x.unknown.length ? '<br><span class="small">' + st('unknown') + ' ' + esc(x.unknown.join(', ')) + '</span>' : '') + '</th>' +
          '<td class="num"><b>' + N.yen(x.yen) + '</b><span class="dbar" aria-hidden="true"><i style="width:' + w + '%"></i></span></td><td class="num">' + N.sgd(x.runSgd) + '</td>' +
          '<td class="num">' + (x.parts.room || x.mine ? N.yen(x.parts.room) + (x.mine ? '<br><span class="small muted">your figure</span>' : x.roomQuoted ? '' : '<br><span class="small muted">estimate</span>') : x.unknown.indexOf('room rate') >= 0 ? '?' : '') + '</td><td class="num">' + N.yen(x.parts.travel) + '</td><td class="num">' + N.yen(x.parts.food) + '</td><td class="num">' + N.yen(x.parts.fees) + (x.coin ? '<br><span class="small muted">with coin wash</span>' : '') + '</td></tr>';
      }).join('') +
      tot('All days', D.daysYen, D.daysYen / D.fx, '') +
      tot('Trip-wide', D.wideYen, null, 'Taxi reserve, luggage, data and disruption reserve. Not tied to a day.') +
      (D.roomGapYen ? tot('Room nights after the last day', D.roomGapYen, null, 'Your plan has more nights than the trip. These nights are in the category table but not in the day list. Check the Nights tab.') : '') +
      (D.otherYen ? tot(D.otherTyped ? 'Your category figures' : 'Not split by day', D.otherYen, null, D.otherTyped ? 'Amounts you typed for whole categories above, not split by day.' : 'The difference between the category lines above and the days below.').replace('<b>' + N.yen(D.otherYen), '<b>' + (D.otherYen > 0 ? '+' : '') + N.yen(D.otherYen)) : '') +
      tot('Ground total', D.groundYen, D.groundYen / D.fx, '') +
      '</tbody></table></div>' + (unk ? '<p class="flag warn small">' + unk + ' day' + (unk === 1 ? ' has' : 's have') + ' an unknown room rate or fare, left out of the totals, the same as in the category table.</p>' : '') + '</div></details>';
  }
  IT.budget = function () {
    var B = N.budget(route, state), ceil = M.budget.ceilingSgd, pct = B.allIn == null ? 0 : Math.min(100, B.allIn / 8000 * 100);
    var groups = {}; B.lines.filter(function (l) { return l.yen !== 0 || ((state.budget.actual || {})[l.id] != null); }).forEach(function (l) { (groups[l.group] = groups[l.group] || []).push(l); });
    var gSum = Object.keys(groups).map(function (g) { return [g, groups[g].reduce(function (a, l) { return a + (l.yen || 0); }, 0)]; }).concat(B.insurance ? [['Insurance', B.insurance * B.fx]] : []).concat(state.budget.flightSgd == null ? [] : [['Flights', state.budget.flightSgd * B.fx]]).sort(function (a, b) { return b[1] - a[1]; }), gMax = gSum[0] ? gSum[0][1] : 1;
    var h = '<section class="panel"><h3>All in</h3><p class="tot">' + (B.allIn == null ? 'Not complete' : N.sgd(B.allIn)) + '</p>' +
      (B.allIn == null ? '<p class="flag warn">Flight cost is unknown, which is not the same as zero. Ground cost is ' + N.sgd(B.groundSgd) + '.</p>' : '<div class="bar" role="img" aria-label="' + N.sgd(B.allIn) + ' against a S$7,000 ceiling"><i style="width:' + pct + '%"></i><span class="lim" style="left:' + (ceil / 8000 * 100) + '%"></span></div><p class="small">' + (B.allIn <= ceil ? N.sgd(ceil - B.allIn) + ' under the S$7,000 ceiling.' : N.sgd(B.allIn - ceil) + ' over the S$7,000 ceiling.') + ' Range ' + N.sgd(B.high) + ' at ¥' + M.budget.fxHigh + ' to ' + N.sgd(B.low) + ' at ¥' + M.budget.fxLow + ' per S$1.</p>') +
      (B.unknown.length ? '<p class="flag warn small">Unknown and left out of the total: ' + esc(B.unknown.join(', ')) + '.</p>' : '') +
      '<ul class="plain sp-cat bud-cat">' + gSum.map(function (g) { return '<li><span>' + esc(g[0] === 'Daily' ? 'Food, daily' : g[0]) + '</span><span class="sp-t one" aria-hidden="true"><i style="width:' + Math.max(1, Math.round(g[1] / gMax * 100)) + '%"></i></span><b class="num">' + N.sgd(g[1] / B.fx) + '</b></li>'; }).join('') + '</ul><p class="small muted">Your own share. Shopping and souvenirs are not in it. Shared bills go in <a href="#/book/split">Split</a>.</p></section>' +
      '<details class="panel bk-fold" data-optkey="bud:rate"><summary><span>Exchange rate and flights</span><small>¥' + esc(state.budget.fx) + ' to S$1' + (state.budget.flightSgd == null ? ', flights unknown' : ', flights ' + N.sgd(+state.budget.flightSgd)) + '</small></summary><div class="bk-fold-in"><div class="two"><div><label class="f" for="fx">Yen per S$1</label><input id="fx" type="number" step="0.1" min="50" max="200" data-bind="fx" value="' + esc(state.budget.fx) + '"><p class="small muted">' + esc(M.budget.fxNote) + '</p></div>' +
      '<div><label class="f" for="fl">Flights, S$ (both legs)</label><input id="fl" type="number" step="0.01" min="0" data-bind="flight" value="' + (state.budget.flightSgd == null ? '' : esc(state.budget.flightSgd)) + '" placeholder="unknown"><p class="small muted">' + (state.budget.flightSgd == null ? 'Unknown.' : 'Actual. ' + esc(M.budget.flightNote)) + '</p><button class="btn small" data-act="flight-unknown">Mark flight cost unknown</button></div></div></div></details>';
    h += '<details class="panel bk-fold bk-save-panel" data-optkey="bud:less"><summary><span>Ways to spend less</span><small>down to about ' + N.sgd(B.lowerSgd) + '</small></summary><div class="bk-fold-in"><p>Do all of these and the total drops to about <b>' + N.sgd(B.lowerSgd) + '</b>.</p><p class="small">At ¥' + B.fx + ' per S$1, these cuts still keep Sado, the wagyu and other food you want, Hatoya and Tokyo.</p><ul class="ticks">' + B.cuts.map(function (c) { return '<li>' + esc(c.label) + ': saves about ' + N.yen(c.yen) + '</li>'; }).join('') + '</ul></div></details>';
    h += '<details class="panel bk-fold" data-optkey="bud:ground"><summary><span>Every cost, line by line</span><small>' + N.yen(B.groundYen) + ', type what you paid</small></summary><div class="bk-fold-in"><p class="small muted">Type what you paid to replace an estimate.</p><div class="cost-groups">' +
      Object.keys(groups).map(function (g) { var gl = groups[g]; return '<details class="cost-group" data-optkey="bud:g:' + esc(g) + '"><summary><b>' + esc(g) + '</b><span class="small muted">' + gl.length + ' line' + (gl.length === 1 ? '' : 's') + '</span><b class="cg-sum">' + N.yen(gl.reduce(function (a, l) { return a + (l.yen || 0); }, 0)) + '</b></summary><table class="tbl tbl-cost"><thead><tr><th>Item</th><th class="num">Yen</th><th>Status</th><th>Actual paid</th></tr></thead><tbody>' + gl.map(function (l) { return '<tr><td>' + esc(l.label) + costNote(l.note) + '</td><td class="num">' + N.yen(l.yen) + '</td><td>' + st(l.status) + '</td><td><label class="vh" for="a-' + esc(l.id) + '">Actual for ' + esc(l.label) + '</label><input id="a-' + esc(l.id) + '" type="number" min="0" step="1" data-bind="actual" data-id="' + esc(l.id) + '" value="' + esc(state.budget.actual[l.id] == null ? '' : state.budget.actual[l.id]) + '"></td></tr>'; }).join('') + '</tbody></table></details>'; }).join('') +
      '<div class="cost-total"><b>Ground total</b><b class="cg-sum">' + N.yen(B.groundYen) + '</b><p class="small">' + N.sgd(B.groundSgd) + ' with insurance S$' + B.insurance + ' <label class="vh" for="ins">Insurance actual S$</label><input id="ins" type="number" min="0" step="1" data-bind="actual" data-id="insurance" placeholder="Insurance S$" value="' + esc(state.budget.actual.insurance == null ? '' : state.budget.actual.insurance) + '"></p></div></div></div></details>';
    h += budgetDays();
    h += '<details class="panel bk-fold" data-optkey="bud:pass"><summary><span>JR East Pass check</span><small>' + esc(B.pass.verdict.split('.')[0]) + '</small></summary><div class="bk-fold-in"><p>Busiest 5 days of JR East fares: <b>' + N.yen(B.pass.five.yen) + '</b> from ' + N.fmt(B.pass.five.from) + ' (pass ' + N.yen(M.budget.pass5) + '). Busiest 10 days: <b>' + N.yen(B.pass.ten.yen) + '</b> from ' + N.fmt(B.pass.ten.from) + ' (pass ' + N.yen(M.budget.pass10) + ').</p><p>' + esc(B.pass.verdict) + '</p><p class="small muted">' + esc(M.budget.passNote) + ' Fares here are planning estimates, so treat this as a first check.</p></div></details>';
    h += '<details class="panel bk-fold" data-optkey="bud:legs"><summary><span>Travel legs compared</span><small>' + route.days.filter(function (x) { return x.transfer; }).length + ' transfers</small></summary><div class="bk-fold-in"><div class="cmp-wrap" tabindex="0" role="region" aria-label="Travel legs"><table class="tbl"><thead><tr><th>Date</th><th>Leg</th><th>Mode</th><th class="num">Time</th><th class="num">Fare</th><th>Status</th></tr></thead><tbody>' +
      route.days.filter(function (x) { return x.transfer; }).map(function (x) { var t = x.transfer; return '<tr><td>' + N.fmt(x.date) + '</td><td>' + esc(t.label) + '</td><td>' + esc(MODE[t.mode] || t.mode || '') + '</td><td class="num">' + (t.min ? hm(t.min) : '') + '</td><td class="num">' + N.yen(t.yen) + '</td><td>' + (t.missing ? st('unknown') : t.firm ? st(t.status) : '<span class="st st-judgement">Estimate</span>') + '</td></tr>'; }).join('') + '</tbody></table></div></div></details>';
    return h;
  };
  IT.laundry = function () {
    var L = route.laundry;
    var h = '<section class="panel"><h3>' + L.washes.length + ' washes, longest gap ' + L.longest + ' days</h3><p class="small">Rule: a washer in the room or a hotel laundry service at least every 5 days, unless that costs a lot more. Then coin laundry at the hotel is fine, as long as you can wash at least every 5 days. Auto plan: wash in the room when it has been 3 days, and use coin laundry on the last night that keeps the gap at 5 days or less. Override any night below.</p>' +
      '<p class="small muted">A hotel laundry service needs a full day there: hand it in at the front desk in the morning and collect it in the evening. Hotels with some way to wash (in the room, a laundry service or coin machines) come at least every ' + (L.longestAccess != null ? L.longestAccess : L.longestInroom) + ' days, so you can wash earlier than planned if you need to.' + '</p>' +
      L.gaps.filter(function (g) { return g.fix; }).map(function (g) { return '<p class="flag warn"><b>' + g.days + '-day gap</b> from ' + N.fmt(g.from) + ' to ' + N.fmt(g.to) + '. ' + esc(g.fix) + '</p>'; }).join('') + '</section>';
    h += '<section class="panel"><div class="cmp-wrap" tabindex="0" role="region" aria-label="Laundry by night"><table class="tbl"><thead><tr><th>Night</th><th>Base</th><th>Laundry</th><th>Plan</th></tr></thead><tbody>' + L.nights.map(function (n) {
      var v = state.wash[n.date] === true ? 'wash' : state.wash[n.date] === false ? 'skip' : 'auto';
      return '<tr' + (n.wash ? ' style="background:var(--ok-bg)"' : '') + '><td>' + N.fmt(n.date) + '</td><td>' + esc(n.block ? N.name(n.block) : 'none') + '</td><td>' + esc(N.facLabel(n.f)) + (n.note ? '<br><span class="small muted">' + esc(n.note) + '</span>' : '') + '</td><td>' + (n.wash ? '<b>Wash</b>' + (n.ownPlan ? ' (your own plan)' : '') + ' ' : '') + (isF() ? '<span class="small muted">' + esc(v === 'wash' ? 'Wash' : v === 'skip' ? 'No wash' : 'Auto') + '</span>' : '<label class="vh" for="w-' + n.date + '">Laundry plan for ' + N.fmt(n.date) + '</label><select id="w-' + n.date + '" data-bind="wash" data-d="' + n.date + '" data-k="w-' + n.date + '"><option value="auto"' + (v === 'auto' ? ' selected' : '') + '>Auto</option><option value="wash"' + (v === 'wash' ? ' selected' : '') + '>Wash</option><option value="skip"' + (v === 'skip' ? ' selected' : '') + '>No wash</option></select>') + '</td></tr>';
    }).join('') + '</tbody></table></div></section>';
    return h;
  };
  var bkFilter = 'all';
  /* What the hotel page says about booking and cancelling. Only shown while that hotel is the one chosen. */
  function bkStay(b) { return b.id.indexOf('stay:') === 0 && route.stays.filter(function (q) { return 'stay:' + q.block === b.id; })[0] || null; }
  function bkRule(b) { var s = bkStay(b), h = s && N.stayOf(s.block, state); return h && (M.stayRules || {})[h.name] || null; }
  function bkMore(b) { var r = (M.bookRules || {})[b.id], c = r && r.club && !b.done && M.clubText; if (!r) return ''; var a = function (u, t) { return ' <a href="' + ea(u) + '" target="_blank" rel="noopener">' + t + '</a>'; }; return (c ? '<p class="bk-rule"><b>Cheaper fare:</b> ' + esc(c.t) + a(c.u, 'Club rules') + '</p>' : '') + '<p class="bk-rule">' + esc(r.t) + a(r.u, 'Cancel rule') + '</p>'; }
  function bkRuleHtml(b) {
    var s = bkStay(b), r = b.done ? null : bkRule(b), t = ''; if (!r) return '';
    if (r.c === 0) t = 'Free to cancel until <b>12:00 on ' + N.fmt(s.checkIn) + '</b>. ';
    else if (r.c) { var d = new Date(s.checkIn + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() - r.c); t = 'Free to cancel until <b>' + N.fmt(d.toISOString().slice(0, 10)) + '</b>. '; }
    return '<p class="bk-rule">' + t + esc(r.p || '') + '</p>';
  }
  /* Open on this day and, where the sale has an hour, at this hour in Japan. */
  function bkIsOpen(b) { var d = b.opens || b.date, t = /^(\d\d:\d\d) JST$/.exec(b.at || ''), td = todayIso(); return !!d && (d < td || d === td && (!t || nowHmJst() >= t[1])); }
  function openNow(L) { return L.filter(function (b) { return !b.done && bkGroup(b) === 'Open now'; }).length; }
  /* The heading a booking sits under: open now, the month it opens, or done. */
  function bkGroup(b) {
    var d = b.opens || b.date; if (b.done) return 'Done'; if (!d) return (bkRule(b) || {}).now ? 'Open now' : 'Any time'; if (bkIsOpen(b)) return 'Open now'; if (b.by) return 'Any time';
    return 'Opens in ' + MONS[+d.slice(5, 7) - 1] + ' ' + d.slice(0, 4);
  }
  function bkFace(b) {
    var est = '', s = b.id.indexOf('stay:') === 0 && route.stays.filter(function (q) { return 'stay:' + q.block === b.id; })[0];
    if (s && !b.price) { var so = N.stayOf(s.block, state); if (so && so.rateYen) est = 'About ' + N.yen(so.rateYen * s.nights) + ' each'; }
    var by = b.done ? '' : !(b.opens || b.date) ? ((bkRule(b) || {}).now ? 'Open now' : '') : bkIsOpen(b) ? 'Open now' : (b.by ? 'Book by ' : 'Book from ') + N.fmt(b.opens || b.date);
    return est || b.url || by ? '<p class="bk-face">' + (by || est ? '<span>' + (by ? '<b class="bk-by">' + by + '</b>' : '') + (by && est ? '<br>' : '') + est + '</span>' : '') + (b.url ? '<a class="btn small" href="' + ea(b.url) + '" target="_blank" rel="noopener" aria-label="' + esc((b.urlText || 'Official page') + ': ' + b.title) + '">' + esc(b.urlText || 'Official page') + '\u00a0\u2197</a>' : '') + '</p>' + bkRuleHtml(b) + bkMore(b) : bkRuleHtml(b) + bkMore(b);
  }
  IT.bookings = function () {
    var allBk = myBookings(), doneN = allBk.filter(function (b) { return b.done; }).length, pct = allBk.length ? Math.round(doneN / allBk.length * 100) : 0;
    var matchesFilter = function (b) {
      if (bkFilter === 'todo') return !b.done;
      if (bkFilter === 'done') return b.done;
      if (bkFilter === 'rooms') return b.kind === 'Room';
      if (bkFilter === 'move') return /^(Car|Ferry|Rail)$/.test(b.kind);
      if (bkFilter === 'act') return /^(Activity|Restaurant|Luggage)$/.test(b.kind);
      return true;
    };
    var bk = allBk.filter(matchesFilter).map(function (b, i) { return { b: b, i: i, k: (b.done ? '9' : '1') + (b.opens || b.date || ((bkRule(b) || {}).now ? '0' : '8')) }; }).sort(function (p, q) { return p.k < q.k ? -1 : p.k > q.k ? 1 : p.i - q.i; }).map(function (q) { return q.b; });
    var bChips = [
      ['all', 'All (' + allBk.length + ')'],
      ['todo', 'To book (' + (allBk.length - doneN) + ')'],
      ['done', 'Done (' + doneN + ')'],
      ['rooms', 'Hotels'],
      ['move', 'Car & Ferries'],
      ['act', 'Activities & Food']
    ];
    return (isF() ? '<p class="flag warn">' + BOOKSPLIT + '</p>' : '') +
      '<section class="panel bk-head"><div class="ds-tl-head"><h3>Booking checklist</h3><span class="ds-prog' + (doneN === allBk.length && allBk.length ? ' all' : doneN ? ' some' : '') + '">' + doneN + ' / ' + allBk.length + ' booked</span></div><div class="bk-bar" aria-hidden="true"><i style="width:' + pct + '%"></i></div><div class="bk-chips" role="group" aria-label="Filter bookings">' + bChips.map(function (c) { return '<button type="button" class="disc-cat-btn' + (bkFilter === c[0] ? ' on' : '') + '" data-act="bk-filter" data-v="' + c[0] + '">' + esc(c[1]) + '</button>'; }).join('') + '</div><p class="small muted" style="margin:6px 0 0">Saved in this browser only. No booking numbers or passport details here. The cancel rules were read on 23 and 24 Dec 2026, so check your own plan before you pay.</p></section>' +
      (bk.length ? '<div class="bk-list">' + bk.map(function (b, bi) {
        return (bi && bkGroup(bk[bi - 1]) === bkGroup(b) ? '' : (bi ? '</div>' + (bkGroup(bk[bi - 1]) === bkGroup(bk[0]) ? '' : '</details>') + '<details class="bk-later" data-optkey="bkg:' + esc(bkGroup(b)) + '"><summary><h4 class="bk-grp">' + bkGroup(b) + ' <small>' + bk.filter(function (q) { return bkGroup(q) === bkGroup(b); }).length + '</small></h4></summary>' : '<h4 class="bk-grp">' + bkGroup(b) + ' <small>' + bk.filter(function (q) { return bkGroup(q) === bkGroup(b); }).length + '</small></h4>') + '<div class="stack">') + '<section class="panel bk-card' + (b.done ? ' done' : '') + '"><div class="row bk-row-top" style="justify-content:space-between;align-items:flex-start"><div><span class="tag">' + esc(b.kind) + '</span> ' + (isF() ? '<span class="tag">' + (b.id === 'car' || b.id === 'fujiq' || b.id.indexOf('ferry:') === 0 || b.id.indexOf('stay:') === 0 && route.stays.some(function (s) { return 'stay:' + s.block === b.id && s.stage === 'r1'; }) || / May$/.test(b.title) && +b.title.match(/(\d+) May$/)[1] <= 30 ? 'All three' : 'YR only') + '</span> ' : '') + st(b.status) + '<h4 style="margin:4px 0">' + esc(b.title) + '</h4><p class="small muted" style="margin:0">' + ((b.opens || b.date) && !b.done && /opens/i.test(b.when) ? '' : '<b>When:</b> ' + esc(b.when)) + (b.price ? ' \u00b7 Paid ' + N.yen(+b.price) : '') + '</p></div>' +
          '<button class="btn small ' + (b.done ? 'st-use' : '') + '" data-act="bk-done" data-id="' + esc(b.id) + '" data-k="bk-' + esc(b.id) + '" aria-pressed="' + b.done + '">' + (b.done ? 'Done' : 'Mark done') + '</button></div>' +
          bkFace(b) + '<details class="bk-row-det" data-optkey="bkrow:' + esc(b.id) + '"' + (b.price || b.memo ? ' open' : '') + '><summary>Notes and price paid</summary><div class="bk-det-in"><p class="small">' + esc(b.note) + '</p>' +
          '<div class="two"><div><label class="f" for="bp-' + esc(b.id) + '">Price paid (yen)</label><input id="bp-' + esc(b.id) + '" type="number" min="0" data-bind="bk-price" data-id="' + esc(b.id) + '" value="' + esc(b.price || '') + '"></div><div><label class="f" for="bm-' + esc(b.id) + '">Private note</label><input id="bm-' + esc(b.id) + '" type="text" data-bind="bk-memo" data-id="' + esc(b.id) + '" value="' + esc(b.memo) + '"></div></div></div></details></section>';
      }).join('') + '</div>' + (bkGroup(bk[bk.length - 1]) === bkGroup(bk[0]) ? '' : '</details>') + '</div>' : '<section class="panel"><p class="small muted">No bookings match that filter.</p></section>');
  };
  IT.export = function () {
    var mdText = N.exportMd(route, state, { includePrivate: state.privateExport });
    return '<section class="panel"><h3>Markdown export</h3><p>Self-contained plan for another planning round or another AI: dates, flights, nights, the dated day plan, choices and tradeoffs, your places, Maps links, legs and backups, bookings, laundry, budget and sources.</p>' +
      '<label class="row" style="gap:10px"><input type="checkbox" data-bind="private" ' + (state.privateExport ? 'checked' : '') + ' style="width:24px;height:24px"> Include my private notes</label>' +
      '<div class="row" style="margin:10px 0"><button class="btn primary" data-act="dl-md">Download Markdown</button><button class="btn" data-act="copy-md">Copy Markdown</button></div>' +
      '<label class="f" for="mdout">Preview (select all and copy if the buttons are blocked)</label><textarea id="mdout" readonly rows="14">' + esc(mdText) + '</textarea></section>' +
      '<section class="panel"><h3>Backup and restore</h3><p class="small">A JSON backup holds your choices, nights, picks, custom places, notes and budget entries.</p><div class="row"><button class="btn" data-act="dl-json">Download JSON backup</button><label class="btn" for="imp">Import a backup</label><input id="imp" type="file" accept="application/json,.json" data-bind="import" class="vh"></div></section>' +
      '<section class="panel"><h3>Undo and reset</h3><div class="row"><button class="btn" data-act="undo">Undo last change</button><button class="btn danger" data-act="reset">Reset to the clean draft</button></div></section>';
  };

  var discKey = '', discN = 40, discFOpen = false;
  /* Phones open a day in a calm view. The edit controls appear after "Edit day". Wider screens always show them. */
  /* The side bar on a computer: full, or icons only. The choice stays on this device (nb-rail). */
  function setRail(min, keep) {
    var b = document.querySelector('.rail-b');
    document.documentElement.classList.toggle('rail-min', min);
    if (keep) try { localStorage.setItem('nb-rail', min ? 'min' : 'open'); } catch (e) { /* private window */ }
    if (b) { b.setAttribute('aria-expanded', String(!min)); b.querySelector('.rl').textContent = min ? 'Show menu' : 'Hide menu'; }
    if (keep) window.dispatchEvent(new Event('resize'));
  }
  setRail(document.documentElement.classList.contains('rail-min'));
  function daysEdit() { try { return localStorage.getItem('nb-days-edit') === '1'; } catch (e) { return false; } }
  /* ---------- the whole drive (12 Dec 2026) ---------- */
  /* Every day with the car on one map: the real road lines (OSRM shapes built into data/drive-geo.js by tools/build_drive.js),
     the ferries dashed, the trains in and out dotted, the beds numbered. A tap on a day in the list, or on its line, picks it out. */
  var driveSel = null, driveMap = null;
  function decodeLine(s) {
    var pts = [], i = 0, la = 0, ln = 0;
    function one() { var r = 0, sh = 0, b; do { b = s.charCodeAt(i++) - 63; r |= (b & 31) << sh; sh += 5; } while (b >= 32); return r & 1 ? ~(r >> 1) : r >> 1; }
    while (i < s.length) { la += one(); ln += one(); pts.push([la / 1e5, ln / 1e5]); }
    return pts;
  }
  function driveDays() {
    var G = window.NB_DRIVE || { pins: {}, seg: {} };
    return N.drivePath(route, state, G.pins).map(function (d) {
      var kmT = 0, minT = 0, miss = 0, modes = {}, x = route.days[d.i], leg = x && x.transfer && !x.transfer.missing ? x.transfer.leg : null;
      d.hops.forEach(function (h) {
        if (h.k !== 'walk') modes[h.k] = 1;
        if (h.k === 'car') {
          var s = G.seg[h.key];
          if (s) { h.seg = s; kmT += s.km; minT += s.min; }
          else {
            miss++;
            if (h.a && h.b && h.a.lat != null && h.b.lat != null) {
              var eKm = N.km(h.a.lat, h.a.lng, h.b.lat, h.b.lng) * 1.32;
              kmT += eKm;
              minT += eKm / 45 * 60;
            }
          }
        }
      });
      var steps = leg ? leg.steps : [], ferry = steps.filter(function (s) { return tmKind(s.mode) === 'ferry' && s.dep && s.arr; })[0];
      var rail = steps.filter(function (s) { return tmKind(s.mode) !== 'walk' && tmKind(s.mode) !== 'car'; });
      d.km = kmT; d.drive = minT ? Math.round(minT * 1.25 / 5) * 5 : 0; d.miss = miss; d.modes = modes;
      d.ferryTxt = ferry ? 'Car ferry ' + ferry.from + ' ' + ferry.dep + ' to ' + ferry.to + ' ' + ferry.arr + '.' : (x && x.transfer && x.transfer.mode === 'ferry' && x.transfer.label ? x.transfer.label + '.' : '');
      d.trainTxt = !d.carAM && rail.length && rail[0].dep && rail[rail.length - 1].arr ? 'Train from ' + rail[0].from + ' ' + rail[0].dep + ', at ' + rail[rail.length - 1].to + ' ' + rail[rail.length - 1].arr + ', then the car.' : '';
      d.backTxt = x && x.date === '2027-06-03' ? (yrAway() ? 'After the Ito drop, YR drives the car to Narita (about 197 km and 4 h 10 min) and returns it there by 13:30 on 4 June.' : 'YR leaves Ito by ' + yrLeave() + ' on 4 June and returns the car at Narita by 13:30. It is about 197 km and 4 h 10 min.') : !d.carPM ? 'The car goes back at ' + (d.pts.filter(function (p) { return p.kind === 'station'; }).pop() || { name: 'the station' }).name + (x && x.night ? ', then the train on to ' + N.name(x.night.block) + '.' : '.') : '';
      return d;
    });
  }
  function lineKey(k, txt) {
    var sw = { car: '<line x1="2" y1="5" x2="34" y2="5" stroke-width="4"/>', ferry: '<line x1="2" y1="5" x2="34" y2="5" stroke-width="3.5" stroke-dasharray="7 5"/>', train: '<line x1="3" y1="5" x2="33" y2="5" stroke-width="4" stroke-dasharray="0.1 7"/>' }[k];
    return '<li><svg viewBox="0 0 36 10" aria-hidden="true" style="stroke:' + TM[k].c + ';stroke-linecap:round;fill:none">' + sw + '</svg>' + txt + '</li>';
  }
  /* ---------- important dates (12 Dec 2026) ----------
     Every date that needs action, in order: when bookings and train seats open, free cancellation
     deadlines and things to watch for, then the fixed points of the trip. Built from the bookings, the train legs, the events and
     the ticket tips, so the list follows the route choices. Ticks share the booking ticks and stay in this browser. */
  var MONS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  function tipOf(t) { return TIPS.filter(function (x) { return x.t === t; })[0] || {}; }
  /* The date and time in Japan, so a 10:00 JST sale reads right from Singapore too. */
  function todayIso() { return new Date(Date.now() + 9 * 36e5).toISOString().slice(0, 10); }
  function nowHmJst() { return new Date(Date.now() + 9 * 36e5).toISOString().slice(11, 16); }
  function isOpen(q, td) { var tm = /^(\d\d:\d\d) JST$/.exec(q.t || ''); return !!(q.act && q.d && (q.d < td || (q.d === td && (!tm || nowHmJst() >= tm[1])))); }
  /* JR sells seats from the same date one month before. When that date does not exist (31 May), sales start on the 1st. */
  function monthBefore(isoS) {
    var y = +isoS.slice(0, 4), m = +isoS.slice(5, 7) - 1, dd = +isoS.slice(8, 10), py = m ? y : y - 1, pm = m ? m - 1 : 11, last = new Date(Date.UTC(py, pm + 1, 0)).getUTCDate();
    return dd > last ? isoS.slice(0, 8) + '01' : py + '-' + String(pm + 1).padStart(2, '0') + '-' + String(dd).padStart(2, '0');
  }
  function trainItem(id, bid, d, rides, extra) {
    var sale = monthBefore(d), wkday = [1, 2, 3, 4, 5].indexOf(N.wd(d)) >= 0, jr = rides.filter(function (q) { return !q.keisei; }), lines = [], half = '', shin = jr.some(function (q) { return q.shin; });
    var jre = jr.some(function (q) { return !q.jrc; }), jrc = jr.some(function (q) { return q.jrc; });
    if (jr.length) lines.push((shin ? 'Seats go on sale ' + N.fmt(sale, true) + ' at 10:00 JST, one month before.' : 'Reserved seats open about one month before, so from ' + N.fmt(sale, true) + '. Check the time on Eki-net.') + (jre && shin ? ' Eki-net takes requests from ' + N.fmt(N.add(sale, -7)) + ' at 14:00 and books them when sales open, without a promise of a seat.' : '') + (jrc ? ' Book the Tokaido Shinkansen on Smart EX.' : ''));
    (extra || []).forEach(function (l) { lines.push(l); });
    var title = 'Train seats for ' + N.fmt(d) + ': ' + rides.map(function (q) { return q.svc + ' ' + String(q.from || '').replace(/\s*\(JR\)/, '') + ' to ' + String(q.to || '').replace(/\s*\(JR\)/, ''); }).join(', then ');
    return { id: id, bid: bid, d: jr.length ? sale : d, t: jr.length && shin ? '10:00 JST' : '', k: jr.length ? 'Seats on sale' : 'Book seats', half: half, title: title, lines: lines, url: jre ? 'https://www.eki-net.com/en/jreast-train-reservation/Top/Index' : jrc ? 'https://smart-ex.jp/en/' : '', st: shin ? 'official-latest' : 'unverified', act: true, href: '#/itinerary/days/' + d, hrefT: 'The day card' };
  }
  var NBKI = null;
  function SK() { return NBKI || (NBKI = window.NBK({ N: N, M: M, esc: esc, lsGet: lsGet, lsSet: lsSet, toast: toast, route: function () { return route; } })); }
  function datesList() {
    var F = isF(), T0 = M.trip.start, T1 = F ? '2027-06-04' : M.trip.end, out = [], any = [], skip = { ekinet: 1 };
    myBookings().forEach(function (b) {
      if (skip[b.id]) return;
      if (!b.date) { any.push(b); return; }
      out.push({ id: b.id, bid: b.id, d: b.opens || b.date, t: b.at || '', k: b.by ? 'Book by this day' : b.status === 'booked' ? 'Paid booking' : b.kind === 'Luggage' ? 'Send luggage' : 'Booking opens', title: b.title, lines: [b.when, b.note], url: b.url, st: b.status, act: true, done: b.done });
    });
    /* Long trains: one row a day, dated on the seat sale. */
    var sky = tipOf('Buy the Skyliner online'), pk = tipOf('Cheaper ways from Tokyo to Shizuoka'), usedJrc = false;
    route.days.forEach(function (x) {
      if (x.date > T1) return;
      var t = x.transfer, steps = (t && !t.missing && t.leg && t.leg.steps || []).slice(), rides = [];
      (x.legs || []).forEach(function (l) { if (!(t && t.leg && t.leg.id === l.id)) steps = steps.concat(l.steps || []); });
      steps.forEach(function (s) {
        var allres = /^Resort Shirakami/.test(s.service || '');
        if (!/shinkansen|limited-express/.test(s.mode || '') && !allres) return;
        var svc = (s.service || '').replace(/\s+for\s+.*$/, ''), keisei = /Keisei/.test(s.operator || '') || /^Skyliner/.test(svc), jrc = /^(Kodama|Hikari|Nozomi)/.test(svc);
        if (jrc) usedJrc = true;
        rides.push({ svc: svc, from: s.from, to: s.to, shin: s.mode === 'shinkansen', keisei: keisei, jrc: jrc, allres: allres });
      });
      if (!rides.length) return;
      var extra = [];
      if (rides.some(function (q) { return q.allres; })) extra.push('The Resort Shirakami runs with reserved seats only, so book a seat even for a short hop. Check this and the seat fee on Eki-net.');
      if (rides.some(function (q) { return q.keisei; }) && sky.b) extra.push(sky.b + ' How early it sells is not stated.');
      if (rides.some(function (q) { return /^Kodama/.test(q.svc); }) && [1, 2, 3, 4].indexOf(N.wd(x.date)) >= 0 && pk.b && !F) extra.push(pk.b);
      out.push(trainItem('train:' + x.date, F && x.date === T0 ? 'f-arrive' : null, x.date, rides, extra));
    });
    var smx = tipOf('Tokaido Shinkansen: no paper pickup from April 2027');
    if (usedJrc && smx.b && !F) out.push({ id: 'smartex-qr', d: '2027-04-01', k: 'Rule change', title: 'Tokaido Shinkansen: board with a QR ticket or an IC card', lines: [smx.b], url: smx.src, st: smx.st });
    /* Free cancellation deadlines, when the listing for a chosen room states one. */
    route.stays.forEach(function (s0) {
      var h = N.stayOf(s0.block, state), m = /free cancellation (?:before|until) (\d{1,2}) (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)/i.exec((h && h.rateNote) || '');
      if (!m || s0.checkIn > T1) return;
      var mi = MONS.map(function (q) { return q.slice(0, 3).toLowerCase(); }).indexOf(m[2].toLowerCase()), dd = (mi >= 9 ? '2026' : '2027') + '-' + String(mi + 1).padStart(2, '0') + '-' + String(+m[1]).padStart(2, '0');
      out.push({ id: 'cancel:' + s0.block, d: dd, k: 'Free cancel ends', title: h.name + ', from ' + N.fmt(s0.checkIn), lines: ['The listing said free cancellation before ' + m[1] + ' ' + m[2] + ' when it was checked. Your own booking may differ, so check it.'], url: h.booking, st: h.rateStatus });
    });
    /* Fixed points of the trip. */
    if (!F) {
      var o = M.trip.out, rt = M.trip.ret;
      out.push({ id: 'fly-out', d: o.date, t: o.dep, k: 'On the trip', title: 'Fly out: ' + o.flight + ', ' + o.from + ' to ' + o.to, lines: ['Leaves ' + o.dep + ' on ' + N.fmt(o.date) + ', which is the night of ' + N.fmt(N.add(o.date, -1)) + '. Lands ' + o.arr + '.'] });
      out.push({ id: 'fly-home', d: rt.date, t: rt.dep, k: 'On the trip', title: 'Fly home: ' + rt.flight + ', ' + rt.from.replace(/\s*\(.*\)/, '') + ' to ' + rt.to, lines: [M.trip.airport] });
    }
    out.push({ id: 'car-return', d: '2027-06-04', t: '13:30 JST', k: 'On the trip', title: 'YR returns the car at Narita', lines: [yrAway() ? 'YR leaves Ito on 3 June and flies at ' + yrFly() + ' on 4 June.' : 'YR leaves Ito by ' + yrLeave() + ' on 4 June and flies at ' + yrFly() + '.'].concat(!isF() && DC().yr().air ? [] : ['The flight is not filled in yet, so 16:00 is only the plan. ' + (isF() ? 'Tell Ben the real flight.' : 'It goes on Your choices.')]) });
    route.days.forEach(function (x) {
      var t = x.transfer, fs = t && !t.missing && t.leg ? t.leg.steps.filter(function (s) { return s.mode === 'ferry'; })[0] : null;
      if (fs && x.date <= T1) out.push({ id: 'ferry-day:' + x.date, d: x.date, t: fs.dep + ' JST', k: 'On the trip', title: 'Ferry ' + fs.dep + ', ' + fs.from + ' to ' + fs.to, lines: [fs.service + '.'], href: '#/itinerary/days/' + x.date, hrefT: 'The day card' });
      else if (t && !t.missing && t.mode === 'ferry' && t.label && x.date <= T1) out.push({ id: 'ferry-day:' + x.date, d: x.date, k: 'On the trip', title: t.label, lines: [t.estNote], href: '#/itinerary/days/' + x.date, hrefT: 'The day card' });
    });
    /* Events on your dates, and their programmes to watch for. */
    (M.events || []).forEach(function (ev) {
      var days = route.days.filter(function (x) { return x.date >= T0 && x.date <= T1 && (ev.date ? x.date === ev.date : ev.weekday != null && x.wd === ev.weekday && x.places.indexOf(ev.place) >= 0); });
      days.forEach(function (x) {
        var inP = x.places.indexOf(ev.place) >= 0;
        out.push({ id: 'ev:' + ev.id + ':' + x.date, d: x.date, k: 'Event', title: ev.title, lines: [ev.note, inP ? 'It is in your plan that day.' : 'Not in your plan. ' + (ev.fix || '').replace(/\s*Explicit opt-in only\.?/, '')], st: ev.status, href: P[ev.place] ? placeHref(ev.place) : '', hrefT: 'The place page' });
      });
      var due = /due around (January|February|March|April|May|June|July|August|September|October|November|December) (\d{4})/.exec(ev.note || '');
      if (due && days.length) out.push({ id: 'watch:' + ev.id, m: due[2] + '-' + String(MONS.indexOf(due[1]) + 1).padStart(2, '0'), k: 'Watch', title: 'The 2027 programme for the ' + ev.title, lines: [ev.note], st: ev.status, act: true });
    });
    /* Facts that get an answer on a known date (days-1222.js, watch). */
    (M.watch || []).forEach(function (w) {
      if (route.days.some(function (x) { return x.date <= T1 && w.need.some(function (id) { return x.places.indexOf(id) >= 0; }); })) out.push({ id: 'look:' + w.id, d: w.d, m: w.m, k: w.k || 'Look again', title: w.t, lines: [w.l], url: w.u, act: true });
    });
    if (!F) (M.calendar || []).forEach(function (c) { if (c.level === 'warn' && c.from && c.from >= T0 && c.from <= T1) out.push({ id: 'cal:' + c.id, d: c.from, k: 'Good to know', title: c.title, lines: [c.body], st: c.status }); });
    out.forEach(function (q) { q.key = (q.d || q.m + '-00') + ' ' + (q.t || '99:99'); if (q.act) { q.tick = q.bid || 'date:' + q.id; var bs = state.bookings[q.tick] || {}; q.done = bs.done == null ? !!(q.done || q.st === 'booked') : !!bs.done; } });
    out.sort(function (a, b) { return a.key < b.key ? -1 : a.key > b.key ? 1 : 0; });
    return { items: out, any: any, T0: T0, T1: T1 };
  }
  function dRel(td, d) { var n = N.diff(td, d); return n === 0 ? 'Today' : n === 1 ? 'Tomorrow' : n > 1 ? 'In ' + n + ' days' : n === -1 ? 'Yesterday' : (-n) + ' days ago'; }
  var DK = { 'Booking opens': 'open', 'Paid booking': 'trip', 'Seats on sale': 'open', 'Send luggage': 'open', 'Free cancel ends': 'dead', 'Watch': 'watch', 'Look again': 'watch', 'Rule change': 'watch', 'On the trip': 'trip', 'Event': 'ev', 'Good to know': 'watch' };
  function dRow(q, td, nx) {
    var f = q.d ? N.fmt(q.d).split(' ') : null, now = isOpen(q, td) && !q.done;
    var hasDet = q.lines.filter(Boolean).length || q.url || q.href || q.st;
    return '<li class="dt-row' + (q.done ? ' done' : '') + (q.id === nx ? ' next' : '') + '" id="dt-' + esc(q.id.replace(/[^\w-]/g, '-')) + '">' +
      '<div class="dt-date">' + (f ? '<b>' + f[1] + '</b><span>' + f[0] + '</span>' : '<span>About</span><b class="m">' + MONS[+q.m.slice(5, 7) - 1].slice(0, 3) + '</b>') + '</div>' +
      '<div class="dt-body"><p class="dt-meta">' + (q.id === nx ? '<span class="tag k-next">Next</span>' : '') + '<span class="tag k-' + (DK[q.k] || 'open') + '">' + esc(q.k) + '</span>' +
      '<span class="dt-rel">' + (q.d ? (now ? (q.k === 'Look again' ? 'Look now, since ' : 'Open now, since ') + N.fmt(q.d) : dRel(td, q.d)) : 'Sometime in ' + MONS[+q.m.slice(5, 7) - 1]) + (q.t ? ', ' + esc(q.t) : '') + '</span></p>' +
      '<h4>' + esc(q.title) + '</h4>' +
      (hasDet ? '<details class="dt-row-more" data-optkey="dtrow:' + esc(q.id) + '"><summary>Details &amp; links</summary><div class="dt-more-in">' + q.lines.filter(Boolean).map(function (l) { return '<p class="small">' + esc(l) + '</p>'; }).join('') +
      (q.url || q.href || q.st ? '<p class="small dt-links">' + (q.url ? '<a href="' + ea(q.url) + '" target="_blank" rel="noopener">Official page\u00a0\u2197</a>' : '') + (q.href ? '<a href="' + ea(q.href) + '">' + esc(q.hrefT) + '</a>' : '') + st(q.st) + '</p>' : '') + '</div></details>' : '') + '</div>' +
      (q.tick ? '<button class="btn small' + (q.done ? ' st-use' : '') + '" data-act="bk-done" data-id="' + esc(q.tick) + '" data-k="dt-' + esc(q.tick) + '" aria-pressed="' + q.done + '">' + (q.done ? 'Done' : 'Mark done') + '</button>' : '') + '</li>';
  }
  function dGroup(list, td, nx, openFirst, secPrefix) {
    var groups = [], byKey = {};
    list.forEach(function (q) {
      var k = q.d ? q.d.slice(0, 7) : q.m;
      if (!byKey[k]) { byKey[k] = { k: k, items: [] }; groups.push(byKey[k]); }
      byKey[k].items.push(q);
    });
    return groups.map(function (g, idx) {
      var label = MONS[+g.k.slice(5, 7) - 1] + ' ' + g.k.slice(0, 4);
      var todo = g.items.filter(function (q) { return q.act && !q.done; }).length;
      return '<details class="dt-folder" data-optkey="dtmon:' + esc((secPrefix || '') + g.k) + '"' + '' + '><summary class="dt-mon"><span>' + esc(label) + '</span><small>' + g.items.length + ' item' + (g.items.length === 1 ? '' : 's') + (todo ? ' \u00b7 ' + todo + ' to act' : '') + '</small></summary><ul class="dt-list">' + g.items.map(function (q) { return dRow(q, td, nx); }).join('') + '</ul></details>';
    }).join('');
  }
  VIEWS.dates = function () {
    var D = datesList(), td = todayIso(), F = isF(), it = D.items;
    var nowL = it.filter(function (q) { return isOpen(q, td) && q.d < D.T0; });
    var pre = it.filter(function (q) { return nowL.indexOf(q) < 0 && (q.d ? q.d < D.T0 : q.m <= D.T0.slice(0, 7)); }), dur = it.filter(function (q) { return nowL.indexOf(q) < 0 && pre.indexOf(q) < 0; });
    var nxq = it.filter(function (q) { return q.act && !q.done && (q.d ? q.d >= td : q.m >= td.slice(0, 7)); })[0], nx = nxq ? nxq.id : '';
    var open = nowL.filter(function (q) { return !q.done; }).length;
    var html = '<h2 class="vh">Important dates</h2>' + bookNav('dates', 'seg') + '<section class="panel dt-head"><p class="eyebrow">Before you fly and on the trip</p><h2>Important dates</h2>' +
      '<p>Open each month folder below when you need details. Key action items appear first. Times are Japan time (JST), 1 hour ahead of SGT.</p>' +
      (open ? '<p class="dt-sum"><b>' + open + ' booking' + (open > 1 ? 's are' : ' is') + ' open now.</b> ' + (open > 1 ? 'They are' : 'It is') + ' at the top.</p>' : '') +
      '<div class="row"><button class="btn primary" data-act="dates-ics">Download dated reminders (.ics)</button><a class="btn quiet" href="#/book">All bookings</a></div>' +
      '<p class="small muted">Includes ' + D.items.length + ' dated reminders and seat sale alerts for Google, Apple and Outlook calendars.</p></section>';
    var opn = isF() ? 0 : openNow(myBookings()); if (opn) html += '<section class="panel dt-next-card"><p class="eyebrow">Open now</p><h3>' + opn + (opn === 1 ? ' booking' : ' bookings') + ' you can make today</h3><p class="small">Choose your route and hotels first, because they change this list.</p><p class="row"><a class="btn small primary" href="#/book">Open bookings</a></p></section>';
    if (nxq) {
      html += '<section class="panel dt-next-card"><p class="eyebrow">Next date</p><h3>' + esc(nxq.title) + '</h3><p class="small"><b>' + (nxq.d ? N.fmt(nxq.d, true) + ' (' + dRel(td, nxq.d) + ')' : 'About ' + MONS[+nxq.m.slice(5, 7) - 1] + ' ' + nxq.m.slice(0, 4)) + '</b>' + (nxq.t ? ', ' + esc(nxq.t) : '') + '</p>' +
        (nxq.url ? '<p class="row"><a class="btn small primary" href="' + ea(nxq.url) + '" target="_blank" rel="noopener">' + (nxq.k === 'Look again' ? 'Open the page' : 'Open booking page') + '\u00a0\u2197</a>' + (nxq.tick ? '<button class="btn small" data-act="bk-done" data-id="' + esc(nxq.tick) + '" aria-pressed="' + nxq.done + '">Mark done</button>' : '') + '</p>' : '') + '</section>';
    }
    if (nowL.length) html += '<section class="panel dt-sec"><h3>Open now</h3><p class="small muted">These opened before today. Book them when you are ready.</p>' + dGroup(nowL, td, nx, true, 'now:') + '</section>';
    if (pre.length) html += '<section class="panel dt-sec"><h3>Before you fly</h3>' + dGroup(pre, td, nx, !nowL.length, 'pre:') + '</section>';
    if (dur.length) html += '<section class="panel dt-sec"><h3>During the trip</h3><p class="small muted">' + N.fmt(D.T0) + ' to ' + N.fmt(D.T1) + '.' + (isF() ? '' : ' Bookings for the later days open while you travel.') + '</p>' + dGroup(dur, td, nx, false, 'dur:') + '</section>';
    var rooms = D.any.filter(function (b) { return /^stay:/.test(b.id); }), other = D.any.filter(function (b) { return !/^stay:/.test(b.id); }), rDone = rooms.filter(function (b) { return b.done; }).length;
    var checkEnd = F && route.days.some(function (x) { return x.date === '2027-06-03'; }) ? '2027-06-04' : route.stays.reduce(function (a, s) { return s.checkOut > a ? s.checkOut : a; }, D.T0);
    if (D.any.length) html += '<section class="panel dt-sec"><h3>No set date</h3><p class="small muted">These have no opening date. Book them any time.</p><ul class="dt-list any">' +
      (rooms.length ? '<li class="dt-row' + (rDone === rooms.length ? ' done' : '') + '"><div class="dt-body"><p class="dt-meta"><span class="tag k-open">Rooms</span></p><h4>Your ' + rooms.length + ' rooms, ' + N.fmt(D.T0) + ' to ' + N.fmt(checkEnd) + '</h4><p class="small">' + rDone + ' of ' + rooms.length + ' ticked as booked. Book them early' + (F ? '.' : ', the Tokyo nights first, as the Singapore school holidays start on 29 May.') + '</p></div><a class="btn small" href="#/book">Open bookings</a></li>' : '') + other.map(function (b) {
      return '<li class="dt-row' + (b.done ? ' done' : '') + '"><div class="dt-body"><p class="dt-meta"><span class="tag k-open">' + esc(b.kind) + '</span></p><h4>' + esc(b.title) + '</h4><p class="small">' + esc(b.when) + '</p></div><button class="btn small' + (b.done ? ' st-use' : '') + '" data-act="bk-done" data-id="' + esc(b.id) + '" data-k="dt-' + esc(b.id) + '" aria-pressed="' + b.done + '">' + (b.done ? 'Done' : 'Mark done') + '</button></li>';
    }).join('') + '</ul></section>';
    var jp = (M.calendar || []).filter(function (c) { return c.id === 'jp-none'; })[0];
    if (jp) html += '<section class="panel"><h3>' + esc(jp.title) + '</h3><p class="small">' + esc(jp.body) + '</p></section>';
    return html;
  };
  function datesIcs() {
    var D = datesList(), now = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
    var ie = function (s) { return String(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r\n|\r|\n/g, '\\n'); };
    var fold = function (l) { var o = '', n = 0; Array.from(l).forEach(function (ch) { var c = ch.codePointAt(0), w = c < 128 ? 1 : c < 2048 ? 2 : c < 65536 ? 3 : 4; if (n + w > 72) { o += '\r\n '; n = 1; } o += ch; n += w; }); return o; };
    var ev = D.items.map(function (q) {
      var d = q.d || q.m + '-01', tm = /^(\d\d):(\d\d) (JST|SGT)$/.exec(q.t || ''), L0 = ['BEGIN:VEVENT', 'UID:' + q.id.replace(/[^\w-]/g, '-') + '@northbound-planner', 'DTSTAMP:' + now];
      if (tm) { var u = new Date(Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10), +tm[1] - (tm[3] === 'SGT' ? 8 : 9), +tm[2])); L0.push('DTSTART:' + u.toISOString().replace(/[-:]/g, '').replace(/\.\d+/, ''), 'DURATION:PT30M'); }
      else L0.push('DTSTART;VALUE=DATE:' + d.replace(/-/g, ''), 'DTEND;VALUE=DATE:' + N.add(d, 1).replace(/-/g, ''));
      L0.push('SUMMARY:' + ie((q.m ? 'This month: ' : '') + q.k + ': ' + q.title), 'DESCRIPTION:' + ie(q.lines.filter(Boolean).join('\n') + (q.url ? '\n' + q.url : '')));
      if (tm && q.act) L0.push('BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + ie(q.title), 'TRIGGER:-PT30M', 'END:VALARM');
      L0.push('END:VEVENT');
      return L0.map(fold).join('\r\n');
    });
    return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Northbound//Important dates//EN', 'CALSCALE:GREGORIAN', 'X-WR-CALNAME:Japan 2027 dates'].join('\r\n') + '\r\n' + ev.join('\r\n') + '\r\nEND:VCALENDAR\r\n';
  }
  VIEWS.drive = function () {
    var D = driveDays(), html = daysNav('drive') + '<h2 class="vh">The whole drive</h2>';
    if (!D.length) return html + '<section class="panel"><p>This route has no days with the car.</p></section>';
    var kmT = 0, drv = 0, miss = 0, fer = 0, sta = [];
    D.forEach(function (d) { kmT += d.km; drv += d.drive; miss += d.miss; d.hops.forEach(function (h) { if (h.k === 'ferry') fer++; }); d.pts.forEach(function (p) { if (p.kind === 'station') sta.push(p.name); }); });
    var a = D[0], z = D[D.length - 1], from = sta[0] || a.from || (a.pts[0] && (a.pts[0].name || N.name(a.pts[0].block))) || 'Narita', to = sta.length > 1 ? sta[sta.length - 1] : z.to;
    html += '<section class="panel drive-h"><p class="eyebrow">' + N.fmt(a.date) + ' to ' + N.fmt(z.date) + ' 2027</p><h2>The whole drive</h2>' +
      '<p class="lede">One car from ' + esc(from) + (z.date === '2027-06-03' ? ', back to Narita Airport on 4 June after the Ito drop' : ' to ' + esc(to)) + (fer ? ', and the car rides ' + (fer === 2 ? 'both ferries, to Sado and back.' : fer === 1 ? 'one ferry.' : fer + ' ferries.') : '.') + ' Tap a day to see it on the map.</p>' + (z.date === '2027-06-03' ? '<p class="small muted">The distance and the map stop at Ito. YR\'s solo drive back to Narita (about 197 km and 4 h 10 min) is not in them, and its fuel and tolls are excluded from Ben\'s share.</p>' : '') +
      '<p class="stats"><span><b>' + Math.round(kmT).toLocaleString('en-US') + '</b> km by car</span><span><b>' + hm(drv).trim() + '</b> of driving</span>' + (fer ? '<span><b>' + fer + '</b> car ferr' + (fer === 1 ? 'y' : 'ies') + '</span>' : '') + '<span><b>' + D.length + '</b> days</span></p></section>';
    var items = D.map(function (d) {
      var ic = ['train', 'car', 'ferry'].filter(function (k) { return d.modes[k]; }).map(function (k) { return '<span class="lmt" style="--tc:' + TM[k].c + '">' + tmIcon(k) + '<span class="vh">' + TM[k].w + '</span></span>'; }).join('');
      var paceChip = d.modes.ferry ? '<span class="dr-chip ferry">Ferry day</span>' : d.drive >= 240 ? '<span class="dr-chip long">Long drive</span>' : d.drive >= 150 ? '<span class="dr-chip mod">Moderate</span>' : '<span class="dr-chip light">Light</span>';
      var line = (d.km ? Math.round(d.km) + ' km by car, about ' + hm(d.drive).trim() + ' of driving without traffic' : 'No driving') + (d.miss ? ' (rough for ' + d.miss + (d.miss === 1 ? ' leg' : ' legs') + ')' : '') + '.';
      var more = [d.trainTxt, d.ferryTxt, d.backTxt].filter(Boolean).join(' ');
      return '<li data-d="' + d.date + '"' + (driveSel === d.date ? ' class="on"' : '') + '><button type="button" class="dd" data-act="drive-day" data-d="' + d.date + '" data-k="dd-' + d.date + '" aria-pressed="' + (driveSel === d.date) + '">' +
        '<span class="dd-d">' + N.fmt(d.date) + '<span class="dd-n">Day ' + (d.i + 1) + '</span>' + paceChip + '</span><span class="dd-r">' + esc(d.from === d.to ? 'Day out from ' + d.from : d.from + ' to ' + d.to) + '</span>' +
        '<span class="dd-m">' + ic + '<span>' + esc(line) + '</span></span>' + (more ? '<span class="dd-x">' + esc(more) + '</span>' : '') + '</button>' +
        '<a class="dd-go" href="#/itinerary/days/' + d.date + '">Open ' + N.fmt(d.date) + '</a></li>';
    }).join('');
    var narita = D.some(function (d) { return d.pts.some(function (p) { return p.kind === 'airport'; }); });
    html += '<div class="drive-wrap"><div class="dmap-box"><div class="dmap" data-dmap="1" role="region" aria-label="Map of the whole drive"></div>' +
      '<ul class="dkey">' + lineKey('car', 'Car, on the real roads') + (fer ? lineKey('ferry', 'Car ferry') : '') + lineKey('train', 'Train, drawn straight') +
      '<li><span class="dkn">1</span>Where you sleep, in order</li>' + '<li><span class="dks"></span>Narita pickup, then Ito drop</li></ul>' +
      '</div>' +
      '<div class="dlist-box"><div class="row dlist-top"><h3>Day by day</h3><button type="button" class="btn small" data-act="drive-all" data-k="drive-all"' + (driveSel ? '' : ' disabled') + '>Show the whole drive</button></div><ol class="dlist">' + items + '</ol></div></div>';
    html += '<p class="small muted dsrc">Road lines and driving times: OSRM routing on OpenStreetMap data, fetched 12 Dec 2026. Times are the drive between the stops on the map plus 25 percent, the same method as the day cards. A day card can show more when it adds a stop that is not pinned. Ferry and train times are from each day\'s timetable data (December 2026 for trains, the Sado Kisen 2027 timetable for ferries).</p>';
    return html;
  };
  function mountDrive(el) {
    if (!window.L) { el.innerHTML = '<p class="maperr">The map library did not load. The list has every day.</p>'; return; }
    try {
      var D = driveDays(), m = L.map(el, { scrollWheelZoom: false, tap: true }); maps.push(m);
      addTiles(m, el, 'Map tiles are not loading. The lines and the list still work.');
      var days = {}, all = [], beds = [], seen = {}, dmk = [];
      D.forEach(function (d) {
        var lines = [], focus = [];
        d.hops.forEach(function (h) {
          var k = h.k === 'walk' ? 'car' : h.k, fg = k === 'ferry' ? geoOf(h.a, h.b, 'ferry') : null, ll = h.seg ? decodeLine(h.seg.g) : fg ? decodeLine(fg.g) : [[h.a.lat, h.a.lng], [h.b.lat, h.b.lng]];
          var st = { color: TM[k].c, weight: k === 'car' ? (h.seg || h.k === 'walk' ? 4 : 2) : k === 'ferry' ? 3.5 : 4, opacity: 0.9, lineCap: 'round', dashArray: k === 'ferry' ? '9 7' : k === 'train' ? '0.1 8' : null, interactive: false };
          var pl = L.polyline(ll, st).addTo(m); pl._st = st; lines.push(pl);
          var hit = L.polyline(ll, { opacity: 0, weight: 18 }).addTo(m);
          hit.bindTooltip(esc(N.fmt(d.date) + ': ' + (d.from === d.to ? 'day out from ' + d.from : d.from + ' to ' + d.to)), { sticky: true });
          hit.on('click', function () { selectDrive(driveSel === d.date ? null : d.date, true); });
          if (k !== 'train') ll.forEach(function (p) { focus.push(p); all.push(p); });
        });
        days[d.date] = { lines: lines, focus: focus.length ? focus : d.pts.map(function (p) { return [p.lat, p.lng]; }) };
        d.pts.forEach(function (p) {
          if (p.kind === 'bed' && !seen[p.block]) { seen[p.block] = 1; beds.push({ p: p, date: d.date, car: d.carPM || p !== d.pts[d.pts.length - 1] }); }
          if (p.kind === 'station' && !seen['st:' + p.name]) {
            seen['st:' + p.name] = 1;
            dmk.push(L.marker([p.lat, p.lng], { title: p.name, icon: L.divIcon({ className: 'dsta', html: '<span></span>', iconSize: [14, 14], iconAnchor: [7, 7] }) }))
              ;
            var sm = dmk[dmk.length - 1]; sm._cls = 'dsta'; sm._n = ''; sm._sz = 14; sm.bindTooltip((d.carAM ? 'Car back: ' : 'Car pickup: ') + esc(p.name), { direction: 'auto', className: 'dtip' }).addTo(m);
          }
          if (/-port|port-terminal/.test(p.id || '') && !seen['pt:' + p.id]) { seen['pt:' + p.id] = 1; L.circleMarker([p.lat, p.lng], { radius: 5, color: '#fff', weight: 2, fillColor: TM.ferry.c, fillOpacity: 1 }).bindTooltip(esc(p.name)).addTo(m); }
        });
      });
      beds.forEach(function (b, i) {
        var st = route.stays.filter(function (s) { return s.block === b.p.block; })[0], n = i + 1;
        var bz = el.clientWidth < 600 ? 24 : 28, bs = bz < 28 ? ' sm' : '', bm = L.marker([b.p.lat, b.p.lng], { title: b.p.stay || b.p.name, zIndexOffset: 500, icon: L.divIcon({ className: 'rpin dbed' + (b.car ? '' : ' off') + bs, html: '<span>' + n + '</span>', iconSize: [bz, bz], iconAnchor: [bz / 2, bz / 2] }) }); bm._cls = 'rpin dbed' + (b.car ? '' : ' off') + bs; bm._n = n; bm._sz = bz; dmk.push(bm); bm
          .bindPopup('<b>' + n + '. ' + esc(N.name(b.p.block)) + '</b><br>' + esc(b.p.stay || b.p.name) + (st ? '<br>' + N.fmt(st.checkIn) + ', ' + nights(st.nights) : '') + (b.car ? '' : '<br>By train, after the car goes back.') + '<br><a href="#/itinerary/days/' + (st ? st.checkIn : b.date) + '">Open the day</a>').addTo(m);
      });
      var fitAll = function () { if (all.length) m.fitBounds(L.latLngBounds(all).pad(0.04)); };
      m.on('zoomend', function () { spreadPins(m, dmk); });
      driveMap = { m: m, days: days, fitAll: fitAll, el: el };
      fitAll(); if (driveSel) selectDrive(driveSel, false, true);
      var refit = function () { if (!el.isConnected || maps.indexOf(m) < 0) return; try { m.invalidateSize(); if (driveSel) selectDrive(driveSel, false, true); else fitAll(); } catch (e) { /* map gone */ } };
      requestAnimationFrame(refit); setTimeout(function () { refit(); spreadPins(m, dmk); }, 400);
      phoneDrag(m, el);
    } catch (e) { el.innerHTML = '<p class="maperr">The map could not start. The list has every day.</p>'; }
  }
  function selectDrive(dt, fromMap, quiet) {
    driveSel = dt || null;
    document.querySelectorAll('.dlist li').forEach(function (li) { var on = li.dataset.d === driveSel; li.classList.toggle('on', on); var b = li.querySelector('.dd'); if (b) b.setAttribute('aria-pressed', String(on)); if (on && fromMap && !quiet) li.scrollIntoView({ block: 'nearest' }); });
    var all = document.querySelector('[data-act="drive-all"]'); if (all) all.disabled = !driveSel;
    var G = driveMap; if (!G || !G.el.isConnected) return;
    Object.keys(G.days).forEach(function (k) {
      var on = k === driveSel;
      G.days[k].lines.forEach(function (pl) { pl.setStyle({ opacity: !driveSel || on ? 0.9 : 0.22, weight: pl._st.weight + (on ? 2 : 0) }); if (on) pl.bringToFront(); });
    });
    if (driveSel && G.days[driveSel]) { G.m.fitBounds(L.latLngBounds(G.days[driveSel].focus).pad(0.12), { maxZoom: 12 }); if (!fromMap && !quiet && !wide()) G.el.scrollIntoView({ block: 'start' }); }
    else G.fitAll();
  }
  VIEWS.discover = function (h) { return exploreNav('places') + discoverView(h); };
  var DISC_THEMES = [
    ['', 'All interests'],
    ['spring', 'Natural Springs'],
    ['manhole', 'Manhole Cards'],
    ['mole', 'Mole Stations & Rail'],
    ['bath', 'Onsen & Baths'],
    ['beef', 'Beef & Wanko Soba'],
    ['market', 'Markets & Fish'],
    ['michi', 'Roadside Stations'],
    ['festival', 'Festivals'],
    ['arch', 'Architecture & Ruins']
  ];
  function matchTheme(p, th) {
    if (!th) return true;
    var blob = (p.name + ' ' + p.ja + ' ' + p.special + ' ' + (p.notes || '')).toLowerCase(), ts = p.types || [];
    if (th === 'spring') return !p.hotel && /natural spring water|\bshimizu\b|yusui|fukuryusui|maruike|ryugakubo|\boshino\b|\bjinba\b|kakitagawa|dohara|sanjin|mototaki|wakimizu|carbonated|genbeigawa|rokugo/.test(blob);
    if (th === 'manhole') return /^mh-/.test(p.id) || /manhole card|マンホールカード/.test(blob);
    if (th === 'mole') return ts.indexOf('rail') >= 0 || /mole station|underground|railbike|rotocco|dentetsu|ikawa|watarase|usui/.test(blob);
    if (th === 'beef') return /wanko|yonezawa beef|maesawa|wagyu|yakiniku|steak|tokiwa|ogata|wakana|azumaya/.test(blob);
    if (th === 'bath') return ts.indexOf('bath') >= 0;
    if (th === 'market') return ts.indexOf('market') >= 0 || /morning market|fish market|tatehana|uogashi|yaizu fish/.test(blob);
    if (th === 'michi') return /^michi-/.test(p.id) || /michi-no-eki|roadside station/.test(blob);
    if (th === 'festival') return ts.indexOf('festival') >= 0;
    if (th === 'arch') return ts.indexOf('architecture') >= 0 || ts.indexOf('industry') >= 0 || /brutalist|modernist|maekawa|ruin|flotation|mine|furnace/.test(blob);
    return true;
  }
  function discCatKey(p) {
    if (!p) return 'sight_deep';
    if (p.hotel) return 'stay';
    var cat = placeCategory(p.id, p, false, null);
    return cat ? cat.key : 'sight_deep';
  }
  function discoverView(h) {
    var f = state.disc || {};
    var loc = f.loc || '';
    if (h.arg) loc = 'blk:' + h.arg;
    else if (!loc && f.block) loc = 'blk:' + f.block;
    var blk = loc.indexOf('blk:') === 0 ? loc.slice(4) : '';
    var regF = loc.indexOf('reg:') === 0 ? loc.slice(4) : '';
    var prefF = loc.indexOf('pref:') === 0 ? loc.slice(5) : '';
    var routeBlocks = route.stays.map(function (s) { return s.block; });
    var q = (f.q || '').toLowerCase(), type = f.type || '', show = f.show || 'all', theme = f.theme || '', cat = f.cat || '', sortBy = f.sort || 'route', photoOnly = !!f.photoOnly;
    if (isF() && (show === 'route' || show === 'out' || show === 'archive')) show = 'all';

    var friendAllowed = function (p) {
      if (!isF()) return true;
      var rg = placeRegionGroup(p).key;
      if (rg === 'setouchi' || rg === 'archive') return false;
      if (routeBlocks.indexOf(p.block) >= 0 || (p.alsoBlocks || []).some(function (b) { return routeBlocks.indexOf(b) >= 0; })) return true;
      var pref = placePrefecture(p);
      return /^(Chiba|Ibaraki|Fukushima|Miyagi|Iwate|Akita|Aomori|Yamagata|Niigata|Gunma|Nagano|Yamanashi|Tokyo|Shizuoka)$/.test(pref) && !/hamamatsu|shimoda|chichibu|tomioka|kiryu|shima|kusatsu|sawara|choshi|kobe|okayama|onomichi|ito$|tokyo-/.test(p.id);
    };

    var baseFilter = function (p, skipCat) {
      var s = state.places[p.id] || {}, ps;
      var rg = placeRegionGroup(p);
      if (show !== 'archive' && rg.key === 'archive') return false;
      if (show === 'archive' && rg.key !== 'archive') return false;
      if (!friendAllowed(p)) return false;
      if (blk && p.block !== blk && (p.alsoBlocks || []).indexOf(blk) < 0) return false;
      if (regF && rg.key !== regF) return false;
      if (prefF && placePrefecture(p) !== prefF) return false;
      if (!skipCat && cat && discCatKey(p) !== cat) return false;
      if (!matchTheme(p, theme)) return false;
      if (photoOnly && !R.photos[p.id]) return false;
      if (type && p.types.indexOf(type) < 0) return false;
      if (q && (p.name + ' ' + p.ja + ' ' + p.town + ' ' + placePrefecture(p) + ' ' + p.special + ' ' + (p.notes || '')).toLowerCase().indexOf(q) < 0) return false;
      if (show === 'all' || show === 'archive') return s.st !== 'no';
      ps = N.placeState(p.id, route, state);
      if (show === 'route') return ps.inRoute && s.st !== 'no';
      if (show === 'pick') return s.st === 'pick';
      if (show === 'short') return s.st === 'short';
      if (show === 'sched') return ps.scheduled.length > 0;
      if (show === 'unsched') return !ps.scheduled.length && s.st !== 'no';
      if (show === 'unassigned') return (s.st === 'pick' || s.st === 'short') && !s.date;
      if (show === 'closed') return ps.scheduled.some(function (d) { return N.closedOn(p, d); });
      if (show === 'out') return !ps.inRoute;
      if (show === 'no') return s.st === 'no';
      if (show === 'new') return p.isNew;
      if (show === 'lookout') return !!p.chain;
      return true;
    };

    var catPool = R.places.filter(function (p) { return baseFilter(p, true); });
    var catCounts = { '': catPool.length, activity: 0, shop: 0, sight_quick: 0, sight_deep: 0, meal: 0, snack: 0, stay: 0 };
    catPool.forEach(function (p) { var ck = discCatKey(p); if (catCounts[ck] != null) catCounts[ck]++; });

    var list = catPool.filter(function (p) { return !cat || discCatKey(p) === cat; });
    list.sort(function (a, b) {
      if (sortBy === 'photo') return (R.photos[b.id] ? 1 : 0) - (R.photos[a.id] ? 1 : 0) || 'hgdo'.indexOf(a.fit[0]) - 'hgdo'.indexOf(b.fit[0]) || (a.name < b.name ? -1 : 1);
      if (sortBy === 'fit') return 'hgdo'.indexOf(a.fit[0]) - 'hgdo'.indexOf(b.fit[0]) || (R.photos[b.id] ? 1 : 0) - (R.photos[a.id] ? 1 : 0) || (a.name < b.name ? -1 : 1);
      if (sortBy === 'name') return a.name < b.name ? -1 : a.name > b.name ? 1 : 0;
      var ia = routeBlocks.indexOf(a.block), ib = routeBlocks.indexOf(b.block);
      return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib) || 'hgdo'.indexOf(a.fit[0]) - 'hgdo'.indexOf(b.fit[0]) || (R.photos[b.id] ? 1 : 0) - (R.photos[a.id] ? 1 : 0);
    });

    var visBase = R.places.filter(function (p) { return placeRegionGroup(p).key !== 'archive' && friendAllowed(p); });
    var prefCounts = {}, regCounts = {};
    visBase.forEach(function (p) {
      var pr = placePrefecture(p), rg = placeRegionGroup(p);
      if (pr) prefCounts[pr] = (prefCounts[pr] || 0) + 1;
      if (rg) regCounts[rg.key] = (regCounts[rg.key] || 0) + 1;
    });
    var prefList = Object.keys(prefCounts).sort(function (a, b) { return a < b ? -1 : 1; });
    var extraBlkMap = {};
    visBase.forEach(function (p) { if (p.block && !DROPPED_BLOCKS[p.block]) extraBlkMap[p.block] = 1; });
    var allBlocks = Object.keys(extraBlkMap).filter(function (b) { return M.blocks[b] || DISC_EXTRA_BLOCKS[b]; }).sort(function (a, b) { return discBlockName(a) < discBlockName(b) ? -1 : 1; });

    var catDefs = [
      ['', 'All', ''],
      ['activity', PLACE_CATS.activity.label, PLACE_CATS.activity.c],
      ['shop', PLACE_CATS.shop.label, PLACE_CATS.shop.c],
      ['sight_quick', PLACE_CATS.sight_quick.label, PLACE_CATS.sight_quick.c],
      ['sight_deep', PLACE_CATS.sight_deep.label, PLACE_CATS.sight_deep.c],
      ['meal', PLACE_CATS.meal.label, PLACE_CATS.meal.c],
      ['snack', PLACE_CATS.snack.label, PLACE_CATS.snack.c],
      ['stay', 'Stays & Ryokan', '#475569']
    ];
    var catBarHtml = '<div class="disc-cats" role="group" aria-label="Category filter">' + catDefs.map(function (cd) {
      var on = cat === cd[0], dot = cd[2] ? '<i class="ck-dot" style="background:' + cd[2] + '"></i>' : '';
      return '<button type="button" class="disc-cat-btn' + (on ? ' on' : '') + (cd[0] ? ' cat-' + cd[0] : '') + '" data-act="disc-cat" data-v="' + cd[0] + '" aria-pressed="' + on + '">' + dot + '<span>' + esc(cd[1]) + '</span><b>' + catCounts[cd[0]] + '</b></button>';
    }).join('') + '</div>';

    var themeBarHtml = '<details class="disc-more" data-optkey="disc-more"' + (theme || photoOnly ? ' open' : '') + '><summary>More filters</summary><div class="theme-bar" role="group" aria-label="Interest filters">' + DISC_THEMES.map(function (t) {
      return '<button type="button" class="btn small' + (theme === t[0] ? ' primary' : '') + '" data-act="disc-theme" data-v="' + t[0] + '" aria-pressed="' + (theme === t[0]) + '">' + t[1] + '</button>';
    }).join('') + '<button type="button" class="btn small' + (photoOnly ? ' primary' : '') + '" data-act="disc-photo" aria-pressed="' + photoOnly + '">Photos only</button></div></details>';

    var locSelect = '<select id="db" data-bind="disc-block">' +
      '<option value="">All Japan locations (' + visBase.length + ')</option>' +
      '<optgroup label="By Region">' + DISC_REGIONS.filter(function (r) { return regCounts[r.key]; }).map(function (r) { return '<option value="reg:' + r.key + '"' + (loc === 'reg:' + r.key ? ' selected' : '') + '>' + esc(r.label) + ' (' + regCounts[r.key] + ')</option>'; }).join('') + '</optgroup>' +
      '<optgroup label="By Prefecture">' + prefList.map(function (pr) { return '<option value="pref:' + esc(pr) + '"' + (loc === 'pref:' + pr ? ' selected' : '') + '>' + esc(pr) + ' (' + prefCounts[pr] + ')</option>'; }).join('') + '</optgroup>' +
      '<optgroup label="' + (isF() ? 'Trip Bases (shows map)' : 'Active Route Bases (shows map)') + '">' + routeBlocks.filter(function (b, i) { return routeBlocks.indexOf(b) === i; }).map(function (b) { return '<option value="blk:' + b + '"' + (loc === 'blk:' + b ? ' selected' : '') + '>' + esc(N.name(b)) + ' (map)</option>'; }).join('') + '</optgroup>' +
      (isF() ? '' : '<optgroup label="Other Researched Areas (shows map)">' + allBlocks.filter(function (b) { return routeBlocks.indexOf(b) < 0; }).map(function (b) { return '<option value="blk:' + b + '"' + (loc === 'blk:' + b ? ' selected' : '') + '>' + esc(discBlockName(b)) + ' (map)</option>'; }).join('') + '</optgroup>') +
      '</select>';

    var activePills = [];
    if (cat) activePills.push(['cat', (catDefs.filter(function (c) { return c[0] === cat; })[0] || ['', cat])[1]]);
    if (loc) activePills.push(['loc', regF ? (DISC_REG_MAP[regF] ? DISC_REG_MAP[regF].label : regF) : prefF ? prefF + ' Prefecture' : discBlockName(blk)]);
    if (theme) activePills.push(['theme', (DISC_THEMES.filter(function (t) { return t[0] === theme; })[0] || ['', theme])[1]]);
    if (type) activePills.push(['type', TYPE_LABEL[type] || type]);
    if (photoOnly) activePills.push(['photoOnly', 'Photos only']);
    if (show && show !== 'all') activePills.push(['show', show]);
    if (q) activePills.push(['q', '"' + q + '"']);
    var activeBar = activePills.length ? '<div class="disc-active"><span class="small muted">Active:</span> ' + activePills.map(function (x) { return '<span class="tag short">' + esc(x[1]) + '</span>'; }).join(' ') + ' <button type="button" class="btn small quiet" data-act="disc-clear">Clear all filters</button></div>' : '';

    var showOpts = [['all', 'All not ruled out'], ['sched', 'On a trip day'], ['unsched', 'Not on a day yet'], ['route', 'In active route bases'], ['pick', 'Picked'], ['short', 'Shortlisted'], ['unassigned', 'Picked but unassigned'], ['closed', 'Closed on its day'], ['out', 'Outside active bases'], ['new', 'New leads'], ['lookout', 'Chain lookout'], ['no', 'Not interested'], ['archive', 'Dropped regions archive']].filter(function (o) { return !isF() || ['route', 'out', 'archive'].indexOf(o[0]) < 0; });

    var html = '<h2>Explore places</h2><p class="small muted">' + visBase.length + ' researched sights, springs, food stops and stays across northern Honshu, Sado, Shizuoka, Tokyo and Kyushu.</p>' +
      '<div class="panel disc-panel' + (discFOpen ? ' f-open' : '') + '">' + catBarHtml +
      '<div class="filters disc-filters">' +
      '<div class="wide"><label class="f" for="dq">Search</label><input id="dq" type="search" data-bind="disc-q" value="' + esc(f.q || '') + '" placeholder="Name, Japanese or town"></div>' +
      '<div class="disc-fbtn"><button type="button" class="btn" data-act="disc-filters" aria-expanded="' + discFOpen + '">' + (discFOpen ? 'Hide filters' : 'Filters' + (activePills.length ? ' (' + activePills.length + ')' : '')) + '</button></div>' +
      '<div><label class="f" for="db">Location</label>' + locSelect + '</div>' +
      '<div><label class="f" for="dt">Sub-type</label><select id="dt" data-bind="disc-type"><option value="">All sub-types</option>' + TYPES.slice().sort(function (a, b) { return (TYPE_LABEL[a] || a) < (TYPE_LABEL[b] || b) ? -1 : 1; }).map(function (t) { return '<option value="' + t + '"' + (type === t ? ' selected' : '') + '>' + esc(TYPE_LABEL[t] || t) + '</option>'; }).join('') + '</select></div>' +
      '<div><label class="f" for="ds">Status</label><select id="ds" data-bind="disc-show">' + showOpts.map(function (o) { return '<option value="' + o[0] + '"' + (show === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select></div>' +
      '<div><label class="f" for="dsort">Sort</label><select id="dsort" data-bind="disc-sort">' + [['route', 'Trip order'], ['photo', 'Photos first'], ['fit', 'High fit first'], ['name', 'Name A to Z']].map(function (o) { return '<option value="' + o[0] + '"' + (sortBy === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select></div>' +
      '</div>' + themeBarHtml + activeBar + '</div>';
    if (blk && (M.blocks[blk] || DISC_EXTRA_BLOCKS[blk])) html += '<div class="panel">' + mapBox('disc-' + blk, [blk], 'Map: ' + discBlockName(blk)) + '</div>';
    if (!isF()) {
      html += '<details class="panel add-own" ' + (state.editCustom ? 'open' : '') + '><summary>Add my own place or note</summary><div class="in" style="padding-left:0">' + customForm() + '</div></details>';
      if (state.custom.length) html += '<section class="panel"><h3>My own places (' + state.custom.length + ')</h3>' + customList() + '</section>';
    }
    var dk = JSON.stringify([loc, q, type, show, theme, cat, sortBy, photoOnly]); if (dk !== discKey) { discKey = dk; discN = 40; }
    var withPic = list.filter(function (p) { return R.photos[p.id]; }).length;
    html += '<p class="disc-count"><b>' + list.length + '</b> place' + (list.length === 1 ? '' : 's') + ' matching' + (list.length ? ' <span class="muted small">(' + withPic + ' with photos)</span>' : '') + '</p><div class="places">' + list.slice(0, discN).map(function (p) { return placeCard(p.id); }).join('') + '</div>' +
      (list.length > discN ? '<p class="more-row"><button class="btn" data-act="disc-more" data-k="disc-more">Show ' + Math.min(40, list.length - discN) + ' more (' + (list.length - discN) + ' left)</button></p>' : '');
    return html;
  };
  function customForm() {
    var c = state.editCustom ? state.custom.filter(function (x) { return x.id === state.editCustom; })[0] || {} : {};
    var dates = route.days.map(function (x) { return x.date; });
    function inp(id, label, type, val, ph) { return '<div><label class="f" for="cf-' + id + '">' + label + '</label><input id="cf-' + id + '" name="' + id + '" type="' + type + '" value="' + esc(val || '') + '" placeholder="' + esc(ph || '') + '"' + (type === 'number' ? ' step="any"' : '') + ' style="width:100%"></div>'; }
    return '<form id="customform" class="stack" data-act-submit="custom"><p class="small muted">Only the name is needed. A quick note is fine.</p><div class="two">' + inp('name', 'Name (required)', 'text', c.name, 'Kissaten near the station') + inp('url', 'Google Maps link or website', 'url', c.url, 'https://maps.app.goo.gl/...') + inp('addr', 'Address', 'text', c.addr) +
      '<div><label class="f" for="cf-type">Type</label><select id="cf-type" name="type" style="width:100%">' + ['note'].concat(TYPES).map(function (t) { return '<option' + (c.type === t ? ' selected' : '') + '>' + t + '</option>'; }).join('') + '</select></div>' +
      inp('lat', 'Latitude (optional)', 'number', c.lat) + inp('lng', 'Longitude (optional)', 'number', c.lng) +
      '<div><label class="f" for="cf-block">Stage or base</label><select id="cf-block" name="block" style="width:100%"><option value="">No base</option>' + Object.keys(M.blocks).map(function (b) { return '<option value="' + b + '"' + (c.block === b ? ' selected' : '') + '>' + esc(N.name(b)) + '</option>'; }).join('') + '</select></div>' +
      '<div><label class="f" for="cf-date">Day</label><select id="cf-date" name="date" style="width:100%"><option value="">Unassigned</option>' + dates.map(function (d) { return '<option value="' + d + '"' + (c.date === d ? ' selected' : '') + '>' + N.fmt(d) + '</option>'; }).join('') + '</select></div>' +
      inp('cost', 'Cost (yen)', 'number', c.cost) +
      '<div><label class="f" for="cf-status">Status</label><select id="cf-status" name="status" style="width:100%">' + ['idea', 'shortlist', 'booked', 'confirmed', 'paid'].map(function (t) { return '<option' + (c.status === t ? ' selected' : '') + '>' + t + '</option>'; }).join('') + '</select></div></div>' +
      '<label class="row" style="gap:10px"><input type="checkbox" name="costStatus" value="actual" ' + (c.costStatus === 'actual' ? 'checked' : '') + ' style="width:24px;height:24px"> The cost is what I actually paid</label>' +
      '<div><label class="f" for="cf-note">Note (private by default)</label><textarea id="cf-note" name="note">' + esc(c.note || '') + '</textarea></div>' +
      '<div class="row"><button class="btn primary" type="submit">' + (c.id ? 'Save changes' : 'Add place') + '</button>' + (c.id ? '<button class="btn" type="button" data-act="custom-cancel">Cancel editing</button>' : '') + '</div></form>';
  }
  function customList() {
    return '<ul class="plain">' + state.custom.map(function (c) {
      var url = c.url || (c.addr ? 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(c.addr) : (c.lat && c.lng ? 'https://www.google.com/maps/search/?api=1&query=' + c.lat + ',' + c.lng : ''));
      var fits = !c.date || !c.block || route.stays.some(function (s) { return s.block === c.block && c.date >= s.checkIn && c.date <= s.checkOut; });
      return '<li style="border-top:1px solid var(--rule);padding:8px 0"><b>' + esc(c.name) + '</b> <span class="tag">' + esc(c.type || 'note') + '</span> <span class="tag">' + esc(c.status || 'idea') + '</span>' + (c.block ? ' <span class="small muted">' + esc(N.name(c.block)) + '</span>' : '') + '<br><span class="small">' + (c.date ? 'Assigned ' + N.fmt(c.date) : 'Unassigned') + (fits ? '' : ' <span class="tag no">Date no longer fits that base</span>') + (c.cost ? ', ' + N.yen(+c.cost) + (c.costStatus === 'actual' ? ' actual' : '') : '') + (c.note ? '. ' + esc(c.note) : '') + '</span><div class="row">' + (url ? '<a class="btn small" href="' + eu(url) + '" target="_blank" rel="noopener">Open in Google Maps</a>' : '') + '<button class="btn small" data-act="custom-edit" data-id="' + esc(c.id) + '">Edit</button><button class="btn small danger" data-act="custom-del" data-id="' + esc(c.id) + '">Remove</button></div></li>';
    }).join('') + '</ul>';
  }

  VIEWS.research = function (h) { return exploreNav('research') + researchView(h); };
  function researchView(h) {
    var sub = h.arg || 'notes', tabs = [['notes', 'Notes by stage'], ['sources', 'Source audit'], ['legs', 'Transport legs'], ['design', 'Design note']];
    var allowedBlocks = isF() ? route.stays.map(function (s) { return s.block; }) : Object.keys(M.blocks);
    var visiblePlaces = R.places.filter(function (p) { return allowedBlocks.indexOf(p.block) >= 0 || (p.alsoBlocks || []).some(function (b) { return allowedBlocks.indexOf(b) >= 0; }); });
    var sourceIds = {}; visiblePlaces.forEach(function (p) { (p.sources || []).forEach(function (id) { sourceIds[id] = 1; }); });
    var visibleSources = R.sources.filter(function (s) { return sourceIds[s.id]; });
    var visibleLegs = R.legs.filter(function (l) { return l.pair.replace('day:', '').split('>').every(function (b) { return allowedBlocks.indexOf(b) >= 0; }); });
    var html = '<h2>Research</h2><nav class="seg" aria-label="Research sections">' + tabs.map(function (t) { return '<a href="#/research/' + t[0] + '" ' + (t[0] === sub ? 'aria-current="page"' : '') + '>' + t[1] + '</a>'; }).join('') + '</nav>';
    if (sub === 'sources') {
      var fs = state.srcFilter || '', sq = (state.srcQ || '').toLowerCase();
      var list = visibleSources.filter(function (s) { return (!fs || s.status === fs) && (!sq || (s.title + ' ' + s.supports + ' ' + (s.publisher || '')).toLowerCase().indexOf(sq) >= 0); });
      html += '<p class="small muted">Every source the research agents opened, with what it supports and what is still open. Status words: Published 2027, Official, 2027 not out yet (the newest official figure, but for an earlier season), Dated estimate, Unverified, Judgement.</p><div class="seg" role="group" aria-label="Filter by status">' + [['', 'All'], ['pub2027', 'Published 2027'], ['official-latest', 'Official, not 2027'], ['dated', 'Dated'], ['unverified', 'Unverified'], ['judgement', 'Judgement']].map(function (o) { return '<button data-act="srcf" data-v="' + o[0] + '" aria-pressed="' + (fs === o[0]) + '">' + o[1] + ' (' + visibleSources.filter(function (s) { return !o[0] || s.status === o[0]; }).length + ')</button>'; }).join('') + '</div>' +
        '<label class="f" for="sq">Search sources (transport, food, rooms, costs, closures, events)</label><input id="sq" type="search" data-bind="srcq" value="' + esc(state.srcQ || '') + '" style="width:100%">' +
        '<div class="panel" style="margin-top:10px">' + list.map(function (s) { return '<div class="src"><p class="t"><a href="' + ea(s.url) + '" target="_blank" rel="noopener">' + esc(s.title) + '</a> ' + st(s.status) + '</p><p class="small" style="margin:0">' + esc(s.publisher || '') + (s.date ? ', ' + esc(s.date) : '') + '. Effective: ' + esc(s.effective || 'n/a') + '. Checked ' + esc(s.checked) + '.</p><p class="small" style="margin:0"><b>Supports:</b> ' + esc(s.supports) + '</p>' + (s.open ? '<p class="small" style="margin:0"><b>Open:</b> ' + esc(s.open) + '</p>' : '') + '</div>'; }).join('') + '</div>';
    } else if (sub === 'legs') {
      html += '<p class="small muted">Researched legs for the places in this plan. Times carry the period they are valid for.</p>' + visibleLegs.map(function (l) { return '<details class="panel"><summary>' + esc(l.pair.replace('day:', 'Day outing from ').split('>').map(function (b) { return N.name(b); }).join(' to ')) + ': ' + esc(l.title) + ' ' + st(l.status) + '</summary><div class="in">' + legHtml(l) + '</div></details>'; }).join('');
    } else if (sub === 'design') {
      html += '<section class="panel"><h3>Design note</h3><p>The subject is rail and sea journeys through faded northern Japan. Each stage header is drawn as a Japanese station name board (ekimeihyō): big Japanese name, romaji under it, and a line band in the region colour with the previous base on the left and the next base on the right. The stage rail at the top reads like a line map. Everything else stays quiet so photos and status carry the information.</p><p>Colour carries meaning only: region line colours (Chiba yellow, Sado gold, Niigata rice green, Akita and Aomori apple red, Iwate indigo, Shizuoka orange, Tokyo green) and status colours that always come with a word. Type is Barlow Semi Condensed for boards and headings, Barlow for reading, BIZ UDPGothic for Japanese. Fonts swap in and never block the page.</p></section>' +
        M.design.map(function (d) { return '<section class="panel"><h4><a href="' + ea(d.url) + '" target="_blank" rel="noopener">' + esc(d.title) + '</a></h4><p>' + esc(d.applied) + '</p></section>'; }).join('') +
        '<section class="panel"><h4>Maps</h4><p>Leaflet with OpenStreetMap tiles, a 5 km circle around a switchable centre, faded pins outside the circle and a linked list that still works if the map fails. Pins come from OpenStreetMap, the GSI address search or the research files, and each says where it came from. Approximate pins are labelled.</p></section>';
    } else {
      var byStage = STG().map(function (s) { var bl = {}; s.options.forEach(function (o) { o.blocks.forEach(function (b) { bl[b[0]] = 1; }); }); if (s.id === 's6') bl.morioka = 1; if (s.id === 's3') bl.ryotsu = 1; if (s.id === 's4') bl.murakami = 1; return { s: s, notes: R.notes.filter(function (n) { return bl[n.block]; }) }; });
      html += byStage.map(function (x) { return x.notes.length ? '<section class="panel"><h3>' + x.s.n + '. ' + esc(x.s.title) + '</h3>' + x.notes.map(function (n) { return '<details><summary>' + esc(N.name(n.block)) + ': ' + esc(n.title) + '</summary><div class="in">' + md(n.body) + '<ul class="small ticks">' + srcLinks(n.sources) + '</ul></div></details>'; }).join('') + '</section>' : ''; }).join('') +
        (isF() ? '' : '<section class="panel"><h3>Whole trip</h3>' + R.notes.filter(function (n) { return n.block === 'general'; }).map(function (n) { return '<details><summary>' + esc(n.title) + '</summary><div class="in">' + md(n.body) + '<ul class="small ticks">' + srcLinks(n.sources) + '</ul></div></details>'; }).join('') + '</section>');
    }
    return html;
  };

  /* ---------- downloads ---------- */
  function download(name, text, type) {
    var ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
    /* The Home Screen app has no download list, so it offers the share sheet with Save to Files where the phone allows it. */
    if (ios && navigator.standalone && navigator.canShare && window.File) {
      try { var f = new File([text], name, { type: type }); if (navigator.canShare({ files: [f] })) { navigator.share({ files: [f] }).then(function () { toast('Shared ' + name + '.'); }, function () { toast('Nothing was saved.'); }); return; } } catch (e) { /* the link below */ }
    }
    try { var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: type })); a.download = name; document.body.appendChild(a); a.click(); setTimeout(function () { a.remove(); }, 500); setTimeout(function () { URL.revokeObjectURL(a.href); }, 60000); toast(ios ? 'Look for ' + name + ' in the Files app, under Downloads.' : 'Downloaded ' + name + '.'); }
    catch (e) { toast('Download blocked. Use the preview box instead.'); }
  }
  function validImport(o) {
    var errs = [];
    if (!o || typeof o !== 'object') return ['Not a JSON object.'];
    if (o.v !== 1) errs.push('Unknown backup version.');
    ['choice', 'status', 'nights', 'places', 'notes', 'dayStart', 'stopDur', 'dayMeals', 'stopCat'].forEach(function (k) { if (o[k] && typeof o[k] !== 'object') errs.push(k + ' should be an object.'); });
    if (o.custom && !Array.isArray(o.custom)) errs.push('custom should be a list.');
    if (o.hotel != null && (typeof o.hotel !== 'object' || Array.isArray(o.hotel))) errs.push('hotel should be an object.');
    Object.keys(o.choice || {}).forEach(function (sid) { if (!N.STAGE[sid] || !N.option(N.STAGE[sid], o.choice[sid])) errs.push('Unknown choice ' + sid + ':' + o.choice[sid] + '.'); });
    Object.keys(o.nights || {}).forEach(function (b) { if (!M.blocks[b] || typeof o.nights[b] !== 'number') errs.push('Bad night change for ' + b + '.'); });
    return errs;
  }

  /* ---------- events ---------- */
  function moveStopOrder(dt, fromId, toId) {
    if (isF() || !dt || !fromId || !toId || fromId === toId) return;
    editDay(dt, function (ed) {
      var fi = ed.items.findIndex(function (it) { return it.id === fromId; });
      var ti = ed.items.findIndex(function (it) { return it.id === toId; });
      if (fi < 0 || ti < 0) return;
      var moved = ed.items.splice(fi, 1)[0];
      ed.items.splice(ti, 0, moved);
    }, 'Stop order updated.');
  }
  document.addEventListener('click', function (e) {
    if (e.target.closest('.ds-park-link')) { e.stopPropagation(); return; }
    var cardClick = e.target.closest('.place[data-card-place]');
    if (cardClick && !e.target.closest('a, button, input, select, textarea, summary, details, .acts')) {
      openPlace(cardClick.dataset.cardPlace);
      return;
    }
    var b = e.target.closest('[data-act]'); if (!b) return;
    var a = b.dataset.act, d = b.dataset;
    switch (a) {
      case 'opt': openSheet(function () { return optionSheet(d.s, d.o); }); break;
      case 'place': openPlace(d.id); break;
      case 'v-drop': if (isF()) break; editDay(d.d, function (ed, s) { ed.items = ed.items.filter(function (it) { return it.id !== d.id; }); clearDayMeal(s, d.d, d.id); if (s.places[d.id] && s.places[d.id].date === d.d) delete s.places[d.id].date; }, 'Removed from ' + N.fmt(d.d) + '.'); break;
      case 'v-add': if (isF()) break; commit(function (s) { s.places[d.id] = Object.assign({}, s.places[d.id] || {}, { st: 'pick', date: d.d }); }, 'Added to ' + N.fmt(d.d) + '.'); break;
      case 'v-unadd': if (isF()) break; commit(function (s) { var p = s.places[d.id]; if (p) { if (p.date === d.d) delete p.date; if (!p.st && !p.date && !p.note) delete s.places[d.id]; } if (s.dayEdit && s.dayEdit[d.d]) s.dayEdit[d.d].items = s.dayEdit[d.d].items.filter(function (it) { return it.id !== d.id; }); clearDayMeal(s, d.d, d.id); }, 'Removed from ' + N.fmt(d.d) + '.'); break;
      case 'pp-back': if (history.length > 1) { e.preventDefault(); history.back(); } break;
      case 'disc-more': var firstNew = discN; discN += 40; render(); var nc = document.querySelectorAll('#main .places > .place')[firstNew]; if (nc) { nc.setAttribute('tabindex', '-1'); nc.focus({ preventScroll: true }); } break;
      case 'disc-theme': state.disc = Object.assign({}, state.disc, { theme: state.disc && state.disc.theme === d.v ? '' : d.v }); save(); render(); break;
      case 'disc-cat': state.disc = Object.assign({}, state.disc, { cat: state.disc && state.disc.cat === d.v ? '' : d.v }); save(); render(); break;
      case 'disc-photo': state.disc = Object.assign({}, state.disc, { photoOnly: !(state.disc && state.disc.photoOnly) }); save(); render(); break;
      case 'disc-clear': state.disc = {}; save(); if (location.hash.indexOf('#/discover/') === 0) location.hash = '#/discover'; else render(); break;
      case 'hotel-pick': if (isF()) break; commit(function (s) { s.hotel = s.hotel || {}; if (s.customHotel) delete s.customHotel[d.b]; if (d.id) s.hotel[d.b] = d.id; else delete s.hotel[d.b]; }, d.id ? 'Hotel chosen for ' + N.name(d.b) + '. The laundry rule now uses it.' : 'Back to the draft stay for ' + N.name(d.b) + '.'); break;
      case 'sheet-back': if (sheetPrev) { var bf = sheetPrev; sheetPrev = null; openSheet(bf); } break;
      case 'close': closeSheet(); break;
      case 'close-nav': closeSheet(); break;
      case 'use': if (isF()) break; startUse(d.s, d.o); break;
      case 'apply': if (isF()) break; applyPending(); break;
      case 'ostatus': {
        if (isF()) break;
        var key = d.s + ':' + d.o, cur = state.status[key], v = d.v;
        if (v === 'no' && N.chosen(state, d.s).opt.id === d.o) { toast('This option is in your route. Choose another one first.'); break; }
        commit(function (s) { if (!v || cur === v) delete s.status[key]; else s.status[key] = v; }, !v || cur === v ? 'Status cleared.' : v === 'no' ? 'Marked not interested. Restore it any time.' : 'Shortlisted.');
        break;
      }
      case 'pstatus': if (isF()) break; commit(function (s) { var p = s.places[d.id] || {}; p.st = p.st === d.v ? null : d.v; if (!p.st && !p.date) delete s.places[d.id]; else s.places[d.id] = p; }, d.v === 'no' ? 'Updated. Not interested places are listed in Options.' : 'Updated.'); break;
      case 'night': if (isF()) break; commit(function (s) { var cur = route.stays.filter(function (x) { return x.block === d.b; })[0]; if (cur && cur.nights + (+d.d) < 0) return; s.nights[d.b] = (s.nights[d.b] || 0) + (+d.d); if (!s.nights[d.b]) delete s.nights[d.b]; }); break;
      case 'nights-reset': if (isF()) break; commit(function (s) { s.nights = {}; s.balApplied = {}; }, 'Night changes cleared.'); break;
      case 'fixport': if (isF()) break; startUse(d.s, d.o); break;
      case 'centre': state.centre[d.key] = +d.i; save(); render(); break;
      case 'intro-ok': state.seen.intro = 1; save(); if (b.tagName !== 'A') render(); break;
      case 'pin': if (isF()) break; commit(function (s) { s.dayPlan = s.dayPlan || {}; if (d.t) s.dayPlan[d.d] = d.t; else delete s.dayPlan[d.d]; if (s.dayEdit) delete s.dayEdit[d.d]; clearDayMeal(s, d.d); }, d.t ? 'Plan set for ' + N.fmt(d.d) + '.' : 'Planner will choose.'); break;
      case 'karuizawa': if (isF()) break; commit(function (s) { s.karuizawa = s.karuizawa === d.d ? null : d.d; }, state.karuizawa === d.d ? 'Karuizawa removed.' : 'Karuizawa added. It does not count as a Tokyo day.'); break;
      case 'flight-unknown': commit(function (s) { s.budget.flightSgd = null; }, 'Flight cost set to unknown.'); break;
      case 'bk-done': commit(function (s) { var x = s.bookings[d.id] || {}, bk0 = myBookings().filter(function (bk) { return bk.id === d.id; })[0]; var cur = x.done == null ? !!(bk0 && bk0.done) : !!x.done; x.done = !cur; s.bookings[d.id] = x; }); break;
      case 'dl-md': download('northbound-2027-plan.md', N.exportMd(route, state, { includePrivate: state.privateExport }), 'text/markdown'); break;
      case 'copy-md': { var t = N.exportMd(route, state, { includePrivate: state.privateExport }); if (navigator.clipboard) navigator.clipboard.writeText(t).then(function () { toast('Markdown copied.'); }, function () { toast('Copy blocked. Select the preview text instead.'); }); else toast('Copy blocked. Select the preview text instead.'); break; }
      case 'dl-json': download('northbound-2027-backup.json', JSON.stringify(state, null, 1), 'application/json'); break;
      case 'undo': doUndo(); break;
      case 'more-t': { var lp = b.previousElementSibling, lon = !lp.classList.contains('open'); lp.classList.toggle('open', lon); while (lp.classList.contains('join') && lp.previousElementSibling) { lp = lp.previousElementSibling; lp.classList.toggle('open', lon); } b.setAttribute('aria-expanded', String(lon)); b.textContent = lon ? 'Less' : 'More'; openLong[longKey(lp)] = lon; if (!lon) lp.scrollIntoView({ block: 'nearest' }); break; }
      case 'easy': setEasy(d.v === '1'); break;
      case 'lighter': openSheet(function () { return lighterSheet(d.d); }); break;
      case 'lighter-skip': { var lk = d.d + ':' + d.id, was = (state.stopStatus || {})[lk]; commit(function (s) { s.stopStatus = s.stopStatus || {}; if (was === 'skip') delete s.stopStatus[lk]; else s.stopStatus[lk] = 'skip'; }, (was === 'skip' ? 'Back on the day: ' : 'Skipped: ') + P[d.id].name.replace(/\s*\(.*$/, '') + '.'); if (sheet.open) { var sy = sheet.scrollTop; sheet.innerHTML = lighterSheet(d.d); sheet.scrollTop = sy; var lf = sheet.querySelector('[data-id="' + d.id + '"]'); if (lf) lf.focus(); } break; }
      case 'who': WHO = d.w === 'friends' ? 'friends' : 'ben'; try { localStorage.setItem(WHOKEY, WHO); } catch (e2) { /* private mode */ } render(); window.scrollTo(0, 0); toast(isF() ? 'Showing YR and JZ\'s view.' : 'Showing Ben\'s view.'); break;
      case 'share': { var lk = shareLink(); if (navigator.clipboard) navigator.clipboard.writeText(lk).then(function () { toast('Link copied. Send it to YR and JZ.'); }, function () { window.prompt('Copy this link for YR and JZ', lk); }); else window.prompt('Copy this link for YR and JZ', lk); break; }
      case 'sync-now': pushCloud(true); break;
      case 'sync-take-cloud': if (!syncInFlight && syncConflict && syncConflict.data) useCloudPlan(syncConflict, false); else if (syncInFlight) toast('Still syncing. Try again in a moment.'); else pullCloud(true); break;
      case 'sync-force-push': pushCloud(true, false, true); break;
      case 'sync-off': setSyncKey(''); clearTimeout(syncPushT); syncSeq++; syncConflict = null; syncState.status = 'local'; syncState.err = ''; render(); toast('Cloud sync disconnected on this browser.'); break;
      case 'bk-filter': bkFilter = d.v || 'all'; render(); break;
      case 'ed-open': if (isF()) break; edQ = ''; edAll = false; edSlot = 'morning'; openSheet(function () { return dayEditor(d.d); }); break;
      case 'ed-add': if (isF()) break; editDay(d.d, function (ed, s) {
        var curIds = ed.items.filter(function (it) { return P[it.id]; }).map(function (it) { return it.id; });
        var dx = dayOf(d.d), prv = dx && route.days[dx.i - 1], cs = (M.budget.car && M.budget.car.stages) || [];
        var stPt = function (st) { if (!st) return null; var ss = N.stayOf(st.block, s), sp = ss && ss.place && P[ss.place], cc = R.centres.filter(function (z) { return z.block === st.block; })[0]; return sp && sp.lat != null ? sp : cc || null; };
        var spA = d.d <= '2027-06-03' && prv && prv.night && cs.indexOf(prv.night.stage) >= 0 ? stPt(prv.night) : null;
        var spB = d.d <= '2027-06-03' && dx && dx.night && cs.indexOf(dx.night.stage) >= 0 ? stPt(dx.night) : null;
        var pos = P[d.id] ? N.bestInsertIndex(curIds, d.id, spA, spB) : ed.items.length;
        var insIdx = pos < curIds.length ? ed.items.findIndex(function (it) { return it.id === curIds[pos]; }) : ed.items.length;
        ed.items.splice(insIdx, 0, { id: d.id, slot: edSlot });
        var researched = P[d.id] && !P[d.id].own;
        if (researched) { var pp = s.places[d.id] || {}; if (!pp.st || pp.st === 'no') pp.st = 'pick'; pp.date = d.d; s.places[d.id] = pp; }
        else s.custom.forEach(function (c) { if (c.id === d.id) c.date = d.d; });
        if (!researched) {
          delete s.places[d.id];
          Object.keys(s.dayEdit).forEach(function (o) {
            if (o === d.d) return;
            s.dayEdit[o].items = s.dayEdit[o].items.filter(function (it) { return it.id !== d.id; });
            clearDayMeal(s, o, d.id);
          });
        }
      }, 'Added to ' + N.fmt(d.d) + '.'); break;
      case 'ed-del': if (isF()) break; editDay(d.d, function (ed, s) {
        ed.items = ed.items.filter(function (it) { return it.id !== d.id; });
        clearDayMeal(s, d.d, d.id);
        if (s.places[d.id] && s.places[d.id].date === d.d) s.places[d.id].date = null;
        s.custom.forEach(function (c) { if (c.id === d.id && c.date === d.d) c.date = ''; });
      }, 'Removed from this day. Picks stay in your list.'); break;
      case 'ed-move': if (isF()) break; editDay(d.d, function (ed) {
        var its = ed.items, i = its.findIndex(function (it) { return it.id === d.id; }); if (i < 0) return;
        var j = i, step = +d.dir; do { j += step; } while (j >= 0 && j < its.length && its[j].slot !== its[i].slot);
        if (j < 0 || j >= its.length) return;
        var t = its[i]; its[i] = its[j]; its[j] = t;
      }); break;
      case 'ed-reset': if (isF()) break; commit(function (s) { if (s.dayEdit) delete s.dayEdit[d.d]; clearDayMeal(s, d.d); }, 'Back to the planner\'s plan for ' + N.fmt(d.d) + '.'); break;
      case 'day-opt-order': {
        if (isF()) break;
        var ox = dayOf(d.d); if (!ox) break;
        var oep = dayEndpoints(ox, state);
        var ores = N.optimizeStopOrder(ox.places || [], oep.startPt, oep.endPt, { date: d.d });
        if (!ores.changed) { toast('Stops are already in low-backtrack order.'); break; }
        var savT = ores.savedKm < 10 ? ores.savedKm.toFixed(1) : String(Math.round(ores.savedKm));
        editDay(d.d, function (ed) {
          var byId = {}, customs = [];
          ed.items.forEach(function (it) { if (P[it.id] && !it.late) byId[it.id] = it; else customs.push(it); });
          var nextItems = ores.order.map(function (id) { return byId[id] || { id: id, slot: 'any' }; });
          ed.items = nextItems.concat(customs);
        }, 'Optimized stop order (saves about ' + savT + ' km).');
        break;
      }
      case 'day-swap': {
        if (isF()) break;
        var swDay = dayOf(d.d); if (!swDay) break;
        var stepDir = +d.dir || 0; if (!stepDir) break;
        var swStay = swDay.night ? N.stayOf(swDay.night.block, state) : null;
        var swPls = swDay.places || [];
        var swBed = function (pid) { return !!(swStay && !(swDay.custom && swDay.custom.length) && swPls.length && swPls[swPls.length - 1] === pid && P[pid] && swStay.place === pid && (P[pid].hotel || (P[pid].types || []).indexOf('stay') >= 0 || P[pid].name === swStay.name)); };
        var swMov = swPls.filter(function (pid, pix) { return !(pid === 'narita-t1' && pix === 0 && swDay.type === 'arrival') && !swBed(pid); });
        var curP = swMov.indexOf(d.id), tgtP = curP + stepDir;
        if (curP >= 0 && tgtP >= 0 && tgtP < swMov.length) moveStopOrder(d.d, d.id, swMov[tgtP]);
        break;
      }
      case 'day-compromise': {
        if (isF()) break;
        var cmDay = dayOf(d.d); if (!cmDay) break;
        var cmPrior = route.days[cmDay.i - 1];
        var cmStay = cmDay.night ? N.stayOf(cmDay.night.block, state) : null;
        var cmPrevStay = cmPrior && cmPrior.night ? N.stayOf(cmPrior.night.block, state) : null;
        var cmDr = dayRoute(cmDay);
        var cmSteps = cmDay.transfer && cmDay.transfer.leg ? cmDay.transfer.leg.steps : [];
        var cmSched = buildDaySchedule(cmDay, cmDay.plan || {}, cmDay.places || [], cmSteps, cmPrevStay, cmStay, cmDr.dp, optStops(cmDay));
        if (!cmSched || !cmSched.compromise) { toast('Stops already fit inside the 6:00 PM cutoff.'); break; }
        var cmPlan = cmSched.compromise;
        commit(function (s) {
          if (cmPlan.newStartMin < cmSched.startMin) {
            s.dayStart = s.dayStart || {};
            s.dayStart[d.d] = cmPlan.newStartStr;
          }
          if (cmPlan.trims && cmPlan.trims.length) {
            s.stopDur = s.stopDur || {};
            cmPlan.trims.forEach(function (tr) { s.stopDur[d.d + ':' + tr.id] = tr.to; });
          }
        }, 'Applied compromise plan: ' + cmPlan.summary + '.');
        break;
      }
      case 'day-compromise-reset': {
        if (isF()) break;
        commit(function (s) {
          if (s.dayStart) delete s.dayStart[d.d];
          if (s.stopDur) Object.keys(s.stopDur).forEach(function (k) { if (k.indexOf(d.d + ':') === 0) delete s.stopDur[k]; });
        }, 'Reset custom timings for ' + N.fmt(d.d) + '.');
        break;
      }
      case 'custom-hotel-del': {
        if (isF()) break;
        commit(function (s) {
          if (s.customHotel) delete s.customHotel[d.b];
        }, 'Reverted ' + N.name(d.b) + ' stay back to the draft/chosen hotel.');
        break;
      }
      case 'ed-discard': if (isF()) break; commit(function (s) { if (s.dayEdit) delete s.dayEdit[d.d]; clearDayMeal(s, d.d); }, 'Old edit discarded.'); break;
      case 'reset': openSheet(function () { return sheetHead('Reset to the clean draft') + '<div class="sheet-body stack"><p>This clears your choices, picks, notes, custom places and budget entries from this browser. You can undo straight after, but a backup is safer.</p><div class="row"><button class="btn" data-act="dl-json">Download backup first</button><button class="btn danger" data-act="reset-go">Reset everything</button><button class="btn" data-act="close">Cancel</button></div></div>'; }); break;
      case 'reset-go': closeSheet(); commit(function (s) { var f = N.defaultState(); Object.keys(s).forEach(function (k) { delete s[k]; }); Object.assign(s, f); s.seen = { intro: 1 }; }, 'Reset to the clean draft.'); break;
      case 'custom-edit': if (isF()) break; state.editCustom = d.id; save(); render(); var fm = document.getElementById('customform'); if (fm) fm.scrollIntoView(); break;
      case 'custom-cancel': state.editCustom = null; save(); render(); break;
      case 'custom-unday': { if (isF()) break; if (sheet.open) closeSheet(); var cu = mineRec(d.id); commit(function (s) { s.custom.forEach(function (c) { if (c.id === d.id) c.date = null; }); }, 'Took ' + (cu ? cu.name : 'it') + ' off this day. It is still in My places.'); break; }
      case 'custom-del': if (isF()) break; if (sheet.open) closeSheet(); commit(function (s) { s.custom = s.custom.filter(function (c) { return c.id !== d.id; }); }, 'Removed.'); break;
      case 'srcf': state.srcFilter = d.v; save(); render(); break;
      case 'hero-pause': heroPaused = !heroPaused; b.setAttribute('aria-pressed', String(heroPaused)); b.textContent = heroPaused ? 'Play' : 'Pause'; startHero(); break;
      case 'goday': e.preventDefault(); location.hash = '#/itinerary/days/' + d.d; break;
      case 'drive-day': selectDrive(driveSel === d.d ? null : d.d); break;
      case 'drive-all': selectDrive(null); break;
      case 'dates-ics': download('japan-2027-dates.ics', datesIcs(), 'text/calendar'); break;
      case 'step': openStep(d.d, d.t, true); break;
      case 'rail': setRail(!document.documentElement.classList.contains('rail-min'), true); break;
      case 'days-edit': try { localStorage.setItem('nb-days-edit', daysEdit() ? '0' : '1'); } catch (e) { /* private window */ } document.body.classList.toggle('days-edit', daysEdit()); render(); break;
      case 'disc-filters': discFOpen = !discFOpen; render(); break;
      case 'show-map': { var mapSection = document.getElementById('ds-' + d.d + '-map'); if (mapSection) { mapSection.classList.toggle('shown'); b.textContent = mapSection.classList.contains('shown') ? 'Hide map' : 'Show map'; b.setAttribute('aria-expanded', String(mapSection.classList.contains('shown'))); var mapEl = mapSection.querySelector('.rmap'); if (mapEl && mapSection.classList.contains('shown')) requestAnimationFrame(function () { mountRoute(mapEl); mapSection.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' }); }); } break; }
      case 'done': { if (isF()) break; var was = !!(state.done && state.done[d.d]); commit(function (s) { s.done = s.done || {}; if (was) delete s.done[d.d]; else s.done[d.d] = true; }, was ? 'Day reopened.' : 'Day marked as planned.'); break; }
      case 'day-start-step': {
        if (isF()) break;
        var curM = +d.cur;
        if (isNaN(curM)) curM = 510;
        var nxM = Math.max(240, Math.min(1200, curM + (+d.step || 0)));
        var nxS = fmtClock(nxM).slice(0, 5);
        commit(function (s) { s.dayStart = s.dayStart || {}; s.dayStart[d.d] = nxS; }, 'Leave ' + nxS + ' on ' + N.fmt(d.d) + '.');
        break;
      }
      case 'day-start-reset': if (isF()) break; commit(function (s) { if (s.dayStart) delete s.dayStart[d.d]; }, 'Start time reset to default.'); break;
      case 'day-confirm-all': {
        if (isF()) break;
        var cx = dayOf(d.d); if (!cx) break;
        var cStay = cx.night ? N.stayOf(cx.night.block, state) : null;
        var cPls = cx.places || [];
        var cBed = function (id) { return !!(cStay && !(cx.custom && cx.custom.length) && cPls.length && cPls[cPls.length - 1] === id && P[id] && cStay.place === id && (P[id].hotel || (P[id].types || []).indexOf('stay') >= 0 || P[id].name === cStay.name)); };
        var bulkIds = [];
        cPls.forEach(function (id, ix) { if (!(id === 'narita-t1' && ix === 0 && cx.type === 'arrival') && !cBed(id)) bulkIds.push(id); });
        (cx.custom || []).forEach(function (c) { bulkIds.push(c.id); });
        commit(function (s) {
          s.stopStatus = s.stopStatus || {};
          bulkIds.forEach(function (id) {
            var k = d.d + ':' + id;
            if (s.stopStatus[k] !== 'skip') s.stopStatus[k] = 'confirmed';
          });
        }, 'Confirmed all stops on ' + N.fmt(d.d) + '.');
        break;
      }
      case 'day-clear-conf': {
        if (isF()) break;
        commit(function (s) {
          if (!s.stopStatus) return;
          Object.keys(s.stopStatus).forEach(function (k) {
            if (k.indexOf(d.d + ':') === 0 && s.stopStatus[k] === 'confirmed') delete s.stopStatus[k];
          });
        }, 'Cleared confirmations on ' + N.fmt(d.d) + '.');
        break;
      }
      case 'stop-dur': {
        if (isF()) break;
        var cd = +d.cur || 60, nd = Math.max(15, Math.min(420, cd + (+d.step || 0)));
        commit(function (s) { s.stopDur = s.stopDur || {}; s.stopDur[d.d + ':' + d.id] = nd; }, 'Stay adjusted to ' + fmtDur(nd) + '.');
        break;
      }
      case 'jump': e.preventDefault(); var el = document.getElementById('d-' + d.d); if (el) { if (el.tagName === 'DETAILS') el.open = true; el.scrollIntoView(); el.setAttribute('tabindex', '-1'); el.focus({ preventScroll: true }); } break;
      case 'poster': openSheet(X().posterSheet); break;
      case 'poster-png': X().posterPng(); break;
      case 'poster-svg': { var su0 = URL.createObjectURL(new Blob([X().posterSvg()], { type: 'image/svg+xml' })), sa = document.createElement('a'); sa.href = su0; sa.download = 'northbound-2027-poster.svg'; sa.click(); setTimeout(function () { URL.revokeObjectURL(su0); }, 4000); break; }
      case 'offline': X().saveOffline(); break;
      case 'new-version': if (!X().takeNew()) location.reload(); break;
      case 'alldays': { var ad = document.getElementById('alldays'); if (ad) { ad.hidden = !ad.hidden; b.setAttribute('aria-expanded', String(!ad.hidden)); } break; }
      case 'qopen': {
        var qf = document.getElementById(b.getAttribute('aria-controls')); if (!qf) break;
        var show = qf.hidden, qw = qf.closest('.qwrap'), qb = qw && qw.querySelector('.qopen');
        qf.hidden = !show; if (qw) qw.classList.toggle('on', show); if (qb) qb.setAttribute('aria-expanded', String(show));
        if (show) { var qi = qf.querySelector('input'); if (qi) qi.focus({ preventScroll: true }); qf.scrollIntoView({ block: 'nearest', behavior: calm ? 'auto' : 'smooth' }); } else if (qb) qb.focus();
        break;
      }
      case 'rmore': { var rc = b.closest('.rchoose'); if (rc) rc.querySelectorAll('[data-more]').forEach(function (x) { x.hidden = false; }); b.remove(); break; }
      case 'psel': {
        var mine = !!d.mine, pkey = d.d + '-' + d.t, pa = wide() && document.getElementById('pd-' + pkey);
        if (pa) {
          selPlace[pkey] = (mine ? 'm:' : '') + d.id;
          pa.innerHTML = placeDetail(d.id, mine, d.d, d.t);
          break;
        }
        var pnm = mine ? (mineRec(d.id) || {}).name : P[d.id].name, pja = !mine && P[d.id].ja ? '<span lang="ja">' + esc(P[d.id].ja) + '</span>' : (mine ? 'My place' : '');
        openSheet(function () { return sheetHead(pnm || 'My place', pja) + '<div class="sheet-body">' + placeDetail(d.id, mine, d.d, d.t, true) + '</div>'; });
        break;
      }
    }
  });
  document.addEventListener('submit', function (e) {
    if (e.target.id === 'syncform') {
      e.preventDefault();
      var kf = new FormData(e.target), kv = String(kf.get('key') || '').trim();
      if (!kv) { toast('Enter your Sync key first.'); return; }
      setSyncKey(kv);
      var su = syncUrl();
      if (!su || typeof fetch !== 'function') return;
      var hadEdits = hasLocalSharedEdits();
      fetch(su + '/plan', { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (cloud) {
        if (cloud && cloud.rev > 0 && cloud.data) {
          if (hadEdits || hasLocalSharedEdits()) {
            syncConflict = cloud;
            syncState.status = 'conflict';
            syncState.err = 'Cloud already has rev ' + cloud.rev + '. Choose Load cloud plan or Keep mine and push.';
            render();
            toast('Cloud plan found (rev ' + cloud.rev + '). Choose which copy to keep.');
            return false;
          }
          return useCloudPlan(cloud, false);
        }
        return pushCloud(true, false, true);
      }).catch(function () {
        syncState.status = 'offline';
        syncState.err = 'Could not reach sync server right now.';
        render();
      });
      return;
    }
    if (e.target.classList && e.target.classList.contains('ch-form')) {
      e.preventDefault();
      if (isF()) return;
      var cf = e.target, fdCh = new FormData(cf), blk = cf.dataset.b;
      var cNm = String(fdCh.get('name') || '').trim();
      if (!cNm || !blk) { toast('Enter a hotel or stay name first.'); return; }
      var cUrl = String(fdCh.get('url') || '').trim();
      if (cUrl && !/^https?:\/\//.test(cUrl)) cUrl = 'https://' + cUrl;
      var cLa = parseFloat(fdCh.get('lat')), cLn = parseFloat(fdCh.get('lng'));
      if ((!isFinite(cLa) || !isFinite(cLn)) && cUrl) {
        var parsedLL = parseMapsLatLng(cUrl);
        if (parsedLL) { cLa = parsedLL.lat; cLn = parsedLL.lng; }
      }
      var cRateRaw = String(fdCh.get('rateYen') || '').trim();
      var cRate = cRateRaw !== '' && isFinite(+cRateRaw) && +cRateRaw >= 0 ? Math.round(+cRateRaw) : null;
      var cWash = String(fdCh.get('washer') || 'unknown');
      var cHb = !!fdCh.get('halfBoard');
      commit(function (s) {
        s.customHotel = s.customHotel || {};
        s.customHotel[blk] = {
          name: cNm,
          url: cUrl,
          lat: isFinite(cLa) ? +cLa.toFixed(5) : null,
          lng: isFinite(cLn) ? +cLn.toFixed(5) : null,
          rateYen: cRate,
          washer: cWash,
          halfBoard: cHb
        };
      }, 'Saved custom stay for ' + N.name(blk) + ': ' + cNm + '.');
      return;
    }
    if (e.target.classList && e.target.classList.contains('qadd')) {
      e.preventDefault();
      if (isF()) return;
      var qf = e.target, qd = new FormData(qf), q = {}; qd.forEach(function (v, k) { q[k] = String(v).trim(); });
      if (!q.name) { toast('Give it a name first.'); return; }
      if (q.url && !/^https?:\/\//.test(q.url)) q.url = 'https://' + q.url;
      commit(function (s) { s.custom.push({ id: 'c-' + Date.now().toString(36), name: q.name, url: q.url, note: q.note, date: qf.dataset.d, block: qf.dataset.b, type: qf.dataset.type, status: 'idea' }); }, 'Added ' + q.name + ' to ' + N.fmt(qf.dataset.d) + '.');
      return;
    }
    if (e.target.id !== 'customform') return;
    e.preventDefault();
    if (isF()) return;
    var fd = new FormData(e.target), o = {}; fd.forEach(function (v, k) { o[k] = String(v).trim(); });
    if (!o.name) { toast('Give it a name first.'); return; }
    if (o.url && !/^https?:\/\//.test(o.url)) o.url = 'https://' + o.url;
    commit(function (s) {
      var id = s.editCustom || 'c-' + Date.now().toString(36);
      var rec = Object.assign({ id: id }, o); if (!o.costStatus) delete rec.costStatus;
      var i = s.custom.findIndex(function (c) { return c.id === id; });
      if (i >= 0) s.custom[i] = rec; else s.custom.push(rec);
      s.editCustom = null;
    }, 'Saved ' + o.name + '.');
  });
  var typing = null;
  function onBind(e) {
    var t = e.target, bd = t.dataset && t.dataset.bind; if (!bd) return;
    var live = e.type === 'input';
    switch (bd) {
      case 'note': if (live) { state.notes[t.dataset.s] = t.value; save(); } break;
      case 'pnote': if (live) { var pid = t.dataset.id, pv = t.value; if (t.dataset.mine === '1') { var cc = mineRec(pid); if (cc) cc.note = pv; } else state.places[pid] = Object.assign({}, state.places[pid], { note: pv }); save(); document.querySelectorAll('[data-note-for]').forEach(function (m) { if (m.getAttribute('data-note-for') !== pid) return; m.hidden = !pv; var sp = m.querySelector('span'); if (sp) sp.textContent = pv; }); } break;
      case 'fnote': if (live) { state.friendNote = t.value; save(); scheduleCloudPush(); } break;
      case 'daynote': if (live) { state.dayNote = state.dayNote || {}; state.dayNote[t.dataset.d] = t.value; save(); } break;
      case 'disc-q': if (live) { state.disc = Object.assign({}, state.disc, { q: t.value }); clearTimeout(typing); typing = setTimeout(function () { save(); render(); var x = document.getElementById('dq'); if (x) { x.focus(); x.setSelectionRange(x.value.length, x.value.length); } }, 350); } break;
      case 'srcq': if (live) { state.srcQ = t.value; clearTimeout(typing); typing = setTimeout(function () { save(); render(); var x = document.getElementById('sq'); if (x) { x.focus(); x.setSelectionRange(x.value.length, x.value.length); } }, 350); } break;
      case 'ed-q': if (live) { edQ = t.value; clearTimeout(edT); edT = setTimeout(function () { if (!sheet.open || !sheetFn) return; var sc = sheet.scrollTop; drawSheet(); sheet.scrollTop = sc; var x = document.getElementById('ed-q'); if (x) { x.focus(); x.setSelectionRange(x.value.length, x.value.length); } }, 300); } break;
      case 'day-start': if (live) { if (/^\d{2}:\d{2}$/.test(t.value) && (!state.dayStart || state.dayStart[t.dataset.d] !== t.value)) { clearTimeout(typing); typing = setTimeout(function () { commit(function (s) { s.dayStart = s.dayStart || {}; s.dayStart[t.dataset.d] = t.value; }, 'Leave ' + t.value + ' on ' + N.fmt(t.dataset.d) + '.'); }, 450); } break; } break;
      case 'bk-memo': if (live) { var bm = state.bookings[t.dataset.id] || {}; bm.memo = t.value; state.bookings[t.dataset.id] = bm; save(); } break;
    }
    if (live) return;
    switch (bd) {
      case 'disc-block': state.disc = Object.assign({}, state.disc, { loc: t.value, block: t.value.indexOf('blk:') === 0 ? t.value.slice(4) : '' }); save(); if (location.hash.indexOf('#/discover/') === 0) location.hash = '#/discover'; else render(); break;
      case 'disc-type': state.disc = Object.assign({}, state.disc, { type: t.value }); save(); render(); break;
      case 'disc-show': state.disc = Object.assign({}, state.disc, { show: t.value }); save(); render(); break;
      case 'disc-sort': state.disc = Object.assign({}, state.disc, { sort: t.value }); save(); render(); break;
      case 'pdate': if (isF()) break; commit(function (s) { assignPlace(s, t.dataset.id, t.value); }, t.value ? 'Assigned to ' + N.fmt(t.value) + '.' : 'Unassigned. It stays in your picks.'); break;
      case 'fx': if (+t.value > 0) commit(function (s) { s.budget.fx = +t.value; }); break;
      case 'flight': commit(function (s) { s.budget.flightSgd = t.value === '' ? null : +t.value; }); break;
      case 'actual': commit(function (s) { if (t.value === '') delete s.budget.actual[t.dataset.id]; else s.budget.actual[t.dataset.id] = +t.value; }); break;
      case 'hotel': if (isF()) break; commit(function (s) { s.hotel = s.hotel || {}; if (s.customHotel) delete s.customHotel[t.dataset.b]; if (t.value) s.hotel[t.dataset.b] = t.value; else delete s.hotel[t.dataset.b]; }, t.value ? 'Hotel chosen for ' + N.name(t.dataset.b) + '. The laundry rule now uses it.' : 'Back to the draft stay for ' + N.name(t.dataset.b) + '.'); break;
      case 'stop-status': {
        if (isF()) break;
        var sk = t.dataset.d + ':' + t.dataset.id, nv = t.value, stopLabels = { confirmed: 'Confirmed', maybe: 'Maybe', skip: 'Skip' };
        var pObj = P[t.dataset.id] || mineRec(t.dataset.id), pNm = (pObj && pObj.name) || 'Stop';
        lastSavedStop = sk;
        clearTimeout(lastSavedT);
        lastSavedT = setTimeout(function () { if (lastSavedStop === sk) { lastSavedStop = ''; document.querySelectorAll('.ds-saved-cue').forEach(function (el) { el.remove(); }); } }, 2800);
        commit(function (s) { s.stopStatus = s.stopStatus || {}; if (nv) s.stopStatus[sk] = nv; else delete s.stopStatus[sk]; }, nv ? 'Saved: ' + pNm + ' marked ' + (stopLabels[nv] || nv) + '.' : 'Cleared status for ' + pNm + '.');
        break;
      }
      case 'day-start': {
        if (isF()) break;
        clearTimeout(typing);
        if (!/^\d{2}:\d{2}$/.test(t.value)) break;
        if (state.dayStart && state.dayStart[t.dataset.d] === t.value) break;
        commit(function (s) { s.dayStart = s.dayStart || {}; s.dayStart[t.dataset.d] = t.value; }, 'Leave ' + t.value + ' on ' + N.fmt(t.dataset.d) + '.');
        break;
      }
      case 'pace-buf': {
        if (isF()) break;
        if (!BUF_CFG[t.value]) break;
        commit(function (s) { s.paceBuf = t.value; }, 'Timing buffer: ' + BUF_CFG[t.value].label + '.');
        break;
      }
      case 'stop-cat': {
        if (isF()) break;
        if (!PLACE_CATS[t.value]) break;
        commit(function (s) { s.stopCat = s.stopCat || {}; s.stopCat[t.dataset.id] = t.value; }, 'Category updated to ' + PLACE_CATS[t.value].label + '.');
        break;
      }
      case 'wash': if (isF()) break; commit(function (s) { if (t.value === 'auto') delete s.wash[t.dataset.d]; else s.wash[t.dataset.d] = t.value === 'wash'; }); break;
      case 'bk-price': commit(function (s) { var x = s.bookings[t.dataset.id] || {}; x.price = t.value === '' ? null : +t.value; s.bookings[t.dataset.id] = x; }); break;
      case 'private': state.privateExport = t.checked; save(); render(); break;
      case 'ed-addslot': edSlot = t.value; break;
      case 'ed-all': edAll = t.checked; drawSheet(); break;
      case 'ed-slot': if (isF()) break; editDay(t.dataset.d, function (ed) { var i = ed.items.findIndex(function (it) { return it.id === t.dataset.id; }); if (i < 0) return; var it = ed.items.splice(i, 1)[0]; it.slot = t.value; ed.items.push(it); sortSlot(ed.items, it.slot); }); break;
      case 'ed-time': if (isF()) break; editDay(t.dataset.d, function (ed) { var it = ed.items.filter(function (x) { return x.id === t.dataset.id; })[0]; if (!it) return; if (t.value) it.time = t.value; else delete it.time; sortSlot(ed.items, it.slot); }); break;
      case 'pv-port': pending.usePort = t.checked; sheet.innerHTML = previewSheet(); sheetLevels(sheet); break;
      case 'pv-bal': pending.useBal = t.checked; sheet.innerHTML = previewSheet(); sheetLevels(sheet); break;
      case 'import': {
        var file = t.files && t.files[0]; if (!file) return;
        file.text().then(function (txt) {
          var o; try { o = JSON.parse(txt); } catch (er) { toast('That file is not valid JSON.'); return; }
          var errs = validImport(o);
          if (errs.length) { openSheet(function () { return sheetHead('Backup not imported') + '<div class="sheet-body"><ul class="ticks">' + errs.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul><button class="btn" data-act="close">Close</button></div>'; }); return; }
          var gone = Object.keys(o.hotel || {}).length - Object.keys(cleanHotel(o.hotel)).length;
          commit(function (s) { var m = merge(o); Object.keys(s).forEach(function (k) { delete s[k]; }); Object.assign(s, m); }, 'Backup imported.' + (gone ? ' ' + gone + ' hotel choice' + (gone === 1 ? ' was' : 's were') + ' left out because that hotel is no longer offered for that base.' : ''));
        });
        break;
      }
    }
  }
  document.addEventListener('input', function (e) {
    if (e.target && e.target.name === 'url' && e.target.closest('.ch-form')) {
      var parsed = parseMapsLatLng(e.target.value);
      if (parsed) {
        var fm = e.target.closest('.ch-form'), laIn = fm.querySelector('input[name="lat"]'), lnIn = fm.querySelector('input[name="lng"]');
        if (laIn && !laIn.value) laIn.value = parsed.lat;
        if (lnIn && !lnIn.value) lnIn.value = parsed.lng;
      }
    }
    onBind(e);
  });
  document.addEventListener('change', onBind);
  document.addEventListener('keydown', function (e) {
    if ((e.key === 'Enter' || e.key === ' ') && e.target && e.target.classList && e.target.classList.contains('place') && e.target.dataset.cardPlace) {
      e.preventDefault();
      openPlace(e.target.dataset.cardPlace);
    }
  });
  var dragStopCtx = null;
  document.addEventListener('dragstart', function (e) {
    var row = e.target.closest('[data-drag-stop]');
    if (!row || isF()) return;
    dragStopCtx = { d: row.dataset.d, id: row.dataset.id };
    row.classList.add('is-dragging');
    if (e.dataTransfer) { e.dataTransfer.effectAllowed = 'move'; try { e.dataTransfer.setData('text/plain', row.dataset.id); } catch (err) { /* ignore */ } }
  });
  document.addEventListener('dragover', function (e) {
    if (!dragStopCtx) return;
    var row = e.target.closest('[data-drag-stop]');
    if (row && row.dataset.d === dragStopCtx.d && row.dataset.id !== dragStopCtx.id) {
      e.preventDefault();
      if (e.dataTransfer) e.dataTransfer.dropEffect = 'move';
      document.querySelectorAll('.ds-row.is-drop-target').forEach(function (el) { if (el !== row) el.classList.remove('is-drop-target'); });
      row.classList.add('is-drop-target');
    }
  });
  document.addEventListener('drop', function (e) {
    if (!dragStopCtx) return;
    var row = e.target.closest('[data-drag-stop]');
    if (row && row.dataset.d === dragStopCtx.d && row.dataset.id !== dragStopCtx.id) {
      e.preventDefault();
      moveStopOrder(dragStopCtx.d, dragStopCtx.id, row.dataset.id);
    }
    dragStopCtx = null;
    document.querySelectorAll('.ds-row.is-dragging, .ds-row.is-drop-target').forEach(function (el) { el.classList.remove('is-dragging', 'is-drop-target'); });
  });
  document.addEventListener('dragend', function () {
    dragStopCtx = null;
    document.querySelectorAll('.ds-row.is-dragging, .ds-row.is-drop-target').forEach(function (el) { el.classList.remove('is-dragging', 'is-drop-target'); });
  });
  window.addEventListener('hashchange', function () { if (sheet.open) closeSheet(); var go = function () { var h = hashParts(); render(); if (h.view !== 'itinerary' || !/^#d-/.test(location.hash)) window.scrollTo(0, 0); main.focus({ preventScroll: true }); }; if (window.NBMOTION) window.NBMOTION.page(go); else go(); });
  document.addEventListener('keydown', function (e) { if ((e.ctrlKey || e.metaKey) && e.key === 'z' && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) { e.preventDefault(); doUndo(); } });

  var MENUS = 'details.est[open], details.tools[open]';
  document.addEventListener('click', function (e) { document.querySelectorAll(MENUS).forEach(function (dd) { if (!dd.contains(e.target)) dd.open = false; }); });
  document.addEventListener('keydown', function (e) { if (e.key !== 'Escape') return; document.querySelectorAll(MENUS).forEach(function (dd) { dd.open = false; var su = dd.querySelector('summary'); if (su) su.focus(); }); });
  if (window.matchMedia) { var mqW = window.matchMedia('(min-width: 900px)'); if (mqW.addEventListener) mqW.addEventListener('change', function () { render(); }); }

  X().bindTip(document.getElementById('main'));
  X().startOffline();
  window.NBAPP = { state: function () { return state; }, route: function () { return route; }, maps: function () { return maps; }, render: render };
  render();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitHero);
  window.addEventListener('resize', function () { clearTimeout(fitHero._t); fitHero._t = setTimeout(fitHero, 150); });
  if (planNote) toast(planNote);
  if (syncUrl() && !planNote) pullCloud(false);
  if (syncUrl() && typeof setInterval === 'function') {
    setInterval(function () {
      if (document.visibilityState === 'visible') pullCloud(false);
    }, 90000);
  }
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'hidden') flushCloudPush();
    else if (document.visibilityState === 'visible' && syncUrl() && (syncDirty || Date.now() - syncState.lastPull > 30000)) pullCloud(false);
  });
  window.addEventListener('pagehide', flushCloudPush);
})();
