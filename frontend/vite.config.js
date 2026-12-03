import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],

  build: {
    sourcemap: false,
    target: 'es2020',
    chunkSizeWarningLimit: 500,
    // The prerender build reads the same asset names as the client build,
    // so a static page's <img src> points at a file that exists.
    assetsDir: 'assets',
    ssrEmitAssets: true,
  },
})
