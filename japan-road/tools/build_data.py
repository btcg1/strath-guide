"""Merge private research JSON into the public data file.

Usage: python3 tools/build_data.py <research dir> <centres.json>
Writes data/research.js. Research files themselves stay out of the repo.
"""
import glob, json, os, re, sys

KEEP_PLACE = ("id name ja block alsoBlocks town types fit isNew lat lng coordSource address mapsQuery mapsKind hours closed parking "
              "parkingLot fee feeYen time access effort special photoTip order backup hotel status sources notes chain tabelog tabelogNote blogNote closeMin openMin afterSixOk").split()
PRIVATE = re.compile(r"passport|booking ref|reservation number|passenger name", re.I)


# Plain words for the road site (12 Dec 2026). Exact phrases first, each must still match. Then LO and Benny everywhere.
PLAIN_EXACT = [
    ("On Benny's named list.", "Ben asked for this place."),
    ("MLIT dam tours run on weekdays", "Government dam tours run on weekdays"),
    ("MLIT does not run dam tours", "The dam office does not run dam tours"),
    ("an MLIT dam tour", "a government dam tour"),
    ("MLIT's guide lists parking", "The dam office's guide lists parking"),
    ("MLIT accepts dam tours", "The dam office accepts dam tours"),
    ("the MLIT dam management office", "the government dam management office"),
    ("Huge MLIT rockfill dam", "Huge government rockfill dam"),
    ("the MLIT Shirakawa Dam management office", "the government Shirakawa Dam management office"),
    ("The MLIT rockfill dam", "The government rockfill dam"),
    ("Designated METI Modern Industrial Heritage", "Listed as Modern Industrial Heritage by the industry ministry,"),
    ("the steep 33 per mille Itaya Pass grade", "the steep Itaya Pass grade (a climb of 33 m every km)"),
    ("Pure legal industrial haikyo atmosphere.", "It feels like an abandoned industrial site, and you are allowed to be there."),
    ("the strongest legal haikyo exterior on the trip", "the best abandoned industrial ruins on the trip that you may legally see from outside"),
]
PLAIN_RE = [(re.compile(r"(\d{1,2}:\d\d) LO\b"), r"last order \1"), (re.compile(r"\bLO\b"), "last order"),
            (re.compile(r"\bBenny's\b"), "Ben's"), (re.compile(r"\bBenny\b"), "Ben")]


def plain_all(places):
    used = {a: 0 for a, _ in PLAIN_EXACT}
    def fix(v):
        if isinstance(v, str):
            for a, b in PLAIN_EXACT:
                if a in v:
                    used[a] += 1
                    v = v.replace(a, b)
            for rx, b in PLAIN_RE:
                v = rx.sub(b, v)
            return v
        if isinstance(v, list):
            return [fix(x) for x in v]
        if isinstance(v, dict):
            return {k: (x if k in ("id", "sources", "block", "alsoBlocks", "mapsQuery", "ja", "address", "parkingLot", "tabelog", "mapsUrl", "query") else fix(x)) for k, x in v.items()}
        return v
    for pid in list(places):
        places[pid] = fix(places[pid])
    gone = [a for a, n in used.items() if not n]
    if gone:
        sys.exit(f"Plain-word phrases no longer found, update PLAIN_EXACT: {gone}")
    left = [pid for pid, p in places.items() if re.search(r"\b(MLIT|METI)\b|haikyo|per mille", json.dumps(p, ensure_ascii=False))]
    if left:
        print("plain words: jargon still in", left)


