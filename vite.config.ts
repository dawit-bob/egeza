import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { viteSingleFile } from 'vite-plugin-singlefile';

// SINGLE=1 builds one self-contained HTML file (for quick sharing/preview).
const single = process.env.SINGLE === '1';
// NATIVE=1 builds for the Android (Capacitor) app: no service worker needed.
const native = process.env.NATIVE === '1';
// The APK is served from the website only; never pack it inside the app itself.
import { rmSync } from 'node:fs';
import { resolve } from 'node:path';
const dropApk = { name: 'drop-apk', apply: 'build' as const, closeBundle() { if (native || process.env.SINGLE === '1') rmSync(resolve(native ? 'dist-native' : 'dist-single', 'Egeza.apk'), { force: true }); } };

// Content-Security-Policy for the hosted web app (GitHub Pages can't send headers, so it goes in a meta tag).
const CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  "connect-src 'self'",
  "worker-src 'self'",
  "manifest-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'none'",
].join('; ');
const cspPlugin = {
  name: 'egeza-csp',
  transformIndexHtml: (html: string) =>
    html.replace('<meta charset="UTF-8" />', `<meta charset="UTF-8" />\n    <meta http-equiv="Content-Security-Policy" content="${CSP}" />\n    <meta name="referrer" content="no-referrer" />`),
};

export default defineConfig({
  base: './',
  plugins: [dropApk, 
    react(),
    ...(!single && !native ? [cspPlugin] : []),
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
