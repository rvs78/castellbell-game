import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { campo, LARGO, limpia, MAXIMO, nombre, SUCESOS, valido, type Par } from '../api/_lib/listas.js'
// @ts-expect-error servidor en JavaScript, sin tipos
import { AHORA, apunta, DIAS_NOMBRE, directo, fechas, huella, lee, momento } from '../api/_lib/cuenta.js'
// @ts-expect-error servidor en JavaScript, sin tipos
import { paso } from '../api/_lib/acceso.js'
// @ts-expect-error servidor en JavaScript, sin tipos
import { pagina } from '../api/_lib/pagina.js'
// @ts-expect-error servidor en JavaScript, sin tipos
import recogida from '../api/e.js'
// @ts-expect-error servidor en JavaScript, sin tipos
import datos from '../api/panel.js'
// @ts-expect-error servidor en JavaScript, sin tipos
import puerta from '../api/admin.js'
// @ts-expect-error herramienta en JavaScript, sin tipos
import { falso } from '../tools/almacen-falso.mjs'
import { MISSIONS } from '../src/places/content'
import encargos from '../src/places/datos/encargos.json'
import { aparato, firma, minijuego, navegador, procedencia, tarjeta, tramo } from '../src/ui/estadisticas'
import { CREDITS } from '../src/places/content'
import sobre from '../src/ui/sobre.ts?raw'
import creador from '../src/player/creator.ts?raw'

const S = '0123456789abcdef',
  envio = (e: [string, string][], mas: object = {}) => ({ s: S, d: 'movil', t: 0, e, ...mas }),
  /** Mediodía del 2 de enero de 2027 en Castellbell. */
  T = Date.UTC(2027, 0, 2, 11, 0, 0),
  IP = '203.0.113.77',
  NAVEGADOR = 'Mozilla/5.0 (Linux; Android 14) Chrome/130.0 Mobile Safari/537.36',
  env = (globalThis as unknown as { process: { env: Record<string, string | undefined> } }).process.env,
  CLAVES = ['KV_REST_API_URL', 'KV_REST_API_TOKEN', 'PANEL_USUARIO', 'PANEL_CLAVE']

