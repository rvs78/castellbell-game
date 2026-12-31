/** Dibuja el código QR de la dirección oficial en public/qr.svg: npm run qr. Se genera aquí y no en el móvil, que así no carga ninguna biblioteca. */
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import qrcode from 'qrcode-generator'

const raiz = fileURLToPath(new URL('..', import.meta.url)),
  /** Margen en blanco que piden los lectores, en módulos. */
  MARGEN = 4
/** SVG del código de un texto: un solo trazo, con las filas de módulos seguidos unidas. */
export function dibuja(texto) {
  const q = qrcode(0, 'M')
  q.addData(texto)
  q.make()
  const n = q.getModuleCount(),
    lado = n + MARGEN * 2
  let d = ''
  for (let f = 0; f < n; f++)
    for (let c = 0; c < n; c++) {
      if (!q.isDark(f, c)) continue
      let a = 1
      while (c + a < n && q.isDark(f, c + a)) a++
      d += `M${c + MARGEN} ${f + MARGEN}h${a}v1h-${a}z`
      c += a
    }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${lado} ${lado}" shape-rendering="crispEdges"><path fill="#fff" d="M0 0h${lado}v${lado}H0z"/><path fill="#0a1230" d="${d}"/></svg>\n`
}
/** La dirección oficial, de `src/ui/sitio.ts`. */
export const sitio = () => /SITIO = '([^']+)'/.exec(readFileSync(raiz + 'src/ui/sitio.ts', 'utf8'))[1]
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  writeFileSync(raiz + 'public/qr.svg', dibuja(sitio()))
  console.log('public/qr.svg:', sitio())
}
