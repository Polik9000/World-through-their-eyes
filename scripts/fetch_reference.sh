#!/usr/bin/env bash
# Downloads Natural Earth 1:50m and 1:10m vector data (public domain: https://www.naturalearthdata.com/about/terms-of-use/)
set -euo pipefail
cd "$(dirname "$0")/../data"
mkdir -p reference
cd reference
base=https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson
for f in ne_50m_admin_0_countries ne_50m_land ne_10m_land; do
  [ -f "$f.geojson" ] || curl -fsSL -o "$f.geojson" "$base/$f.geojson"
done