describe('lista cerrada de sucesos', () => {
  it('solo pasa lo que está en la lista', () => {
    expect(valido('dis', 'movil')).toBe(true)
    expect(valido('visita', '')).toBe(true)
    expect(valido('dis', 'nevera')).toBe(false)
    expect(valido('nombre', 'Rubén')).toBe(false)
    expect(valido('toString', '')).toBe(false)
    expect(valido('dis', 3)).toBe(false)
  })
  it('descarta los envíos mal hechos y limpia los demás', () => {
    for (const x of [
      null,
      'hola',
      7,
      [],
      {},
      envio([], { s: 'corta' }),
      envio([], { s: S.toUpperCase() }),
      envio([], { d: 'nevera' }),
      { s: S, d: 'pc' },
    ])
      expect(limpia(x)).toBeNull()
    const x = limpia(
      envio([['visita', ''], ['dis', 'nevera'], ['correo', 'alguien@ejemplo.org'], ['idi', 'ca'], ['idi'] as unknown as Par], {
        t: 999,
        otra: 'cosa',
      }),
    )
    expect(x).toEqual({
      s: S,
      d: 'movil',
      t: 60,
      e: [
        ['visita', ''],
        ['idi', 'ca'],
      ],
    })
    expect(limpia(envio(Array.from({ length: 200 }, () => ['visita', ''] as [string, string])))!.e).toHaveLength(MAXIMO)
    expect(limpia(envio([], { t: -5 }))!.t).toBe(0)
    expect(limpia(envio([], { t: 'mucho' }))!.t).toBe(0)
  })
  it('ningún valor de la lista puede ser un dato personal: son palabras cortas, cifras o tramos', () => {
    for (const [t, l] of Object.entries(SUCESOS)) for (const v of l) expect(`${t}:${v}`).toMatch(/^[a-z]+:[a-z0-9+-]{0,12}$/)
  })
  it('el juego y el servidor hablan de lo mismo', () => {
    for (const m of MISSIONS) expect(valido('mision', m.id)).toBe(true)
    expect(SUCESOS.encargo.length).toBeGreaterThanOrEqual(encargos.length)
    for (const n of ['Baile', 'Bingo', 'Pesca', 'Petanca', 'Pádel', 'Tragaperras Triple 7'])
      expect(valido('juego', minijuego(n))).toBe(true)
    for (const [tactil, corto] of [
      [false, 1080],
      [true, 390],
      [true, 820],
    ] as const)
      expect(valido('dis', aparato(tactil, corto))).toBe(true)
    expect([aparato(false, 1080), aparato(true, 390), aparato(true, 820)]).toEqual(['pc', 'movil', 'tableta'])
    for (const f of [0, 14.9, 15, 29.9, 30, 49.9, 50, 144]) expect(valido('fps', tramo(f))).toBe(true)
    expect([tramo(14.9), tramo(15), tramo(49.9), tramo(50)]).toEqual(['0-14', '15-29', '30-49', '50+'])
  })
  it('del navegador, la tarjeta y la procedencia solo sale la familia', () => {
    expect(navegador(NAVEGADOR)).toBe('chrome')
    expect(navegador('Mozilla/5.0 (Windows NT 10.0) Chrome/130.0 Safari/537.36 Edg/130.0')).toBe('edge')
    expect(navegador('Mozilla/5.0 (iPhone) AppleWebKit/605 Version/18.0 Mobile/15E148 Safari/604.1')).toBe('safari')
    expect(navegador('Mozilla/5.0 (Android 14) SamsungBrowser/26.0 Chrome/122.0 Mobile Safari/537.36')).toBe('samsung')
    expect(navegador('Mozilla/5.0 (X11; Linux) Gecko/20100101 Firefox/133.0')).toBe('firefox')
    expect(navegador('otra cosa')).toBe('otro')
    expect(tarjeta('ANGLE (Intel, Intel(R) UHD Graphics 620 Direct3D11 vs_5_0 ps_5_0, D3D11)')).toBe('intel')
    expect(tarjeta('ANGLE (NVIDIA, NVIDIA GeForce RTX 3060 Direct3D11)')).toBe('nvidia')
    expect(tarjeta('ANGLE (AMD, AMD Radeon(TM) Graphics Direct3D11)')).toBe('amd')
    expect(tarjeta('ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero)), SwiftShader driver)')).toBe('procesador')
    expect(tarjeta('Apple GPU')).toBe('apple')
    expect(tarjeta('Adreno (TM) 740')).toBe('adreno')
    expect(tarjeta('Mali-G78')).toBe('mali')
    expect(tarjeta('')).toBe('otra')
    expect(procedencia('', 'castellbell.vercel.app')).toBe('directo')
    expect(procedencia('https://rvs78.github.io/castellbell-game/', 'castellbell.vercel.app')).toBe('directo')
    expect(procedencia('https://www.google.es/search?q=castellbell+juego', 'castellbell.vercel.app')).toBe('buscador')
    expect(procedencia('https://l.instagram.com/?u=x', 'castellbell.vercel.app')).toBe('red')
    expect(procedencia('https://web.whatsapp.com/', 'castellbell.vercel.app')).toBe('mensajeria')
    expect(procedencia('https://unblog.example/articulo?persona=alguien', 'castellbell.vercel.app')).toBe('otra')
    expect(procedencia('no es una dirección', 'castellbell.vercel.app')).toBe('directo')
    for (const r of ['', 'https://www.google.es/', 'https://x.com/a', 'https://t.me/b', 'https://unblog.example/'])
      expect(valido('ref', procedencia(r, 'x'))).toBe(true)
  })
})

