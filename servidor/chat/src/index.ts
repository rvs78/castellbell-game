/** Chat del juego: una sola sala en un Durable Object con WebSocket en hibernación. No guarda mensajes; solo denuncias, durante siete días. */
import { DurableObject } from 'cloudflare:workers'
import { AFORO, AVISOS, DIAS, ESPERA, FALLOS, SILENCIO, apodoValido, igual, revisa, type Motivo } from './reglas'
import { PALABRAS } from './palabras'

interface Env {
  SALA: DurableObjectNamespace<Sala>
  CONEXIONES: RateLimit
  ORIGENES: string
  /** Clave para leer las denuncias: `wrangler secret put CLAVE`. */ CLAVE?: string
}
/** Lo que acompaña a cada conexión. Vive lo que dura la conexión y no incluye la IP. */
interface Quien {
  id: string
  apodo: string
  ultimo: number
  texto: string
  fallos: number
  acusan: string[]
  calla: number
}
const nuevo = (): Quien => ({ id: crypto.randomUUID().slice(0, 8), apodo: '', ultimo: 0, texto: '', fallos: 0, acusan: [], calla: 0 })

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const u = new URL(req.url),
      sala = env.SALA.get(env.SALA.idFromName('castellbell'))
    if (u.pathname === '/denuncias') {
      if (!env.CLAVE || req.headers.get('authorization') !== `Bearer ${env.CLAVE}`) return new Response('No existe', { status: 404 })
      return Response.json(await sala.denuncias())
    }
    if (u.pathname !== '/sala') return new Response('Chat de Castellbell', { status: u.pathname === '/' ? 200 : 404 })
    if (req.headers.get('upgrade')?.toLowerCase() !== 'websocket') return new Response('Se esperaba un WebSocket', { status: 426 })
    if (!env.ORIGENES.split(',').includes(req.headers.get('origin') ?? '')) return new Response('Origen no permitido', { status: 403 })
    if (!(await env.CONEXIONES.limit({ key: req.headers.get('cf-connecting-ip') ?? 'local' })).success)
      return new Response('Demasiadas conexiones', { status: 429 })
    return sala.fetch(req)
  },
} satisfies ExportedHandler<Env>

