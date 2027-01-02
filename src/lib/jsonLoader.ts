import { dataUrl } from './dataUrl'

export async function readJson<T>(name: string): Promise<T> {
  const url = dataUrl(name)
  for (let attempt = 0; ; attempt++) {
    let response: Response
    try {
      response = await fetch(url)
    } catch (error) {
      if (attempt || !(error instanceof TypeError)) throw error
      continue
    }
    if (response.ok) return response.json()
    if (attempt || response.status < 500) throw new Error(`${name}: ${response.status}`)
  }
}

// Share concurrent requests and successful results, but allow reopening after a failure.
export function cachedJson<T>(name: string): () => Promise<T> {
  let pending: Promise<T> | undefined
  return () => pending ??= readJson<T>(name).catch(error => {
    pending = undefined
    throw error
  })
}
