import type { Atlas, Journey, WorldMap } from './types'

export interface Loaded { atlas: Atlas; geometry: GeoJSON.FeatureCollection; land: GeoJSON.Feature; borders: GeoJSON.FeatureCollection }
export async function loadAll(): Promise<Loaded> {
  const base = import.meta.env.BASE_URL
  const get = async <T,>(name: string): Promise<T> => {
    const r = await fetch(`${base}data/${name}`)
    if (!r.ok) throw new Error(`${name}: ${r.status}`)
    return r.json()
  }
  const [atlas, geometry, land, borders] = await Promise.all([get<Atlas>('atlas.json'), get<GeoJSON.FeatureCollection>('geometry.json'), get<GeoJSON.Feature>('land.json'), get<GeoJSON.FeatureCollection>('borders.json')])
  return { atlas, geometry, land, borders }
}

/** Historical map annotations are loaded only when the viewer is opened. */
let worldMapsPromise: Promise<WorldMap[]> | null = null
export function loadWorldMaps(): Promise<WorldMap[]> {
  worldMapsPromise ??= fetch(`${import.meta.env.BASE_URL}data/worldmaps.json`).then((r) => { if (!r.ok) throw new Error(`worldmaps.json: ${r.status}`); return r.json() })
  return worldMapsPromise
}

/** Journeys are loaded only when the Journey mode is first opened (they are not part of atlas.json). */
let journeysPromise: Promise<Journey[]> | null = null
export function loadJourneys(): Promise<Journey[]> {
  journeysPromise ??= fetch(`${import.meta.env.BASE_URL}data/journeys.json`).then((r) => { if (!r.ok) throw new Error(`journeys.json: ${r.status}`); return r.json() })
  return journeysPromise
}
