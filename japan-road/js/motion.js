/* Northbound motion and light. The dark switch, page changes, rows that slide to their new place, the car on the day's road and the trip map
   that draws itself. Everything moves with transform and opacity, and nothing moves when the phone asks for less motion. */
window.NBMOTION = (function () {
  var root = document.documentElement, still = window.matchMedia('(prefers-reduced-motion: reduce)'), night = window.matchMedia('(prefers-color-scheme: dark)'), KEY = 'nb-theme';
  var OUT = 'cubic-bezier(0.23, 1, 0.32, 1)', INOUT = 'cubic-bezier(0.77, 0, 0.175, 1)', TABS = ['start', 'decide', 'route', 'options', 'list', 'itinerary', 'food', 'drive', 'road', 'move', 'book', 'dates', 'discover', 'place', 'research'];
  function calm() { return still.matches; }
  function $(s, r) { return (r || document).querySelector(s); }
  /* Safari's engine (every browser on an iPhone) crashed on the third page change in a row through Book and More, so it changes page without this effect. */
  var UA = navigator.userAgent, VT = !!document.startViewTransition && !(/AppleWebKit\//.test(UA) && !/Chrome\//.test(UA));
  function all(s, r) { return [].slice.call((r || document).querySelectorAll(s)); }

  /* ---------- day and night ---------- */
  function pref() { try { return localStorage.getItem(KEY) || 'auto'; } catch (e) { return 'auto'; } }
  function dark(p) { return p === 'dark' || p !== 'light' && night.matches; }
  function mark() {
    var p = pref(), d = dark(p); all('[data-act="theme"]').forEach(function (b) { b.setAttribute('aria-pressed', String(d)); });
    all('[data-theme-set]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.themeSet === p)); });
  }
  function paint() { var d = dark(pref()), m = $('meta[name="theme-color"]'); root.dataset.theme = d ? 'dark' : 'light'; if (m) m.content = d ? '#0E141A' : '#0066B3'; mark(); }
  function setTheme(p, x, y) {
    var was = root.dataset.theme; try { localStorage.setItem(KEY, p); } catch (e) { /* private window */ }
    if (calm() || !VT || (dark(p) ? 'dark' : 'light') === was) { paint(); return; }
    root.classList.add('vt-theme'); var t = document.startViewTransition(paint), end = function () { root.classList.remove('vt-theme'); };
    t.ready.then(function () { var r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)); root.animate({ clipPath: ['circle(0px at ' + x + 'px ' + y + 'px)', 'circle(' + r + 'px at ' + x + 'px ' + y + 'px)'] }, { duration: 420, easing: INOUT, pseudoElement: '::view-transition-new(root)' }); }).catch(function () { /* skipped */ });
    t.finished.then(end, end);
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-act="theme"], [data-theme-set]'); if (!b) return; var q = b.getBoundingClientRect(), p = b.dataset.themeSet || (root.dataset.theme === 'dark' ? 'light' : 'dark');
    setTheme(p, q.left + q.width / 2, q.top + q.height / 2);
  });
  if (night.addEventListener) night.addEventListener('change', paint);
  window.addEventListener('storage', function (e) { if (e.key === KEY) paint(); });

  /* ---------- from page to page ---------- */
  function viewOf(h) { return (String(h).replace(/^#\/?/, '').split(/[/?]/)[0] || 'start'); }
  var lastHash = location.hash;
  function page(go) {
    var a = viewOf(lastHash), b = viewOf(location.hash), i = TABS.indexOf(a), j = TABS.indexOf(b); lastHash = location.hash;
    if (a === b || calm() || !VT || document.hidden) { go(); return; }
    root.dataset.vt = j >= i ? 'fwd' : 'back'; var t = document.startViewTransition(go), end = function () { delete root.dataset.vt; }; t.ready.catch(function () { /* skipped */ }); t.finished.then(end, end);
  }

  /* ---------- around every render ---------- */
  var key = '', ribX = null, carFn = null;
  function rows() { return all('.day-sheet:not([hidden]) [data-rowkey]'); }
  function before(main) {
    var k = location.hash, rib = $('.rib ol', main), sx = {}, st = { same: k === key, top: {}, sx: sx }; main.dataset.fresh = st.same ? '0' : '1'; key = k;
    if (rib) ribX = rib.scrollLeft; all('[data-sx]').forEach(function (el) { if (el.scrollLeft) sx[el.dataset.sx] = el.scrollLeft; });
    if (st.same && !calm()) rows().forEach(function (r) { st.top[r.dataset.rowkey] = r.getBoundingClientRect().top; }); return st;
  }
  function after(main, st) {
    mark(); all('[data-sx]').forEach(function (el) { if (st.sx[el.dataset.sx]) el.scrollLeft = st.sx[el.dataset.sx]; });
    var rib = $('.rib ol', main), cur = rib && $('[aria-current]', rib);
    if (cur) { var to = Math.max(0, cur.parentNode.offsetLeft - (rib.clientWidth - cur.offsetWidth) / 2); if (ribX != null) rib.scrollLeft = ribX; if (Math.abs(rib.scrollLeft - to) > 2) { if (ribX == null || calm()) rib.scrollLeft = to; else rib.scrollTo({ left: to, behavior: 'smooth' }); } }
    if (st.same && !calm() && Object.keys(st.top).length) rows().forEach(function (r) {
      var q = r.getBoundingClientRect(), o = st.top[r.dataset.rowkey]; if (q.bottom < -200 || q.top > innerHeight + 200) return;
      if (o == null) r.animate({ opacity: [0, 1], transform: ['translateY(10px) scale(.985)', 'none'] }, { duration: 280, easing: OUT }); else if (Math.abs(o - q.top) > 2 && Math.abs(o - q.top) < 1400) r.animate({ transform: ['translateY(' + (o - q.top) + 'px)', 'none'] }, { duration: 260, easing: OUT });
    });
    vehicle(); if (!st.same) drawTrip(main);
  }

  /* A shortlisted dish flies to its meal, so you see where it went. */
  function shown(el) { if (!el) return null; var q = el.getBoundingClientRect(); return q.width && q.bottom > 60 && q.top < innerHeight - 60 ? q : null; }
  function fly(card, sels) {
    var d = card && $('.dish', card); if (!d || calm()) return; var a = d.getBoundingClientRect(), g = d.cloneNode(true), host = $('dialog[open]') || document.body;
    requestAnimationFrame(function () {
      var t = null, b = null; [].concat(sels).forEach(function (s) { if (!b) { t = $(s); b = shown(t); } }); if (!b || host !== document.body) return; g.classList.add('flying'); g.style.cssText += 'left:' + a.left + 'px;top:' + a.top + 'px;width:' + a.width + 'px;height:' + a.height + 'px'; host.appendChild(g);
      var s = Math.max(0.12, Math.min(b.width / a.width, b.height / a.height)), dx = b.left + b.width / 2 - a.left - a.width / 2, dy = b.top + b.height / 2 - a.top - a.height / 2;
      g.animate([{ transform: 'none', opacity: 1 }, { transform: 'translate(' + dx * 0.45 + 'px,' + (dy * 0.45 - 40) + 'px) scale(' + (1 + s) / 2 + ')', opacity: 1, offset: 0.45 }, { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(' + s + ')', opacity: 0.3 }], { duration: 420, easing: INOUT }).finished.then(function () { g.remove(); t.animate({ transform: ['scale(1)', 'scale(1.14)', 'scale(1)'] }, { duration: 220, easing: OUT }); }, function () { g.remove(); });
    });
  }
  function pop(sel) { var el = $(sel); if (el && !calm()) el.animate({ transform: ['scale(.9)', 'scale(1.18)', 'scale(1)'] }, { duration: 260, easing: OUT }); }

  /* ---------- the car on the day's road ---------- */
  var VI = {
    car: '<path d="M4 15.5v-3.5l2-4.5h12l2 4.5v3.5zM4 12h16"/><circle cx="7.8" cy="16" r="1.7"/><circle cx="16.2" cy="16" r="1.7"/>', walk: '<circle cx="13" cy="5" r="1.7"/><path d="M9.5 20l2-5.5-2-2 1-4.5 3.5 1.5 1 2.5 2.5 1M13 13.5l2 2.5 1 4"/>',
    train: '<rect x="6.5" y="4" width="11" height="13" rx="3"/><path d="M6.5 11h11M9 20l1.5-3M15 20l-1.5-3"/>', bus: '<rect x="5" y="5" width="14" height="12" rx="2"/><path d="M5 11.5h14"/><circle cx="8.5" cy="17.5" r="1.5"/><circle cx="15.5" cy="17.5" r="1.5"/>',
    ferry: '<path d="M4 14h16l-2.5 5h-11zM7 14V9.5h10V14M12 9.5V5"/>', plane: '<path d="M10.5 13.5L4 11.5l1.2-1.2 6.8.2 4-4c1-1 2.6-1.4 3-1s0 2-1 3l-4 4 .4 6.6-1.3 1.3-2.2-6.5-3 2.7"/>'
  };
  function vehicle() {
    if (carFn) { window.removeEventListener('scroll', carFn); carFn = null; } var L = $('.day-sheet:not([hidden]) .ds-timeline'); if (!L || calm()) return;
    var kids = [].slice.call(L.children).filter(function (li) { return $('.ds-body', li); }); if (kids.length < 3) return; var body = $('.ds-body', kids[0]), m = document.createElement('li'); m.className = 'rail-car'; m.setAttribute('aria-hidden', 'true'); L.appendChild(m);
    var x = body.getBoundingClientRect().left - L.getBoundingClientRect().left + 4, want = 'car', kind = '', busy = false;
    var kindOf = function (li) { return ['plane', 'ferry', 'train', 'bus', 'walk', 'car'].filter(function (k) { return li.classList.contains(k) || li.classList.contains('ds-' + k); })[0]; };
    var step = function () {
      busy = false; if (!m.isConnected) return; var box = L.getBoundingClientRect(), line = innerHeight * 0.42, y = Math.max(20, Math.min(box.height - 24, line - box.top)), at = null, near = false;
      kids.forEach(function (li) { var t = li.offsetTop - kids[0].offsetTop; if (t <= y) { at = li; if (li.classList.contains('hop')) want = kindOf(li) || want; } if (li.classList.contains('ds-stop') && Math.abs(t + 22 - y) < 24) near = true; });
      if (want !== kind) { kind = want; m.innerHTML = '<svg viewBox="0 0 24 24">' + (VI[kind] || VI.car) + '</svg>'; } m.classList.toggle('in', !near && box.top < line && box.bottom > line && !!at); m.style.transform = 'translate(' + x + 'px,' + y + 'px)';
    };
    carFn = function () { if (!busy) { busy = true; requestAnimationFrame(step); } }; window.addEventListener('scroll', carFn, { passive: true }); step();
  }

  /* ---------- the trip map draws itself, once a visit ---------- */
  function drawTrip(main) {
    var svg = $('.at-map', main), p = svg && $('.at-car', svg); if (!p || calm() || !p.getTotalLength) return; try { if (sessionStorage.getItem('nb-drawn')) return; sessionStorage.setItem('nb-drawn', '1'); } catch (e) { return; }
    var n = p.getTotalLength(), T = 2200, h = $('.at-halo', svg), dot = document.createElementNS('http://www.w3.org/2000/svg', 'g'); if (!(n > 0)) return; dot.setAttribute('class', 'at-go-car'); dot.innerHTML = '<circle r="12"/><g transform="translate(-10 -10) scale(.83)">' + VI.car + '</g>'; svg.appendChild(dot);
    [p, h].forEach(function (q) { if (q) q.animate([{ strokeDasharray: n + ' ' + n, strokeDashoffset: n }, { strokeDasharray: n + ' ' + n, strokeDashoffset: 0 }], { duration: T, easing: 'linear' }); });
    var u = p.getAttribute('pathLength'); if (u) { p.removeAttribute('pathLength'); }
    all('.at-train, .at-bus, .at-ferry, .at-plane', svg).forEach(function (q) { q.animate({ opacity: [0, 1] }, { duration: 500, delay: T - 300, easing: 'ease-out', fill: 'backwards' }); });
    all('.at-dot', svg).forEach(function (c, i) { c.animate({ opacity: [0, 1] }, { duration: 240, delay: 200 + i * 90, easing: 'ease-out', fill: 'backwards' }); });
    var t0 = 0, run = function (now) { if (!dot.isConnected) return; if (!t0) t0 = now; var k = Math.min(1, (now - t0) / T), q = p.getPointAtLength(n * k); dot.setAttribute('transform', 'translate(' + q.x.toFixed(1) + ' ' + q.y.toFixed(1) + ')'); if (k < 1) requestAnimationFrame(run); else dot.animate({ opacity: [1, 0] }, { duration: 400, fill: 'forwards' }).finished.then(function () { dot.remove(); if (u) p.setAttribute('pathLength', u); }, function () {}); }; requestAnimationFrame(run);
  }

  /* A tap on the day bar goes to that stop in the list. */
  document.addEventListener('click', function (e) { var g = e.target.closest && e.target.closest('[data-gl]'); if (!g) return; var r = $('.day-sheet:not([hidden]) [data-rowkey="' + g.dataset.gl.replace(/"/g, '') + '"]'); if (r) r.scrollIntoView({ behavior: calm() ? 'auto' : 'smooth', block: 'center' }); });
  paint();
  return { page: page, before: before, after: after, fly: fly, pop: pop, setTheme: setTheme, calm: calm };
})();
