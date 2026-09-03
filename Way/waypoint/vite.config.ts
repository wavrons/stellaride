import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import path from 'path'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      // Precache the app shell ONLY. public/ holds ~11MB of airline logos (2,238 files,
      // used by two legacy flight components) and ~3MB of legacy page backgrounds. None
      // of that is needed offline, and precaching it would blow the storage budget on a
      // phone for assets the v5.5 routes never render.
      includeAssets: ['waypoint-icon.svg'],
      workbox: {
        globDirectory: 'dist',
        globPatterns: ['**/*.{js,css,html}', 'waypoint-icon.svg'],
        globIgnores: ['**/airline-logos/**', '**/*.{jpg,jpeg,png,heic}'],
        // Any navigation falls back to the shell, so a cold offline launch on a deep
        // link like /cluster/5/01 still boots instead of showing Safari's error page.
        navigateFallback: '/index.html',
        navigateFallbackDenylist: [/^\/api\//],
        cleanupOutdatedCaches: true,
        // Trip images are fetched authenticated and cached as blobs by
        // src/lib/placeImage.ts. They must not be handled here: signed URLs expire, so
        // a URL-keyed runtime cache would go stale and serve 403s offline.
        runtimeCaching: [],
      },
      manifest: {
        name: 'Waypoint',
        short_name: 'Waypoint',
        // Deliberately generic. manifest.webmanifest is served unauthenticated, so a
        // trip name here would publish it to anyone who requests the URL — and T3
        // forbids trip content in shipped assets. Caught by the T3 scan.
        description: 'Private travel companion',
        start_url: '/day',
        scope: '/',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#08090B',
        theme_color: '#08090B',
        icons: [
          { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
          {
            src: '/icon-512-maskable.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
    }),
  ],
  // Vercel serves this project at the domain root. A '/waypoint/' base is GitHub
  // Pages config: it emits asset URLs like /waypoint/assets/x.js which 404 on Vercel,
  // and vercel.json rewrites the 404 to index.html, so the browser gets HTML where it
  // expects JS and the app renders blank. Keep this '/'.
  base: '/',
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  build: {
    outDir: 'dist',
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ['react', 'react-dom', 'react-router-dom'],
          supabase: ['@supabase/supabase-js'],
          ui: ['framer-motion', '@phosphor-icons/react'],
        },
      },
    },
  },
})
