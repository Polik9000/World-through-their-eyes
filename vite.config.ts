import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// base './' lets the static build be hosted from any sub-path (GitHub Pages, S3, a folder).
export default defineConfig({
  base: './',
  plugins: [react()],
  // MapLibre is ~1 MB of the bundle; its own chunk is cached across app releases and the app shell stays small.
  build: { chunkSizeWarningLimit: 1100, rollupOptions: { output: { manualChunks: { maplibre: ['maplibre-gl'] } } } },
})
