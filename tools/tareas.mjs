/** Lista las tareas libres, en curso y bloqueadas. `npm run tareas -- --validar` comprueba agentes/tareas.json. */
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
process.chdir(fileURLToPath(new URL('..', import.meta.url)))
const lee = f => JSON.parse(readFileSync(f, 'utf8')),
  { tareas: T, zonas } = lee('agentes/tareas.json'),
  S = lee('agentes/tareas.schema.json').properties.tareas.items,
  P = lee('tools/pruebas/pruebas.json'),
  por = new Map(T.map(t => [t.id, t])),
  mal = []
for (const t of T) {
  const e = m => mal.push(`${t.id}: ${m}`)
  for (const k of S.required) if (t[k] === undefined) e(`falta «${k}»`)
  for (const [k, v] of Object.entries(t)) {
    const p = S.properties[k]
    if (!p) {
      e(`campo desconocido «${k}»`)
      continue
    }
    if (p.enum && !p.enum.includes(v)) e(`${k} no admite «${v}»`)
    if (p.pattern && !new RegExp(p.pattern).test(v)) e(`${k} mal escrito`)
    if (p.type === 'array' ? !Array.isArray(v) : p.type && typeof v !== p.type) e(`${k} debe ser ${p.type}`)
  }
  if (!zonas[t.zona]) e(`zona desconocida «${t.zona}»`)
  if (por.get(t.id) !== t) e('identificador repetido')
  if (t.estado === 'bloqueada' && !t.necesitaDelAutor) e('bloqueada sin decir qué falta')
  for (const d of t.dependeDe ?? []) if (!por.has(d)) e(`depende de ${d}, que no existe`)
  for (const p of t.pruebas ?? []) if (!P[p]) e(`no existe la prueba «${p}»`)
  if (t.estado !== 'hecha') for (const f of [...(t.archivos ?? []), ...(t.flujo ? [t.flujo] : [])]) if (!existsSync(f)) e(`no existe ${f}`)
}
const ciclo = (id, vistos) =>
  vistos.includes(id) ? [...vistos, id] : (por.get(id)?.dependeDe ?? []).map(d => ciclo(d, [...vistos, id])).find(Boolean)
for (const t of T) {
  const c = ciclo(t.id, [])
  if (c) {
    mal.push('dependencias en círculo: ' + c.join(' → '))
    break
  }
}
if (mal.length) {
  console.error('agentes/tareas.json tiene errores:\n- ' + mal.join('\n- '))
  process.exit(1)
}
if (process.argv.includes('--validar')) {
  console.log(`${T.length} tareas correctas`)
  process.exit(0)
}
/** Una rama ya incorporada a main no reserva nada, aunque siga en GitHub. Si no se conoce la confirmación, cuenta como en curso. */
const integrada = sha => {
  try {
    execFileSync('git', ['merge-base', '--is-ancestor', sha, 'origin/main'], { stdio: 'ignore' })
    return true
  } catch {
    return false
  }
}
let ramas = null
try {
  ramas = execFileSync('git', ['ls-remote', '--heads', 'origin', 'tarea/*'], {
    encoding: 'utf8',
    timeout: 20000,
    stdio: ['ignore', 'pipe', 'ignore'],
  })
    .split('\n')
    .filter(Boolean)
    .map(l => l.split(/\s+refs\/heads\/tarea\//))
    .filter(([sha]) => !integrada(sha))
    .map(([, id]) => id)
} catch {
  console.log('Aviso: no se han podido consultar las ramas de origin; puede haber tareas en curso que no aparezcan.\n')
}
const curso = T.filter(t => t.estado !== 'hecha' && ramas?.includes(t.id)),
  abre = t => t.dependeDe.filter(d => por.get(d).estado !== 'hecha'),
  orden = { alta: 0, media: 1, baja: 2 }
const toca = (a, b) => a.archivos.some(x => b.archivos.some(y => x === y || x.startsWith(y + '/') || y.startsWith(x + '/'))),
  libre = [],
  espera = []
for (const t of T.filter(t => t.estado !== 'hecha' && !curso.includes(t)).sort((a, b) => orden[a.prioridad] - orden[b.prioridad])) {
  const d = abre(t),
    ex = curso.find(c => c.exclusiva),
    por =
      t.estado === 'bloqueada'
        ? 'falta del autor: ' + t.necesitaDelAutor
        : d.length
          ? 'espera a ' + d.join(', ')
          : ex
            ? `${ex.id} es exclusiva y está en curso`
            : t.exclusiva && curso.length
              ? 'exclusiva: espera a que no haya ramas abiertas'
              : ''
  if (por) espera.push(`${t.id}  ${t.titulo}: ${por}`)
  else {
    const c = curso.filter(c => toca(c, t)).map(c => c.id)
    libre.push(
      `${t.id}  [${t.prioridad}, ${t.zona}] ${t.titulo}${t.necesitaDelAutor ? ` (requiere: ${t.necesitaDelAutor})` : ''}${t.exclusiva ? ' (exclusiva)' : ''}${c.length ? ` (comparte archivos con ${c.join(', ')})` : ''}`,
    )
  }
}
for (const [n, l] of [
  ['Libres', libre],
  ['En curso', curso.map(t => `${t.id}  ${t.titulo}`)],
  ['En espera', espera],
])
  console.log(`${n} (${l.length})\n${l.map(x => '  ' + x).join('\n') || '  ninguna'}\n`)
