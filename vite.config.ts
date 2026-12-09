import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// base './' lets the static build be hosted from any sub-path (GitHub Pages, S3, a folder).
export default defineConfig({
  base: './',
  plugins: [react()],
  build: { chunkSizeWarningLimit: 1200 },
})
