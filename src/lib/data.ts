import type { Atlas } from './types'

export interface Loaded { atlas: Atlas; geometry: GeoJSON.FeatureCollection; land: GeoJSON.Feature; borders: GeoJSON.FeatureCollection }
export async function loadAll(): Promise<Loaded> {
  const base = import.meta.env.BASE_URL
  const get = async <T,>(name: string): Promise<T> => {
    const r = await fetch(`${base}data/${name}`)
    if (!r.ok) throw new Error(`${name}: ${r.status}`)
    return r.json()
  }
  const [atlas, geometry, land, borders] = await Promise.all([get<Atlas>('atlas.json'), get<GeoJSON.FeatureCollection>('modern_geometry.json'), get<GeoJSON.Feature>('land.json'), get<GeoJSON.FeatureCollection>('borders.json')])
  return { atlas, geometry, land, borders }
}
