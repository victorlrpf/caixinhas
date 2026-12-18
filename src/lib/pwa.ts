import type { ManifestOptions } from 'vite-plugin-pwa'

/** Cor da barra do sistema: igual ao fundo do app (zinc-50) */
export const THEME_COLOR = '#fafafa'

/** Manifesto do app instalável (lido pelo vite-plugin-pwa no vite.config.ts) */
export const manifest: Partial<ManifestOptions> = {
  id: '/',
  name: 'Caixinha: guarde dinheiro em grupo',
  short_name: 'Caixinha',
  description: 'Guarde dinheiro em grupo e acompanhe a meta da caixinha.',
  lang: 'pt-BR',
  dir: 'ltr',
  start_url: '/',
  scope: '/',
  display: 'standalone',
  orientation: 'portrait',
  background_color: THEME_COLOR,
  theme_color: THEME_COLOR,
  categories: ['finance'],
  icons: [
    { src: '/pwa-64x64.png', sizes: '64x64', type: 'image/png' },
    { src: '/pwa-192x192.png', sizes: '192x192', type: 'image/png' },
    { src: '/pwa-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
    {
      src: '/maskable-icon-192x192.png',
      sizes: '192x192',
      type: 'image/png',
      purpose: 'maskable',
    },
    {
      src: '/maskable-icon-512x512.png',
      sizes: '512x512',
      type: 'image/png',
      purpose: 'maskable',
    },
  ],
}
