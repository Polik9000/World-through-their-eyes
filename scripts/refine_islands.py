"""Reapply after build_geometry.py. Keep the same shoreline for display, clipping and picking."""
import hashlib
import json
from pathlib import Path
from shapely.geometry import shape, mapping, Polygon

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
(out / 'land.json').write_text(json.dumps(land, separators=(',', ':')))
