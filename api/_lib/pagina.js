/**
 * Página del panel privado. Va entera en una respuesta, sin recursos de fuera.
 * `guion` se escribe como una función normal, para que se compruebe y se formatee, y viaja como texto dentro de la página:
 * no puede usar nada de fuera de sí misma.
 */

/** @typedef {import('./cuenta.js').Panel} Panel */

export function guion() {
  /** @type {Record<string, Record<string, string>>} */
  const NOMBRES = {
      dis: { movil: 'Móvil', tableta: 'Tableta', pc: 'Ordenador' },
      nav: { chrome: 'Chrome', safari: 'Safari', firefox: 'Firefox', edge: 'Edge', samsung: 'Samsung Internet', otro: 'Otro' },
      idi: { es: 'Castellano', ca: 'Català' },
      sitio: { nueva: 'castellbell.vercel.app', antigua: 'Dirección antigua', otra: 'Otra' },
      ref: { directo: 'Directo, QR o icono', buscador: 'Buscador', red: 'Red social', mensajeria: 'Mensajería', otra: 'Otra web' },
      app: { si: 'Desde el icono instalado', no: 'Desde el navegador' },
      cal: { 0: 'Baja', 1: 'Media', 2: 'Alta' },
      gpu: {
        intel: 'Intel',
        nvidia: 'NVIDIA',
        amd: 'AMD',
        apple: 'Apple',
        adreno: 'Adreno',
        mali: 'Mali',
        powervr: 'PowerVR',
        procesador: 'Sin tarjeta gráfica',
        otra: 'Otra',
      },
      fps: { '0-14': 'Menos de 15', '15-29': 'De 15 a 29', '30-49': 'De 30 a 49', '50+': '50 o más' },
      partida: { nueva: 'Nuevas', continuar: 'Continuadas' },
      mision: { arrivada: 'Recién llegado', volant: 'Al volante', poble: 'Conoce el pueblo' },
      final: { normal: 'Final', secreto: 'Final secreto' },
      juego: { baile: 'Baile', bingo: 'Bingo', pesca: 'Pesca', petanca: 'Petanca', padel: 'Pádel', tragaperras: 'Tragaperras' },
      fallo: {
        sin3d: 'Sin gráficos 3D',
        sombreador: 'Efecto que no compila',
        contexto: 'Tarjeta que deja de responder',
        error: 'Error del juego',
      },
      baja: { portada: 'En la portada', partida: 'Durante la partida' },
    },
    /** Grupos de listas: título, unidad y familias. El orden natural se respeta en las que lo tienen. */
    /** @type {{ t: string, l: [string, string, boolean?][] }[]} */ GRUPOS = [
      {
        t: 'Quién juega',
        l: [
          ['dis', 'Aparato'],
          ['nav', 'Navegador'],
          ['idi', 'Idioma de los diálogos'],
          ['app', 'Cómo se abre'],
        ],
      },
      {
        t: 'De dónde llegan',
        l: [
          ['pais', 'País'],
          ['ref', 'Procedencia'],
          ['sitio', 'Dirección'],
        ],
      },
      {
        t: 'Progreso',
        l: [
          ['partida', 'Partidas'],
          ['mision', 'Misiones completadas'],
          ['juego', 'Minijuegos abiertos'],
          ['final', 'Finales alcanzados'],
        ],
      },
      {
        t: 'Gráficos',
        l: [
          ['cal', 'Calidad al empezar', true],
          ['fps', 'Imágenes por segundo', true],
          ['gpu', 'Tarjeta gráfica'],
          ['fallo', 'Fallos de dibujo'],
          ['baja', 'Calidad que baja sola'],
        ],
      },
    ],
    num = new Intl.NumberFormat('es-ES'),
    paises = new Intl.DisplayNames(['es'], { type: 'region' }),
    pista = $('#pista'),
    estado = $('#estado')
  /** @param {string} q */
  function $(q) {
    return /** @type {HTMLElement} */ (document.querySelector(q))
  }
  /**
   * @param {string} t
   * @param {string} [c]
   * @param {string} [x]
   */
  function el(t, c, x) {
    const e = document.createElement(t)
    if (c) e.className = c
    if (x !== undefined) e.textContent = x
    return e
  }
  /**
   * @param {string} t
   * @param {Record<string, string | number>} a
   * @param {Element} [p]
   */
  function sv(t, a, p) {
    const e = document.createElementNS('http://www.w3.org/2000/svg', t)
    for (const k in a) e.setAttribute(k, String(a[k]))
    if (p) p.appendChild(e)
    return e
  }
  /** @param {number} n */
  function n0(n) {
    return num.format(Math.round(n))
  }
  /** @type {Panel | null} */ let datos = null
  let plazo = 30,
    cargando = false

  /**
   * Muestra la pista junto al puntero: el valor delante y su nombre detrás.
   * @param {number} x
   * @param {number} y
   * @param {string} titulo
   * @param {[string, string, string?][]} filas valor, nombre y color de la serie
   */
  function muestra(x, y, titulo, filas) {
    pista.textContent = ''
    pista.appendChild(el('p', 'cuando', titulo))
    for (const [v, n, c] of filas) {
      const p = el('p')
      if (c) {
        const k = el('i', 'clave')
        k.style.background = c
        p.appendChild(k)
      }
      p.appendChild(el('b', '', v))
      p.appendChild(document.createTextNode(' ' + n))
      pista.appendChild(p)
    }
    pista.hidden = false
    const r = pista.getBoundingClientRect()
    pista.style.left = Math.max(8, Math.min(innerWidth - r.width - 8, x + 14)) + 'px'
    pista.style.top = Math.max(8, y - r.height - 12) + 'px'
  }
  const oculta = () => (pista.hidden = true)

  /** @param {string} f */
  const fecha = f => {
    const [a, m, d] = f.split('-').map(Number)
    return new Date(a, m - 1, d).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })
  }
  /** Tope redondo para el eje. @param {number} m */
  const techo = m => {
    if (m <= 4) return 4
    if (m <= 8) return 8
    const p = Math.pow(10, Math.floor(Math.log10(m))),
      k = m / p
    return (k <= 1.2 ? 1.2 : k <= 2 ? 2 : k <= 4 ? 4 : k <= 6 ? 6 : k <= 8 ? 8 : 10) * p
  }
  const color = (/** @type {string} */ v) => getComputedStyle(document.body).getPropertyValue(v).trim()

  /**
   * Marco común: rejilla, eje y rótulos del eje vertical.
   * @param {HTMLElement} caja
   * @param {number} alto
   * @param {number} max
   * @param {string} nombre
   */
  function marco(caja, alto, max, nombre) {
    caja.textContent = ''
    const W = Math.max(280, caja.clientWidth),
      m = { l: 40, r: 14, t: 14, b: 26 },
      s = sv('svg', { width: W, height: alto, viewBox: '0 0 ' + W + ' ' + alto, role: 'img', 'aria-label': nombre }, caja),
      y = (/** @type {number} */ v) => m.t + (alto - m.t - m.b) * (1 - v / max)
    for (let i = 0; i <= 4; i++) {
      const v = (max / 4) * i
      sv('line', { x1: m.l, x2: W - m.r, y1: y(v), y2: y(v), class: i ? 'rejilla' : 'eje' }, s)
      sv('text', { x: m.l - 8, y: y(v) + 4, 'text-anchor': 'end', class: 'tic' }, s).textContent = n0(v)
    }
    return { s, W, m, y }
  }

  /**
   * Visitas y visitantes distintos por día: dos líneas y una pista que lee las dos a la vez.
   * @param {Panel} d
   */
  function porDia(d) {
    const caja = $('#gDias'),
      dias = d.dias,
      vis = dias.map(x => x.c.visita || 0),
      uni = dias.map(x => x.u),
      { s, W, m, y } = marco(caja, 240, techo(Math.max(1, ...vis, ...uni)), 'Visitas y visitantes distintos por día'),
      x = (/** @type {number} */ i) => m.l + ((W - m.l - m.r) * i) / Math.max(1, dias.length - 1),
      series = /** @type {[number[], string, string][]} */ ([
        [vis, 'visitas', color('--s1')],
        [uni, 'visitantes distintos', color('--s2')],
      ]),
      cada = Math.ceil(dias.length / Math.max(2, Math.floor((W - m.l - m.r) / 64)))
    dias.forEach((q, i) => {
      if ((i % cada === 0 && dias.length - 1 - i >= cada * 0.7) || i === dias.length - 1)
        sv(
          'text',
          { x: x(i), y: 240 - 8, 'text-anchor': i === dias.length - 1 ? 'end' : i ? 'middle' : 'start', class: 'tic' },
          s,
        ).textContent = fecha(q.f)
    })
    for (const [v, , c] of series) {
      sv('path', { d: v.map((n, i) => (i ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(n).toFixed(1)).join(''), class: 'linea', stroke: c }, s)
      sv('circle', { cx: x(v.length - 1), cy: y(v[v.length - 1]), r: 4, fill: c, class: 'punto' }, s)
    }
    const guia = sv('line', { y1: m.t, y2: 240 - m.b, class: 'guia', visibility: 'hidden' }, s),
      marcas = series.map(q => sv('circle', { r: 4, fill: q[2], class: 'punto', visibility: 'hidden' }, s)),
      zona = sv(
        'rect',
        {
          x: m.l,
          y: m.t,
          width: W - m.l - m.r,
          height: 240 - m.t - m.b,
          fill: 'transparent',
          tabindex: 0,
          'aria-label': 'Recorre los días con las flechas',
        },
        s,
      )
    let i = dias.length - 1
    /** @param {number} k */
    const pon = k => {
      i = Math.max(0, Math.min(dias.length - 1, k))
      guia.setAttribute('x1', String(x(i)))
      guia.setAttribute('x2', String(x(i)))
      guia.setAttribute('visibility', 'visible')
      marcas.forEach((c, j) => {
        c.setAttribute('cx', String(x(i)))
        c.setAttribute('cy', String(y(series[j][0][i])))
        c.setAttribute('visibility', 'visible')
      })
      const r = s.getBoundingClientRect()
      muestra(
        r.left + x(i),
        r.top + y(Math.max(vis[i], uni[i])),
        fecha(dias[i].f),
        series.map(q => [n0(q[0][i]), q[1], q[2]]),
      )
    }
    const quita = () => {
      guia.setAttribute('visibility', 'hidden')
      marcas.forEach(c => c.setAttribute('visibility', 'hidden'))
      oculta()
    }
    zona.addEventListener('pointermove', e => {
      const r = s.getBoundingClientRect(),
        ev = /** @type {PointerEvent} */ (e)
      pon(Math.round(((ev.clientX - r.left - m.l) / (W - m.l - m.r)) * (dias.length - 1)))
    })
    zona.addEventListener('pointerleave', quita)
    zona.addEventListener('focus', () => pon(i))
    zona.addEventListener('blur', quita)
    zona.addEventListener('keydown', e => {
      const k = /** @type {KeyboardEvent} */ (e).key
      if (k === 'ArrowLeft' || k === 'ArrowRight') {
        e.preventDefault()
        pon(i + (k === 'ArrowLeft' ? -1 : 1))
      }
    })
  }

  /**
   * Columnas de un solo tono: una por hora o por encargo. Solo se rotula la más alta; el resto, en la pista y en la tabla.
   * @param {HTMLElement} caja
   * @param {string[]} rotulos
   * @param {number[]} valores
   * @param {string} nombre
   * @param {(r: string) => string} dice texto de la pista para cada columna
   */
  function columnas(caja, rotulos, valores, nombre, dice) {
    const max = Math.max(...valores),
      { s, W, m, y } = marco(caja, 200, techo(Math.max(1, max)), nombre),
      banda = (W - m.l - m.r) / rotulos.length,
      ancho = Math.min(24, Math.max(2, banda - 2)),
      cada = Math.ceil(rotulos.length / Math.max(2, Math.floor((W - m.l - m.r) / 34))),
      tope = valores.indexOf(max)
    rotulos.forEach((r, i) => {
      const cx = m.l + banda * (i + 0.5),
        v = valores[i],
        h = y(0) - y(v),
        q = Math.min(4, h, ancho / 2)
      if (i % cada === 0) sv('text', { x: cx, y: 200 - 8, 'text-anchor': 'middle', class: 'tic' }, s).textContent = r
      const b =
        v > 0
          ? sv(
              'path',
              {
                d:
                  'M' +
                  (cx - ancho / 2) +
                  ' ' +
                  y(0) +
                  'v' +
                  -(h - q) +
                  'q0 ' +
                  -q +
                  ' ' +
                  q +
                  ' ' +
                  -q +
                  'h' +
                  (ancho - 2 * q) +
                  'q' +
                  q +
                  ' 0 ' +
                  q +
                  ' ' +
                  q +
                  'v' +
                  (h - q) +
                  'z',
                class: 'columna',
              },
              s,
            )
          : null
      if (max > 0 && i === tope) sv('text', { x: cx, y: y(v) - 6, 'text-anchor': 'middle', class: 'valor' }, s).textContent = n0(v)
      const z = sv('rect', { x: m.l + banda * i, y: m.t, width: banda, height: 200 - m.t - m.b, fill: 'transparent' }, s)
      z.addEventListener('pointermove', e => {
        if (b) b.classList.add('sobre')
        const ev = /** @type {PointerEvent} */ (e)
        muestra(ev.clientX, s.getBoundingClientRect().top + y(v), dice(r), [[n0(v), v === 1 ? 'vez' : 'veces']])
      })
      z.addEventListener('pointerleave', () => {
        if (b) b.classList.remove('sobre')
        oculta()
      })
    })
  }

  /**
   * Suma de una familia en el periodo: valor y total, de mayor a menor salvo que tenga orden propio.
   * @param {Panel} d
   * @param {string} familia
   * @param {boolean} [ordenada]
   * @returns {[string, number][]}
   */
  function suma(d, familia, ordenada) {
    /** @type {Record<string, number>} */ const t = {}
    for (const x of d.dias)
      for (const k in x.c)
        if (k.indexOf(familia + ':') === 0) t[k.slice(familia.length + 1)] = (t[k.slice(familia.length + 1)] || 0) + x.c[k]
    const claves =
      ordenada && NOMBRES[familia] ? Object.keys(NOMBRES[familia]).filter(k => k in t) : Object.keys(t).sort((a, b) => t[b] - t[a])
    /** @type {[string, number][]} */ const f = claves.map(k => [k, t[k]])
    if (f.length <= 8) return f
    return [...f.slice(0, 7), ['', f.slice(7).reduce((a, q) => a + q[1], 0)]]
  }
  /**
   * @param {Panel} d
   * @param {string} k
   */
  const total = (d, k) => d.dias.reduce((a, x) => a + (x.c[k] || 0), 0)
  /**
   * @param {string} familia
   * @param {string} v
   */
  const nombre = (familia, v) => {
    if (!v) return 'Otros'
    if (familia === 'pais') {
      try {
        return paises.of(v) || v
      } catch (_) {
        return v
      }
    }
    return (NOMBRES[familia] && NOMBRES[familia][v]) || v
  }

  /**
   * Listas con barra: nombre, barra y cifra por fila, todas alineadas.
   * @param {Panel} d
   */
  function listas(d) {
    const caja = $('#listas')
    caja.textContent = ''
    for (const g of GRUPOS) {
      const t = el('section', 'tarjeta')
      t.appendChild(el('h2', '', g.t))
      for (const [familia, titulo, ordenada] of g.l) {
        const filas = suma(d, familia, ordenada),
          todo = filas.reduce((a, q) => a + q[1], 0),
          max = Math.max(1, ...filas.map(q => q[1]))
        t.appendChild(el('h3', '', titulo))
        if (!filas.length) {
          t.appendChild(el('p', 'nota', 'Sin datos en este periodo.'))
          continue
        }
        const ul = el('ul', 'medidores')
        for (const [v, n] of filas) {
          const li = el('li'),
            b = el('span', 'barra'),
            i = el('i')
          li.tabIndex = 0
          i.style.width = Math.max(1, (n / max) * 100) + '%'
          b.appendChild(i)
          li.appendChild(el('span', 'nombre', nombre(familia, v)))
          li.appendChild(b)
          li.appendChild(el('span', 'cifra', n0(n)))
          /** @param {number} x @param {number} y */
          const dice = (x, y) => muestra(x, y, nombre(familia, v), [[Math.round((n / todo) * 100) + ' %', 'de ' + n0(todo)]])
          li.addEventListener('pointermove', e => dice(e.clientX, e.clientY))
          li.addEventListener('pointerleave', oculta)
          li.addEventListener('focus', () => {
            const r = li.getBoundingClientRect()
            dice(r.left + r.width / 2, r.top)
          })
          li.addEventListener('blur', oculta)
          ul.appendChild(li)
        }
        t.appendChild(ul)
      }
      // el hueco entre tarjetas va como relleno: los márgenes se recortan al final de cada columna
      const h = el('div', 'hueco')
      h.appendChild(t)
      caja.appendChild(h)
    }
  }

  /**
   * @param {string} rotulo
   * @param {string} valor
   * @param {string} [nota]
   * @param {string} [clase]
   */
  function cifra(rotulo, valor, nota, clase) {
    const t = el('div', 'cifra-caja ' + (clase || ''))
    t.appendChild(el('p', 'rotulo', rotulo))
    t.appendChild(el('p', 'numero', valor))
    if (nota) t.appendChild(el('p', 'nota', nota))
    return t
  }

  /** @param {Panel} d */
  function cifras(d) {
    const c = $('#cifras'),
      hoy = d.dias[d.dias.length - 1],
      ayer = d.dias[d.dias.length - 2],
      visitas = total(d, 'visita'),
      seg = total(d, 'seg'),
      encargos = d.dias.reduce((a, x) => a + Object.keys(x.c).reduce((b, k) => b + (k.indexOf('encargo:') === 0 ? x.c[k] : 0), 0), 0),
      en = plazo === 1 ? 'hoy' : 'en ' + plazo + ' días'
    c.textContent = ''
    c.appendChild(cifra('Jugando ahora', n0(d.ahora), 'En directo: se actualiza cada 10 segundos', 'ahora'))
    c.appendChild(
      cifra('Visitas hoy', n0(hoy.c.visita || 0), ayer ? 'Ayer: ' + n0(ayer.c.visita || 0) : 'Los totales se actualizan cada 5 minutos'),
    )
    c.appendChild(cifra('Visitantes distintos hoy', n0(hoy.u), ayer ? 'Ayer: ' + n0(ayer.u) : 'Aproximado'))
    if (plazo > 1) c.appendChild(cifra('Visitas ' + en, n0(visitas)))
    c.appendChild(cifra('Partidas nuevas ' + en, n0(total(d, 'partida:nueva')), 'Continuadas: ' + n0(total(d, 'partida:continuar'))))
    c.appendChild(
      cifra(
        'Minutos por visita ' + en,
        visitas ? num.format(Math.round(seg / 6 / visitas) / 10) : '0',
        'Total: ' + n0(seg / 3600) + ' horas de juego',
      ),
    )
    c.appendChild(cifra('Encargos completados ' + en, n0(encargos)))
  }

  /** @param {number} t Segundos. */
  const hace = t => {
    const s = Math.max(0, Date.now() / 1000 - t)
    return s < 90
      ? 'hace ' + Math.round(s) + ' s'
      : s < 5400
        ? 'hace ' + Math.round(s / 60) + ' min'
        : s < 129600
          ? 'hace ' + Math.round(s / 3600) + ' h'
          : 'hace ' + Math.round(s / 86400) + ' días'
  }

  /**
   * Quién ha jugado, por nombre. Lo que no lleva nombre va junto en la última fila.
   * @param {Panel} d
   */
  function jugadores(d) {
    const t = $('#jugadores'),
      tr = el('tr'),
      dias = d.dias.slice(-30),
      l = d.jugadores
    let v = 0,
      s = 0
    for (const x of dias) {
      v += (x.c['partida:nueva'] || 0) + (x.c['partida:continuar'] || 0)
      s += x.c.seg || 0
    }
    for (const j of l) {
      v -= j.v
      s -= j.s
    }
    /**
     * @param {string[]} celdas
     * @param {string} [clase]
     */
    function fila(celdas, clase) {
      const f = el('tr', clase)
      for (const c of celdas) f.appendChild(el('td', '', c))
      t.appendChild(f)
      return f
    }
    $('#notaJugadores').textContent =
      (plazo === 1 ? 'Hoy' : 'Últimos ' + Math.min(30, plazo) + ' días') +
      '. Es el nombre que escribe cada persona: dos con el mismo nombre salen juntas. Se borra a los 30 días.'
    t.textContent = ''
    for (const c of ['Nombre', 'Última vez', 'Visitas', 'Días', 'Minutos']) tr.appendChild(el('th', '', c))
    t.appendChild(tr)
    for (const j of l.slice(0, 200)) {
      const ya = Date.now() / 1000 - j.u < 90,
        f = fila([j.n, ya ? 'Jugando ahora' : hace(j.u), n0(j.v), n0(j.d), n0(j.s / 60)])
      if (ya) /** @type {Element} */ (f.children[1]).className = 'ya'
    }
    if (!l.length) fila(['Nadie ha dado su nombre todavía', '', '', '', ''], 'resto')
    if (v > 0 || s > 59) fila(['Sin nombre', '', n0(Math.max(0, v)), '', n0(Math.max(0, s) / 60)], 'resto')
  }

  /** @param {Panel} d */
  function ultimos(d) {
    const ol = $('#ultimos')
    ol.textContent = ''
    if (!d.ultimos.length)
      ol.appendChild(
        el('li', 'nota', 'Todavía no ha pasado nada. Aquí aparecerán las visitas, las partidas y los encargos a medida que lleguen.'),
      )
    for (const u of d.ultimos) {
      const [familia, v] = u.e.split(':'),
        que =
          familia === 'visita'
            ? 'Visita'
            : familia === 'partida'
              ? v === 'nueva'
                ? 'Partida nueva'
                : 'Partida continuada'
              : familia === 'encargo'
                ? 'Encargo número ' + v + ' completado'
                : familia === 'mision'
                  ? 'Misión completada: ' + nombre(familia, v)
                  : familia === 'juego'
                    ? 'Minijuego: ' + nombre(familia, v)
                    : familia === 'fallo'
                      ? 'Fallo de dibujo: ' + nombre(familia, v).toLowerCase()
                      : nombre(familia, v),
        li = el('li')
      li.appendChild(el('span', 'que', que))
      li.appendChild(el('span', 'nota', [nombre('dis', u.d), u.p ? nombre('pais', u.p) : '', hace(u.t)].filter(Boolean).join(', ')))
      ol.appendChild(li)
    }
  }

  /** @param {Panel} d */
  function tabla(d) {
    const t = $('#tabla'),
      cab = ['Día', 'Visitas', 'Visitantes distintos', 'Partidas nuevas', 'Partidas continuadas', 'Encargos', 'Minutos de juego'],
      tr = el('tr')
    t.textContent = ''
    for (const c of cab) tr.appendChild(el('th', '', c))
    t.appendChild(tr)
    for (const x of d.dias.slice().reverse()) {
      const f = el('tr'),
        enc = Object.keys(x.c).reduce((b, k) => b + (k.indexOf('encargo:') === 0 ? x.c[k] : 0), 0)
      for (const v of [
        fecha(x.f),
        n0(x.c.visita || 0),
        n0(x.u),
        n0(x.c['partida:nueva'] || 0),
        n0(x.c['partida:continuar'] || 0),
        n0(enc),
        n0((x.c.seg || 0) / 60),
      ])
        f.appendChild(el('td', '', v))
      t.appendChild(f)
    }
  }

  /** @param {Panel} d */
  function pinta(d) {
    cifras(d)
    $('#tDias').hidden = plazo === 1
    if (plazo > 1) porDia(d)
    const horas = Array.from({ length: 24 }, (_, i) => (i < 10 ? '0' : '') + i)
    columnas(
      $('#gHoras'),
      horas.map(h => String(Number(h))),
      horas.map(h => total(d, 'h:' + h)),
      'Visitas por hora del día',
      r => 'De ' + r + ' a ' + ((Number(r) + 1) % 24) + ' h',
    )
    const n = Array.from({ length: 14 }, (_, i) => String(i + 1))
    columnas(
      $('#gEncargos'),
      n,
      n.map(k => total(d, 'encargo:' + k)),
      'Encargos completados, por orden',
      r => 'Encargo número ' + r,
    )
    listas(d)
    jugadores(d)
    ultimos(d)
    tabla(d)
  }

  /** Sin nadie delante, el directo se para: cada consulta gasta cupo del almacén. */
  const QUIETO = 10 * 60000
  let movido = Date.now()
  const atento = () => !document.hidden && Date.now() - movido < QUIETO

  /** @param {boolean} todo Con todo, los totales del periodo; sin ello, solo lo que cambia de un momento a otro. */
  async function carga(todo) {
    if (cargando || document.hidden) return
    cargando = true
    if (todo) document.body.classList.add('espera')
    try {
      const r = await fetch('/api/panel?' + (todo || !datos ? 'dias=' + plazo : 'directo'), { cache: 'no-store' }),
        x = await r.json()
      if (!r.ok) throw new Error(x.error || 'El panel no responde (' + r.status + ').')
      if (x.dias) {
        datos = x
        pinta(x)
      } else if (datos) {
        datos.ahora = x.ahora
        datos.ultimos = x.ultimos
        datos.generado = x.generado
        // del directo solo se toma quién da señal: las sumas del periodo llegan con la carga completa
        for (const j of x.hoy) {
          const ya = datos.jugadores.find(o => o.n === j.n)
          if (ya) ya.u = j.u
          else datos.jugadores.push(j)
        }
        datos.jugadores.sort((a, b) => b.u - a.u)
        cifras(datos)
        jugadores(datos)
        ultimos(datos)
      }
      estado.textContent = 'Actualizado a las ' + new Date(x.generado).toLocaleTimeString('es-ES')
      estado.classList.remove('mal')
    } catch (e) {
      estado.textContent = e instanceof Error ? e.message : 'El panel no responde.'
      estado.classList.add('mal')
    }
    cargando = false
    document.body.classList.remove('espera')
  }

  for (const b of document.querySelectorAll('#plazos button'))
    b.addEventListener('click', () => {
      plazo = Number(b.getAttribute('data-d'))
      for (const o of document.querySelectorAll('#plazos button')) o.setAttribute('aria-pressed', String(o === b))
      void carga(true)
    })
  let ancho = innerWidth
  addEventListener('resize', () => {
    if (datos && innerWidth !== ancho) {
      ancho = innerWidth
      pinta(datos)
    }
  })
  for (const t of ['pointermove', 'pointerdown', 'keydown', 'scroll'])
    addEventListener(
      t,
      () => {
        const parado = !atento()
        movido = Date.now()
        if (parado) void carga(true)
      },
      { passive: true },
    )
  document.addEventListener('visibilitychange', () => void carga(true))
  setInterval(() => {
    if (atento()) return void carga(false)
    if (!document.hidden) estado.textContent = 'En pausa. Mueve el ratón o toca la pantalla para seguir en directo.'
  }, 10000)
  setInterval(() => atento() && void carga(true), 300000)
  void carga(true)
}

