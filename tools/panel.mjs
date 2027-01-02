// Panel de estadísticas en local, con datos de ejemplo: `npm run panel` y abrir http://localhost:5190/admin (usuario y contraseña: prueba).
// No toca el almacén real: imita aquí mismo el servicio de Upstash y llama a las mismas funciones que publica Vercel.
import { createServer } from 'node:http'
import { falso } from './almacen-falso.mjs'

const PUERTO = Number(process.env.PUERTO ?? 5190),
  base = `http://localhost:${PUERTO}`
Object.assign(process.env, {
  KV_REST_API_URL: `${base}/almacen`,
  KV_REST_API_TOKEN: 'llave-de-ejemplo',
  PANEL_USUARIO: 'prueba',
  PANEL_CLAVE: 'prueba',
  PANEL_AVISO: 'Datos de ejemplo, inventados para ver el panel',
})
const { apunta } = await import('../api/_lib/cuenta.js'),
  { SUCESOS } = await import('../api/_lib/listas.js'),
  rutas = {
    '/api/e': (await import('../api/e.js')).default,
    '/api/panel': (await import('../api/panel.js')).default,
    '/admin': (await import('../api/admin.js')).default,
    '/api/admin': (await import('../api/admin.js')).default,
  },
  { almacen } = falso()

// azar con semilla: el ejemplo sale igual cada vez
let semilla = 20270102
/** Nombres inventados. */
const NOMBRES = [
  'Senglar',
  'La Fura',
  'Pere Botero',
  'Nuvolet',
  'Xiruca',
  'Trabucaire 7',
  'Mig-dia',
  'Puça',
  'Estel·la',
  'Bolet',
  'Gat Negre',
  'Pa amb oli',
]
const azar = () => ((semilla = (semilla * 1664525 + 1013904223) >>> 0), semilla / 2 ** 32),
  /** Elige con pesos. @param {[string, number][]} l */
  elige = l => {
    let r = azar() * l.reduce((a, x) => a + x[1], 0)
    for (const [v, p] of l) if ((r -= p) < 0) return v
    return l[0][0]
  },
  ahora = Date.now(),
  DIAS = Number(process.env.DIAS ?? 90)
