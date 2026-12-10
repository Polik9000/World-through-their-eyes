#!/usr/bin/env python3
"""Build modern reference geometry for every GeographicFeature.

Input : data/features.json (geometry specs) + data/reference/ne_50m_*.geojson (Natural Earth, public domain)
Output: public/data/modern_geometry.json  (FeatureCollection, feature.id == featureId)
        public/data/land.json             (simplified land for the fog base layer)
        public/data/borders.json          (MODERN country outlines for the 'actual world' view only)

Modern geometry is only a REFERENCE LAYER. It is never presented as historical geometry
(historical geometry lives in data/historical_geometry.json).
Requires: pip install shapely
"""
import json, math, sys, pathlib, hashlib
from shapely.geometry import shape, mapping, Point, Polygon, MultiPolygon, box
from shapely.ops import unary_union

root = pathlib.Path(__file__).resolve().parent.parent
ref = root / "data" / "reference"
out = root / "public" / "data"
out.mkdir(parents=True, exist_ok=True)

def load(name):
    return json.load(open(ref / name))

countries = {}
for f in load("ne_50m_admin_0_countries.geojson")["features"]:
    countries[f["properties"]["ADM0_A3"]] = shape(f["geometry"]).buffer(0)
land = unary_union([shape(f["geometry"]).buffer(0) for f in load("ne_50m_land.geojson")["features"]])

def circle(lon, lat, r_km, n=96):
    R = 6371.0088
    pts = []
    la1, lo1 = math.radians(lat), math.radians(lon)
    d = r_km / R
    for i in range(n):
        b = 2 * math.pi * i / n
        la2 = math.asin(math.sin(la1) * math.cos(d) + math.cos(la1) * math.sin(d) * math.cos(b))
        lo2 = lo1 + math.atan2(math.sin(b) * math.sin(d) * math.cos(la1), math.cos(d) - math.sin(la1) * math.sin(la2))
        pts.append((((math.degrees(lo2) + 540) % 360) - 180, math.degrees(la2)))
    return Polygon(pts)

def parts(g):
    return list(g.geoms) if isinstance(g, MultiPolygon) else [g]

def clip_home(fid, g, home):
    """Keep only polygon components whose representative point lies in the declared `home` box [w,s,e,n].
    Natural Earth country polygons include overseas departments, dependencies and remote islands; none of
    those belong to a historical region such as Gaul or Iberia."""
    b = box(*home)
    kept = [q for q in parts(g) if b.contains(q.representative_point())]
    if not kept:
        problems.append(f"{fid}: home box keeps nothing"); return g
    return unary_union(kept)

def stray_components(g, deg=6.0):
    """Components further than `deg` degrees from the largest component (candidate overseas territories)."""
    ps = sorted(parts(g), key=lambda q: -q.area)
    return [q for q in ps[1:] if q.distance(ps[0]) > deg]

COAST_BAND_DEG = 0.7
def coastal_band(g):
    minx, miny, maxx, maxy = g.bounds
    pad = COAST_BAND_DEG * 3
    frame = box(minx - pad, miny - pad, maxx + pad, maxy + pad)
    sea = frame.difference(land)
    return g.intersection(sea.buffer(COAST_BAND_DEG))

def rnd(g, nd=3):
    def r(c):
        return [round(c[0], nd), round(c[1], nd)] if isinstance(c[0], (int, float)) else [r(x) for x in c]
    m = mapping(g)
    m["coordinates"] = r(m["coordinates"])
    return m

def variants(f, g, spec):
    """Claim-coverage variants. A claim with coverage coastal / local / point must not colour the whole shape,
    so the map draws these narrower geometries instead (see src/lib/styles.ts)."""
    out = []
    rp = g.representative_point()
    band = coastal_band(g)
    if not band.is_empty and band.area > 0:
        bp = band.representative_point()
        out.append({"type": "Feature", "id": f["id"] + "~coastal", "properties": {"id": f["id"] + "~coastal", "base": f["id"], "variant": "coastal", "name": f["modernName"], "kind": f["kind"], "label": [round(bp.x, 3), round(bp.y, 3)], "area": round(band.area, 3)}, "geometry": rnd(band.simplify(0.03))})
    # A point variant exists ONLY when the feature declares a sourced `anchor`. A representative point of a
    # country-sized shape is arbitrary and must not be offered as the place a "local" or "point" claim refers to.
    if spec.get("anchor"):
        anchor = Point(*spec["anchor"])
        out.append({"type": "Feature", "id": f["id"] + "~point", "properties": {"id": f["id"] + "~point", "base": f["id"], "variant": "point", "name": f["modernName"], "kind": f["kind"], "label": [round(anchor.x, 3), round(anchor.y, 3)], "area": 0}, "geometry": rnd(anchor)})
    return out

