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
import json, math, sys, pathlib
from shapely.geometry import shape, mapping, Point, Polygon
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

def rnd(g, nd=3):
    def r(c):
        return [round(c[0], nd), round(c[1], nd)] if isinstance(c[0], (int, float)) else [r(x) for x in c]
    m = mapping(g)
    m["coordinates"] = r(m["coordinates"])
    return m

features, problems = [], []
for f in json.load(open(root / "data" / "features.json")):
    spec = f["geometry"]; t = spec["type"]
    if t == "unlocated":
        continue
    if t == "countries":
        missing = [c for c in spec["iso"] if c not in countries]
        if missing:
            problems.append(f"{f['id']}: unknown ISO codes {missing}"); continue
        g = unary_union([countries[c] for c in spec["iso"]]).simplify(0.03)
    elif t == "circle":
        g = circle(*spec["center"], spec["radiusKm"])
        if spec.get("clipToLand"):
            g = g.intersection(land)
            if g.is_empty:
                problems.append(f"{f['id']}: circle does not intersect land"); continue
    elif t == "point":
        g = Point(*spec["coordinates"])
    else:
        problems.append(f"{f['id']}: unknown geometry type {t}"); continue
    rp = g.representative_point() if t != "point" else g
    features.append({"type": "Feature", "id": f["id"], "properties": {"id": f["id"], "name": f["modernName"], "kind": f["kind"], "label": [round(rp.x, 3), round(rp.y, 3)], "area": round(g.area, 3) if t != "point" else 0}, "geometry": rnd(g)})

if problems:
    print("\n".join(problems), file=sys.stderr); sys.exit(1)
json.dump({"type": "FeatureCollection", "features": features}, open(out / "modern_geometry.json", "w"), separators=(",", ":"))
json.dump({"type": "Feature", "properties": {}, "geometry": rnd(land.simplify(0.06), 2)}, open(out / "land.json", "w"), separators=(",", ":"))
borders = [{"type": "Feature", "properties": {"a3": k}, "geometry": rnd(v.simplify(0.08), 2)} for k, v in countries.items() if not v.is_empty]
json.dump({"type": "FeatureCollection", "features": borders}, open(out / "borders.json", "w"), separators=(",", ":"))
print(f"wrote {len(features)} features and {len(borders)} border polygons")
