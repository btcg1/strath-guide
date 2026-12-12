/* Route model for the Northbound 2027 road trip site. Built by research/tools/road/build_model.js (council repo) from the solo model plus the road parts. Edit those, not this file. */
(function () {
  window.NB_MODEL = {
 "version": 1,
 "site": "road",
 "trip": {
  "start": "2027-05-18",
  "nights": 30,
  "end": "2027-06-17",
  "out": {
   "flight": "ZIPAIR ZG054",
   "date": "2027-05-18",
   "from": "Singapore Changi",
   "dep": "00:45 SGT",
   "to": "Tokyo Narita T1",
   "arr": "08:55 JST"
  },
  "ret": {
   "flight": "ZIPAIR ZG053",
   "date": "2027-06-17",
   "from": "Tokyo Narita T1 (North Wing 4F)",
   "dep": "16:55 JST",
   "to": "Singapore Changi",
   "arr": "23:15 SGT"
  },
  "airport": "Counter opens 13:55 and closes 15:55 (ZIPAIR, checked 4 Dec 2026). Target arrival 14:00 to 14:15. Leave Monzen-nakacho by about 12:35 for the 12:53 Airport Kaitoku from Nihombashi, Narita T1 at 14:13 (December 2026 timetable).",
  "party": "Tue 18 to Mon 31 May: you and 2 friends with a rental car. From Mon 31 May: solo."
 },
 "regions": {
  "chiba": {
   "name": "Chiba and Ibaraki",
   "colour": "#E3B505",
   "ink": "#17232B"
  },
  "sado": {
   "name": "Sado",
   "colour": "#B8902A",
   "ink": "#17232B"
  },
  "niigata": {
   "name": "Niigata, Joetsu and Shonai",
   "colour": "#4F8A3C",
   "ink": "#FFFFFF"
  },
  "north": {
   "name": "Akita and Aomori",
   "colour": "#B5423A",
   "ink": "#FFFFFF"
  },
  "iwate": {
   "name": "Iwate",
   "colour": "#3D4F9A",
   "ink": "#FFFFFF"
  },
  "shizuoka": {
   "name": "Shizuoka and Izu",
   "colour": "#E07B1E",
   "ink": "#17232B"
  },
  "tokyo": {
   "name": "Tokyo",
   "colour": "#6DA544",
   "ink": "#17232B"
  },
  "south": {
   "name": "Zao, Yonezawa and Aizu",
   "colour": "#2E7D6B",
   "ink": "#FFFFFF"
  },
  "shonai": {
   "name": "Shonai and Mogami",
   "colour": "#7A5BA6",
   "ink": "#FFFFFF"
  }
 },
 "blocks": {
  "odate": {
   "name": "Odate",
   "ja": "大館",
   "region": "north",
   "stay": {
    "place": "odate-hotel-micro-katsura",
    "name": "Micro Hotel KATSURA",
    "room": "Private ground floor of a house (1階貸切), near Higashi-Odate Station",
    "toilet": "private",
    "washer": "inroom",
    "washNote": "Washer-dryer on the private floor",
    "rateYen": 9300,
    "rateStatus": "pub2027",
    "rateNote": "Airbnb: ¥18,600 for 31 May to 2 Jun 2027, 1 adult (checked 11 Dec 2026). Near Higashi-Odate Station, not Odate Station."
   }
  },
  "hirosaki": {
   "name": "Hirosaki",
   "ja": "弘前",
   "region": "north",
   "flexible": true,
   "stay": {
    "place": "hirosaki-hotel-smile",
    "name": "Smile Hotel Hirosaki",
    "room": "Non-smoking single, 14 m2",
    "washer": "coin",
    "washNote": "Paid washers and dryers in the laundry room, per Rakuten Travel.",
    "rateYen": 6200,
    "rateStatus": "pub2027",
    "rateNote": "Rakuten Travel: ¥18,600 for 2 to 5 Jun 2027 (Odate first) and ¥19,100 for 31 May to 3 Jun (Shimokita route), no-smoking single, 2-night plan without room cleaning, room only (checked 11 Dec 2026). Dormy Inn Hirosaki: ¥33,120 single (Shimokita route dates) or ¥42,895 double (Odate first dates)."
   }
  },
  "hachinohe": {
   "name": "Hachinohe",
   "ja": "八戸",
   "region": "north",
   "flexible": true,
   "stay": {
    "place": "hachinohe-daiwa",
    "name": "Daiwa Roynet Hotel Hachinohe",
    "room": "Standard double for one, 18 m2",
    "washer": "coin",
    "washNote": "Coin laundry on 6F (verified). The washer-dryer claim is not verified.",
    "rateYen": 11500,
    "rateStatus": "pub2027",
    "rateNote": "Rakuten Travel: ¥23,000 for 5 to 7 Jun 2027, no-smoking standard double for one, 18 m2, room only (checked 11 Dec 2026)."
   }
  },
  "ichinoseki": {
   "name": "Ichinoseki",
   "ja": "一ノ関",
   "region": "iwate",
   "flexible": true,
   "stay": {
    "place": "ichinoseki-hotel-at-ekimae",
    "name": "@Hotel Ichinoseki Ekimae",
    "room": "Single, room only (pick a no-smoking room)",
    "toilet": "private",
    "washer": "unknown",
    "washNote": "Free washer in the house. No dryer or drying rack listed.",
    "rateYen": 6600,
    "rateStatus": "pub2027",
    "rateNote": "Rakuten Travel: ¥13,200 for 7 to 9 Jun 2027, 1 adult, simple room-only plan (checked 11 Dec 2026). By Ichinoseki Station, so the Hiraizumi and Geibikei trains are a short walk. The Hachinohe coin laundry and the Yaizu laundry service keep washes 3 days apart. Matakitai, a whole house with a washer and a free station pickup, 3.5 km out, is ¥20,000 a night (operator tariff, not dated) if you want it: pick it in the hotel list."
   }
  },
  "yaizu": {
   "name": "Yaizu",
   "ja": "焼津",
   "region": "shizuoka",
   "stay": {
    "place": "yaizu-hotel-kuretake",
    "name": "Kuretake Inn Yaizu Ekimae",
    "room": "Standard semi-double, no-smoking",
    "washer": "coin",
    "rateYen": 6500,
    "rateStatus": "pub2027",
    "rateNote": "Rakuten Travel: ¥13,000 for 9 to 11 Jun 2027, no-smoking semi-double, breakfast included, booked 30 days ahead (checked 11 Dec 2026). ¥13,300 on the plan for 2 nights or more without room cleaning."
   }
  },
  "ito": {
   "name": "Ito, original Hatoya",
   "ja": "伊東",
   "region": "shizuoka",
   "stay": {
    "place": "ito-hatoya",
    "name": "Hatoya Hotel (original, not Sun Hatoya)",
    "room": "Solo half-board plan, room bath with onsen water",
    "washer": "none",
    "halfBoard": true,
    "rateYen": 19800,
    "rateStatus": "pub2027",
    "rateNote": "Rakuten Travel: ¥19,800 for Fri 11 Jun 2027, solo plan with dinner and breakfast, 10-mat Japanese room with bath and toilet (checked 11 Dec 2026). ¥15,400 with breakfast only."
   }
  },
  "tokyo": {
   "name": "Tokyo",
   "ja": "東京",
   "region": "tokyo",
   "flexible": true,
   "stay": {
    "place": "tokyo-tokyustay-monzen",
    "name": "Tokyu Stay Monzen-nakacho",
    "room": "Residential double with washer-dryer, 19 m2, no smoking",
    "washer": "inroom",
    "rateYen": 15354,
    "rateStatus": "pub2027",
    "rateNote": "Rakuten Travel: ¥76,770 for 12 to 17 Jun 2027 (5 nights), no-smoking residential double with washer-dryer, 19 m2, 2-night plan, room only (checked 11 Dec 2026). ¥78,460 if booked 28 days ahead. A standard double without a washer is ¥65,700."
   }
  },
  "choshi": {
   "name": "Choshi",
   "ja": "銚子",
   "region": "chiba",
   "stay": {
    "place": "choshi-sunrise",
    "name": "Hotel Sunrise Choshi",
    "room": "Single, 20 m2 with a semi-double bed",
    "washer": "coin",
    "washNote": "Paid coin laundry per hotel listings. Not checked.",
    "rateYen": 8180,
    "rateStatus": "judgement",
    "rateNote": "No room showed on Rakuten Travel for 9 to 11 Jun 2027 (checked 11 Dec 2026). ¥8,180 a night is the 18 to 20 May 2027 price, used as a planning figure."
   }
  },
  "sawara": {
   "name": "Sawara",
   "ja": "佐原",
   "region": "chiba",
   "stay": {
    "place": "sawara-routeinn",
    "name": "Hotel Route-Inn Katori Sawara Ekimae",
    "room": "Single",
    "washer": "coin",
    "rateYen": 9000,
    "rateStatus": "dated",
    "rateNote": "Compendium reference rate, 2 Dec 2026. Recheck for 18 May."
   }
  },
  "zao": {
   "name": "Togatta Onsen, Zao",
   "ja": "遠刈田温泉",
   "region": "south",
   "group": 3,
   "stay": {
    "place": "zao-genbei",
    "name": "Ryokan Genbei, Togatta Onsen",
    "room": "Japanese room for 3, breakfast",
    "washer": "none",
    "rateYen": 15000,
    "rateStatus": "pub2027",
    "rateNote": "Rakuten Travel: ¥45,000 for 3 adults, 18 May 2027, breakfast plan (checked 11 Dec 2026). Your third ¥15,000."
   }
  },
  "yonezawa": {
   "name": "Yonezawa",
   "ja": "米沢",
   "region": "south",
   "group": 3,
   "stay": {
    "place": "yonezawa-royalpines",
    "name": "Royal Pines Hotel Yonezawa",
    "room": "Room for 3, room only",
    "washer": "unknown",
    "rateYen": 5620,
    "rateStatus": "pub2027",
    "rateNote": "Rakuten Travel: ¥16,860 for 3 adults on 19 May 2027, and ¥16,170 on 18 May (if Yonezawa comes first) (checked 11 Dec 2026). Your third about ¥5,600."
   }
  },
  "yunokami": {
   "name": "Yunokami Onsen and Ouchijuku",
   "ja": "湯野上温泉",
   "region": "south",
   "group": 3,
   "stay": {
    "place": "yunokami-senshintei",
    "name": "Tabist Koboshi no Yu Senshintei",
    "room": "Japanese room for 3, room only",
    "washer": "none",
    "rateYen": 6867,
    "rateStatus": "pub2027",
    "rateNote": "Rakuten Travel: ¥20,601 for 3 adults on 20 May 2027, ¥19,902 on 19 May (if Yonezawa comes first), room only. ¥46,755 with 2 meals on 20 May (checked 11 Dec 2026)."
   }
  },
  "matsunoyama": {
   "name": "Matsunoyama Onsen",
   "ja": "松之山温泉",
   "region": "niigata",
   "group": 3,
   "stay": {
    "place": "matsunoyama-shirakawaya",
    "name": "Yakuto Kaoru Yado Shirakawaya",
    "room": "Japanese room for 3, room only",
    "washer": "none",
    "rateYen": 11000,
    "rateStatus": "pub2027",
    "rateNote": "Rakuten Travel: ¥33,000 for 3 adults on 21 May 2027, ¥26,400 on 20 May (if Yonezawa comes first), room only (checked 11 Dec 2026)."
   }
  },
  "sado": {
   "name": "Sado house",
   "ja": "佐渡",
   "region": "sado",
   "group": 3,
   "stay": {
    "place": "sado-air-29744614",
    "name": "Airbnb house near Ryotsu (2 bedrooms, washer)",
    "room": "Whole house, 2 bedrooms, 5 beds",
    "washer": "inroom",
    "washNote": "Free washer in the house (listing)",
    "rateYen": 9694,
    "rateStatus": "pub2027",
    "rateNote": "Airbnb: ¥87,245 for 3 adults, 22 to 25 May 2027 (3 nights), ¥115,944 for 21 to 25 May (4 nights) (checked 11 Dec 2026). Your third about ¥9,700 a night."
   }
  },
  "yunohama": {
   "name": "Yunohama Onsen, Tsuruoka",
   "ja": "湯野浜温泉",
   "region": "shonai",
   "group": 3,
   "stay": {
    "place": "yunohama-hamasenso",
    "name": "Hamasenso, Yunohama Onsen",
    "room": "Room with its own onsen bath, room only",
    "washer": "none",
    "rateYen": 6000,
    "rateStatus": "pub2027",
    "rateNote": "Rakuten Travel: ¥18,000 for 3 adults on 25 May 2027, room only (checked 11 Dec 2026). Festival night, so book early."
   }
  },
  "hijiori": {
   "name": "Hijiori Onsen",
   "ja": "肘折温泉",
   "region": "shonai",
   "group": 3,
   "stay": {
    "place": "hijiori-miharuya-2m",
    "name": "Miharuya, Hijiori Onsen (2 meals)",
    "room": "Japanese room for 3, dinner and breakfast",
    "washer": "none",
    "halfBoard": true,
    "rateYen": 8700,
    "rateStatus": "pub2027",
    "rateNote": "Rakuten Travel: ¥26,100 for 3 adults on 26 May 2027 with 2 meals, ¥18,000 room only (checked 11 Dec 2026). Few places to eat in Hijiori at night, so the meal plan is the safe pick."
   }
  },
  "nyuto": {
   "name": "Nyuto Onsen and Lake Tazawa",
   "ja": "乳頭温泉郷",
   "region": "north",
   "group": 3,
   "stay": {
    "place": "nyuto-kyukamura",
    "name": "Kyukamura Nyuto Onsenkyo",
    "room": "Japanese room for 3, dinner and breakfast",
    "washer": "coin",
    "halfBoard": true,
    "rateYen": 18500,
    "rateStatus": "pub2027",
    "rateNote": "Rakuten Travel: ¥55,500 for 3 adults on 27 May 2027 (cheapest plan, buffet) (checked 11 Dec 2026). Tsurunoyu itself: ¥11,700 a person with 2 meals when two share a room. Ask Tsurunoyu for a price for 3."
   }
  },
  "hachimantai": {
   "name": "Hachimantai (Matsukawa side)",
   "ja": "八幡平",
   "region": "iwate",
   "group": 3,
   "stay": {
    "place": "hachimantai-yasumori",
    "name": "Onsen Guesthouse Yasumori (whole annex)",
    "room": "Whole annex for the group, room only",
    "washer": "unknown",
    "rateYen": 6000,
    "rateStatus": "pub2027",
    "rateNote": "Rakuten Travel: ¥18,000 for 3 adults on 28 May 2027 (checked 11 Dec 2026)."
   }
  },
  "oirase": {
   "name": "Oirase and Lake Towada",
   "ja": "奥入瀬",
   "region": "north",
   "group": 3,
   "stay": {
    "place": "oirase-keigetsu",
    "name": "Oirase Guesthouse Keigetsu (2 meals)",
    "room": "Room for 3, dinner and breakfast",
    "washer": "unknown",
    "halfBoard": true,
    "rateYen": 9900,
    "rateStatus": "pub2027",
    "rateNote": "Rakuten Travel: ¥29,700 for 3 adults on 29 May 2027 with 2 meals, ¥16,500 room only (checked 11 Dec 2026). The 28 May price is not checked. Almost nowhere near the guesthouse at Yakeyama serves dinner, so the meal plan is the safe pick."
   }
  },
  "juniko": {
   "name": "Shirakami coast (Juniko and Furofushi)",
   "ja": "十二湖・不老ふ死",
   "region": "north",
   "group": 3,
   "stay": {
    "place": "juniko-furofushi",
    "name": "Koganezaki Furofushi Onsen",
    "room": "Japanese room for 3, buffet dinner and breakfast",
    "washer": "unknown",
    "halfBoard": true,
    "rateYen": 19250,
    "rateStatus": "pub2027",
    "rateNote": "Rakuten Travel: ¥57,750 for 3 adults on 30 May 2027 with the Tsugaru Fukaura buffet dinner (90 min, may be a set meal on quiet days), ¥41,250 with breakfast only (checked 11 Dec 2026). The nearest dinners found are 15 to 20 min away and close early, so the buffet plan is the safe pick. Book early."
   }
  },
  "mutsu": {
   "name": "Mutsu, Shimokita (with the car)",
   "ja": "むつ",
   "region": "north",
   "group": 3,
   "stay": {
    "place": "mutsu-air-26846988",
    "name": "Airbnb house \"My Place Mutsu\" (2 bedrooms)",
    "room": "Whole house, 2 bedrooms",
    "washer": "unknown",
    "rateYen": 5711,
    "rateStatus": "pub2027",
    "rateNote": "Airbnb: ¥34,268 for 3 adults, 29 to 31 May 2027 (2 nights) (checked 11 Dec 2026). The listing shows a dryer in the building. Plaza Hotel Mutsu ¥68,220 for the same 2 nights on Rakuten."
   }
  },
  "shimokita": {
   "name": "Mutsu, Shimokita (solo)",
   "ja": "むつ",
   "region": "north",
   "stay": {
    "place": "shimokita-haneya",
    "name": "Haneya Hotel, Mutsu",
    "room": "Single, smoking, room only",
    "washer": "unknown",
    "rateYen": 6400,
    "rateStatus": "pub2027",
    "rateNote": "Rakuten Travel: ¥12,800 for 3 to 5 Jun 2027, 1 adult, room only (smoking single) (checked 11 Dec 2026). Mutsu Park Hotel ¥13,640 (smoking). Plaza Hotel Mutsu ¥18,800 (non-smoking, shared bath)."
   }
  }
 },
 "stages": [
  {
   "id": "r1",
   "n": 1,
   "title": "Land, drive north, then Sado",
   "ja": "蔵王・佐渡",
   "romaji": "Zao, Yonezawa, Aizu, Sado",
   "region": "south",
   "intro": "One Shinkansen from Narita, pick up the car, an easy first evening. Then Yonezawa, Aizu and the Niigata hills to the car ferry, a whole house on Sado, and back from Ryotsu on the 09:15 ferry for the Tsuruoka festival.",
   "options": [
    {
     "id": "zao",
     "photo": "zao-okama",
     "label": "Zao first, 3 Sado nights",
     "ja": "蔵王から・佐渡3泊",
     "rec": true,
     "blocks": [
      [
       "zao",
       1
      ],
      [
       "yonezawa",
       1
      ],
      [
       "yunokami",
       1
      ],
      [
       "matsunoyama",
       1
      ],
      [
       "sado",
       3
      ]
     ],
     "verdict": "One Shinkansen to Shiroishi-Zao, a stop of your choice on the way, then an onsen night in Togatta. Okama crater and Yonezawa beef on day 2, Aizu on day 3, the Niigata hills on day 4, then the 14:00 ferry on Sat 22 May and 3 nights on Sado, back on the 09:15 ferry on Tue 25 May.",
     "gains": [
      "Zao Fox Village or another optional stop on Tue 18 May (the fox village is closed Wednesdays)",
      "Okama crater by the Echo Line and Highline",
      "Jododaira, Ouchijuku, Kiyotsu Gorge and Hoshitoge",
      "The gold mine and the north coast of Sado by car, and Shukunegi if you take the 07:10 ferry version on 22 May",
      "A washer in the Sado house (first wash)"
     ],
     "loses": [
      "A fourth Sado night, a spare day if the weather turns"
     ],
     "bestIf": "you want every high-priority stop.",
     "cost": "Train ¥12,930 each. Mainland rooms about ¥38,000 each for 4 nights (your third). Sado house ¥87,245 for 3 nights (your third ¥29,082). Car ferries about ¥17,900 each for both crossings (2026 fares).",
     "time": "Day 1 about 1 h of driving. Day 2 about 2 h. Under 2 h a day on Sado.",
     "moves": 5,
     "weak": "Ask the rental office in writing that the car may go on the Sado Kisen ferry.",
     "later": "The 09:15 sailing on 25 May gives an easy morning. The 05:30 version adds the Sasagawa boat but means an early night on the 24th."
    },
    {
     "id": "yonezawa",
     "photo": "sado-senkaku",
     "label": "Yonezawa first, 4 Sado nights",
     "ja": "米沢から・佐渡4泊",
     "blocks": [
      [
       "yonezawa",
       1
      ],
      [
       "yunokami",
       1
      ],
      [
       "matsunoyama",
       1
      ],
      [
       "sado",
       4
      ]
     ],
     "verdict": "One Shinkansen to Yonezawa and a quiet first evening, then Aizu and Niigata a day earlier, so Sado gets 4 nights from Fri 21 May.",
     "gains": [
      "A fourth Sado night, a weather buffer for the ferry",
      "Maybe Sado Kuni Ondeko.com in Ryotsu. It was on 23 and 24 May in 2026, the 4th weekend of May. If 2027 follows that, it is 22 and 23 May, while you are on Sado. Dates not out yet",
      "The shortest drives of any start"
     ],
     "loses": [
      "Okama crater (high priority)",
      "Zao Fox Village",
      "The Zao Echo Line",
      "The Togatta onsen night"
     ],
     "bestIf": "a slow Sado matters more than Okama.",
     "cost": "Train ¥12,920 each. About ¥8,000 less each than A1 on mainland rooms. Sado house ¥115,944 for 4 nights (your third ¥38,648). Car ferries about ¥17,900 each.",
     "time": "Day 1 about 30 min of driving. Under 2 h a day on Sado.",
     "moves": 4,
     "weak": "Same ferry permission question. Yonezawa to Shin-Aomori one-way car fee not checked.",
     "later": "Narita 11:30, Yonezawa 15:09 (December 2026 timetable)."
    }
   ]
  },
  {
   "id": "r3",
   "n": 2,
   "title": "Tsuruoka festival, Chokai and the Akita onsen",
   "ja": "鶴岡・肘折・乳頭",
   "romaji": "Tsuruoka, Hijiori, Nyuto",
   "region": "shonai",
   "intro": "The Tenjin Matsuri in Tsuruoka, Mount Chokai springs, a night in Hijiori, then Inaniwa udon and Nyuto Onsen.",
   "options": [
    {
     "id": "full",
     "photo": "tsuruoka-haguro",
     "label": "Yunohama, Hijiori, Nyuto",
     "ja": "湯野浜・肘折・乳頭",
     "rec": true,
     "blocks": [
      [
       "yunohama",
       1
      ],
      [
       "hijiori",
       1
      ],
      [
       "nyuto",
       1
      ]
     ],
     "verdict": "Every onsen you asked for: a sea onsen on festival night, the old Hijiori lanes, then Nyuto with a Tsurunoyu bath.",
     "gains": [
      "Tsuruoka Tenjin (Bakemono) Matsuri on Tue 25 May",
      "Mototaki on the Chokai side, with Maruike-sama as an optional stop",
      "Hijiori morning market",
      "Oyasukyo steam vent as an optional stop",
      "Tsurunoyu (stay, or bathe by day)"
     ],
     "loses": [],
     "bestIf": "always. This is the only sensible line from Niigata to Akita by car.",
     "cost": "Rooms about ¥33,200 each for the 3 nights (your third, Hijiori and Nyuto with 2 meals).",
     "time": "3 to 4 h a day",
     "moves": 3,
     "weak": "Tsurunoyu publishes per-person prices for 2 only (¥11,700 in the No. 2 building up to ¥24,350), so ask the inn for 3.",
     "later": ""
    }
   ]
  },
  {
   "id": "r4",
   "n": 3,
   "title": "Hachimantai, Towada and the last drive",
   "ja": "八幡平・十和田・津軽",
   "romaji": "Hachimantai, Towada, Tsugaru",
   "region": "north",
   "intro": "The Dragon Eye, Oirase, then either the Sea of Japan coast or Shimokita, and the car back at Shin-Aomori on Mon 31 May.",
   "options": [
    {
     "id": "loop",
     "photo": "towada-oirase-keiryukan",
     "label": "Coast loop",
     "ja": "十二湖・不老ふ死",
     "rec": true,
     "blocks": [
      [
       "hachimantai",
       1
      ],
      [
       "oirase",
       1
      ],
      [
       "juniko",
       1
      ]
     ],
     "verdict": "Tamagawa and the Dragon Eye, then Oirase, Juniko and the sea onsen at Furofushi. Tsuru no Maihashi on the last morning, and Takayama Inari with an 8:00 start.",
     "gains": [
      "Tamagawa Onsen and the Dragon Eye",
      "Hakka Pass, Towada Shrine and Oirase",
      "Juniko Aoike and Furofushi Onsen",
      "Takayama Inari and Tsuru no Maihashi"
     ],
     "loses": [
      "Mount Osore and Hotokegaura (the solo Shimokita route can add them)"
     ],
     "bestIf": "you want the high-priority list done with the car.",
     "cost": "Rooms about ¥25,250 each for 3 nights (your third).",
     "time": "2 to 3 h 15 min a day",
     "moves": 3,
     "weak": "Furofushi sells out early.",
     "later": "Solo B1 (Odate) or B2 (Shimokita) both work."
    },
    {
     "id": "railbike",
     "photo": "odate-railbike",
     "label": "Coast loop with the Odate railbike",
     "ja": "レールバイク付き",
     "blocks": [
      [
       "hachimantai",
       1
      ],
      [
       "oirase",
       1
      ],
      [
       "juniko",
       1
      ]
     ],
     "verdict": "Same loop, but on Sat 29 May the three of you ride the Odate railbike near Yukisawa first. About 30 min more driving than going straight to Kosaka.",
     "gains": [
      "The railbike with friends (the 2026 ride was at 9:00)",
      "Frees Odate from the solo part, so B2 (Shimokita) fits"
     ],
     "loses": [
      "A slower morning at Kosaka"
     ],
     "bestIf": "you want Shimokita in the solo part.",
     "cost": "Railbike fee per person (see the place card).",
     "time": "Sat 29 May about 3 h of driving",
     "moves": 3,
     "weak": "Web booking opened on the 1st of the month before in 2026, so about Thu 1 Apr 2027. 2027 days not out yet.",
     "later": "Pair with solo B2."
    },
    {
     "id": "shimokita",
     "photo": "mutsu-hotokegaura",
     "label": "End on Shimokita",
     "ja": "下北",
     "blocks": [
      [
       "oirase",
       1
      ],
      [
       "mutsu",
       2
      ]
     ],
     "verdict": "Tamagawa and the Dragon Eye in one long day to Oirase, then 2 nights in Mutsu for Mount Osore and the Hotokegaura cliffs by car.",
     "gains": [
      "Mount Osore",
      "Hotokegaura (boat from Sai or the cliff path)",
      "A whole house in Mutsu for 2 nights"
     ],
     "loses": [
      "The Hachimantai night",
      "Kosaka, Matsuo and the Oyu stone circles",
      "Juniko and Furofushi",
      "Takayama Inari and Tsuru no Maihashi (Takayama Inari still works by bus from Hirosaki)"
     ],
     "bestIf": "Shimokita matters more than the Sea of Japan coast.",
     "cost": "Rooms about ¥17,000 each for 3 nights (your third).",
     "time": "Fri 28 May about 3 h 30 min of driving, Mon 31 May about 2 h to Shin-Aomori",
     "moves": 2,
     "weak": "Mount Osore hours for 2027 not checked.",
     "later": "Pair with solo B1, not B2 (Shimokita twice)."
    }
   ]
  },
  {
   "id": "n1",
   "n": 4,
   "title": "Solo: the north by train",
   "ja": "大館・弘前・八戸・一関",
   "romaji": "Odate, Hirosaki, Hachinohe, Ichinoseki",
   "region": "north",
   "intro": "Your friends fly home. You keep going by train from Mon 31 May.",
   "options": [
    {
     "id": "b1",
     "photo": "hirosaki-brick-museum",
     "label": "Odate, Hirosaki, Hachinohe, Ichinoseki",
     "ja": "大館から",
     "rec": true,
     "blocks": [
      [
       "odate",
       2
      ],
      [
       "hirosaki",
       3
      ],
      [
       "hachinohe",
       2
      ],
      [
       "ichinoseki",
       2
      ]
     ],
     "verdict": "The earlier solo plan with one Odate night fewer.",
     "gains": [
      "Odate railbike",
      "Akita dogs and torimeshi",
      "Hirosaki Maekawa buildings",
      "Tatehana Sunday market in Hachinohe (with the early start on 6 Jun)",
      "Geibikei and Hiraizumi"
     ],
     "loses": [
      "Mount Osore and Hotokegaura, unless the road trip ends on Shimokita"
     ],
     "bestIf": "you pick the coast loop without the railbike.",
     "cost": "Rooms from about ¥8,000 a night (see each stay).",
     "time": "Shin-Aomori 16:03 to Odate 17:09 on Mon 31 May (December 2026 timetable)",
     "moves": 4,
     "weak": "Akita dogs are closed Mondays, so they go on Wed 2 Jun.",
     "later": ""
    },
    {
     "id": "b2",
     "photo": "tanesashi-coast",
     "label": "Hirosaki, Shimokita, Hachinohe, Ichinoseki",
     "ja": "下北へ",
     "blocks": [
      [
       "hirosaki",
       3
      ],
      [
       "shimokita",
       2
      ],
      [
       "hachinohe",
       2
      ],
      [
       "ichinoseki",
       2
      ]
     ],
     "verdict": "Skip Odate. Three Hirosaki nights, then the train to Shimokita for Mount Osore and Hotokegaura by bus.",
     "gains": [
      "Mount Osore by bus from Mutsu",
      "Hotokegaura boat from Sai",
      "A third Hirosaki night"
     ],
     "loses": [
      "Odate, the Akita dogs and Jukai Dome",
      "The railbike (unless you did it with the car)"
     ],
     "bestIf": "you did the railbike with the car, or do not mind missing it.",
     "cost": "Mutsu singles ¥12,800 to ¥18,800 for both nights.",
     "time": "Hirosaki 10:57 to Shimokita 13:56, ¥3,020 (December 2026 timetable)",
     "moves": 4,
     "weak": "Osorezan and Sai bus times for 2027 not checked.",
     "later": "Do not pair with \"End on Shimokita\"."
    }
   ]
  },
  {
   "id": "n2",
   "n": 5,
   "title": "Solo: south and Tokyo",
   "ja": "焼津・伊東・東京",
   "romaji": "Yaizu, Ito, Tokyo",
   "region": "shizuoka",
   "intro": "A fish port, the original Hatoya, then 5 Tokyo nights before the flight on Thu 17 Jun.",
   "options": [
    {
     "id": "yaizu",
     "photo": "yaizu-port",
     "label": "Yaizu, Hatoya, Tokyo 5",
     "ja": "焼津",
     "rec": true,
     "blocks": [
      [
       "yaizu",
       2
      ],
      [
       "ito",
       1
      ],
      [
       "tokyo",
       5
      ]
     ],
     "verdict": "The earlier solo plan: Yaizu port and katsuo, the Hatoya night, then Tokyo.",
     "gains": [
      "Yaizu fish port and katsuo tataki",
      "Rairaitei in Fujieda",
      "Hatoya Hotel",
      "Five Tokyo nights"
     ],
     "loses": [
      "Choshi and Sawara"
     ],
     "bestIf": "you want the plan you already picked.",
     "cost": "See each stay.",
     "time": "Ichinoseki to Yaizu is a long Shinkansen day",
     "moves": 3,
     "weak": "",
     "later": ""
    },
    {
     "id": "choshi",
     "photo": "choshi-tokawa",
     "label": "Sawara and Choshi, Hatoya, Tokyo 5",
     "ja": "銚子",
     "blocks": [
      [
       "choshi",
       2
      ],
      [
       "ito",
       1
      ],
      [
       "tokyo",
       5
      ]
     ],
     "verdict": "Swap Yaizu for Sawara canal town and Choshi, closer to Tokyo.",
     "gains": [
      "Sawara canal walk",
      "Choshi Dentetsu and Inubosaki",
      "Yamasa soy sauce factory tour"
     ],
     "loses": [
      "Yaizu, the katsuo tataki and Rairaitei"
     ],
     "bestIf": "you would rather see Chiba than Shizuoka.",
     "cost": "Ichinoseki to Sawara ¥14,820, Choshi to Ito from ¥6,200 (December 2026 fares).",
     "time": "Ichinoseki 08:48 to Sawara 13:20. Choshi 09:21 to Ito 13:44.",
     "moves": 3,
     "weak": "Hotel Sunrise Choshi showed no room on Rakuten for 9 to 11 Jun yet.",
     "later": ""
    }
   ]
  }
 ],
 "plans": {
  "odate": {
   "arrive": {
    "title": "Odate town, Akita dogs and torimeshi",
    "places": [
     "odate-hanazen",
     "akita-inu-no-sato",
     "odate-onariza"
    ],
    "walk": "about 3 km",
    "pace": "gentle",
    "note": "The 08:39 train from Akita arrives after the 10:00 Kosaka bus, so Kosaka waits for a full day. The dog centre is closed Mondays. Hanazen last order 14:30."
   },
   "days": [
    {
     "id": "odate-kosaka",
     "title": "Railbike, then Kosaka mine town",
     "places": [
      "odate-railbike",
      "kosaka-rail-park",
      "kosaka-mine-office",
      "kosaka-korakukan",
      "kosaka-naraokaya"
     ],
     "walk": "about 5 km",
     "pace": "full",
     "leg": "odate-railbike-kosaka-day-9",
     "avoid": [
      3
     ],
     "note": "Leave the hotel for the 10:00 bus from Odate Station (Seifuso-mae 10:22) and ride the 11:00 railbike run (reception closes 10:45). Then the 12:22 bus to Kosaka (12:49): lunch at Naraokaya, the Rail Park, Korakukan and the Mine Office (both last entry 16:30). Bus back 16:34 on weekdays (Odate 17:26) or 17:44 daily (Odate 18:36).",
     "skipIf": {
      "stage": "r4",
      "opts": [
       "railbike"
      ]
     },
     "more": "Kosaka Rail Park is closed Wednesdays. Avoid the last Wednesday of a month for the railbike. Lunch in Kosaka: katsu ramen at Naraokaya, where it is said to have started (11:00 to 22:00, closed Sundays). If you are up early, the 7:40 bus makes the 9:00 ride and the 10:22 bus to Kosaka, for a slower afternoon there."
    },
    {
     "id": "odate-dome",
     "title": "Akita dogs, Jukai Dome and a slow Odate day",
     "places": [
      "akita-inu-no-sato",
      "odate-jukai-dome"
     ],
     "walk": "about 4 km",
     "pace": "gentle",
     "note": "Spare day. The dog room is closed Mondays, so see the dogs today if you arrived on a Monday. If rain is forecast for the railbike day, swap the two plans. Dome hours not checked."
    }
   ],
   "arriveFrom": {
    "juniko": {
     "title": "Tsuru no Maihashi, car back, train to Odate",
     "places": [
      "tsugaru-tsuru-no-maihashi",
      "tsugaru-sannai-maruyama"
     ],
     "walk": "about 4 km",
     "pace": "medium",
     "note": "Leave Furofushi at 9:00. Then Tsuru no Maihashi Bridge. Car back at Shin-Aomori about 11:58 (due by 13:30). Then Sannai-Maruyama Site, about 8 min away by car (taxi or bus, not checked), for about 1.5 h before the 14:08 train. Kamegaoka is left out because its guidance room is closed on Mondays, so only the outdoor site would be open. Compared with the other version you give up: Takayama Inari Shrine.",
     "extras": [
      "tsugaru-kamegaoka",
      "takayama-inari",
      "tsugaru-wakayama-shijimi"
     ],
     "more": "Last morning with your friends. The Kamegaoka Jomon site, where the goggle-eyed dogu was found (outdoors only on Mondays), and Takayama Inari, then shijimi clam ramen at Lake Jusan if you want an early lunch (it opens at 10:00 and is a short way north), then the long wooden bridge at Tsuruta. Car back at Shin-Aomori by about 13:30. With two hours before your train, the Sannai-Maruyama Jomon site is a short taxi ride from Shin-Aomori. Friends: Hayabusa 14:17 to Tokyo 17:32, or 13:16 to Narita Airport 17:54 if the car is back by about 12:45 (skip the ramen). You: Limited Express Tsugaru 44 at 16:03, Odate 17:09 (December 2026 timetable). Torimeshi near the station for dinner.",
     "version": {
      "label": "9:00 start",
      "start": "9:00",
      "gives": [
       "Takayama Inari Shrine"
      ]
     },
     "alt": {
      "id": "odate-from-juniko-early",
      "label": "Early start, 8:00",
      "title": "Tsuru no Maihashi, Takayama Inari, car back, train to Odate",
      "places": [
       "tsugaru-tsuru-no-maihashi",
       "takayama-inari",
       "tsugaru-sannai-maruyama"
      ],
      "extras": [
       "tsugaru-kamegaoka",
       "tsugaru-wakayama-shijimi"
      ],
      "note": "Leave Furofushi at 8:00. Then Tsuru no Maihashi Bridge, Takayama Inari Shrine. Car back at Shin-Aomori about 12:55 (due by 13:30). That leaves about 40 min at Sannai-Maruyama Site before the 14:08 train, or take the 16:03 Tsugaru 44 (¥2,690) for a longer visit. Nothing is left out compared with the other version.",
      "more": "Last morning with your friends. The Kamegaoka Jomon site, where the goggle-eyed dogu was found (outdoors only on Mondays), and Takayama Inari, then shijimi clam ramen at Lake Jusan if you want an early lunch (it opens at 10:00 and is a short way north), then the long wooden bridge at Tsuruta. Car back at Shin-Aomori by about 13:30. With two hours before your train, the Sannai-Maruyama Jomon site is a short taxi ride from Shin-Aomori. Friends: Hayabusa 14:17 to Tokyo 17:32, or 13:16 to Narita Airport 17:54 if the car is back by about 12:45 (skip the ramen). You: Limited Express Tsugaru 44 at 16:03, Odate 17:09 (December 2026 timetable). Torimeshi near the station for dinner.",
      "gives": [],
      "start": "8:00",
      "startAt": "8:00",
      "carBackAt": "12:55",
      "afterCar": [
       "tsugaru-sannai-maruyama"
      ]
     },
     "startAt": "9:00",
     "carBackAt": "11:58",
     "afterCar": [
      "tsugaru-sannai-maruyama"
     ]
    },
    "mutsu": {
     "title": "Mutsu to Shin-Aomori, car back, train to Odate",
     "places": [],
     "pace": "gentle",
     "note": "About 2 h from Mutsu to Shin-Aomori, car back by about 14:00. Tsugaru 44 at 16:03, Odate 17:09 (December 2026 timetable)."
    }
   }
  },
  "hirosaki": {
   "arrive": {
    "title": "Maekawa buildings walk",
    "places": [
     "hirosaki-city-hall",
     "hirosaki-civic-hall",
     "hirosaki-59bank",
     "hirosaki-brick-museum"
    ],
    "walk": "about 6 km",
    "pace": "medium",
    "note": ""
   },
   "days": [
    {
     "id": "hirosaki-takayama",
     "title": "Takayama Inari and Tachineputa",
     "places": [
      "tsugaru-railway",
      "goshogawara-tachineputa",
      "takayama-inari"
     ],
     "walk": "about 8 km",
     "pace": "full",
     "leg": "day-takayama-inari-9",
     "avoid": [
      0,
      6
     ],
     "note": "Leave the hotel for the 10:21 Gono Line from Hirosaki (Goshogawara 11:04). The Tachineputa museum and the Tsugaru Railway station while you wait, then the 12:05 bus to Takayama Jinja Iriguchi (12:51) and the 3.3 km walk to the shrine. Bus back 16:07, then a bus and the Ou Line get you to Hirosaki at 19:07, the same as with an early start.",
     "skipIf": {
      "stage": "r4",
      "opts": [
       "loop",
       "railbike"
      ]
     },
     "more": "Some runs skip weekends. With an early start the 06:47 train makes the 09:45 bus, but the bus back is still the 16:07."
    },
    {
     "id": "hirosaki-kuroishi",
     "title": "Kuroishi Komise and the Owani Line",
     "places": [
      "kuroishi-komise",
      "kuroishi-kurayoshi",
      "kuroishi-narumi-jozo"
     ],
     "walk": "about 5 km",
     "pace": "gentle",
     "leg": "day-kuroishi-owani",
     "note": "Lunch: Kuroishi tsuyu yakisoba at Kurayoshi (last order 14:30, closed Wednesdays). The Kikunoi sake brewery shop is in the same streets (weekdays 8:00 to 17:00). Kokeshi option: paint your own at the Tsugaru Kokeshi Kan, about 8 km east at the Kuroishi hot spring villages (from ¥1,500, 9:00 to 17:00)."
    },
    {
     "id": "hirosaki-tsugaru",
     "title": "Tsugaru Railway and Kizukuri",
     "places": [
      "goshogawara-tachineputa",
      "tsugaru-railway",
      "kanagi-shamisen-hall",
      "kanagi-melos-shokudo",
      "kizukuri-station",
      "kizukuri-karuko"
     ],
     "walk": "about 4 km",
     "pace": "medium",
     "leg": "day-goshogawara-tsugaru-9",
     "note": "Leave the hotel for the 10:21 Gono Line from Hirosaki (Goshogawara 11:04). The Tachineputa museum while you wait, then the 12:00 Tsugaru Railway to Kanagi (12:25): lunch at Melos Shokudo and a live set at the Shamisen Hall. Back on the 13:56, then the 15:11 Resort Shirakami to Kizukuri (15:17) for the dogu station and the Karuko museum (to 16:00). The 16:35 Gono Line gets you back to Hirosaki at 17:37.",
     "more": "At Kanagi: live Tsugaru shamisen at the Shamisen Hall, 5 sets a day of 20 min (¥600, 9:00 to 16:00), and lunch next door at Melos Shokudo (meals 11:00 to 15:00). At Kizukuri: the small Karuko Jomon museum (9:00 to 16:00, closed Mondays). Trains are few, see Move. The Resort Shirakami ran on the Friday search but not on the Wednesday one, so check it runs on your day (Move has a bus instead)."
    }
   ],
   "alts": {
    "hirosaki-takayama": [
     "hirosaki-kuroishi",
     "hirosaki-tsugaru"
    ]
   },
   "arriveFrom": {
    "odate": {
     "title": "Akita dogs in the morning, then Hirosaki and the Maekawa walk",
     "places": [
      "akita-inu-no-sato",
      "hirosaki-castle",
      "hirosaki-fujita-garden",
      "hirosaki-city-hall",
      "hirosaki-civic-hall"
     ],
     "walk": "about 6 km",
     "pace": "medium",
     "note": "Akita dogs from 9:30, when the viewing room opens, then the 11:34 train to Hirosaki (12:18). Drop the bags at the hotel and have lunch, then Hirosaki Castle, Fujita Memorial Garden across the road and the Maekawa city hall and civic hall (castle and garden tickets until 16:30).",
     "extras": [
      "hirosaki-59bank",
      "hirosaki-brick-museum"
     ],
     "more": "The dog room is closed Mondays, so Wed 2 Jun works. Odate to Hirosaki is about an hour by train. Hirosaki Castle grounds sit across from the Maekawa city hall (Honmaru ¥320, tickets until 16:30, the keep is closed inside until 2033). Check the dog room hours on its card. Fujita Memorial Garden is across the road from the castle (¥320, tickets until 16:30), with a tea room in its Western house (9:30 to 16:30). Lacquer option: polish Tsugaru-nuri chopsticks at Neputa Village by the north side of the castle (¥3,000, book by the day before)."
    },
    "juniko": {
     "title": "Tsuru no Maihashi, car back, train to Hirosaki",
     "places": [
      "tsugaru-tsuru-no-maihashi",
      "hirosaki-city-hall",
      "hirosaki-civic-hall"
     ],
     "walk": "about 3 km",
     "pace": "medium",
     "note": "Leave Furofushi at 9:00. Then Tsuru no Maihashi Bridge. Car back at Shin-Aomori about 11:58 (due by 13:30). Then the train to Hirosaki for Hirosaki City Hall and Hirosaki Civic Hall. Kamegaoka is left out because its guidance room is closed on Mondays, so only the outdoor site would be open. Compared with the other version you give up: Takayama Inari Shrine.",
     "extras": [
      "tsugaru-kamegaoka",
      "takayama-inari",
      "tsugaru-wakayama-shijimi"
     ],
     "more": "Kamegaoka and Takayama Inari, shijimi ramen at Lake Jusan if you want it, the Tsuruta bridge. Car back at Shin-Aomori by about 13:30, then the local train 14:53 to Hirosaki 15:41 (December 2026 timetable). An evening walk past the Maekawa buildings (city hall and civic hall) after check-in.",
     "version": {
      "label": "9:00 start",
      "start": "9:00",
      "gives": [
       "Takayama Inari Shrine"
      ]
     },
     "alt": {
      "id": "hirosaki-from-juniko-early",
      "label": "Early start, 8:00",
      "title": "Tsuru no Maihashi, Takayama Inari, car back, train to Hirosaki",
      "places": [
       "tsugaru-tsuru-no-maihashi",
       "takayama-inari",
       "hirosaki-city-hall",
       "hirosaki-civic-hall"
      ],
      "extras": [
       "tsugaru-kamegaoka",
       "tsugaru-wakayama-shijimi"
      ],
      "note": "Leave Furofushi at 8:00. Then Tsuru no Maihashi Bridge, Takayama Inari Shrine. Car back at Shin-Aomori about 12:55 (due by 13:30). Then the train to Hirosaki for Hirosaki City Hall and Hirosaki Civic Hall. Nothing is left out compared with the other version.",
      "more": "Kamegaoka and Takayama Inari, shijimi ramen at Lake Jusan if you want it, the Tsuruta bridge. Car back at Shin-Aomori by about 13:30, then the local train 14:53 to Hirosaki 15:41 (December 2026 timetable). An evening walk past the Maekawa buildings (city hall and civic hall) after check-in.",
      "gives": [],
      "start": "8:00",
      "startAt": "8:00",
      "carBackAt": "12:55",
      "afterCar": [
       "hirosaki-city-hall",
       "hirosaki-civic-hall"
      ]
     },
     "startAt": "9:00",
     "carBackAt": "11:58",
     "afterCar": [
      "hirosaki-city-hall",
      "hirosaki-civic-hall"
     ]
    },
    "mutsu": {
     "title": "Mutsu to Shin-Aomori, car back, train to Hirosaki",
     "places": [],
     "pace": "gentle",
     "note": "About 2 h to Shin-Aomori, car back by about 14:00, then the 14:53 local train to Hirosaki 15:41."
    }
   }
  },
  "hachinohe": {
   "arrive": {
    "title": "Aomori stop, Wa Rasse and Hakkoda Maru",
    "places": [
     "aomori-nokkedon",
     "aomori-warasse",
     "aomori-hakkodamaru",
     "hachinohe-miroku"
    ],
    "walk": "about 4 km",
    "pace": "medium",
    "leg": "hirosaki-aomori-hachinohe",
    "note": "Lockers at Aomori Station (not checked). Breakfast or an early lunch: nokke-don at the Aomori Gyosai Center, about 300 m from the station (7:00 to 16:00, closed Tuesdays, 12 tickets ¥2,200). Mutsu Bay scallops are in season from May to August."
   },
   "arriveFrom": {
    "tsugaru": {
     "title": "Kawabe, Aomori stop, then Hachinohe",
     "places": [
      "aomori-warasse",
      "aomori-hakkodamaru",
      "hachinohe-miroku"
     ],
     "walk": "about 4 km",
     "pace": "medium",
     "leg": "tsugaru-aomori-hachinohe",
     "note": "Goshogawara 9:28, 3 min change at Kawabe, Aomori 10:37. Rapid 14:39 from Aomori to Hachinohe 16:01 (Aoimori Railway).",
     "luggage": "Lockers at Aomori Station (not checked)."
    },
    "shimokita": {
     "title": "Rapid Shimokita to Hachinohe",
     "places": [
      "hachinohe-miroku"
     ],
     "walk": "about 2 km",
     "pace": "gentle",
     "note": "Shimokita 10:26, Hachinohe 11:58 (December 2026 timetable, ¥2,820). Miroku Yokocho for dinner."
    }
   },
   "days": [
    {
     "id": "hachinohe-sunday",
     "title": "Kabushima, the Tanesashi coast and a Hako Shokudo lunch",
     "places": [
      "hachinohe-kabushima",
      "hachinohe-hako-shokudo",
      "tanesashi-coast"
     ],
     "walk": "about 10 km",
     "pace": "full",
     "leg": "day-tatehana-tanesashi-9",
     "needs": [
      0
     ],
     "note": "Walk to Hon-Hachinohe Station for the 09:37 Hachinohe Line train to Same (09:50). Kabushima first, then on to Tanesashi along the coast trail on foot, by the 12:05 Umineko-go bus from Kabushima Kaihin Koen (12:31) or by the 12:46 train from Same (12:57). Lunch at Hako Shokudo by the Tanesashi lawn (last order 15:15), then the lawn. Back by a city bus at 15:19 from Minamihama (Hon-Hachinohe 16:41), the Umineko-go bus or the 18:08 train. Compared with the other version you give up: the Tatehana Sunday market.",
     "extras": [],
     "more": "Tatehana runs Sundays from sunrise to about 8:30. 2027 dates not out. Lunch at Hako Shokudo by the Tanesashi lawn (11:00 to 16:00, last order 15:15, sea urchin bowls). If the weather turns, the Korekawa Jomon Museum has the praying dogu, a National Treasure (¥250, last entry 16:30, closed Mondays).",
     "warn": {
      "left": [
       "hachinohe-tatehana"
      ],
      "adds": [
       "hachinohe-tatehana"
      ],
      "early": "5:45"
     },
     "version": {
      "label": "9:00 start",
      "start": "9:00",
      "gives": [
       "Tatehana Sunday market"
      ]
     },
     "alt": {
      "id": "hachinohe-sunday-early",
      "label": "Early start, about 5:45 from the hotel",
      "title": "Tatehana Sunday market, Kabushima, Tanesashi",
      "places": [
       "hachinohe-tatehana",
       "hachinohe-kabushima",
       "hachinohe-hako-shokudo",
       "tanesashi-coast"
      ],
      "extras": [],
      "leg": "day-tatehana-tanesashi",
      "gives": [],
      "warn": null,
      "more": "Tatehana runs Sundays from sunrise to about 8:30. 2027 dates not out. Lunch at Hako Shokudo by the Tanesashi lawn (11:00 to 16:00, last order 15:15, sea urchin bowls). If the weather turns, the Korekawa Jomon Museum has the praying dogu, a National Treasure (¥250, last entry 16:30, closed Mondays).",
      "note": "Leave the hotel about 5:45 for the 05:55 Isaba-go market bus from Jusannichimachi (Tatehana 06:11). The market runs from sunrise to about 9:00. Then the 09:44 train from Mutsu-Minato to Same (09:50), and the rest is the same as the 9:00 start: Kabushima, the coast to Tanesashi and lunch at Hako Shokudo by the lawn.",
      "startAt": "5:45"
     }
    },
    {
     "id": "hachinohe-town",
     "title": "Hacchi, art museum and Marient",
     "places": [
      "hachinohe-hacchi",
      "hachinohe-art-museum",
      "hachinohe-marient"
     ],
     "walk": "about 5 km",
     "pace": "gentle",
     "note": "Rain-proof day. Art museum closed Tuesdays."
    }
   ],
   "leave": [
    {
     "title": "Mutsuminato morning market",
     "places": [
      "hachinohe-mutsuminato"
     ],
     "note": "Mon to Sat from 3:00. Closed Sundays."
    }
   ]
  },
  "ichinoseki": {
   "arrive": {
    "title": "Morioka wanko soba stop",
    "places": [
     "morioka-azumaya-ekimae|morioka-azumaya-honten"
    ],
    "walk": "about 2 km",
    "pace": "medium",
    "leg": "hachinohe-morioka-ichinoseki",
    "note": "Azumaya Ekimae by the station is closed Tuesdays, so on a Tuesday the plan uses Azumaya Honten in town instead. Use the station lockers.",
    "luggage": "Morioka Station lockers (not checked)."
   },
   "arriveFrom": {
    "towada": {
     "title": "Bus to Shichinohe-Towada, wanko soba in Morioka",
     "places": [
      "morioka-azumaya-ekimae|morioka-azumaya-honten"
     ],
     "walk": "about 2 km",
     "pace": "medium",
     "leg": "towada-shichinohe-ichinoseki",
     "note": "Bus 11:42 to Shichinohe-Towada 12:20, then Hayabusa 20 at 12:54 to Morioka 13:44 (book a seat on Eki-net). Tuesday, so Azumaya Honten in town (Ekimae is closed Tuesdays). Its lunch hours end at 15:00 (Jan 2026 listing), so go straight there. Yamabiko 64 at 16:08 reaches Ichinoseki 16:48, or Yamabiko 62 at 15:08 (15:48) if lunch is quick.",
     "luggage": "Morioka Station lockers (not checked)."
    },
    "hachinohe": {
     "title": "Morioka wanko soba, then Chuson-ji in Hiraizumi",
     "places": [
      "morioka-azumaya-ekimae|morioka-azumaya-honten",
      "hiraizumi-chusonji"
     ],
     "walk": "about 5 km",
     "pace": "full",
     "leg": "hachinohe-morioka-ichinoseki-9",
     "note": "Leave the hotel for the 10:17 Hayabusa from Hachinohe (Morioka 10:45). Wanko soba at Azumaya from 11:00, then the 13:08 Yamabiko to Ichinoseki (13:48). Leave the case at the hotel by the station and take the 14:42 train to Hiraizumi (14:49) for about 1.5 h at Chuson-ji and the Konjikido (tickets stop 16:50). The walk up from the station is about 30 min each way (map estimate), or take the loop bus. Back on the 17:16 or the 18:23.",
     "luggage": "Leave the case at the hotel by Ichinoseki Station before the Hiraizumi train (storage before check-in not checked).",
     "extras": [
      "hachinohe-mutsuminato"
     ],
     "more": "Wanko soba by Morioka station (Azumaya Ekimae is closed Tuesdays, then the plan uses Azumaya Honten in town). Chuson-ji and the Konjikido golden hall: 8:30 to 17:00, tickets stop 10 min before, ¥1,000, and it needs 2 to 3 h. The hotel is by Ichinoseki Station (if you pick the Matakitai house instead, ask ahead for its free pickup). For cold noodles instead of wanko soba, Shokudoen calls itself the birthplace of Morioka reimen (lunch from 11:30, closed the 1st and 3rd Tuesdays). If you are up early: the Mutsuminato Station morning market (Mon to Sat to 12:00), then the 09:44 train from Mutsu-Minato to Hachinohe (09:59) for the Hayabusa.",
     "warn": {
      "left": [
       "hachinohe-mutsuminato"
      ],
      "adds": [
       "hachinohe-mutsuminato"
      ],
      "early": "7:45"
     },
     "transferLeg": "hachinohe-morioka-ichinoseki-9",
     "noLeave": true
    }
   },
   "days": [
    {
     "id": "ichinoseki-geibikei",
     "title": "Geibikei boat and the Crushed Stone Factory",
     "places": [
      "geibikei",
      "tohoku-saiseki",
      "geibikei-resthouse"
     ],
     "walk": "about 4 km",
     "pace": "medium",
     "leg": "day-geibikei-saiseki",
     "avoid": [
      1
     ],
     "note": "Crushed Stone Factory closed Mondays. Lunch by the gorge: the salt-grilled ayu set at Geibi Rest House (11:30 to 14:00, irregular closing days). Lunch is tight: the 11:00 boat is back about 12:30, so you have about 30 min before the 13:06 train. For a slower lunch, stay by the gorge and take the 15:08 to Rikuchu-Matsukawa for the factory (last entry 16:30), then the 17:54 back to Ichinoseki (18:24)."
    },
    {
     "id": "ichinoseki-hiraizumi",
     "title": "Hiraizumi half day",
     "places": [
      "hiraizumi-chusonji"
     ],
     "walk": "about 5 km",
     "pace": "gentle",
     "leg": "day-hiraizumi"
    },
    {
     "id": "ichinoseki-yamadera",
     "title": "Yamadera far day",
     "places": [
      "yamadera"
     ],
     "walk": "about 4 km with steps",
     "pace": "full",
     "leg": "day-yamadera"
    }
   ],
   "alts": {
    "ichinoseki-geibikei": [
     "ichinoseki-hiraizumi",
     "ichinoseki-yamadera"
    ]
   }
  },
  "yaizu": {
   "arrive": {
    "title": "Long ride south, Rairaitei dinner in Fujieda",
    "places": [
     "yaizu-station",
     "fujieda-rairaitei",
     "fujieda-izumi-fireflies"
    ],
    "walk": "about 2 km",
    "pace": "light",
    "note": "Rairaitei Fujieda is closed Tuesdays. After dinner, if the weather is kind: fireflies at Izumi no Hiroba in Rengejiike Park, about 2.3 km north of Rairaitei. The season is about late May to mid June."
   },
   "days": [
    {
     "id": "yaizu-port",
     "title": "Ogawa port morning and katsuo tataki lunch",
     "places": [
      "ogawa-port",
      "yaizu-uogashi-shokudo",
      "yaizu-port",
      "yaizu-nagisa",
      "yaizu-sakana-center",
      "yaizu-marumata"
     ],
     "walk": "about 7 km",
     "pace": "medium",
     "leg": "day-yaizu-port",
     "note": "Nagisa: order the まぐろ・かつお刺身定食 (¥1,950), which includes katsuo no tataki. Weekday last order 14:30. May is the classic month for first bonito, so the katsuo tataki is in season. Kuro hanpen, the grey fish cake of Shizuoka oden, from the Marumata shop (10:00 to 16:00, closed Wednesdays and Sundays). Afternoon options: Hanazawa no Sato, a hamlet of old wooden houses about 5 km north of Yaizu Station, so a taxi. Or the Gyokuro no Sato tea room in Okabe (¥510 with gyokuro or matcha and a sweet, 9:30 to 17:00)."
    },
    {
     "id": "yaizu-cars",
     "title": "Yamaha and Suzuki museums on the Tokaido Line",
     "places": [
      "yaizu-yamaha-cp",
      "yaizu-suzuki-plaza"
     ],
     "walk": "about 4 km",
     "pace": "medium",
     "needs": [
      2,
      3,
      4,
      5
     ],
     "note": "West from Yaizu on the JR Tokaido Line: Mikuriya for Yamaha Communication Plaza (about 15 min walk, free, open on Yamaha working days 9:00 to 17:00), then Takatsuka, one stop past Hamamatsu, for Suzuki Plaza (about 10 min walk, free, booking needed, closed Mondays). Train times and fares not checked yet."
    }
   ]
  },
  "ito": {
   "arrive": {
    "title": "Atami stop, then the original Hatoya",
    "places": [
     "atami-kinomiya",
     "atami-kamatsuru",
     "atami-kiunkaku",
     "ito-station",
     "ito-hatoya"
    ],
    "walk": "about 3 km",
    "pace": "gentle",
    "leg": "yaizu-ito",
    "note": "Hatoya shuttle from Ito Station every 30 min, 12:30 to 17:00. Arrive early for the bath and the building. Optional: Mentai Park Izu is about 1.5 km from Izu-Nitta Station on the Sunzu Line from Mishima, which you pass on the way. Open 9:30 to 17:30 on weekdays and 9:00 to 18:00 on weekends, free entry. It adds about 2 h (judgement), so it costs the early Hatoya bath. The Mentai Park Ito shop (10:00 to 16:30) is a taxi ride from Hatoya, today or before you leave tomorrow. Unagi option at Mishima instead: Sakuraya (founded 1856, its site has a page on its charcoal), about 0.9 km from JR Mishima, 11:00 to 20:00, closed Wednesdays. It does not sell eel-bone crackers (hone senbei). Car fans: the Showa Motorcycle Museum (昭和自動二輪博物館) is near Shuzenji, at the end of the same Sunzu Line. Open 10:00 to 16:00 (last entry 15:30), closed Tuesdays, weekend price ¥2,500, weekday price not checked. It takes the afternoon, so it costs Atami or the early Hatoya bath. In Atami: the giant camphor at Kinomiya Shrine, one stop up the Ito Line, and a dried fish lunch at Kamatsuru (last order 14:00, closed Wednesdays and the 1st and 3rd Thursdays). Ito's New Summer Orange is harvested in May and June."
   },
   "days": [],
   "leave": [
    {
     "title": "Tokaikan and Matsukawa",
     "places": [
      "ito-tokaikan",
      "ito-matsukawa"
     ],
     "note": "Before the train to Tokyo."
    }
   ],
   "arriveFrom": {
    "choshi": {
     "title": "Choshi to Ito, the original Hatoya",
     "places": [
      "ito-station",
      "ito-hatoya"
     ],
     "walk": "about 2 km",
     "pace": "gentle",
     "note": "Choshi 09:21, change at Chiba (5 min) to the Narita Express and at Yokohama to Odoriko 9, Ito 13:44 (December 2026 timetable, ¥6,660). Hatoya shuttle from Ito Station every 30 min, 12:30 to 17:00."
    }
   }
  },
  "tokyo": {
   "arrive": {
    "title": "Ito to Tokyo, check in",
    "places": [
     "tokyo-monzen-nakacho",
     "tokyo-fukagawa-edo-museum",
     "tokyo-fukagawa-fudodo"
    ],
    "walk": "about 3 km",
    "pace": "light",
    "leg": "ito-tokyo",
    "note": "Near the hotel after check-in: the Fukagawa Edo Museum (last entry 16:30, closed the 2nd and 4th Mondays, so today rather than Monday) and the 17:00 goma fire ritual at Fukagawa Fudodo. It is tight after the 14:49 train. Drop the case at the hotel and walk to the museum (about 16 min), then leave it by about 16:40 for the Fudodo (about 15 min on foot, both map estimates). If the train runs late, see the museum on Sunday instead."
   },
   "days": [
    {
     "id": "tokyo-yanaka",
     "title": "Yanaka, Nezu, Sendagi and Ueno modernism",
     "places": [
      "tokyo-yanaka",
      "tokyo-hakusan-hydrangea",
      "tokyo-nmwa",
      "tokyo-unatetsu",
      "tokyo-ilcl"
     ],
     "walk": "about 9 km",
     "pace": "medium",
     "note": "National Museum of Western Art is closed Mondays. Tokyo Bunka Kaikan opposite is closed for renovation until fiscal 2028. Hakusan hydrangea dates for 2027 not out. Dinner: Asakusa Unatetsu, about 2 km from Ueno (map pins). Eel grilled over binchotan, with bone crackers (hone senbei, ¥630). Hours not checked. It takes online bookings. The International Library of Children's Literature in Ueno Park is a free stop (9:30 to 17:00)."
    },
    {
     "id": "tokyo-east",
     "title": "Fukagawa, Kiyosumi and Tateishi",
     "places": [
      "tokyo-monzen-nakacho",
      "tokyo-kiyosumi",
      "tokyo-tateishi",
      "tokyo-yamamoto-tei"
     ],
     "walk": "about 8 km",
     "pace": "medium",
     "note": "Kachidoki Bridge museum fits only a Tue, Thu, Fri or Sat. From Tateishi, Shibamata is a short Keisei ride: Yamamoto-tei (¥100, matcha over the garden, closed the 3rd Tuesday) and Taishakuten temple."
    },
    {
     "id": "tokyo-biryani",
     "title": "Jinbocho kissaten, waterworks museum, Biryani Osawa dinner",
     "places": [
      "tokyo-jinbocho",
      "tokyo-waterworks-museum",
      "tokyo-biryani-osawa",
      "tokyo-origami-kaikan",
      "tokyo-kanda-yabu"
     ],
     "walk": "about 6 km",
     "pace": "medium",
     "needs": [
      2,
      3,
      4,
      5
     ],
     "note": "Dine-in dinner Tue to Fri. Booking opens 7 days ahead at 00:00 JST. Near Jinbocho: the Origami Kaikan paper shop and gallery in Yushima (closed Sundays and holidays) and lunch at Kanda Yabu Soba (closed Wednesdays).",
     "extras": [
      "tokyo-shimbashi-ekimae"
     ]
    },
    {
     "id": "tokyo-west",
     "title": "Koenji streets and St Mary's Cathedral",
     "places": [
      "tokyo-st-marys",
      "tokyo-higo-hosokawa",
      "tokyo-koenji",
      "tokyo-kosugiyu"
     ],
     "walk": "about 8 km",
     "pace": "medium",
     "note": "Start at St Mary's Cathedral (from 9:00) and Higo-Hosokawa Garden just below it, then Koenji for the afternoon. End the day at Kosugi-yu, a 1933 public bath (weekdays from 14:00, closed Thursdays, ¥600)."
    },
    {
     "id": "tokyo-bay",
     "title": "Tsurumi Line and Kawasaki Marien",
     "places": [
      "tokyo-tsurumi-line",
      "kawasaki-marien"
     ],
     "walk": "about 5 km",
     "pace": "medium"
    },
    {
     "id": "tokyo-gcans",
     "title": "G-Cans tour (if booked)",
     "places": [
      "tokyo-gcans"
     ],
     "pace": "medium",
     "leg": "day-tokyo-gcans"
    },
    {
     "id": "tokyo-nissan-yokohama",
     "title": "Nissan in Yokohama: Engine Museum and HQ Gallery",
     "places": [
      "tokyo-nissan-engine-museum",
      "tokyo-nissan-hq-gallery"
     ],
     "walk": "about 4 km",
     "pace": "light",
     "needs": [
      1,
      2,
      3,
      4,
      5
     ],
     "note": "Engine Museum weekdays 10:00 to 16:00 (last entry 15:30), free, about 17 min walk from Shin-Koyasu. Then the HQ Gallery by Yokohama Station, weekdays to 18:00. In central Tokyo, NISSAN CROSSING in Ginza and SUBARU STAR SQUARE in Ebisu are open daily."
    },
    {
     "id": "tokyo-nissan-zama",
     "title": "Nissan Heritage Collection, then Isuzu Plaza (if booked)",
     "places": [
      "tokyo-nissan-heritage",
      "tokyo-isuzu-plaza"
     ],
     "walk": "about 3 km",
     "pace": "medium",
     "needs": [
      2,
      3,
      4,
      5
     ],
     "note": "Both need bookings. Heritage tour check-in 9:30 from Minami-Rinkan by bus. Then south on the same Odakyu Enoshima Line to Shonandai and the free Isuzu shuttle. Isuzu last entry 15:30, closed Sundays and Mondays."
    },
    {
     "id": "tokyo-kachidoki",
     "title": "Kachidoki Bridge museum and Tsukishima",
     "places": [
      "tokyo-kachidoki"
     ],
     "pace": "gentle",
     "avoid": [
      0,
      1,
      3
     ]
    }
   ]
  },
  "choshi": {
   "arrive": {
    "title": "Sawara to Choshi, Choshi Dentetsu",
    "places": [
     "choshi-dentetsu",
     "choshi-tokawa"
    ],
    "walk": "about 5 km",
    "pace": "medium",
    "note": "Short train from Sawara. Ride to Tokawa in the afternoon light."
   },
   "arriveFrom": {
    "narita": {
     "title": "Narita unagi, Sawara canal walk, then Choshi",
     "places": [
      "narita-t1",
      "narita-kawatoyo",
      "sawara-station",
      "sawara-koboriya",
      "sawara-ono-canal",
      "sawara-ino-museum",
      "sawara-ino-house",
      "sawara-mitsubishikan"
     ],
     "walk": "about 4 km",
     "pace": "medium",
     "note": "Land 08:55. Allow 1 h for immigration and bags. The JR route to Sawara changes trains at Narita anyway, so step out there for an early lunch at Kawatoyo (opens 10:00, open daily, 9 min on foot from JR Narita). Order unagi with the bone crackers (hone senbei, ¥600). The shop does not say it grills over charcoal, only Tabelog does. Lockers at JR Narita not checked, so plan to roll the case there. Then JR Narita to Sawara about 30 min. Koboriya kelp soba is now an optional snack (closed Wednesdays). Walk the canal until about 15:30, then Sawara to Choshi about 55 min. Hotel Sunrise Choshi is 5 min on foot from Choshi Station. If you still have energy, ride Choshi Dentetsu to Tokawa for the evening light.",
     "luggage": "Case in a large multi eCube locker at JR Sawara Station, outside the gate by the ticket machines. IC card (Suica), QR or credit card only. Backup: the tourist information center counter until 16:30, cash. Both from a third-party page (Aug 2026)."
    },
    "ichinoseki": {
     "title": "Shinkansen to Sawara, canal walk, then Choshi",
     "places": [
      "sawara-station",
      "sawara-ono-canal",
      "sawara-ino-museum",
      "sawara-ino-house",
      "choshi-dentetsu"
     ],
     "walk": "about 5 km",
     "pace": "medium",
     "note": "Leave the hotel for the 09:49 Hayabusa from Ichinoseki, Sawara 14:11 (changes at Tokyo and Narita). The large lockers at Sawara Station take IC cards only. The Ino Tadataka Museum (enter by about 16:00) and the canal walk, with the boat if the water allows (to 16:30). Then the 17:09 train to Choshi (18:01).",
     "more": "The Ono River sightseeing boat runs 10:00 to 16:30 in June, adults ¥1,300, and stops in high or low water. Choshi's nyubai iwashi, the rich rainy-season sardines, are in season in June and July. With an early start, Hayabusa 106 at 08:48 reaches Sawara at 13:20.",
     "transferLeg": "ichinoseki-choshi-rail-9",
     "transferNote": "Hayabusa 108 at 09:49, Sawara 14:11, ¥14,820 (Yahoo! Transit, December 2026 timetable and fares, checked 12 Dec 2026). Walk Sawara with the case in a locker, then the 17:09 train to Choshi (18:01), ¥720."
    }
   },
   "days": [
    {
     "id": "choshi-coast",
     "title": "Yamasa, Choshi Dentetsu, Inubosaki and Tokawa",
     "places": [
      "choshi-yamasa",
      "choshi-dentetsu",
      "choshi-inubosaki",
      "choshi-byobugaura",
      "choshi-tokawa"
     ],
     "walk": "about 9 km",
     "pace": "full",
     "leg": "day-choshi-9",
     "avoid": [
      0
     ],
     "note": "Walk to the Yamasa tour centre for the 10:00 tour (book 3 days ahead, closed Sundays). Then the 11:17 Choshi Dentetsu from Nakanocho to Tokawa (11:37), Inubosaki lighthouse (last entry 16:30) and the Byobugaura cliffs. Trains back from Inubo at 14:37 and 15:27 (Choshi 14:53 and 15:43).",
     "more": "Yamasa tours start from 9:00 and are closed Sundays. Then ride Choshi Dentetsu out to Inubo and Tokawa. Optional sunrise at Inubosaki: about 4:29 (computed estimate). The cape is about 5 km from the hotel and the first train is likely too late (not checked), so book a taxi the night before."
    }
   ],
   "leave": []
  },
  "sawara": {
   "arrive": {
    "title": "Narita to Sawara, slow canal afternoon",
    "places": [
     "narita-t1",
     "sawara-station",
     "sawara-koboriya",
     "sawara-ono-canal",
     "sawara-ino-museum",
     "sawara-ino-house",
     "sawara-mitsubishikan"
    ],
    "walk": "about 4 km",
    "pace": "gentle",
    "note": "Land 08:55. Allow 1 h for immigration and bags. Leave the case at the Route-Inn front desk before 15:00 check-in (ask when booking). Lunch of kelp soba at Koboriya (closed Wednesdays).",
    "luggage": "Main case to hotel storage, day bag only."
   },
   "days": []
  },
  "zao": {
   "arrive": {
    "title": "One Shinkansen north, a stop of your choice, Togatta onsen",
    "places": [
     "narita-t1",
     "zao-katta-mine-satomiya"
    ],
    "walk": "about 2 km",
    "pace": "gentle",
    "note": "Car from the station office about 14:45, at the inn by about 17:45. Pick one or two of the optional stops, each with the time it adds. Last entries: Miyagi Zao Kokeshi Museum 15:30, Zao Fox Village 16:00, Shiroishi Castle 16:30. Yajiro Kokeshi Village and the Zao Dairy Center close at 17:00.",
    "luggage": "Everything rides in the car until Shin-Aomori.",
    "extras": [
     "zao-shiroishi-castle",
     "zao-fox-village",
     "zao-yajiro-kokeshi",
     "zao-kokeshi-museum",
     "zao-dairy-center",
     "zao-zaimokuiwa",
     "zao-kamasaki-onsen",
     "zao-hasegawaya-tofu",
     "zao-togatta-onsen"
    ],
    "more": "Land 08:55. Skyliner 118 at 11:15 and Yamabiko 61 from Ueno, Shiroishi-Zao 14:23 (December 2026 timetable, platforms in Move). Car from the station office. Closest to the station is Shiroishi Castle, rebuilt in wood in 1995 (¥400, last entry 16:30). Zao Fox Village (¥1,500, last entry 16:00) is closed on Wednesdays, so a Tuesday works. At Yajiro Kokeshi Village you can watch the makers and paint your own doll (¥1,000, open to 17:00, closed Wednesdays). Bath at Kami-no-Yu and an early night. The Katta-mine village shrine, where the Zao mountain god spends the winter, is a 2 min walk from the bath."
   },
   "days": []
  },
  "yonezawa": {
   "arrive": {
    "title": "Okama crater, Yonezawa beef, an Onogawa bath",
    "places": [
     "zao-takimidai",
     "zao-okama",
     "yonezawa-beef-bekoya",
     "yonezawa-higher-tech-school",
     "yonezawa-onogawa-onsen"
    ],
    "walk": "about 4 km",
    "pace": "full",
    "note": "Rough timing, leaving at 9:00: Takimidai Observatory about 9:18, Okama Crater about 10:02, lunch at Yonezawa Gyu DINING Bekoya about 12:22, Former Yonezawa Higher Technical School Main Building about 13:29, Onogawa Onsen about 14:36. At tonight's hotel about 15:48.",
    "extras": [
     "zao-dairy-center",
     "yonezawa-uriwari-sekitei",
     "yonezawa-uesugi-shrine",
     "yonezawa-uesugi-mausoleum"
    ],
    "more": "Cheese and soft serve at the Zao Dairy Center when it opens at 9:00, then up the Echo Line before the midday clouds. Okama from the Highline car park. Down through Zao Onsen to Yonezawa for a beef lunch. On the way, the cut stone walls of the old Uriwari quarry at Takahata are free and add about 25 min of driving. The 1910 engineering school is free to see outside, the inside needs booking ahead. The Uesugi lords lie in wooden mausoleums in a cedar grove 2 km from Uesugi Shrine (¥500, 9:00 to 17:00). A soak at Onogawa to end the day. Snow walls line the Echo Line from its late April opening to about mid May, so some may be left.",
    "warn": {
     "left": [
      "yonezawa-uesugi-shrine",
      "yonezawa-uesugi-mausoleum"
     ],
     "adds": [
      "yonezawa-uesugi-mausoleum",
      "yonezawa-uesugi-shrine"
     ],
     "early": "08:00"
    },
    "startAt": "9:00",
    "endAt": "15:48",
    "times": {
     "zao-takimidai": "9:18",
     "zao-okama": "10:02",
     "yonezawa-beef-bekoya": "12:22",
     "yonezawa-higher-tech-school": "13:29",
     "yonezawa-onogawa-onsen": "14:36"
    }
   },
   "arriveFrom": {
    "narita": {
     "title": "One Shinkansen to Yonezawa, then an easy evening",
     "places": [
      "narita-t1",
      "yonezawa-uesugi-shrine",
      "yonezawa-uesugi-mausoleum",
      "yonezawa-onogawa-onsen"
     ],
     "walk": "about 2 km",
     "pace": "gentle",
     "note": "Rough timing, leaving at 14:45 (car from the station): Uesugi Shrine and Former Uesugi Earl Residence about 14:53, Uesugi Family Mausoleum about 15:59, Onogawa Onsen about 17:00. At tonight's hotel about 18:12.",
     "luggage": "Everything rides in the car until Shin-Aomori.",
     "extras": [],
     "more": "Land 08:55. Skyliner 20 at 11:39 and Tsubasa 139 from Ueno, Yonezawa 15:09 (December 2026 timetable, platforms in Move). Car from the station office, a short look at Uesugi Shrine and the Uesugi mausoleum nearby (¥500, open to 17:00), then a bath at Onogawa.",
     "startAt": "14:45",
     "endAt": "18:12",
     "times": {
      "yonezawa-uesugi-shrine": "14:53",
      "yonezawa-uesugi-mausoleum": "15:59",
      "yonezawa-onogawa-onsen": "17:00"
     }
    }
   },
   "days": []
  },
  "yunokami": {
   "arrive": {
    "title": "Bandai-Azuma Skyline, Jododaira, Goshikinuma, then Ouchijuku",
    "places": [
     "yunokami-jododaira",
     "yunokami-goshikinuma",
     "yunokami-ouchijuku",
     "yunokami-onsen"
    ],
    "walk": "about 5 km",
    "pace": "full",
    "note": "Rough timing, leaving at 9:00: Jododaira and Azuma-Kofuji Crater about 10:17, Goshikinuma Ponds about 12:47, Ouchijuku Thatched Post Town about 14:41, Yunokami Onsen and Thatched Station about 16:32. At tonight's hotel about 16:44.",
    "extras": [
     "yunokami-tsubakuro-valley",
     "yunokami-jurokukyo-sluice",
     "yunokami-misawaya-negisoba"
    ],
    "more": "Over to Fukushima and up the Skyline, past the Tsubakuro Valley bridge, to Jododaira for the crater rim walk. Down to Urabandai for Bishamon-numa, the first Goshikinuma pond, 5 min on foot from the Goshikinuma-iriguchi stop by the visitor center (the whole 3.6 km trail is about 1 h 10 min one way). Then past Lake Inawashiro, where the 1914 Juroku-kyo sluice gate sits on the road. Ouchijuku in the afternoon, quieter as the tour buses leave. The inn is room only: dinner at Gyunyuya Shokudo by Ashinomaki Onsen station, 20 min north (17:00 to 20:00, last entry 19:45, closed Wednesdays), or book the inn 2-meal plan for about ¥8,700 more each. On the A2 dates this night is a Wednesday, so take the meal plan. About 3 h 50 min of driving, or about 3 h 15 min without Goshikinuma. Night at Yunokami, which has a thatched station. Craft option in Aizu-Wakamatsu: a 1 h maki-e lacquer painting session at Suzuzen (from ¥3,500, 2 people or more, book by phone, slots 10:00 to 15:30).",
    "warn": {
     "left": [
      "yunokami-tsubakuro-valley",
      "yunokami-jurokukyo-sluice",
      "yunokami-misawaya-negisoba"
     ],
     "adds": [
      "yunokami-tsubakuro-valley",
      "yunokami-misawaya-negisoba"
     ],
     "early": "08:00"
    },
    "startAt": "9:00",
    "endAt": "16:44",
    "times": {
     "yunokami-jododaira": "10:17",
     "yunokami-goshikinuma": "12:47",
     "yunokami-ouchijuku": "14:41",
     "yunokami-onsen": "16:32"
    }
   },
   "days": []
  },
  "matsunoyama": {
   "arrive": {
    "title": "Kiyotsu Gorge, the Gamou and Hoshitoge terraces, a Matsunoyama bath",
    "places": [
     "matsunoyama-hegi-soba-yoshiya",
     "matsunoyama-kiyotsu-gorge",
     "matsunoyama-gamou-tanada",
     "matsunoyama-hoshitoge",
     "matsunoyama-onsen"
    ],
    "walk": "about 5 km",
    "pace": "full",
    "note": "Rough timing, leaving at 9:00: lunch at Nadai Ki-soba Yoshiya about 11:48, Kiyotsu Gorge Tunnel about 13:01, Gamou rice terraces about 14:40, Hoshitoge Rice Terraces about 15:20, Matsunoyama Onsen about 16:32. At tonight's hotel about 17:36.",
    "extras": [
     "yunokami-to-no-hetsuri",
     "matsunoyama-kyororo",
     "matsunoyama-bijinbayashi",
     "matsunoyama-suzuki"
    ],
    "more": "Back to Ouchijuku at about 7:00 while it is empty, and To-no-hetsuri 10 min away. Expressway Aizu-Wakamatsu to Ojiya (¥4,220). Nishikigoi no Sato, the koi centre in Ojiya, adds about 25 min of driving plus the visit (¥550). Kiyotsu Gorge Tunnel (buy tickets ahead for busy days). Lunch at Yoshiya in Tokamachi for hegi soba, bound with funori seaweed and eaten with mustard (weekday last order 13:30, closed Tuesdays). Kyororo and the beech forest at Matsunoyama, then the Gamou terraces and Hoshitoge for the sunset water mirror. Dinner at Suzuki in the onsen street (17:30 to 21:00, last order 20:30, closed Mondays). It has few seats, so book ahead. Toji BAR at the visitor center (wood-fired pizza to 23:00) is the back-up.",
    "warn": {
     "left": [
      "yunokami-to-no-hetsuri",
      "matsunoyama-kyororo",
      "matsunoyama-bijinbayashi"
     ],
     "adds": [
      "yunokami-to-no-hetsuri",
      "matsunoyama-bijinbayashi"
     ],
     "early": "08:00"
    },
    "startAt": "9:00",
    "endAt": "17:36",
    "times": {
     "matsunoyama-hegi-soba-yoshiya": "11:48",
     "matsunoyama-kiyotsu-gorge": "13:01",
     "matsunoyama-gamou-tanada": "14:40",
     "matsunoyama-hoshitoge": "15:20",
     "matsunoyama-onsen": "16:32"
    }
   },
   "arriveOpt": {
    "yonezawa": {
     "title": "To-no-Hetsuri, Kiyotsu Gorge, the Gamou and Hoshitoge terraces",
     "places": [
      "yunokami-to-no-hetsuri",
      "matsunoyama-hegi-soba-yoshiya",
      "matsunoyama-kiyotsu-gorge",
      "matsunoyama-gamou-tanada",
      "matsunoyama-hoshitoge"
     ],
     "walk": "about 5 km",
     "pace": "full",
     "note": "Rough timing, leaving at 9:00: To-no-Hetsuri Cliffs about 9:26, lunch at Nadai Ki-soba Yoshiya about 12:30, Kiyotsu Gorge Tunnel about 13:43, Gamou rice terraces about 15:22, Hoshitoge Rice Terraces about 16:02. At tonight's hotel about 17:08.",
     "extras": [
      "matsunoyama-kyororo",
      "matsunoyama-bijinbayashi",
      "matsunoyama-suzuki"
     ],
     "more": "Back to Ouchijuku at about 7:00 while it is empty, and To-no-hetsuri 10 min away. Expressway Aizu-Wakamatsu to Ojiya (¥4,220). Nishikigoi no Sato, the koi centre in Ojiya, adds about 25 min of driving plus the visit (¥550). Kiyotsu Gorge Tunnel (buy tickets ahead for busy days). Lunch at Yoshiya in Tokamachi for hegi soba, bound with funori seaweed and eaten with mustard (weekday last order 13:30, closed Tuesdays). Kyororo and the beech forest, then the Gamou terraces and Hoshitoge for the sunset water mirror. Dinner at Suzuki in the onsen street (17:30 to 21:00, last order 20:30, closed Mondays). It has few seats, so book ahead. Toji BAR at the visitor center (wood-fired pizza to 23:00) is the back-up. The Taka-no-Yu public bath is closed on Thursdays, so use the inn bath tonight.",
     "warn": {
      "left": [
       "matsunoyama-kyororo",
       "matsunoyama-bijinbayashi"
      ],
      "adds": [
       "matsunoyama-kyororo",
       "matsunoyama-bijinbayashi"
      ],
      "early": "08:00"
     },
     "startAt": "9:00",
     "endAt": "17:08",
     "times": {
      "yunokami-to-no-hetsuri": "9:26",
      "matsunoyama-hegi-soba-yoshiya": "12:30",
      "matsunoyama-kiyotsu-gorge": "13:43",
      "matsunoyama-gamou-tanada": "15:22",
      "matsunoyama-hoshitoge": "16:02"
     }
    }
   },
   "days": []
  },
  "sado": {
   "arrive": {
    "title": "An easy morning, the 14:00 car ferry to Sado",
    "places": [
     "naoetsu-port",
     "sado-ogi-port"
    ],
    "walk": "about 4 km",
    "pace": "full",
    "note": "A slow morning and a bath at the inn, then about 55 min to Naoetsu Port for the 14:00 car ferry (finish check-in by 13:30). Ogi at 16:40, then up the east coast to the house. At tonight's base about 17:22. Compared with the other version you give up: Shukunegi village, Ogiya third floor restaurant, Rikiya Kanko tarai-bune (Ogi port), Sado National Ogi Folk Museum, Tatakokan taiko centre.",
    "extras": [
     "sado-tarai-rikiya",
     "ogi-ogiya-burikatsu",
     "sado-shukunegi",
     "sado-ogi-folk-museum",
     "sado-tatakokan",
     "ryotsu-iwakubi-tanada"
    ],
    "more": "",
    "version": {
     "label": "9:00 start",
     "start": "about 12:30 from the inn",
     "gives": [
      "Shukunegi village",
      "Ogiya third floor restaurant",
      "Rikiya Kanko tarai-bune (Ogi port)",
      "Sado National Ogi Folk Museum",
      "Tatakokan taiko centre"
     ]
    },
    "alt": {
     "id": "sado-arrive-early",
     "label": "Early start, about 5:45 from the inn",
     "title": "Early car ferry to Ogi, Shukunegi, tub boats and taiko",
     "places": [
      "naoetsu-port",
      "sado-ogi-port",
      "sado-shukunegi",
      "ogi-ogiya-burikatsu",
      "sado-tarai-rikiya",
      "sado-ogi-folk-museum",
      "sado-tatakokan"
     ],
     "extras": [
      "ryotsu-iwakubi-tanada"
     ],
     "note": "Leave the inn about 05:45, about 55 min to Naoetsu Port for the 07:10 car ferry (finish check-in by 06:40). Ogi at 09:50. Then Shukunegi village, Ogiya third floor restaurant, Rikiya Kanko tarai-bune, Sado National Ogi Folk Museum, Tatakokan taiko centre. At tonight's base about 17:24. Nothing is left out compared with the other version.",
     "more": "Tub boats, then buri katsu don at Ogiya by the port (restaurant 11:00 to 14:00, closed Wednesdays, a limited number each day), the Shukunegi lanes and the folk museum, then the 13:30 taiko session at Tatakokan near Ogi (60 min, ¥3,000 each, closed Mondays, book ahead), then up the east coast past the Iwakubi rice terraces to the house, about 1 h 40 min (about 55 min direct). First wash tonight. For another Sado day, by the west road through Mano: gold panning at the Nishimikawa Gold Park, and Obata Shuzo (Manotsuru) in Mano, open every day 9:00 to 16:00 with tasting for whoever is not driving.",
     "gives": [],
     "start": "about 5:45 from the inn",
     "startAt": "05:45",
     "endAt": "17:24"
    },
    "transferLeg": "matsunoyama-sado-ferry-1400",
    "transferNote": "About 55 min to Naoetsu port, then the 14:00 car ferry to Ogi, 16:40 (Sado Kisen 2027 timetable, season 25 Mar to 23 Nov 2027). Your third of ¥29,830: car under 5 m with driver ¥22,090 plus 2 adults at ¥3,870 (fare table from 1 Oct 2026, fuel adjustment included and reviewed every 3 months). Online booking opens 2 months ahead at 00:00: 22 Mar 2027 for a 22 May sailing, 21 Mar for 21 May.",
    "endAt": "17:22"
   },
   "days": [
    {
     "id": "sado-mine",
     "title": "Gold mine, Aikawa and Kitazawa at night",
     "places": [
      "sado-gold-mine",
      "aikawa-mochidaya",
      "sado-kirarium",
      "sado-kyomachi",
      "aikawa-folk-museum",
      "sado-kitazawa"
     ],
     "walk": "about 6 km",
     "pace": "full",
     "note": "Rough timing, leaving at 9:00: Sado Gold Mine about 9:42, lunch at Kominka Shokudo Mochidaya about 12:01, Kirarium Sado about 13:05, Kyomachi-dori about 13:57, Aikawa Folk Museum about 15:02, Kitazawa Flotation Plant ruins about 19:00. Back at the base about 20:27.",
     "extras": [
      "sado-bugyosho"
     ],
     "more": "Sado Kinzan in the morning (¥2,000 from 1 Jan 2027). Lunch at Mochidaya, a dining room in an old Aikawa house run by a fish shop (11:00 to 13:30, closed Sunday evening and Monday). Kitazawa is lit 19:00 to 22:00 from April to September.",
     "startAt": "9:00",
     "endAt": "20:27",
     "times": {
      "sado-gold-mine": "9:42",
      "aikawa-mochidaya": "12:01",
      "sado-kirarium": "13:05",
      "sado-kyomachi": "13:57",
      "aikawa-folk-museum": "15:02",
      "sado-kitazawa": "19:00"
     }
    },
    {
     "id": "sado-north",
     "title": "North coast by car: Senkaku, sea caves, Futatsugame",
     "places": [
      "sado-senkaku",
      "aikawa-minshuku-senkakuwan",
      "aikawa-iwayaguchi-caves",
      "ryotsu-futatsugame"
     ],
     "walk": "about 5 km",
     "pace": "medium",
     "note": "Rough timing, leaving at 9:00: Senkaku Bay Ageshima Yuen about 9:56, lunch at Minshuku Senkakuwan dining room about 11:30, Iwayaguchi Sea Caves about 13:29, Futatsugame about 15:06. Back at the base about 17:46.",
     "extras": [
      "ryotsu-event-onogame-kanzo"
     ],
     "more": "Over the Osado Skyline to Aikawa if the road is open, then up the west coast past Senkaku Bay and the Iwayaguchi caves to Onogame (daylilies peak late May to early June) and Futatsugame, and back down the east coast. About 4 h 20 min of driving without the Skyline. Eat at Senkaku (Minshuku Senkakuwan, lunch from 11:00), because Onogame Lodge is closed for now after a heavy rain. The coast road between Iwayaguchi and Masarakawa was shut by a landslide in July 2026 and reopened on 5 Aug 2026, so check the Sado City road page the day before.",
     "startAt": "9:00",
     "endAt": "17:46",
     "times": {
      "sado-senkaku": "9:56",
      "aikawa-minshuku-senkakuwan": "11:30",
      "aikawa-iwayaguchi-caves": "13:29",
      "ryotsu-futatsugame": "15:06"
     }
    },
    {
     "id": "sado-east",
     "title": "Toki, Lake Kamo and Ryotsu",
     "places": [
      "sado-toki-park",
      "sado-seisuiji",
      "ryotsu-himesaki-lighthouse",
      "sado-kamo-lake"
     ],
     "walk": "about 4 km",
     "pace": "gentle",
     "note": "Rough timing, leaving at 9:00: Toki Forest Park about 9:20, Seisuiji Temple about 10:24, Himesaki Lighthouse exterior about 11:44, Lake Kamo oyster rafts and Ryotsu port streets about 13:06. Back at the base about 14:28.",
     "extras": [],
     "more": "Toki Forest Park and the cedar stair at Seisuiji temple nearby, the oyster rafts on Lake Kamo, then the Himesaki lighthouse. An early night if you take the 05:30 ferry.",
     "startAt": "9:00",
     "endAt": "14:28",
     "times": {
      "sado-toki-park": "9:20",
      "sado-seisuiji": "10:24",
      "ryotsu-himesaki-lighthouse": "11:44",
      "sado-kamo-lake": "13:06"
     }
    }
   ],
   "leave": [
    {
     "title": "Car ferry from Ryotsu",
     "note": "Leave the house about 08:20 for the 09:15 ferry (check-in by 08:45), or about 04:35 for the 05:30 version (check-in by 05:00)."
    }
   ]
  },
  "yunohama": {
   "arrive": {
    "title": "The 09:15 ferry, Murakami, the Tenjin Matsuri",
    "places": [
     "sado-ryotsu-port",
     "murakami-kikkawa",
     "tsuruoka-tenjin",
     "yunohama-shimoku-bath"
    ],
    "walk": "about 5 km",
    "pace": "full",
    "note": "Leave the house about 08:20, about 25 min to Ryotsu Port for the 09:15 car ferry (finish check-in by 08:45). Niigata 11:45. Then Sennen Salmon Kikkawa, Tsuruoka Tenjin Festival, Yunohama Onsen Shimo-ku Public Bath and Beachfront. At tonight's base about 19:10. Compared with the other version you give up: Sasagawa-nagare Sightseeing Boat, Chukasoba-dokoro Kotohira-so.",
    "extras": [
     "yunohama-sasagawa-boat",
     "yunohama-kotohiraso",
     "tsuruoka-chidokan",
     "tsuruoka-shonai-zakko"
    ],
    "more": "",
    "version": {
     "label": "9:00 start",
     "start": "about 8:20 from the house",
     "gives": [
      "Sasagawa-nagare Sightseeing Boat",
      "Chukasoba-dokoro Kotohira-so"
     ]
    },
    "alt": {
     "id": "yunohama-arrive-early",
     "label": "Early start, about 4:35 from the house",
     "title": "The 05:30 ferry, Murakami, the Sasagawa coast, the Tenjin Matsuri",
     "places": [
      "sado-ryotsu-port",
      "yunohama-sasagawa-boat",
      "murakami-kikkawa",
      "yunohama-kotohiraso",
      "tsuruoka-tenjin",
      "yunohama-shimoku-bath"
     ],
     "extras": [
      "tsuruoka-chidokan",
      "tsuruoka-shonai-zakko"
     ],
     "note": "Leave the house about 04:35 for the 05:30 car ferry (finish check-in by 05:00). Niigata 08:00. Then Sasagawa-nagare Sightseeing Boat, Sennen Salmon Kikkawa, Chukasoba-dokoro Kotohira-so, Tsuruoka Tenjin Festival, Yunohama Onsen Shimo-ku Public Bath and Beachfront. At tonight's base about 18:29. Nothing is left out compared with the other version.",
     "more": "Ryotsu 05:30, Niigata 08:00 (May 2026 timetable). In Murakami, the hanging salted salmon at Kikkawa (opens 9:00). The Sasagawa-nagare coast north of Murakami comes next: a short boat if the sea is calm, then Kotohira-so ramen for lunch (11:00 to 14:00, only from 1 Oct to 31 May, closed Thursdays). It is popular, so go straight there after the boat. Tsuruoka for the Bakemono parade from 14:00 (2026 programme). The old domain school Chidokan is free and closes at 16:30. Stay in town for dinner at Shonai Zakko (from 17:00, call to check its closed day), 16 min from the inn. Night bath by the sea at Yunohama. Tenjin Matsuri parking: the centre around Tsuruoka Park is closed to cars, so park at the Marica car park at JR Tsuruoka Station (2 hours free, then ¥100 per 30 min, ¥1,000 a day at most) and walk about 30 min or take a city bus. Also in Murakami: the free Nagomigura hall of the Taiyo sake brewery (weekdays 9:00 to 12:00 and 13:00 to 16:00). In season: mosojiru, the Tsuruoka bamboo shoot soup, peaks in mid May.",
     "gives": [],
     "start": "about 4:35 from the house",
     "startAt": "04:35",
     "endAt": "18:29"
    },
    "transferLeg": "sado-yunohama-ferry-0915",
    "transferNote": "Car ferry Ryotsu 09:15 to Niigata 11:45 (Sado Kisen 2027 timetable), then about 3 h to Tsuruoka. Your third of ¥27,730 (car under 5 m with driver ¥20,470 plus 2 adults at ¥3,630, fare table from 1 Oct 2026, fuel adjustment included) and of the Niigata-Chuo to Asahi-Mahoroba toll (¥1,450 on weekdays).",
    "startAt": "08:20",
    "endAt": "19:10"
   },
   "days": []
  },
  "hijiori": {
   "arrive": {
    "title": "Kamo jellyfish, Sakata, the Chokai coast, then Hijiori",
    "places": [
     "tsuruoka-kamo-aquarium",
     "sakata-sankyo",
     "sakata-mangetsu",
     "hijiori-jurokurakan",
     "hijiori-mototaki"
    ],
    "walk": "about 4 km",
    "pace": "full",
    "note": "Rough timing, leaving at 9:00: Kamo Aquarium about 9:16, Sankyo Warehouses about 11:49, lunch at Wontonmen no Mangetsu Sakata Honten about 12:55, Jurokurakan-iwa about 14:10, Mototaki Fukuryusui about 15:17. At tonight's hotel about 17:43.",
    "extras": [
     "yuza-omonoimi-fukura",
     "sakata-maruike-sama",
     "hijiori-kisakata-kujukushima",
     "mogami-shiraito-falls"
    ],
    "more": "Kamo Aquarium opens at 9:00 (¥1,500, last entry 16:00), about 5 min from Yunohama, and is best known for its jellyfish. Give it about 1 h 30 min. Route 50 south of the aquarium is shut by a landslide, which does not matter coming from Yunohama. Then north to Sakata for the Sankyo rice warehouses and wonton ramen at Mangetsu (11:00 to 16:30, closed Tuesdays), then the Sixteen Arhats rocks and the Omonoimi shrine at Fukura, Maruike-sama and the Mototaki spring falls (10 min walk from the free car park). Kisakata is 15 min further north: more than 100 old islets in the rice fields, which look like islands again when the fields are flooded for rice planting. It adds about 15 min of driving. About 1 h 40 min inland to Hijiori, with a stop at the Route 47 drive-in to see the Shiraito Falls across the Mogami River. About 3 h 30 min of driving in all. The Chokai Blue Line adds about an hour. Without Chokai the day is about 1 h 20 min of driving. In 2026 Hijiori ran a mountain vegetable fair from 9 to 31 May, with sansai dishes at the inns.",
    "startAt": "9:00",
    "endAt": "17:43",
    "times": {
     "tsuruoka-kamo-aquarium": "9:16",
     "sakata-sankyo": "11:49",
     "sakata-mangetsu": "12:55",
     "hijiori-jurokurakan": "14:10",
     "hijiori-mototaki": "15:17"
    }
   },
   "days": []
  },
  "nyuto": {
   "arrive": {
    "title": "Hijiori onsen street, Innai silver mine, Inaniwa udon, then Nyuto",
    "places": [
     "hijiori-onsen-market",
     "hijiori-caldera-dam",
     "nyuto-innai-silver-mine",
     "nyuto-sato-yosuke-honten"
    ],
    "walk": "about 6 km",
    "pace": "full",
    "note": "Rough timing, from 9:00: a walk along the Hijiori Onsen street by the inn first (the morning market runs from 5:30 to about 7:30, so go before breakfast for it), Hijiori Caldera about 9:54, Innai Silver Mine Ijinkan Museum about 11:52, lunch at Sato Yosuke Sohonten about 13:15. At tonight's hotel about 15:53.",
    "extras": [
     "nyuto-oyasukyo-daifunto",
     "nyuto-hachimitsuya",
     "tsurunoyu",
     "hijiori-ginzan-onsen"
    ],
    "more": "Morning market from 5:30 (usually to 7:30), the caldera dam and the curved Kibo Ohashi bridge. North on Route 13 past the Innai silver mine, then lunch at Inaniwa, at the Sato Yosuke main shop, where you can watch the udon being hand-stretched for free on weekdays (meals from 11:00), then Nyuto, with free honey tasting at Yama no Hachimitsuya on Route 341. The Oyasukyo steam vent is an optional detour south, about 1 h 20 min more with the visit, and the Tamagawa steam trail the next day is similar. Tsurunoyu day bathing ends at 15:00. The Yumeguri-cho bath pass (¥2,500, overnight guests only, sold at the front desk of each of the 7 Nyuto inns) covers one bath at each inn, Tsurunoyu and Kuroyu included, so ask for it at Tsurunoyu with your Kyukamura booking or buy it at check-in for the evening and morning baths. About 3 h 35 min of driving. Dakigaeri Gorge near Kakunodate adds about 1 h 10 min of driving (about 4 h 45 min in all), so take it only if you skip the Tsurunoyu day bath. Craft option at Kakunodate: a 2 h cherry bark (kabazaiku) workshop with a craftsman, ¥3,000 each for 2 to 3 people, booked through Semboku City 10 days ahead.",
    "endAt": "15:53"
   },
   "days": []
  },
  "hachimantai": {
   "arrive": {
    "title": "Tamagawa steam trail, the Dragon Eye, a mud bath",
    "places": [
     "hachimantai-tamagawa-onsen",
     "hachimantai-fujishichi-onsen",
     "hachimantai-dragon-eye",
     "hachimantai-kuroyachi",
     "hachimantai-lamp"
    ],
    "walk": "about 5 km",
    "pace": "medium",
    "note": "Rough timing, leaving at 9:00: Tamagawa Onsen and Natural Rock Bathing Trail about 10:00, lunch and a mud bath at Fujishichi Onsen Saiun-so about 11:43, Hachimantai Dragon Eye and Aspite Line about 12:49, Kuroyachi wetlands about 14:25. At tonight's annex about 15:28 (its check-in time is not checked), then dinner at LAMP Hachimantai from about 17:30.",
    "extras": [
     "hachimantai-onuma"
    ],
    "more": "North from Nyuto to Tamagawa for the boardwalk over the steaming ground and a strongly acidic bath. Up the Aspite Line, with the boardwalk round Onuma pond on the way, to the summit car park and the short walk to the Dragon Eye pond, which usually shows its ring in late May or early June, depending on the snow. Lunch and a mud bath at Fujishichi, 3 min from the Dragon Eye car park (canteen 11:30 to 14:00, last order 13:30). Wind damaged its roof in autumn 2026. A temporary fix is done and the full repair is due in spring 2027, so check it is open. On the way down, the Kuroyachi wetland is a 15 min walk from the road. Snow can still lie on the Onuma and Kuroyachi paths in late May. Dinner at LAMP, 5 min from the annex (from about 17:30, call ahead). Check the road and bath seasons on each card. Dragon Eye parking: the summit car park is ¥500 and busy at peak on any weekday, with queues that can last hours. Get there early or after lunch.",
    "startAt": "9:00"
   },
   "days": []
  },
  "oirase": {
   "arrive": {
    "title": "Matsuo mine ruins, Lake Towada, Oirase",
    "places": [
     "hachimantai-matsuo-mine",
     "oirase-hakka-pass",
     "oirase-towadaya-shokudo",
     "oirase-kankodai",
     "oirase-towada-shrine",
     "oirase-gorge-walk"
    ],
    "walk": "about 7 km",
    "pace": "full",
    "note": "Rough timing, leaving at 9:00: Matsuo Mine Ruins and Matsuo Mining Museum about 9:07, Hakka Pass Observatory about 12:27, lunch at Towadaya Shokudo about 13:11, Kankodai viewpoint about 14:03, Towada Shrine and Otome-no-Zo about 14:26, Oirase Gorge Stream Walk about 15:53. At tonight's hotel about 17:19.",
    "extras": [
     "oirase-oyu-stone-circles",
     "oirase-kiritaya-kazuno"
    ],
    "more": "The empty concrete flats of the Matsuo sulphur mine first. On the way, the Jomon stone circles at Oyu are an optional stop (about 55 min more), and so is kiritanpo nabe at Kiritaya in Hanawa (11:00 to 14:00, closed Mondays), as Kazuno is where kiritanpo comes from. Over the Hakka pass for the view down on Lake Towada, a walk to Towada Shrine, the Kankodai lookout, lunch on lake trout at Towadaya Shokudo on the east shore (11:00 to 16:00), and the Oirase stream in the late afternoon when the tour buses have gone. Dinner and breakfast are in the Keigetsu plan. Paddle option: a 2 h guided canoe on Lake Towada from Utarube (¥9,500 each, check in 9:00 or 13:00, book online).",
    "startAt": "9:00",
    "endAt": "17:19",
    "times": {
     "hachimantai-matsuo-mine": "9:07",
     "oirase-hakka-pass": "12:27",
     "oirase-towadaya-shokudo": "13:11",
     "oirase-kankodai": "14:03",
     "oirase-towada-shrine": "14:26",
     "oirase-gorge-walk": "15:53"
    }
   },
   "arriveOpt": {
    "railbike": {
     "title": "Odate railbike, Kosaka, Lake Towada, Oirase",
     "places": [
      "odate-railbike",
      "oirase-hakka-pass",
      "oirase-towadaya-shokudo",
      "oirase-kankodai",
      "oirase-towada-shrine",
      "oirase-gorge-walk"
     ],
     "walk": "about 5 km",
     "pace": "full",
     "note": "Rough timing, leaving at 9:00: Odate-Kosaka Railway Railbike about 11:00, Hakka Pass Observatory about 13:22, lunch at Towadaya Shokudo about 14:06, Kankodai viewpoint about 14:58, Towada Shrine and Otome-no-Zo about 15:21, Oirase Gorge Stream Walk about 16:48. At tonight's hotel about 18:14.",
     "extras": [
      "kosaka-korakukan"
     ],
     "more": "West to Yukisawa for a railbike run on the old Kosaka line (book ahead, bookings usually open around April). Then the 1910 Korakukan theatre in Kosaka, the Hakka pass, Lake Towada and the Kankodai lookout. About 3 h 10 min of driving in all, half an hour more than the plain loop, and Matsuo and Oyu drop out.",
     "startAt": "9:00",
     "endAt": "18:14",
     "times": {
      "odate-railbike": "11:00",
      "oirase-hakka-pass": "13:22",
      "oirase-towadaya-shokudo": "14:06",
      "oirase-kankodai": "14:58",
      "oirase-towada-shrine": "15:21",
      "oirase-gorge-walk": "16:48"
     }
    }
   },
   "arriveFrom": {
    "nyuto": {
     "title": "Tamagawa, the Dragon Eye, Lake Towada, Oirase",
     "places": [
      "hachimantai-tamagawa-onsen",
      "oirase-hakka-pass",
      "oirase-kankodai",
      "oirase-towadaya-shokudo",
      "oirase-towada-shrine",
      "oirase-gorge-walk"
     ],
     "walk": "about 6 km",
     "pace": "full",
     "note": "Rough timing, leaving at 9:00: Tamagawa Onsen and Natural Rock Bathing Trail about 10:00, Hakka Pass Observatory about 12:23, Kankodai viewpoint about 13:06, lunch at Towadaya Shokudo about 13:28, Towada Shrine and Otome-no-Zo about 14:29, Oirase Gorge Stream Walk about 15:56. At tonight's hotel about 17:22.",
     "extras": [
      "hachimantai-onuma",
      "hachimantai-dragon-eye"
     ],
     "more": "The long drive north, about 3 h 30 min at the wheel. Tamagawa for the steam trail, then the Aspite Line, the Onuma pond and the Dragon Eye at the summit if the snow and road allow. Lunch at the Fujishichi canteen, 3 min from the Dragon Eye car park (11:30 to 14:00, last order 13:30). Then the Hakka pass, Lake Towada, the Kankodai lookout and Oirase in the late afternoon. No time for Matsuo or the Oyu stone circles today.",
     "warn": {
      "left": [
       "hachimantai-dragon-eye"
      ],
      "adds": [],
      "early": ""
     },
     "startAt": "9:00",
     "endAt": "17:22",
     "times": {
      "hachimantai-tamagawa-onsen": "10:00",
      "oirase-hakka-pass": "12:23",
      "oirase-kankodai": "13:06",
      "oirase-towadaya-shokudo": "13:28",
      "oirase-towada-shrine": "14:29",
      "oirase-gorge-walk": "15:56"
     }
    }
   },
   "days": []
  },
  "juniko": {
   "arrive": {
    "title": "Iwaki Shrine, squid on the coast, Juniko, a sunset bath",
    "places": [
     "juniko-iwakiyama-shrine",
     "juniko-iwaki-skyline",
     "juniko-ajigasawa-kikuya",
     "juniko-senjojiki-coast",
     "juniko-aoike",
     "juniko-furofushi-onsen"
    ],
    "walk": "about 5 km",
    "pace": "medium",
    "note": "Rough timing, leaving at 9:00: Iwakiyama Shrine about 10:46, Tsugaru Iwaki Skyline about 11:53, lunch at Shichiri Nagahama Kikuya Shoten about 13:34, Senjojiki Coast about 14:25, Juniko Twelve Lakes and Aoike Pond about 16:00. At tonight's hotel about 17:19.",
    "extras": [
     "juniko-kitakanegasawa-ginkgo",
     "juniko-takumiya"
    ],
    "more": "West past Hirosaki to Iwakiyama Shrine. Then the coast road: grilled squid for lunch at Ajigasawa, the giant ginkgo at Kitakanegasawa, the flat rock shelf at Senjojiki, and the blue Aoike pond at Juniko. Takumiya in Fukaura serves the Fukaura tuna steak bowl (¥1,800, 11:00 to 14:00, closed Wednesdays), but at this pace you pass Fukaura after 14:00. Back up the coast for the seaside bath at Furofushi at sunset, then the buffet dinner in the plan. The road over Hakkoda (Tsuta, Sukayu, the ropeway) is the other way west, with a longer drive.",
    "startAt": "9:00",
    "endAt": "17:19",
    "times": {
     "juniko-iwakiyama-shrine": "10:46",
     "juniko-iwaki-skyline": "11:53",
     "juniko-ajigasawa-kikuya": "13:34",
     "juniko-senjojiki-coast": "14:25",
     "juniko-aoike": "16:00"
    }
   },
   "days": []
  },
  "mutsu": {
   "arrive": {
    "title": "Osorezan, the navy museum, Kamafuseyama at dusk",
    "places": [
     "mutsu-ominato-hokuyokan",
     "mutsu-ekimae-shokudo",
     "mutsu-osorezan",
     "mutsu-kamafuseyama"
    ],
    "walk": "about 4 km",
    "pace": "medium",
    "note": "Rough timing, leaving at 9:00: JMSDF Ominato Hokuyo-kan Naval Museum about 10:57, lunch at Ekimae Shokudo about 11:59, Mount Osore Bodaiji Temple about 13:09, Mount Kamafuse Observatory about 15:37. At tonight's hotel about 16:49.",
    "extras": [],
    "more": "An early Oirase walk if you missed it, then north to Mutsu. Osorezan, the volcanic temple at the end of the world (it opens on 1 May). The small Ominato navy museum opens on weekends only, so Sat 29 May works. Kamafuseyama for the view at dusk, then navy curry by Shimokita station.",
    "startAt": "9:00",
    "endAt": "16:49",
    "times": {
     "mutsu-ominato-hokuyokan": "10:57",
     "mutsu-ekimae-shokudo": "11:59",
     "mutsu-osorezan": "13:09",
     "mutsu-kamafuseyama": "15:37"
    }
   },
   "days": [
    {
     "id": "mutsu-west",
     "title": "Hotokegaura by boat, Oma tuna, Shimofuro",
     "places": [
      "mutsu-yagen-valley",
      "mutsu-hotokegaura",
      "mutsu-oma-cape-omanzoku",
      "mutsu-shimofuro-memorial"
     ],
     "walk": "about 4 km",
     "pace": "full",
     "note": "Rough timing, leaving at 9:00: Yagen Valley and Okuyagen Kappa-no-Yu about 9:41, Hotokegaura Cliffs about 11:44, lunch at Cape Oma and Uokui no Omanzoku about 14:03, Shimofuro Onsen Kaikyo-no-Yu and Oma Railway Arch Bridge Memorial Road about 15:34. Back at the base about 17:31.",
     "extras": [],
     "more": "Sun 30 May. Down the west coast to Sai for the boat to the white Hotokegaura cliffs (boats cancel in rough seas, check the times on the card). North to Oma, the top of Honshu, for tuna at lunch. Back along the Tsugaru Strait with a bath at Shimofuro or the kappa bath in Yagen valley. A long day of driving.",
     "startAt": "9:00",
     "endAt": "17:31",
     "times": {
      "mutsu-yagen-valley": "9:41",
      "mutsu-hotokegaura": "11:44",
      "mutsu-oma-cape-omanzoku": "14:03",
      "mutsu-shimofuro-memorial": "15:34"
     }
    }
   ]
  },
  "shimokita": {
   "arrive": {
    "title": "Train to Shimokita, Osorezan by bus",
    "places": [
     "mutsu-osorezan"
    ],
    "walk": "about 3 km",
    "pace": "gentle",
    "note": "Hirosaki 10:57, Shimokita 13:56 (December 2026 timetable). The Osorezan bus runs from Mutsu in the summer season, and its 2027 times are not out yet, so check before you go. Ekimae Shokudo is closed on Thursdays."
   },
   "days": [
    {
     "id": "shimokita-sai",
     "title": "Bus to Sai, Hotokegaura by boat",
     "places": [
      "mutsu-hotokegaura",
      "mutsu-ekimae-shokudo"
     ],
     "walk": "about 3 km",
     "pace": "medium",
     "note": "Fri 4 Jun. The Shimokita Kotsu bus to Sai, then the boat to the Hotokegaura cliffs. Buses are few, so match the bus and boat times before you go (2027 times not out yet). Navy curry for dinner. The boat leaves at 10:30 and 13:00 (Sai Tourism Association). A 9:00 start may only make the 13:00, so check the bus first."
    }
   ]
  }
 },
 "transfers": {
  "narita>sawara": {
   "leg": "narita-sawara",
   "mode": "rail",
   "min": 50,
   "yen": 740,
   "jr": true,
   "firm": true,
   "status": "dated",
   "note": "Separate tickets, because you leave the station at Narita for lunch: JR Narita Airport to Narita ¥210, Narita to Sawara ¥530 (Yahoo! Transit, December 2026 fares, checked 6 Dec 2026)."
  },
  "narita>choshi": {
   "mode": "rail",
   "min": 100,
   "yen": 1460,
   "jr": true,
   "firm": true,
   "status": "dated",
   "note": "Narita Airport to Sawara (about 45 to 55 min on the trains) then Sawara to Choshi (about 50 min), with the Kawatoyo lunch stop at JR Narita and the Sawara walk between. Separate tickets, because you leave the station at Narita and at Sawara: JR Narita Airport to Narita ¥210, Narita to Sawara ¥530, Sawara to Choshi ¥720 (Yahoo! Transit, December 2026 fares, checked 6 Dec 2026)."
  },
  "sawara>choshi": {
   "leg": "sawara-choshi",
   "mode": "rail",
   "min": 50,
   "yen": 720,
   "jr": true,
   "firm": true,
   "status": "dated",
   "note": "Local train fare (Yahoo! Transit, December 2026 fares, checked 6 Dec 2026)."
  },
  "odate>hirosaki": {
   "leg": "odate-hirosaki-rail",
   "mode": "rail",
   "min": 44,
   "yen": 810,
   "jr": true,
   "firm": true,
   "note": "Local train fare (Yahoo! Transit, December 2026 fares, checked 6 Dec 2026). The Tsugaru limited express is quicker and costs ¥850 more with a reserved seat. Plus the ¥200 city bus from Higashi-Odate to Odate Station."
  },
  "hirosaki>hachinohe": {
   "leg": "hirosaki-aomori-hachinohe",
   "mode": "rail",
   "min": 240,
   "yen": 3420,
   "jr": true,
   "firm": true,
   "note": "Includes the Aomori stop. Hirosaki to Aomori ¥720 (JR), Aomori to Hachinohe ¥2,700 (Aoimori Railway, not JR) (Yahoo! Transit, December 2026 fares, checked 6 Dec 2026). Then the Hachinohe Line to Hon-Hachinohe for the hotel, ¥200 (JR)."
  },
  "hachinohe>ichinoseki": {
   "leg": "hachinohe-morioka-ichinoseki",
   "mode": "shinkansen",
   "min": 240,
   "yen": 7920,
   "jr": true,
   "firm": true,
   "note": "Includes the Morioka lunch stop. One train fare ticket from Hachinohe to Ichinoseki ¥3,520, which lets you leave the station at Morioka. Leaving the station means two seat tickets: Hayabusa ¥2,200 and Yamabiko ¥2,200, both reserved (Yahoo! Transit, December 2026 fares, checked 6 Dec 2026). Reserved seat prices can differ a little by season. Plus the Hachinohe Line from Hon-Hachinohe to the Shinkansen, ¥200."
  },
  "ichinoseki>yaizu": {
   "leg": "ichinoseki-yaizu",
   "mode": "shinkansen",
   "min": 330,
   "yen": 18780,
   "jr": false,
   "firm": true,
   "note": "JR East section to Tokyo is pass eligible. The Tokaido Shinkansen is JR Central and is not. Fare ¥10,120 plus ¥8,660 for reserved seats on Hayabusa 108 and Kodama 825 (Yahoo! Transit, December 2026 fares, checked 6 Dec 2026). With Yamabiko and a Hikari instead: ¥18,360. Reserved seat prices can differ a little by season."
  },
  "hachinohe>yaizu": {
   "leg": "hachinohe-yaizu",
   "mode": "shinkansen",
   "min": 420,
   "yen": 21230,
   "jr": false,
   "firm": true,
   "status": "dated",
   "note": "Fare ¥11,770 plus ¥9,460 for reserved seats on the Hayabusa and the Kodama (Yahoo! Transit, December 2026 fares, checked 6 Dec 2026). Reserved seat prices can differ a little by season."
  },
  "yaizu>ito": {
   "leg": "yaizu-ito",
   "mode": "rail",
   "min": 150,
   "yen": 4290,
   "jr": false,
   "firm": true,
   "note": "Fare ¥2,000 plus ¥2,290 for a reserved Shinkansen seat from Shizuoka to Atami (Yahoo! Transit, December 2026 fares, checked 6 Dec 2026). The ticket lets you leave the station at Atami."
  },
  "ito>tokyo": {
   "leg": "ito-tokyo",
   "mode": "limited-express",
   "min": 120,
   "yen": 4000,
   "jr": false,
   "firm": true,
   "note": "Fare ¥2,420 plus ¥1,580 for a reserved seat on the Odoriko (Yahoo! Transit, December 2026 fares, checked 6 Dec 2026). By Kodama from Atami: ¥4,620 with a reserved seat."
  },
  "tokyo>narita": {
   "leg": "tokyo-narita-main",
   "mode": "rail",
   "min": 80,
   "yen": 1330,
   "jr": false,
   "firm": true
  },
  "narita>zao": {
   "mode": "shinkansen",
   "min": 255,
   "yen": 12930,
   "jr": true,
   "firm": true,
   "status": "dated",
   "note": "Skyliner 11:09 from Narita Airport, Yamabiko 61 from Ueno, Shiroishi-Zao 14:23, ¥12,930 (Yahoo! Transit, December 2026 timetable and fares(checked 11 Dec 2026)). Pick up the car at the station, then about 1 h of driving with the fox village."
  },
  "narita>yonezawa": {
   "mode": "shinkansen",
   "min": 250,
   "yen": 12920,
   "jr": true,
   "firm": true,
   "status": "dated",
   "note": "Skyliner 11:30 from Narita Airport, Tsubasa 139 from Ueno, Yonezawa 15:09, ¥12,920 (Yahoo! Transit, December 2026 timetable and fares(checked 11 Dec 2026)). Pick up the car, then Uesugi Shrine and Onogawa Onsen, about 30 min of driving (OSRM plus 25 percent)."
  },
  "zao>yonezawa": {
   "mode": "car",
   "min": 140,
   "yen": 580,
   "firm": true,
   "status": "dated",
   "note": "About 2 h 20 min of driving with the cheese factory, Okama, Zao Onsen, Yonezawa, the Uesugi mausoleum and Onogawa (OSRM plus 25 percent). The Uriwari quarry at Takahata adds about 25 min. Your third of the Yamagata-Kaminoyama to Yonezawa-kita toll (¥1,140, NEXCO ETC) and of the Zao Highline (¥600 a car, cash only, from 1 April 2025)."
  },
  "yonezawa>yunokami": {
   "mode": "car",
   "min": 227,
   "yen": 0,
   "firm": true,
   "status": "dated",
   "note": "About 3 h 50 min of driving over the Bandai-Azuma Skyline to Jododaira, Goshikinuma, the Juroku-kyo sluice and Ouchijuku (OSRM plus 25 percent), about 3 h 15 min without Goshikinuma. No toll roads on this line."
  },
  "yunokami>matsunoyama": {
   "mode": "car",
   "min": 260,
   "yen": 1407,
   "firm": true,
   "status": "dated",
   "note": "About 4 h 20 min of driving with Ouchijuku at dawn, Kiyotsu Gorge and Hoshitoge (OSRM plus 25 percent). Your third of the Aizu-Wakamatsu to Ojiya toll (¥4,220, NEXCO ETC)."
  },
  "matsunoyama>sado": {
   "leg": "matsunoyama-sado-ferry",
   "mode": "ferry",
   "min": 265,
   "yen": 9943,
   "firm": true,
   "status": "dated",
   "note": "About 55 min to Naoetsu port, then the 07:10 car ferry to Ogi, 09:50 (Sado Kisen 2027 timetable, season 25 Mar to 23 Nov 2027). Your third of ¥29,830: car under 5 m with driver ¥22,090 plus 2 adults at ¥3,870 (fare table from 1 Oct 2026, fuel adjustment included and reviewed every 3 months). Online booking opens 2 months ahead at 00:00: 22 Mar 2027 for a 22 May sailing, 21 Mar for 21 May."
  },
  "sado>yunohama": {
   "leg": "sado-yunohama-ferry",
   "mode": "ferry",
   "min": 330,
   "yen": 9727,
   "firm": true,
   "status": "dated",
   "note": "Car ferry Ryotsu 05:30 to Niigata 08:00 (Sado Kisen 2027 timetable), then about 3 h to Tsuruoka. Your third of ¥27,730 (car under 5 m with driver ¥20,470 plus 2 adults at ¥3,630, fare table from 1 Oct 2026, fuel adjustment included) and of the Niigata-Chuo to Asahi-Mahoroba toll (¥1,450 on weekdays)."
  },
  "yunohama>hijiori": {
   "mode": "car",
   "min": 215,
   "yen": 0,
   "firm": true,
   "status": "dated",
   "note": "About 3 h 35 min with Kamo Aquarium, Sakata, the Fukura shrine, Maruike-sama, Mototaki, Kisakata and the Shiraito Falls stop (OSRM plus 25 percent), about 4 h with Mount Haguro in place of Kamo, or about 1 h 20 min straight to Hijiori."
  },
  "hijiori>nyuto": {
   "mode": "car",
   "min": 217,
   "yen": 0,
   "firm": true,
   "status": "dated",
   "note": "About 3 h 35 min with the Hijiori morning market and the Innai silver mine (OSRM plus 25 percent). Oyasukyo adds about 25 min of driving, Dakigaeri Gorge about 1 h 10 min."
  },
  "nyuto>hachimantai": {
   "mode": "car",
   "min": 121,
   "yen": 0,
   "firm": true,
   "status": "dated",
   "note": "About 2 h: Tamagawa Onsen, Onuma, the Dragon Eye, Kuroyachi, then the Aspite Line down to Matsukawa."
  },
  "hachimantai>oirase": {
   "mode": "car",
   "min": 161,
   "yen": 497,
   "firm": true,
   "status": "dated",
   "note": "About 2 h 40 min with the Matsuo mine ruins, Hakka Pass, Towada Shrine and Kankodai. The Oyu stone circles are on the way. Your third of the Matsuo-Hachimantai to Kazuno-Hachimantai toll (¥1,490)."
  },
  "oirase>juniko": {
   "mode": "car",
   "min": 241,
   "yen": 0,
   "firm": true,
   "status": "dated",
   "note": "About 4 h of driving via Hirosaki, Iwakiyama Shrine, Ajigasawa, Senjojiki and Juniko, then back up the coast to Furofushi (OSRM plus 25 percent). Iwakiyama Shrine adds about 20 min, the Iwaki Skyline about 1 h 30 min with the stop at the top."
  },
  "juniko>odate": {
   "mode": "car",
   "min": 270,
   "yen": 1600,
   "firm": true,
   "status": "dated",
   "note": "About 3 h 25 min of driving with Takayama Inari and Tsuru no Maihashi (OSRM plus 25 percent). Car back at Shin-Aomori by about 13:30. Then local trains from 14:08 via Hirosaki, Odate 15:30, and the Hanawa Line to Higashi-Odate for the hotel, ¥1,600. The Tsugaru 44 at 16:03 is direct to Odate (17:09, ¥2,690 (Yahoo! Transit, December 2026 timetable and fares(checked 11 Dec 2026)). YR and JZ: their trains home are on this day card."
  },
  "juniko>hirosaki": {
   "mode": "car",
   "min": 255,
   "yen": 620,
   "firm": true,
   "status": "dated",
   "note": "About 3 h 25 min of driving to Shin-Aomori via Takayama Inari and the Maihashi (OSRM plus 25 percent), car back by about 13:30, then the local train 14:53 to Hirosaki 15:41, ¥620 (Yahoo! Transit, December 2026 timetable and fares(checked 11 Dec 2026))."
  },
  "nyuto>oirase": {
   "mode": "car",
   "min": 215,
   "yen": 497,
   "firm": true,
   "status": "dated",
   "note": "About 3 h 30 min: Tamagawa, the Aspite Line and the Dragon Eye, then the expressway to Oirase (OSRM plus 25 percent). Matsuo mine does not fit. Your third of the ¥1,490 toll."
  },
  "oirase>mutsu": {
   "mode": "car",
   "min": 202,
   "yen": 0,
   "firm": true,
   "status": "dated",
   "note": "About 3 h 20 min of driving from Oirase to Osorezan, the Ominato navy museum, Kamafuseyama and Mutsu (OSRM plus 25 percent)."
  },
  "mutsu>odate": {
   "mode": "car",
   "min": 190,
   "yen": 2690,
   "firm": true,
   "status": "dated",
   "note": "About 2 h from Mutsu to Shin-Aomori, car back by about 14:00, then Tsugaru 44 at 16:03 to Odate 17:09, ¥2,690 (Yahoo! Transit, December 2026 timetable and fares(checked 11 Dec 2026))."
  },
  "mutsu>hirosaki": {
   "mode": "car",
   "min": 175,
   "yen": 620,
   "firm": true,
   "status": "dated",
   "note": "About 2 h from Mutsu to Shin-Aomori, then the local train 14:53 to Hirosaki 15:41, ¥620 (Yahoo! Transit, December 2026 timetable and fares(checked 11 Dec 2026))."
  },
  "hirosaki>shimokita": {
   "mode": "rail",
   "min": 180,
   "yen": 3020,
   "jr": true,
   "firm": true,
   "status": "dated",
   "note": "Hirosaki 10:57, change at Aomori and Noheji, Shimokita 13:56, ¥3,020 (Ou Line, Aoimori Railway, Ominato Line(Yahoo! Transit, December 2026 timetable and fares(checked 11 Dec 2026))."
  },
  "shimokita>hachinohe": {
   "mode": "rail",
   "min": 92,
   "yen": 2820,
   "jr": true,
   "firm": true,
   "status": "dated",
   "note": "Rapid Shimokita 10:26 from Shimokita, Hachinohe 11:58, ¥2,820 (Yahoo! Transit, December 2026 timetable and fares(checked 11 Dec 2026))."
  },
  "ichinoseki>choshi": {
   "mode": "shinkansen",
   "min": 330,
   "yen": 15540,
   "jr": true,
   "firm": true,
   "status": "dated",
   "note": "Hayabusa 106 at 08:48, Sawara 13:20, ¥14,820 (Yahoo! Transit, December 2026 timetable and fares(checked 11 Dec 2026)). Walk Sawara with the case in a locker, then the train to Choshi, ¥720."
  },
  "choshi>ito": {
   "mode": "rail",
   "min": 263,
   "yen": 6660,
   "jr": true,
   "firm": true,
   "status": "dated",
   "note": "Choshi 09:21, Narita Express 14 from Chiba and Odoriko 9 from Yokohama, Ito 13:44, ¥6,660 (Yahoo! Transit, Fri 18 Dec 2026 timetable, checked 12 Dec 2026). ¥6,200 on the 09:11 with local trains to Chiba (Yahoo! Transit, December 2026 timetable and fares(checked 11 Dec 2026))."
  }
 },
 "budget": {
  "fx": 120,
  "fxDate": "1 Dec 2026",
  "fxNote": "Spot was ¥123.6 per S$1 on 1 Dec 2026 (Wise, via the compendium). ¥120 is a cautious planning base.",
  "fxLow": 110,
  "fxHigh": 125,
  "flightSgd": 569.38,
  "flightNote": "Both ZIPAIR legs with checked bags. Actual paid.",
  "insuranceSgd": 140,
  "mealsPerDay": 5000,
  "mealsLean": 4500,
  "dinnerYen": 2500,
  "localPerDay": 650,
  "luggageYen": 3500,
  "dataYen": 4000,
  "washYen": 600,
  "taxiYen": 4500,
  "contingencyYen": 45000,
  "ceilingSgd": 7000,
  "floorSgd": 6000,
  "pass5": 35000,
  "pass10": 50000,
  "passNote": "JR EAST PASS 5-day ¥35,000 and 10-day ¥50,000 per the JR East notice cited in the compendium (Jan 2026). Recheck before buying.",
  "car": {
   "stage": "r1",
   "stages": [
    "r1",
    "r3",
    "r4"
   ],
   "share": 3,
   "fuelYen": 18800,
   "fuelNote": "About 1,850 km at 15 to 20 km a litre and ¥169 to ¥179 a litre: ¥15,600 to ¥22,100 for the car. Planning estimate.",
   "label": "Toyota C1 with the Roomy requested, 13 days",
   "totalYen": 143330,
   "status": "estimate",
   "note": "Toyota C1 class with the Roomy requested (¥2,200 option). Without it C1 can be a small Yaris or Passo that will not take 3 large cases, and a Roomy held 3 people and their luggage on your Hokkaido trip. List price ¥95,700 for 13 days (¥8,580 first 24 h, ¥7,260 each later day), ¥86,130 with the free Toyota member discount for web bookings (10 percent off the base rate, used here, add ¥9,570 if the sign-up does not work from abroad). Anshin W cover ¥1,650 a day (¥21,450), ETC card ¥550, one-way fee about ¥30,000 to ¥36,000 (¥33,000 used) (Toyota and ORIX pages (checked 11 Dec 2026)). Nippon charges one-way fees by distance (¥880 per 10 km for cars), so check the exact fee in the Toyota simulator before booking. The Toyota English site takes bookings 3 months ahead (from 18 Feb 2027 for this pick-up) and the Japanese site 6 months ahead (both FAQs read 12 Dec 2026). The free member sign-up link is in the Book tab. The 7-seat W1 (Sienta) would cost ¥118,800 with the discount instead of ¥86,130. The Tohoku Expressway Pass now runs 4 to 8 days (¥8,500 to ¥17,000, NEXCO East page checked 11 Dec 2026), more than the ¥8,300 of tolls on this route, so skip it. No rental company publishes a rule on car ferries, so ask the Shiroishi-Zao office in writing that the car may go on the Sado Kisen ferry. Booking.com Cars gives Genius level 3 members 10 to 15% off select rental cars, so run one search there for the same one-way trip and compare it with the Toyota total, including the one-way fee and the cover.",
   "variants": {
    "zao": {
     "label": "Toyota C1 (Roomy) from Shiroishi-Zao, 13 days",
     "totalYen": 143330,
     "status": "estimate"
    },
    "yonezawa": {
     "label": "Toyota C1 (Roomy) from Yonezawa, 13 days",
     "totalYen": 143330,
     "status": "estimate",
     "note": "Same list price and cover as from Shiroishi-Zao. The one-way fee from Yonezawa to Shin-Aomori is not checked, so ¥33,000 is assumed."
    }
   }
  },
  "luggageNote": "Everything rides in the car until Shin-Aomori, so no forwarding. Then about 5 station lockers on solo moving days (Aomori, Morioka, Ichinoseki, Atami, Ito) at about ¥700 each. Large lockers seen on the route cost ¥500 a day, bigger ones cost more. Planning estimate."
 },
 "events": [
  {
   "id": "morning-cruise",
   "place": "tokyo-daikanyama-tsite",
   "date": "2027-06-13",
   "morning": true,
   "near": [
    "tokyo"
   ],
   "title": "Daikanyama Morning Cruise car meet",
   "status": "official-latest",
   "note": "Second Sunday of each month in the T-SITE car park. The June 2026 edition ran 7:00 to 9:00. The 2027 date is not out.",
   "fix": "Take the first trains from Ito, or sleep in Tokyo on Sat 12 Jun, which gives up the Hatoya night."
  },
  {
   "id": "tenjin",
   "place": "tsuruoka-tenjin",
   "date": "2027-05-25",
   "near": [
    "tsuruoka",
    "sakata",
    "yunohama",
    "sado"
   ],
   "title": "Tsuruoka Tenjin (Bakemono) festival",
   "status": "dated",
   "note": "The city says it is every 25 May. 2027 programme due around April 2027. 2026 main parade was at 14:00.",
   "fix": "Choose the 3-night Aikawa Sado option or start Sado later, and base in Sakata or Tsuruoka by 25 May."
  },
  {
   "id": "chagu",
   "place": "morioka-chagu-chagu",
   "date": "2027-06-12",
   "near": [
    "morioka",
    "ichinoseki",
    "osawa"
   ],
   "title": "Chagu Chagu Umakko horse procession",
   "status": "dated",
   "note": "Sat 12 June 2027 per a Takizawa City listing. That is the Yaizu to Hatoya day in the draft.",
   "fix": "Seeing it costs Hatoya or a Tokyo day. Only if you choose to add it."
  },
  {
   "id": "tatehana",
   "place": "hachinohe-tatehana",
   "weekday": 0,
   "morning": true,
   "near": [
    "hachinohe"
   ],
   "title": "Tatehana Wharf Sunday Morning Market",
   "status": "official-latest",
   "note": "Sundays, sunrise to about 8:30, March to December (2026 season).",
   "fix": "Sleep in Hachinohe on a Saturday night. Stage 6 draft or Three Ichinoseki nights do this."
  }
 ],
 "refs": {},
 "stopovers": {
  "karuizawa": {
   "title": "Karuizawa stop",
   "places": [
    "karuizawa-station",
    "karuizawa-st-paul",
    "karuizawa-shaw-chapel",
    "karuizawa-kumoba"
   ],
   "extraMin": 210,
   "extraYen": 2080,
   "lockerYen": 500,
   "note": "Most Hakutaka trains stop at Karuizawa, about 1 h 04 min from Tokyo, then about 45 min on to Joetsumyoko (third-party guide, Oct 2026). Put the bag in a north exit locker (¥300 small, ¥500 large). Walk or bus to Kyu-Karuizawa for St Paul's and the Shaw chapel, then back past Kumoba Pond. About 3.5 h on the ground, arriving in Takada mid to late afternoon (judgement).",
   "ticket": "Buy two seat tickets: Tokyo to Karuizawa ¥3,180, then Karuizawa to Joetsumyoko ¥2,970. That is ¥2,080 more than one seat ticket for ¥4,070 (Yahoo! Transit, December 2026 fares). The train fare ticket is for over 100 km, so it lets you leave the station at Karuizawa.",
   "costNote": "Split seat tickets from Tokyo, ¥2,080 more than one (Yahoo! Transit, December 2026 fares). Large locker ¥500.",
   "status": "judgement"
  }
 },
 "calendar": [
  {
   "id": "jp-none",
   "panelOnly": true,
   "level": "ok",
   "when": "18 May to 17 Jun",
   "title": "No Japanese public holidays on your trip",
   "body": "Japan has no national holiday between 6 May and 18 July 2027. Golden Week (29 Apr, then 3 to 5 May) ends 13 days before you land. The next one is Marine Day, Mon 19 Jul.",
   "status": "pub2027",
   "sources": [
    "src-cao-holidays-2027",
    "src-ntv-holidays-2027"
   ]
  },
  {
   "id": "jp-school",
   "panelOnly": true,
   "level": "info",
   "when": "Whole trip",
   "title": "Japanese schools are in term",
   "body": "Japanese summer holidays start in late July, so there are no school holiday crowds. May and June is school trip season, so expect student groups at famous sights and museums on weekdays.",
   "status": "judgement"
  },
  {
   "id": "sg-haji",
   "from": "2027-05-18",
   "to": "2027-05-18",
   "level": "info",
   "when": "Mon 17 May (night you fly)",
   "title": "Singapore long weekend ends as you fly",
   "body": "Hari Raya Haji is Mon 17 May, so Sat 15 to Mon 17 May is a Singapore long weekend. Your 00:45 flight leaves the night it ends. Changi may be busy with people coming home (judgement). Flights are paid, so this only affects queues.",
   "status": "pub2027",
   "sources": [
    "src-mom-ph-2027"
   ]
  },
  {
   "id": "sg-vesak",
   "from": "2027-05-20",
   "to": "2027-05-20",
   "level": "info",
   "when": "Thu 20 May",
   "title": "Vesak Day in Singapore",
   "body": "Singapore public holiday. With Hari Raya Haji on Mon 17 May, taking 3 days off gives a 9-day break from 15 to 23 May, so a few more Singapore travellers in Japan this week (judgement). Little effect on your route.",
   "short": "Vesak Day in Singapore.",
   "status": "pub2027",
   "sources": [
    "src-mom-ph-2027"
   ]
  },
  {
   "id": "sg-school",
   "from": "2027-05-29",
   "to": "2027-06-27",
   "level": "warn",
   "when": "Sat 29 May to Sun 27 Jun",
   "title": "Singapore school holidays start",
   "body": "MOE primary and secondary schools break from Sat 29 May to Sun 27 Jun, covering the rest of your trip. Expect more Singapore families in Tokyo and at well-known sights (judgement). Book the Tokyo nights early. Your return flight is already paid.",
   "short": "Singapore school holidays (29 May to 27 Jun).",
   "fullAt": "tokyo",
   "status": "pub2027",
   "sources": [
    "src-moe-terms-2027"
   ]
  },
  {
   "id": "duanwu",
   "from": "2027-06-09",
   "to": "2027-06-09",
   "level": "info",
   "when": "Wed 9 Jun",
   "title": "Dragon Boat Festival in China and Taiwan",
   "body": "A one-day holiday in mainland China (State Council notice) and in Taiwan (third-party summary, unverified). One midweek day only, so expect at most a small rise in visitors (judgement).",
   "status": "pub2027",
   "sources": [
    "src-cn-holidays-2027",
    "src-tw-holidays-2027"
   ]
  },
  {
   "id": "sat",
   "weekday": 6,
   "level": "info",
   "when": "Every Saturday",
   "title": "Saturday night",
   "body": "Japanese domestic travel peaks on Saturday night. Room rates are often higher and onsen inns and popular sights are busier on Saturday and Sunday (judgement).",
   "short": "Saturday: busiest night for Japanese travellers.",
   "fullOn": [
    "2027-05-22"
   ],
   "status": "judgement"
  }
 ],
 "design": [
  {
   "title": "Comparison tables (Nielsen Norman Group)",
   "url": "https://www.nngroup.com/articles/comparison-tables/",
   "applied": "Every stage has a compare table with the same rows in the same order: gains, losses, best if, nights, cost, extra time, hotel moves, weakest link, later effects. The first column sticks while the table scrolls sideways on a phone. The recommended column is marked in words, not only colour."
  },
  {
   "title": "Details pattern (GOV.UK Design System)",
   "url": "https://design-system.service.gov.uk/components/details/",
   "applied": "Research depth sits one tap away. Option sheets open with the verdict and tradeoffs first. Sources, legs and notes sit inside summary rows that open in place."
  },
  {
   "title": "Target size, enhanced (W3C WCAG 2.2, 2.5.5)",
   "url": "https://www.w3.org/WAI/WCAG22/Understanding/target-size-enhanced.html",
   "applied": "All buttons, tabs and toggles are at least 44 by 44 CSS pixels. Focus is always visible. Status uses words and colour together."
  },
  {
   "title": "Google Maps URLs",
   "url": "https://developers.google.com/maps/documentation/urls/get-started",
   "applied": "Venue links use the search action with the full Japanese name and address. Piers and trailheads use coordinates. Area links are labelled as areas."
  }
 ],
 "hotelRates": {
  "odate-hotel-micro-katsura": {
   "rateYen": 9300,
   "rateNote": "Airbnb: ¥18,600 for 31 May to 2 Jun 2027, 1 adult (checked 11 Dec 2026).",
   "booking": "https://www.airbnb.com/rooms/1639757909493213199?check_in=2027-05-31&check_out=2027-06-02&adults=1&currency=JPY"
  },
  "hirosaki-hotel-smile": {
   "rateYen": 6200,
   "rateNote": "Rakuten Travel: ¥18,600 for 2 to 5 Jun 2027, no-smoking single, 2-night plan without cleaning (checked 11 Dec 2026). ¥19,100 for 31 May to 3 Jun.",
   "booking": "https://hotel.travel.rakuten.co.jp/hotelinfo/plan/1506?f_nen1=2027&f_tuki1=6&f_hi1=2&f_nen2=2027&f_tuki2=6&f_hi2=5&f_heya_su=1&f_otona_su=1&f_s1=0&f_s2=0&f_y1=0&f_y2=0&f_y3=0&f_y4=0&f_flg=PLAN&f_sort=min_charge"
  },
  "hachinohe-daiwa": {
   "rateYen": 11500,
   "rateNote": "Rakuten Travel: ¥23,000 for 5 to 7 Jun 2027, no-smoking double for one, room only (checked 11 Dec 2026).",
   "booking": "https://hotel.travel.rakuten.co.jp/hotelinfo/plan/76800?f_nen1=2027&f_tuki1=6&f_hi1=5&f_nen2=2027&f_tuki2=6&f_hi2=7&f_heya_su=1&f_otona_su=1&f_s1=0&f_s2=0&f_y1=0&f_y2=0&f_y3=0&f_y4=0&f_flg=PLAN&f_sort=min_charge"
  },
  "yaizu-hotel-kuretake": {
   "rateYen": 6500,
   "rateNote": "Rakuten Travel: ¥13,000 for 9 to 11 Jun 2027, no-smoking semi-double with breakfast, 30 days ahead (checked 11 Dec 2026).",
   "booking": "https://hotel.travel.rakuten.co.jp/hotelinfo/plan/84590?f_nen1=2027&f_tuki1=6&f_hi1=9&f_nen2=2027&f_tuki2=6&f_hi2=11&f_heya_su=1&f_otona_su=1&f_s1=0&f_s2=0&f_y1=0&f_y2=0&f_y3=0&f_y4=0&f_flg=PLAN&f_sort=min_charge"
  },
  "ito-hatoya": {
   "rateYen": 19800,
   "rateNote": "Rakuten Travel: ¥19,800 for Fri 11 Jun 2027 with dinner and breakfast (checked 11 Dec 2026). ¥15,400 with breakfast only.",
   "booking": "https://hotel.travel.rakuten.co.jp/hotelinfo/plan/9443?f_nen1=2027&f_tuki1=6&f_hi1=11&f_nen2=2027&f_tuki2=6&f_hi2=12&f_heya_su=1&f_otona_su=1&f_s1=0&f_s2=0&f_y1=0&f_y2=0&f_y3=0&f_y4=0&f_flg=PLAN&f_sort=min_charge"
  },
  "tokyo-tokyustay-monzen": {
   "rateYen": 15354,
   "rateNote": "Rakuten Travel: ¥76,770 for 12 to 17 Jun 2027, residential double with washer-dryer (checked 11 Dec 2026).",
   "booking": "https://hotel.travel.rakuten.co.jp/hotelinfo/plan/41707?f_nen1=2027&f_tuki1=6&f_hi1=12&f_nen2=2027&f_tuki2=6&f_hi2=17&f_heya_su=1&f_otona_su=1&f_s1=0&f_s2=0&f_y1=0&f_y2=0&f_y3=0&f_y4=0&f_flg=PLAN&f_sort=min_charge"
  },
  "choshi-sunrise": {
   "rateYen": null,
   "rateNote": "No room showed on Rakuten Travel for 9 to 11 Jun 2027 (checked 11 Dec 2026).",
   "booking": "https://hotel.travel.rakuten.co.jp/hotelinfo/plan/145362?f_nen1=2027&f_tuki1=6&f_hi1=9&f_nen2=2027&f_tuki2=6&f_hi2=11&f_heya_su=1&f_otona_su=1&f_s1=0&f_s2=0&f_y1=0&f_y2=0&f_y3=0&f_y4=0&f_flg=PLAN&f_sort=min_charge"
  }
 }
};
})();