features, problems, notes = [], [], []
for f in json.load(open(root / "data" / "features.json")):
    spec = f["geometry"]; t = spec["type"]
    if t == "unlocated":
        continue
    if t == "inline":
        # The shape itself is merged by scripts/lib/data.mjs; only coverage variants are derived here.
        g = shape(f["geometry"]["geojson"]).buffer(0)
        if g.geom_type in ("Polygon", "MultiPolygon") and not g.is_empty:
            features.extend(variants(f, g, f["geometry"]))
        continue
    if t == "countries":
        missing = [c for c in spec["iso"] if c not in countries]
        if missing:
            problems.append(f"{f['id']}: unknown ISO codes {missing}"); continue
        g = unary_union([countries[c] for c in spec["iso"]])
        for ex in spec.get("exclude", []):
            eb = box(*ex); g = unary_union([q for q in parts(g) if not eb.contains(q.representative_point())])
        if spec.get("home"):
            g = clip_home(f["id"], g, spec["home"])
        elif not spec.get("allowDisjoint"):
            st = stray_components(g)
            if st:
                problems.append(f"{f['id']}: {len(st)} component(s) lie more than 6 degrees from the main body (overseas territories?) but no `home` box is declared in features.json")
                continue
        g = g.simplify(0.03)
    elif t == "circle":
        g = circle(*spec["center"], spec["radiusKm"])
        if spec.get("clipToLand"):
            g = g.intersection(land)
            if g.is_empty:
                problems.append(f"{f['id']}: circle does not intersect land"); continue
    elif t == "seaBox":
        # Open-water area: the box minus Natural Earth land, largest connected part. Only an approximate region.
        sea = box(*spec["box"]).difference(land).simplify(0.2)
        g = max(parts(sea), key=lambda q: q.area)
    elif t == "landBoxes":
        # Real island outlines (Natural Earth land) inside the listed boxes, for island groups that have no country polygon.
        g = unary_union([land.intersection(box(*b)) for b in spec["boxes"]]).simplify(0.03)
        if g.is_empty:
            problems.append(f"{f['id']}: no land inside the boxes"); continue
    elif t == "point":
        g = Point(*spec["coordinates"])
    else:
        problems.append(f"{f['id']}: unknown geometry type {t}"); continue
    rp = g.representative_point() if t != "point" else g
    features.append({"type": "Feature", "id": f["id"], "properties": {"id": f["id"], "name": f["modernName"], "kind": f["kind"], "label": [round(rp.x, 3), round(rp.y, 3)], "area": round(g.area, 3) if t != "point" else 0}, "geometry": rnd(g)})
    if t in ("countries", "circle", "seaBox", "landBoxes"):
        features.extend(variants(f, g, spec))

if problems:
    print("\n".join(problems), file=sys.stderr); sys.exit(1)
def canon(x):
    """Canonical JSON shared with scripts/lib/checks.mjs (specHash), so CI can detect a stale committed geometry file without Natural Earth."""
    if isinstance(x, dict):
        return "{" + ",".join(json.dumps(k, ensure_ascii=False) + ":" + canon(x[k]) for k in sorted(x)) + "}"
    if isinstance(x, list):
        return "[" + ",".join(canon(v) for v in x) + "]"
    if isinstance(x, float) and x.is_integer():
        return str(int(x))
    return json.dumps(x, ensure_ascii=False) if not isinstance(x, float) else repr(x)

specs = [{"id": f["id"], "geometry": f["geometry"]} for f in json.load(open(root / "data" / "features.json"))]
sha = lambda b: hashlib.sha256(b).hexdigest()
meta = {
    "specHash": sha(canon(specs).encode()),
    "scriptSha256": sha(pathlib.Path(__file__).read_bytes()),
    "referenceSha256": {n: sha((ref / n).read_bytes()) for n in ("ne_50m_admin_0_countries.geojson", "ne_50m_land.geojson")},
    "note": "Regenerate with: python3 scripts/build_geometry.py. The validator recomputes specHash and scriptSha256 and fails when this file is stale.",
}
json.dump({"type": "FeatureCollection", "meta": meta, "features": features}, open(out / "modern_geometry.json", "w"), separators=(",", ":"))
json.dump({"type": "Feature", "properties": {}, "geometry": rnd(land.simplify(0.06), 2)}, open(out / "land.json", "w"), separators=(",", ":"))
borders = [{"type": "Feature", "properties": {"a3": k}, "geometry": rnd(v.simplify(0.08), 2)} for k, v in countries.items() if not v.is_empty]
json.dump({"type": "FeatureCollection", "features": borders}, open(out / "borders.json", "w"), separators=(",", ":"))
print(f"wrote {len(features)} features and {len(borders)} border polygons")
