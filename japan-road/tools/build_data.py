"""Merge private research JSON into the public data file.

Usage: python3 tools/build_data.py <research dir> <centres.json>
Writes data/research.js. Research files themselves stay out of the repo.
"""
import glob, json, os, re, sys

KEEP_PLACE = ("id name ja block alsoBlocks town types fit isNew lat lng coordSource address mapsQuery mapsKind hours closed parking "
              "fee feeYen time access effort special photoTip order backup hotel status sources notes chain").split()
PRIVATE = re.compile(r"passport|booking ref|reservation number|passenger name", re.I)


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
            sources.setdefault(s["id"], s)
        for p in d["places"]:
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
    photos = {p["id"]: p for p in json.load(open(os.path.join(rdir, "out", "photos.json"), encoding="utf-8"))["photos"]}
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
