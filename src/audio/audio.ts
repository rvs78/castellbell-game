/** Todo el sonido se sintetiza con WebAudio; la radio reproduce los MP3 de public/music. */
export interface Track { file: string; title: string; artist?: string }
export interface Station { id: string; name: string; tracks: Track[] }
type Fx = 'step' | 'splash' | 'horn' | 'door' | 'knock' | 'coin' | 'crash' | 'bell' | 'firework' | 'click' | 'fail' | 'win' | 'glass' | 'ratchet' | 'boules' | 'reel' | 'whistle' | 'jump' | 'camera'
export class Audio {
  ctx: AudioContext | null = null; fx!: GainNode; music!: GainNode; volume = { music: .6, fx: .8 }; stations: Station[] = []; station = -1; now: Track | null = null
  private noise!: AudioBuffer; private eng: { o: OscillatorNode; p: OscillatorNode; g: GainNode; f: BiquadFilterNode } | null = null; private loops = new Map<string, GainNode>(); private el: HTMLAudioElement | null = null; private synth = 0; private si: { o: OscillatorNode; g: GainNode } | null = null
  onTrack: (s: string, t: string) => void = () => {}
  /** Debe llamarse desde un gesto del usuario. */
  start() {
    if (this.ctx) { void this.ctx.resume(); return }
    const c = this.ctx = new AudioContext(), comp = c.createDynamicsCompressor(); comp.connect(c.destination)
    this.fx = c.createGain(); this.music = c.createGain(); this.fx.connect(comp); this.music.connect(comp)
    this.noise = c.createBuffer(1, c.sampleRate * 2, c.sampleRate); const d = this.noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
    this.setVolume(this.volume); this.loop('wind', 380, .5, .02); this.loop('river', 900, .6, 0); this.loop('crowd', 520, 1.6, 0); this.loop('skid', 1900, 3, 0)
    document.addEventListener('visibilitychange', () => { if (document.hidden) { void c.suspend(); this.el?.pause() } else { void c.resume(); void this.el?.play().catch(() => {}) } })
    fetch(`${import.meta.env.BASE_URL}music/playlist.json`).then(r => r.json()).then(j => { this.stations = (j.stations as Station[]).filter(s => s.tracks.length) }).catch(() => {})
  }
  setVolume(v: { music: number; fx: number }) { this.volume = v; if (!this.ctx) return; this.fx.gain.value = v.fx; this.music.gain.value = v.music; if (this.el) this.el.volume = v.music }
  private loop(id: string, freq: number, q: number, vol: number) { const c = this.ctx!, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.noise; s.loop = true; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q; g.gain.value = vol; s.connect(f).connect(g).connect(this.fx); s.start(); this.loops.set(id, g) }
  level(id: 'wind' | 'river' | 'crowd' | 'skid', v: number) { const g = this.loops.get(id); if (g && this.ctx) g.gain.setTargetAtTime(v, this.ctx.currentTime, .2) }
  private tone(f: number, t: number, d: number, type: OscillatorType = 'sine', v = .2, to = f, out: AudioNode = this.fx) { const c = this.ctx!, o = c.createOscillator(), g = c.createGain(), s = c.currentTime + t; o.type = type; o.frequency.setValueAtTime(f, s); if (to !== f) o.frequency.exponentialRampToValueAtTime(to, s + d); g.gain.setValueAtTime(0, s); g.gain.linearRampToValueAtTime(v, s + .008); g.gain.exponentialRampToValueAtTime(.0008, s + d); o.connect(g).connect(out); o.start(s); o.stop(s + d + .02) }
  private hiss(f: number, t: number, d: number, v: number, q = 1, type: BiquadFilterType = 'bandpass', to = f, out: AudioNode = this.fx) { const c = this.ctx!, s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(), w = c.currentTime + t; s.buffer = this.noise; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, w); if (to !== f) b.frequency.exponentialRampToValueAtTime(to, w + d); g.gain.setValueAtTime(v, w); g.gain.exponentialRampToValueAtTime(.0008, w + d); s.connect(b).connect(g).connect(out); s.start(w, Math.random()); s.stop(w + d + .02) }
  play(k: Fx, v = 1) {
    if (!this.ctx) return; const T = this.tone.bind(this), H = this.hiss.bind(this)
    switch (k) {
      case 'step': H(650 + Math.random() * 500, 0, .07, .09 * v, 1.4); break
      case 'jump': H(500, 0, .16, .12, 1, 'bandpass', 1100); break
      case 'splash': H(1400, 0, .6, .5 * v, .6, 'bandpass', 350); H(3600, .05, .35, .2 * v); break
      case 'horn': T(392, 0, .38, 'square', .09); T(494, 0, .38, 'square', .09); break
      case 'door': H(240, 0, .16, .6, 1.2); T(95, 0, .14, 'sine', .4, 50); break
      case 'knock': for (let i = 0; i < 3; i++) { T(210, i * .17, .08, 'triangle', .5, 120); H(900, i * .17, .03, .25) } break
      case 'coin': T(1319, 0, .09, 'square', .07); T(1760, .08, .28, 'square', .07); break
      case 'crash': H(900, 0, .4, .7 * v, .5, 'lowpass', 160); T(120, 0, .25, 'sawtooth', .25 * v, 40); H(4200, .03, .3, .14 * v); break
      case 'bell': for (const [m, a] of [[1, .22], [2.01, .12], [2.99, .07], [4.2, .04]]) T(311 * m, 0, 3.2 / Math.sqrt(m), 'sine', a * v); break
      case 'firework': T(500, 0, .7, 'sine', .05 * v, 1900); H(300, .75, 1.1, .8 * v, .5, 'lowpass', 70); for (let i = 0; i < 9; i++) H(4500, 1 + Math.random() * .8, .05, .16 * v, 3); break
      case 'click': T(880, 0, .05, 'triangle', .08); break
      case 'fail': T(330, 0, .2, 'triangle', .2, 247); T(247, .2, .4, 'triangle', .2, 165); break
      case 'win': [523, 659, 784, 1047].forEach((f, i) => T(f, i * .09, .32, 'triangle', .16)); break
      case 'glass': T(2600, 0, .3, 'sine', .1); T(3900, .01, .22, 'sine', .06); break
      case 'ratchet': for (let i = 0; i < 12; i++) H(2600, i * .055, .025, .3, 4); break
      case 'boules': T(1500, 0, .09, 'sine', .25 * v, 900); H(2500, 0, .05, .3 * v); break
      case 'reel': for (let i = 0; i < 10; i++) T(700 + (i % 3) * 120, i * .06, .04, 'square', .04); break
      case 'whistle': T(2300, 0, .5, 'sine', .14, 2400); T(2350, 0, .5, 'square', .03); break
      case 'camera': H(3200, 0, .04, .3); H(2100, .08, .05, .3); break
    }
  }
  engine(on: boolean, speed = 0, gas = 0, van = false) {
    const c = this.ctx; if (!c) return
    if (!on) { if (this.eng) { const { o, p, g } = this.eng; g.gain.setTargetAtTime(0, c.currentTime, .08); o.stop(c.currentTime + .5); p.stop(c.currentTime + .5); this.eng = null } return }
    if (!this.eng) { const o = c.createOscillator(), p = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain(); o.type = 'sawtooth'; p.type = 'square'; f.type = 'lowpass'; g.gain.value = 0; o.connect(f); p.connect(f); f.connect(g).connect(this.fx); o.start(); p.start(); this.eng = { o, p, g, f } }
    const s = Math.abs(speed), n = s < .5 ? 0 : (s % 9) / 9, r = (van ? 34 : 42) + Math.min(4, s / 9 | 0) * 7 + n * 46 + Math.abs(gas) * 8, t = c.currentTime
    this.eng.o.frequency.setTargetAtTime(r, t, .07); this.eng.p.frequency.setTargetAtTime(r / 2, t, .07); this.eng.f.frequency.setTargetAtTime(240 + s * 22 + Math.abs(gas) * 380, t, .1); this.eng.g.gain.setTargetAtTime(.055 + Math.abs(gas) * .05, t, .1)
  }
  siren(v: number) {
    const c = this.ctx; if (!c) return
    if (v <= 0) { if (this.si) { this.si.g.gain.setTargetAtTime(0, c.currentTime, .1); this.si.o.stop(c.currentTime + .5); this.si = null } return }
    if (!this.si) { const o = c.createOscillator(), g = c.createGain(); o.type = 'triangle'; g.gain.value = 0; o.connect(g).connect(this.fx); o.start(); this.si = { o, g } }
    this.si.o.frequency.setTargetAtTime(Math.floor(performance.now() / 480) % 2 ? 620 : 830, c.currentTime, .015); this.si.g.gain.setTargetAtTime(v * .09, c.currentTime, .1)
  }
  /** Rumba sencilla generada en directo para la fiesta y los bares sin MP3. */
  band(v: number) {
    const c = this.ctx; if (!c || v <= .01) return; const now = c.currentTime, beat = 60 / 116 / 2; if (this.synth < now) this.synth = now + .05
    const ch = [[220, 262, 330], [196, 247, 294], [175, 220, 262], [165, 208, 247]]
    while (this.synth < now + .25) {
      const n = Math.round(this.synth / beat), q = ch[(n >> 3) % 4], t = this.synth - now, s = n % 8
      if ([0, 3, 4, 6].includes(s)) q.forEach((f, i) => this.tone(f * 2, t + i * .008, .16, 'triangle', .05 * v, f * 2, this.music))
      if (s % 4 === 0) this.tone(q[0] / 2, t, .26, 'sine', .2 * v, q[0] / 2, this.music); if ([2, 5, 6].includes(s)) this.hiss(1900, t, .05, .16 * v, 2, 'bandpass', 1900, this.music)
      if (n % 3 === 0 && (n >> 3) % 2) this.tone(q[(n * 7) % 3] * 4, t, .2, 'square', .018 * v, q[(n * 7) % 3] * 4, this.music); this.synth += beat
    }
  }
  /** Cambia de emisora; -1 la apaga. */
  tune(i: number) {
    this.el?.pause(); this.el = null; this.now = null; this.station = i >= this.stations.length ? -1 : i
    if (this.station < 0) { this.onTrack('Radio apagada', ''); return } this.next()
  }
  next() {
    const s = this.stations[this.station]; if (!s) return; const l = s.tracks.filter(t => t !== this.now), t = (l.length ? l : s.tracks)[Math.floor(Math.random() * (l.length || 1))]; this.now = t; this.el?.pause()
    const e = this.el = new globalThis.Audio(`${import.meta.env.BASE_URL}music/${encodeURIComponent(t.file)}`); e.volume = this.volume.music; e.onended = () => this.next(); void e.play().catch(() => this.onTrack(s.name, 'No se pudo reproducir')); this.onTrack(s.name, t.artist ? `${t.title}, ${t.artist}` : t.title)
  }
  stopRadio() { this.el?.pause(); this.el = null }
}
