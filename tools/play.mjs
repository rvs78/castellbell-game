import { execSync } from 'node:child_process'
import { join } from 'node:path'
// Conduce el juego real en un móvil emulado. Uso: node tools/play.mjs <carpeta> <guion.mjs> [portrait|landscape]
import { createRequire } from 'node:module'
import { pathToFileURL } from 'node:url'
// Playwright: el del proyecto si está instalado y, si no, el global (npm i -g playwright && npx playwright install chromium).
const { chromium } = (() => {
  for (const d of [import.meta.url, join(execSync('npm root -g', { encoding: 'utf8' }).trim(), 'x.js')])
    try {
      return createRequire(d)('playwright')
    } catch {
      /* siguiente */
    }
  console.error('Falta Playwright: npm i -g playwright && npx playwright install chromium')
  process.exit(1)
})()
const [out, script, o = 'landscape'] = process.argv.slice(2),
  url = process.env.URL ?? 'http://localhost:5173/?debug'
const b = await chromium.launch({
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  }),
  p = await b.newPage({
    viewport: o === 'portrait' ? { width: 390, height: 844 } : { width: 844, height: 390 },
    hasTouch: true,
    isMobile: true,
    deviceScaleFactor: 1,
  }),
  errs = []
p.on('console', m => {
  if (['error', 'warning'].includes(m.type()) && !/GPU stall|GL Driver/.test(m.text())) errs.push(m.text())
})
p.on('pageerror', e => errs.push('PAGEERROR ' + (e.stack || `${e.name}: ${e.message}`)))
p.setDefaultTimeout(20000)
const t0 = Date.now()
try {
  await p.goto(url)
  await Promise.race([
    p.waitForSelector('#home', { timeout: 60000 }),
    (async () => {
      while (!errs.some(e => /^(PAGEERROR|\w*Error)/.test(e))) await new Promise(r => setTimeout(r, 200))
      throw new Error('El juego no arranca')
    })(),
  ])
  console.log('carga', Date.now() - t0, 'ms')
  await (
    await import(pathToFileURL(script).href)
  ).default(p, async n => {
    await p.screenshot({ timeout: 25000, path: `${out}/${n}.png` })
    console.log(n, (await p.textContent('#debug')).replace(/\n/, ' '))
  })
} catch (e) {
  console.log('FALLO', e.message.slice(0, 600))
  await p.screenshot({ timeout: 25000, path: `${out}/fallo.png` })
}
console.log(errs.length ? 'ERRORES:\n' + [...new Set(errs)].slice(0, 12).join('\n').slice(0, 3000) : 'consola limpia')
await Promise.race([b.close(), new Promise(r => setTimeout(r, 3000))])
process.exit(0)
