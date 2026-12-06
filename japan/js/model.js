/* Route model for Northbound Japan 2027 (Claude build).
   Hand-written planning content. Research facts live in data/research.js.
   Status words: pub2027, official-latest, dated, unverified, judgement. */
(function () {
  var J = 'judgement';
  var EST = 'Planning estimate. Not checked against a 2027 timetable or fare table.';

  window.NB_MODEL = {
    version: 1,
    trip: {
      start: '2027-05-18', nights: 30, end: '2027-06-17',
      out: { flight: 'ZIPAIR ZG054', date: '2027-05-18', from: 'Singapore Changi', dep: '00:45 SGT', to: 'Tokyo Narita T1', arr: '08:55 JST' },
      ret: { flight: 'ZIPAIR ZG053', date: '2027-06-17', from: 'Tokyo Narita T1 (North Wing 4F)', dep: '16:55 JST', to: 'Singapore Changi', arr: '23:15 SGT' },
      airport: 'Counter opens 13:55 and closes 15:55 (ZIPAIR, checked 4 Dec 2026). Target arrival 14:00 to 14:15. Leave Monzen-nakacho by about 12:45.'
    },

    regions: {
      chiba: { name: 'Chiba and Ibaraki', colour: '#E3B505', ink: '#17232B' },
      sado: { name: 'Sado', colour: '#B8902A', ink: '#17232B' },
      niigata: { name: 'Niigata, Joetsu and Shonai', colour: '#4F8A3C', ink: '#FFFFFF' },
      north: { name: 'Akita and Aomori', colour: '#B5423A', ink: '#FFFFFF' },
      iwate: { name: 'Iwate', colour: '#3D4F9A', ink: '#FFFFFF' },
      shizuoka: { name: 'Shizuoka and Izu', colour: '#E07B1E', ink: '#17232B' },
      tokyo: { name: 'Tokyo', colour: '#6DA544', ink: '#17232B' }
    },

    /* washer: inroom, coin, none, unknown. rateYen per night, solo. null means unknown, not zero. */
    blocks: {
      sawara: { name: 'Sawara', ja: '佐原', region: 'chiba', stay: { place: 'sawara-routeinn', name: 'Hotel Route-Inn Katori Sawara Ekimae', room: 'Single', washer: 'coin', rateYen: 9000, rateStatus: 'dated', rateNote: 'Compendium reference rate, 2 Dec 2026. Recheck for 18 May.' } },
      soga: { name: 'Soga, West Chiba', ja: '蘇我', region: 'chiba', flexible: true, stay: { place: 'soga-dormy', name: 'Dormy Inn Chiba City Soga', room: 'Residential Double (レジデンシャルダブル)', washer: 'inroom', washNote: 'In-room washer-dryer in this room category', rateYen: 11000, rateStatus: 'dated', rateNote: 'Compendium reference rate, 2 Dec 2026.' } },
      choshi: { name: 'Choshi', ja: '銚子', region: 'chiba', stay: { place: 'choshi-sunrise', name: 'Hotel Sunrise Choshi', room: 'Single, 20 m2 with a semi-double bed', washer: 'coin', washNote: 'Paid coin laundry per hotel listings. Not checked.', rateYen: 8180, rateStatus: 'pub2027', rateNote: 'Rakuten Travel: ¥16,360 for 18 to 20 May 2027, no-smoking single, 20 m2, standard room-only plan (checked 6 Dec 2026). ¥14,600 on a plain room-only plan with no booking conditions. ¥14,000 if booked 75 days ahead. ¥16,560 with breakfast.' } },
      mito: { name: 'Mito', ja: '水戸', region: 'chiba', stay: { place: 'mito-toyoko', name: 'Toyoko Inn Mito Ekiminami-guchi', room: 'Single', washer: 'coin', rateYen: 8500, rateStatus: J, rateNote: 'Estimate. Toyoko member rate not checked.' } },
      kiryu: { name: 'Kiryu', ja: '桐生', region: 'chiba', stay: { place: 'kiryu-toyoko', name: 'Toyoko Inn Kiryu Ekiminami-guchi', room: 'Single', washer: 'coin', rateYen: 8190, rateStatus: 'dated', rateNote: 'Research quote, 4 Dec 2026.' } },
      aizu: { name: 'Aizuwakamatsu', ja: '会津若松', region: 'niigata', stay: { place: 'aizu-toyoko', name: 'Toyoko Inn Aizuwakamatsu Ekimae', room: 'Single', washer: 'coin', rateYen: 8000, rateStatus: J, rateNote: 'Estimate.' } },
      takada: { name: 'Takada / Naoetsu', ja: '高田', region: 'niigata', stay: { name: 'Hotel Century Ikaya or Hotel Heimart (leads)', room: 'Single', washer: 'unknown', rateYen: 7500, rateStatus: 'pub2027', rateNote: 'Rakuten Travel, 20 May 2027 (checked 6 Dec 2026): Hotel Century Ikaya ¥7,500 for a no-smoking standard single, 13 m2, room only. Hotel Heimart ¥6,930 for a no-smoking single, room only.' } },
      ogi: { name: 'Ogi, Sado', ja: '小木', region: 'sado', stay: { place: 'ogi-hotel-portside-mame', name: 'Portside House Mame', room: 'Whole house (まめ, 一棟貸し), 2 min walk from Ogi port', toilet: 'private', washer: 'inroom', washNote: 'Drum washer-dryer in the house, detergent included', rateYen: 20000, rateStatus: 'pub2027', rateNote: 'Book direct: the booking calendar shows ¥20,000 a night for 1 adult on 21 and 22 May 2027, tax not stated (checked 5 Dec 2026). Airbnb asks ¥64,284 for both nights. Check-in 15:00 to 18:00. Benny chose it on 5 Dec 2026.' } },
      aikawa: { name: 'Aikawa, Sado', ja: '相川', region: 'sado', flexible: true, stay: { place: 'aikawa-hotel-casa-orito', name: 'Ryoso Asahiso Casa ORITO', room: 'Single room with a semi-double bed, private bath and toilet', washer: 'coin', washNote: 'Paid coin laundry, per Rakuten Travel. Check-in 15:00 to 20:00.', rateYen: 11800, rateStatus: 'pub2027', rateNote: 'Rakuten Travel: ¥35,400 for 23 to 26 May 2027, single room on the mountain side, room only (checked 6 Dec 2026). ¥36,900 on the sea side. ¥41,400 with breakfast. ¥54,900 with dinner and breakfast.' } },
      ryotsu: { name: 'Ryotsu, Sado', ja: '両津', region: 'sado', stay: { name: 'No Ryotsu hotel researched yet', washer: 'unknown', rateYen: null } },
      niigata: { name: 'Niigata', ja: '新潟', region: 'niigata', flexible: true, stay: { place: 'niigata-juraku-stay', name: 'Juraku Stay Niigata', room: 'Comfort Double (コンフォートダブル)', washer: 'inroom', washNote: 'In-room washer, free shared dryers', rateYen: 10500, rateStatus: 'dated', rateNote: 'Not sold online. The hotel booking site and Rakuten Travel offered no Comfort Double for one adult on 26 to 28 May 2027, nor on the other dates tried (checked 6 Dec 2026). Ask the hotel by phone or email. Rate shown is the compendium reference. On the hotel site, room only for the 2 nights: no-smoking standard double ¥17,900, no-smoking single ¥14,300. On Rakuten Travel the standard double is ¥19,140.' } },
      murakami: { name: 'Murakami', ja: '村上', region: 'niigata', stay: { name: 'Not an overnight in any option', washer: 'unknown', rateYen: null } },
      sakata: { name: 'Sakata', ja: '酒田', region: 'niigata', flexible: true, stay: { place: 'sakata-tabino', name: 'Tabino Hotel lit Sakata', room: 'Double with kitchen and washer (opens 25 Feb 2027)', washer: 'inroom', washNote: 'Washer room category. New hotel, contingent until it opens.', rateYen: 12350, rateStatus: 'pub2027', rateNote: 'Rakuten Travel: ¥24,700 for 28 to 30 May 2027, double with kitchen, washer and microwave, 15 m2, standard room-only plan (checked 6 Dec 2026). ¥22,230 on the plan for 2 nights or more.' } },
      tsuruoka: { name: 'Tsuruoka', ja: '鶴岡', region: 'niigata', stay: { name: 'No Tsuruoka hotel researched yet', washer: 'unknown', rateYen: 9000, rateStatus: J, rateNote: 'Estimate.' } },
      akita: { name: 'Akita', ja: '秋田', region: 'north', stay: { place: 'akita-tabino', name: 'Tabino Hotel lit Akita Ekimae', room: 'Double with washer (ダブルルーム 洗濯機付)', washer: 'inroom', washNote: 'Opens March 2027. Contingent.', rateYen: 12600, rateStatus: 'pub2027', rateNote: 'Rakuten Travel: ¥12,600 for 30 May 2027, double with washer and microwave, 15.5 m2, room only (checked 6 Dec 2026). ¥14,800 with breakfast.' } },
      oga: { name: 'Oga', ja: '男鹿', region: 'north', stay: { place: 'oga-hotel-kinoshita', name: 'Hotel Kinoshita Akita Oga Ekimae', room: 'Double with washer-dryer (乾燥機付洗濯機／電子レンジ付 ダブルルーム)', toilet: 'private', washer: 'inroom', washNote: 'Washer-dryer in this room type (official rooms page).', rateYen: 11800, rateStatus: 'pub2027', rateNote: 'Rakuten Travel: ¥11,800 for the washer-dryer double on 30 May 2027, room only (checked 6 Dec 2026). ¥10,620 if booked 28 days ahead with no cancellation.' } },
      yurihonjo: { name: 'Yurihonjo', ja: '由利本荘', region: 'north', stay: { place: 'yurihonjo-hotel-iris', name: 'Hotel Iris', room: 'Main building single, semi-double bed, 16.5 to 18 m2', toilet: 'private', washer: 'coin', washNote: 'Coin laundry and paid cleaning (official rooms page).', rateYen: 6700, rateStatus: 'official-latest', rateNote: 'Rakuten Travel: ¥6,700 room only on Sun 28 Mar 2027, the latest Sunday with rooms on Rakuten (checked 6 Dec 2026). The official page lists from ¥9,000.' } },
      shinjo: { name: 'Shinjo', ja: '新庄', region: 'niigata', stay: { place: 'shinjo-route-inn', name: 'Hotel Route-Inn Shinjo Ekimae', room: 'Single, non-smoking, 13 m2', toilet: 'private', washer: 'coin', washNote: 'Coin washers and dryers, paid cleaning (official page).', rateYen: 9750, rateStatus: 'pub2027', rateNote: 'Rakuten Travel: ¥9,750 on 30 May 2027 with the free breakfast (checked 6 Dec 2026). ¥8,750 if booked 30 days ahead.' } },
      tsugaru: { name: 'Goshogawara', ja: '五所川原', region: 'north', flexible: true, stay: { place: 'tsugaru-hotel-sunroute', name: 'Hotel Sunroute Goshogawara', room: 'Single A, non-smoking, 11 m2', toilet: 'private', washer: 'coin', washNote: 'Two coin washers on the 3rd floor, 24 hours (hotel answer on Rakuten Travel, Mar 2024).', rateYen: 8300, rateStatus: 'official-latest', rateNote: 'Rakuten Travel: ¥16,600 for Thu 25 and Fri 26 Mar 2027 with breakfast, so ¥8,300 a night (checked 6 Dec 2026). Rakuten shows no rooms for June yet.' } },
      towada: { name: 'Towada', ja: '十和田', region: 'north', stay: { place: 'towada-super-hotel', name: 'Super Hotel Towada Oirase no Yu', room: 'Standard room, non-smoking, 12 m2, 150 cm double bed', toilet: 'private', washer: 'coin', washNote: 'Coin laundry (official page).', rateYen: 7700, rateStatus: 'official-latest', rateNote: 'Rakuten Travel: ¥7,700 for Mon 31 May 2027 with breakfast, paid online (checked 6 Dec 2026). Rakuten shows no rooms for 7 June yet.' } },
      hitachi: { name: 'Hitachi', ja: '日立', region: 'chiba', stay: { place: 'hitachi-toyoko', name: 'Toyoko Inn Hitachi Ekimae', room: 'Single, non-smoking, 12 m2', washer: 'coin', washNote: 'Coin laundry (official page data).', rateYen: 7700, rateStatus: 'pub2027', rateNote: 'Toyoko Inn site: ¥15,400 for 18 to 20 May 2027 with the free breakfast, so ¥7,700 a night (checked 6 Dec 2026). ¥14,630 with the Toyoko Inn Club card. Any local lodging tax is extra.' } },
      tsurunoyu: { name: 'Tsurunoyu', ja: '鶴の湯', region: 'north', ryokan: true, stay: { place: 'tsurunoyu', name: 'Tsurunoyu Onsen', room: 'Confirmed solo room, shared toilet', washer: 'none', halfBoard: true, toilet: 'shared', rateYen: 13570, rateStatus: 'official-latest', rateNote: 'Research quote. Shared toilet flagged.' } },
      odate: { name: 'Odate', ja: '大館', region: 'north', stay: { place: 'odate-hotel-micro-katsura', name: 'Micro Hotel KATSURA', room: 'Private ground floor of a house (1階貸切), near Higashi-Odate Station', toilet: 'private', washer: 'inroom', washNote: 'Washer-dryer on the private floor', rateYen: 31000 / 3, rateStatus: 'pub2027', rateNote: 'Airbnb shows ¥31,000 for 31 May to 3 Jun 2027, 1 adult, free cancellation before 26 May (checked 5 Dec 2026). It is near Higashi-Odate Station, not Odate Station, so check the train or bus between the two. Benny chose it on 5 Dec 2026.' } },
      hirosaki: { name: 'Hirosaki', ja: '弘前', region: 'north', flexible: true, stay: { place: 'hirosaki-hotel-smile', name: 'Smile Hotel Hirosaki', room: 'Non-smoking single, 14 m2', washer: 'coin', washNote: 'Paid washers and dryers in the laundry room, per Rakuten Travel.', rateYen: 6250, rateStatus: 'pub2027', rateNote: 'Rakuten Travel: ¥12,500 for 3 to 5 Jun 2027, no-smoking single, Value Stay room-only plan (checked 6 Dec 2026). ¥11,900 on the 2-night plan without room cleaning. ¥12,100 if booked 28 days ahead.' } },
      owani: { name: 'Owani Onsen', ja: '大鰐温泉', region: 'north', ryokan: true, stay: { place: 'owani-onsen', name: 'Owani Onsen ryokan candidate', room: 'Not confirmed', washer: 'none', halfBoard: true, rateYen: 17000, rateStatus: 'unverified', rateNote: 'Research figure. Solo room and toilet unverified.' } },
      hachinohe: { name: 'Hachinohe', ja: '八戸', region: 'north', flexible: true, stay: { place: 'hachinohe-daiwa', name: 'Daiwa Roynet Hotel Hachinohe', room: 'Standard double for one, 18 m2', washer: 'coin', washNote: 'Coin laundry on 6F (verified). The washer-dryer claim is not verified.', rateYen: 31000 / 3, rateStatus: 'pub2027', rateNote: 'Rakuten Travel: ¥31,000 for 5 to 8 Jun 2027, no-smoking standard double for one, 18 m2, room only (checked 6 Dec 2026). ¥29,500 on the weekly plan for 3 nights or more.' } },
      osawa: { name: 'Osawa Onsen', ja: '大沢温泉', region: 'iwate', ryokan: true, stay: { place: 'osawa-onsen', name: 'Osawa Onsen Sansuikaku', room: 'Not confirmed', washer: 'none', halfBoard: true, rateYen: null, rateNote: 'No solo rate found yet.' } },
      morioka: { name: 'Morioka', ja: '盛岡', region: 'iwate', stay: { name: 'Not an overnight in any option', washer: 'unknown', rateYen: null } },
      ichinoseki: { name: 'Ichinoseki', ja: '一ノ関', region: 'iwate', flexible: true, stay: { place: 'ichinoseki-hotel-matakitai', name: 'Minshuku & Guesthouse Matakitai', room: 'Whole-house plan (一棟貸切プラン), 5 min walk from JR Mataki Station', toilet: 'private', washer: 'inroom', washNote: 'Free washer in the house. No dryer or drying rack listed.', rateYen: 20000, rateStatus: 'official-latest', rateNote: 'Operator tariff: ¥20,000 a night including tax for 1 to 4 guests, not dated (checked 5 Dec 2026). Ask for 8 to 10 Jun 2027 and the free pickup from Ichinoseki Station. Benny chose it on 5 Dec 2026.' } },
      yaizu: { name: 'Yaizu', ja: '焼津', region: 'shizuoka', stay: { place: 'yaizu-hotel-kuretake', name: 'Kuretake Inn Yaizu Ekimae (lead)', room: 'Standard semi-double, no-smoking', washer: 'coin', rateYen: 7000, rateStatus: 'pub2027', rateNote: 'Rakuten Travel: ¥14,000 for 10 to 12 Jun 2027, room only (checked 6 Dec 2026). ¥15,000 with breakfast. With breakfast, ¥13,300 on the plan for 2 nights or more without room cleaning, and ¥13,000 if booked 30 days ahead.' } },
      ito: { name: 'Ito, original Hatoya', ja: '伊東', region: 'shizuoka', stay: { place: 'ito-hatoya', name: 'Hatoya Hotel (original, not Sun Hatoya)', room: 'Solo half-board plan, room bath with onsen water', washer: 'none', halfBoard: true, rateYen: 19800, rateStatus: 'pub2027', rateNote: 'Rakuten Travel: ¥19,800 for 12 Jun 2027, solo plan with dinner and breakfast in a 10-mat Japanese room with bath and toilet (checked 6 Dec 2026). ¥15,400 with breakfast only.' } },
      tokyo: { name: 'Tokyo', ja: '東京', region: 'tokyo', flexible: true, stay: { place: 'tokyo-tokyustay-monzen', name: 'Tokyu Stay Monzen-nakacho', room: 'Moderate double with washer-dryer, 18 m2', washer: 'inroom', rateYen: 14400, rateStatus: 'pub2027', rateNote: 'Rakuten Travel: ¥57,600 for 13 to 17 Jun 2027, no-smoking moderate double with washer-dryer, 18 m2, standard room-only plan (checked 6 Dec 2026). ¥51,840 on the plan for 2 nights or more. ¥52,980 if booked 28 days ahead. A standard double without a washer is ¥52,300.' } }
    },

    /* Stages. blocks: [block, nights]. balance: suggested night moves when the option changes the total. */
    stages: [
      {
        id: 's1', n: 1, title: 'Chiba opening', ja: '千葉', romaji: 'Chiba', region: 'chiba',
        intro: 'Land at Narita and see Sawara, then pick where to spend the first Kanto nights.',
        options: [
          { id: 'choshi2', label: 'Sawara walk, then Choshi 2 nights', ja: '佐原・銚子', rec: true, blocks: [['choshi', 2]], photo: 'choshi-tokawa',
            verdict: 'See Sawara with the case in a station locker, then two nights at Hotel Sunrise Choshi. Frees a night for Hirosaki, so Takayama Inari and Tatehana both fit.',
            gains: ['Sawara canal and the Ino Tadataka museum on arrival day', 'Choshi Dentetsu ride to Tokawa\'s fishing lanes', 'Inubosaki lighthouse and Byobugaura cliffs', 'Yamasa soy sauce factory tour on Wed 19 May', 'A second Hirosaki night for Takayama Inari and the Tachineputa museum', 'A slow second night after the overnight flight'],
            loses: ['Otaka\'s concrete library and culture hall', 'The suspended monorail', 'The Soga in-room washer, so wash 1 is coin laundry', 'A night in Sawara'],
            bestIf: 'you want sea air, an easy start and every northern priority.',
            cost: 'About the same. Rail to Takada about ¥2,900 more than from Soga (estimate). Sunrise room rate not checked.', time: 'About 1 h more to Takada than from Soga', moves: 1,
            weak: 'Arrival day with the case. The large Sawara Station lockers take IC card only. Choshi to Takada with the Karuizawa stop is about 8 h.',
            later: 'Dates from Takada to Hirosaki move a day earlier. Odate check-in is Mon 31 May, when the Akita dog room is closed, so the dogs move to Wed 2 Jun.' },
          { id: 'west', label: 'West Chiba', ja: '西千葉', blocks: [['sawara', 1], ['soga', 2]], balance: [['hirosaki', -1]], photo: 'chiba-central-library',
            verdict: 'Concrete civic buildings, the hanging monorail and an early in-room wash. The easiest start for the Shinkansen north.',
            gains: ['Sachio Otaka\'s Chiba Prefectural Central Library and Culture Hall', 'Chiba Urban Monorail, a suspended line over the streets', 'Sakura City Hall and museum on the way from Sawara', 'Former Kemigawa Wireless Station from public ground', 'Dormy Inn Soga room with an in-room washer-dryer, wash 1'],
            loses: ['Tokawa fishing lanes and Choshi Dentetsu', 'A return visit to Oarai'],
            bestIf: 'you want architecture and a clean-clothes reset before Sado.',
            cost: 'Baseline', time: 'Baseline. Soga to Tokyo Station is under an hour.', moves: 2,
            weak: 'Nothing fragile. Kemigawa Wireless Station is an exterior view only.',
            later: 'Shortest run to the Hokuriku Shinkansen for Takada. Wash 1 lands on day 3. Adds a night, so the planner takes one from Hirosaki and Takayama Inari drops out.' },
          { id: 'east', label: 'Sawara night, then Choshi', ja: '銚子', blocks: [['sawara', 1], ['choshi', 2]], balance: [['hirosaki', -1]], photo: 'choshi-tokawa',
            verdict: 'A working harbour, a tiny old railway and cliff walks. Farther from the Shinkansen.',
            gains: ['Choshi Dentetsu ride to Tokawa\'s fishing lanes', 'Inubosaki lighthouse and Byobugaura cliffs', 'Yamasa soy sauce factory tour (closed Sundays)'],
            loses: ['Otaka\'s concrete library and culture hall', 'The Soga in-room washer, so wash 1 becomes coin laundry or waits', 'The suspended monorail'],
            bestIf: 'you want sea air and an old local line more than buildings.',
            cost: 'Rooms similar. About ¥2,500 more rail to Takada (estimate).', time: 'About 1 h more to Takada', moves: 2,
            weak: 'Choshi Port Tower is closed. Higeta factory tours are suspended. Check 2027 Choshi Dentetsu times.',
            later: 'Longer day to Takada. Adds a Sawara night, so the planner takes one from Hirosaki.' },
          { id: 'north', label: 'North to Mito', ja: '水戸', blocks: [['sawara', 1], ['mito', 2]], balance: [['hirosaki', -1]], photo: 'mito-art-tower',
            verdict: 'Art Tower Mito, Nakaminato fish market and a look back at Oarai.',
            gains: ['Art Tower Mito by Arata Isozaki', 'Nakaminato fish market', 'Oarai Isosaki sea torii, to compare with your memory of Oarai'],
            loses: ['Chiba civic architecture and the monorail', 'The Soga washer', 'Something new, since you have been to Oarai'],
            bestIf: 'you want to compare Oarai now with your last visit.',
            cost: 'About ¥1,500 more rail (estimate). Toyoko member rate may help.', time: 'Sawara to Mito is a slow two-line trip', moves: 2,
            weak: 'Art Tower Mito is closed on Mondays. Sawara to Mito connections are thin.',
            later: 'Mito also links north to Aizu if you pick the Aizu gateway. Adds a night, taken from Hirosaki.' },
          { id: 'kiryu', label: 'Kiryu detour test', ja: '桐生', conditional: true, blocks: [['sawara', 1], ['mito', 1], ['kiryu', 2]], photo: 'ashio-mine',
            verdict: 'Textile sawtooth sheds and the Ashio copper mine. Only coherent if the Watarase trains suit your dates.',
            gains: ['Kiryu sawtooth-roof weaving sheds', 'Ashio Copper Mine tour by mine cart', 'Watarase Keikoku line through the valley'],
            loses: ['A gentle start, since this is three hotels in four nights', 'The Soga washer', 'One night in a later stage'],
            bestIf: 'industrial heritage matters more to you than an easy first week.',
            cost: 'One extra hotel move. Rail similar.', time: 'Mito to Kiryu is half a day', moves: 3, balance: [['niigata', -1], ['hirosaki', -1]],
            weak: 'The Watarase Keikoku Torokko runs mostly on weekends. Your Kiryu days fall on weekdays in this draft. Regular trains run, check 2027 times.',
            later: 'Adds two nights. The planner suggests taking them from Niigata and Hirosaki.' },
          { id: 'hitachi', label: 'Sawara walk, then Hitachi 2 nights', ja: '佐原・日立', blocks: [['hitachi', 2]],
            verdict: 'See Sawara as in the draft, then two nights in Hitachi by the Sejima glass station. The free mine museum fills the Wednesday.',
            gains: ['JR Hitachi Station by Kazuyo Sejima, with the ocean view hall', 'Nikko Memorial Hall, the free Hitachi mine museum (closed Mondays)', 'Toyoko Inn next to the station, with coin laundry'],
            loses: ['Choshi Dentetsu and Tokawa', 'Inubosaki lighthouse and Byobugaura', 'The Yamasa soy sauce tour'],
            bestIf: 'architecture and mining appeal more than a fishing port.',
            cost: 'Fares ¥3,340 from Narita Airport via Sawara and ¥13,220 on to Takada. Toyoko Inn ¥7,700 a night with breakfast.', time: 'Sawara to Hitachi 2 h 30 min. Hitachi to Joetsumyoko 4 h 12 min.', moves: 1,
            weak: 'Three trains from Sawara with a 3 min change at Kashimajingu (the fallback reaches Hitachi at 19:11). Museum bus times not checked. Hitachi to Aizu or Niigata port is not timed yet.',
            later: 'Same dates as the draft. With the Karuizawa stop, leave Hitachi at 7:45 on Hitachi 4. Hakutaka 559 from Ueno to Karuizawa is marked check running days.' }
        ]
      },
      {
        id: 's2', n: 2, title: 'Mainland gateway', ja: '上越', romaji: 'Joetsu', region: 'niigata',
        intro: 'How you reach the Sado ferry. The port you choose here must match the Sado entry.',
        options: [
          { id: 'kzstop', label: 'Takada with a Karuizawa stop', ja: '軽井沢・高田', rec: true, port: 'naoetsu', blocks: [['takada', 1]], stopover: 'karuizawa', photo: 'karuizawa-st-paul',
            verdict: 'Break the Shinkansen ride at Karuizawa for about 3.5 hours for two timber churches and Kumoba Pond. Then one night in Takada and the 14:00 Kogane Maru to Ogi.',
            gains: ['St Paul\'s Catholic Church by Antonin Raymond', 'Shaw Memorial Church and Kumoba Pond', 'Karuizawa without giving up a Tokyo day', 'Takada gangi arcades and the Sekaikan cinema in the evening', 'Naoetsu D51 rail park on the leaving morning'],
            loses: ['A slow Takada afternoon', 'Aizu old streets and the Tadami Line'],
            bestIf: 'you want to see Karuizawa on the way instead of as a day trip.',
            cost: 'About ¥2,000 more for the split express ticket plus ¥300 to ¥500 for a locker (estimate)', time: 'About 3.5 h more on the travel day', moves: 1,
            weak: 'A long travel day with bags. Check that your Hakutaka stops at Karuizawa (most do).',
            later: 'Sado entry is Naoetsu to Ogi. The Tokyo Karuizawa day trip is no longer needed.' },
          { id: 'direct', label: 'Direct to Takada', ja: '高田', port: 'naoetsu', blocks: [['takada', 1]], photo: 'takada-sekaikan',
            verdict: 'Straight to Takada for a slow afternoon in the covered arcades, then the 14:00 Kogane Maru from Naoetsu to Ogi.',
            gains: ['Takada gangi arcades, Imai Dye House and the Sekaikan cinema', 'Naoetsu D51 rail park on the leaving morning', 'Arrive on Sado at Ogi by sea'],
            loses: ['The Karuizawa churches and Kumoba Pond', 'Aizu old streets and the Tadami Line'],
            bestIf: 'you want a calm stop before the island.',
            cost: 'Baseline', time: 'Baseline', moves: 1,
            weak: 'The single 13:15 port bus from Naoetsu Station. Missing it means a taxi you cannot count on.',
            later: 'Sado entry is Naoetsu to Ogi.' },
          { id: 'aizu', label: 'Aizu and the Tadami Line', ja: '会津', port: 'naoetsu', blocks: [['aizu', 2], ['takada', 1]], photo: 'aizu-nanokamachi',
            verdict: 'Old merchant streets and a whole day on the Tadami Line. Costs two nights elsewhere.',
            gains: ['Aizu Nanokamachi backstreets and Sazaedo', 'Tadami Line river and bridge views', 'Still enters Sado at Ogi'],
            loses: ['Two nights from later stages (suggested: Niigata and Sakata)', 'A relaxed Takada evening'],
            bestIf: 'a scenic line counts as the day\'s attraction for you.',
            cost: 'One more hotel, about ¥8,000. Rail about ¥4,000 more (estimate).', time: 'Tadami day starts 06:08 and lasts most of the day', moves: 2, balance: [['niigata', -1], ['sakata', -1]],
            weak: 'The 06:08 Tadami train and the Koide connection. 2026 times only.',
            later: 'Niigata and Sakata lose a night each unless you choose other donors.' },
          { id: 'niigatadirect', label: 'Straight to Niigata port', ja: '新潟港', port: 'niigata', blocks: [], photo: 'sado-ryotsu-port',
            verdict: 'No mainland night. Ride from Chiba to Niigata and take the Ryotsu ferry the same day.',
            gains: ['One night freed for later', 'Ryotsu ferries run more often, with a jetfoil option'],
            loses: ['Takada arcades and Naoetsu port', 'The Ogi arrival by sea'],
            bestIf: 'you want the most robust ferry and a spare night later.',
            cost: 'Saves a hotel night.', time: 'A long travel day with a ferry at the end', moves: 0, balance: [['niigata', 1]],
            weak: 'A long day. Check the last good ferry for your arrival time.',
            later: 'Requires a Ryotsu entry on Sado.' }
        ]
      },
      {
        id: 's3', n: 3, title: 'Sado', ja: '佐渡', romaji: 'Sado', region: 'sado', deep: true,
        intro: 'The core island stay. Opposite ports give you both ends of the island.',
        options: [
          { id: 'split5', label: '5 nights, Ogi then Aikawa', ja: '小木・相川', rec: true, entry: 'naoetsu', exit: 'niigata', blocks: [['ogi', 2], ['aikawa', 3]], photo: 'sado-shukunegi',
            verdict: 'Arrive by sea at Ogi, two nights by the tub boats and Shukunegi, then three in Aikawa for the mine ruins at night.',
            gains: ['Shukunegi village and a tarai-bune tub boat', 'Sunday weekend buses for Shukunegi', 'Kitazawa light-up on foot from the hotel', 'A spare Aikawa day for weather or Senkaku Bay'],
            loses: ['Nothing major. Ryotsu is only a port stop.'],
            bestIf: 'you want Sado to be the heart of the trip without rushing.',
            cost: 'Baseline', time: 'Baseline', moves: 2,
            weak: 'Ogi to Aikawa is two buses via Sawata. 2027 bus times not checked.',
            later: 'Leaves by the Ryotsu to Niigata ferry on Thu 27 May in the draft.' },
          { id: 'split4', label: '4 nights, Ogi then Aikawa', ja: '小木・相川', entry: 'naoetsu', exit: 'niigata', blocks: [['ogi', 1], ['aikawa', 3]], photo: 'sado-tarai-yajima',
            verdict: 'One Ogi night. Shukunegi only works if the weather and Sunday buses line up.',
            gains: ['A night back for the mainland'], loses: ['A relaxed Ogi day', 'Room for a weather problem in the south'],
            bestIf: 'you would rather have an extra Niigata day.',
            cost: 'Saves about ¥5,500', time: 'Same', moves: 2, balance: [['niigata', 1]],
            weak: 'Shukunegi must fit the arrival evening or the leaving morning.',
            later: 'The freed night goes to Niigata unless you choose another block.' },
          { id: 'split6', label: '6 nights, Ogi then Aikawa', ja: '小木・相川', entry: 'naoetsu', exit: 'niigata', blocks: [['ogi', 2], ['aikawa', 4]], photo: 'sado-kitazawa',
            verdict: 'Two spare Aikawa days. Best if the forecast is unsettled.',
            gains: ['Two weather days', 'Senkaku Bay and Sawata beach without hurry'], loses: ['A night from Niigata'],
            bestIf: 'you want the slowest possible island.',
            cost: 'About ¥7,000 more', time: 'Same', moves: 2, balance: [['niigata', -1]],
            weak: 'Same as the 5-night split.',
            later: 'Niigata drops to one night by default.' },
          { id: 'aikawa3', label: '3 nights, Aikawa only', ja: '相川', entry: 'niigata', exit: 'niigata', blocks: [['aikawa', 3]], photo: 'sado-gold-mine',
            verdict: 'Ryotsu both ways, Aikawa only. Shukunegi becomes a long day trip.',
            gains: ['One hotel on the island', 'Frequent Ryotsu ferries both ways'], loses: ['Ogi, the tub boats by your hotel and the Naoetsu sea arrival', 'Two nights of island time'],
            bestIf: 'you want Sado short and simple.',
            cost: 'Saves two island nights', time: 'Shukunegi is about 2 h each way by bus', moves: 1, balance: [['niigata', 1], ['hirosaki', 1]],
            weak: 'Shukunegi and tub boats need a long bus day.',
            later: 'Needs the Niigata port gateway. Two nights move to Niigata and Hirosaki by default.' },
          { id: 'aikawa4', label: '4 nights, Aikawa only (robust)', ja: '相川', entry: 'niigata', exit: 'niigata', blocks: [['aikawa', 4]], photo: 'sado-bugyosho',
            verdict: 'The weather-proof fallback. Ryotsu both ways, one hotel, one spare day.',
            gains: ['Most robust ferry plan', 'A spare weather day'], loses: ['Ogi nights and the sea arrival at Ogi'],
            bestIf: 'storms or ferry worries are the main risk.',
            cost: 'Saves one island night', time: 'Shukunegi is a long bus day', moves: 1, balance: [['niigata', 1]],
            weak: 'None on the ferry side.',
            later: 'Needs the Niigata port gateway.' },
          { id: 'reverse5', label: '5 nights reversed', ja: '相川・小木', entry: 'niigata', exit: 'naoetsu', blocks: [['aikawa', 3], ['ogi', 2]], photo: 'sado-ogi-port',
            verdict: 'In by Ryotsu, out by the Ogi to Naoetsu ship, then train to Niigata.',
            gains: ['Both ends of the island', 'Ends on the quiet south coast'], loses: ['A simple ferry home, since you then ride Naoetsu to Niigata by train'],
            bestIf: 'you take the Niigata port gateway but still want Ogi.',
            cost: 'About ¥3,500 more travel', time: 'About 2 h more on the exit day', moves: 2,
            weak: 'The Ogi to Naoetsu ship and the long train after it.',
            later: 'Needs the Niigata port gateway.' }
        ]
      },
      {
        id: 's4', n: 4, title: 'Niigata, Shonai and Akita', ja: '新潟・庄内', romaji: 'Niigata, Shonai', region: 'niigata',
        intro: 'Rice towns and port warehouses up the Sea of Japan coast.',
        options: [
          { id: 'rec', label: 'Niigata, Sakata, Akita', ja: '新潟・酒田・秋田', rec: true, blocks: [['niigata', 2], ['sakata', 2], ['akita', 1]], photo: 'niigata-furumachi',
            verdict: 'Two Niigata nights for markets and wash 2, Sakata for warehouses and Tsuruoka, one night in Akita.',
            gains: ['Honcho and Ninjo Yokocho stalls, Furumachi, Bandai Bridge', 'Murakami salmon stop on the way north', 'Sakata Sankyo warehouses and Ken Domon museum', 'Tsuruoka TACT and Suiden Terrasse day', 'Akita Museum of Art by Tadao Ando'],
            loses: ['Kakunodate', 'A slow second Akita day'],
            bestIf: 'you want the best mix of food, architecture and washers.',
            cost: 'Baseline', time: 'Baseline', moves: 3,
            weak: 'Akita to Odate the next morning arrives after the 10:00 Kosaka bus, so the railbike needs a full Odate day.',
            later: 'With the Choshi start, Odate check-in is Mon 31 May and the railbike day is Tue 1 Jun, when Kosaka Rail Park is open.' },
          { id: 'ricetowns', label: 'More Niigata, skip Akita', ja: '新潟・酒田', blocks: [['niigata', 3], ['sakata', 2]], photo: 'niigata-ninjo-yokocho',
            verdict: 'Three Niigata nights for rice towns and Niitsu rail heritage. Akita City is skipped.',
            gains: ['Niitsu Railway Museum and the Sekiyu no Sekai-kan oil field museum', 'More Niigata rice and market meals'], loses: ['Akita museum and market', 'The Akita in-room washer'],
            bestIf: 'Niigata food matters more than Akita buildings.',
            cost: 'About the same', time: 'Sakata to Odate is about 3.5 h', moves: 2,
            weak: 'Sakata to Odate is a long ride with a change.',
            later: 'The wash after Niigata moves to Hirosaki coin laundry.' },
          { id: 'tsuruoka', label: 'Tsuruoka emphasis', ja: '鶴岡', blocks: [['niigata', 1], ['tsuruoka', 2], ['akita', 2]], photo: 'tsuruoka-tact',
            verdict: 'Base in Tsuruoka for TACT, Suiden Terrasse and Haguro. Two Akita nights.',
            gains: ['Tsuruoka TACT and Suiden Terrasse on foot', 'Mount Haguro stone steps and five-storey pagoda', 'Two Akita nights with Kakunodate'], loses: ['A Niigata night and wash 2', 'Sakata warehouses as a base'],
            bestIf: 'Tsuruoka\'s buildings are the reason you come north.',
            cost: 'Similar', time: 'Similar', moves: 3,
            weak: 'No Tsuruoka hotel researched yet.',
            later: 'Same Odate dates as the draft (check-in Mon 31 May).' },
          { id: 'akitabase', label: 'Akita base', ja: '秋田', blocks: [['niigata', 2], ['sakata', 1], ['akita', 2]], photo: 'akita-market',
            verdict: 'One Sakata night, two in Akita. A full Akita day for Kakunodate or the port. Odate dates do not change.',
            gains: ['Kakunodate samurai street as a day out', 'Akita port and Tsuchizaki without hurry'], loses: ['The Tsuruoka day from Sakata'],
            bestIf: 'Akita and Kakunodate matter more than Tsuruoka.',
            cost: 'About ¥1,000 more for the Akita room', time: 'Same', moves: 3,
            weak: 'Sakata becomes a one-night stop.',
            later: 'Same Odate dates as the draft (check-in Mon 31 May).' },
          { id: 'oga', label: 'Oga instead of Akita', ja: '男鹿', blocks: [['niigata', 2], ['sakata', 2], ['oga', 1]],
            verdict: 'Swap the Akita night for Oga at the end of the Oga line. Namahage museums by shared taxi, and the station hotel has a washer-dryer room. Odate arrival does not change.',
            gains: ['The Oga line to Funakawa port', 'Namahage Museum and the Shinzan folklore museum', 'A washer-dryer room, a spare if the Sakata washer hotel falls through', 'Nyudozaki lighthouse if you leave Sakata early'],
            loses: ['Akita Museum of Art by Tadao Ando', 'Akita market and Tsuchizaki'],
            bestIf: 'a port town and folk customs appeal more than a city evening.',
            cost: 'Fares ¥4,640 to Oga and ¥4,110 on to Odate, with reserved seats. Washer-dryer room ¥11,800. Museum shuttle ¥2,200 return.', time: 'Sakata to Oga 2 h 45 min. Oga to Odate 3 h 2 min, same 10:04 arrival.', moves: 3,
            weak: 'The museum shuttle must be booked by 21:00 the day before.',
            later: 'Same Odate dates as the draft (check-in Mon 31 May).' },
          { id: 'yurihonjo', label: 'Yurihonjo instead of Akita', ja: '由利本荘', blocks: [['niigata', 2], ['sakata', 2], ['yurihonjo', 1]],
            verdict: 'Stop short of Akita at Ugo-Honjo and ride the Yuri Kogen Railway to Yashima. Odate arrival does not change.',
            gains: ['Yuri Kogen Railway to Yashima and back', 'Yashima town museum at the end of the line', 'Hotel Iris, about ¥6,700 a night (March 2027 price)'],
            loses: ['Akita Museum of Art by Tadao Ando', 'The spare in-room washer (Hotel Iris has coin laundry and paid cleaning)'],
            bestIf: 'a small local railway appeals more than a city.',
            cost: 'Fares ¥2,710 to Ugo-Honjo and ¥4,440 on to Odate, with reserved seats. Room about ¥6,700 (March 2027 price).', time: 'Sakata to Ugo-Honjo 50 min. Ugo-Honjo to Odate 2 h 23 min, same 10:04 arrival.', moves: 3,
            weak: '13 min change at Akita on the Monday morning.',
            later: 'The wash plan does not change (Sakata and Odate). Same Odate dates as the draft.' },
          { id: 'shinjo', label: 'Shinjo instead of Akita', ja: '新庄', blocks: [['niigata', 2], ['sakata', 2], ['shinjo', 1]],
            verdict: 'Take the reopened Rikuu West line inland to Shinjo, then a long day of local trains north to Odate. You reach Odate about 3.5 h later than in the draft.',
            gains: ['Rikuu West line along the Mogami river (reopened Jan 2026)', 'Yumeria railway gallery, only if you take the 7:42 from Sakata', 'A day of Ou line local trains through Yokobori'],
            loses: ['Akita Museum of Art by Tadao Ando', 'The spare in-room washer (Route Inn has coin washers and paid cleaning)', 'Monday morning in Odate'],
            bestIf: 'a long local train day is the point.',
            cost: 'Fares ¥1,040 to Shinjo and ¥4,620 on to Odate, local trains. Room ¥9,750 with breakfast.', time: 'Sakata to Shinjo 1 h 9 min. Shinjo to Odate 5 h 45 min, arriving 13:33.', moves: 3,
            weak: 'Only four Sakata to Shinjo trains on Sundays, and a 5 min change at Yokobori.',
            later: 'Odate starts at 13:33 on Mon 31 May. The dog viewing room is closed on Mondays anyway.' }
        ]
      },
      {
        id: 's5', n: 5, title: 'Ryokan night', ja: '温泉', romaji: 'Onsen', region: 'north',
        intro: 'An optional onsen night. Each one adds a night and takes one from a donor block that you can change.',
        options: [
          { id: 'none', label: 'No extra ryokan', ja: 'なし', rec: true, blocks: [],
            verdict: 'Keep the hotel chain going. Private toilets throughout.', gains: ['No shared toilet', 'No shuttle timing'], loses: ['A traditional onsen night'],
            bestIf: 'you value rest and simple logistics.', cost: 'Baseline', time: 'Baseline', moves: 0, weak: 'None.', later: 'None.' },
          { id: 'tsurunoyu', label: 'Tsurunoyu after Akita', ja: '鶴の湯', insert: { after: 's4', block: 'tsurunoyu', nights: 1 }, balance: [['niigata', -1]], blocks: [['tsurunoyu', 1]],
            verdict: 'The famous milky outdoor bath. Shared toilet in the confirmed solo room.',
            gains: ['Nyuto milky onsen and thatched buildings', 'Dinner at the irori'], loses: ['A Niigata night (default donor)', 'A private toilet for one night'],
            bestIf: 'the bath is worth a shared toilet for one night.',
            cost: 'About ¥13,570 with meals', time: 'Shuttle from Arupa Komakusa, about 3 h from Akita', moves: 1,
            weak: 'The bus and the hotel shuttle. Card payment is Visa or Mastercard only.', later: 'The next day to Odate takes most of the day.' },
          { id: 'owani', label: 'Owani after Hirosaki', ja: '大鰐', insert: { after: 'hirosaki', block: 'owani', nights: 1 }, balance: [['ichinoseki', -1]], blocks: [['owani', 1]],
            verdict: 'A faded onsen town on the Konan Owani Line, a short hop from Hirosaki.',
            gains: ['Old onsen streets', 'A ride on the Owani Line before it closes in 2028'], loses: ['An Ichinoseki night (default donor)'],
            bestIf: 'you like quiet old resort streets.', cost: 'About ¥17,000 (unverified)', time: 'Short hop', moves: 1,
            weak: 'Solo room and toilet type not confirmed.', later: 'Ichinoseki drops to one night, so Geibikei needs care.' },
          { id: 'osawa', label: 'Osawa before Ichinoseki', ja: '大沢', insert: { after: 'hachinohe', block: 'osawa', nights: 1 }, balance: [['ichinoseki', -1]], blocks: [['osawa', 1]],
            verdict: 'Riverside wooden onsen near Hanamaki, on the way south from Morioka.',
            gains: ['Riverside baths and a self-catering wing with history'], loses: ['An Ichinoseki night (default donor)'],
            bestIf: 'you want an onsen on the Morioka leg.', cost: 'Rate not found yet', time: 'Shuttle from Hanamaki at fixed times', moves: 1,
            weak: 'The 15:25 shuttle pattern and no solo rate yet.', later: 'Ichinoseki drops to one night.' }
        ]
      },
      {
        id: 's6', n: 6, title: 'Northern arc', ja: '津軽・八戸', romaji: 'Tsugaru, Hachinohe', region: 'north',
        intro: 'Mining towns, Maekawa buildings, Sunday markets and the gorge boat.',
        options: [
          { id: 'rec', label: 'Odate 3, Hirosaki 2, Hachinohe 3, Ichinoseki 2', ja: '大館・弘前・八戸・一ノ関', rec: true, blocks: [['odate', 3], ['hirosaki', 2], ['hachinohe', 3], ['ichinoseki', 2]], photo: 'kosaka-mine-office',
            verdict: 'Three Odate nights for the railbike on an open day, two in Hirosaki for Takayama Inari, three in Hachinohe so the Tatehana market falls on your Sunday.',
            gains: ['Railbike and the Kosaka mine buildings on Tue 1 Jun', 'Akita dogs and the Jukai Dome on Wed 2 Jun', 'Maekawa buildings walk in Hirosaki', 'Takayama Inari and the Tachineputa museum on Fri 4 Jun', 'Tatehana Sunday market and Kabushima', 'A rain-proof Hachinohe town day', 'Morioka wanko soba on the way to Ichinoseki', 'Geibikei boat'],
            loses: ['A small-rail day in Tsugaru', 'Hiraizumi or Yamadera'],
            bestIf: 'you want every strong preference in one pass.',
            cost: 'Baseline', time: 'Baseline', moves: 4,
            weak: 'The Takayama Inari bus pattern (09:45 out, 16:07 back) with a 3.3 km walk each way.',
            later: 'Needs the Choshi start in Stage 1 for the spare night. Hachinohe check-in Sat 5 Jun keeps Tatehana on Sun 6 Jun. Morioka falls on Tue 8 Jun, when Azumaya Ekimae is closed, so the plan uses Azumaya Honten.' },
          { id: 'ichi3', label: 'Three Ichinoseki nights', ja: '一ノ関3泊', blocks: [['odate', 3], ['hirosaki', 2], ['hachinohe', 2], ['ichinoseki', 3]], photo: 'hiraizumi-chusonji',
            verdict: 'Adds Hiraizumi or Yamadera from Ichinoseki. Hachinohe keeps its Sunday but loses the town day.',
            gains: ['Hiraizumi Chusonji or a Yamadera day', 'Tatehana Sunday market still on Sun 6 Jun', 'Morioka on a Monday, so Azumaya Ekimae is open'], loses: ['The Hachinohe town day'],
            bestIf: 'temples and a slow day matter more than a second coast day.', cost: 'Similar', time: 'Similar', moves: 4,
            weak: 'None beyond the draft.', later: 'Same dates from Yaizu on.' },
          { id: 'tsugaru', label: 'More Tsugaru', ja: '津軽', blocks: [['odate', 2], ['hirosaki', 3], ['hachinohe', 3], ['ichinoseki', 2]], photo: 'kuroishi-komise',
            verdict: 'Two Odate nights, three in Hirosaki for Kuroishi and the Owani Line as well as Takayama Inari.',
            gains: ['Kuroishi Komise and the Owani Line before it closes in 2028', 'Takayama Inari and the Tachineputa museum', 'Tatehana Sunday market'], loses: ['The Akita dogs, since the only full Odate day is the railbike day', 'The Jukai Dome spare day'],
            bestIf: 'small railways and old shop streets beat a slow Odate day.', cost: 'Similar', time: 'Similar', moves: 4,
            weak: 'Odate check-in falls on a Monday, when the dog room is closed.', later: 'Same dates from Hachinohe on.' },
          { id: 'skipodate', label: 'Skip Odate', ja: '弘前', blocks: [['hirosaki', 4], ['hachinohe', 3], ['ichinoseki', 3]], photo: 'akita-inu-no-sato',
            verdict: 'Fewer moves. Loses Kosaka, the railbike and the Akita dogs.',
            gains: ['One less hotel', 'Four Hirosaki nights for every Tsugaru day trip', 'Three nights each in Hachinohe and Ichinoseki'], loses: ['Kosaka mine town and Rail Park', 'Railbike', 'Akita dogs, a strong preference'],
            bestIf: 'you are tired of moving by now.', cost: 'Slightly cheaper', time: 'Shorter', moves: 3,
            weak: 'None.', later: 'Akita or Sakata to Hirosaki is a long ride.' },
          { id: 'gosho', label: 'Goshogawara instead of Hirosaki', ja: '五所川原', blocks: [['odate', 3], ['tsugaru', 2], ['hachinohe', 3], ['ichinoseki', 2]],
            verdict: 'Sleep in Goshogawara, where the Takayama Inari bus starts. See Hirosaki on the way in.',
            gains: ['Takayama Inari without an early train on Fri 4 Jun', 'Or the Tsugaru Railway to Kanagi and the Dazai museum Shayokan that day', 'Tachineputa museum, 5 min from the station and open to 19:00', 'Hot spring bath and coin laundry at the hotel'],
            loses: ['Hirosaki evenings. The Maekawa walk becomes a stop on the way', 'Smile Hotel Hirosaki'],
            bestIf: 'Takayama Inari and small railways matter more than Hirosaki evenings.',
            cost: 'Fares ¥2,190 to Goshogawara and ¥3,740 on to Hachinohe. Room about ¥8,300 a night with breakfast (March 2027 price).', time: 'Odate to Goshogawara 7 h 12 min with the Maekawa walk in Hirosaki (1 h 40 min without it). Goshogawara to Hachinohe arrives 16:01 after the Aomori stop.', moves: 4,
            weak: 'Gono line trains are sparse. 3 min change at Kawabe on Sat 5 Jun (an earlier train gives a safer change).',
            later: 'Same Hachinohe dates, so Tatehana stays on Sun 6 Jun. The Owani ryokan in stage 5 needs Hirosaki, so it does not fit.' },
          { id: 'towada', label: 'Towada for the third Hachinohe night', ja: '十和田', blocks: [['odate', 3], ['hirosaki', 2], ['hachinohe', 2], ['towada', 1], ['ichinoseki', 2]],
            verdict: 'Two Hachinohe nights keep Tatehana. Then a Monday on foot at the Oirase stream and Towada Art Center on the Tuesday morning.',
            gains: ['Towada Art Center (open Tuesday, closed Mondays)', 'An afternoon at the lower Oirase stream by local bus'],
            loses: ['The Hachinohe town day (Hacchi, art museum, Marient)', 'One more hotel move'],
            bestIf: 'art and a forest stream beat a slow Hachinohe day.',
            cost: 'Bus ¥1,700 to Towada. ¥10,230 on to Ichinoseki for the bus, the train fare and two reserved seats. Room about ¥7,700 with breakfast (31 May 2027 price).', time: 'Hachinohe to Towada 1 h 3 min by bus. Towada to Ichinoseki 5 h 6 min with the Morioka lunch.', moves: 5,
            weak: 'Weekday buses only for the stream, back at 18:05. The JR Oirase-go summer 2027 times are not out.',
            later: 'Ichinoseki check-in stays Tue 8 Jun, arriving 16:48. The Osawa ryokan in stage 5 does not fit with this option.' }
        ]
      },
      {
        id: 's7', n: 7, title: 'Yaizu, Ito and Tokyo', ja: '焼津・伊東・東京', romaji: 'Yaizu, Ito, Tokyo', region: 'tokyo',
        intro: 'Port meal, the original Hatoya, then Tokyo to the flight.',
        options: [
          { id: 'rec', label: 'Yaizu 2, Hatoya Saturday, Tokyo 4', ja: '焼津・伊東・東京', rec: true, blocks: [['yaizu', 2], ['ito', 1], ['tokyo', 4]],
            verdict: 'A full Yaizu port day, Hatoya on Saturday, three full Tokyo days.',
            gains: ['Ogawa port morning and the tataki lunch', 'Rairaitei Fujieda dinner (closed Tuesdays)', 'Hatoya on Saturday', 'Three full Tokyo days, 14 to 16 June'],
            loses: ['A fourth full Tokyo day', 'Chagu Chagu Umakko on Sat 12 June'],
            bestIf: 'you want every food priority and a Tokyo finish of three full days.',
            cost: 'Baseline. Hatoya showed the same solo price on Friday and Saturday (Jan 2027 calendar).', time: 'Baseline', moves: 3,
            weak: 'Ichinoseki to Yaizu is a long day through Tokyo.',
            later: 'Tokyo check-in Sun 13 June.' },
          { id: 'tokyo5', label: 'Four full Tokyo days', ja: '東京5泊', blocks: [['yaizu', 2], ['ito', 1], ['tokyo', 5]], balance: [['hachinohe', -1]],
            verdict: 'Takes a night back from Hachinohe for a fourth full Tokyo day. Hatoya moves to Friday.',
            gains: ['Four full Tokyo days', 'Tatehana still works from a Saturday Hachinohe night'], loses: ['The Hachinohe town day (by default)'],
            bestIf: 'Tokyo matters more than a second Hachinohe day.',
            cost: 'One more Tokyo night, one less Hachinohe night. About ¥8,500 more (estimate).', time: 'Same', moves: 3,
            weak: 'Hatoya on a Friday. Same price per the Jan 2027 calendar.', later: 'Tokyo check-in Sat 12 June.' },
          { id: 'shortyaizu', label: 'One Yaizu night', ja: '焼津1泊', blocks: [['yaizu', 1], ['ito', 1], ['tokyo', 4]], balance: [['tokyo', 1]],
            verdict: 'Yaizu as a meal stop. The port day is squeezed.',
            gains: ['A spare night (Tokyo by default, so four full Tokyo days)'], loses: ['A relaxed Yaizu port day', 'The Nagisa lunch, which stops orders at 14:30 on weekdays'],
            bestIf: 'the tataki can be a dinner somewhere else.', cost: 'Similar', time: 'Same', moves: 3,
            weak: 'The tataki meal must fit the arrival afternoon. Flagged.', later: 'Tokyo gains a night by default.' }
        ]
      }
    ],

    /* Day templates. arrive: transfer-day plan. days: full-day plans in order. leave: things to do on the morning you leave.
       places listed in order of the day. needs/avoid: weekdays (0 Sun .. 6 Sat). walk: rough walking (judgement). */
    plans: {
      sawara: {
        arrive: { title: 'Narita to Sawara, slow canal afternoon', places: ['narita-t1', 'sawara-station', 'sawara-koboriya', 'sawara-ono-canal', 'sawara-ino-museum', 'sawara-ino-house', 'sawara-mitsubishikan'], walk: 'about 4 km', pace: 'gentle',
          note: 'Land 08:55. Allow 1 h for immigration and bags. Leave the case at the Route-Inn front desk before 15:00 check-in (ask when booking). Lunch of kelp soba at Koboriya (closed Wednesdays).', luggage: 'Main case to hotel storage, day bag only.' },
        days: []
      },
      soga: {
        arrive: { title: 'Sakura on the way to Soga', places: ['sakura-city-hall', 'sakura-museum'], walk: 'about 4 km', pace: 'gentle', note: 'Stop at Keisei Sakura with the case in a station locker. Sakura Museum of Art is closed Mondays.', luggage: 'Station locker at Keisei Sakura (size not checked).' },
        days: [
          { id: 'soga-otaka', title: 'Otaka buildings, monorail and Kemigawa', places: ['chiba-central-library', 'chiba-bunka-kaikan', 'chiba-pref-museum', 'chiba-monorail', 'kemigawa-wireless'], walk: 'about 8 km', pace: 'full', leg: 'day-soga', note: 'Wash 1 tonight in the room. Send the main case to the Niigata hotel by Yamato before you leave (ask the front desk).' }
        ],
        leave: [{ title: 'Forward the main case', note: 'Yamato from the hotel to the first hotel after Sado. Ask the receiving hotel first.' }]
      },
      choshi: {
        arrive: { title: 'Sawara to Choshi, Choshi Dentetsu', places: ['choshi-dentetsu', 'choshi-tokawa'], walk: 'about 5 km', pace: 'medium', note: 'Short train from Sawara. Ride to Tokawa in the afternoon light.' },
        arriveFrom: {
          narita: { title: 'Narita unagi, Sawara canal walk, then Choshi', places: ['narita-t1', 'narita-kawatoyo', 'sawara-station', 'sawara-koboriya', 'sawara-ono-canal', 'sawara-ino-museum', 'sawara-ino-house', 'sawara-mitsubishikan'], walk: 'about 4 km', pace: 'medium',
            note: 'Land 08:55. Allow 1 h for immigration and bags. The JR route to Sawara changes trains at Narita anyway, so step out there for an early lunch at Kawatoyo (opens 10:00, open daily, 9 min on foot from JR Narita). Order unagi with the bone crackers (hone senbei, ¥600). The shop does not say it grills over charcoal, only Tabelog does. Lockers at JR Narita not checked, so plan to roll the case there. Then JR Narita to Sawara about 30 min. Koboriya kelp soba is now an optional snack (closed Wednesdays). Walk the canal until about 15:30, then Sawara to Choshi about 55 min. Hotel Sunrise Choshi is 5 min on foot from Choshi Station. If you still have energy, ride Choshi Dentetsu to Tokawa for the evening light.',
            luggage: 'Case in a large multi eCube locker at JR Sawara Station, outside the gate by the ticket machines. IC card (Suica), QR or credit card only. Backup: the tourist information center counter until 16:30, cash. Both from a third-party page (Aug 2026).' }
        },
        days: [{ id: 'choshi-coast', title: 'Yamasa, Choshi Dentetsu, Inubosaki and Tokawa', places: ['choshi-yamasa', 'choshi-dentetsu', 'choshi-inubosaki', 'choshi-byobugaura', 'choshi-tokawa'], walk: 'about 9 km', pace: 'full', leg: 'day-choshi', avoid: [0], note: 'Yamasa tours start from 9:00 and are closed Sundays. Then ride Choshi Dentetsu out to Inubo and Tokawa. Optional sunrise at Inubosaki: about 4:29 (computed estimate). The cape is about 5 km from the hotel and the first train is likely too late (not checked), so book a taxi the night before. Wash 1 tonight at the hotel coin laundry.' }],
        leave: [{ title: 'Forward the main case', note: 'Yamato from the hotel to the first hotel after Sado. Ask both hotels first.' }]
      },
      mito: {
        arrive: { title: 'Sawara to Mito, Art Tower', places: ['mito-art-tower'], walk: 'about 3 km', pace: 'medium', note: 'Art Tower Mito is closed Mondays.' },
        days: [{ id: 'mito-coast', title: 'Nakaminato market and Oarai', places: ['nakaminato-market', 'oarai-isosaki'], walk: 'about 6 km', pace: 'medium', leg: 'day-mito', note: 'Compare Oarai with your memory of it.' }]
      },
      kiryu: {
        arrive: { title: 'Mito to Kiryu, sawtooth sheds', places: ['kiryu-sawtooth'], walk: 'about 4 km', pace: 'medium', note: 'Half a day on local trains.' },
        days: [{ id: 'kiryu-ashio', title: 'Watarase line and Ashio copper mine', places: ['ashio-mine'], walk: 'about 4 km', pace: 'full', leg: 'day-kiryu', note: 'Torokko cars mostly run at weekends. Regular trains are the fallback.' }]
      },
      aizu: {
        arrive: { title: 'To Aizuwakamatsu, old streets', places: ['aizu-nanokamachi'], walk: 'about 4 km', pace: 'medium', note: '' },
        days: [{ id: 'aizu-day', title: 'Nanokamachi backstreets and Sazaedo', places: ['aizu-nanokamachi', 'aizu-sazaedo'], walk: 'about 7 km', pace: 'medium', leg: 'day-aizu' }]
      },
      takada: {
        arrive: { title: 'To Takada, gangi arcades and Sekaikan', places: ['takada-gangi', 'takada-sekaikan', 'takada-imai-dye'], walk: 'about 5 km', pace: 'medium', leg: 'day-takada', note: 'Sekaikan is closed Tuesdays. Imai Dye House is closed Mondays.' },
        days: [],
        leave: [{ title: 'Naoetsu D51 Rail Park before the ferry', places: ['naoetsu-d51'], note: 'Be at Naoetsu Station north exit for the 13:15 port bus. It is the only bus.' }]
      },
      ogi: {
        arrive: { title: 'Kogane Maru to Ogi, harbour evening', places: ['naoetsu-port', 'sado-ogi-port', 'ogi-harbour-walk'], walk: 'about 2 km', pace: 'gentle', note: 'Naoetsu 14:00, Ogi 16:40 (2027 timetable). Ogi lockers close 17:00, so walk straight to the hotel.', luggage: 'Light bag only. Main case already forwarded.' },
        days: [
          { id: 'ogi-shukunegi', title: 'Shukunegi village and a tub boat', places: ['sado-shukunegi', 'sado-tarai-shukunegi', 'sado-ogi-folk-museum', 'sado-tarai-rikiya'], walk: 'about 6 km', pace: 'medium', leg: 'day-ogi-shukunegi', needs: [0, 6], note: 'Weekend buses suit this day. On a weekday, check the bus or walk the coast road only if it is quiet.' },
          { id: 'ogi-taiko', title: 'Tatakokan taiko and Yajima tub boats', places: ['sado-tatakokan', 'sado-tarai-yajima'], walk: 'about 4 km', pace: 'gentle', leg: 'day-ogi-tatakokan' }
        ],
        leave: [{ title: 'Tub boat at Ogi port before the bus', places: ['sado-tarai-rikiya'], note: 'Only if the sea is calm.' }]
      },
      aikawa: {
        arrive: { title: 'Bus via Sawata to Aikawa, Kitazawa at night', places: ['sado-kyomachi', 'sado-kitazawa'], walk: 'about 4 km', pace: 'medium', note: 'Two buses via Sawata. Kitazawa light-up ran 19:00 to 22:00 in 2026.' },
        days: [
          { id: 'aikawa-mine', title: 'Kirarium, gold mine and the magistrate\'s office', places: ['sado-kirarium', 'sado-gold-mine', 'sado-bugyosho', 'sado-aikawa-detention', 'aikawa-cattleya'], walk: 'about 7 km', pace: 'full', leg: 'day-aikawa-mining', note: 'Kirarium is the visitor centre. The mine itself is a separate site uphill.' },
          { id: 'aikawa-spare', title: 'Weather day or Senkaku Bay', places: ['sado-senkaku', 'sado-sawata-beach', 'aikawa-largo'], walk: 'about 5 km', pace: 'gentle', leg: 'day-aikawa-senkaku', note: 'Keep this day loose. Use it for whatever the weather took.' },
          { id: 'aikawa-spare2', title: 'Second spare day, Toki Forest Park', places: ['sado-toki-park', 'sado-kamo-lake'], walk: 'about 5 km', pace: 'gentle' }
        ],
        leave: [{ title: 'Lake Kamo and Ryotsu port', places: ['sado-kamo-lake'], note: 'Before the afternoon car ferry from Ryotsu.' }]
      },
      ryotsu: { arrive: { title: 'Ryotsu port', places: ['sado-ryotsu-port', 'sado-kamo-lake'], pace: 'gentle' }, days: [] },
      niigata: {
        arrive: { title: 'Ferry to Niigata, Bandai Bridge evening', places: ['niigata-port-terminal', 'niigata-bandai-bridge'], walk: 'about 3 km', pace: 'gentle', note: 'Collect the forwarded case at the hotel. Wash 2 in the room.' },
        days: [
          { id: 'niigata-markets', title: 'Honcho, Ninjo Yokocho and Furumachi', places: ['niigata-honcho', 'niigata-ninjo-yokocho', 'niigata-ninjo-himawari', 'niigata-furumachi', 'niigata-customs', 'niigata-nuttari-terrace'], walk: 'about 7 km', pace: 'medium', note: 'Shinkichiya noodles only fit a Sat to Tue (closed Wed to Fri). Minato Sushi is closed Mondays.' },
          { id: 'niigata-niitsu', title: 'Niitsu rail heritage and oil field', places: [], walk: 'about 6 km', pace: 'medium', leg: 'niigata-niitsu-day', note: 'Pins and times not researched yet.' }
        ]
      },
      sakata: {
        arrive: { title: 'Murakami stop, then Sakata at sunset', places: ['murakami-kikkawa', 'sakata-hiyoriyama'], walk: 'about 4 km', pace: 'medium', note: 'Inaho to Murakami, lunch, then the next Inaho to Sakata.', luggage: 'Locker at Murakami Station (not checked).' },
        days: [{ id: 'sakata-tsuruoka', title: 'Tsuruoka TACT and Suiden Terrasse', places: ['tsuruoka-tact', 'tsuruoka-suiden'], walk: 'about 6 km', pace: 'medium', leg: 'sakata-tsuruoka-day', note: 'Car-free access to Suiden Terrasse not checked.' }],
        leave: [{ title: 'Sankyo warehouses and Ken Domon before the train', places: ['sakata-sankyo', 'sakata-domon'], note: 'Morning light on the zelkova row.' }]
      },
      tsuruoka: {
        arrive: { title: 'To Tsuruoka, TACT', places: ['tsuruoka-tact'], pace: 'medium' },
        days: [{ id: 'tsuruoka-haguro', title: 'Mount Haguro steps', places: ['tsuruoka-suiden'], note: 'Mount Haguro has no researched pin or bus times yet.', walk: 'about 6 km', pace: 'full' }]
      },
      oga: {
        arrive: { title: 'Oga line to the port, then the Namahage museums', places: ['oga-namahage-kan'], pace: 'gentle', leg: 'oga-namahage-shuttle', note: 'Book the 13:40 Namahage shuttle by 21:00 the day before. Back from Shinzan at 16:05 or 17:15.' },
        days: []
      },
      yurihonjo: {
        arrive: { title: 'Yuri Kogen Railway to Yashima', places: ['yurihonjo-yuri-kogen-railway', 'yurihonjo-yashima-museum'], pace: 'gentle', leg: 'yurihonjo-yashima-day', note: 'The 11:50 from Ugo-Honjo, back at 14:45 or 15:35. Luggage storage at Ugo-Honjo not checked.' },
        days: []
      },
      shinjo: {
        arrive: { title: 'Rikuu West line to Shinjo', places: [], pace: 'gentle', note: 'The 16:44 from Sakata arrives 17:53, after Yumeria closes. Take the 7:42 instead if you want the gallery.' },
        days: []
      },
      tsugaru: {
        arrive: { title: 'Hirosaki Maekawa walk, then the Gono line to Goshogawara', places: ['hirosaki-city-hall', 'hirosaki-civic-hall', 'hirosaki-59bank', 'hirosaki-brick-museum', 'goshogawara-tachineputa'], walk: 'about 6 km', pace: 'medium', leg: 'odate-tsugaru',
          note: 'Tsugaru 41 from Odate 10:05, Hirosaki 10:41. Walk the Maekawa buildings, then the 16:29 Gono line to Goshogawara 17:17. The Tachineputa museum is 5 min from the station and open to 19:00 from April to September (last entry 18:30).', luggage: 'Hirosaki Station lockers not checked.' },
        days: [
          { id: 'tsugaru-takayama', title: 'Takayama Inari from Goshogawara', places: ['takayama-inari'], walk: 'about 7 km', pace: 'full', leg: 'day-takayama-inari', avoid: [0, 6], note: 'Bus 09:45 from Goshogawara Ekimae, 3.3 km walk each way, bus back 16:07. Some runs skip weekends.' },
          { id: 'tsugaru-kanagi', title: 'Tsugaru Railway to Kanagi and the Shayokan', places: ['tsugaru-railway', 'tsugaru-shayokan'], walk: 'about 2 km', pace: 'gentle', leg: 'tsugaru-kanagi-day', note: 'Tsugaru-Goshogawara 10:33, Kanagi 11:00. Shayokan 9:00 to 17:00. Back at 15:10 or 16:51.' }
        ],
        alts: { 'tsugaru-takayama': ['tsugaru-kanagi'] }
      },
      towada: {
        arrive: { title: 'Bus to Towada, then the Oirase stream', places: ['towada-oirase-keiryukan'], walk: 'out and back, your pace', pace: 'full', leg: 'towada-oirase-day',
          note: 'Bus 9:30 from Hachinohe Station to 十和田市中央 10:33 (weekdays). Leave the case at the hotel (the walk from the stop is not checked), then the 11:33 bus to Oirase Keiryukan 12:29. Walk up the stream and back. Last weekday bus back 18:05, in town 18:55.', luggage: 'Ask the hotel to hold the case before check-in.' },
        days: [],
        leave: [{ title: 'Towada Art Center before the bus', places: ['towada-art-center'], note: 'Opens 9:00. Hotel check-out is 10:00, so ask the hotel to hold the case and collect it before the bus. The hotel is about 400 m from the museum in a straight line. Bus 11:42 from the stop at the museum to Shichinohe-Towada 12:20.' }]
      },
      hitachi: {
        arrive: { title: 'Sawara to Hitachi via Mito', places: ['hitachi-station'], pace: 'medium', leg: 'sawara-hitachi', note: 'Sawara 15:57, Kashimajingu 16:19, Kashima Rinkai 16:22 to Mito 17:48, then the 17:56 local to Hitachi 18:27. If the 3 min change at Kashimajingu is missed, the 17:09 gets to Hitachi at 19:11.' },
        arriveFrom: {
          narita: { title: 'Narita unagi, Sawara canal walk, then Hitachi', places: ['narita-t1', 'narita-kawatoyo', 'sawara-station', 'sawara-koboriya', 'sawara-ono-canal', 'sawara-ino-museum', 'sawara-ino-house', 'sawara-mitsubishikan', 'hitachi-station'], walk: 'about 4 km', pace: 'full', leg: 'sawara-hitachi',
            note: 'Same Narita lunch and Sawara walk as the draft. Leave Sawara on the 15:57 to Kashimajingu, the 16:22 Kashima Rinkai train to Mito (17:48), then the 17:56 local to Hitachi 18:27. The change at Kashimajingu is 3 min. If it is missed, the 17:09 gets to Hitachi at 19:11. The hotel is 1 min from the station.',
            luggage: 'Case in the Sawara Station locker during the walk, as in the draft.' }
        },
        days: [{ id: 'hitachi-mine', title: 'Hitachi mine museum and the Sejima station', places: ['hitachi-nikko-kinenkan', 'hitachi-station'], walk: 'about 3 km', pace: 'medium', avoid: [1], note: 'Nikko Memorial Hall is free, 9:00 to 16:00 (last entry 15:30), closed Mondays and holidays. Bus bound for 東河内 from the central exit, about 30 min (times not checked). Sea Birds Cafe at the station opens 7:00.' }],
        leave: [{ title: 'Forward the main case', note: 'Yamato from the hotel to the first hotel after Sado. Ask both hotels first.' }]
      },
      akita: {
        arrive: { title: 'Akita museum, market and Tsuchizaki', places: ['akita-art-museum', 'akita-market|akita-sato-yosuke', 'tsuchizaki-selion'], walk: 'about 5 km', pace: 'medium', note: 'The market is closed Sundays. On Sundays the plan uses Sato Yosuke udon instead.' },
        days: [{ id: 'akita-day', title: 'Tsuchizaki port and Kakunodate', places: ['tsuchizaki-selion', 'kakunodate'], walk: 'about 6 km', pace: 'medium', leg: 'akita-day-tsuchizaki-kakunodate' }]
      },
      tsurunoyu: { arrive: { title: 'Bus and shuttle to Tsurunoyu', places: ['tsurunoyu'], pace: 'gentle', note: 'Arrange the pickup from Arupa Komakusa in advance if that is the service.' }, days: [] },
      odate: {
        arrive: { title: 'Odate town, Akita dogs and torimeshi', places: ['odate-hanazen', 'akita-inu-no-sato', 'odate-onariza'], walk: 'about 3 km', pace: 'gentle', note: 'The 08:39 train from Akita arrives after the 10:00 Kosaka bus, so Kosaka waits for a full day. The dog centre is closed Mondays. Hanazen last order 14:30.' },
        days: [
          { id: 'odate-kosaka', title: 'Railbike, then Kosaka mine town', places: ['odate-railbike', 'kosaka-rail-park', 'kosaka-mine-office', 'kosaka-korakukan'], walk: 'about 5 km', pace: 'full', leg: 'odate-railbike-kosaka-day',
            avoid: [3], note: 'Bus 7:40, ride 9:00, bus 10:22 to Kosaka, last bus back 17:44 (2026). Kosaka Rail Park is closed Wednesdays. Avoid the last Wednesday of a month for the railbike.' },
          { id: 'odate-dome', title: 'Akita dogs, Jukai Dome and a slow Odate day', places: ['akita-inu-no-sato', 'odate-jukai-dome'], walk: 'about 4 km', pace: 'gentle', note: 'Spare day. The dog room is closed Mondays, so see the dogs today if you arrived on a Monday. If rain is forecast for the railbike day, swap the two plans. Dome hours not checked.' }
        ]
      },
      hirosaki: {
        arrive: { title: 'Maekawa buildings walk', places: ['hirosaki-city-hall', 'hirosaki-civic-hall', 'hirosaki-59bank', 'hirosaki-brick-museum'], walk: 'about 6 km', pace: 'medium', note: 'Wash 4 at the hotel laundry.' },
        days: [
          { id: 'hirosaki-takayama', title: 'Takayama Inari and Tachineputa', places: ['tsugaru-railway', 'goshogawara-tachineputa', 'takayama-inari'], walk: 'about 8 km', pace: 'full', leg: 'day-takayama-inari', avoid: [0, 6], note: 'Bus 09:45 from Goshogawara, 3.3 km walk each way, bus back 16:07. Some runs skip weekends.' },
          { id: 'hirosaki-kuroishi', title: 'Kuroishi Komise and the Owani Line', places: ['kuroishi-komise'], walk: 'about 5 km', pace: 'gentle', leg: 'day-kuroishi-owani' },
          { id: 'hirosaki-tsugaru', title: 'Tsugaru Railway and Kizukuri', places: ['tsugaru-railway', 'kizukuri-station'], walk: 'about 4 km', pace: 'medium', leg: 'day-goshogawara-tsugaru' }
        ],
        alts: { 'hirosaki-takayama': ['hirosaki-kuroishi', 'hirosaki-tsugaru'] }
      },
      owani: { arrive: { title: 'Owani Line to Owani Onsen', places: ['owani-onsen'], pace: 'gentle' }, days: [] },
      hachinohe: {
        arrive: { title: 'Aomori stop, Wa Rasse and Hakkoda Maru', places: ['aomori-warasse', 'aomori-hakkodamaru', 'hachinohe-miroku'], walk: 'about 4 km', pace: 'medium', leg: 'hirosaki-aomori-hachinohe', note: 'Lockers at Aomori Station (not checked).' },
        arriveFrom: { tsugaru: { title: 'Kawabe, Aomori stop, then Hachinohe', places: ['aomori-warasse', 'aomori-hakkodamaru', 'hachinohe-miroku'], walk: 'about 4 km', pace: 'medium', leg: 'tsugaru-aomori-hachinohe', note: 'Goshogawara 9:28, 3 min change at Kawabe, Aomori 10:37. Rapid 14:39 from Aomori to Hachinohe 16:01 (Aoimori Railway).', luggage: 'Lockers at Aomori Station (not checked).' } },
        days: [{ id: 'hachinohe-sunday', title: 'Tatehana Sunday market, Kabushima, Tanesashi', places: ['hachinohe-tatehana', 'hachinohe-kabushima', 'tanesashi-coast'], walk: 'about 10 km', pace: 'full', leg: 'day-tatehana-tanesashi', needs: [0], note: 'Tatehana runs Sundays from sunrise to about 8:30. 2027 dates not out.' },
          { id: 'hachinohe-town', title: 'Hacchi, art museum and Marient', places: ['hachinohe-hacchi', 'hachinohe-art-museum', 'hachinohe-marient'], walk: 'about 5 km', pace: 'gentle', note: 'Rain-proof day. Art museum closed Tuesdays.' }],
        leave: [{ title: 'Mutsuminato morning market', places: ['hachinohe-mutsuminato'], note: 'Mon to Sat from 3:00. Closed Sundays.' }]
      },
      osawa: { arrive: { title: 'Morioka wanko soba, then Osawa', places: ['morioka-azumaya-ekimae|morioka-azumaya-honten', 'osawa-onsen'], pace: 'medium', leg: 'hachinohe-osawa' }, days: [] },
      ichinoseki: {
        arrive: { title: 'Morioka wanko soba stop', places: ['morioka-azumaya-ekimae|morioka-azumaya-honten'], walk: 'about 2 km', pace: 'medium', leg: 'hachinohe-morioka-ichinoseki', note: 'Azumaya Ekimae by the station is closed Tuesdays, so on a Tuesday the plan uses Azumaya Honten in town instead. Use the station lockers.', luggage: 'Morioka Station lockers (not checked).' },
        arriveFrom: { towada: { title: 'Bus to Shichinohe-Towada, wanko soba in Morioka', places: ['morioka-azumaya-ekimae|morioka-azumaya-honten'], walk: 'about 2 km', pace: 'medium', leg: 'towada-shichinohe-ichinoseki', note: 'Bus 11:42 to Shichinohe-Towada 12:20, then Hayabusa 20 at 12:54 to Morioka 13:44 (book a seat on Eki-net). Tuesday, so Azumaya Honten in town (Ekimae is closed Tuesdays). Its lunch hours end at 15:00 (Jan 2026 listing), so go straight there. Yamabiko 64 at 16:08 reaches Ichinoseki 16:48, or Yamabiko 62 at 15:08 (15:48) if lunch is quick.', luggage: 'Morioka Station lockers (not checked).' } },
        days: [
          { id: 'ichinoseki-geibikei', title: 'Geibikei boat and the Crushed Stone Factory', places: ['geibikei', 'tohoku-saiseki'], walk: 'about 4 km', pace: 'medium', leg: 'day-geibikei-saiseki', avoid: [1], note: 'Crushed Stone Factory closed Mondays. Wash 5 tonight.' },
          { id: 'ichinoseki-hiraizumi', title: 'Hiraizumi half day', places: ['hiraizumi-chusonji'], walk: 'about 5 km', pace: 'gentle', leg: 'day-hiraizumi' },
          { id: 'ichinoseki-yamadera', title: 'Yamadera far day', places: ['yamadera'], walk: 'about 4 km with steps', pace: 'full', leg: 'day-yamadera' }
        ],
        alts: { 'ichinoseki-geibikei': ['ichinoseki-hiraizumi', 'ichinoseki-yamadera'] }
      },
      yaizu: {
        arrive: { title: 'Long ride south, Rairaitei dinner in Fujieda', places: ['yaizu-station', 'fujieda-rairaitei'], walk: 'about 2 km', pace: 'light', note: 'Rairaitei Fujieda is closed Tuesdays.' },
        days: [{ id: 'yaizu-port', title: 'Ogawa port morning and katsuo tataki lunch', places: ['ogawa-port', 'yaizu-uogashi-shokudo', 'yaizu-port', 'yaizu-nagisa', 'yaizu-sakana-center'], walk: 'about 7 km', pace: 'medium', leg: 'day-yaizu-port', note: 'Nagisa: order the まぐろ・かつお刺身定食 (¥1,950), which includes katsuo no tataki. Weekday last order 14:30.' },
          { id: 'yaizu-cars', title: 'Yamaha and Suzuki museums on the Tokaido Line', places: ['yaizu-yamaha-cp', 'yaizu-suzuki-plaza'], walk: 'about 4 km', pace: 'medium', needs: [2, 3, 4, 5], note: 'West from Yaizu on the JR Tokaido Line: Mikuriya for Yamaha Communication Plaza (about 15 min walk, free, open on Yamaha working days 9:00 to 17:00), then Takatsuka, one stop past Hamamatsu, for Suzuki Plaza (about 10 min walk, free, booking needed, closed Mondays). Train times and fares not checked yet.' }]
      },
      ito: {
        arrive: { title: 'Atami stop, then the original Hatoya', places: ['atami-kiunkaku', 'ito-station', 'ito-hatoya'], walk: 'about 3 km', pace: 'gentle', leg: 'yaizu-ito', note: 'Hatoya shuttle from Ito Station every 30 min, 12:30 to 17:00. Arrive early for the bath and the building. Optional: Mentai Park Izu is about 1.5 km from Izu-Nitta Station on the Sunzu Line from Mishima, which you pass on the way. Open 9:30 to 17:30 on weekdays and 9:00 to 18:00 on weekends, free entry. It adds about 2 h (judgement), so it costs the early Hatoya bath. The Mentai Park Ito shop (10:00 to 16:30) is a taxi ride from Hatoya, today or before you leave tomorrow. Unagi option at Mishima instead: Sakuraya (founded 1856, its site has a page on its charcoal), about 0.9 km from JR Mishima, 11:00 to 20:00, closed Wednesdays (Sat is fine). No bone crackers there. Car fans: the Showa Motorcycle Museum (昭和自動二輪博物館) is near Shuzenji, at the end of the same Sunzu Line. Open 10:00 to 16:00 (last entry 15:30), closed Tuesdays, ¥2,500 at weekends. It takes the afternoon, so it costs Atami or the early Hatoya bath.' },
        days: [],
        leave: [{ title: 'Tokaikan and Matsukawa', places: ['ito-tokaikan', 'ito-matsukawa'], note: 'Before the train to Tokyo.' }]
      },
      tokyo: {
        arrive: { title: 'Ito to Tokyo, check in', places: ['tokyo-monzen-nakacho'], walk: 'about 3 km', pace: 'light', leg: 'ito-tokyo', note: 'Wash 6 in the room.' },
        days: [
          { id: 'tokyo-yanaka', title: 'Yanaka, Nezu, Sendagi and Ueno modernism', places: ['tokyo-yanaka', 'tokyo-hakusan-hydrangea', 'tokyo-nmwa', 'tokyo-unatetsu'], walk: 'about 9 km', pace: 'medium', note: 'National Museum of Western Art is closed Mondays. Tokyo Bunka Kaikan opposite is closed for renovation until fiscal 2028. Hakusan hydrangea dates for 2027 not out. Dinner: Asakusa Unatetsu, about 2 km from Ueno (map pins). Eel grilled over binchotan, with bone crackers (hone senbei, ¥630). Hours not checked. It takes online bookings.' },
          { id: 'tokyo-east', title: 'Fukagawa, Kiyosumi and Tateishi', places: ['tokyo-monzen-nakacho', 'tokyo-kiyosumi', 'tokyo-tateishi'], walk: 'about 8 km', pace: 'medium', note: 'Kachidoki Bridge museum fits only a Tue, Thu, Fri or Sat.' },
          { id: 'tokyo-biryani', title: 'Jinbocho kissaten, waterworks museum, Biryani Osawa dinner', places: ['tokyo-jinbocho', 'tokyo-waterworks-museum', 'tokyo-shimbashi-ekimae', 'tokyo-biryani-osawa'], walk: 'about 6 km', pace: 'medium', needs: [2, 3, 4, 5], note: 'Dine-in dinner Tue to Fri. Booking opens 7 days ahead at 00:00 JST.' },
          { id: 'tokyo-west', title: 'Koenji streets and St Mary\'s Cathedral', places: ['tokyo-koenji', 'tokyo-st-marys'], walk: 'about 8 km', pace: 'medium', note: 'Wash 7 tonight.' },
          { id: 'tokyo-bay', title: 'Tsurumi Line and Kawasaki Marien', places: ['tokyo-tsurumi-line', 'kawasaki-marien'], walk: 'about 5 km', pace: 'medium' },
          { id: 'tokyo-gcans', title: 'G-Cans tour (if booked)', places: ['tokyo-gcans'], pace: 'medium', leg: 'day-tokyo-gcans' },
          { id: 'tokyo-nissan-yokohama', title: 'Nissan in Yokohama: Engine Museum and HQ Gallery', places: ['tokyo-nissan-engine-museum', 'tokyo-nissan-hq-gallery'], walk: 'about 4 km', pace: 'light', needs: [1, 2, 3, 4, 5], note: 'Engine Museum weekdays 10:00 to 16:00 (last entry 15:30), free, about 17 min walk from Shin-Koyasu. Then the HQ Gallery by Yokohama Station, weekdays to 18:00. In central Tokyo, NISSAN CROSSING in Ginza and SUBARU STAR SQUARE in Ebisu are open daily.' },
          { id: 'tokyo-nissan-zama', title: 'Nissan Heritage Collection, then Isuzu Plaza (if booked)', places: ['tokyo-nissan-heritage', 'tokyo-isuzu-plaza'], walk: 'about 3 km', pace: 'medium', needs: [2, 3, 4, 5], note: 'Both need bookings. Heritage tour check-in 9:30 from Minami-Rinkan by bus. Then south on the same Odakyu Enoshima Line to Shonandai and the free Isuzu shuttle. Isuzu last entry 15:30, closed Sundays and Mondays.' },
          { id: 'tokyo-kachidoki', title: 'Kachidoki Bridge museum and Tsukishima', places: ['tokyo-kachidoki'], pace: 'gentle', avoid: [0, 1, 3] }
        ]
      }
    },

    /* Overnight transfers. leg: research leg id. min and yen: planning estimates unless the leg gives them. jr: JR East pass eligible (judgement). */
    transfers: {
      'narita>sawara': { leg: 'narita-sawara', mode: 'rail', min: 50, yen: 740, jr: true, firm: true, status: 'dated', note: 'Separate tickets, because you leave the station at Narita for lunch: JR Narita Airport to Narita ¥210, Narita to Sawara ¥530 (Yahoo! Transit, December 2026 fares, checked 6 Dec 2026).' },
      'sawara>soga': { leg: 'sawara-soga', mode: 'rail', min: 110, yen: 1040, jr: true, firm: true, status: 'dated', note: 'Local trains with a change at Chiba (Yahoo! Transit, December 2026 fares, checked 6 Dec 2026).' },
      'narita>choshi': { mode: 'rail', min: 100, yen: 1460, jr: true, firm: true, status: 'dated', note: 'Narita Airport to Sawara (about 45 to 55 min on the trains) then Sawara to Choshi (about 50 min), with the Kawatoyo lunch stop at JR Narita and the Sawara walk between. Separate tickets, because you leave the station at Narita and at Sawara: JR Narita Airport to Narita ¥210, Narita to Sawara ¥530, Sawara to Choshi ¥720 (Yahoo! Transit, December 2026 fares, checked 6 Dec 2026).' },
      'sawara>choshi': { leg: 'sawara-choshi', mode: 'rail', min: 50, yen: 720, jr: true, firm: true, status: 'dated', note: 'Local train fare (Yahoo! Transit, December 2026 fares, checked 6 Dec 2026).' },
      'sawara>mito': { leg: 'sawara-mito', mode: 'rail', min: 106, yen: 2000, jr: false, firm: true, status: 'dated', note: 'JR to Kashimajingu, then the Kashima Rinkai Railway to Mito, ¥2,000 in all (Yahoo! Transit, December 2026 fares, checked 6 Dec 2026). The 09:17 from Sawara reaches Mito 11:03.' },
      'mito>kiryu': { leg: 'mito-kiryu', mode: 'rail', min: 240, yen: 2090, jr: true, firm: true, status: 'dated', note: 'Local trains with a change at Oyama (Yahoo! Transit, December 2026 fares, checked 6 Dec 2026).' },
      'soga>takada': { leg: 'soga-takada', mode: 'shinkansen', min: 200, yen: 10310, jr: true, firm: true, status: 'dated', note: 'Fare ¥6,240 including the Echigo Tokimeki Railway, plus ¥4,070 for a reserved seat on the Hakutaka (Yahoo! Transit, December 2026 fares, checked 6 Dec 2026). Reserved seat prices can differ a little by season.' },
      'choshi>takada': { leg: 'choshi-takada', mode: 'shinkansen', min: 270, yen: 12880, jr: true, firm: true, note: 'One train fare ticket from Choshi to Joetsumyoko ¥6,930, reserved seats ¥5,650 for Shiosai 8 and Hakutaka 559, then ¥300 on the Echigo Tokimeki Railway to Takada (Yahoo! Transit, December 2026 fares, checked 6 Dec 2026). With the Karuizawa stop the seat tickets cost ¥2,080 more, shown on the Karuizawa stop line. Reserved seat prices can differ a little by season.' },
      'mito>takada': { leg: 'mito-takada', mode: 'shinkansen', min: 240, yen: 12670, jr: true, firm: true, status: 'dated', note: 'Fare ¥7,230 including the Echigo Tokimeki Railway, plus ¥5,440 for reserved seats on the limited express to Ueno and the Hakutaka (Yahoo! Transit, December 2026 fares, checked 6 Dec 2026). Reserved seat prices can differ a little by season.' },
      'kiryu>takada': { leg: 'kiryu-takada', mode: 'shinkansen', min: 180, yen: 7120, jr: true, firm: true, status: 'dated', note: 'Fare ¥4,150 including the Echigo Tokimeki Railway, plus ¥2,970 for a reserved seat on Hakutaka 559 (Yahoo! Transit, December 2026 fares, checked 6 Dec 2026). Reserved seat prices can differ a little by season.' },
      'soga>aizu': { leg: 'soga-aizu', mode: 'shinkansen', min: 240, yen: 10010, jr: true, firm: true, status: 'dated', note: 'Fare ¥5,940 plus ¥4,070 for a reserved seat on the Yamabiko to Koriyama (Yahoo! Transit, December 2026 fares, checked 6 Dec 2026). Reserved seat prices can differ a little by season.' },
      'choshi>aizu': { leg: 'choshi-aizu', mode: 'shinkansen', min: 330, yen: 12910, jr: true, firm: true, status: 'dated', note: 'Fare ¥7,260 plus ¥5,650 for reserved seats on Shiosai 8 and the Yamabiko (Yahoo! Transit, December 2026 fares, checked 6 Dec 2026). Reserved seat prices can differ a little by season.' },
      'mito>aizu': { mode: 'rail', min: 317, yen: 4180, jr: true, firm: true, status: 'dated', note: 'Local trains on the Suigun Line and the Ban-etsu West Line via Koriyama, 13:13 to 18:30 (Yahoo! Transit, December 2026 fares, checked 6 Dec 2026). The Shinkansen via Oyama is faster, 08:39 to 13:20 for ¥8,030.' },
      'kiryu>aizu': { mode: 'shinkansen', min: 231, yen: 8030, jr: true, firm: true, status: 'dated', note: 'Ryomo Line to Oyama, Yamabiko 207 to Koriyama, then the Ban-etsu West Line rapid, 09:29 to 13:20. Fare ¥5,060 plus ¥2,970 for a reserved seat (Yahoo! Transit, December 2026 fares, checked 6 Dec 2026). The Tobu Revaty Aizu route costs ¥6,550 and arrives 14:08.' },
      'aizu>takada': { leg: 'aizu-takada-tadami', mode: 'rail', min: 600, yen: 4830, jr: true, firm: true, status: 'dated', note: 'Local trains on the Tadami Line, Joetsu Line, Hokuhoku Line and Echigo Tokimeki Railway, ¥4,830 in all (Yahoo! Transit, December 2026 fares, checked 6 Dec 2026).' },
      'soga>aikawa': { leg: 'niigata-ryotsu-ferry', mode: 'ferry', min: 512, yen: 16080, legPlusYen: 12300, jr: false, firm: true, status: 'dated', note: 'Shinkansen to Niigata, port bus, Ryotsu car ferry, bus to Aikawa. Soga to Niigata ¥11,440 with a reserved seat on the Toki, leaving Soga 06:33 and reaching Niigata 09:51 (Yahoo! Transit, December 2026 fares, checked 6 Dec 2026). That makes the 12:35 car ferry, reaching Ryotsu 15:05 (May 2027 timetable). The time shown runs from the first train to Ryotsu. The bus on to Aikawa adds more, its times were not read. Port bus ¥260 and car ferry ¥3,520 as in the ferry leg. Ryotsu to Aikawa bus ¥860 (Sado City fare table, October 2025).' },
      'choshi>aikawa': { leg: 'niigata-ryotsu-ferry', mode: 'ferry', min: 542, yen: 17290, legPlusYen: 13510, jr: false, firm: true, status: 'dated', note: 'Shinkansen to Niigata, port bus, Ryotsu car ferry, bus to Aikawa. Choshi to Niigata ¥12,650 on local and rapid trains to Tokyo, then a reserved seat on the Toki, leaving Choshi 06:03 and reaching Niigata 10:41 (Yahoo! Transit, December 2026 fares, checked 6 Dec 2026). That makes the 12:35 car ferry, reaching Ryotsu 15:05 (May 2027 timetable). The time shown runs from the first train to Ryotsu. The bus on to Aikawa adds more, its times were not read. Shiosai 6 from Choshi 05:38 reaches Niigata 10:21 for ¥13,670 and makes the same ferry. Port bus ¥260 and car ferry ¥3,520 as in the ferry leg. Ryotsu to Aikawa bus ¥860 (Sado City fare table, October 2025).' },
      'mito>aikawa': { leg: 'niigata-ryotsu-ferry', mode: 'ferry', min: 520, yen: 18660, legPlusYen: 14880, jr: false, firm: true, status: 'dated', note: 'Shinkansen to Niigata, port bus, Ryotsu car ferry, bus to Aikawa. Mito to Niigata ¥14,020 with reserved seats on Tokiwa 56 and Toki 307, leaving Mito 06:25 and reaching Niigata 10:21 (Yahoo! Transit, December 2026 fares, checked 6 Dec 2026). That makes the 12:35 car ferry, reaching Ryotsu 15:05 (May 2027 timetable). The time shown runs from the first train to Ryotsu. The bus on to Aikawa adds more, its times were not read. Port bus ¥260 and car ferry ¥3,520 as in the ferry leg. Ryotsu to Aikawa bus ¥860 (Sado City fare table, October 2025).' },
      'kiryu>aikawa': { leg: 'niigata-ryotsu-ferry', mode: 'ferry', min: 414, yen: 13560, legPlusYen: 9780, jr: false, firm: true, status: 'dated', note: 'Shinkansen to Niigata, port bus, Ryotsu car ferry, bus to Aikawa. Kiryu to Niigata ¥8,920 with a reserved seat on Toki 307, leaving Kiryu 08:11 and reaching Niigata 10:21 (Yahoo! Transit, December 2026 fares, checked 6 Dec 2026). That makes the 12:35 car ferry, reaching Ryotsu 15:05 (May 2027 timetable). The time shown runs from the first train to Ryotsu. The bus on to Aikawa adds more, its times were not read. Port bus ¥260 and car ferry ¥3,520 as in the ferry leg. Ryotsu to Aikawa bus ¥860 (Sado City fare table, October 2025).' },
      'takada>ogi': { leg: 'naoetsu-ogi-ferry', mode: 'ferry', min: 215, yen: 3970, jr: false, firm: true },
      'ogi>aikawa': { leg: 'ogi-aikawa-bus', mode: 'bus', min: 120, yen: 1340, jr: false, firm: true, note: 'Ogi to Sawata ¥860, Sawata to Aikawa ¥480 (Sado City fare table for the October 2025 fare rise).' },
      'aikawa>ogi': { leg: 'aikawa-ogi-bus', mode: 'bus', min: 120, yen: 1340, jr: false, firm: true, status: 'dated', note: 'Aikawa to Sawata ¥480, Sawata to Ogi ¥860 (Sado City fare table for the October 2025 fare rise).' },
      'aikawa>niigata': { leg: 'aikawa-ryotsu-niigata', mode: 'ferry', min: 300, yen: 4640, jr: false, firm: true, note: 'Bus to Ryotsu ¥860 (Sado City fare table, October 2025), car ferry ¥3,520 and port bus ¥260.' },
      'ogi>niigata': { mode: 'ferry', min: 420, yen: 6390, jr: false, firm: true, status: 'dated', note: 'Kogane Maru 10:35 from Ogi to Naoetsu (¥3,760 2nd class, the January to March 2027 fare, the May fare is not posted yet), the Kubiki bus to Naoetsu Station (¥210, the fare posted for the trip from the station to the port), then local trains 14:18 to 17:35 for ¥2,420 (Yahoo! Transit, December 2026 fares, checked 6 Dec 2026).' },
      'niigata>sakata': { leg: 'niigata-murakami-sakata', mode: 'limited-express', min: 387, yen: 6560, jr: true, firm: true, note: 'One train fare ticket from Niigata to Sakata ¥3,190, which lets you leave the station at Murakami. Reserved seats ¥1,480 on Inaho 1 and ¥1,890 on Inaho 5 (Yahoo! Transit, December 2026 fares, checked 6 Dec 2026). Eki-net Toku-wari seats can be cheaper. Reserved seat prices can differ a little by season.' },
      'niigata>tsuruoka': { leg: 'niigata-tsuruoka', mode: 'limited-express', min: 114, yen: 4440, jr: true, firm: true, status: 'dated', note: 'Fare ¥2,750 plus ¥1,690 for a reserved seat on Inaho 3 (Yahoo! Transit, December 2026 fares, checked 6 Dec 2026). Reserved seat prices can differ a little by season.' },
      'sakata>akita': { leg: 'sakata-akita', mode: 'limited-express', min: 83, yen: 3980, jr: true, firm: true, note: 'Fare ¥2,090 plus ¥1,890 for a reserved seat on Inaho 1 (Yahoo! Transit, December 2026 fares, checked 6 Dec 2026). Reserved seat prices can differ a little by season.' },
      'tsuruoka>akita': { leg: 'tsuruoka-akita', mode: 'limited-express', min: 104, yen: 4110, jr: true, firm: true, status: 'dated', note: 'Fare ¥2,420 plus ¥1,690 for a reserved seat on Inaho 1 (Yahoo! Transit, December 2026 fares, checked 6 Dec 2026). Reserved seat prices can differ a little by season.' },
      'sakata>odate': { leg: 'sakata-odate', mode: 'limited-express', min: 216, yen: 7230, jr: true, firm: true, status: 'dated', note: 'Fare ¥3,850 plus ¥3,380 for reserved seats on Inaho 1 and Super Tsugaru 1 (Yahoo! Transit, December 2026 fares, checked 6 Dec 2026). Reserved seat prices can differ a little by season.' },
      'akita>odate': { leg: 'akita-odate-tsugaru', mode: 'limited-express', min: 86, yen: 3780, jr: true, firm: true, note: 'Fare ¥2,090 plus ¥1,690 for a reserved seat on Tsugaru 41 (Yahoo! Transit, December 2026 fares, checked 6 Dec 2026). Reserved seat prices can differ a little by season.' },
      'sakata>oga': { leg: 'sakata-oga', mode: 'limited-express', min: 165, yen: 4640, jr: true, firm: true, status: 'dated', note: 'Times from the JR East timetable. Fare ¥2,750 plus ¥1,890 for a reserved seat on Inaho 1 (Yahoo! Transit, December 2026 fares, checked 6 Dec 2026). Reserved seat prices can differ a little by season.' },
      'oga>odate': { leg: 'oga-odate', mode: 'limited-express', min: 182, yen: 4110, jr: true, firm: true, status: 'dated', note: 'Times from the JR East timetable. Fare ¥2,420 plus ¥1,690 for a reserved seat on Tsugaru 41 (Yahoo! Transit, December 2026 fares, checked 6 Dec 2026). Reserved seat prices can differ a little by season.' },
      'sakata>yurihonjo': { leg: 'sakata-yurihonjo', mode: 'limited-express', min: 50, yen: 2710, jr: true, firm: true, status: 'dated', note: 'Times from the JR East timetable. Fare ¥1,230 plus ¥1,480 for a reserved seat on Inaho 1 (Yahoo! Transit, December 2026 fares, checked 6 Dec 2026). Reserved seat prices can differ a little by season.' },
      'yurihonjo>odate': { leg: 'yurihonjo-odate', mode: 'limited-express', min: 143, yen: 4440, jr: true, firm: true, status: 'dated', note: 'Times from the JR East timetable. Fare ¥2,750 plus ¥1,690 for a reserved seat on Tsugaru 41 (Yahoo! Transit, December 2026 fares, checked 6 Dec 2026). Reserved seat prices can differ a little by season.' },
      'sakata>shinjo': { leg: 'sakata-shinjo', mode: 'rail', min: 69, yen: 1040, jr: true, firm: true, status: 'dated', note: 'Times from the JR East timetable. Local train fare (Yahoo! Transit, December 2026 fares, checked 6 Dec 2026).' },
      'shinjo>odate': { leg: 'shinjo-odate', mode: 'rail', min: 345, yen: 4620, jr: true, firm: true, status: 'dated', note: 'Times from the JR East timetable. Local trains only, one ticket (Yahoo! Transit, December 2026 fares, checked 6 Dec 2026).' },
      'odate>tsugaru': { leg: 'odate-tsugaru', mode: 'rail', min: 432, yen: 2190, jr: true, firm: true, status: 'dated', note: 'Includes the Hirosaki Maekawa walk. Times from the JR East timetable. Two tickets, because a ticket for under 100 km does not let you leave the station on the way: Odate to Hirosaki ¥810 plus ¥850 for a reserved seat on Tsugaru 41, then Hirosaki to Goshogawara ¥530 (Yahoo! Transit, December 2026 fares, checked 6 Dec 2026).' },
      'tsugaru>hachinohe': { leg: 'tsugaru-aomori-hachinohe', mode: 'rail', min: 393, yen: 3740, jr: false, firm: true, status: 'dated', note: 'Includes the Aomori stop. Goshogawara to Aomori ¥1,040 (JR), Aomori to Hachinohe ¥2,700 (Aoimori Railway, not JR) (Yahoo! Transit, December 2026 fares, checked 6 Dec 2026).' },
      'hachinohe>towada': { leg: 'hachinohe-towada', mode: 'bus', min: 63, yen: 1700, jr: false, firm: true, status: 'dated', note: 'Towada Kanko bus timetable (1 Oct 2026). Fare ¥1,700 from Hachinohe Station to Towada-shi Chuo (Towada Kanko fare table as at 1 Oct 2026, same on Yahoo! Transit).' },
      'towada>ichinoseki': { leg: 'towada-shichinohe-ichinoseki', mode: 'shinkansen', min: 306, yen: 10230, jr: true, firm: true, status: 'dated', note: 'Includes the Morioka lunch stop. Bus ¥880 (Towada Kanko). Train fare Shichinohe-Towada to Ichinoseki ¥4,180 (you may leave the station at Morioka on this ticket). Leaving the station for lunch means two seat tickets: Hayabusa 20 ¥2,970 and Yamabiko 64 ¥2,200, both reserved (Yahoo! Transit, December 2026 fares, checked 6 Dec 2026). Reserved seat prices can differ a little by season.' },
      'narita>hitachi': { mode: 'rail', min: 200, yen: 3340, jr: false, firm: true, status: 'dated', note: 'Narita Airport to Sawara (about 45 to 55 min on the trains) then Sawara to Hitachi (2 h 30 min on the Kashima line, Kashima Rinkai Railway and Joban line), with the Kawatoyo lunch and the Sawara walk between. Separate tickets, because you leave the station at Narita for lunch and at Sawara for the walk: JR Narita Airport to Narita ¥210, Narita to Sawara ¥530, Sawara to Hitachi ¥2,600 (Yahoo! Transit, December 2026 fares, checked 6 Dec 2026).' },
      'hitachi>takada': { leg: 'hitachi-takada', mode: 'shinkansen', min: 252, yen: 13220, jr: true, firm: true, status: 'dated', note: 'Time to Joetsumyoko from the JR East timetable. Fare ¥7,480 plus ¥5,440 for reserved seats on Hitachi 6 and Hakutaka 561, then ¥300 on the Echigo Tokimeki Railway to Takada (Yahoo! Transit, December 2026 fares, checked 6 Dec 2026). Reserved seat prices can differ a little by season.' },
      'akita>tsurunoyu': { leg: 'akita-tsurunoyu', mode: 'bus', min: 180, yen: 3850, jr: true, firm: true, status: 'dated', note: 'Komachi to Tazawako ¥3,250 with a reserved seat (Yahoo! Transit, December 2026 fares, checked 6 Dec 2026), then the Nyuto line bus ¥600 (Ugo Kotsu fare table). The inn car from Arupa Komakusa has no fare listed.' },
      'sakata>tsurunoyu': { mode: 'bus', min: 330, yen: 7270, jr: true, firm: true, status: 'dated', note: 'Inaho 1 and Komachi 20 to Tazawako, 10:34 to 13:10, ¥6,670 with reserved seats (Yahoo! Transit, December 2026 fares, checked 6 Dec 2026). Then the Nyuto line bus ¥600 (Ugo Kotsu fare table) and the inn car from Arupa Komakusa, which has no fare listed.' },
      'tsurunoyu>odate': { leg: 'tsurunoyu-odate', mode: 'limited-express', min: 330, yen: 5580, jr: true, firm: true, status: 'dated', note: 'Inn car to Arupa Komakusa, Nyuto line bus ¥600 (Ugo Kotsu fare table), then Komachi 9 to Akita and the 13:35 Ou Line local, reaching Odate 15:26, ¥4,980 with a reserved seat (Yahoo! Transit, December 2026 fares, checked 6 Dec 2026). The time shown counts from the 10:00 check-out.' },
      'tsurunoyu>hirosaki': { mode: 'limited-express', min: 375, yen: 6240, jr: true, firm: true, status: 'dated', note: 'Inn car to Arupa Komakusa, Nyuto line bus ¥600 (Ugo Kotsu fare table), then Komachi 9 to Akita and the 13:35 Ou Line local, reaching Hirosaki 16:11, ¥5,640 with a reserved seat (Yahoo! Transit, December 2026 fares, checked 6 Dec 2026). The time shown counts from the 10:00 check-out.' },
      'sakata>hirosaki': { mode: 'limited-express', min: 250, yen: 8000, jr: true, firm: true, status: 'dated', note: 'Inaho 1 and Super Tsugaru 1, 10:34 to 14:44. Fare ¥4,620 plus ¥3,380 for reserved seats (Yahoo! Transit, December 2026 fares, checked 6 Dec 2026). Reserved seat prices can differ a little by season.' },
      'akita>hirosaki': { mode: 'limited-express', min: 115, yen: 4440, jr: true, firm: true, status: 'dated', note: 'Super Tsugaru 1, 12:49 to 14:44. Fare ¥2,750 plus ¥1,690 for a reserved seat (Yahoo! Transit, December 2026 fares, checked 6 Dec 2026). Local trains cost ¥2,750 and take about 2 h 40 min. Reserved seat prices can differ a little by season.' },
      'odate>hirosaki': { leg: 'odate-hirosaki-rail', mode: 'rail', min: 44, yen: 810, jr: true, firm: true, note: 'Local train fare (Yahoo! Transit, December 2026 fares, checked 6 Dec 2026). The Tsugaru limited express is quicker and costs ¥850 more with a reserved seat.' },
      'hirosaki>owani': { leg: 'hirosaki-owani-konan', mode: 'rail', min: 40, yen: 440, jr: false, firm: true, status: 'dated', note: 'Konan Railway Owani Line from Chuo-Hirosaki (Yahoo! Transit, December 2026 fares, checked 6 Dec 2026).' },
      'owani>hachinohe': { leg: 'owani-hachinohe', mode: 'shinkansen', min: 150, yen: 4620, jr: true, firm: true, status: 'dated', note: 'Ou Line local to Shin-Aomori with a change at Hirosaki, then the Hayabusa. Fare ¥2,420 plus ¥2,200 for a reserved seat (Yahoo! Transit, December 2026 fares, checked 6 Dec 2026). Reserved seat prices can differ a little by season.' },
      'hirosaki>hachinohe': { leg: 'hirosaki-aomori-hachinohe', mode: 'rail', min: 240, yen: 3420, jr: true, firm: true, note: 'Includes the Aomori stop. Hirosaki to Aomori ¥720 (JR), Aomori to Hachinohe ¥2,700 (Aoimori Railway, not JR) (Yahoo! Transit, December 2026 fares, checked 6 Dec 2026).' },
      'hachinohe>osawa': { leg: 'hachinohe-osawa', mode: 'shuttle', min: 210, yen: 4720, jr: true, firm: true, status: 'dated', note: 'Hayabusa to Morioka and a local train to Hanamaki, ¥4,620 with a reserved seat (Yahoo! Transit, December 2026 fares, checked 6 Dec 2026). Then the hotel shuttle, ¥100 per ride from 1 Sep 2026.' },
      'osawa>ichinoseki': { leg: 'osawa-ichinoseki', mode: 'rail', min: 120, yen: 1140, jr: true, firm: true, status: 'dated', note: 'Hotel shuttle ¥100 per ride from 1 Sep 2026, then the local train from Hanamaki, ¥1,040 (Yahoo! Transit, December 2026 fares, checked 6 Dec 2026).' },
      'hachinohe>ichinoseki': { leg: 'hachinohe-morioka-ichinoseki', mode: 'shinkansen', min: 240, yen: 7920, jr: true, firm: true, note: 'Includes the Morioka lunch stop. One train fare ticket from Hachinohe to Ichinoseki ¥3,520, which lets you leave the station at Morioka. Leaving the station means two seat tickets: Hayabusa ¥2,200 and Yamabiko ¥2,200, both reserved (Yahoo! Transit, December 2026 fares, checked 6 Dec 2026). Reserved seat prices can differ a little by season.' },
      'ichinoseki>yaizu': { leg: 'ichinoseki-yaizu', mode: 'shinkansen', min: 330, yen: 18780, jr: false, firm: true, note: 'JR East section to Tokyo is pass eligible. The Tokaido Shinkansen is JR Central and is not. Fare ¥10,120 plus ¥8,660 for reserved seats on Hayabusa 108 and Kodama 825 (Yahoo! Transit, December 2026 fares, checked 6 Dec 2026). With Yamabiko and a Hikari instead: ¥18,360. Reserved seat prices can differ a little by season.' },
      'hachinohe>yaizu': { leg: 'hachinohe-yaizu', mode: 'shinkansen', min: 420, yen: 21230, jr: false, firm: true, status: 'dated', note: 'Fare ¥11,770 plus ¥9,460 for reserved seats on the Hayabusa and the Kodama (Yahoo! Transit, December 2026 fares, checked 6 Dec 2026). Reserved seat prices can differ a little by season.' },
      'yaizu>ito': { leg: 'yaizu-ito', mode: 'rail', min: 150, yen: 4290, jr: false, firm: true, note: 'Fare ¥2,000 plus ¥2,290 for a reserved Shinkansen seat from Shizuoka to Atami (Yahoo! Transit, December 2026 fares, checked 6 Dec 2026). The ticket lets you leave the station at Atami.' },
      'ito>tokyo': { leg: 'ito-tokyo', mode: 'limited-express', min: 120, yen: 4000, jr: false, firm: true, note: 'Fare ¥2,420 plus ¥1,580 for a reserved seat on the Odoriko (Yahoo! Transit, December 2026 fares, checked 6 Dec 2026). By Kodama from Atami: ¥4,620 with a reserved seat.' },
      'tokyo>narita': { leg: 'tokyo-narita-main', mode: 'rail', min: 80, yen: 1330, jr: false, firm: true }
    },
    transferNote: EST,

    budget: {
      fx: 120, fxDate: '1 Dec 2026', fxNote: 'Spot was ¥123.6 per S$1 on 1 Dec 2026 (Wise, via the compendium). ¥120 is a cautious planning base.', fxLow: 110, fxHigh: 125,
      flightSgd: 569.38, flightNote: 'Both ZIPAIR legs with checked bags. Actual paid.',
      insuranceSgd: 140, mealsPerDay: 5000, mealsLean: 4500, dinnerYen: 2500, localPerDay: 650,
      luggageYen: 7500, dataYen: 4000, washYen: 600, taxiYen: 4500, contingencyYen: 45000,
      ceilingSgd: 7000, floorSgd: 6000,
      pass5: 35000, pass10: 50000, passNote: 'JR EAST PASS 5-day ¥35,000 and 10-day ¥50,000 per the JR East notice cited in the compendium (Jan 2026). Recheck before buying.'
    },

    events: [
      { id: 'morning-cruise', place: 'tokyo-daikanyama-tsite', date: '2027-06-13', morning: true, near: ['tokyo'], title: 'Daikanyama Morning Cruise car meet', status: 'official-latest', note: 'Second Sunday of each month in the T-SITE car park. The June 2026 edition ran 7:00 to 9:00. The 2027 date is not out.', fix: 'Take the first trains from Ito, or sleep in Tokyo on Sat 12 Jun, which gives up the Hatoya night.' },
      { id: 'tenjin', place: 'tsuruoka-tenjin', date: '2027-05-25', near: ['tsuruoka', 'sakata'], title: 'Tsuruoka Tenjin (Bakemono) festival', status: 'dated', note: 'The city says it is every 25 May. 2027 programme due around April 2027. 2026 main parade was at 14:00.', fix: 'Choose the 3-night Aikawa Sado option or start Sado later, and base in Sakata or Tsuruoka by 25 May.' },
      { id: 'chagu', place: 'morioka-chagu-chagu', date: '2027-06-12', near: ['morioka', 'ichinoseki', 'osawa'], title: 'Chagu Chagu Umakko horse procession', status: 'dated', note: 'Sat 12 June 2027 per a Takizawa City listing. That is the Yaizu to Hatoya day in the draft.', fix: 'Seeing it costs Hatoya or a Tokyo day. Explicit opt-in only.' },
      { id: 'tatehana', place: 'hachinohe-tatehana', weekday: 0, morning: true, near: ['hachinohe'], title: 'Tatehana Wharf Sunday Morning Market', status: 'official-latest', note: 'Sundays, sunrise to about 8:30, March to December (2026 season).', fix: 'Sleep in Hachinohe on a Saturday night. Stage 6 draft or Three Ichinoseki nights do this.' }
    ],

    /* Places named in each option's gain and give-up bullets, in bullet order. Used for photos and links. */
    refs: {
      's1.choshi2': { g: [['sawara-ono-canal', 'sawara-ino-museum', 'sawara-station'], ['choshi-dentetsu', 'choshi-tokawa'], ['choshi-inubosaki', 'choshi-byobugaura'], ['choshi-yamasa'], ['takayama-inari', 'goshogawara-tachineputa'], ['choshi-sunrise']], l: [['chiba-central-library', 'chiba-bunka-kaikan'], ['chiba-monorail'], ['soga-dormy'], ['sawara-routeinn']] },
      's1.west': { g: [['chiba-central-library', 'chiba-bunka-kaikan'], ['chiba-monorail'], ['sakura-city-hall', 'sakura-museum'], ['kemigawa-wireless'], ['soga-dormy']], l: [['choshi-tokawa', 'choshi-dentetsu'], ['oarai-isosaki']] },
      's1.east': { g: [['choshi-dentetsu', 'choshi-tokawa'], ['choshi-inubosaki', 'choshi-byobugaura'], ['choshi-yamasa']], l: [['chiba-central-library', 'chiba-bunka-kaikan'], ['soga-dormy'], ['chiba-monorail']] },
      's1.north': { g: [['mito-art-tower'], ['nakaminato-market'], ['oarai-isosaki']], l: [['chiba-central-library', 'chiba-monorail'], ['soga-dormy'], []] },
      's1.kiryu': { g: [['kiryu-sawtooth'], ['ashio-mine'], ['kiryu-watarase-railway']], l: [[], ['soga-dormy'], []] },
      's1.hitachi': { g: [['hitachi-station'], ['hitachi-nikko-kinenkan'], ['hitachi-toyoko']], l: [['choshi-dentetsu', 'choshi-tokawa'], ['choshi-inubosaki', 'choshi-byobugaura'], ['choshi-yamasa']] },
      's2.kzstop': { g: [['karuizawa-st-paul'], ['karuizawa-shaw-chapel', 'karuizawa-kumoba'], ['karuizawa-station'], ['takada-gangi', 'takada-sekaikan'], ['naoetsu-d51']], l: [[], ['aizu-nanokamachi', 'tadami-bridge1']] },
      's2.direct': { g: [['takada-gangi', 'takada-imai-dye', 'takada-sekaikan'], ['naoetsu-d51'], ['sado-ogi-port']], l: [['karuizawa-st-paul', 'karuizawa-shaw-chapel', 'karuizawa-kumoba'], ['aizu-nanokamachi', 'tadami-bridge1']] },
      's2.aizu': { g: [['aizu-nanokamachi', 'aizu-sazaedo'], ['tadami-bridge1'], ['sado-ogi-port']], l: [[], ['takada-gangi']] },
      's2.niigatadirect': { g: [[], ['sado-ryotsu-port', 'niigata-port-terminal']], l: [['takada-gangi', 'naoetsu-port'], ['sado-ogi-port']] },
      's3.split5': { g: [['sado-shukunegi', 'sado-tarai-shukunegi'], ['sado-shukunegi'], ['sado-kitazawa'], ['sado-senkaku']], l: [['sado-ryotsu-port']] },
      's3.split4': { g: [[]], l: [['ogi-harbour-walk'], []] },
      's3.split6': { g: [[], ['sado-senkaku', 'sado-sawata-beach']], l: [[]] },
      's3.aikawa3': { g: [['aikawa-hotel-casa-orito'], ['sado-ryotsu-port']], l: [['sado-ogi-port', 'sado-tarai-rikiya', 'naoetsu-port'], []] },
      's3.aikawa4': { g: [['sado-ryotsu-port'], []], l: [['sado-ogi-port']] },
      's3.reverse5': { g: [['sado-ryotsu-port', 'sado-ogi-port'], ['sado-shukunegi']], l: [['naoetsu-port']] },
      's4.rec': { g: [['niigata-honcho', 'niigata-ninjo-yokocho', 'niigata-furumachi', 'niigata-bandai-bridge'], ['murakami-kikkawa'], ['sakata-sankyo', 'sakata-domon'], ['tsuruoka-tact', 'tsuruoka-suiden'], ['akita-art-museum']], l: [['kakunodate'], []] },
      's4.ricetowns': { g: [['niigata-niitsu-railway', 'niigata-sekiyu'], ['niigata-honcho']], l: [['akita-art-museum', 'akita-market'], ['akita-tabino']] },
      's4.tsuruoka': { g: [['tsuruoka-tact', 'tsuruoka-suiden'], ['tsuruoka-haguro'], ['kakunodate']], l: [['niigata-juraku-stay'], ['sakata-sankyo']] },
      's4.akitabase': { g: [['kakunodate'], ['akita-market', 'tsuchizaki-selion']], l: [['tsuruoka-tact', 'tsuruoka-suiden']] },
      's4.oga': { g: [[], ['oga-namahage-kan'], ['oga-hotel-kinoshita'], ['oga-nyudozaki-lighthouse']], l: [['akita-art-museum'], ['akita-market', 'tsuchizaki-selion']] },
      's4.yurihonjo': { g: [['yurihonjo-yuri-kogen-railway'], ['yurihonjo-yashima-museum'], ['yurihonjo-hotel-iris']], l: [['akita-art-museum'], ['akita-tabino']] },
      's4.shinjo': { g: [[], ['shinjo-yumeria'], []], l: [['akita-art-museum'], ['akita-tabino'], []] },
      's5.tsurunoyu': { g: [['tsurunoyu'], []], l: [[], []] },
      's5.owani': { g: [['owani-onsen'], ['hirosaki-owani-line']], l: [[]] },
      's5.osawa': { g: [['osawa-onsen']], l: [[]] },
      's6.rec': { g: [['odate-railbike', 'kosaka-mine-office', 'kosaka-korakukan', 'kosaka-rail-park'], ['akita-inu-no-sato', 'odate-jukai-dome'], ['hirosaki-city-hall', 'hirosaki-civic-hall'], ['takayama-inari', 'goshogawara-tachineputa'], ['hachinohe-tatehana', 'hachinohe-kabushima'], ['hachinohe-hacchi', 'hachinohe-art-museum'], ['morioka-azumaya-honten'], ['geibikei']], l: [['tsugaru-railway', 'kizukuri-station'], ['hiraizumi-chusonji', 'yamadera']] },
      's6.ichi3': { g: [['hiraizumi-chusonji', 'yamadera'], ['hachinohe-tatehana'], ['morioka-azumaya-ekimae']], l: [['hachinohe-hacchi', 'hachinohe-art-museum']] },
      's6.tsugaru': { g: [['kuroishi-komise', 'hirosaki-owani-line'], ['takayama-inari', 'goshogawara-tachineputa'], ['hachinohe-tatehana']], l: [['akita-inu-no-sato'], ['odate-jukai-dome']] },
      's6.skipodate': { g: [[], ['kuroishi-komise', 'tsugaru-railway'], []], l: [['kosaka-mine-office', 'kosaka-rail-park', 'kosaka-korakukan'], ['odate-railbike'], ['akita-inu-no-sato']] },
      's6.gosho': { g: [['takayama-inari'], ['tsugaru-railway', 'tsugaru-shayokan'], ['goshogawara-tachineputa'], ['tsugaru-hotel-sunroute']], l: [[], ['hirosaki-hotel-smile']] },
      's6.towada': { g: [['towada-art-center'], ['towada-oirase-keiryukan']], l: [['hachinohe-hacchi', 'hachinohe-art-museum', 'hachinohe-marient'], []] },
      's7.rec': { g: [['ogawa-port', 'yaizu-nagisa'], ['fujieda-rairaitei'], ['ito-hatoya'], []], l: [[], ['morioka-chagu-chagu']] },
      's7.tokyo5': { g: [[], ['hachinohe-tatehana']], l: [['hachinohe-hacchi', 'hachinohe-art-museum']] },
      's7.shortyaizu': { g: [[]], l: [['ogawa-port', 'yaizu-port'], ['yaizu-nagisa']] }
    },

    stopovers: {
      karuizawa: { title: 'Karuizawa stop', places: ['karuizawa-station', 'karuizawa-st-paul', 'karuizawa-shaw-chapel', 'karuizawa-kumoba'], extraMin: 210, extraYen: 2080, lockerYen: 500,
        note: 'Most Hakutaka trains stop at Karuizawa, about 1 h 04 min from Tokyo, then about 45 min on to Joetsumyoko (third-party guide, Oct 2026). Put the bag in a north exit locker (¥300 small, ¥500 large). Walk or bus to Kyu-Karuizawa for St Paul\'s and the Shaw chapel, then back past Kumoba Pond. About 3.5 h on the ground, arriving in Takada mid to late afternoon (judgement).',
        ticket: 'Buy two seat tickets: Tokyo to Karuizawa ¥3,180, then Karuizawa to Joetsumyoko ¥2,970. That is ¥2,080 more than one seat ticket for ¥4,070 (Yahoo! Transit, December 2026 fares). The train fare ticket is for over 100 km, so it lets you leave the station at Karuizawa.', costNote: 'Split seat tickets from Tokyo, ¥2,080 more than one (Yahoo! Transit, December 2026 fares). Large locker ¥500.', status: 'judgement' }
    },

    /* Holidays and school breaks. Shown as Holiday watch notes on the day cards and in a panel on the Days page. */
    calendar: [
      { id: 'jp-none', panelOnly: true, level: 'ok', when: '18 May to 17 Jun', title: 'No Japanese public holidays on your trip', body: 'Japan has no national holiday between 6 May and 18 July 2027. Golden Week (29 Apr, then 3 to 5 May) ends 13 days before you land. The next one is Marine Day, Mon 19 Jul.', status: 'pub2027', sources: ['src-cao-holidays-2027', 'src-ntv-holidays-2027'] },
      { id: 'jp-school', panelOnly: true, level: 'info', when: 'Whole trip', title: 'Japanese schools are in term', body: 'Japanese summer holidays start in late July, so there are no school holiday crowds. May and June is school trip season, so expect student groups at famous sights and museums on weekdays.', status: J },
      { id: 'sg-haji', from: '2027-05-18', to: '2027-05-18', level: 'info', when: 'Mon 17 May (night you fly)', title: 'Singapore long weekend ends as you fly', body: 'Hari Raya Haji is Mon 17 May, so Sat 15 to Mon 17 May is a Singapore long weekend. Your 00:45 flight leaves the night it ends. Changi may be busy with people coming home (judgement). Flights are paid, so this only affects queues.', status: 'pub2027', sources: ['src-mom-ph-2027'] },
      { id: 'sg-vesak', from: '2027-05-20', to: '2027-05-20', level: 'info', when: 'Thu 20 May', title: 'Vesak Day in Singapore', body: 'Singapore public holiday. With Hari Raya Haji on Mon 17 May, taking 3 days off gives a 9-day break from 15 to 23 May, so a few more Singapore travellers in Japan this week (judgement). Little effect on your route.', short: 'Vesak Day in Singapore.', status: 'pub2027', sources: ['src-mom-ph-2027'] },
      { id: 'sg-school', from: '2027-05-29', to: '2027-06-27', level: 'warn', when: 'Sat 29 May to Sun 27 Jun', title: 'Singapore school holidays start', body: 'MOE primary and secondary schools break from Sat 29 May to Sun 27 Jun, covering the rest of your trip. Expect more Singapore families in Tokyo and at well-known sights (judgement). Book the Tokyo nights early. Your return flight is already paid.', short: 'Singapore school holidays (29 May to 27 Jun).', fullAt: 'tokyo', status: 'pub2027', sources: ['src-moe-terms-2027'] },
      { id: 'duanwu', from: '2027-06-09', to: '2027-06-09', level: 'info', when: 'Wed 9 Jun', title: 'Dragon Boat Festival in China and Taiwan', body: 'A one-day holiday in mainland China (State Council notice) and in Taiwan (third-party summary, unverified). One midweek day only, so expect at most a small rise in visitors (judgement).', status: 'pub2027', sources: ['src-cn-holidays-2027', 'src-tw-holidays-2027'] },
      { id: 'sat', weekday: 6, level: 'info', when: 'Every Saturday', title: 'Saturday night', body: 'Japanese domestic travel peaks on Saturday night. Room rates are often higher and onsen inns and popular sights are busier on Saturday and Sunday (judgement).', short: 'Saturday: busiest night for Japanese travellers.', fullOn: ['2027-05-22'], status: J }
    ],

    design: [
      { title: 'Comparison tables (Nielsen Norman Group)', url: 'https://www.nngroup.com/articles/comparison-tables/', applied: 'Every stage has a compare table with the same rows in the same order: gains, losses, best if, nights, cost, extra time, hotel moves, weakest link, later effects. The first column sticks while the table scrolls sideways on a phone. The recommended column is marked in words, not only colour.' },
      { title: 'Details pattern (GOV.UK Design System)', url: 'https://design-system.service.gov.uk/components/details/', applied: 'Research depth sits one tap away. Option sheets open with the verdict and tradeoffs first. Sources, legs and notes sit inside summary rows that open in place.' },
      { title: 'Target size, enhanced (W3C WCAG 2.2, 2.5.5)', url: 'https://www.w3.org/WAI/WCAG22/Understanding/target-size-enhanced.html', applied: 'All buttons, tabs and toggles are at least 44 by 44 CSS pixels. Focus is always visible. Status uses words and colour together.' },
      { title: 'Google Maps URLs', url: 'https://developers.google.com/maps/documentation/urls/get-started', applied: 'Venue links use the search action with the full Japanese name and address. Piers and trailheads use coordinates. Area links are labelled as areas.' }
    ]
  };
})();
