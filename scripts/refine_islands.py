"""Reapply after build_geometry.py. Keep the same shoreline for display, clipping and picking."""
import hashlib
import json
from pathlib import Path
from shapely.geometry import shape, mapping, Polygon, Point, box
from shapely import get_parts, set_precision, union_all

root = Path(__file__).resolve().parents[1]
out = root / 'public/data'
ref = root / 'data/reference/ne_50m_land.geojson'
expected = json.loads((out / 'modern_geometry.json').read_text())['meta']['referenceSha256'][ref.name]
assert hashlib.sha256(ref.read_bytes()).hexdigest() == expected
land = json.loads((out / 'land.json').read_text())
coords = land['geometry']['coordinates']
# Match components by an interior point and similar area. Never add a bounding box or a disc.
originals = [shape(f['geometry']) for f in json.loads(ref.read_text())['features']]
islands = [g for g in originals if 1 <= g.area <= 1000 and g.geom_type == 'Polygon']
for i, rings in enumerate(coords):
    coarse = Polygon(rings[0], rings[1:])
    if not 1 <= coarse.area <= 1000:
        continue
    point = coarse.representative_point()
    for island in islands:
        if abs(island.area - coarse.area) < coarse.area * .15 and island.contains(point):
            fine = island.simplify(.006)
            coords[i] = [[[round(x, 4), round(y, 4)] for x, y in ring]
                         for ring in mapping(fine)['coordinates']]
            break
# The 50m reference itself omits land near the Atlantic ports and western
# Madagascar. Replace entire corresponding components, including Montreal
# Island. Interior anchors select polygons, never the land/water classification.
detail = root / 'data/reference/ne_10m_land.geojson'
if hashlib.sha256(detail.read_bytes()).hexdigest() != '1ac90796408bc6ad6911d69448485d3c4dbf2190370080368a09976e1c9f7416':
    raise ValueError('Unexpected Natural Earth 10m land revision')
parts = []
for f in json.loads(detail.read_text())['features']:
    if f['properties']['featurecla'] == 'Null island':
        continue
    geom = shape(f['geometry'])
    parts.extend(geom.geoms if geom.geom_type == 'MultiPolygon' else [geom])
for anchor, tolerance in [(Point(47, -19), .006), (Point(-97, 39), .035), (Point(-73.7, 45.55), .003)]:
    idx, = [i for i, rings in enumerate(coords) if Polygon(rings[0], rings[1:]).contains(anchor)]
    component, = [p for p in parts if p.contains(anchor)]
    coords[idx] = [[[round(x, 4), round(y, 4)] for x, y in ring]
                   for ring in mapping(component.simplify(tolerance))['coordinates']]
# Replace BOTH land and water in whole coastal windows. Keep the display,
# clipping and picking mask identical. No site radius or observer snapping.
# The same 10m source worldwide would quintuple the basemap and displace
# previously audited sites (including Mombasa and Nome).
windows = [
    (72, 18, 73.5, 20),   # Mumbai and the Konkan coast
    (-74.6, 40.3, -73.3, 41.1), # New York Harbor and Long Island Sound
    (-59, -35.5, -56, -34), # Rio de la Plata
    (-158.4, 21.1, -157.5, 21.8), # Oahu
    (124, 35, 128, 39),    # Yellow Sea / Han estuary
    (49, 25, 55, 30),      # northern Gulf
    (11, 44, 14, 46),      # northern Adriatic
    (26, 39, 31, 42),      # Marmara
    (-10, 37, -8, 40),     # Tagus
    (2, 50.8, 6, 53),      # Rhine / Meuse / Scheldt
    (34, 33, 37, 36.5),    # Levant
    (37, 14, 41, 18),      # Red Sea
    (42, 0, 49, 12),       # Horn of Africa
    (38, -7, 40.5, -5.8), # Zanzibar
    (69, 20, 73, 23),      # Gujarat
    (99, 1, 105, 5),       # Malacca Strait
    (118, 22, 121, 25),    # Taiwan Strait
    (126, -6, 131, 2),     # Maluku
    (-18, 32, -16, 33.5),  # Madeira
    (-151, -24, -148, -22), # Austral Islands
    (-18, 12, -15, 15),    # Gambia estuary
    (30, 45, 33, 48),      # Dnieper / Bug
]
mask = union_all([box(*w) for w in windows])
# Leave distant components byte-for-byte unchanged. Snapping to the
# 0.0001-degree grid only controls export precision, never a user's point.
def components(poly):
    for g in get_parts(poly):
        if g.geom_type == 'Polygon' and not g.is_empty:
            yield mapping(g)['coordinates']

untouched, edges = [], []
for rings in coords:
    poly = Polygon(rings[0], rings[1:])
    if not mask.intersects(poly):
        untouched.append(rings)
    else:
        edges.append(poly.buffer(0).difference(mask))
for part in parts:
    if mask.intersects(part):
        edges.append(part.intersection(mask).simplify(.001))
coast = set_precision(union_all(edges), .0001)
land['geometry']['coordinates'] = untouched + list(components(coast))
(out / 'land.json').write_text(json.dumps(land, separators=(',', ':')))
