"""Reapply after build_geometry.py. Keep the same shoreline for display, clipping and picking."""
import hashlib
import json
from pathlib import Path
from shapely.geometry import shape, mapping, Polygon, Point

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
    geom = shape(f['geometry'])
    parts.extend(geom.geoms if geom.geom_type == 'MultiPolygon' else [geom])
for anchor, tolerance in [(Point(47, -19), .006), (Point(-97, 39), .035), (Point(-73.7, 45.55), .003)]:
    idx, = [i for i, rings in enumerate(coords) if Polygon(rings[0], rings[1:]).contains(anchor)]
    component, = [p for p in parts if p.contains(anchor)]
    coords[idx] = [[[round(x, 4), round(y, 4)] for x, y in ring]
                   for ring in mapping(component.simplify(tolerance))['coordinates']]
(out / 'land.json').write_text(json.dumps(land, separators=(',', ':')))
