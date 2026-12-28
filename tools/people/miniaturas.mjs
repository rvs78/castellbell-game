// Miniaturas del creador (cabezas y ropa). Uso: con `npm run dev` en marcha, node tools/people/miniaturas.mjs <carpeta de salida>
import { createRequire } from 'node:module'
import fs from 'node:fs'
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright'),
  b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }),
  p = await b.newPage()
p.on('console', m => /error|warning/.test(m.type()) && !/GPU stall|GL Driver/.test(m.text()) && console.log(m.text().slice(0, 400)))
p.on('pageerror', e => {
  console.log(e.stack)
  process.exit(1)
})
await p.goto('http://localhost:5173/tools/people/miniaturas.html')
await p.waitForFunction(() => window.listo, null, { timeout: 70000 })
for (const k of ['cabezas', 'ropa']) {
  const u = await p.evaluate(k => window.listo[k], k)
  fs.writeFileSync(`${process.argv[2]}/${k}.webp`, Buffer.from(u.split(',')[1], 'base64'))
  console.log(k, fs.statSync(`${process.argv[2]}/${k}.webp`).size)
}
await b.close()
