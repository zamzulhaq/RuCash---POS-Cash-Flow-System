import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'icons.svg', 'template-laporan.pdf'],
      manifest: {
        name: 'RuCash — POS & Cash Flow System',
        short_name: 'RuCash',
        description:
          'POS & Cash Flow System — Muslimahpreneur Day (SMP & SMA Banat Takwin Huffazh)',
        theme_color: '#A6F46E',
        background_color: '#F4F7F2',
        display: 'standalone',
        start_url: '/',
        icons: [
          {
            src: '/favicon.svg',
            sizes: 'any',
            type: 'image/svg+xml',
            purpose: 'any maskable',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2,pdf}'],
        navigateFallback: '/index.html',
      },
    }),
  ],
})
