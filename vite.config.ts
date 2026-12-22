import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

// base './' so the build works under /app on the same domain as the legacy app
export default defineConfig({
  base: './',
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: 'auto',
      includeAssets: ['fonts/*.woff2', 'fonts/*.ttf', 'fonts/fonts.css', 'icon.svg'],
      manifest: {
        name: 'آيرون جيت — المبيعات', short_name: 'المبيعات', lang: 'ar', dir: 'rtl',
        start_url: './', scope: './', display: 'standalone', background_color: '#f3f4f6', theme_color: '#0f2a52',
        icons: [{ src: 'icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' }],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,woff2,ttf,svg}'],
        // never cache Supabase API calls
        navigateFallbackDenylist: [/^\/rest\//, /^\/auth\//],
      },
    }),
  ],
  build: {
    outDir: 'dist', sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks(id: string) {
          if (!id.includes('node_modules')) return
          if (/[\\/]node_modules[\\/](react|react-dom|scheduler|react-router|react-router-dom|@remix-run|use-sync-external-store)[\\/]/.test(id)) return 'react'
          if (id.includes('@supabase')) return 'supabase'
          if (id.includes('@tanstack')) return 'tanstack'
        },
      },
    },
  },
})
