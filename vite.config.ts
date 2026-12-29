import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { createHash } from 'node:crypto'
import { readFileSync, readdirSync } from 'node:fs'

// GitHub Pages caches public files independently of the JS bundle. Keep
// canonical data/ URLs for research links, but pin the app to immutable copies.
const assets = readdirSync('public/data').filter(name => name.endsWith('.json')).map(name => {
  const source = readFileSync('public/data/' + name)
  const hash = createHash('sha256').update(source).digest('hex').slice(0, 16)
  return { name, source, fileName: 'assets/' + hash + '/' + name }
})

// base './' lets the static build be hosted from any sub-path (GitHub Pages, S3, a folder).
export default defineConfig({
  base: './',
  plugins: [react(), {
    name: 'version-atlas-data',
    apply: 'build',
    config: () => ({ define: {
      'import.meta.env.WTTE_DATA': JSON.stringify(Object.fromEntries(assets.map(a => [a.name, a.fileName]))),
    } }),
    generateBundle() {
      for (const { source, fileName } of assets) this.emitFile({ type: 'asset', source, fileName })
    },
  }],
  // MapLibre is ~1 MB of the bundle; its own chunk is cached across app releases and the app shell stays small.
  build: { chunkSizeWarningLimit: 1100, rollupOptions: { output: { manualChunks: { 'statistical-inputs': ['./data/knowledge/stat-shapes.json', './data/knowledge/stat-series.json', './data/knowledge/stat-bands.json'], maplibre: ['maplibre-gl'] } } } },
})
