import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'
import { fileURLToPath, URL } from 'node:url'
import { manifest } from './src/lib/pwa.ts'

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      // a nova versão assume sozinha e a página recarrega (registro em src/main.tsx)
      registerType: 'autoUpdate',
      injectRegister: false,
      manifest,
      workbox: {
        // guarda só os arquivos do próprio app; nada do Supabase passa pelo cache
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        // fontes de alfabetos que o app não usa ficam de fora
        globIgnores: ['**/*-{cyrillic,cyrillic-ext,greek,greek-ext,vietnamese}-*.woff2'],
        navigateFallback: '/index.html',
        cleanupOutdatedCaches: true,
        clientsClaim: true,
        skipWaiting: true,
        runtimeCaching: [],
        // notificações de lembrete (public/push-handler.js)
        importScripts: ['push-handler.js'],
      },
    }),
  ],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    include: ['src/**/*.test.{ts,tsx}'],
    // os testes nunca falam com o Supabase de verdade
    env: {
      VITE_SUPABASE_URL: 'http://supabase.test',
      VITE_SUPABASE_ANON_KEY: 'chave-de-teste',
    },
    coverage: {
      provider: 'v8',
      include: ['src/lib/**', 'src/components/**', 'src/hooks/**'],
      exclude: ['src/lib/database.types.ts'],
    },
  },
})
