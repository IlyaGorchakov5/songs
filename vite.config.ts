/// <reference types="vitest/config" />
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig(({ command }) => ({
  // GitHub Pages serves the app from /songs/, so built URLs need that
  // prefix. The dev server stays at the root.
  base: command === 'build' ? '/songs/' : '/',
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      workbox: {
        // The self-hosted display faces must survive going offline too.
        globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2}']
      },
      manifest: {
        name: 'Мурашки — суфлёр для голоса',
        short_name: 'Мурашки',
        description: 'Personal vocal teleprompter with lyric timing calibration',
        theme_color: '#eff1ea',
        background_color: '#eff1ea',
        id: './',
        start_url: './',
        scope: './',
        display: 'standalone',
        orientation: 'portrait',
        icons: [
          {
            src: 'icon-192.png',
            sizes: '192x192',
            type: 'image/png'
          },
          {
            src: 'icon-512.png',
            sizes: '512x512',
            type: 'image/png'
          }
        ]
      }
    })
  ],
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test/setup.ts'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html'],
      include: ['src/**/*.{ts,tsx}'],
      exclude: [
        'src/main.tsx',
        'src/songs.ts',
        'src/types.ts',
        'src/vite-env.d.ts',
        'src/test/**',
        // Rendered by nothing while the calibration panel and the
        // backing-track picker are hidden.
        'src/components/CalibrationPanel.tsx',
        'src/components/ProfileBar.tsx',
        // Static brand artwork, nothing to assert.
        'src/components/GooseMark.tsx'
      ],
      thresholds: {
        lines: 80,
        statements: 80,
        functions: 80,
        branches: 75
      }
    }
  }
}))
