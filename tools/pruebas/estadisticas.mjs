// Recuento anónimo con el servidor simulado: qué sale del juego, cuándo, y que no deja nada guardado en el aparato.
import { comprueba, start } from './lib.mjs'
export default async p => {
  const { ok, fin } = comprueba()
  const aqui = p.url(),
    w = ms => p.waitForTimeout(ms),
    c = await p
      .context()
      .browser()
      .newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true }),
    envios = [],
    cabeceras = []
  let responde = 204
  await c.route('**/api/e', async r => {
    envios.push(JSON.parse(r.request().postData() ?? 'null'))
    cabeceras.push(r.request().headers())
    await r.fulfill({ status: responde })
  })
  const sucesos = () => envios.flatMap(x => x?.e ?? []).map(([t, v]) => (v ? `${t}:${v}` : t)),
    /** Espera a que llegue un suceso: su nombre exacto o una expresión. */
    llega = async (s, ms = 20000) => {
      for (const tope = Date.now() + ms; Date.now() < tope; await w(250))
        if (sucesos().some(x => (typeof s === 'string' ? x === s : s.test(x)))) return true
      return false
    }

  // sin el interruptor de pruebas, en desarrollo no sale nada
  let calla = 0
  p.on('request', r => /\/api\/e$/.test(new URL(r.url()).pathname) && calla++)
  await p.waitForSelector('[data-k=new]')
  await w(2500)
  ok('en desarrollo el recuento está apagado', calla === 0)
  await p.goto('about:blank')

  const q = await c.newPage(),
    fallos = []
  q.on('pageerror', e => fallos.push(e.message))
  q.on('console', m => m.type() === 'error' && !/GPU stall|GL Driver|Failed to load resource/.test(m.text()) && fallos.push(m.text()))
  await q.goto(`${aqui}&cuenta`)
  ok('la visita sale al poco de abrir', await llega('visita', 15000))
  const x = envios[0]
  ok('el envío lleva solo la señal, el aparato, el tiempo y los sucesos', Object.keys(x).sort().join() === 'd,e,s,t')
  ok('la señal es al azar y el aparato, una familia', /^[0-9a-f]{16}$/.test(x.s) && x.d === 'movil')
  ok(
    'cuenta el aparato, el navegador, el idioma, la dirección, la procedencia y si es app',
    ['dis:movil', 'nav:chrome', 'idi:es', 'sitio:otra', 'ref:directo', 'app:no'].every(s => sucesos().includes(s)),
    sucesos().join(' '),
  )
  ok(
    'viaja como texto, sin credenciales',
    /^text\/plain/.test(cabeceras[0]['content-type']) && !cabeceras[0].cookie && !cabeceras[0].authorization,
  )
  await q.waitForSelector('[data-k=new]', { timeout: 60000 })
  ok('la familia de la tarjeta gráfica llega con la portada', await llega('gpu:procesador'))

  // partida nueva por el creador
  await start(q)
  ok('cuenta la partida nueva y la calidad', (await llega('partida:nueva', 30000)) && (await llega('cal:0', 1000)))
  // el servidor cae: el juego ni se entera
  responde = 503
  ok('a los veinte segundos dice a qué ritmo se dibuja', await llega(/^fps:/, 40000))
  await q.evaluate(() => window.game.state.onMission({ id: 'arrivada', title: 'Prueba', reward: 0 }, 0, true))
  ok('cuenta la misión completada', await llega('mision:arrivada'))
  ok('los envíos van espaciados', envios.length <= 8, `${envios.length} envíos`)
  ok('los latidos llevan segundos de juego', envios.some(e => e.t > 0) && envios.every(e => e.t >= 0 && e.t <= 60))
  ok('una misma pestaña usa siempre la misma señal', new Set(envios.map(e => e.s)).size === 1)
  ok(
    'todo lo enviado son pares de la lista',
    envios.every(e => e.e.every(par => Array.isArray(par) && par.length === 2 && par.every(v => typeof v === 'string' && v.length <= 12))),
  )
  ok('no deja cookies', (await c.cookies()).length === 0)
  ok(
    'no guarda nada del recuento en el aparato',
    await q.evaluate(
      s =>
        !Object.keys(localStorage).some(k => /estad|cuenta|senal|visita/i.test(k) || (localStorage.getItem(k) ?? '').includes(s)) &&
        !sessionStorage.length,
      x.s,
    ),
  )
  ok('con el servidor caído no hay errores en el juego', !fallos.length, fallos.slice(0, 3).join(' | '))
  await q.screenshot({ path: 'capturas/estadisticas/calle.png', timeout: 25000 })
  await c.close()
  fin()
}
