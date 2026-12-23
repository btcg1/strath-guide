/* Northbound 2027: the trip slider on the Start page. Drag through the days to see how full each one is, where you sleep, and the photo.
   app.js calls window.NBT(ctx) once. It only reads the plan. */
window.NBT = function (C) {
  'use strict';
  var N = C.N, esc = C.esc, at = null, timer = null, memo = { k: '', v: null };
  var LOAD = [['chill', 'Easy'], ['steady', 'Steady'], ['full', 'Full']];
  var clock = function (m) { m = Math.round(m); return ('0' + Math.floor(m / 60) % 24).slice(-2) + ':' + ('0' + m % 60).slice(-2); };
  var hrs = function (m) { var h = Math.round(m / 30) / 2; return h + ' h'; };
  /* Easy: up to 8 hours between leaving and the hotel, with under 3 hours of driving. Full: over 10.5 hours, or over 5 hours of driving. */
  function data() {
    var days = C.route().days, k = C.key(); if (memo.k === k) return memo.v;
    var drv = {}; C.driveDays().forEach(function (d) { drv[d.date || (days[d.i] || {}).date] = d; });
    memo.v = days.map(function (x) {
      var p = null; try { p = C.dayPlan(x); } catch (e) { p = null; }
      var ok = p && p.eta != null && p.leave != null && p.eta > p.leave, out = ok ? p.eta - p.leave - (p.idle || 0) : null, dr = drv[x.date], dm = dr ? dr.drive : 0;
      return { d: x.date, t: (x.plan && (x.plan.short || x.plan.title)) || x.title, st: x.night ? x.night.stage : '', out: out, leave: ok ? p.leave : null, eta: ok ? p.eta : null, drive: dm, km: dr ? dr.km : 0, stay: p && p.stay ? p.stay.name : '', town: x.night ? N.name(x.night.block) : '', from: x.night ? x.night.checkIn : '', photo: C.photo(x), load: out == null ? 'steady' : out > 630 || dm > 300 ? 'full' : out <= 480 && dm < 180 ? 'chill' : 'steady' };
    });
    memo.k = k; return memo.v;
  }
  function idx(v) { var t = C.todayIso(), i = v.map(function (x) { return x.d; }).indexOf(t); return at != null && at < v.length ? at : i >= 0 ? i : 0; }
  function card(v, i) {
    var x = v[i], w = LOAD.filter(function (l) { return l[0] === x.load; })[0][1];
    return '<div class="tl-ph">' + (x.photo ? C.pimg(x.photo) : '') + '</div><div class="tl-tx"><p class="tl-k"><span>' + esc(N.fmt(x.d)) + ', day ' + (i + 1) + '</span><span class="tl-load ' + x.load + '">' + w + ' day</span></p><h4>' + esc(x.t) + '</h4>' +
      '<p class="tl-m">' + (x.out != null ? clock(x.leave) + ' to ' + clock(x.eta) : '') + (x.drive ? '<span>' + hrs(x.drive) + ' driving</span>' : '') + (x.town ? '<span>Sleep in ' + esc(x.town.split(',')[0].replace(/\s*\(.*$/, '')) + '</span>' : '') + '</p><a class="btn" href="#/itinerary/days/' + x.d + '">Open this day</a></div>';
  }
  function view() {
    var v = data(); if (!v.length) return ''; var i = idx(v), mx = Math.max.apply(null, v.map(function (x) { return x.out || 0; })) || 1, n = { chill: 0, steady: 0, full: 0 }; v.forEach(function (x) { n[x.load]++; });
    return '<section class="panel tl" aria-labelledby="tl-h"><div class="tl-top"><h3 id="tl-h">Slide through the trip</h3><button type="button" class="btn" data-tl="play" aria-pressed="false">Play</button></div>' +
      '<div class="tl-card" id="tl-card" aria-live="polite">' + card(v, i) + '</div>' +
      '<div class="tl-strip" id="tl-strip" aria-hidden="true">' + v.map(function (x, j) { return '<i class="' + x.load + (j === i ? ' on' : '') + '" style="height:' + (x.out == null ? 30 : Math.max(18, Math.round(x.out / mx * 100))) + '%"></i>'; }).join('') + '</div>' +
      '<input type="range" id="tl-range" min="0" max="' + (v.length - 1) + '" step="1" value="' + i + '" aria-label="Day of the trip" aria-valuetext="' + esc(N.fmt(v[i].d)) + '">' +
      '<ul class="tl-key">' + LOAD.map(function (l) { return '<li><i class="' + l[0] + '"></i>' + n[l[0]] + ' ' + l[1].toLowerCase() + '</li>'; }).join('') + '<li class="muted">Taller bar, longer day</li></ul></section>';
  }
  function set(i, keep) {
    var v = data(), r = document.getElementById('tl-range'), c = document.getElementById('tl-card'); if (!c || !v[i]) return; at = i;
    c.innerHTML = card(v, i); if (r) { if (+r.value !== i) r.value = i; r.setAttribute('aria-valuetext', N.fmt(v[i].d)); }
    document.querySelectorAll('#tl-strip i').forEach(function (b, j) { b.classList.toggle('on', j === i); });
    document.querySelectorAll('.at-map .at-on').forEach(function (a) { a.classList.remove('at-on'); });
    var a = v[i].from && document.querySelector('.at-map a[href="#/itinerary/days/' + v[i].from + '"]'); if (a) a.classList.add('at-on');
    if (!keep) stop();
  }
  function stop() { clearInterval(timer); timer = null; var b = document.querySelector('[data-tl="play"]'); if (b) { b.textContent = 'Play'; b.setAttribute('aria-pressed', 'false'); } }
  document.addEventListener('input', function (e) { if (e.target.id === 'tl-range') set(+e.target.value); });
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-tl="play"]'); if (!b) return; if (timer) { stop(); return; }
    var v = data(); if (at == null || at >= v.length - 1) set(0, true); b.textContent = 'Pause'; b.setAttribute('aria-pressed', 'true');
    timer = setInterval(function () { if (!document.getElementById('tl-card') || at >= data().length - 1) { stop(); return; } set((at || 0) + 1, true); }, 1600);
  });
  /* A finger on the bars works too. */
  function pick(e) { var s = e.target.closest && e.target.closest('#tl-strip'); if (!s || (e.type === 'pointermove' && !e.buttons)) return; var r = s.getBoundingClientRect(), n = s.children.length; set(Math.max(0, Math.min(n - 1, Math.floor((e.clientX - r.left) / r.width * n)))); }
  document.addEventListener('pointerdown', pick); document.addEventListener('pointermove', pick);
  return { view: view, data: data, key: C.key };
};
