import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  base: '/art-inventory/',
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['src/assets/*.svg'],
      manifest: {
        name: 'Art Inventory',
        short_name: 'Art Inventory',
        description: 'Inventaire mobile de matériel artistique',
        theme_color: '#F5F2ED',
        background_color: '#F5F2ED',
        display: 'standalone',
      },
    }),
  ],
})
