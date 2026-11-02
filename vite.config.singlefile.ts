import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath } from 'node:url'

// Builds a standalone index.html with no server, no service worker and no
// external requests, so the app can be handed to a phone as a single file.
// Output is a classic IIFE, not an ES module: Safari refuses module scripts
// on file:// URLs, which is what an iPhone uses when opening from Files.
export default defineConfig({
  base: './',
  plugins: [react()],
  resolve: {
    alias: {
      'virtual:pwa-register': fileURLToPath(
        new URL('./build-single/pwa-register-stub.ts', import.meta.url)
      )
    }
  },
  build: {
    outDir: 'dist-single',
    emptyOutDir: true,
    cssCodeSplit: false,
    modulePreload: false,
    target: 'safari14',
    assetsInlineLimit: 100_000_000,
    rollupOptions: {
      output: {
        format: 'iife',
        inlineDynamicImports: true,
        entryFileNames: 'app.js',
        assetFileNames: 'app.[ext]'
      }
    }
  }
})
