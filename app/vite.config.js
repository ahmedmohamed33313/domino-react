import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

// base './' lets the build run from any sub-path (GitHub Pages project sites, local preview).
export default defineConfig({
  base: './',
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg'],
      workbox: { globPatterns: ['**/*.{js,css,html,svg,png,jpg,woff2}'], navigateFallback: 'index.html' },
      manifest: {
        name: 'Domino', short_name: 'Domino', description: 'Egyptian dominoes and All Fives',
        start_url: './', scope: './', display: 'standalone', orientation: 'any',
        background_color: '#0b0804', theme_color: '#0b0804',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' },
        ],
      },
    }),
  ],
  build: { outDir: 'dist', chunkSizeWarningLimit: 600 },
});
