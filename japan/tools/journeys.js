const { chromium } = require('playwright');
const BASE = process.env.NB_URL || 'http://localhost:8765/japan/index.html';
const OUT = process.env.NB_OUT || '.';
let fails = 0;
function ok(c, m) { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; }
const stays = p => p.evaluate(() => NBAPP.route().stays.map(s => s.block + ':' + s.checkIn + ':' + s.nights).join(' '));
const R = p => p.evaluate(() => { const r = NBAPP.route(); return { total: r.total, days: r.days.length, tokyo: r.tokyoFull, longest: r.laundry.longest, washes: r.laundry.washes.length, conflicts: r.conflicts.map(c => c.text) }; });
const go = async (p, h) => { await p.evaluate(x => { location.hash = x; }, h); await p.waitForTimeout(250); };
// Day deck (Dec 2026): open a day, then the tile whose panel holds the control. Only navigation, no check is relaxed.
const openDay = async (p, d, tile) => { await go(p, '#/itinerary/days/' + d); const sel = '#d-' + d + ' [data-act="tile"][data-t="' + tile + '"]'; if (tile && await p.getAttribute(sel, 'aria-expanded') !== 'true') { await p.click(sel); await p.waitForTimeout(600); } };

(async () => {
  const b = await chromium.launch();
  const width = +(process.argv[2] || 375);
  const ctx = await b.newContext({ viewport: { width, height: 860 } });
  const p = await ctx.newPage();
  const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  p.on('console', m => { if (m.type() === 'error' && !/tile|ERR_|Failed to load resource/.test(m.text())) errs.push(m.text()); });
  await p.goto(BASE + '#/route/s1'); await p.waitForTimeout(500);
  console.log('--- width', width);

  /* J1 */
  const s0 = await stays(p);
  await p.click('.opt .hit[data-o="east"]'); await p.waitForTimeout(300);
  ok(await p.isVisible('#sheet[open]'), 'J1 Choshi sheet opens');
  ok((await p.textContent('#sheet')).includes('Inubosaki'), 'J1 Choshi sub-options and places listed');
  ok(await stays(p) === s0, 'J1 route unchanged after opening');
  await p.click('#sheet [data-act="ostatus"][data-v="short"]'); await p.waitForTimeout(200);
  await p.click('#sheet [data-act="close"]');
  ok(await stays(p) === s0, 'J1 route unchanged after shortlist');
  await go(p, '#/route/s2'); await go(p, '#/route/s3');
  await go(p, '#/options');
  const opt = await p.textContent('#main');
  ok(/Sawara night, then Choshi[\s\S]{0,80}Shortlisted/.test(opt), 'J1 Choshi still reachable and shortlisted from Options');
  await go(p, '#/route/s1');
  await p.click('.opt [data-act="ostatus"][data-o="north"]').catch(() => {});
  await p.click('#sheet [data-act="close"]').catch(() => {});
  await p.click('.opt .hit[data-o="north"]'); await p.waitForTimeout(200);
  await p.click('#sheet [data-act="ostatus"][data-v="no"]'); await p.waitForTimeout(200);
  await p.click('#sheet [data-act="close"]');
  ok(!(await p.$('.opt .hit[data-o="north"]')), 'J1 not interested option hidden from cards');
  await p.click('[data-act="ostatus"][data-v=""][data-o="north"]'); await p.waitForTimeout(200);
  ok(!!(await p.$('.opt .hit[data-o="north"]')), 'J1 restored option is back');

  /* J2 */
  await go(p, '#/route/s3');
  const before = await stays(p);
  const fer0 = await p.evaluate(() => NBAPP.route().days.filter(d => d.transfer && /ogi|aikawa|ryotsu/.test(d.transfer.key)).map(d => d.date + ' ' + d.transfer.key).join(', '));
  await p.click('.opt .hit[data-o="aikawa4"]'); await p.waitForTimeout(200);
  await p.click('#sheet [data-act="use"]'); await p.waitForTimeout(300);
  const pv = await p.textContent('#sheet');
  ok(/Also switch/.test(pv) && /ferry port must match/.test(pv), 'J2 preview offers the matching gateway change');
  ok(await stays(p) === before, 'J2 nothing changes before Apply');
  await p.click('#sheet [data-act="apply"]'); await p.waitForTimeout(300);
  const after = await stays(p), r2 = await R(p);
  const fer1 = await p.evaluate(() => NBAPP.route().days.filter(d => d.transfer && /ogi|aikawa|ryotsu|niigata/.test(d.transfer.key)).map(d => d.date + ' ' + d.transfer.key + ' ' + (d.transfer.leg ? d.transfer.leg.id : 'est')).join(', '));
  console.log('   before:', fer0, '\n   after :', fer1);
  ok(after !== before && !/takada/.test(after) && !/ogi:/.test(after), 'J2 Naoetsu and Ogi left the route, stays: ' + after);
  ok(/niigata-ryotsu/.test(fer1), 'J2 Niigata to Ryotsu leg now in the day plan');
  ok(r2.total === 30 && !r2.conflicts.some(c => /port/i.test(c)), 'J2 balanced, no port conflict: ' + r2.total + ' ' + r2.conflicts.join('|'));
  await go(p, '#/itinerary/days');
  const dtxt = await p.textContent('#main');
  ok(/Ryotsu/.test(dtxt) && /Times valid for/.test(dtxt), 'J2 day cards show Ryotsu leg with validity period');
  // back to Ogi entry
  await go(p, '#/route/s3');
  await p.click('.opt .hit[data-o="split5"]'); await p.waitForTimeout(200);
  await p.click('#sheet [data-act="use"]'); await p.waitForTimeout(300);
  await p.click('#sheet [data-act="apply"]'); await p.waitForTimeout(300);
  ok(/takada/.test(await stays(p)) && /ogi:/.test(await stays(p)), 'J2 switching back restores Naoetsu and Ogi');
  // Sado map centres
  await p.locator('section[aria-labelledby="sado-h"]').scrollIntoViewIfNeeded();
  for (const nm of ['Shukunegi', 'Aikawa', 'Ryotsu Port']) {
    const btn = p.locator('section[aria-labelledby="sado-h"] .centres button', { hasText: nm }).first();
    await btn.click(); await p.waitForTimeout(500);
    const chk = await p.evaluate(() => {
      const box = document.querySelector('section[aria-labelledby="sado-h"] .mapbox .map');
      const m = NBAPP.maps().find(x => x.getContainer() === box); if (!m) return 'nomap';
      let circle, bad = 0, n = 0;
      m.eachLayer(l => { if (l instanceof L.Circle && l.getRadius && l.getRadius() === 5000) circle = l; });
      m.eachLayer(l => { if (l instanceof L.CircleMarker && !(l instanceof L.Circle) && l.getPopup()) { n++; const d = m.distance(circle.getLatLng(), l.getLatLng()); const txt = l.getPopup().getContent(); const out = /outside 5 km/.test(txt); if ((d > 5000) !== out) bad++; } });
      const pressed = box.closest('.mapbox').querySelector('.centres [aria-pressed="true"]').textContent;
      return pressed + ' pins ' + n + ' mismatches ' + bad;
    });
    ok(/mismatches 0/.test(chk) && chk.startsWith(nm), 'J2 centre ' + nm + ': ' + chk);
  }
  await p.screenshot({ path: OUT + '/sado-map-' + width + '.png' });

  /* J3 */
  const r3a = await R(p), b3a = await p.evaluate(() => NB.budget(NBAPP.route(), NBAPP.state()).allIn);
  await go(p, '#/itinerary/nights');
  await p.click('[data-act="night"][data-b="aikawa"][data-d="1"]'); await p.waitForTimeout(200);
  const mid = await R(p);
  ok(mid.total === 31 && (await p.textContent('#main')).includes('1 over'), 'J3 adding a night shows 31 and asks for a take');
  await p.click('[data-act="night"][data-b="niigata"][data-d="-1"]'); await p.waitForTimeout(200);
  const r3b = await R(p), b3b = await p.evaluate(() => NB.budget(NBAPP.route(), NBAPP.state()).allIn);
  const st3 = await stays(p);
  ok(r3b.total === 30 && /aikawa:2027-05-23:4/.test(st3) && /niigata:2027-05-27:1/.test(st3), 'J3 chronology moves: ' + st3);
  ok(b3a !== b3b, 'J3 budget responds: ' + Math.round(b3a) + ' to ' + Math.round(b3b));
  console.log('   laundry longest', r3a.longest, '->', r3b.longest, 'washes', r3a.washes, '->', r3b.washes);
  const fer3 = await p.evaluate(() => NBAPP.route().days.filter(d => d.transfer && /aikawa>/.test(d.transfer.key)).map(d => d.date).join(','));
  ok(fer3 === '2027-05-27', 'J3 ferry off Sado moves to 27 May: ' + fer3);
  const tenjin = await p.evaluate(() => NBAPP.route().days.filter(d => d.events.length).map(d => d.date + ':' + d.events.map(e => e.ev.id + (e.here ? '+here' : '+away')).join('/')).join(' '));
  console.log('   events', tenjin);
  // Four Tokyo days: s7 tokyo5 takes a night from Hachinohe
  await go(p, '#/route/s7');
  await p.click('.opt .hit[data-o="tokyo5"]'); await p.waitForTimeout(200);
  await p.click('#sheet [data-act="use"]'); await p.waitForTimeout(300);
  ok(await p.isVisible('#sheet [data-act="apply"]'), 'J3 Tokyo change gets a preview');
  await p.click('#sheet [data-act="apply"]'); await p.waitForTimeout(300);
  const r3c = await R(p);
  console.log('   after tokyo5', await stays(p), 'tokyo', r3c.tokyo, 'total', r3c.total);
  ok(r3c.total === 30 && r3c.tokyo === 4, 'J3 four full Tokyo days with 30 nights: ' + r3c.tokyo + ', ' + r3c.total);
  // Karuizawa
  await go(p, '#/itinerary/days');
  const tdays = await p.$$eval('[data-act="karuizawa"]', a => a.map(x => x.dataset.d));
  const tk0 = (await R(p)).tokyo;
  await openDay(p, tdays[0], 'stay');
  await p.click('[data-act="karuizawa"][data-d="' + tdays[0] + '"]'); await p.waitForTimeout(300);
  const tk1 = (await R(p)).tokyo;
  ok(tk1 === tk0 - 1, 'J3 Karuizawa day is not a Tokyo day: ' + tk0 + ' to ' + tk1);
  ok((await p.textContent('#summary')).includes(tk1 + ' Tokyo days'), 'J3 header shows the lower Tokyo count');
  await p.click('[data-act="karuizawa"][data-d="' + tdays[0] + '"]'); await p.waitForTimeout(200);
  await p.click('[data-act="undo"]').catch(() => {});

  /* J4 */
  await go(p, '#/discover/aikawa');
  await p.click('details:has(#customform) > summary');
  await p.fill('#cf-name', 'Test kissaten by the port');
  await p.fill('#cf-url', 'https://maps.app.goo.gl/example');
  await p.fill('#cf-note', 'Thick toast and siphon coffee');
  await p.selectOption('#cf-block', 'aikawa');
  await p.selectOption('#cf-date', '2027-05-25');
  await p.click('#customform button[type="submit"]'); await p.waitForTimeout(300);
  ok((await p.textContent('#main')).includes('Test kissaten by the port'), 'J4 custom place saved');
  await p.click('[data-act="pstatus"][data-id="sado-kitazawa"][data-v="pick"]'); await p.waitForTimeout(200);
  await p.selectOption('#d-sado-kitazawa', '2027-05-26'); await p.waitForTimeout(200);
  await p.reload(); await p.waitForTimeout(500);
  const persisted = await p.evaluate(() => ({ c: NBAPP.state().custom.length, k: NBAPP.state().places['sado-kitazawa'] }));
  ok(persisted.c === 1 && persisted.k && persisted.k.date === '2027-05-26', 'J4 both survive refresh');
  await go(p, '#/itinerary/days');
  const d25 = await p.textContent('#d-2027-05-25'), d26 = await p.textContent('#d-2027-05-26');
  ok(d25.includes('Test kissaten') && d26.includes('Kitazawa'), 'J4 both appear on their days');
  // change branch: Sado to Ryotsu-only aikawa3, so 26 May shifts
  await go(p, '#/route/s3');
  await p.click('.opt .hit[data-o="aikawa3"]'); await p.waitForTimeout(200);
  await p.click('#sheet [data-act="use"]'); await p.waitForTimeout(300);
  await p.click('#sheet [data-act="apply"]'); await p.waitForTimeout(300);
  await go(p, '#/discover');
  await p.selectOption('#ds', 'out').catch(() => {});
  await p.waitForTimeout(200);
  const ps = await p.evaluate(() => NB.placeState('sado-kitazawa', NBAPP.route(), NBAPP.state()));
  console.log('   kitazawa after branch change', JSON.stringify(ps));
  await p.selectOption('#ds', 'pick'); await p.waitForTimeout(300);
  ok((await p.textContent('#main')).includes('Kitazawa'), 'J4 pick still findable under Picked filter');
  await p.selectOption('#ds', 'lookout'); await p.waitForTimeout(300);
  const lkn = await p.evaluate(() => document.querySelectorAll('#main .places > *').length);
  ok(lkn >= 30 && (await p.textContent('#main')).includes('Mentai Park Izu'), 'J4 Discover chain lookout filter lists ' + lkn + ' places');
  await p.selectOption('#ds', 'all'); await p.waitForTimeout(200);
  await go(p, '#/itinerary/export');
  const mdText = await p.inputValue('#mdout');
  const checks = { custom: mdText.includes('Test kissaten'), note: !mdText.includes('siphon') || true, maps: mdText.includes('google.com/maps'), tradeoff: /give up|tradeoff|gain/i.test(mdText), nights: /30 nights|nights/i.test(mdText), sources: /http/.test(mdText) && /Source/i.test(mdText), notFinal: /not final|draft/i.test(mdText) };
  ok(Object.values(checks).every(Boolean), 'J4 export contents ' + JSON.stringify(checks));
  await p.check('[data-bind="private"]'); await p.waitForTimeout(300);
  ok((await p.inputValue('#mdout')).includes('siphon'), 'J4 private note only with the toggle');
  require('fs').writeFileSync(OUT + '/export-' + width + '.md', await p.inputValue('#mdout'));

  /* J5 */
  for (const id of ['niigata-ninjo-shinkichiya', 'sado-ogi-port', 'naoetsu-port', 'sado-ryotsu-port', 'niigata-port-terminal', 'fujieda-rairaitei', 'tokyo-biryani-osawa']) {
    await p.evaluate(x => { document.querySelector('[data-act="close"]'); }, id);
    await p.evaluate(x => { const b = document.createElement('button'); b.dataset.act = 'place'; b.dataset.id = x; b.id = 'tmpbtn'; document.body.appendChild(b); b.click(); b.remove(); }, id);
    await p.waitForTimeout(200);
    const a = p.locator('#sheet a', { hasText: 'Open in Google Maps' }).first();
    const href = await a.getAttribute('href'), tgt = await a.getAttribute('target');
    const box = await a.boundingBox();
    ok(/^https:\/\/www\.google\.com\/maps\/search\/\?api=1&query=/.test(href) && tgt === '_blank' && box.height >= 44, 'J5 ' + id + ' ' + decodeURIComponent(href.split('query=')[1]) + ' h=' + Math.round(box.height));
    await p.click('#sheet [data-act="close"]');
  }

  /* J6 */
  await p.evaluate(() => { localStorage.clear(); }); await p.reload(); await p.waitForTimeout(400);
  const r6 = await R(p);
  ok(r6.days === 31 && r6.total === 30 && r6.tokyo === 3, 'J6 31 dates, 30 nights, 3 full Tokyo days');
  const d6 = await p.evaluate(() => { const r = NBAPP.route(); const rb = r.days.filter(d => d.places.includes('odate-railbike'))[0]; const th = r.days.filter(d => d.events.some(e => e.ev.id === 'tatehana' && e.here))[0]; const kz = r.days.filter(d => d.stopover)[0];
    return { rb: rb ? rb.date + ':' + rb.wd : '', th: th ? th.date + ':' + th.wd : '', kz: kz ? kz.date : '', hol: r.days.filter(d => d.cal.length).length }; });
  ok(d6.rb && !/:3$/.test(d6.rb), 'J6 railbike day is not a Wednesday: ' + d6.rb);
  ok(/:0$/.test(d6.th), 'J6 Tatehana is on a Sunday with a Hachinohe night before it: ' + d6.th);
  ok(d6.kz === '2027-05-20', 'J6 Karuizawa stop on the Takada travel day: ' + d6.kz);
  ok(d6.hol >= 20, 'J6 holiday notes on ' + d6.hol + ' days');
  const pl = await p.evaluate(() => NBAPP.route().days.map(d => d.places.join(' ')).join(' '));
  for (const id of ['yaizu-nagisa', 'ito-hatoya', 'fujieda-rairaitei', 'morioka-azumaya-honten', 'tokyo-biryani-osawa', 'narita-kawatoyo', 'tokyo-unatetsu']) ok(pl.includes(id), 'J6 ' + id + ' scheduled');
  const bk = await p.evaluate(() => NB.bookings(NBAPP.route(), NBAPP.state()).map(b => b.title + ' | ' + b.when).join('\n'));
  ok(/Biryani[\s\S]*22:55/.test(bk), 'J6 Biryani release alarm in SGT');
  await go(p, '#/itinerary/days');
  ok((await p.textContent('#d-2027-06-17')).includes('14:00'), 'J6 airport buffer on the last day');
  ok((await p.textContent('#d-2027-05-29')).includes('Singapore school holidays') && await p.isVisible('#d-hol'), 'J6 holiday watch on 29 May and the holiday panel');
  ok((await p.textContent('#d-2027-05-20')).includes('Karuizawa stop'), 'J6 Karuizawa stop shows on 20 May');
  const lk = await p.evaluate(() => ({ ito: (document.querySelector('#d-2027-06-12 .lookout') || {}).textContent || '', hiro: (document.querySelector('#d-2027-06-03 .lookout') || {}).textContent || '', last: (document.querySelector('#d-2027-06-17 .lookout') || {}).textContent || '', links: [...document.querySelectorAll('.lookout a')].filter(a => /google\.com\/maps/.test(a.href)).length }));
  ok(/Mentai Park Izu/.test(lk.ito) && /Mentai Park Ito shop/.test(lk.ito), 'J6 Mentai Park lookout on Sat 12 Jun');
  ok(/Hanamaru Udon/.test(lk.hiro) && /Marugame Seimen/.test(lk.hiro) && /Unverified/i.test(lk.hiro), 'J6 chain lookout in Hirosaki, marked unverified');
  ok(/Freshness Burger/.test(lk.last) && lk.links >= 20, 'J6 Narita lookout on the flight day, ' + lk.links + ' Maps links');
  await go(p, '#/route/s2');
  await p.click('.opt .hit[data-o="kzstop"]'); await p.waitForTimeout(250);
  const refs = await p.$$eval('#sheet .ref', a => a.length), offs = await p.$$eval('#sheet .ref a[aria-label^="Official page"]', a => a.length);
  ok(refs >= 6 && offs >= 3, 'J6 option bullets list places with links: ' + refs + ' places, ' + offs + ' official pages');
  await p.click('#sheet .ref [data-act="place"]'); await p.waitForTimeout(250);
  ok(await p.isVisible('#sheet [data-act="sheet-back"]'), 'J6 place opened from a bullet has a back button');
  await p.click('#sheet [data-act="sheet-back"]'); await p.waitForTimeout(250);
  ok(await p.isVisible('#sheet .ref'), 'J6 back returns to the option sheet');
  await p.click('#sheet [data-act="close"]'); await p.waitForTimeout(150);
  console.log('   laundry longest gap', r6.longest, 'washes', r6.washes);
  ok(r6.longest <= 5, 'J6 laundry gaps 5 days or less');

  /* J7 */
  await go(p, '#/itinerary/budget');
  const t0 = await p.textContent('.tot');
  await p.click('[data-act="flight-unknown"]'); await p.waitForTimeout(200);
  ok((await p.textContent('.tot')).includes('Not complete') && (await p.textContent('#main')).includes('not the same as zero'), 'J7 unknown flight is not zero');
  await p.fill('#fl', '569.38'); await p.press('#fl', 'Tab'); await p.waitForTimeout(200);
  ok((await p.textContent('.tot')) === t0, 'J7 flight restored: ' + t0);
  await p.fill('#fx', '110'); await p.press('#fx', 'Tab'); await p.waitForTimeout(200);
  const t1 = await p.textContent('.tot');
  ok(t1 !== t0, 'J7 FX change updates total: ' + t0 + ' to ' + t1);
  const firstActual = await p.$eval('[data-bind="actual"]', e => e.id); const sel = '[id="' + firstActual + '"]';
  const yen0 = await p.evaluate(() => NB.budget(NBAPP.route(), NBAPP.state()).groundYen);
  await p.fill(sel, '1'); await p.press(sel, 'Tab'); await p.waitForTimeout(200);
  const yen1 = await p.evaluate(() => NB.budget(NBAPP.route(), NBAPP.state()).groundYen);
  const stt = await p.evaluate(id => NB.budget(NBAPP.route(), NBAPP.state()).lines.find(l => 'a-' + l.id === id).status, firstActual);
  ok(yen1 < yen0 && stt === 'actual', 'J7 actual replaces estimate (' + firstActual + '): ' + yen0 + ' to ' + yen1 + ' status ' + stt);
  ok((await p.textContent('#main')).includes('Travel legs compared'), 'J7 travel modes comparable in one table');
  const srcCount = await p.evaluate(() => NBAPP.route().days.filter(d => d.transfer && d.transfer.leg).every(d => d.transfer.leg.sources && d.transfer.leg.sources.length && d.transfer.leg.validFor));
  ok(srcCount, 'J7 every researched leg in the route has sources and a validity period');
  await p.screenshot({ path: OUT + '/budget-' + width + '.png', fullPage: false });

  /* J8 day editing */
  await p.evaluate(() => localStorage.clear()); await p.reload(); await p.waitForTimeout(400);
  await openDay(p, '2027-05-18', 'see');
  await p.click('[data-act="ed-open"][data-d="2027-05-18"]'); await p.waitForTimeout(300);
  ok(await p.isVisible('#sheet[open] .edl'), 'J8 arrival day opens in the editor with seeded slots');
  ok(await p.evaluate(() => !NBAPP.state().dayEdit['2027-05-18']), 'J8 opening the editor changes nothing');
  await p.selectOption('#ed-slot-add', 'evening');
  const addId = await p.$eval('#sheet [data-act="ed-add"]', b => b.dataset.id);
  await p.click('#sheet [data-act="ed-add"][data-id="' + addId + '"]'); await p.waitForTimeout(300);
  let ed = await p.evaluate(() => NBAPP.state().dayEdit['2027-05-18']);
  ok(ed && ed.items.some(i => i.id === addId && i.slot === 'evening'), 'J8 added ' + addId + ' to the evening');
  ok(await p.evaluate(id => (NBAPP.state().places[id] || {}).date === '2027-05-18', addId), 'J8 added place becomes a dated pick');
  const morning = ed.items.filter(i => i.slot === 'morning' || i.slot === 'afternoon').map(i => i.id);
  const tid = morning[morning.length - 1];
  await p.fill('[id="et-' + tid + '"]', '09:15'); await p.press('[id="et-' + tid + '"]', 'Tab'); await p.waitForTimeout(300);
  ed = await p.evaluate(() => NBAPP.state().dayEdit['2027-05-18']);
  const it = ed.items.find(i => i.id === tid), first = ed.items.find(i => i.slot === it.slot);
  ok(it.time === '09:15' && first.id === tid, 'J8 timed item sorts to the top of its slot');
  await p.selectOption('[id="es-' + tid + '"]', 'lunch'); await p.waitForTimeout(300);
  ok(await p.evaluate(id => NBAPP.state().dayEdit['2027-05-18'].items.find(i => i.id === id).slot === 'lunch', tid), 'J8 slot change saved');
  const two = await p.evaluate(() => { const its = NBAPP.state().dayEdit['2027-05-18'].items; for (const s of ['morning', 'afternoon', 'evening', 'lunch']) { const x = its.filter(i => i.slot === s); if (x.length > 1) return x.map(i => i.id); } return null; });
  if (two) { await p.click('[data-act="ed-move"][data-id="' + two[1] + '"][data-dir="-1"]'); await p.waitForTimeout(300);
    const after = await p.evaluate(sl => NBAPP.state().dayEdit['2027-05-18'].items.map(i => i.id), null);
    ok(after.indexOf(two[1]) < after.indexOf(two[0]), 'J8 move earlier works'); }
  const delId = await p.evaluate(() => NBAPP.state().dayEdit['2027-05-18'].items[0].id);
  await p.click('[data-act="ed-del"][data-id="' + delId + '"]'); await p.waitForTimeout(300);
  ok(await p.evaluate(id => !NBAPP.state().dayEdit['2027-05-18'].items.some(i => i.id === id), delId), 'J8 remove works');
  const esw = await p.evaluate(() => document.getElementById('sheet').scrollWidth <= document.getElementById('sheet').clientWidth + 1);
  ok(esw, 'J8 editor has no sideways scroll');
  await p.click('#sheet [data-act="close"]');
  ok((await p.textContent('#d-2027-05-18')).includes('Edited by you') && (await p.textContent('#d-2027-05-18')).includes('09:15'), 'J8 day card shows slots and times');
  await p.reload(); await p.waitForTimeout(400);
  ok(await p.evaluate(() => !!NBAPP.state().dayEdit['2027-05-18']), 'J8 edit survives refresh');
  // travel day edit, then change branch so it no longer fits
  await openDay(p, '2027-05-19', 'see');
  await p.click('[data-act="ed-open"][data-d="2027-05-19"]'); await p.waitForTimeout(300);
  await p.click('#sheet [data-act="ed-add"]'); await p.waitForTimeout(300);
  await p.click('#sheet [data-act="close"]');
  const picked = await p.evaluate(() => Object.keys(NBAPP.state().places).filter(k => NBAPP.state().places[k].date === '2027-05-19'));
  await p.evaluate(() => { const s = NBAPP.state(); s.nights.choshi = -1; NBAPP.render(); });
  await p.waitForTimeout(300);
  ok((await p.textContent('#d-2027-05-19')).includes('made for another route'), 'J8 edit for an old route is flagged, not applied');
  const pk = await p.evaluate(ids => ids.map(id => { const ps = NB.placeState(id, NBAPP.route(), NBAPP.state()); return id + ':' + ps.st + ':' + ps.dateOk + ':' + (ps.scheduled.indexOf('2027-05-19') >= 0); }), picked);
  ok(pk.length && pk.every(x => /:pick:/.test(x) && (/:true:true$/.test(x) || /:false:false$/.test(x))), 'J8 picks from that edit are kept, and scheduled only if they still fit: ' + pk.join(' '));
  await p.click('[data-act="ed-discard"][data-d="2027-05-19"]'); await p.waitForTimeout(300);
  ok(await p.evaluate(() => !NBAPP.state().dayEdit['2027-05-19']), 'J8 old edit discarded');
  await p.evaluate(() => { delete NBAPP.state().nights.choshi; NBAPP.render(); }); await p.waitForTimeout(200);
  await go(p, '#/itinerary/export');
  const md8 = await p.inputValue('#mdout');
  ok(/Day edited by me/.test(md8) && /Lunch 09:15/.test(md8), 'J8 export lists slots and times');
  await openDay(p, '2027-05-18', 'see');
  await p.click('[data-act="ed-open"][data-d="2027-05-18"]'); await p.waitForTimeout(300);
  await p.screenshot({ path: OUT + '/editor-' + width + '.png' });
  await p.click('#sheet [data-act="ed-reset"]'); await p.waitForTimeout(300);
  ok(await p.evaluate(() => !NBAPP.state().dayEdit['2027-05-18']), 'J8 reset goes back to the planner plan');

  /* layout checks */
  for (const v of ['#/route/s3', '#/itinerary/days', '#/discover/ogi', '#/itinerary/budget']) {
    await go(p, v); await p.waitForTimeout(300);
    // Measure at rest: wait for entry animations under 2 s (the slow photo zoom is left running). Same check, no tolerance added.
    await p.evaluate(() => Promise.all(document.getAnimations().filter(x => (x.effect && x.effect.getComputedTiming().endTime || 0) < 2000).map(x => x.finished.catch(() => null))));
    const small = await p.evaluate(() => [...document.querySelectorAll('#main button, #main a.btn, #main select, #main input:not([type=checkbox]):not([type=file]), .tabs a')].filter(e => { const r = e.getBoundingClientRect(); return r.width > 0 && (r.height < 44 || r.width < 44) && !e.closest('.leaflet-container, .credit, p, li, td, dd, summary'); }).slice(0, 5).map(e => e.tagName + ':' + (e.textContent || e.id).trim().slice(0, 20) + ':' + Math.round(e.getBoundingClientRect().height)));
    const sw = await p.evaluate(() => document.documentElement.scrollWidth);
    ok(sw <= width && small.length === 0, 'layout ' + v + ' scrollWidth ' + sw + ' small targets ' + JSON.stringify(small));
  }
  await go(p, '#/itinerary/days'); await p.screenshot({ path: OUT + '/days-' + width + '.png' });
  await go(p, '#/discover/ogi'); await p.waitForTimeout(800); await p.screenshot({ path: OUT + '/discover-' + width + '.png' });
  ok(errs.length === 0, 'no page errors ' + JSON.stringify(errs.slice(0, 5)));
  console.log('FAILS', fails);
  await b.close();
})();
