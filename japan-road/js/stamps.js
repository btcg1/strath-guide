/* Northbound 2027: the stamp book. One stamp for each town you sleep in, like the ones at Japanese stations.
   app.js calls window.NBK(ctx) once. What you stamp stays in this browser. */
window.NBK = function (C) {
  'use strict';
  var N = C.N, esc = C.esc, KEY = 'northbound-stamps-v1';
  var INK = { r1: '#b5342b', shizuoka: '#27467c', solo: '#2f6a4c', tokyo: '#5a3c74' };
  var NAME = { r1: 'Car trip', shizuoka: 'Shizuoka and Izu', solo: 'Kyushu and solo days', tokyo: 'Tokyo' };
  var ART = {
    mountain: 'M4 22 22 5l9 9 7-6 18 14', fuji: 'M4 22C16 18 21 9 25 4h10c4 5 9 14 21 18M22 9l4 3 4-3 4 3 4-3', wave: 'M2 12q7-10 14 0t14 0 14 0 14 0M2 21q7-10 14 0t14 0 14 0 14 0',
    onsen: 'M13 14c-6 9 40 9 34 0M22 14q-4-4 0-7t0-6M30 14q-4-4 0-7t0-6M38 14q-4-4 0-7t0-6', castle: 'M15 22v-7h30v7M9 15l9-6h24l9 6zM21 9V5h18v4M16 5l8-5h12l8 5z',
    volcano: 'M4 22 23 9h13l20 13M27 6q-5-4 2-6 8 1 4 6', train: 'M12 3h36v13H12zM17 6h8v5h-8zM35 6h8v5h-8zM28 6h4v5h-4zM18 16l-4 6M42 16l4 6M12 19h36', torii: 'M9 3q21 4 42 0M14 10h32M20 5v17M40 5v17',
    boat: 'M8 14h44l-6 7H14zM30 14V2l12 10zM4 23h52', tower: 'M30 0v5M30 5 20 22M30 5l10 17M25 14h10M23 18h14'
  };
  var TOWN = { '水戸': 'torii', '大子町': 'mountain', '会津若松': 'castle', '大館': 'train', '十二湖': 'wave', '肘折温泉': 'onsen', '新潟': 'boat', '小木': 'boat', '沼田・水上': 'train', '軽井沢': 'volcano', '甲府': 'fuji', '富士宮': 'fuji', '静岡市': 'fuji', '熱海': 'onsen', '伊東': 'onsen', '長崎': 'boat', '熊本': 'castle', '鹿児島': 'volcano', '宮崎': 'wave', '高千穂': 'torii', '東京': 'tower' };
  function read() { try { var v = JSON.parse(C.lsGet(KEY) || '{}'); return v && typeof v === 'object' && !Array.isArray(v) ? v : {}; } catch (e) { return {}; } }
  function list() {
    var out = [];
    C.route().stays.forEach(function (s) {
      var b = C.M.blocks[s.block] || {}, ja = b.ja || b.name || s.block, last = out[out.length - 1];
      if (last && last.ja === ja) { last.nights += s.nights; return; }
      out.push({ id: s.block, ja: ja, name: N.name(s.block), date: s.checkIn, nights: s.nights, stage: INK[s.stage] ? s.stage : 'r1' });
    });
    return out;
  }
  function dot(d) { return d.slice(0, 4) + '.' + (+d.slice(5, 7)) + '.' + (+d.slice(8)); }
  /* One stamp in a 120 by 120 box. */
  function art(t, i, ink) {
    var frame = [
      '<circle cx="60" cy="60" r="55"/><circle cx="60" cy="60" r="50" stroke-width="1"/>',
      '<path d="M37 6h46l31 31v46l-31 31H37L6 83V37z"/><path d="M39 11h42l28 28v42l-28 28H39L11 81V39z" stroke-width="1"/>',
      '<circle cx="60" cy="60" r="55" stroke-dasharray="7 3"/><circle cx="60" cy="60" r="49" stroke-width="1"/>'][i % 3];
    var fs = Math.min(27, 88 / Math.max(2, t.ja.length));
    return '<g fill="none" stroke="' + ink + '" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round">' + frame + '<path d="' + (ART[TOWN[t.ja]] || ART.mountain) + '" transform="translate(27 20) scale(1.1)" stroke-width="2"/></g>' +
      '<g fill="' + ink + '" text-anchor="middle"><text x="60" y="74" font-family="Noto Serif JP,Yu Mincho,Hiragino Mincho ProN,serif" font-weight="700" font-size="' + fs.toFixed(1) + '">' + esc(t.ja) + '</text><text x="60" y="92" font-family="Overpass,Arial,sans-serif" font-weight="500" font-size="12">' + dot(t.date) + '</text></g>';
  }
  function count(L, S) { return L.filter(function (t) { return S[t.id]; }).length; }
  function head(L, S) { var n = count(L, S); return '<p class="stp-n"><b class="num">' + n + '</b> of ' + L.length + ' stamped</p><div class="stp-bar"><i style="width:' + (L.length ? n / L.length * 100 : 0) + '%"></i></div>'; }
  function cell(t, i, on) {
    return '<li><button type="button" class="stp' + (on ? ' on' : '') + '" data-stp="' + esc(t.id) + '" aria-pressed="' + !!on + '" style="--r:' + [-5, 3, -2, 6, -4][i % 5] + 'deg"><svg viewBox="0 0 120 120" aria-hidden="true">' + art(t, i, on ? INK[t.stage] : '#a9a08f') + '</svg><span>' + esc(t.name) + '</span><small>' + N.fmt(t.date).replace(/^\w+ /, '') + (t.nights > 1 ? ', ' + t.nights + ' nights' : '') + '</small></button></li>';
  }
  function view() {
    var L = list(), S = read(), html = '<section class="panel stp-head"><h2>Stamp book</h2><p>Tap a town once you have slept there.</p><div id="stp-count" aria-live="polite">' + head(L, S) + '</div></section>', cur = '';
    L.forEach(function (t, i) {
      if (t.stage !== cur) { html += (cur ? '</ul></section>' : '') + '<section class="stp-sec"><h3>' + NAME[t.stage] + '</h3><ul class="plain stp-grid">'; cur = t.stage; }
      html += cell(t, i, S[t.id]);
    });
    return html + (cur ? '</ul></section>' : '') + '<p class="row"><button type="button" class="btn" data-stp-save>Save as a picture</button></p>';
  }
  function sheetSvg() {
    var L = list(), S = read(), cols = 4, rows = Math.ceil(L.length / cols), W = 1200, H = 210 + rows * 290;
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '"><rect width="100%" height="100%" fill="#fbf7ee"/><text x="60" y="100" font-family="Georgia,serif" font-size="58" fill="#1b2a4a">Northbound 2027</text><text x="60" y="146" font-family="Arial,sans-serif" font-size="27" fill="#6b6457">' + count(L, S) + ' of ' + L.length + ' towns stamped</text>' +
      L.map(function (t, i) { var x = 60 + (i % cols) * 275, y = 190 + Math.floor(i / cols) * 290, on = S[t.id]; return '<g transform="translate(' + x + ' ' + y + ') scale(1.95) rotate(' + (on ? [-5, 3, -2, 6, -4][i % 5] : 0) + ' 60 60)" opacity="' + (on ? 1 : .38) + '">' + art(t, i, on ? INK[t.stage] : '#a9a08f') + '</g><text x="' + (x + 117) + '" y="' + (y + 264) + '" text-anchor="middle" font-family="Arial,sans-serif" font-size="23" fill="#1b2a4a">' + esc(t.name) + '</text>'; }).join('') + '</svg>';
  }
  function save() {
    var img = new Image(), url = URL.createObjectURL(new Blob([sheetSvg()], { type: 'image/svg+xml' }));
    img.onload = function () { var c = document.createElement('canvas'); c.width = img.width; c.height = img.height; c.getContext('2d').drawImage(img, 0, 0); URL.revokeObjectURL(url); c.toBlob(function (b) { var a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'northbound-stamps.png'; a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000); }, 'image/png'); };
    img.onerror = function () { C.toast('Could not draw the picture.'); }; img.src = url;
  }
  document.addEventListener('click', function (e) {
    var t = e.target.closest && e.target.closest('[data-stp],[data-stp-save]'); if (!t) return;
    if (t.hasAttribute('data-stp-save')) { save(); return; }
    var id = t.getAttribute('data-stp'), S = read(), L = list(), i = L.map(function (q) { return q.id; }).indexOf(id); if (i < 0) return;
    if (S[id]) delete S[id]; else S[id] = 1;
    C.lsSet(KEY, JSON.stringify(S));
    t.classList.toggle('on', !!S[id]); t.setAttribute('aria-pressed', !!S[id]); t.querySelector('svg').innerHTML = art(L[i], i, S[id] ? INK[L[i].stage] : '#a9a08f');
    var h = document.getElementById('stp-count'); if (h) h.innerHTML = head(L, S);
    if (count(L, S) === L.length) C.toast('Every town stamped. What a trip.');
  });
  return { view: view };
};