describe('recuento por días', () => {
  it('el día y la hora son los de Castellbell', () => {
    expect(momento(T)).toEqual({ dia: '2027-01-02', hora: '12' })
    expect(momento(Date.UTC(2027, 0, 2, 23, 30))).toEqual({ dia: '2027-01-03', hora: '00' })
    expect(momento(Date.UTC(2027, 6, 1, 22, 30))).toEqual({ dia: '2027-07-02', hora: '00' })
    expect(fechas(T, 3)).toEqual(['2026-12-31', '2027-01-01', '2027-01-02'])
  })
  it('suma totales, cuenta visitantes distintos una vez y olvida a quien se ha ido', async () => {
    const { almacen } = falso(),
      visita = (s: string, h: string, ms = T, mas: [string, string][] = []) =>
        almacen(apunta({ s, d: 'movil', t: 45, e: [['visita', ''], ['dis', 'movil'], ...mas] }, { ms, pais: 'ES', huella: h }))
    await visita('c'.repeat(16), 'h2', T - 86_400_000, [['encargo', '1']])
    await visita('a'.repeat(16), 'h1')
    await visita('b'.repeat(16), 'h1', T + 30_000, [['partida', 'nueva']])
    await almacen(apunta({ s: 'a'.repeat(16), d: 'movil', t: 45, e: [] }, { ms: T + 60_000, pais: 'ES', huella: 'h1' }))
    const p = await lee(almacen, T + 61_000, 7),
      hoy = p.dias[6],
      ayer = p.dias[5]
    expect(p.dias.map((d: { f: string }) => d.f)).toEqual(fechas(T, 7))
    expect(hoy.c).toMatchObject({ visita: 2, 'dis:movil': 2, 'h:12': 2, 'pais:ES': 2, 'partida:nueva': 1, seg: 135 })
    expect(hoy.u).toBe(1)
    expect(ayer.c).toMatchObject({ visita: 1, 'encargo:1': 1, seg: 45 })
    expect(ayer.u).toBe(1)
    expect(p.dias[0]).toEqual({ f: '2026-12-27', u: 0, c: {} })
    expect(p.ahora).toBe(2)
    expect(await directo(almacen, T + 61_000)).toEqual({ ahora: 2, ultimos: p.ultimos, hoy: [], generado: T + 61_000 })
    expect((await directo(almacen, T + 30_000 + AHORA * 1000)).ahora).toBe(1)
    expect(p.ultimos[0]).toMatchObject({ e: 'partida:nueva', d: 'movil', p: 'ES' })
    expect((await lee(almacen, T + 60_000 + AHORA * 1000 + 1000, 1)).ahora).toBe(0)
  })
  it('la huella cambia cada día, no se repite entre aparatos y no deja ver la dirección', async () => {
    const h = await huella(IP, NAVEGADOR, '2027-01-02', 'secreto')
    expect(h).toMatch(/^[0-9a-f]{32}$/)
    expect(h).toBe(await huella(IP, NAVEGADOR, '2027-01-02', 'secreto'))
    expect(h).not.toBe(await huella(IP, NAVEGADOR, '2027-01-03', 'secreto'))
    expect(h).not.toBe(await huella('203.0.113.78', NAVEGADOR, '2027-01-02', 'secreto'))
    expect(h).not.toBe(await huella(IP, NAVEGADOR, '2027-01-02', 'otro secreto'))
    expect(h).not.toContain('203')
  })
})