for (let d = DIAS - 1; d >= 0; d--) {
  const visitas = Math.round((6 + (DIAS - d) * 0.35) * (0.6 + azar() * 0.9) * (new Date(ahora - d * 864e5).getDay() % 6 ? 1 : 1.6))
  for (let i = 0; i < visitas; i++) {
    const hora = (Math.round(16 + (azar() + azar() + azar() - 1.5) * 8) + 24) % 24,
      ms = d ? ahora - d * 864e5 - (new Date(ahora).getHours() - hora) * 36e5 : ahora - azar() * 6 * 36e5,
      dis = elige([
        ['movil', 62],
        ['pc', 28],
        ['tableta', 10],
      ]),
      hechos = azar() < 0.7 ? Math.floor(azar() * azar() * 12) : 0,
      /** @type {[string, string][]} */ e = [
        ['visita', ''],
        ['dis', dis],
        [
          'nav',
          elige(
            dis === 'pc'
              ? [
                  ['chrome', 60],
                  ['edge', 18],
                  ['firefox', 12],
                  ['safari', 10],
                ]
              : [
                  ['chrome', 55],
                  ['safari', 33],
                  ['samsung', 10],
                  ['firefox', 2],
                ],
          ),
        ],
        [
          'idi',
          elige([
            ['es', 58],
            ['ca', 42],
          ]),
        ],
        [
          'sitio',
          elige([
            ['nueva', 92],
            ['antigua', 8],
          ]),
        ],
        [
          'ref',
          elige([
            ['directo', 55],
            ['mensajeria', 22],
            ['red', 14],
            ['buscador', 7],
            ['otra', 2],
          ]),
        ],
        [
          'app',
          elige([
            ['no', 85],
            ['si', 15],
          ]),
        ],
        [
          'gpu',
          elige(
            dis === 'pc'
              ? [
                  ['intel', 45],
                  ['nvidia', 30],
                  ['amd', 18],
                  ['procesador', 4],
                  ['apple', 3],
                ]
              : [
                  ['adreno', 38],
                  ['apple', 33],
                  ['mali', 24],
                  ['powervr', 5],
                ],
          ),
        ],
      ]
    if (azar() < 0.8) {
      e.push(
        [
          'partida',
          elige([
            ['nueva', 45],
            ['continuar', 55],
          ]),
        ],
        [
          'cal',
          elige(
            dis === 'pc'
              ? [
                  ['2', 80],
                  ['1', 12],
                  ['0', 8],
                ]
              : [
                  ['1', 85],
                  ['0', 15],
                ],
          ),
        ],
      )
      e.push([
        'fps',
        elige([
          ['50+', 52],
          ['30-49', 31],
          ['15-29', 13],
          ['0-14', 4],
        ]),
      ])
      for (const m of SUCESOS.mision) if (azar() < 0.45) e.push(['mision', m])
      for (let n = 1; n <= hechos; n++) e.push(['encargo', String(n)])
      if (hechos >= 10) e.push(['final', 'normal'])
      if (azar() < 0.01) e.push(['final', 'secreto'])
      for (const j of SUCESOS.juego) if (azar() < 0.18) e.push(['juego', j])
      if (azar() < 0.06)
        e.push([
          'baja',
          elige([
            ['partida', 70],
            ['portada', 30],
          ]),
        ])
      if (azar() < 0.02)
        e.push([
          'fallo',
          elige([
            ['contexto', 50],
            ['sombreador', 30],
            ['error', 20],
          ]),
        ])
    }
    const s = Array.from({ length: 16 }, () => Math.floor(azar() * 16).toString(16)).join(''),
      huella = `h${Math.floor(azar() * visitas * 0.8)}-${d}`,
      pais = elige([
        ['ES', 90],
        ['FR', 3],
        ['AD', 2],
        ['DE', 2],
        ['GB', 1],
        ['US', 1],
        ['MX', 1],
      ])
    const n = azar() < 0.45 ? NOMBRES[Math.floor(azar() * azar() * NOMBRES.length)] : ''
    await almacen(apunta({ s, d: dis, t: 0, e: e.filter(x => azar() < 0.97), ...(n ? { n } : {}) }, { ms, pais, huella }))
    // minutos de juego, en latidos
    for (let k = Math.floor(azar() * azar() * 40); k > 0; k--)
      await almacen(apunta({ s, d: dis, t: 45, e: [], ...(n ? { n } : {}) }, { ms, pais, huella }))
  }
}
// unos cuantos jugando ahora mismo
for (let i = 0; i < 4; i++)
  await almacen([
    ['ZADD', 'est:ahora', Math.round(ahora / 1000) + 3600, `ahora${i}`],
    ...(i < 2
      ? [
          [
            'HSET',
            `est:j:${new Date(ahora).toLocaleDateString('sv-SE', { timeZone: 'Europe/Madrid' })}`,
            `u|${NOMBRES[i]}`,
            Math.round(ahora / 1000) + 3600,
          ],
        ]
      : []),
  ])

createServer(async (req, res) => {
  const u = new URL(req.url ?? '/', base),
    cuerpo = await new Promise(r => {
      const t = []
      req.on('data', x => t.push(x)).on('end', () => r(Buffer.concat(t)))
    })
  if (u.pathname === '/almacen/pipeline') {
    res.writeHead(200, { 'Content-Type': 'application/json' })
    return res.end(JSON.stringify((await almacen(JSON.parse(String(cuerpo)))).map(result => ({ result }))))
  }
  const f = rutas[u.pathname]
  if (!f) return res.writeHead(404).end('No hay nada aquí. El panel está en /admin')
  const r = await f.fetch(
    new Request(u, {
      method: req.method,
      headers: /** @type {Record<string, string>} */ (req.headers),
      body: req.method === 'GET' || req.method === 'HEAD' ? undefined : cuerpo,
    }),
  )
  res.writeHead(r.status, Object.fromEntries(r.headers))
  res.end(Buffer.from(await r.arrayBuffer()))
}).listen(PUERTO, () => console.log(`Panel de ejemplo en ${base}/admin (usuario y contraseña: prueba)`))
