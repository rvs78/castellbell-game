/**
 * Prepara los MP3 del juego: los comprime, iguala su volumen y los apunta en la lista de la radio.
 * Uso: npm run audios [-- carpeta]   (por defecto, public/audios). Necesita ffmpeg.
 * Subcarpetas con el id de una emisora (bauma, llobregat, festa) la eligen; lo suelto se reparte. El tema de la intro es el que lleve «theme», «bso» o «intro» en el nombre.
 */
import { execFileSync } from 'node:child_process'
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { basename, extname, join, relative, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
process.chdir(fileURLToPath(new URL('..', import.meta.url)))
const de = process.argv[2] ?? 'public/audios',
  a = 'public/music',
  L = JSON.parse(readFileSync(`${a}/playlist.json`, 'utf8'))
if (!existsSync(de)) {
  console.error(`No existe la carpeta ${de}`)
  process.exit(1)
}
try {
  execFileSync('ffmpeg', ['-version'], { stdio: 'ignore' })
} catch {
  console.error('Falta ffmpeg. En Windows: winget install Gyan.FFmpeg')
  process.exit(1)
}
const F = readdirSync(de, { recursive: true })
    .map(f => join(de, String(f)))
    .filter(f => /\.(mp3|wav|m4a|ogg|flac)$/i.test(f))
    .sort(),
  mb = f => (statSync(f).size / 1e6).toFixed(1).replace('.', ',') + ' MB'
let total = 0
/** Título y artista: los de los metadatos o, si faltan, «Artista - Título» en el nombre. */
const ficha = f => {
  const t =
      JSON.parse(
        execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format_tags=title,artist', '-of', 'json', f], { encoding: 'utf8' }),
      ).format?.tags ?? {},
    p = limpio(f).split(' - '),
    artist = p.length > 1 ? p[0] : t.artist
  return { title: t.title || p.slice(p.length > 1 ? 1 : 0).join(' - '), ...(artist && { artist }) }
}
const TEMA = /\b(theme|bso|intro)\b/i,
  limpio = f =>
    basename(f, extname(f))
      .replace(/[_\s]+/g, ' ')
      .trim(),
  temas = F.filter(f => TEMA.test(limpio(f)))
if (temas.length > 1) console.log(`Aviso: varios parecen el tema de la intro; se usa ${temas[0]}`)
for (const f of F) {
  const titulo = limpio(f),
    datos = ficha(f),
    tema = f === temas[0],
    nombre =
      titulo
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '') + '.mp3',
    sale = `${a}/${nombre}`
  // 96 kbps para la radio y 128 para el tema; -16 LUFS iguala el volumen; sin metadatos ni carátula
  execFileSync(
    'ffmpeg',
    [
      '-v',
      'error',
      '-y',
      '-i',
      f,
      '-map',
      '0:a:0',
      '-map_metadata',
      '-1',
      '-af',
      'loudnorm=I=-16:TP=-1.5:LRA=11',
      '-ar',
      '44100',
      '-ac',
      '2',
      '-c:a',
      'libmp3lame',
      '-b:a',
      tema ? '128k' : '96k',
      sale,
    ],
    { stdio: ['ignore', 'inherit', 'inherit'] },
  )
  total += statSync(sale).size
  let donde = 'tema de la intro'
  if (tema) L.intro = L.intro?.file === nombre ? L.intro : { file: nombre, ...datos }
  else {
    let s = L.stations.find(s => s.tracks.some(t => t.file === nombre))
    if (!s) {
      s =
        L.stations.find(s => s.id === relative(de, f).split(sep)[0].toLowerCase()) ??
        [...L.stations].sort((x, y) => x.tracks.length - y.tracks.length)[0]
      s.tracks.push({ file: nombre, ...datos })
    }
    donde = s.name
  }
  console.log(`${titulo}: ${mb(f)} → ${mb(sale)}, ${donde}`)
}
writeFileSync(`${a}/playlist.json`, JSON.stringify(L, null, 2) + '\n')
console.log(`\n${F.length} archivos, ${(total / 1e6).toFixed(1).replace('.', ',')} MB. Revisa títulos y emisoras en ${a}/playlist.json`)
