// Graba con Gemini (OpenRouter) las frases del guion que aún no tienen voz. Cuesta dinero: pide permiso al autor antes de usarlo.
// Uso: OPENROUTER_API_KEY=… node tools/voces.mjs [--tope 2] [--repite clave,clave] [--lista]
import { execFile } from 'node:child_process'
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { promisify } from 'node:util'
import { createServer } from 'vite'
const corre = promisify(execFile),
  arg = n => (process.argv.includes('--' + n) ? process.argv[process.argv.indexOf('--' + n) + 1] : ''),
  TOPE = +(arg('tope') || 1),
  REPITE = new Set(arg('repite').split(',').filter(Boolean)),
  DIR = 'public/voces',
  INDICE = 'src/audio/voces.json',
  /** Dólares por segundo de audio: 25 fichas a 18 $ el millón, la tarifa de 2027. */ PRECIO = (25 * 18) / 1e6,
  LENGUA = {
    es: 'Habla en español de España, con el acento natural de un pueblo de la Cataluña interior. ',
    ca: 'Parla en català central, amb accent natural del Bages. ',
  }
const vite = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' }),
  { guion, PAPEL } = await vite.ssrLoadModule('/src/audio/guion.ts'),
  { clave, dicho } = await vite.ssrLoadModule('/src/audio/voces.ts')
await vite.close()
const L = guion().map(l => ({ ...l, k: clave(l.rol, l.texto) })),
  vivas = new Set(L.map(l => l.k)),
  indice = JSON.parse(readFileSync(INDICE, 'utf8')),
  falta = L.filter(l => REPITE.has(l.k) || !existsSync(`${DIR}/${l.k}.mp3`) || existsSync(`${DIR}/${l.k}.wav`))
mkdirSync(DIR, { recursive: true })
if (process.argv.includes('--lista')) {
  writeFileSync(1, L.map(l => `${l.k}\t${l.lengua}\t${dicho(l.texto)}\n`).join(''))
  process.exit()
}
let gasto = 0
const guarda = () => {
  const o = Object.fromEntries(
    Object.entries(indice)
      .filter(([k]) => vivas.has(k))
      .sort(([a], [b]) => (a < b ? -1 : 1)),
  )
  writeFileSync(INDICE, JSON.stringify(o, null, 2) + '\n')
}
async function mide(k) {
  const { stdout } = await corre('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', `${DIR}/${k}.mp3`])
  indice[k] = Math.round(+stdout * 10)
}
for (const l of L) if (!(l.k in indice) && existsSync(`${DIR}/${l.k}.mp3`)) await mide(l.k)
async function pide(l) {
  const [voice, caracter] = PAPEL[l.rol],
    r = await fetch('https://openrouter.ai/api/v1/audio/speech', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}` },
      body: JSON.stringify({
        model: 'google/gemini-3.8-flash-tts',
        input: dicho(l.texto),
        voice,
        instructions: LENGUA[l.lengua] + caracter,
        response_format: 'wav',
      }),
      signal: AbortSignal.timeout(90000),
    })
  if (!r.ok) throw new Error(`${r.status} ${(await r.text()).slice(0, 200)}`)
  const b = Buffer.from(await r.arrayBuffer())
  gasto += (b.length / 48000) * PRECIO
  return b
}
const ffmpeg = (...a) => corre('ffmpeg', ['-nostdin', '-v', 'error', '-y', ...a], { timeout: 15000 })
async function graba(l) {
  const wav = `${DIR}/${l.k}.wav`,
    limpio = `${DIR}/${l.k}.limpio.wav`,
    corta = 'silenceremove=start_periods=1:start_threshold=-55dB:start_silence=0.1'
  // si una conversión se interrumpió, no se paga dos veces
  if (!existsSync(wav)) writeFileSync(wav, await pide(l))
  // sin silencios en los extremos y todas al mismo volumen. En dos pasos: encadenados, ffmpeg se queda colgado con algunas frases
  await ffmpeg('-i', wav, '-af', `${corta},areverse,${corta},areverse`, limpio)
  await ffmpeg(
    ...['-i', limpio, '-af', 'loudnorm=I=-17:TP=-1.5:LRA=11', '-ar', '24000', '-ac', '1'],
    ...['-b:a', '40k', '-map_metadata', '-1', `${DIR}/${l.k}.mp3`],
  )
  rmSync(wav)
  rmSync(limpio)
  await mide(l.k)
  guarda()
}
let i = 0,
  fallos = 0
console.log(`${falta.length} frases por grabar`)
await Promise.all(
  Array.from({ length: 3 }, async () => {
    while (i < falta.length && gasto < TOPE && fallos < 12) {
      const l = falta[i++]
      try {
        await graba(l).catch(() => new Promise(r => setTimeout(r, 4000)).then(() => graba(l)))
      } catch (e) {
        // al agotarse los fallos se para, para no gastar a ciegas
        fallos++
        console.log('FALLO', l.k, e.message)
      }
      if (i % 25 === 0) console.log(`${i} de ${falta.length}, ${gasto.toFixed(3)} $ como mucho`)
    }
  }),
)
for (const f of readdirSync(DIR)) if (f.endsWith('.mp3') && !vivas.has(f.slice(0, -4))) rmSync(`${DIR}/${f}`)
guarda()
console.log(`Fin: ${Object.keys(indice).length} grabadas de ${L.length}, ${fallos} fallos, ${gasto.toFixed(3)} $ como mucho`)
process.exit(fallos ? 1 : 0)
