import react from '@vitejs/plugin-react'
import { loadEnv } from 'vite'
import { defineConfig } from 'vitest/config'

export default defineConfig(({ mode }) => {
  const tileUrl = loadEnv(mode, process.cwd(), 'VITE_').VITE_MAP_TILE_URL

  return {
    plugins: [react(), {
      name: 'tile-central-da-consulta',
      transformIndexHtml() {
        if (tileUrl && tileUrl !== 'https://tile.openstreetmap.org/{z}/{x}/{y}.png') return []
        // Nesta faixa de telas, fitBounds usa zoom 12 e o tile central de Bauru
        // fica visível na primeira renderização. O navegador reutiliza a imagem no Leaflet.
        return [{
          tag: 'link',
          attrs: {
            rel: 'preload',
            as: 'image',
            href: 'https://tile.openstreetmap.org/12/1489/2308.png',
            media: '(min-width: 350px) and (max-width: 650px) and (min-height: 480px)',
            fetchpriority: 'high',
          },
          injectTo: 'head',
        }]
      },
    }],
    build: { license: { fileName: 'licencas.md' } },
    test: { include: ['src/**/*.test.ts'] },
  }
})
