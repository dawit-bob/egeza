import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { viteSingleFile } from 'vite-plugin-singlefile';

// SINGLE=1 builds one self-contained HTML file (for quick sharing/preview).
const single = process.env.SINGLE === '1';
// NATIVE=1 builds for the Android (Capacitor) app: no service worker needed.
const native = process.env.NATIVE === '1';

export default defineConfig({
  base: './',
  plugins: [
    react(),
    ...(single ? [viteSingleFile()] : []),
    ...(!single && !native ? [VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icons/*.png'],
      manifest: {
        name: 'Egeza',
        short_name: 'Egeza',
        description: 'Get help. Give help. Get paid safely.',
        theme_color: '#00BCD4',
        background_color: '#FAF9F6',
        display: 'standalone',
        orientation: 'portrait',
        start_url: './',
        scope: './',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: { globPatterns: ['**/*.{js,css,html,png,svg,woff2}'] },
    })] : []),
  ],
  build: { outDir: single ? 'dist-single' : native ? 'dist-native' : 'dist' },
});
