// Carga en dos planos: qué se baja antes de la portada, avance del puente, música con un toque durante la carga y espera de los botones.
import { comprueba } from './lib.mjs'
export default async (p, foto) => {
  const { ok, fin } = comprueba(),
    cdp = await p.context().newCDPSession(p),
    baja = []
  // 10 Mbit/s y 60 ms, como un 4G corriente, y sin caché
  await cdp.send('Network.enable')
  await cdp.send('Network.setCacheDisabled', { cacheDisabled: true })
  await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 60, downloadThroughput: 1.25e6, uploadThroughput: 1.25e6 })
  const url = new Map()
  cdp.on('Network.requestWillBeSent', e => url.set(e.requestId, e.request.url))
  cdp.on('Network.loadingFinished', e => baja.push({ t: Date.now(), kb: e.encodedDataLength / 1024, u: url.get(e.requestId) ?? '' }))
  await p.addInitScript(() => {
    window.V = { barra: [], suena: null, portada: 0, previa: false }
    const play = HTMLMediaElement.prototype.play
    HTMLMediaElement.prototype.play = function () {
      const r = play.call(this)
      r.then(
        () => (V.suena ??= { t: performance.now(), portada: !!document.querySelector('#home') }),
        () => {},
      )
      return r
    }
    new MutationObserver(() => {
      const o = document.querySelector('#obra'),
        n = o && +o.getAttribute('aria-valuenow')
      if (o && n !== V.barra.at(-1)) V.barra.push(n)
      if (o && window.carga && !window.game) V.previa = true
      if (!V.avisa && document.querySelector('#boot:not(.off) ~ #screens .intro.espera')) {
        V.avisa = true
        console.debug('avisa de la música')
      }
      if (!V.portada && document.querySelector('#home')) V.portada = performance.now()
    }).observe(document, { childList: true, subtree: true, attributes: true })
  })
  // evaluate y waitForSelector cuentan como un gesto del usuario: hasta el toque de verdad solo se escucha la consola
  const avisa = p.waitForEvent('console', { predicate: m => m.text() === 'avisa de la música', timeout: 60000 }).then(
    () => true,
    () => false,
  )
  await p.goto(p.url(), { waitUntil: 'commit' })
  ok('avisa de la música durante la carga', await avisa)
  await p.touchscreen.tap(60, 40)
  await foto('cargando')
  await p.waitForSelector('#home', { state: 'attached', timeout: 90000 })
  await p.waitForTimeout(500)
  // el botón pulsado nada más llegar espera a las personas y lo dice
  const boton = await p.evaluate(async () => {
      const b = document.querySelector('[data-k=new]')
      b.click()
      await new Promise(r => setTimeout(r, 30))
      return [b.textContent, b.disabled, !!document.querySelector('#maker')]
    }),
    r = await p.evaluate(() => ({ ...V, origen: performance.timeOrigin, arcos: document.querySelectorAll('#obra .t.ya').length }))
  ok('la pantalla de carga no espera al programa', r.previa)
  ok('la música empieza con el toque de la carga', r.suena && !r.suena.portada, JSON.stringify(r.suena))
  ok(
    'la barra avanza sin retroceder hasta el final',
    r.barra.at(-1) === 100 && r.barra.length > 6 && r.barra.every((n, i) => !i || n > r.barra[i - 1]),
    r.barra.join(' '),
  )
  const antes = baja.filter(q => q.t <= r.origen + r.portada),
    texturas = Math.max(...baja.filter(q => /tex\/(color|relieve)/.test(q.u)).map(q => q.t)),
    figuras = baja.filter(q => /\.glb/.test(q.u)),
    kb = Math.round(antes.filter(q => !/\.glb|\.mp3/.test(q.u)).reduce((a, q) => a + q.kb, 0)),
    publicada = !(await p.evaluate(() => !!document.querySelector('script[src*="/src/main.ts"]')))
  ok(
    'ninguna figura llega antes que las texturas',
    figuras.every(q => q.t > texturas),
    `${figuras.length} figuras`,
  )
  ok('el botón espera con aviso o ya no hace falta', boton[2] || (boton[1] && /Llegan/.test(boton[0])), boton.join(' | '))
  console.log(`portada a los ${Math.round(r.portada)} ms; ${kb} KB necesarios`)
  // el margen es amplio: aquí la música se baja a la vez y se dibuja sin tarjeta gráfica
  // el servidor de desarrollo reparte cientos de módulos sueltos: tiempo y peso solo valen con la versión construida
  if (publicada) ok('portada en menos de 16 s y 4.500 KB', r.portada < 16000 && kb < 4500, `${Math.round(r.portada)} ms, ${kb} KB`)
  await p.waitForSelector('#maker', { timeout: 60000 })
  await p.waitForTimeout(1500)
  await foto('creador')
  ok('el creador enseña a una persona real', await p.evaluate(() => (window.game ? typeof game.me.body.id === 'string' : true)))
  fin()
}