def main(rdir, centres_path):
    places, legs, sources, notes = {}, {}, {}, []
    # Files not yet cleared by an audit stay out of the site. One glob pattern per line in research/hold.txt.
    hold_path, held = os.path.join(rdir, "hold.txt"), set()
    if os.path.exists(hold_path):
        for pat in open(hold_path, encoding="utf-8").read().splitlines():
            pat = pat.split("#")[0].strip()
            if pat:
                held |= set(glob.glob(os.path.join(rdir, "out", pat)))
    for f in sorted(glob.glob(os.path.join(rdir, "out", "*.json"))):
        if f in held:
            print("held back, not audited yet:", os.path.basename(f))
            continue
        d = json.load(open(f, encoding="utf-8"))
        if "places" not in d:
            continue
        for s in d["sources"]:
            if s["id"] in ("src-solo-seto-ohashi-1", "src-solo-kurushima-kaikyo-bridge-1"):
                continue
            sources.setdefault(s["id"], s)
        for p in d["places"]:
            if p.get("id") in ("seto-ohashi", "kurushima-kaikyo-bridge"):
                continue
            p = {k: p[k] for k in KEEP_PLACE if k in p}
            old = places.get(p["id"])
            if old:  # same venue from two regions: keep the richer record, join sources and blocks
                keep, other = (old, p) if len(json.dumps(old)) >= len(json.dumps(p)) else (p, old)
                keep["sources"] = sorted(set(keep["sources"]) | set(other["sources"]))
                also = set(keep.get("alsoBlocks") or []) | set(other.get("alsoBlocks") or []) | {other["block"]}
                also.discard(keep["block"])
                if also:
                    keep["alsoBlocks"] = sorted(also)
                if "approx" in keep["coordSource"].lower() and "approx" not in other["coordSource"].lower():
                    keep["lat"], keep["lng"], keep["coordSource"] = other["lat"], other["lng"], other["coordSource"]
                p = keep
            places[p["id"]] = p
        for l in d["legs"]:
            legs[l["id"]] = l
        notes += d["notes"]
    # Road trip train and ferry detail (platforms, changes, backups). Kept outside research/out so the frozen solo build never reads it.
    road_trains = os.path.join(rdir, "road", "trains.json")
    if os.path.exists(road_trains):
        rt = json.load(open(road_trains, encoding="utf-8"))
        for s in rt["sources"]:
            sources[s["id"]] = s
        for l in rt["legs"]:
            legs[l["id"]] = l
        print(len(rt["legs"]), "road train legs from road/trains.json")
    # Parking on festival and peak days, checked on the cited pages. Road site only.
    road_parking = os.path.join(rdir, "road", "parking.json")
    if os.path.exists(road_parking):
        rp = json.load(open(road_parking, encoding="utf-8"))
        for s in rp["sources"]:
            sources[s["id"]] = s
        for pid, v in rp["places"].items():
            for k in ("parking", "notes"):
                if k in v:
                    places[pid][k] = v[k]
            places[pid]["sources"] = list(places[pid]["sources"]) + [x for x in v["sources"] if x not in places[pid]["sources"]]
    # Verified public parking lots. Road site only.
    road_parking_lots = os.path.join(rdir, "road", "parking-lots.json")
    if os.path.exists(road_parking_lots):
        rpl = json.load(open(road_parking_lots, encoding="utf-8"))
        for pid, v in (rpl.get("places") or {}).items():
            if pid in places:
                places[pid]["parkingLot"] = v
    plain_all(places)
    photos = {p["id"]: p for p in json.load(open(os.path.join(rdir, "out", "photos.json"), encoding="utf-8"))["photos"] if p["id"] not in ("seto-ohashi", "kurushima-kaikyo-bridge")}
    centres = json.load(open(centres_path, encoding="utf-8"))
    out = {"built": __import__("datetime").date.today().isoformat(), "places": list(places.values()), "legs": list(legs.values()),
           "sources": list(sources.values()), "notes": notes, "photos": photos, "centres": centres}
    text = json.dumps(out, ensure_ascii=False, separators=(",", ":"))
    hits = PRIVATE.findall(text)
    if hits:
        sys.exit(f"Private terms found, not writing: {set(hits)}")
    here = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    with open(os.path.join(here, "data", "research.js"), "w", encoding="utf-8") as fh:
        fh.write("/* Built by tools/build_data.py from the research files. Do not edit by hand. */\n")
        fh.write("window.NB_RESEARCH=" + text + ";\n")
    print(f"{len(places)} places, {len(legs)} legs, {len(sources)} sources, {len(notes)} notes, {len(photos)} photos, {len(centres)} centres")


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