export class Sala extends DurableObject<Env> {
  /** Últimos mensajes, solo en memoria: sirven para comprobar una denuncia y se pierden al dormir. */
  private recientes: { id: string; de: string; apodo: string; texto: string }[] = []
  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env)
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'))
    ctx.storage.sql.exec(
      'CREATE TABLE IF NOT EXISTS denuncias (mensaje TEXT PRIMARY KEY, apodo TEXT, texto TEXT, veces INTEGER, cuando INTEGER)',
    )
  }
  async fetch(): Promise<Response> {
    if (this.ctx.getWebSockets().length >= AFORO) return new Response('Sala llena', { status: 503 })
    const [cliente, servidor] = Object.values(new WebSocketPair())
    this.ctx.acceptWebSocket(servidor)
    servidor.serializeAttachment(nuevo())
    return new Response(null, { status: 101, webSocket: cliente })
  }
  private gente() {
    return this.ctx
      .getWebSockets()
      .map(w => ({ w, q: w.deserializeAttachment() as Quien }))
      .filter(x => x.q?.apodo && x.w.readyState === 1)
  }
  private todos(m: object, menos?: WebSocket) {
    const s = JSON.stringify(m)
    for (const { w } of this.gente())
      if (w !== menos)
        try {
          w.send(s)
        } catch {
          /* se está cerrando */
        }
  }
  private lista() {
    return this.gente().map(({ q }) => ({ id: q.id, apodo: q.apodo }))
  }
  async webSocketMessage(ws: WebSocket, dato: string | ArrayBuffer) {
    const q = ws.deserializeAttachment() as Quien,
      no = (motivo: Motivo) => {
        q.fallos++
        ws.serializeAttachment(q)
        ws.send(JSON.stringify({ t: 'no', motivo }))
        if (q.fallos >= FALLOS) ws.close(4008, 'Demasiados intentos')
      }
    if (typeof dato !== 'string' || dato.length > 1200) {
      ws.close(1009, 'Mensaje no admitido')
      return
    }
    let m: { t?: string; apodo?: unknown; texto?: unknown; id?: unknown }
    try {
      m = JSON.parse(dato)
      if (!m || typeof m !== 'object') throw 0
    } catch {
      ws.close(1007, 'Formato no válido')
      return
    }
    if (m.t === 'hola') {
      if (q.apodo) return
      const a = apodoValido(m.apodo, PALABRAS)
      if (!a) return no('apodo')
      if (this.gente().some(x => igual(x.q.apodo, a))) return no('ocupado')
      q.apodo = a
      q.fallos = 0
      ws.serializeAttachment(q)
      ws.send(JSON.stringify({ t: 'dentro', yo: q.id, gente: this.lista() }))
      this.todos({ t: 'entra', id: q.id, apodo: a }, ws)
      return
    }
    if (!q.apodo) {
      ws.close(4001, 'Falta el apodo')
      return
    }
    if (m.t === 'di') {
      const ahora = Date.now()
      if (q.calla > ahora) return no('silencio')
      if (ahora - q.ultimo < ESPERA) return no('rapido')
      const r = revisa(m.texto, PALABRAS)
      if ('motivo' in r) return no(r.motivo)
      if (r.texto === q.texto && ahora - q.ultimo < 60000) return no('repetido')
      q.ultimo = ahora
      q.texto = r.texto
      q.fallos = 0
      ws.serializeAttachment(q)
      const id = crypto.randomUUID().slice(0, 12)
      this.recientes = [...this.recientes.slice(-59), { id, de: q.id, apodo: q.apodo, texto: r.texto }]
      this.todos({ t: 'di', id, de: q.id, apodo: q.apodo, texto: r.texto })
      return
    }
    if (m.t === 'denuncia') {
      const r = this.recientes.find(x => x.id === m.id)
      if (!r || r.de === q.id) {
        ws.send(JSON.stringify({ t: 'denunciado', ok: false }))
        return
      }
      const x = this.gente().find(g => g.q.id === r.de)
      if (x?.q.acusan.includes(q.id)) {
        ws.send(JSON.stringify({ t: 'denunciado', ok: true }))
        return
      }
      this.ctx.storage.sql.exec(
        'INSERT INTO denuncias VALUES (?, ?, ?, 1, ?) ON CONFLICT(mensaje) DO UPDATE SET veces = veces + 1',
        r.id,
        r.apodo,
        r.texto,
        Date.now(),
      )
      if (!(await this.ctx.storage.getAlarm())) await this.ctx.storage.setAlarm(Date.now() + DIAS * 864e5)
      if (x) {
        x.q.acusan = [...x.q.acusan, q.id].slice(-20)
        if (x.q.acusan.length % AVISOS === 0) {
          x.q.calla = Date.now() + SILENCIO
          x.w.send(JSON.stringify({ t: 'no', motivo: 'silencio' }))
        }
        x.w.serializeAttachment(x.q)
      }
      ws.send(JSON.stringify({ t: 'denunciado', ok: true }))
    }
  }
  async webSocketClose(ws: WebSocket) {
    this.sale(ws)
  }
  async webSocketError(ws: WebSocket) {
    this.sale(ws)
  }
  private sale(ws: WebSocket) {
    const q = ws.deserializeAttachment() as Quien | null
    if (q?.apodo) {
      this.todos({ t: 'sale', id: q.id, apodo: q.apodo }, ws)
      ws.serializeAttachment({ ...q, apodo: '' })
    }
    try {
      ws.close()
    } catch {
      /* ya cerrado */
    }
  }
  /** Borra las denuncias caducadas y se vuelve a citar si queda alguna. */
  async alarm() {
    this.ctx.storage.sql.exec('DELETE FROM denuncias WHERE cuando <= ?', Date.now() - DIAS * 864e5)
    const [f] = this.ctx.storage.sql.exec<{ c: number | null }>('SELECT MIN(cuando) AS c FROM denuncias').toArray()
    if (f?.c) await this.ctx.storage.setAlarm(f.c + DIAS * 864e5)
  }
  denuncias() {
    return this.ctx.storage.sql.exec('SELECT mensaje, apodo, texto, veces, cuando FROM denuncias ORDER BY cuando DESC LIMIT 200').toArray()
  }
}
