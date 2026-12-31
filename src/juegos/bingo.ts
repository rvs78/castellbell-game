/** Bingo de noventa bolas en la mesa de El Refugi: cinco rivales, cartón que se tacha a mano y dos premios. */
import { traduce } from '../places/traduccion'
import * as THREE from 'three'
import type { Game } from '../game'
import { nombra, rolDe } from '../audio/voces'
import { PERSONAL } from '../places/personal'
import { human, persona, quien, type Figure } from '../player/people'
import { Geo, mat } from '../world/geo'
import { rnd } from '../world/map'
import { GLASS, L, METAL, SMOOTH, solid } from '../world/surface'
import { el, eur } from '../ui/ui'
import { Bingo, BOLAS, cantado, FRASES, GRITO, numeros, PRECIOS, RIVALES, type Premio } from './bingoReglas'
import { buscado, Escenario, propia } from './escenario'

const PI = Math.PI,
  /** Un color por decena, el mismo en la bola, en el cartón y en el panel: ayuda a encontrar la columna. */
  DECENA = ['#c22f2b', '#d9781f', '#b8860b', '#5b8a2a', '#2f7054', '#1c7c94', '#1b3c8c', '#6a3d99', '#a8326e'],
  columna = (n: number) => Math.min(8, Math.floor(n / 10)),
  RITMOS = [
    { t: 'Tranquilo', s: 6.5 },
    { t: 'Normal', s: 4.6 },
    { t: 'Rápido', s: 3 },
  ],
  MESA = { w: 1.16, z0: -0.45, z1: -2.75, y: 0.78 },
  /** Sitio de cada rival y hacia dónde mira. */
  SILLAS: [number, number, number][] = [
    [-0.93, -0.95, PI / 2],
    [0.93, -1.15, -PI / 2],
    [-0.93, -2, PI / 2],
    [0.93, -2.2, -PI / 2],
    [-0.12, -3.08, 0],
  ]
