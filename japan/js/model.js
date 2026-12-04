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
      choshi: { name: 'Choshi', ja: '銚子', region: 'chiba', stay: { name: 'Choshi station hotel (not chosen)', washer: 'unknown', rateYen: 9000, rateStatus: J, rateNote: 'Compendium rough figure. No hotel checked yet.' } },
      mito: { name: 'Mito', ja: '水戸', region: 'chiba', stay: { place: 'mito-toyoko', name: 'Toyoko Inn Mito Ekiminami-guchi', room: 'Single', washer: 'coin', rateYen: 8500, rateStatus: J, rateNote: 'Estimate. Toyoko member rate not checked.' } },
      kiryu: { name: 'Kiryu', ja: '桐生', region: 'chiba', stay: { place: 'kiryu-toyoko', name: 'Toyoko Inn Kiryu Ekiminami-guchi', room: 'Single', washer: 'coin', rateYen: 8190, rateStatus: 'dated', rateNote: 'Research quote, 4 Dec 2026.' } },
      aizu: { name: 'Aizuwakamatsu', ja: '会津若松', region: 'niigata', stay: { place: 'aizu-toyoko', name: 'Toyoko Inn Aizuwakamatsu Ekimae', room: 'Single', washer: 'coin', rateYen: 8000, rateStatus: J, rateNote: 'Estimate.' } },
      takada: { name: 'Takada / Naoetsu', ja: '高田', region: 'niigata', stay: { name: 'Hotel Century Ikaya or Hotel Heimart (leads)', room: 'Single', washer: 'unknown', rateYen: 8500, rateStatus: 'dated', rateNote: 'Compendium reference rate. Hotels not rechecked.' } },
      ogi: { name: 'Ogi, Sado', ja: '小木', region: 'sado', stay: { place: 'ogi-koicha', name: 'Itoshigena Oyado Koicha', room: 'Solo room (check toilet)', washer: 'unknown', rateYen: 5500, rateStatus: 'unverified', rateNote: 'Cash rate from research. Toilet type not confirmed. Kamome-so half board is the backup, about ¥13,000.' } },
      aikawa: { name: 'Aikawa, Sado', ja: '相川', region: 'sado', flexible: true, stay: { place: 'sado-mancho', name: 'Hotel Mancho', room: 'Solo plan with private bath and toilet', washer: 'coin', washNote: 'Shared laundry corner reported. Not verified.', rateYen: 7150, rateStatus: 'unverified', rateNote: 'Research figure. The compendium says about ¥12,500. Check the solo plan.' } },
      ryotsu: { name: 'Ryotsu, Sado', ja: '両津', region: 'sado', stay: { name: 'No Ryotsu hotel researched yet', washer: 'unknown', rateYen: null } },
      niigata: { name: 'Niigata', ja: '新潟', region: 'niigata', flexible: true, stay: { place: 'niigata-juraku-stay', name: 'Juraku Stay Niigata', room: 'Comfort Double (コンフォートダブル)', washer: 'inroom', washNote: 'In-room washer, free shared dryers', rateYen: 10500, rateStatus: 'dated', rateNote: 'Compendium reference rate.' } },
      murakami: { name: 'Murakami', ja: '村上', region: 'niigata', stay: { name: 'Not an overnight in any option', washer: 'unknown', rateYen: null } },
      sakata: { name: 'Sakata', ja: '酒田', region: 'niigata', flexible: true, stay: { place: 'sakata-tabino', name: 'Tabino Hotel lit Sakata', room: 'Double with kitchen and washer (opens 25 Feb 2027)', washer: 'inroom', washNote: 'Washer room category. New hotel, contingent until it opens.', rateYen: 10500, rateStatus: 'dated', rateNote: 'Compendium reference rate.' } },
      tsuruoka: { name: 'Tsuruoka', ja: '鶴岡', region: 'niigata', stay: { name: 'No Tsuruoka hotel researched yet', washer: 'unknown', rateYen: 9000, rateStatus: J, rateNote: 'Estimate.' } },
      akita: { name: 'Akita', ja: '秋田', region: 'north', stay: { place: 'akita-tabino', name: 'Tabino Hotel lit Akita Ekimae', room: 'Double with washer (ダブルルーム 洗濯機付)', washer: 'inroom', washNote: 'Opens March 2027. Contingent.', rateYen: 11500, rateStatus: 'dated', rateNote: 'Compendium reference rate.' } },
      tsurunoyu: { name: 'Tsurunoyu', ja: '鶴の湯', region: 'north', ryokan: true, stay: { place: 'tsurunoyu', name: 'Tsurunoyu Onsen', room: 'Confirmed solo room, shared toilet', washer: 'none', halfBoard: true, toilet: 'shared', rateYen: 13570, rateStatus: 'official-latest', rateNote: 'Research quote. Shared toilet flagged.' } },
      odate: { name: 'Odate', ja: '大館', region: 'north', stay: { name: 'Hotel Route-Inn Odate Eki Minami (lead)', room: 'Single', washer: 'coin', rateYen: 8500, rateStatus: 'dated', rateNote: 'Compendium reference rate.' } },
      hirosaki: { name: 'Hirosaki', ja: '弘前', region: 'north', flexible: true, stay: { place: 'hirosaki-dormy', name: 'Dormy Inn Hirosaki', room: 'Single', washer: 'coin', washNote: 'Shared laundry, free washers per compendium', rateYen: 10500, rateStatus: 'dated', rateNote: 'Research and compendium agree.' } },
      owani: { name: 'Owani Onsen', ja: '大鰐温泉', region: 'north', ryokan: true, stay: { place: 'owani-onsen', name: 'Owani Onsen ryokan candidate', room: 'Not confirmed', washer: 'none', halfBoard: true, rateYen: 17000, rateStatus: 'unverified', rateNote: 'Research figure. Solo room and toilet unverified.' } },
      hachinohe: { name: 'Hachinohe', ja: '八戸', region: 'north', flexible: true, stay: { place: 'hachinohe-daiwa', name: 'Daiwa Roynet Hotel Hachinohe', room: 'Single', washer: 'coin', washNote: 'Coin laundry on 6F (verified). The washer-dryer claim is not verified.', rateYen: 9500, rateStatus: 'official-latest', rateNote: 'Research figure.' } },
      osawa: { name: 'Osawa Onsen', ja: '大沢温泉', region: 'iwate', ryokan: true, stay: { place: 'osawa-onsen', name: 'Osawa Onsen Sansuikaku', room: 'Not confirmed', washer: 'none', halfBoard: true, rateYen: null, rateNote: 'No solo rate found yet.' } },
      morioka: { name: 'Morioka', ja: '盛岡', region: 'iwate', stay: { name: 'Not an overnight in any option', washer: 'unknown', rateYen: null } },
      ichinoseki: { name: 'Ichinoseki', ja: '一ノ関', region: 'iwate', flexible: true, stay: { place: 'ichinoseki-toyoko', name: 'Toyoko Inn Ichinoseki Ekimae', room: 'Single', washer: 'coin', washNote: '24 h coin laundry, ¥200 wash, ¥100 per 30 min dry', rateYen: 7800, rateStatus: 'unverified', rateNote: 'Research figure. Check the Toyoko member rate.' } },
      yaizu: { name: 'Yaizu', ja: '焼津', region: 'shizuoka', stay: { name: 'Kuretake Inn Yaizu Ekimae (lead)', room: 'Single', washer: 'coin', rateYen: 8200, rateStatus: 'dated', rateNote: 'Compendium reference rate.' } },
      ito: { name: 'Ito, original Hatoya', ja: '伊東', region: 'shizuoka', stay: { place: 'ito-hatoya', name: 'Hatoya Hotel (original, not Sun Hatoya)', room: 'Solo half-board plan, room bath with onsen water', washer: 'none', halfBoard: true, rateYen: 19800, rateStatus: 'official-latest', rateNote: 'Official solo plan showed ¥19,800 on a Friday and Saturday in Jan 2027.' } },
      tokyo: { name: 'Tokyo', ja: '東京', region: 'tokyo', flexible: true, stay: { place: 'tokyo-tokyustay-monzen', name: 'Tokyu Stay Monzen-nakacho', room: 'Room with in-room washer-dryer', washer: 'inroom', rateYen: 18000, rateStatus: 'dated', rateNote: 'Compendium reference rate incl. tax. A non-washer hotel is about ¥15,000.' } }
    },

    /* Stages. blocks: [block, nights]. balance: suggested night moves when the option changes the total. */
    stages: [
      {
        id: 's1', n: 1, title: 'Chiba opening', ja: '千葉', romaji: 'Chiba', region: 'chiba',
        intro: 'Land at Narita, sleep in Sawara, then pick a direction for two more Kanto nights.',
        options: [
          { id: 'west', label: 'West Chiba', ja: '西千葉', rec: true, blocks: [['sawara', 1], ['soga', 2]], photo: 'chiba-central-library',
            verdict: 'Concrete civic buildings, the hanging monorail and an early in-room wash. The easiest start for the Shinkansen north.',
            gains: ['Sachio Otaka\'s Chiba Prefectural Central Library and Culture Hall', 'Chiba Urban Monorail, a suspended line over the streets', 'Sakura City Hall and museum on the way from Sawara', 'Former Kemigawa Wireless Station from public ground', 'Dormy Inn Soga room with an in-room washer-dryer, wash 1'],
            loses: ['Tokawa fishing lanes and Choshi Dentetsu', 'A return visit to Oarai'],
            bestIf: 'you want architecture and a clean-clothes reset before Sado.',
            cost: 'Baseline', time: 'Baseline. Soga to Tokyo Station is under an hour.', moves: 2,
            weak: 'Nothing fragile. Kemigawa Wireless Station is an exterior view only.',
            later: 'Shortest run to the Hokuriku Shinkansen for Takada. Wash 1 lands on day 3.' },
          { id: 'east', label: 'East to Choshi', ja: '銚子', blocks: [['sawara', 1], ['choshi', 2]], photo: 'choshi-tokawa',
            verdict: 'A working harbour, a tiny old railway and cliff walks. Farther from the Shinkansen.',
            gains: ['Choshi Dentetsu ride to Tokawa\'s fishing lanes', 'Inubosaki lighthouse and Byobugaura cliffs', 'Yamasa soy sauce factory tour (closed Sundays)'],
            loses: ['Otaka\'s concrete library and culture hall', 'The Soga in-room washer, so wash 1 becomes coin laundry or waits', 'The suspended monorail'],
            bestIf: 'you want sea air and an old local line more than buildings.',
            cost: 'Rooms similar. About ¥2,500 more rail to Takada (estimate).', time: 'About 1 h more to Takada', moves: 2,
            weak: 'Choshi Port Tower is closed. Higeta factory tours are suspended. Check 2027 Choshi Dentetsu times.',
            later: 'Longer day to Takada. No hotel chosen yet, so the first wash is unplanned until you pick one.' },
          { id: 'north', label: 'North to Mito', ja: '水戸', blocks: [['sawara', 1], ['mito', 2]], photo: 'mito-art-tower',
            verdict: 'Art Tower Mito, Nakaminato fish market and a look back at Oarai.',
            gains: ['Art Tower Mito by Arata Isozaki', 'Nakaminato fish market', 'Oarai Isosaki sea torii, to compare with your memory of Oarai'],
            loses: ['Chiba civic architecture and the monorail', 'The Soga washer', 'Something new, since you have been to Oarai'],
            bestIf: 'you want to compare Oarai now with your last visit.',
            cost: 'About ¥1,500 more rail (estimate). Toyoko member rate may help.', time: 'Sawara to Mito is a slow two-line trip', moves: 2,
            weak: 'Art Tower Mito is closed on Mondays. Sawara to Mito connections are thin.',
            later: 'Mito also links north to Aizu if you pick the Aizu gateway.' },
          { id: 'kiryu', label: 'Kiryu detour test', ja: '桐生', conditional: true, blocks: [['sawara', 1], ['mito', 1], ['kiryu', 2]], photo: 'ashio-mine',
            verdict: 'Textile sawtooth sheds and the Ashio copper mine. Only coherent if the Watarase trains suit your dates.',
            gains: ['Kiryu sawtooth-roof weaving sheds', 'Ashio Copper Mine tour by mine cart', 'Watarase Keikoku line through the valley'],
            loses: ['A gentle start, since this is three hotels in four nights', 'The Soga washer', 'One night in a later stage'],
            bestIf: 'industrial heritage matters more to you than an easy first week.',
            cost: 'One extra hotel move. Rail similar.', time: 'Mito to Kiryu is half a day', moves: 3, balance: [['niigata', -1]],
            weak: 'The Watarase Keikoku Torokko runs mostly on weekends. Your Kiryu days fall on weekdays in this draft. Regular trains run, check 2027 times.',
            later: 'Adds a night. The planner suggests taking it from Niigata.' }
        ]
      },
      {
        id: 's2', n: 2, title: 'Mainland gateway', ja: '上越', romaji: 'Joetsu', region: 'niigata',
        intro: 'How you reach the Sado ferry. The port you choose here must match the Sado entry.',
        options: [
          { id: 'direct', label: 'Direct to Takada', ja: '高田', rec: true, port: 'naoetsu', blocks: [['takada', 1]], photo: 'takada-sekaikan',
            verdict: 'One night in Takada\'s covered arcades, then the 14:00 Kogane Maru from Naoetsu to Ogi.',
            gains: ['Takada gangi arcades and the Sekaikan cinema', 'Naoetsu D51 rail park on the leaving morning', 'Arrive on Sado at Ogi by sea'],
            loses: ['Aizu old streets and the Tadami Line'],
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
            weak: 'Akita to Odate the next morning arrives after the 10:00 Kosaka bus, so the railbike day moves to Wednesday.',
            later: 'Odate\'s full day is a Wednesday, when Kosaka Rail Park is closed.' },
          { id: 'ricetowns', label: 'More Niigata, skip Akita', ja: '新潟・酒田', blocks: [['niigata', 3], ['sakata', 2]], photo: 'niigata-ninjo-yokocho',
            verdict: 'Three Niigata nights for rice towns and Niitsu rail heritage. Akita City is skipped.',
            gains: ['Niitsu Railway Museum and oil field day', 'More Niigata rice and market meals'], loses: ['Akita museum and market', 'The Akita in-room washer'],
            bestIf: 'Niigata food matters more than Akita buildings.',
            cost: 'About the same', time: 'Sakata to Odate is about 3.5 h', moves: 2,
            weak: 'Sakata to Odate is a long ride with a change.',
            later: 'The wash after Niigata moves to Hirosaki coin laundry.' },
          { id: 'tsuruoka', label: 'Tsuruoka emphasis', ja: '鶴岡', blocks: [['niigata', 1], ['tsuruoka', 2], ['akita', 2]], photo: 'tsuruoka-tact',
            verdict: 'Base in Tsuruoka for TACT, Suiden Terrasse and Haguro. Two Akita nights.',
            gains: ['Tsuruoka architecture on foot', 'Mount Haguro steps', 'Two Akita nights with Kakunodate'], loses: ['A Niigata night and wash 2', 'Sakata warehouses as a base'],
            bestIf: 'Tsuruoka\'s buildings are the reason you come north.',
            cost: 'Similar', time: 'Similar', moves: 3,
            weak: 'No Tsuruoka hotel researched yet.',
            later: 'Odate starts on a Wednesday, so the Kosaka day can be Thursday.' },
          { id: 'akitabase', label: 'Akita base', ja: '秋田', blocks: [['niigata', 2], ['sakata', 1], ['akita', 2]], photo: 'akita-market',
            verdict: 'One Sakata night, two in Akita. Moves Odate\'s full day to Thursday so Kosaka Rail Park is open.',
            gains: ['Kosaka Rail Park on an open day', 'Akita port and Tsuchizaki without hurry'], loses: ['The Tsuruoka day from Sakata'],
            bestIf: 'you want the full railbike and Kosaka day.',
            cost: 'About ¥1,000 more for the Akita room', time: 'Same', moves: 3,
            weak: 'Sakata becomes a one-night stop.',
            later: 'Odate check-in moves to Wed 2 Jun, full day Thu 3 Jun.' }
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
          { id: 'rec', label: 'Odate, Hirosaki, Hachinohe, Ichinoseki', ja: '大館・弘前・八戸・一ノ関', rec: true, blocks: [['odate', 2], ['hirosaki', 2], ['hachinohe', 2], ['ichinoseki', 2]], photo: 'kosaka-mine-office',
            verdict: 'Two nights each. Railbike and Kosaka, Takayama Inari on a weekday, Tatehana on Sunday, Geibikei on Tuesday.',
            gains: ['Railbike and the Kosaka mine buildings', 'Akita dogs in Odate', 'Takayama Inari plus the Tachineputa museum', 'Tatehana Sunday market and Kabushima', 'Morioka wanko soba on the way to Ichinoseki', 'Geibikei boat'],
            loses: ['A small-rail day in Tsugaru', 'Hiraizumi or Yamadera'],
            bestIf: 'you want every strong preference in one pass.',
            cost: 'Baseline', time: 'Baseline', moves: 4,
            weak: 'The Takayama Inari bus pattern (09:45 out, 16:07 back) with a 3.3 km walk each way.',
            later: 'Tatehana falls on Sun 6 Jun only if Hachinohe check-in stays on Sat 5 Jun.' },
          { id: 'tsugaru', label: 'More Tsugaru', ja: '津軽', blocks: [['odate', 1], ['hirosaki', 3], ['hachinohe', 2], ['ichinoseki', 2]], photo: 'kosaka-korakukan',
            verdict: 'One Odate night, three in Hirosaki for Kuroishi and the Tsugaru Railway too.',
            gains: ['Kuroishi Komise and the Owani Line', 'Tsugaru Railway and Kizukuri station'], loses: ['A full Kosaka day. The railbike has to fit the arrival day.'],
            bestIf: 'small railways and old shop streets beat the mining town.', cost: 'Similar', time: 'Similar', moves: 4,
            weak: 'The railbike on arrival day does not work from Akita by the morning train.', later: 'Same dates after Hirosaki.' },
          { id: 'ichi3', label: 'Three Ichinoseki nights', ja: '一ノ関', blocks: [['odate', 2], ['hirosaki', 2], ['hachinohe', 1], ['ichinoseki', 3]], photo: 'odate-jukai-dome',
            verdict: 'Adds Hiraizumi or Yamadera from Ichinoseki. Hachinohe becomes one night.',
            gains: ['Hiraizumi or a Yamadera day'], loses: ['The Sunday at Tatehana unless you leave Hachinohe on Sunday'],
            bestIf: 'temples and a slow day matter more than the coast.', cost: 'Similar', time: 'Similar', moves: 4,
            weak: 'Tatehana only works if the one Hachinohe night is Saturday.', later: 'None.' },
          { id: 'skipodate', label: 'Skip Odate', ja: '弘前', blocks: [['hirosaki', 3], ['hachinohe', 2], ['ichinoseki', 3]], photo: 'akita-inu-no-sato',
            verdict: 'Fewer moves. Loses Kosaka, the railbike and the Akita dogs.',
            gains: ['One less hotel', 'A third Hirosaki and Ichinoseki night'], loses: ['Kosaka mine town and Rail Park', 'Railbike', 'Akita dogs, a strong preference'],
            bestIf: 'you are tired of moving by now.', cost: 'Slightly cheaper', time: 'Shorter', moves: 3,
            weak: 'None.', later: 'Akita or Sakata to Hirosaki is a long ride.' }
        ]
      },
      {
        id: 's7', n: 7, title: 'Yaizu, Ito and Tokyo', ja: '焼津・伊東・東京', romaji: 'Yaizu, Ito, Tokyo', region: 'tokyo',
        intro: 'Port meal, the original Hatoya, then Tokyo to the flight.',
        options: [
          { id: 'rec', label: 'Yaizu 2, Hatoya Friday, Tokyo 5', ja: '焼津・伊東・東京', rec: true, blocks: [['yaizu', 2], ['ito', 1], ['tokyo', 5]],
            verdict: 'A full Yaizu port day, Hatoya on Friday, four full Tokyo days.',
            gains: ['Ogawa port morning and the tataki lunch', 'Rairaitei Fujieda dinner (closed Tuesdays)', 'Hatoya on Friday', 'Four full Tokyo days, 13 to 16 June'],
            loses: ['Chagu Chagu Umakko on Sat 12 June'],
            bestIf: 'you want every food priority and a long Tokyo finish.',
            cost: 'Baseline', time: 'Baseline', moves: 3,
            weak: 'Ichinoseki to Yaizu is a long day through Tokyo.',
            later: 'Tokyo check-in Sat 12 June.' },
          { id: 'sathatoya', label: 'Hatoya on Saturday', ja: '土曜ハトヤ', blocks: [['yaizu', 2], ['ito', 1], ['tokyo', 4]], balance: [['ichinoseki', 1]],
            verdict: 'Hatoya moves to Saturday. Costs one full Tokyo day.',
            gains: ['A night earlier in the route (Ichinoseki by default)'], loses: ['One full Tokyo day, leaving three'],
            bestIf: 'you want an extra night up north more than a Tokyo day.',
            cost: 'Same Hatoya price per the Jan 2027 calendar', time: 'One less Tokyo day', moves: 3,
            weak: 'Explicit opt-in. Three full Tokyo days only.', later: 'Tokyo check-in Sun 13 June.' },
          { id: 'shortyaizu', label: 'One Yaizu night', ja: '焼津1泊', blocks: [['yaizu', 1], ['ito', 1], ['tokyo', 5]], balance: [['tokyo', 1]],
            verdict: 'Yaizu as a meal stop. The port day is squeezed.',
            gains: ['A spare night (Tokyo by default)'], loses: ['A relaxed Yaizu port day', 'The Nagisa lunch, which stops orders at 14:30 on weekdays'],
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
        days: [{ id: 'choshi-coast', title: 'Inubosaki, cliffs and Yamasa', places: ['choshi-inubosaki', 'choshi-byobugaura', 'choshi-yamasa', 'tone-barrage'], walk: 'about 9 km', pace: 'full', leg: 'day-choshi', avoid: [0], note: 'Yamasa tours are closed Sundays.' }]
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
      akita: {
        arrive: { title: 'Akita museum, market and Tsuchizaki', places: ['akita-art-museum', 'akita-market', 'tsuchizaki-selion'], walk: 'about 5 km', pace: 'medium', note: 'Wash 3 in the room.' },
        days: [{ id: 'akita-day', title: 'Tsuchizaki port and Kakunodate', places: ['tsuchizaki-selion', 'kakunodate'], walk: 'about 6 km', pace: 'medium', leg: 'akita-day-tsuchizaki-kakunodate' }]
      },
      tsurunoyu: { arrive: { title: 'Bus and shuttle to Tsurunoyu', places: ['tsurunoyu'], pace: 'gentle', note: 'Arrange the pickup from Arupa Komakusa in advance if that is the service.' }, days: [] },
      odate: {
        arrive: { title: 'Odate town, Akita dogs and torimeshi', places: ['odate-hanazen', 'akita-inu-no-sato', 'odate-onariza'], walk: 'about 3 km', pace: 'gentle', note: 'The 08:39 train from Akita arrives after the 10:00 Kosaka bus, so Kosaka waits for tomorrow. The dog centre is closed Mondays. Hanazen last order 14:30.' },
        days: [
          { id: 'odate-kosaka', title: 'Railbike, then Kosaka mine town', places: ['odate-railbike', 'kosaka-rail-park', 'kosaka-mine-office', 'kosaka-korakukan'], walk: 'about 5 km', pace: 'full', leg: 'odate-railbike-kosaka-day',
            note: 'Bus 7:40, ride 9:00, bus 10:22 to Kosaka, last bus back 17:44 (2026). Kosaka Rail Park is closed Wednesdays. Avoid the last Wednesday of a month for the railbike.' }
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
        days: [{ id: 'hachinohe-sunday', title: 'Tatehana Sunday market, Kabushima, Tanesashi', places: ['hachinohe-tatehana', 'hachinohe-kabushima', 'tanesashi-coast'], walk: 'about 10 km', pace: 'full', leg: 'day-tatehana-tanesashi', needs: [0], note: 'Tatehana runs Sundays from sunrise to about 8:30. 2027 dates not out.' },
          { id: 'hachinohe-town', title: 'Hacchi, art museum and Marient', places: ['hachinohe-hacchi', 'hachinohe-art-museum', 'hachinohe-marient'], walk: 'about 5 km', pace: 'gentle', note: 'Rain-proof day. Art museum closed Tuesdays.' }],
        leave: [{ title: 'Mutsuminato morning market', places: ['hachinohe-mutsuminato'], note: 'Mon to Sat from 3:00. Closed Sundays.' }]
      },
      osawa: { arrive: { title: 'Morioka wanko soba, then Osawa', places: ['morioka-azumaya-ekimae', 'osawa-onsen'], pace: 'medium', leg: 'hachinohe-osawa' }, days: [] },
      ichinoseki: {
        arrive: { title: 'Morioka wanko soba stop', places: ['morioka-azumaya-ekimae'], walk: 'about 2 km', pace: 'medium', leg: 'hachinohe-morioka-ichinoseki', note: 'Azumaya Ekimae is closed Tuesdays. Use the station lockers.', luggage: 'Morioka Station lockers (not checked).' },
        days: [
          { id: 'ichinoseki-geibikei', title: 'Geibikei boat and the Crushed Stone Factory', places: ['geibikei', 'tohoku-saiseki'], walk: 'about 4 km', pace: 'medium', leg: 'day-geibikei-saiseki', avoid: [1], note: 'Crushed Stone Factory closed Mondays. Wash 5 tonight.' },
          { id: 'ichinoseki-hiraizumi', title: 'Hiraizumi half day', places: ['hiraizumi-chusonji'], walk: 'about 5 km', pace: 'gentle', leg: 'day-hiraizumi' },
          { id: 'ichinoseki-yamadera', title: 'Yamadera far day', places: ['yamadera'], walk: 'about 4 km with steps', pace: 'full', leg: 'day-yamadera' }
        ],
        alts: { 'ichinoseki-geibikei': ['ichinoseki-hiraizumi', 'ichinoseki-yamadera'] }
      },
      yaizu: {
        arrive: { title: 'Long ride south, Rairaitei dinner in Fujieda', places: ['yaizu-station', 'fujieda-rairaitei'], walk: 'about 2 km', pace: 'light', note: 'Rairaitei Fujieda is closed Tuesdays.' },
        days: [{ id: 'yaizu-port', title: 'Ogawa port morning and katsuo tataki lunch', places: ['ogawa-port', 'yaizu-uogashi-shokudo', 'yaizu-port', 'yaizu-nagisa', 'yaizu-sakana-center'], walk: 'about 7 km', pace: 'medium', leg: 'day-yaizu-port', note: 'Nagisa: order the まぐろ・かつお刺身定食 (¥1,950), which includes katsuo no tataki. Weekday last order 14:30.' }]
      },
      ito: {
        arrive: { title: 'Atami stop, then the original Hatoya', places: ['atami-kiunkaku', 'ito-station', 'ito-hatoya'], walk: 'about 3 km', pace: 'gentle', leg: 'yaizu-ito', note: 'Hatoya shuttle from Ito Station every 30 min, 12:30 to 17:00. Arrive early for the bath and the building.' },
        days: [],
        leave: [{ title: 'Tokaikan and Matsukawa', places: ['ito-tokaikan', 'ito-matsukawa'], note: 'Before the train to Tokyo.' }]
      },
      tokyo: {
        arrive: { title: 'Ito to Tokyo, check in', places: ['tokyo-monzen-nakacho'], walk: 'about 3 km', pace: 'light', leg: 'ito-tokyo', note: 'Wash 6 in the room.' },
        days: [
          { id: 'tokyo-yanaka', title: 'Yanaka, Nezu, Sendagi and Ueno modernism', places: ['tokyo-yanaka', 'tokyo-hakusan-hydrangea', 'tokyo-nmwa', 'tokyo-bunka-kaikan'], walk: 'about 9 km', pace: 'medium', note: 'National Museum of Western Art is closed Mondays. Hakusan hydrangea dates for 2027 not out.' },
          { id: 'tokyo-east', title: 'Fukagawa, Kiyosumi and Tateishi', places: ['tokyo-monzen-nakacho', 'tokyo-kiyosumi', 'tokyo-tateishi'], walk: 'about 8 km', pace: 'medium', note: 'Kachidoki Bridge museum fits only a Tue, Thu, Fri or Sat.' },
          { id: 'tokyo-biryani', title: 'Jinbocho kissaten, waterworks museum, Biryani Osawa dinner', places: ['tokyo-jinbocho', 'tokyo-waterworks-museum', 'tokyo-shimbashi-ekimae', 'tokyo-biryani-osawa'], walk: 'about 6 km', pace: 'medium', needs: [2, 3, 4, 5], note: 'Dine-in dinner Tue to Fri. Booking opens 7 days ahead at 00:00 JST.' },
          { id: 'tokyo-west', title: 'Koenji streets and St Mary\'s Cathedral', places: ['tokyo-koenji', 'tokyo-st-marys'], walk: 'about 8 km', pace: 'medium', note: 'Wash 7 tonight.' },
          { id: 'tokyo-bay', title: 'Tsurumi Line and Kawasaki Marien', places: ['tokyo-tsurumi-line', 'kawasaki-marien'], walk: 'about 5 km', pace: 'medium' },
          { id: 'tokyo-gcans', title: 'G-Cans tour (if booked)', places: ['tokyo-gcans'], pace: 'medium', leg: 'day-tokyo-gcans' },
          { id: 'tokyo-kachidoki', title: 'Kachidoki Bridge museum and Tsukishima', places: ['tokyo-kachidoki'], pace: 'gentle', avoid: [0, 1, 3] }
        ]
      }
    },

    /* Overnight transfers. leg: research leg id. min and yen: planning estimates unless the leg gives them. jr: JR East pass eligible (judgement). */
    transfers: {
      'narita>sawara': { leg: 'narita-sawara', mode: 'rail', min: 75, yen: 900, jr: true },
      'sawara>soga': { leg: 'sawara-soga', mode: 'rail', min: 110, yen: 1500, jr: true },
      'sawara>choshi': { leg: 'sawara-choshi', mode: 'rail', min: 55, yen: 680, jr: true },
      'sawara>mito': { leg: 'sawara-mito', mode: 'rail', min: 130, yen: 2200, jr: false },
      'mito>kiryu': { leg: 'mito-kiryu', mode: 'rail', min: 240, yen: 3500, jr: true },
      'soga>takada': { leg: 'soga-takada', mode: 'shinkansen', min: 200, yen: 11600, jr: true },
      'choshi>takada': { leg: 'choshi-takada', mode: 'shinkansen', min: 270, yen: 14500, jr: true },
      'mito>takada': { leg: 'mito-takada', mode: 'shinkansen', min: 240, yen: 14000, jr: true },
      'kiryu>takada': { leg: 'kiryu-takada', mode: 'shinkansen', min: 180, yen: 8800, jr: true },
      'soga>aizu': { leg: 'soga-aizu', mode: 'shinkansen', min: 240, yen: 10500, jr: true },
      'choshi>aizu': { leg: 'choshi-aizu', mode: 'shinkansen', min: 330, yen: 14000, jr: true },
      'mito>aizu': { mode: 'rail', min: 300, yen: 4500, jr: true },
      'kiryu>aizu': { mode: 'shinkansen', min: 240, yen: 11000, jr: true },
      'aizu>takada': { leg: 'aizu-takada-tadami', mode: 'rail', min: 600, yen: 4500, jr: true },
      'soga>aikawa': { leg: 'niigata-ryotsu-ferry', mode: 'ferry', min: 480, yen: 16500, jr: false, note: 'Shinkansen to Niigata, port bus, Ryotsu ferry, bus to Aikawa.' },
      'choshi>aikawa': { leg: 'niigata-ryotsu-ferry', mode: 'ferry', min: 540, yen: 19500, jr: false },
      'mito>aikawa': { leg: 'niigata-ryotsu-ferry', mode: 'ferry', min: 540, yen: 19000, jr: false },
      'kiryu>aikawa': { leg: 'niigata-ryotsu-ferry', mode: 'ferry', min: 480, yen: 15000, jr: false },
      'takada>ogi': { leg: 'naoetsu-ogi-ferry', mode: 'ferry', min: 215, yen: 3970, jr: false, firm: true },
      'ogi>aikawa': { leg: 'ogi-aikawa-bus', mode: 'bus', min: 120, yen: 1500, jr: false },
      'aikawa>ogi': { leg: 'aikawa-ogi-bus', mode: 'bus', min: 120, yen: 1500, jr: false },
      'aikawa>niigata': { leg: 'aikawa-ryotsu-niigata', mode: 'ferry', min: 300, yen: 4800, jr: false, firm: true },
      'ogi>niigata': { mode: 'ferry', min: 330, yen: 7500, jr: false, note: 'Kogane Maru to Naoetsu, then train to Niigata.' },
      'niigata>sakata': { leg: 'niigata-murakami-sakata', mode: 'limited-express', min: 387, yen: 5600, jr: true },
      'niigata>tsuruoka': { leg: 'niigata-tsuruoka', mode: 'limited-express', min: 114, yen: 4900, jr: true },
      'sakata>akita': { leg: 'sakata-akita', mode: 'limited-express', min: 83, yen: 3640, jr: true },
      'tsuruoka>akita': { leg: 'tsuruoka-akita', mode: 'limited-express', min: 104, yen: 4200, jr: true },
      'sakata>odate': { leg: 'sakata-odate', mode: 'limited-express', min: 216, yen: 6500, jr: true },
      'akita>odate': { leg: 'akita-odate-tsugaru', mode: 'limited-express', min: 86, yen: 3000, jr: true },
      'akita>tsurunoyu': { leg: 'akita-tsurunoyu', mode: 'bus', min: 180, yen: 4500, jr: true },
      'sakata>tsurunoyu': { mode: 'bus', min: 330, yen: 8000, jr: true },
      'tsurunoyu>odate': { leg: 'tsurunoyu-odate', mode: 'limited-express', min: 360, yen: 7500, jr: true },
      'tsurunoyu>hirosaki': { mode: 'limited-express', min: 420, yen: 9500, jr: true },
      'sakata>hirosaki': { mode: 'limited-express', min: 330, yen: 8500, jr: true },
      'akita>hirosaki': { mode: 'limited-express', min: 130, yen: 4800, jr: true },
      'odate>hirosaki': { leg: 'odate-hirosaki-rail', mode: 'rail', min: 40, yen: 1300, jr: true },
      'hirosaki>owani': { leg: 'hirosaki-owani-konan', mode: 'rail', min: 40, yen: 600, jr: false },
      'owani>hachinohe': { leg: 'owani-hachinohe', mode: 'shinkansen', min: 150, yen: 5000, jr: true },
      'hirosaki>hachinohe': { leg: 'hirosaki-aomori-hachinohe', mode: 'rail', min: 240, yen: 3500, jr: true },
      'hachinohe>osawa': { leg: 'hachinohe-osawa', mode: 'shuttle', min: 210, yen: 6500, jr: true },
      'osawa>ichinoseki': { leg: 'osawa-ichinoseki', mode: 'rail', min: 120, yen: 3500, jr: true },
      'hachinohe>ichinoseki': { leg: 'hachinohe-morioka-ichinoseki', mode: 'shinkansen', min: 240, yen: 8500, jr: true },
      'ichinoseki>yaizu': { leg: 'ichinoseki-yaizu', mode: 'shinkansen', min: 330, yen: 19600, jr: false, note: 'JR East section to Tokyo is pass eligible. The Tokaido Shinkansen is JR Central and is not.' },
      'hachinohe>yaizu': { leg: 'hachinohe-yaizu', mode: 'shinkansen', min: 420, yen: 23000, jr: false },
      'yaizu>ito': { leg: 'yaizu-ito', mode: 'rail', min: 150, yen: 3500, jr: false },
      'ito>tokyo': { leg: 'ito-tokyo', mode: 'limited-express', min: 120, yen: 4000, jr: false },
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
      { id: 'tenjin', place: 'tsuruoka-tenjin', date: '2027-05-25', near: ['tsuruoka', 'sakata'], title: 'Tsuruoka Tenjin (Bakemono) festival', status: 'dated', note: 'The city says it is every 25 May. 2027 programme due around April 2027. 2026 main parade was at 14:00.', fix: 'Choose the 3-night Aikawa Sado option or start Sado later, and base in Sakata or Tsuruoka by 25 May.' },
      { id: 'chagu', place: 'morioka-chagu-chagu', date: '2027-06-12', near: ['morioka', 'ichinoseki', 'osawa'], title: 'Chagu Chagu Umakko horse procession', status: 'dated', note: 'Sat 12 June 2027 per a Takizawa City listing. That is the Hatoya to Tokyo day in the draft.', fix: 'Seeing it costs Hatoya or a Tokyo day. Explicit opt-in only.' },
      { id: 'tatehana', place: 'hachinohe-tatehana', weekday: 0, near: ['hachinohe'], title: 'Tatehana Wharf Sunday Morning Market', status: 'official-latest', note: 'Sundays, sunrise to about 8:30, March to December (2026 season).', fix: 'Keep a Hachinohe Sunday morning.' }
    ],

    design: [
      { title: 'Comparison tables (Nielsen Norman Group)', url: 'https://www.nngroup.com/articles/comparison-tables/', applied: 'Every stage has a compare table with the same rows in the same order: gains, losses, best if, nights, cost, extra time, hotel moves, weakest link, later effects. The first column sticks while the table scrolls sideways on a phone. The recommended column is marked in words, not only colour.' },
      { title: 'Details pattern (GOV.UK Design System)', url: 'https://design-system.service.gov.uk/components/details/', applied: 'Research depth sits one tap away. Option sheets open with the verdict and tradeoffs first. Sources, legs and notes sit inside summary rows that open in place.' },
      { title: 'Target size, enhanced (W3C WCAG 2.2, 2.5.5)', url: 'https://www.w3.org/WAI/WCAG22/Understanding/target-size-enhanced.html', applied: 'All buttons, tabs and toggles are at least 44 by 44 CSS pixels. Focus is always visible. Status uses words and colour together.' },
      { title: 'Google Maps URLs', url: 'https://developers.google.com/maps/documentation/urls/get-started', applied: 'Venue links use the search action with the full Japanese name and address. Piers and trailheads use coordinates. Area links are labelled as areas.' }
    ]
  };
})();
