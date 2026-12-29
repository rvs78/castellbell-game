/** Lámina de ruido repetible con FastNoise Lite. Uso: node tools/textures/ruido.mjs. Escribe public/tex/ruido.webp (512 px).
 * Rojo: manchas grandes. Verde: grano fino. Azul: grietas (1 en la junta, 0 en el centro). El juego no carga la biblioteca. */
import { spawnSync } from 'node:child_process'
import FNL from 'fastnoise-lite'
const N = 512,
  B = 96, // franja que se funde con el lado contrario para que no se vea la costura
  crea = (semilla, f) => {
    const n = new FNL(semilla)
    f(n)
    return n
  },
  fbm = (n, tipo, fr, oct) => {
    n.SetNoiseType(tipo)
    n.SetFrequency(fr)
    n.SetFractalType(FNL.FractalType.FBm)
    n.SetFractalOctaves(oct)
  }
const manchas = crea(7, n => fbm(n, FNL.NoiseType.OpenSimplex2, 0.011, 5)),
  grano = crea(19, n => fbm(n, FNL.NoiseType.OpenSimplex2S, 0.09, 3)),
  curva = crea(31, n => fbm(n, FNL.NoiseType.OpenSimplex2, 0.02, 3)),
  celdas = crea(43, n => {
    n.SetNoiseType(FNL.NoiseType.Cellular)
    n.SetFrequency(0.022)
    n.SetCellularReturnType(FNL.CellularReturnType.Distance2Sub)
  })
const canales = [
  (x, y) => manchas.GetNoise(x, y),
  (x, y) => grano.GetNoise(x, y),
  (x, y) => {
    const d = curva.GetNoise(x, y) * 14
    return 1 - Math.min(1, (celdas.GetNoise(x + d, y - d) + 1) * 5)
  },
]
/** Peso del lado contrario en la franja inicial, con la varianza conservada. */
const peso = i => (i < B ? 1 - i / B : 0),
  repite = (f, x, y) => {
    const a = peso(x),
      b = peso(y),
      w = [(1 - a) * (1 - b), a * (1 - b), (1 - a) * b, a * b],
      k = Math.hypot(...w)
    return (w[0] * f(x, y) + (a && w[1] * f(x + N, y)) + (b && w[2] * f(x, y + N)) + (a && b && w[3] * f(x + N, y + N))) / k
  }
const out = Buffer.alloc(N * N * 3)
canales.forEach((f, c) => {
  const v = new Float32Array(N * N)
  for (let i = 0; i < N * N; i++) v[i] = repite(f, i % N, (i / N) | 0)
  const o = Float32Array.from(v).sort(),
    lo = o[(N * N * 0.004) | 0],
    hi = o[(N * N * 0.996) | 0]
  for (let i = 0; i < N * N; i++) out[i * 3 + c] = Math.max(0, Math.min(1, (v[i] - lo) / (hi - lo))) * 255 + 0.5
})
const r = spawnSync(
  'python3',
  [
    '-c',
    `import sys\nfrom PIL import Image\nImage.frombytes('RGB',(${N},${N}),sys.stdin.buffer.read()).save('public/tex/ruido.webp',quality=80,method=6)`,
  ],
  { input: out, stdio: ['pipe', 'inherit', 'inherit'] },
)
process.exit(r.status ?? 1)