const ESTILO = `
:root{color-scheme:light dark}
*{box-sizing:border-box}
body{margin:0;font:400 15px/1.45 system-ui,-apple-system,"Segoe UI",sans-serif;background:var(--plano);color:var(--tinta);
--plano:#f9f9f9;--sup:#fff;--tinta:#191919;--tinta2:#666;--rejilla:#e7e7e7;--eje:#c2c2c2;--borde:rgba(11,11,11,.1);--s1:#257de0;--s2:#f47230;--via:#cce3fd;--bien:#0aac23;--mal:#dc3c3d;--marca:#1b3c8c}
@media (prefers-color-scheme:dark){body{--plano:#0b0b0b;--sup:#191919;--tinta:#efefef;--tinta2:#9c9c9c;--rejilla:#303030;--eje:#474747;--borde:rgba(255,255,255,.1);--s1:#338ced;--s2:#e76624;--via:#0e3d7e}}
header{background:var(--marca);color:#fff;padding:18px max(16px,calc(50vw - 560px))}
h1{margin:0;font-size:22px;font-weight:700;letter-spacing:-.01em}
#estado{margin:2px 0 0;font-size:13px;opacity:.85}
#estado.mal{opacity:1;font-weight:600}
#aviso{margin:8px 0 0;display:inline-block;background:#fff;color:#191919;font-weight:600;font-size:13px;padding:3px 10px;border-radius:6px}
#estado.mal::before{content:"Aviso: "}
main{max-width:1152px;margin:0 auto;padding:16px;display:grid;gap:16px}
#plazos{display:flex;gap:6px;flex-wrap:wrap}
#plazos button{font:inherit;font-weight:600;padding:7px 14px;border-radius:8px;border:1px solid var(--borde);background:var(--sup);color:var(--tinta);cursor:pointer}
#plazos button[aria-pressed=true]{background:var(--tinta);color:var(--sup)}
button:focus-visible,li:focus-visible,rect:focus-visible,summary:focus-visible{outline:2px solid var(--s1);outline-offset:2px}
#cifras{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:12px}
@media (min-width:900px){#cifras{grid-template-columns:1.15fr repeat(3,1fr)}}
.cifra-caja,.tarjeta{background:var(--sup);border:1px solid var(--borde);border-radius:12px;padding:14px 16px}
.cifra-caja p{margin:0}
.rotulo{color:var(--tinta2);font-size:13px}
.numero{font-size:28px;font-weight:650;line-height:1.15}
.ahora{grid-row:span 2;display:flex;flex-direction:column;justify-content:center}
.ahora .numero{font-size:56px}
.ahora .nota::before{content:"";display:inline-block;width:8px;height:8px;border-radius:50%;background:var(--bien);margin-right:6px}
.nota{color:var(--tinta2);font-size:13px;margin:2px 0 0}
h2{margin:0 0 6px;font-size:16px}
h3{margin:14px 0 6px;font-size:13px;font-weight:600;color:var(--tinta2)}
.leyenda{display:flex;gap:16px;flex-wrap:wrap;font-size:13px;color:var(--tinta2);margin-bottom:4px}
.leyenda i,.clave{display:inline-block;width:14px;height:2px;border-radius:1px;vertical-align:middle;margin-right:6px}
.grafico{width:100%;overflow:hidden}
svg{display:block;max-width:100%}
.rejilla{stroke:var(--rejilla);stroke-width:1}
.eje{stroke:var(--eje);stroke-width:1}
.tic{fill:var(--tinta2);font-size:11px;font-variant-numeric:tabular-nums}
.valor{fill:var(--tinta);font-size:12px;font-weight:600}
.linea{fill:none;stroke-width:2;stroke-linejoin:round;stroke-linecap:round}
.punto{stroke:var(--sup);stroke-width:2}
.guia{stroke:var(--eje);stroke-width:1}
.columna{fill:var(--s1)}
.columna.sobre{opacity:.75}
.dos{display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:16px}
#listas{columns:320px;column-gap:16px;margin-bottom:-16px}
.hueco{break-inside:avoid;padding-bottom:16px}
#listas .tarjeta{container-type:inline-size}
@container (max-width:380px){.medidores li{grid-template-columns:1fr auto;row-gap:3px}.medidores .barra{grid-column:1/-1;grid-row:2}}
.medidores{list-style:none;margin:0;padding:0;display:grid;gap:2px}
.medidores li{display:grid;grid-template-columns:minmax(0,9.5em) 1fr auto;gap:10px;align-items:center;padding:3px 4px;border-radius:6px}
.medidores li:hover{background:var(--plano)}
.nombre{overflow-wrap:anywhere;font-size:14px}
.barra{height:8px;border-radius:4px;background:var(--via);overflow:hidden}
.barra i{display:block;height:100%;border-radius:4px;background:var(--s1)}
.cifra{font-variant-numeric:tabular-nums;font-weight:600;min-width:2.5em;text-align:right}
#ultimos{list-style:none;margin:0;padding:0;max-height:360px;overflow:auto}
#ultimos li{display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;padding:7px 0;border-top:1px solid var(--rejilla)}
#ultimos li:first-child{border-top:0}
.que{font-weight:600}
summary{cursor:pointer;font-weight:600}
.desliza{overflow:auto;margin-top:10px}
table{border-collapse:collapse;width:100%;font-size:13px;font-variant-numeric:tabular-nums}
th,td{padding:6px 10px;text-align:right;border-top:1px solid var(--rejilla);white-space:nowrap}
th{color:var(--tinta2);font-weight:600;border-top:0}
th:first-child,td:first-child{text-align:left}
main>*{min-width:0}
#tJugadores .desliza{max-height:420px}
#jugadores td:first-child{font-weight:600;font-size:14px}
#jugadores th:nth-child(2),#jugadores td:nth-child(2){text-align:left}
#jugadores .ya::before{content:"";display:inline-block;width:8px;height:8px;border-radius:50%;background:var(--bien);margin-right:6px}
#jugadores .resto td{color:var(--tinta2);font-weight:400}
#pista{position:fixed;z-index:9;pointer-events:none;background:var(--sup);border:1px solid var(--borde);border-radius:8px;padding:8px 10px;font-size:13px;box-shadow:0 6px 24px rgba(0,0,0,.18);max-width:240px}
#pista p{margin:0}
#pista .cuando{color:var(--tinta2);margin-bottom:2px}
.espera .tarjeta,.espera #cifras{opacity:.55}
footer{color:var(--tinta2);font-size:13px;max-width:72ch}
@media (max-width:520px){#jugadores th,#jugadores td{padding:6px 5px}.ahora{grid-column:1/-1;grid-row:auto}.numero{font-size:24px}}
`