const lienzo = (w: number, h: number) => {
  const q = document.createElement('canvas')
  q.width = w
  q.height = h
  const t = new THREE.CanvasTexture(q)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 4
  return { c: q.getContext('2d')!, t }
}
/** Rincón del bar con la mesa larga, sillas, lámparas y estante. */
function sala(E: Escenario) {
  const g = new Geo()
  g.layer = L.losa + 1
  g.box(7.2, 0.1, 8, 0, -0.05, -1.6, '#b08d6b')
  g.layer = L.canvas + 1
  g.add(new THREE.PlaneGeometry(7.2, 3.1), '#e6d3b4', mat(0, 1.55, -4.4))
  for (const s of [-1, 1]) g.add(new THREE.PlaneGeometry(8, 3.1), '#e6d3b4', mat(s * 3.5, 1.55, -1.6, 0, (-s * PI) / 2))
  g.add(new THREE.PlaneGeometry(7.2, 8), '#efe6d4', mat(0, 3.08, -1.6, PI / 2))
  g.layer = L.wood + 1
  g.box(7.2, 0.95, 0.05, 0, 0.47, -4.36, '#7a4a2b')
  g.box(7.2, 0.06, 0.09, 0, 0.97, -4.34, '#5e3720')
  for (const s of [-1, 1]) {
    g.box(0.05, 0.95, 8, s * 3.46, 0.47, -1.6, '#7a4a2b')
    g.box(0.09, 0.06, 8, s * 3.44, 0.97, -1.6, '#5e3720')
  }
  for (const z of [-3.6, -1.9, -0.2]) g.box(7, 0.16, 0.14, 0, 2.99, z, '#5e3720')
  // mesa
  const l = MESA.z0 - MESA.z1,
    zc = (MESA.z0 + MESA.z1) / 2
  g.box(MESA.w, 0.05, l, 0, MESA.y - 0.025, zc, '#8a5a36')
  g.box(MESA.w - 0.16, 0.08, l - 0.16, 0, MESA.y - 0.09, zc, '#6b4227')
  for (const a of [-1, 1]) for (const b of [-1, 1]) g.box(0.07, 0.72, 0.07, a * 0.46, 0.36, zc + b * (l / 2 - 0.12), '#6b4227')
  // sillas
  for (const [x, z, a] of SILLAS) {
    const p = (u: number, y: number, v: number) =>
      mat(x + Math.cos(a) * u + Math.sin(a) * v, y, z - Math.sin(a) * u + Math.cos(a) * v, 0, a)
    g.layer = L.wood + 1
    g.add(new THREE.BoxGeometry(0.42, 0.045, 0.42), '#6b4630', p(0, 0.45, 0))
    for (const s of [-1, 1]) {
      g.add(new THREE.BoxGeometry(0.04, 0.45, 0.04), '#4b3322', p(s * 0.18, 0.225, 0.18))
      g.add(new THREE.BoxGeometry(0.04, 0.92, 0.04), '#4b3322', p(s * 0.18, 0.46, -0.2))
    }
    for (const y of [0.62, 0.76, 0.88]) g.add(new THREE.BoxGeometry(0.34, 0.07, 0.025), '#4b3322', p(0, y, -0.2))
  }
  // vasos, botellines sin marca y rotuladores
  for (const [i, [x, z]] of (
    [
      [-0.3, -0.72],
      [0.32, -0.86],
      [-0.33, -1.72],
      [0.34, -1.9],
      [0.24, -2.56],
    ] as const
  ).entries()) {
    g.layer = GLASS
    if (i % 2) {
      g.cyl(0.03, 0.03, 0.13, x, MESA.y + 0.065, z, '#5a3216', 14)
      g.cyl(0.012, 0.028, 0.09, x, MESA.y + 0.17, z, '#5a3216', 12)
    } else {
      g.cyl(0.036, 0.029, 0.12, x, MESA.y + 0.06, z, '#dfe9ec', 14)
      g.cyl(0.033, 0.028, 0.075, x, MESA.y + 0.045, z, '#d9a441', 14)
    }
    g.layer = SMOOTH
    g.cyl(0.008, 0.008, 0.13, x * 1.22, MESA.y + 0.009, z + 0.16, ['#c22f2b', '#1b3c8c'][i % 2], 8, 0, PI / 2, 0.5 * i)
  }
  // mesita del bombo
  g.layer = L.wood + 1
  g.box(0.95, 0.05, 0.6, 1.08, 0.92, -3.45, '#6b4630')
  for (const a of [-1, 1]) for (const b of [-1, 1]) g.box(0.06, 0.9, 0.06, 1.08 + a * 0.4, 0.45, -3.45 + b * 0.24, '#4b3322')
  g.layer = METAL
  for (const s of [-1, 1]) g.box(0.03, 0.42, 0.03, 0.86 + s * 0.27, 1.14, -3.45, '#2a2d31')
  // estante con botellas
  g.layer = L.wood + 1
  for (const y of [1.55, 2.05]) g.box(1.5, 0.04, 0.24, 2.55, y, -4.24, '#7a4a2b')
  g.layer = GLASS
  for (let i = 0; i < 18; i++) {
    const x = 1.92 + (i % 9) * 0.155,
      y = i < 9 ? 1.57 : 2.07,
      c = ['#2f5a34', '#8a5a22', '#d8d3bd', '#7c1f24', '#3b6a86'][Math.floor(rnd(i) * 5)],
      h = 0.2 + rnd(i + 4) * 0.06
    g.cyl(0.033, 0.035, h, x, y + h / 2, -4.23, c, 10)
    g.cyl(0.012, 0.024, 0.08, x, y + h + 0.04, -4.23, c, 8)
  }
  g.layer = 0
  E.grupo.add(propia(g.build(), solid))
  for (const z of [-0.95, -2.6]) {
    const luz = new THREE.PointLight('#ffdfae', 9, 9, 1.5)
    luz.position.set(0, 2.5, z)
    E.grupo.add(luz)
  }
  E.grupo.add(new THREE.HemisphereLight('#fff1dc', '#8a6a48', 1.5))
}
/** Panel de la pared con los noventa números: se encienden al salir. */
function panel(E: Escenario) {
  const { c, t } = lienzo(1024, 560),
    m = propia(new THREE.PlaneGeometry(2.3, 1.258), new THREE.MeshBasicMaterial({ map: t }), false)
  m.position.set(-0.5, 1.95, -4.33)
  E.grupo.add(m)
  const marco = new Geo()
  marco.layer = L.wood + 1
  marco.box(2.42, 1.37, 0.05, -0.5, 1.95, -4.365, '#4b3322')
  E.grupo.add(propia(marco.build(), solid))
  return {
    t,
    pinta(B: Bingo) {
      c.fillStyle = '#10182f'
      c.fillRect(0, 0, 1024, 560)
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      c.font = '700 40px "Barlow Semi Condensed",sans-serif'
      for (let n = 1; n <= BOLAS; n++) {
        const i = n - 1,
          x = 54 + (i % 15) * 65.5,
          y = 48 + Math.floor(i / 15) * 93,
          sale = B.fuera.has(n)
        if (sale) {
          c.fillStyle = n === B.ultima ? '#f4b730' : '#f5f1e2'
          c.beginPath()
          c.arc(x, y, 30, 0, 7)
          c.fill()
        }
        c.fillStyle = sale ? '#10182f' : '#4a5880'
        c.fillText(String(n), x, y + 2)
      }
      t.needsUpdate = true
    },
  }
}
/** Cartón de papel sobre la mesa, con lo que lleva tachado cada uno. */
function papel(E: Escenario, x: number, z: number, giro: number) {
  const { c, t } = lienzo(360, 144),
    m = propia(new THREE.PlaneGeometry(0.4, 0.16).rotateX(-PI / 2), new THREE.MeshStandardMaterial({ map: t, roughness: 0.85 }), false)
  m.position.set(x, MESA.y + 0.004, z)
  m.rotation.y = giro
  E.grupo.add(m)
  return {
    t,
    pinta(C: number[][], fuera: Set<number>) {
      c.fillStyle = '#fbf8ec'
      c.fillRect(0, 0, 360, 144)
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      c.font = '700 30px "Barlow Semi Condensed",sans-serif'
      C.forEach((f, i) =>
        f.forEach((n, j) => {
          const X = j * 40,
            Y = i * 48
          c.fillStyle = n ? '#fbf8ec' : `${DECENA[j]}55`
          c.fillRect(X + 1, Y + 1, 38, 46)
          if (!n) return
          if (fuera.has(n)) {
            c.fillStyle = '#c22f2bbb'
            c.beginPath()
            c.arc(X + 20, Y + 24, 18, 0, 7)
            c.fill()
          }
          c.fillStyle = '#16203a'
          c.fillText(String(n), X + 20, Y + 26)
        }),
      )
      t.needsUpdate = true
    },
  }
}
/** Bombo de alambre con las bolas dentro. */
function bombo(E: Escenario) {
  const o = new THREE.Group(),
    g = new Geo()
  g.layer = METAL
  for (let i = 0; i < 9; i++) g.add(new THREE.TorusGeometry(0.21, 0.004, 5, 40), '#c9a24a', mat(0, 0, 0, (i / 9) * PI, 0, 0))
  for (const x of [-0.12, 0, 0.12])
    g.add(new THREE.TorusGeometry(Math.sqrt(0.0441 - x * x), 0.004, 5, 40), '#c9a24a', mat(x, 0, 0, 0, PI / 2))
  g.cyl(0.012, 0.012, 0.62, 0, 0, 0, '#c9a24a', 8, 0, 0, PI / 2)
  g.box(0.02, 0.16, 0.02, 0.31, -0.07, 0, '#c9a24a')
  o.add(propia(g.build(), solid))
  const b = new Geo()
  b.layer = SMOOTH
  for (let i = 0; i < 46; i++) {
    const a = i * 2.4,
      r = 0.13 * Math.sqrt(rnd(i))
    b.ball(0.021, Math.cos(a) * r, -0.14 + rnd(i + 9) * 0.07, Math.sin(a) * r, '#f3eddb', 1, 1, 1, 0, 1)
  }
  const bolas = propia(b.build(), solid, false)
  bolas.position.set(0.86, 1.33, -3.45)
  o.position.copy(bolas.position)
  E.grupo.add(o, bolas)
  return { o, bolas }
}
const AYUDA = `Cada uno juega un cartón de quince números. La primera fila completa gana la línea y el cartón entero, el bingo.\nCuando salga un número tuyo, tócalo para tacharlo. Si completas una fila, pulsa «Línea»; si lo completas todo, pulsa «Bingo». Nadie lo hará por ti, y tus ${RIVALES} rivales no esperan.\nEl dinero es del juego. La línea paga el 20 % de lo recaudado y el bingo, el 60 %.`
export async function bingo(g: Game) {
  if (buscado(g)) return
  const s = g.state
  for (;;) {
    const ganados = s.d.record?.bingo ?? 0,
      i = await g.ui.card(
        'Bingo de El Refugi',
        `${AYUDA}${ganados ? `\nBingos cantados: ${ganados}.` : ''}`,
        PRECIOS.map((p, k) => {
          const b = new Bingo(p, Math.random)
          return {
            t: `Cartón de ${p} €`,
            sub: `Línea, ${eur(b.premio('linea'))}. Bingo, ${eur(b.premio('bingo'))}`,
            off: s.d.money < p,
            main: k === 0,
          }
        }),
        { close: 'Otro día' },
      )
    if (i < 0 || !s.pay(PRECIOS[i])) return
    g.audio.play('coin')
    // la figura de quien canta puede estar aún descargándose
    let canta: Figure | null = null
    for (let k = 0; k < 20 && !(canta = persona(PERSONAL.elenin.look)); k++) await new Promise(r => setTimeout(r, 150))
    let E!: Escenario,
      fin: Fin | null = null
    await document.fonts?.load("700 30px 'Barlow Semi Condensed'")
    await g.ui.fade(() => {
      E = new Escenario(g, { ayuda: AYUDA, nombre: 'Bingo', musica: 'ascensor', hora: 21 })
      sala(E)
    })
    try {
      fin = await partida(E, PRECIOS[i], canta ?? human('adult', Math.random, {}, 'Female'))
    } finally {
      await g.ui.fade(() => {
        g.me.root.visible = true
        E.cierra()
      })
      g.save()
    }
    if (!fin) return g.ui.toast('Dejas la partida a medias: el cartón ya estaba pagado')
    const gana = fin.linea + fin.bingo
    g.audio.play(gana ? 'win' : 'fail')
    const otra = await g.ui.card(
      fin.bingo ? '¡Bingo!' : gana ? 'Te llevas la línea' : 'Esta vez no ha salido',
      `${fin.quien.linea} ${fin.quien.bingo}\n${gana ? `Has cobrado ${eur(gana)} con un cartón de ${PRECIOS[i]} €.` : fin.faltaban === 1 ? 'Te quedaste a un número.' : `Te quedaste a ${fin.faltaban} números.`}`,
      [{ t: 'Otro cartón', main: true }],
      { close: 'Dejarlo' },
    )
    if (otra !== 0) return
  }
}
interface Fin {
  linea: number
  bingo: number
  faltaban: number
  quien: Record<Premio, string>
}
async function partida(E: Escenario, precio: number, elenin: Figure): Promise<Fin | null> {
  const { g } = E,
    B = new Bingo(precio, Math.random),
    mio = B.cartones[0],
    calma = matchMedia('(prefers-reduced-motion:reduce)').matches,
    fin: Fin = { linea: 0, bingo: 0, faltaban: 15, quien: { linea: '', bingo: '' } }
  g.me.root.visible = false
  E.volumen = 0.1
  E.centro.set(0, 1, -2)
  E.caja.classList.add('bingo')
  // gente
  const usados = new Set<string>(),
    rivales = SILLAS.map(([x, z, a], k) => {
      const f = human('adult', Math.random)
      f.root.position.set(x, 0, z)
      f.root.rotation.y = a
      f.pose = 'sit'
      E.grupo.add(f.root)
      let nombre = ''
      for (let i = 0; i < 12 && (!nombre || usados.has(nombre)); i++) nombre = nombra(quien(f), Math.random())
      usados.add(nombre)
      return { f, a, nombre, rol: rolDe(quien(f), nombre), pie: 0, papel: papel(E, x * 0.42, k === 4 ? z + 0.5 : z, a + PI) }
    })
  elenin.root.position.set(1.3, 0, -3.98)
  elenin.root.rotation.y = -0.35
  E.grupo.add(elenin.root)
  const P = panel(E),
    J = bombo(E),
    propio = papel(E, 0, MESA.z0 - 0.17, 0)
  // interfaz: bola, anteriores, cartón y cantos
  const mesa = el(
      'section',
      'mesa',
      `<div class="bolas"><b class="bola" role="status" aria-label="Número"></b><ol aria-label="Números anteriores"></ol><button class="ritmo"></button></div><div class="carton" role="group" aria-label="Tu cartón"></div><div class="cantos"><button data-canta="linea">Línea<small>${eur(B.premio('linea'))}</small></button><button data-canta="bingo">Bingo<small>${eur(B.premio('bingo'))}</small></button></div>`,
    ),
    bola = mesa.querySelector<HTMLElement>('.bola')!,
    previas = mesa.querySelector('ol')!,
    ritmo = mesa.querySelector<HTMLButtonElement>('.ritmo')!,
    casillas = mesa.querySelector<HTMLElement>('.carton')!,
    cantos = [...mesa.querySelectorAll<HTMLButtonElement>('[data-canta]')]
  let r = Math.max(0, Math.min(2, g.state.d.record?.bingoRitmo ?? 0)),
    /** Texto pasajero, su traducción y segundos que le quedan. */ aviso = '',
    avisoTr: string | null = null,
    queda = 0,
    cantado_ = false
  const ponRitmo = () => {
    ritmo.innerHTML = `Ritmo<b>${RITMOS[r].t}</b>`
    ;(g.state.d.record ??= {}).bingoRitmo = r
  }
  ritmo.onclick = () => {
    r = (r + 1) % 3
    ponRitmo()
  }
  ponRitmo()
  casillas.innerHTML = mio
    .map(f =>
      f
        .map((n, j) =>
          n
            ? `<button data-n="${n}" aria-pressed="false" style="--d:${DECENA[j]};--g:${((n * 7) % 24) - 12}deg">${n}</button>`
            : `<i style="--d:${DECENA[j]}"></i>`,
        )
        .join(''),
    )
    .join('')
  // el aviso, junto al cartón: es donde se mira
  mesa.prepend(E.caja.querySelector(':scope > p')!)
  E.caja.append(mesa)
  const dice = (t: string, s = 2.6, tr = traduce(t)) => {
      aviso = t
      avisoTr = tr
      queda = s
    },
    /** Lo que falta según lo tachado: si se escapa un número, no lo delata. */
    estado = () => {
      const T = B.tachados,
        f = Math.min(...mio.map(q => q.filter(n => n && !T.has(n)).length)),
        t = numeros(mio).filter(n => !T.has(n)).length
      if (B.busca === 'linea') return f ? `Para la línea te ${f === 1 ? 'falta 1' : `faltan ${f}`}` : '¡Tienes una fila! Pulsa «Línea»'
      return t ? `Para el bingo te ${t === 1 ? 'falta 1' : `faltan ${t}`}` : '¡Cartón lleno! Pulsa «Bingo»'
    },
    refresca = () => {
      E.tanteo.textContent =
        B.busca === 'bingo' ? `Se juega el bingo: ${eur(B.premio('bingo'))}` : `Se juega la línea: ${eur(B.premio('linea'))}`
      for (const b of cantos) b.disabled = b.dataset.canta !== B.busca
      E.di(queda > 0 ? aviso : estado(), queda > 0 ? avisoTr : null)
    }
  casillas.onclick = e => {
    const b = (e.target as HTMLElement).closest('button')
    if (!b || b.getAttribute('aria-pressed') === 'true') return
    const n = +b.dataset.n!
    if (B.tacha(n)) {
      b.setAttribute('aria-pressed', 'true')
      g.audio.play('click')
      if (!g.state.d.suave) navigator.vibrate?.(18)
      propio.pinta(mio, B.tachados)
    } else {
      dice(`El ${n} todavía no ha salido`)
      if (!calma)
        b.animate([{ transform: 'none' }, { transform: 'translateX(-4px)' }, { transform: 'translateX(4px)' }, { transform: 'none' }], 200)
    }
    refresca()
  }
  mesa.querySelector<HTMLElement>('.cantos')!.onclick = e => {
    const p = (e.target as HTMLElement).closest('button')?.dataset.canta as Premio | undefined
    if (!p || p !== B.busca || cantado_) return
    if (B.cantar(p)) {
      cantado_ = true
      g.audio.play('win')
      dice(p === 'linea' ? '¡Has cantado línea!' : '¡Has cantado bingo!', 4)
    } else {
      g.audio.play('fail')
      g.ui.onVoz('elenin', FRASES.falso)
      dice(FRASES.falso, 3.4)
    }
    refresca()
  }
  /** Un fotograma de la mesa. Falso si se quiere salir. */
  let gira = 0
  const ojo = new THREE.Vector3(),
    a = new THREE.Vector3()
  const cuadro = async () => {
    const dt = await E.paso()
    if (dt < 0) return -1
    queda = Math.max(0, queda - dt)
    E.di(queda > 0 ? aviso : estado(), queda > 0 ? avisoTr : null)
    gira = Math.max(0, gira - dt)
    if (gira > 0) {
      J.o.rotation.x += dt * 7
      J.bolas.rotation.x = Math.sin(E.t * 21) * 0.5
    } else J.bolas.rotation.x *= 0.9
    for (const q of rivales) {
      q.pie = Math.max(0, q.pie - dt)
      q.f.pose = q.pie > 0 ? 'wave' : 'sit'
      q.f.update(dt)
    }
    elenin.pose = gira > 0 ? 'idle' : 'talk'
    elenin.update(dt)
    // en vertical la mesa ocupa la parte alta; en horizontal, la izquierda queda libre para el cartón
    const alto = E.alto,
      W = innerWidth,
      H = innerHeight
    E.cam.fov = alto ? 66 : 44
    ojo.set(0, alto ? 1.95 : 1.8, alto ? 1.35 : 1.15)
    a.set(0, alto ? 1.3 : 1.24, -2.6)
    E.cam.setViewOffset(W, H, alto ? 0 : W * 0.24, alto ? H * 0.2 : 0, W, H)
    E.cam.updateProjectionMatrix()
    E.lleva(ojo, a, 1)
    return dt
  }
  const espera = async (s: number) => {
      for (let t = 0; t < s;) {
        const dt = await cuadro()
        if (dt < 0) return false
        t += dt
      }
      return true
    },
    muestra = (n: number) => {
      const L = B.salidas.slice(-6, -1).reverse()
      bola.textContent = String(n)
      bola.style.setProperty('--d', DECENA[columna(n)])
      if (!calma)
        bola.animate(
          [
            { transform: 'translateY(-46px) rotate(-200deg)', opacity: 0 },
            { transform: 'none', opacity: 1 },
          ],
          { duration: 380, easing: 'cubic-bezier(.2,.9,.3,1.2)' },
        )
      previas.innerHTML = L.map(q => `<li style="--d:${DECENA[columna(q)]}">${q}</li>`).join('')
    }
  P.pinta(B)
  propio.pinta(mio, B.tachados)
  rivales.forEach((q, k) => q.papel.pinta(B.cartones[k + 1], B.fuera))
  g.expuesto.bingo = { B, rivales, cuadro }
  refresca()
  dice(FRASES.empieza, 3)
  gira = 2
  g.ui.onVoz('elenin', FRASES.empieza)
  if (!(await espera(3))) return null
  while (B.busca) {
    gira = 0.7
    if (!(await espera(0.7))) return null
    const n = B.saca()
    if (!n) break
    muestra(n)
    P.pinta(B)
    rivales.forEach((q, k) => numeros(B.cartones[k + 1]).includes(n) && q.papel.pinta(B.cartones[k + 1], B.fuera))
    g.ui.onVoz('elenin', cantado(n))
    // la bola ya enseña la cifra; solo los apodos necesitan traducción
    if (traduce(cantado(n))) dice(cantado(n))
    refresca()
    // quien lo completa tarda un poco en darse cuenta; el jugador tiene ese rato para adelantarse o empatar
    const T = RITMOS[r].s,
      p = B.busca,
      gritan = rivales.filter((_, k) => B.completa(k + 1, p)).map(q => ({ q, t: Math.min(T * 0.7, 1.7 + Math.random()), ya: false }))
    let fuera = gritan.length ? T + 1.2 : T
    for (let t = 0; t < fuera;) {
      const dt = await cuadro()
      if (dt < 0) return null
      t += dt
      for (const x of gritan)
        if (!x.ya && t > x.t) {
          x.ya = true
          x.q.pie = 3.4
          g.ui.onVoz(x.q.rol, GRITO[p])
          dice(`${x.q.nombre}: ${GRITO[p]}`, 3, traduce(GRITO[p]))
        }
      if (cantado_) fuera = Math.min(fuera, Math.max(t + 0.02, gritan.length ? 3 : 1.4))
    }
    const R = B.reparte()
    cantado_ = false
    if (!R) continue
    const nombres = R.ganan.map(k => (k ? rivales[k - 1].nombre : 'tú')),
      junta = nombres.length > 1 ? `${nombres.slice(0, -1).join(', ')} y ${nombres[nombres.length - 1]}` : nombres[0],
      que = R.premio === 'linea' ? 'La línea' : 'El bingo'
    fin.quien[R.premio] = `${que}, para ${junta === 'tú' ? 'ti' : junta}${nombres.length > 1 ? `, a ${eur(R.cada)} cada uno` : ''}.`
    if (R.ganan.includes(0)) {
      fin[R.premio] = R.cada
      g.state.earn(R.cada)
      g.audio.play('coin')
      if (R.premio === 'bingo') (g.state.d.record ??= {}).bingo = (g.state.d.record?.bingo ?? 0) + 1
    }
    dice(`${fin.quien[R.premio]} ${R.ganan.includes(0) ? `Cobras ${eur(R.cada)}` : ''}`, 4)
    refresca()
    for (const k of R.ganan) if (k) rivales[k - 1].pie = 3
    if (!(await espera(0.6))) return R.premio === 'bingo' ? fin : null
    g.ui.onVoz('elenin', FRASES[R.premio])
    if (!(await espera(3.6)) && R.premio !== 'bingo') return null
  }
  fin.faltaban = numeros(mio).filter(n => !B.fuera.has(n)).length
  return fin
}