describe('nombre de quien juega', () => {
  it('queda en letras y cifras, y no deja pasar correos, enlaces ni teléfonos', () => {
    for (const [a, b] of [
      ['  Senglar  7 ', 'Senglar 7'],
      ['Estel·la', 'Estel·la'],
      ["L'Avi", "L'Avi"],
      ['Núria 🐗', 'Núria'],
      ['"Pep"&', 'Pep'],
      ['un nombre larguísimo', 'un nombre larg'],
    ])
      expect(nombre(a)).toBe(b)
    for (const x of ['a@b.cat', 'web.com', 'http://x', '600 123 456', '12345678Z', '<b>x</b>', '🐗', '', '   ', null, 7, 'a'.repeat(61)])
      expect(nombre(x)).toBe('')
    expect([...nombre('ñ'.repeat(40))]).toHaveLength(LARGO)
  })
  it('solo firma quien ha escrito su nombre y no se ha negado', () => {
    expect(firma({ name: 'Senglar', apodo: true })).toBe('Senglar')
    expect(firma({ name: 'Senglar', apodo: false })).toBe('')
    expect(firma({ name: 'Senglar' })).toBe('')
    expect(firma({ name: 'a@b.cat', apodo: true })).toBe('')
  })
  it('el servidor lo limpia otra vez, y sin nombre no apunta nada por persona', () => {
    expect(limpia(envio([], { n: ' Senglar ' }))!.n).toBe('Senglar')
    expect(limpia(envio([], { n: '<img src=x>' }))).not.toHaveProperty('n')
    expect(JSON.stringify(apunta(envio([['partida', 'nueva']]), { ms: T, pais: 'ES', huella: 'h' }))).not.toContain('est:j:')
  })
  it('caduca a los treinta días y no se cruza con el país, el aparato ni la huella', () => {
    const o = apunta(envio([['partida', 'nueva']], { n: 'Senglar', t: 45 }), { ms: T, pais: 'ES', huella: 'h1' }) as (string | number)[][]
    expect(DIAS_NOMBRE).toBe(30)
    expect(o.filter(x => JSON.stringify(x).includes('Senglar'))).toEqual([
      ['HSET', 'est:j:2027-01-02', 'u|Senglar', T / 1000],
      ['HINCRBY', 'est:j:2027-01-02', 's|Senglar', 45],
      ['HINCRBY', 'est:j:2027-01-02', 'v|Senglar', 1],
    ])
    expect(o).toContainEqual(['EXPIRE', 'est:j:2027-01-02', 30 * 86400])
    // un latido suelto, como el primero después de medianoche, también pone fecha de borrado
    expect(apunta(envio([], { n: 'Senglar', t: 45 }), { ms: T, pais: '', huella: 'h' })).toContainEqual([
      'EXPIRE',
      'est:j:2027-01-02',
      30 * 86400,
    ])
  })
  it('junta los días de cada nombre y el directo dice quién hay hoy', async () => {
    const { almacen } = falso(),
      juega = (n: string, ms: number, e: [string, string][] = [['partida', 'continuar']]) =>
        almacen(apunta(envio(e, { n, t: 60 }), { ms, pais: 'ES', huella: n }))
    await juega('Bolet', T - 40 * 864e5)
    await juega('Bolet', T - 864e5)
    await juega('Bolet', T)
    await juega('Bolet', T + 45_000, [])
    await juega('Nuvolet', T - 2 * 864e5)
    const bolet = { n: 'Bolet', v: 2, s: 180, d: 2, u: T / 1000 + 45 }
    expect((await lee(almacen, T + 60_000, 7)).jugadores).toEqual([bolet, { n: 'Nuvolet', v: 1, s: 60, d: 1, u: T / 1000 - 172_800 }])
    expect((await lee(almacen, T + 60_000, 90)).jugadores[0]).toEqual(bolet)
    expect((await lee(almacen, T + 60_000, 90)).dias).toHaveLength(90)
    expect((await directo(almacen, T + 60_000)).hoy).toEqual([{ ...bolet, v: 1, s: 120, d: 1 }])
  })
})

