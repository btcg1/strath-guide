# Northbound 2027 route planner

A static route planner for a 30-night Japan trip, 18 May to 17 June 2027. Plain HTML, CSS and JavaScript. No build step and no server code. Your choices save in the browser only.

## Open it

- Once this folder is on the `main` branch with GitHub Pages on, it lives at `/strath-guide/japan/`.
- Locally: from the repo root run `python3 -m http.server 8765`, then open `http://localhost:8765/japan/`. Opening `index.html` straight from disk also works, but the map tiles and photos need a network connection.

## Files

- `index.html`, `css/app.css`, `favicon.svg`: page shell and styles.
- `js/model.js`: stages, options, stays, day plans, transfers, budget settings. Edit here to change route logic.
- `js/engine.js`: works out dates, conflicts, laundry, budget, bookings and the Markdown export.
- `js/app.js`: the interface.
- `data/research.js`: places, legs, sources, notes, photos and map centres. Generated, do not edit by hand.
- `vendor/leaflet`: Leaflet 1.9.4 for the maps (BSD-2 licence).
- `tools/build_data.py`: rebuilds `data/research.js` from the private research folder.
- `tools/journeys.js`: Playwright checks for the seven acceptance journeys.

## Rebuild the data

The research files hold private notes, so they stay out of this repo. With the research folder somewhere local:

```
python3 -I tools/build_data.py <research-folder> <centres.json>
```

The script stops if it finds booking references, passenger names or passport details.

## Run the checks

```
python3 -m http.server 8765        # from the repo root, in another terminal
node japan/tools/journeys.js 375   # phone width
node japan/tools/journeys.js 1280  # desktop width
```

Every line should say PASS, and the last line should be `FAILS 0`.

## Facts and status labels

Every operating fact carries one of these labels: Published 2027, Latest official (another period), Dated estimate, Unverified, or Judgement. Transfer times and fares without a researched leg are planning estimates and say so.
