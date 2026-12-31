import { defineConfig, type Plugin } from 'vite'
/** La hoja de estilos del juego va detrás de la pantalla de carga: así esta se pinta sin esperarla. */
const estilosDetras = (): Plugin => ({
  name: 'estilos-detras',
  enforce: 'post',
  transformIndexHtml: {
    order: 'post',
    handler(html) {
      const l: string[] = []
      return html.replace(/\s*<link rel="stylesheet"[^>]*>/g, m => (l.push(m.trim()), '')).replace('<!--estilos-->', () => l.join('\n'))
    },
  },
})
export default defineConfig({
  base: './',
  plugins: [estilosDetras()],
  build: { target: 'es2022', chunkSizeWarningLimit: 1200 },
  server: { host: true },
})
