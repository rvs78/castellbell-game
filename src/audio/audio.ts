/** Todo el sonido se sintetiza con WebAudio; la radio reproduce los MP3 de public/music. */
export interface Track {
  file: string
  title: string
  artist?: string
}
export interface Station {
  id: string
  name: string
  tracks: Track[]
  fm?: string
}
type Fx =
  | 'disparo'
  | 'goma'
  | 'golpe'
  | 'jabali'
  | 'step'
  | 'splash'
  | 'horn'
  | 'door'
  | 'knock'
  | 'coin'
  | 'crash'
  | 'explosion'
  | 'bell'
  | 'firework'
  | 'click'
  | 'fail'
  | 'win'
  | 'glass'
  | 'ratchet'
  | 'boules'
  | 'reel'
  | 'whistle'
  | 'jump'
  | 'camera'
  | 'pip'
  | 'cambio'
  | 'alarma'
  | 'timbre'
  | 'pito'
  | 'rueda'
/** Régimen del motor (0–1) según la velocidad y el número de marchas. */
export const giro = (v: number, max: number, marchas: number) => {
  const s = Math.abs(v)
  if (s < 0.4) return 0.12
  let a = 0
  for (let i = 1; i <= marchas; i++) {
    const b = max * Math.pow(i / marchas, 1.35)
    if (s <= b || i === marchas) return Math.min(1, 0.28 + ((0.66 * (s - a)) / (b - a)) * (i > 1 ? 0.8 : 1) + (i > 1 ? 0.13 : 0))
    a = b
  }
  return 1
}
const SESIONES = {
  rumba: {
    bpm: 116,
    ch: [
      [220, 262, 330],
      [196, 247, 294],
      [175, 220, 262],
      [165, 208, 247],
    ],
    ras: [0, 3, 4, 6],
    bajo: [0, 4],
    caja: [2, 5, 6],
    bombo: [] as number[],
    mel: 3,
    dur: 0.16,
    onda: 'triangle' as OscillatorType,
    voz: 'square' as OscillatorType,
  },
  bauma: {
    bpm: 104,
    ch: [
      [262, 330, 392],
      [220, 262, 330],
      [175, 220, 262],
      [196, 247, 294],
    ],
    ras: [0, 2, 5, 7],
    bajo: [0, 3, 6],
    caja: [2, 6],
    bombo: [0, 4, 5],
    mel: 5,
    dur: 0.24,
    onda: 'triangle' as OscillatorType,
    voz: 'triangle' as OscillatorType,
  },
  llobregat: {
    bpm: 76,
    ch: [
      [147, 185, 220],
      [165, 196, 247],
      [131, 165, 196],
      [147, 175, 220],
    ],
    ras: [0, 4],
    bajo: [0, 5],
    caja: [4],
    bombo: [0],
    mel: 3,
    dur: 0.7,
    onda: 'sine' as OscillatorType,
    voz: 'sine' as OscillatorType,
  },
  /** Hilo musical de tiendas y oficinas: bossa suave. */
  ascensor: {
    bpm: 92,
    ch: [
      [262, 330, 494],
      [220, 262, 392],
      [294, 349, 440],
      [196, 294, 349],
    ],
    ras: [0, 3, 6],
    bajo: [0, 3, 4, 7],
    caja: [2, 5],
    bombo: [] as number[],
    mel: 3,
    dur: 0.42,
    onda: 'sine' as OscillatorType,
    voz: 'triangle' as OscillatorType,
  },
  /** Fondo de los bares: tranquilo, sin percusión marcada. */
  ambiente: {
    bpm: 84,
    ch: [
      [220, 277, 415],
      [185, 220, 330],
      [147, 220, 277],
      [165, 247, 294],
    ],
    ras: [1, 4, 6],
    bajo: [0, 4],
    caja: [4],
    bombo: [0],
    mel: 5,
    dur: 0.5,
    onda: 'triangle' as OscillatorType,
    voz: 'sine' as OscillatorType,
  },
  /** Musiquilla de recreativa: ondas cuadradas y notas cortas. */
  recreativa: {
    bpm: 138,
    ch: [
      [262, 330, 392],
      [220, 262, 330],
      [294, 349, 440],
      [196, 247, 392],
    ],
    ras: [2, 6],
    bajo: [0, 2, 4, 6],
    caja: [4],
    bombo: [0],
    mel: 1,
    dur: 0.09,
    onda: 'square' as OscillatorType,
    voz: 'square' as OscillatorType,
  },
  festa: {
    bpm: 128,
    ch: [
      [220, 262, 330],
      [175, 220, 262],
      [262, 330, 392],
      [196, 247, 294],
    ],
    ras: [1, 3, 5, 7],
    bajo: [1, 3, 5, 7],
    caja: [2, 6],
    bombo: [0, 2, 4, 6],
    mel: 1,
    dur: 0.1,
    onda: 'sawtooth' as OscillatorType,
    voz: 'square' as OscillatorType,
  },
}
export type Estilo = keyof typeof SESIONES
export class Audio {
  ctx: AudioContext | null = null
  fx!: GainNode
  music!: GainNode
  voz!: GainNode
  volume: { music: number; fx: number; voz?: number } = { music: 0.6, fx: 0.8 }
  stations: Station[] = [{ id: 'rumba', name: 'Rumba en viu', tracks: [], fm: '88.4' }]
  station = -1
  now: Track | null = null
  private noise!: AudioBuffer
  private eng: { o: OscillatorNode; p: OscillatorNode; g: GainNode; f: BiquadFilterNode } | null = null
  private loops = new Map<string, GainNode>()
  private el: HTMLAudioElement | null = null
  private synth = 0
  private si: { o: OscillatorNode; g: GainNode } | null = null
  onTrack: (s: string, t: string) => void = () => {}
  /** La lista de emisoras se pide ya, para que la radio esté lista al empezar. */
  constructor() {
    fetch(`${import.meta.env.BASE_URL}music/playlist.json`)
      .then(r => r.json())
      .then(j => {
        this.stations = [
          this.stations[0],
          ...(j.stations as Station[]).map((s, i) => ({ fm: ['91.2', '97.9', '104.6', '106.3'][i % 4], ...s })),
        ]
      })
      .catch(() => {})
  }
  /** Debe llamarse desde un gesto del usuario. */
  start() {
    if (this.ctx) {
      void this.ctx.resume()
      return
    }
    const c = (this.ctx = new AudioContext()),
      comp = c.createDynamicsCompressor()
    comp.connect(c.destination)
    this.fx = c.createGain()
    this.music = c.createGain()
    this.voz = c.createGain()
    this.voz.connect(comp)
    this.fx.connect(comp)
    this.music.connect(comp)
    this.noise = c.createBuffer(1, c.sampleRate * 2, c.sampleRate)
    const d = this.noise.getChannelData(0)
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
    this.setVolume(this.volume)
    this.loop('wind', 380, 0.5, 0.02)
    this.loop('river', 900, 0.6, 0)
    this.loop('crowd', 520, 1.6, 0)
    this.loop('skid', 1900, 3, 0)
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        void c.suspend()
        this.el?.pause()
      } else {
        void c.resume()
        void this.el?.play().catch(() => {})
      }
    })
  }
  setVolume(v: { music: number; fx: number; voz?: number }) {
    this.volume = v
    if (!this.ctx) return
    this.fx.gain.value = v.fx
    this.voz.gain.value = v.voz ?? 1
    this.musica()
  }
  /** Mientras alguien habla, la música baja. */
  private musica() {
    const m = this.volume.music * (this.habla ? 0.3 : 1)
    this.music.gain.value = m
    if (this.el) this.el.volume = m
  }
  private habla: AudioBufferSourceNode | null = null
  private turno = 0
  private frases = new Map<string, Promise<AudioBuffer>>()
  /** Reproduce una grabación de public/voces. Quien habla después calla a quien hablaba. */
  async di(k: string) {
    this.calla()
    const c = this.ctx,
      n = this.turno
    if (!c || this.volume.voz === 0) return
    let q = this.frases.get(k)
    if (!q) {
      q = fetch(`${import.meta.env.BASE_URL}voces/${k}.mp3`).then(async r => {
        if (!r.ok) throw new Error(`${r.status}`)
        return c.decodeAudioData(await r.arrayBuffer())
      })
      this.frases.set(k, q)
      if (this.frases.size > 20) this.frases.delete(this.frases.keys().next().value!)
    }
    try {
      const b = await q
      if (n !== this.turno) return
      const s = (this.habla = c.createBufferSource())
      s.buffer = b
      s.connect(this.voz)
      s.onended = () => {
        if (this.habla === s) this.calla()
      }
      s.start()
      this.musica()
    } catch {
      // sin conexión se lee igual
      this.frases.delete(k)
    }
  }
  calla() {
    this.turno++
    const s = this.habla
    this.habla = null
    if (!s) return
    s.stop()
    this.musica()
  }
  private loop(id: string, freq: number, q: number, vol: number) {
    const c = this.ctx!,
      s = c.createBufferSource(),
      f = c.createBiquadFilter(),
      g = c.createGain()
    s.buffer = this.noise
    s.loop = true
    f.type = 'bandpass'
    f.frequency.value = freq
    f.Q.value = q
    g.gain.value = vol
    s.connect(f).connect(g).connect(this.fx)
    s.start()
    this.loops.set(id, g)
  }
  level(id: 'wind' | 'river' | 'crowd' | 'skid', v: number) {
    const g = this.loops.get(id)
    if (g && this.ctx) g.gain.setTargetAtTime(v, this.ctx.currentTime, 0.2)
  }
  private tone(f: number, t: number, d: number, type: OscillatorType = 'sine', v = 0.2, to = f, out: AudioNode = this.fx) {
    const c = this.ctx!,
      o = c.createOscillator(),
      g = c.createGain(),
      s = c.currentTime + t
    o.type = type
    o.frequency.setValueAtTime(f, s)
    if (to !== f) o.frequency.exponentialRampToValueAtTime(to, s + d)
    g.gain.setValueAtTime(0, s)
    g.gain.linearRampToValueAtTime(v, s + 0.008)
    g.gain.exponentialRampToValueAtTime(0.0008, s + d)
    o.connect(g).connect(out)
    o.start(s)
    o.stop(s + d + 0.02)
  }
  private hiss(f: number, t: number, d: number, v: number, q = 1, type: BiquadFilterType = 'bandpass', to = f, out: AudioNode = this.fx) {
    const c = this.ctx!,
      s = c.createBufferSource(),
      b = c.createBiquadFilter(),
      g = c.createGain(),
      w = c.currentTime + t
    s.buffer = this.noise
    b.type = type
    b.Q.value = q
    b.frequency.setValueAtTime(f, w)
    if (to !== f) b.frequency.exponentialRampToValueAtTime(to, w + d)
    g.gain.setValueAtTime(v, w)
    g.gain.exponentialRampToValueAtTime(0.0008, w + d)
    s.connect(b).connect(g).connect(out)
    s.start(w, Math.random())
    s.stop(w + d + 0.02)
  }
  play(k: Fx, v = 1) {
    if (!this.ctx) return
    const T = this.tone.bind(this),
      H = this.hiss.bind(this)
    switch (k) {
      case 'step':
        H(650 + Math.random() * 500, 0, 0.07, 0.09 * v, 1.4)
        break
      case 'jump':
        H(500, 0, 0.16, 0.12, 1, 'bandpass', 1100)
        break
      case 'splash':
        H(1400, 0, 0.6, 0.5 * v, 0.6, 'bandpass', 350)
        H(3600, 0.05, 0.35, 0.2 * v)
        break
      case 'horn':
        T(392, 0, 0.38, 'square', 0.09)
        T(494, 0, 0.38, 'square', 0.09)
        break
      case 'door':
        H(240, 0, 0.16, 0.6, 1.2)
        T(95, 0, 0.14, 'sine', 0.4, 50)
        break
      case 'knock':
        for (let i = 0; i < 3; i++) {
          T(210, i * 0.17, 0.08, 'triangle', 0.5, 120)
          H(900, i * 0.17, 0.03, 0.25)
        }
        break
      case 'coin':
        T(1319, 0, 0.09, 'square', 0.07)
        T(1760, 0.08, 0.28, 'square', 0.07)
        break
      case 'crash':
        H(900, 0, 0.4, 0.7 * v, 0.5, 'lowpass', 160)
        T(120, 0, 0.25, 'sawtooth', 0.25 * v, 40)
        H(4200, 0.03, 0.3, 0.14 * v)
        break
      case 'explosion':
        H(2600, 0, 0.09, 1 * v, 0.3, 'lowpass', 400)
        H(620, 0.01, 1.3, 1.1 * v, 0.5, 'lowpass', 55)
        T(74, 0, 0.7, 'sine', 0.9 * v, 24)
        H(240, 0.25, 2.2, 0.35 * v, 0.4, 'lowpass', 60)
        for (let i = 0; i < 6; i++) H(3400, 0.35 + Math.random() * 0.9, 0.05, 0.07 * v, 2)
        break
      case 'bell':
        for (const [m, a] of [
          [1, 0.22],
          [2.01, 0.12],
          [2.99, 0.07],
          [4.2, 0.04],
        ])
          T(311 * m, 0, 3.2 / Math.sqrt(m), 'sine', a * v)
        break
      case 'firework':
        T(500, 0, 0.7, 'sine', 0.05 * v, 1900)
        H(300, 0.75, 1.1, 0.8 * v, 0.5, 'lowpass', 70)
        for (let i = 0; i < 9; i++) H(4500, 1 + Math.random() * 0.8, 0.05, 0.16 * v, 3)
        break
      case 'click':
        T(880, 0, 0.05, 'triangle', 0.08)
        break
      case 'fail':
        T(330, 0, 0.2, 'triangle', 0.2, 247)
        T(247, 0.2, 0.4, 'triangle', 0.2, 165)
        break
      case 'win':
        ;[523, 659, 784, 1047].forEach((f, i) => T(f, i * 0.09, 0.32, 'triangle', 0.16))
        break
      case 'disparo':
        H(1500, 0, 0.16, 0.9 * v, 0.4, 'lowpass', 220)
        H(3800, 0, 0.05, 0.5 * v)
        T(95, 0, 0.16, 'sine', 0.5 * v, 38)
        H(500, 0.1, 0.5, 0.16 * v, 0.4, 'lowpass', 120)
        break
      case 'goma':
        T(420, 0, 0.09, 'triangle', 0.18, 170)
        H(2400, 0.02, 0.06, 0.1)
        break
      case 'golpe':
        H(700, 0, 0.1, 0.6 * v, 0.6, 'lowpass', 180)
        T(150, 0, 0.1, 'sine', 0.3 * v, 60)
        break
      case 'jabali':
        for (const q of [0, 0.16, 0.36]) {
          T(105 + q * 60, q, 0.13, 'sawtooth', 0.2 * v, 62)
          H(420, q, 0.12, 0.28 * v, 2, 'bandpass')
        }
        break
      case 'glass':
        T(2600, 0, 0.3, 'sine', 0.1)
        T(3900, 0.01, 0.22, 'sine', 0.06)
        break
      case 'ratchet':
        for (let i = 0; i < 12; i++) H(2600, i * 0.055, 0.025, 0.3, 4)
        break
      case 'boules':
        T(1500, 0, 0.09, 'sine', 0.25 * v, 900)
        H(2500, 0, 0.05, 0.3 * v)
        break
      case 'reel':
        for (let i = 0; i < 10; i++) T(700 + (i % 3) * 120, i * 0.06, 0.04, 'square', 0.04)
        break
      case 'whistle':
        T(2300, 0, 0.5, 'sine', 0.14, 2400)
        T(2350, 0, 0.5, 'square', 0.03)
        break
      case 'timbre':
        for (const t of [0, 0.16]) {
          T(2350, t, 0.5, 'sine', 0.11)
          T(3520, t, 0.35, 'sine', 0.05)
        }
        break
      case 'pito':
        T(620, 0, 0.3, 'square', 0.07)
        T(655, 0, 0.3, 'square', 0.05)
        break
      case 'rueda':
        H(4200, 0, 0.014, 0.07 * v, 5)
        break
      case 'pip':
        T(1050, 0, 0.16, 'sine', 0.05 * v)
        break
      case 'alarma':
        for (let i = 0; i < 8; i++) T(i % 2 ? 980 : 1320, i * 0.17, 0.16, 'square', 0.08 * v)
        break
      case 'cambio':
        H(1500, 0, 0.03, 0.2, 3)
        T(180, 0.02, 0.05, 'triangle', 0.2, 110)
        break
      case 'camera':
        H(3200, 0, 0.04, 0.3)
        H(2100, 0.08, 0.05, 0.3)
        break
    }
  }
  engine(
    on: boolean,
    speed = 0,
    gas = 0,
    m: { base: number; tono: number; grano: number; marchas: number; vol?: number } = { base: 42, tono: 62, grano: 1, marchas: 5 },
    max = 45,
  ) {
    const c = this.ctx
    if (!c) return
    if (!on) {
      if (this.eng) {
        const { o, p, g } = this.eng
        g.gain.setTargetAtTime(0, c.currentTime, 0.08)
        o.stop(c.currentTime + 0.5)
        p.stop(c.currentTime + 0.5)
        this.eng = null
      }
      return
    }
    if (!this.eng) {
      const o = c.createOscillator(),
        p = c.createOscillator(),
        f = c.createBiquadFilter(),
        g = c.createGain()
      o.type = 'sawtooth'
      p.type = 'square'
      f.type = 'lowpass'
      g.gain.value = 0
      o.connect(f)
      p.connect(f)
      f.connect(g).connect(this.fx)
      o.start()
      p.start()
      this.eng = { o, p, g, f }
    }
    const k = giro(speed, max, m.marchas),
      r = m.base * (0.8 + k * 0.5) + k * m.tono + Math.abs(gas) * 6,
      t = c.currentTime
    this.eng.o.frequency.setTargetAtTime(r, t, 0.07)
    this.eng.p.frequency.setTargetAtTime(r / 2, t, 0.07)
    this.eng.f.frequency.setTargetAtTime((220 + k * m.tono * 9 + Math.abs(gas) * 380) / m.grano, t, 0.1)
    this.eng.g.gain.setTargetAtTime(
      (0.05 + Math.abs(gas) * 0.05) * m.grano * (m.vol ?? 1) * (m.vol ? Math.min(1, Math.abs(speed)) : 1),
      t,
      0.1,
    )
  }
  siren(v: number) {
    const c = this.ctx
    if (!c) return
    if (v <= 0) {
      if (this.si) {
        this.si.g.gain.setTargetAtTime(0, c.currentTime, 0.1)
        this.si.o.stop(c.currentTime + 0.5)
        this.si = null
      }
      return
    }
    if (!this.si) {
      const o = c.createOscillator(),
        g = c.createGain()
      o.type = 'triangle'
      g.gain.value = 0
      o.connect(g).connect(this.fx)
      o.start()
      this.si = { o, g }
    }
    this.si.o.frequency.setTargetAtTime(Math.floor(performance.now() / 480) % 2 ? 620 : 830, c.currentTime, 0.015)
    this.si.g.gain.setTargetAtTime(v * 0.09, c.currentTime, 0.1)
  }
  /** Sesión que suena en directo si la emisora elegida todavía no tiene canciones. */
  get sesion(): Estilo | null {
    const s = this.stations[this.station]
    return s && !s.tracks.length ? (s.id in SESIONES ? (s.id as Estilo) : 'rumba') : null
  }
  /** Música sencilla generada en directo: la fiesta, los bares y las emisoras sin MP3. */
  band(v: number, estilo: Estilo = 'rumba') {
    const c = this.ctx
    if (!c || v <= 0.01) return
    const E = SESIONES[estilo],
      now = c.currentTime,
      beat = 60 / E.bpm / 2
    if (this.synth < now) this.synth = now + 0.05
    while (this.synth < now + 0.25) {
      const n = Math.round(this.synth / beat),
        b = n >> 3,
        q = E.ch[b % 4],
        t = this.synth - now,
        s = n % 8
      if (E.ras.includes(s)) q.forEach((f, i) => this.tone(f * 2, t + i * 0.008, E.dur, E.onda, 0.05 * v, f * 2, this.music))
      if (E.bajo.includes(s)) this.tone(q[0] / 2, t, 0.26, 'sine', 0.2 * v, q[0] / 2, this.music)
      if (E.caja.includes(s)) this.hiss(1900, t, 0.05, 0.16 * v, 2, 'bandpass', 1900, this.music)
      if (E.bombo.includes(s)) this.tone(120, t, 0.16, 'sine', 0.3 * v, 45, this.music)
      if (n % E.mel === 0 && b % 2) this.tone(q[(n * 7) % 3] * 4, t, 0.2 * E.dur * 6, E.voz, 0.018 * v, q[(n * 7) % 3] * 4, this.music)
      this.synth += beat
    }
  }
  /** Reloj de la música en segundos y duración de una corchea; `null` si el sonido aún no está en marcha. */
  compas(estilo: Estilo) {
    const c = this.ctx
    return { ahora: c?.state === 'running' ? c.currentTime - (c.outputLatency || 0) : null, corchea: 60 / SESIONES[estilo].bpm / 2 }
  }
  /** Cambia de emisora; -1 la apaga. */
  tune(i: number) {
    this.el?.pause()
    this.el = null
    this.now = null
    this.station = i >= this.stations.length ? -1 : i
    const s = this.stations[this.station]
    if (s?.tracks.length) this.next()
    else this.onTrack(s?.name ?? 'Radio apagada', '')
  }
  next() {
    const s = this.stations[this.station]
    if (!s) return
    const l = s.tracks.filter(t => t !== this.now),
      t = (l.length ? l : s.tracks)[Math.floor(Math.random() * (l.length || 1))]
    this.now = t
    this.el?.pause()
    const e = (this.el = new globalThis.Audio(`${import.meta.env.BASE_URL}music/${encodeURIComponent(t.file)}`))
    e.volume = this.volume.music * (this.habla ? 0.3 : 1)
    e.onended = () => this.next()
    void e.play().catch(() => this.onTrack(s.name, 'No se pudo reproducir'))
    this.onTrack(s.name, t.artist ? `${t.title}, ${t.artist}` : t.title)
  }
  stopRadio() {
    this.el?.pause()
    this.el = null
    this.station = -1
  }
}
