/** Pruebas en el juego real: npm run prueba -- conduccion policia. Sin nombres, las lista. Dos navegadores como máximo a la vez. */
import { spawn } from 'node:child_process'
import { mkdirSync, readFileSync, rmSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
const aqui = fileURLToPath(new URL('.', import.meta.url)),
  raiz = fileURLToPath(new URL('../..', import.meta.url)),
  T = JSON.parse(readFileSync(aqui + 'pruebas.json', 'utf8')),
  pide = process.argv.slice(2)
if (!pide.length) {
  for (const [k, t] of Object.entries(T)) console.log(`${k.padEnd(14)} ${t.que}\n${' '.repeat(15)}Esperado: ${t.esperado}`)
  process.exit(0)
}
const mal = pide.filter(k => !T[k])
if (mal.length) {
  console.error('No existe:', mal.join(', '))
  process.exit(1)
}
const base = process.env.URL ?? 'http://localhost:5173/?debug&calidad=0',
  viva = () =>
    fetch(base).then(
      r => r.ok,
      () => false,
    )
let vite = null
if (!(await viva())) {
  if (process.env.URL) {
    console.error('No responde', base)
    process.exit(1)
  }
  vite = spawn(process.execPath, [raiz + 'node_modules/vite/bin/vite.js', '--port', '5173', '--strictPort'], { cwd: raiz, stdio: 'ignore' })
  for (let i = 0; i < 40 && !(await viva()); i++) await new Promise(r => setTimeout(r, 250))
}
let fallos = 0
const cola = [...pide]
const una = k =>
  new Promise(fin => {
    const out = `${raiz}capturas/${k}`
    rmSync(out, { recursive: true, force: true })
    mkdirSync(out, { recursive: true })
    let t = ''
    const h = spawn(process.execPath, [raiz + 'tools/play.mjs', out, `${aqui}${k}.mjs`, T[k].vertical ? 'portrait' : 'landscape'], {
        cwd: raiz,
        env: { ...process.env, URL: T[k].publica ? base.replace(/[?].*/, '') : base },
      }),
      tope = setTimeout(() => {
        t += 'FALLO: más de 160 s\n'
        h.kill('SIGKILL')
      }, 160000)
    for (const s of [h.stdout, h.stderr]) s.on('data', d => (t += d))
    h.on('close', c => {
      clearTimeout(tope)
      const ok = !c && !/^(FALLO|ERRORES)/m.test(t)
      if (!ok) fallos++
      console.log(`\n== ${k}: ${ok ? 'sin errores' : 'CON ERRORES'}\n${t.trim()}\nEsperado: ${T[k].esperado}\nCapturas: capturas/${k}/`)
      fin()
    })
  })
await Promise.all(
  [0, 1].map(async () => {
    while (cola.length) await una(cola.shift())
  }),
)
vite?.kill()
process.exit(fallos ? 1 : 0)