/**
 * La página entera.
 * @param {string} [aviso] Se enseña bajo el título: lo usa el panel de ejemplo para decir que sus datos son inventados.
 */
export const pagina = (aviso = '') => `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>Panel de Castellbell City</title>
<style>${ESTILO}</style>
</head>
<body>
<header>
<h1>Panel de Castellbell City</h1>
<p id="estado" role="status">Cargando…</p>${aviso ? `\n<p id="aviso">${aviso.replace(/[<>&]/g, '')}</p>` : ''}
</header>
<main>
<div id="plazos" role="group" aria-label="Periodo">
<button type="button" data-d="1" aria-pressed="false">Hoy</button>
<button type="button" data-d="7" aria-pressed="false">7 días</button>
<button type="button" data-d="30" aria-pressed="true">30 días</button>
<button type="button" data-d="90" aria-pressed="false">90 días</button>
</div>
<div id="cifras"></div>
<section class="tarjeta" id="tJugadores">
<h2>Jugadores</h2>
<p class="nota" id="notaJugadores"></p>
<div class="desliza"><table id="jugadores"></table></div>
</section>
<section class="tarjeta" id="tDias">
<h2>Visitas por día</h2>
<div class="leyenda"><span><i style="background:var(--s1)"></i>Visitas</span><span><i style="background:var(--s2)"></i>Visitantes distintos, aproximados</span></div>
<div class="grafico" id="gDias"></div>
</section>
<div class="dos">
<section class="tarjeta"><h2>Visitas por hora del día</h2><p class="nota">Hora de Castellbell.</p><div class="grafico" id="gHoras"></div></section>
<section class="tarjeta"><h2>Encargos completados, por orden</h2><p class="nota">Cuántas veces se ha completado el primer encargo, el segundo y los siguientes.</p><div class="grafico" id="gEncargos"></div></section>
</div>
<div id="listas"></div>
<section class="tarjeta"><h2>Lo último</h2><ol id="ultimos"></ol></section>
<details class="tarjeta"><summary>Ver los datos por día en una tabla</summary><div class="desliza"><table id="tabla"></table></div></details>
<footer>Se guardan totales por día y, durante 30 días, los nombres que escriben los jugadores con sus visitas y su tiempo; el juego se lo dice. No hay cookies ni direcciones IP: los visitantes distintos se cuentan con una huella que cambia cada día y no se puede invertir.</footer>
</main>
<div id="pista" role="tooltip" hidden></div>
<script>var __name=function(f){return f};(${guion.toString()})()</script>
</body>
</html>`
