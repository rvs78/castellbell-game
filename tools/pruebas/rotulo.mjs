// Rótulo de la radio del coche: lo que no cabe se desplaza y se lee entero; lo que cabe está quieto.
import { comprueba, start } from './lib.mjs'
export default async (p, foto) => {
  await start(p)
  const { ok, fin } = comprueba(),
    D = (f, a) => p.evaluate(f, a),
    w = ms => p.waitForTimeout(ms)
  await D(() => {
    at('lacova', 6)
    game.post.render = () => {}
    game.enterCar(game.mine)
    game.audio.onTrack = () => {}
    window.pon = (a, b) => game.ui.radio(a, b, ['Una'], 0, () => {})
    window.x = n => document.querySelectorAll('#rDial i')[n].getBoundingClientRect().left
  })
  await w(400)
  const real = await D(() => document.querySelector('#rDial').textContent)
  ok('suena algo', real.length > 3, real)
  await foto('real')
  const largo = '98.5 FM, Una canción con un título muy largo para este rótulo, de Autora de Ejemplo i Companyia'
  await D(t => pon('Ona', t), largo)
  await w(200)
  const r = await D(() => {
    const [b, s] = document.querySelector('#rDial').children,
      i = s.firstElementChild,
      A = i.getAnimations()[0],
      T = A.effect.getComputedTiming().duration,
      c = s.getBoundingClientRect(),
      en = k => {
        A.currentTime = T * k
        return i.getBoundingClientRect()
      }
    A.pause()
    const ini = en(0.05),
      fin = en(0.999),
      // el final del texto tiene que pasar por la ventana
      ve = [...Array(50)].some((_, n) => {
        const q = en(0.14 + n * 0.017)
        return q.right < c.right && q.right > c.left
      }),
      d = [
        b.className,
        s.className,
        ini.left - c.left,
        fin.left + ini.width + 40 - c.left,
        ve,
        T,
        document.querySelector('#rDial').textContent,
      ]
    A.play()
    return d
  })
  ok('lo corto está quieto y lo largo corre', r[0] === '' && r[1] === 'corre')
  ok('empieza por el principio', r[2] >= 0 && r[2] < 14, r[2].toFixed(1))
  ok('se ve hasta el final y enlaza sin salto', r[4] && Math.abs(r[3] - r[2]) < 2, r[3].toFixed(1))
  ok('ritmo de lectura', r[5] > 8000 && r[5] < 30000, `${r[5]} ms`)
  ok('el texto no se repite para quien usa lector de pantalla', r[6] === 'Ona' + largo)
  const a = await D(() => x(1))
  await w(3500)
  ok('se mueve solo', (await D(() => x(1))) < a - 5)
  await foto('largo')
  await D(() => pon('Una emisora con un nombre larguísimo, de las que no caben', 'Corta'))
  await w(200)
  ok(
    'el nombre también corre',
    await D(
      () =>
        document.querySelector('#rDial').children[0].className === 'corre' && document.querySelector('#rDial').children[1].className === '',
    ),
  )
  fin()
}
