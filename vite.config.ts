import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig(() => ({
  base: '/deepcuisine/',
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: null,
      includeAssets: ['icons/icon.svg', 'icons/apple-touch-icon.png'],
      manifest: {
        name: 'Deep Cuisine',
        short_name: 'Deep Cuisine',
        description: 'Deine Koch-App für entspanntes Kochen mit klaren Schritten und Timern.',
        lang: 'de',
        dir: 'ltr',
        theme_color: '#1f5c4a',
        background_color: '#fbf7f0',
        display: 'standalone',
        orientation: 'portrait',
        start_url: '/deepcuisine/',
        scope: '/deepcuisine/',
        icons: [
          {
            src: 'icons/icon-192.png',
            sizes: '192x192',
            type: 'image/png',
          },
          {
            src: 'icons/icon-512.png',
            sizes: '512x512',
            type: 'image/png',
          },
          {
            src: 'icons/icon-maskable-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,ico,json,webmanifest}'],
        cleanupOutdatedCaches: true,
      },
    }),
  ],
}));