describe('servidor', () => {
  const { almacen, vistas } = falso(),
    pide = (cuerpo: unknown, cab: Record<string, string> = {}, metodo = 'POST') =>
      recogida.fetch(
        new Request('https://castellbell.vercel.app/api/e', {
          method: metodo,
          headers: {
            origin: 'https://castellbell.vercel.app',
            'x-forwarded-for': `${IP}, 10.0.0.1`,
            'user-agent': NAVEGADOR,
            'x-vercel-ip-country': 'ES',
            ...cab,
          },
          body: metodo === 'POST' ? (typeof cuerpo === 'string' ? cuerpo : JSON.stringify(cuerpo)) : undefined,
        }),
      ) as Promise<Response>,
    entra = (f: { fetch(r: Request): Promise<Response> }, ruta: string, quien?: string, ip = '198.51.100.9') =>
      f.fetch(
        new Request(`https://castellbell.vercel.app${ruta}`, {
          headers: { 'x-forwarded-for': ip, ...(quien ? { authorization: `Basic ${btoa(quien)}` } : {}) },
        }),
      )
  beforeEach(() => {
    Object.assign(env, {
      KV_REST_API_URL: 'https://almacen.example',
      KV_REST_API_TOKEN: 'llave',
      PANEL_USUARIO: 'autor',
      PANEL_CLAVE: 'una clave larga con ñ',
    })
    vi.stubGlobal('fetch', async (u: string, o: { body: string; headers: Record<string, string> }) => {
      expect(u).toBe('https://almacen.example/pipeline')
      expect(o.headers.Authorization).toBe('Bearer llave')
      return new Response(JSON.stringify((await almacen(JSON.parse(o.body))).map((result: unknown) => ({ result }))))
    })
  })
  afterEach(() => {
    for (const k of CLAVES) delete env[k]
    vi.unstubAllGlobals()
  })

  it('apunta un envío del juego y no guarda ni la dirección IP ni el navegador', async () => {
    const r = await pide(
      envio([
        ['visita', ''],
        ['dis', 'movil'],
        ['nav', 'chrome'],
        ['correo', 'alguien@ejemplo.org'],
      ]),
    )
    expect(r.status).toBe(204)
    expect(r.headers.get('access-control-allow-origin')).toBe('https://castellbell.vercel.app')
    const todo = JSON.stringify(vistas)
    expect(vistas.length).toBeGreaterThan(5)
    expect(todo).toContain('pais:ES')
    for (const no of [IP, '203.0', '10.0.0.1', 'Mozilla', 'Android', 'alguien', 'correo']) expect(todo).not.toContain(no)
    expect((await lee(almacen, Date.now(), 1)).dias[0].c).toMatchObject({ visita: 1, 'dis:movil': 1, 'nav:chrome': 1 })
  })
  it('solo acepta envíos de las dos direcciones del juego, bien formados y por POST', async () => {
    expect((await pide(envio([['visita', '']]), { origin: 'https://rvs78.github.io' })).status).toBe(204)
    expect((await pide(envio([['visita', '']]), { origin: 'https://otra.example' })).status).toBe(403)
    expect((await pide('esto no es JSON')).status).toBe(400)
    expect((await pide({ s: 'mal', d: 'pc', e: [] })).status).toBe(400)
    expect((await pide('x'.repeat(5000))).status).toBe(400)
    expect((await pide(null, {}, 'GET')).status).toBe(405)
    expect((await pide(null, {}, 'OPTIONS')).status).toBe(204)
    delete env.KV_REST_API_TOKEN
    const antes = vistas.length,
      r = await pide(envio([['visita', '']]))
    expect([r.status, r.headers.get('x-recuento'), vistas.length - antes]).toEqual([204, 'sin configurar', 0])
  })
  it('un fallo del almacén no rompe nada: el juego recibe un aviso y sigue', async () => {
    vi.stubGlobal('fetch', async () => new Response('caído', { status: 500 }))
    const calla = vi.spyOn(console, 'error').mockImplementation(() => {})
    expect((await pide(envio([['visita', '']]))).status).toBe(503)
    calla.mockRestore()
  })
  it('el panel y sus datos piden usuario y contraseña', async () => {
    for (const [f, ruta] of [
      [puerta, '/admin'],
      [datos, '/api/panel?dias=7'],
    ] as const) {
      const sin = await entra(f, ruta)
      expect(sin.status).toBe(401)
      expect(sin.headers.get('www-authenticate')).toMatch(/^Basic realm=/)
      expect((await entra(f, ruta, 'autor:otra')).status).toBe(401)
      expect((await entra(f, ruta, 'otro:una clave larga con ñ')).status).toBe(401)
      const con = await entra(f, ruta, new TextDecoder('latin1').decode(new TextEncoder().encode('autor:una clave larga con ñ')))
      expect(con.status).toBe(200)
      expect(con.headers.get('cache-control')).toBe('no-store')
      expect(con.headers.get('x-robots-tag')).toMatch(/noindex/)
    }
    const p = await (
      await entra(
        datos,
        '/api/panel?dias=7',
        'autor:' + new TextDecoder('latin1').decode(new TextEncoder().encode('una clave larga con ñ')),
      )
    ).json()
    expect(p.dias).toHaveLength(7)
    expect(
      (
        await (
          await entra(
            datos,
            '/api/panel?dias=5000',
            'autor:' + new TextDecoder('latin1').decode(new TextEncoder().encode('una clave larga con ñ')),
          )
        ).json()
      ).dias,
    ).toHaveLength(30)
  })
  it('sin credenciales puestas, el panel dice que falta configurarlo y no enseña nada', async () => {
    delete env.PANEL_CLAVE
    const r = await entra(puerta, '/admin', 'autor:')
    expect(r.status).toBe(503)
    expect(await r.text()).toMatch(/PANEL_USUARIO y PANEL_CLAVE/)
    expect(await paso(null, 'x')).toBe('sin-configurar')
  })
  it('frena a quien prueba contraseñas', async () => {
    const t = 1_800_000_000_000
    for (let i = 0; i < 8; i++) expect(await paso(`Basic ${btoa('autor:prueba' + i)}`, 'curioso', t + i)).toBe('fuera')
    expect(await paso(`Basic ${btoa('autor:prueba')}`, 'curioso', t + 10)).toBe('frenado')
    expect(await paso(`Basic ${btoa('autor:prueba')}`, 'otra persona', t + 10)).toBe('fuera')
    expect(await paso(`Basic ${btoa('autor:prueba')}`, 'curioso', t + 11 * 60_000)).toBe('fuera')
    expect(await paso('Basic %%%', 'raro', t)).toBe('fuera')
  })
  it('la página del panel no carga nada de fuera', () => {
    const h: string = pagina()
    expect(h).toContain('Panel de Castellbell City')
    expect(h.match(/https?:\/\/[^\s'"]+/g) ?? []).toEqual(['http://www.w3.org/2000/svg'])
    expect(h).not.toMatch(/<(link|img|iframe)\b|src=/)
    expect(pagina('<b>Datos de ejemplo</b>')).toContain('<p id="aviso">bDatos de ejemplo/b</p>')
  })
})

describe('aviso a quien juega', () => {
  it('«Sobre el juego» dice que se cuentan las visitas y cómo', () => {
    expect(sobre).toMatch(/cuenta las visitas/)
    // mientras se envíe el nombre, el juego no puede llamarse anónimo y ha de decir cuánto se guarda
    expect(sobre).not.toMatch(/anónim/)
    expect(sobre).toMatch(/Si escribes un nombre, el autor lo ve/)
    expect(sobre).toContain(`a los ${DIAS_NOMBRE} días`)
    expect(creador).toContain(`durante ${DIAS_NOMBRE} días`)
    expect(creador).toMatch(/aria-describedby="avisoNombre"/)
    expect(sobre).toMatch(/sin cookies/)
    expect(CREDITS.length).toBeGreaterThan(0)
  })
  it('el nombre del campo del día une el suceso y su valor', () => {
    expect(campo(['visita', ''])).toBe('visita')
    expect(campo(['dis', 'pc'])).toBe('dis:pc')
  })
})
