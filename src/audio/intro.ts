/** Tema del juego en la portada y el creador de personaje. Se declara en `intro` de public/music/playlist.json. */
import { el, $ } from '../ui/ui'
const CLAVE = 'castellbell.intro',
  NOTA =
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9z"/><path class="on" d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12"/><path class="off" d="M16.5 9.5l5 5M21.5 9.5l-5 5"/></svg>'
const lee = () => {
  try {
    return localStorage.getItem(CLAVE) !== '0'
  } catch {
    return true
  }
}
export class Intro {
  private a: HTMLAudioElement | null = null
  private b: HTMLElement | null = null
  private quiere = lee()
  private fin = false
  constructor(private vol = 0.6) {}
  async abre() {
    const j = (await fetch(`${import.meta.env.BASE_URL}music/playlist.json`)
      .then(r => r.json())
      .catch(() => null)) as { intro?: { file: string; title: string } } | null
    if (!j?.intro || this.fin) return
    const a = (this.a = new globalThis.Audio())
    a.preload = 'none'
    a.loop = true
    a.volume = this.vol
    a.src = `${import.meta.env.BASE_URL}music/${encodeURIComponent(j.intro.file)}`
    const b = (this.b = el('button', 'intro', NOTA))
    b.setAttribute('aria-label', `Música: ${j.intro.title}`)
    $('#screens').append(b)
    b.onclick = () => {
      this.quiere = a.paused
      try {
        localStorage.setItem(CLAVE, this.quiere ? '1' : '0')
      } catch {
        /* sin almacenamiento */
      }
      if (this.quiere) this.suena()
      else a.pause()
    }
    a.onplay = a.onpause = () => this.pinta()
    a.onerror = () => {
      this.b?.remove()
      this.b = null
    }
    this.pinta()
    // Los navegadores no dejan sonar nada hasta el primer toque: se intenta ya y, si no, entonces.
    addEventListener('pointerup', this.toque)
    addEventListener('keyup', this.toque)
    document.addEventListener('visibilitychange', this.vista)
    this.suena()
  }
  private toque = (e: Event) => {
    if (!this.b?.contains(e.target as Node)) this.suena()
  }
  private vista = () => {
    if (document.hidden) this.a?.pause()
    else this.suena()
  }
  private suena() {
    if (this.quiere && !this.fin && !document.hidden) void this.a?.play().catch(() => {})
  }
  private pinta() {
    this.b?.setAttribute('aria-pressed', String(!!this.a && !this.a.paused))
  }
  /** Se apaga poco a poco al entrar en la calle. */
  cierra() {
    this.fin = true
    removeEventListener('pointerup', this.toque)
    removeEventListener('keyup', this.toque)
    document.removeEventListener('visibilitychange', this.vista)
    this.b?.remove()
    const a = this.a
    if (!a) return
    const v = a.volume,
      t0 = performance.now(),
      id = setInterval(() => {
        const k = 1 - (performance.now() - t0) / 1800
        if (k > 0 && !a.paused) a.volume = v * Math.min(1, k)
        else {
          clearInterval(id)
          a.pause()
          a.removeAttribute('src')
          a.load()
        }
      }, 40)
  }
}
