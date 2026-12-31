/** Tema del juego en la carga, la portada y el creador de personaje. Se declara en `intro` de public/music/playlist.json. */
import { el, $ } from '../ui/ui'
const GESTOS = ['pointerup', 'touchend', 'click', 'keyup'] as const
/** Callarla vale para la visita: la próxima vez vuelve a sonar. */
const CLAVE = 'castellbell.intro',
  NOTA =
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9z"/><path class="on" d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12"/><path class="off" d="M16.5 9.5l5 5M21.5 9.5l-5 5"/></svg>'
const lee = () => {
  try {
    return sessionStorage.getItem(CLAVE) !== '0'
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
    // mientras no pueda sonar no compite con lo que necesita la portada
    a.preload = this.libre ? 'auto' : 'metadata'
    a.loop = true
    a.volume = this.vol
    a.src = `${import.meta.env.BASE_URL}music/${encodeURIComponent(j.intro.file)}`
    const b = (this.b = el('button', 'intro', NOTA))
    b.setAttribute('aria-label', `Música: ${j.intro.title}`)
    $('#screens').append(b)
    b.onclick = () => {
      this.quiere = a.paused
      try {
        sessionStorage.setItem(CLAVE, this.quiere ? '1' : '0')
      } catch {
        /* sin almacenamiento */
      }
      if (this.quiere) this.suena()
      else a.pause()
      this.pinta()
    }
    a.onplay = a.onpause = () => this.pinta()
    a.onerror = () => {
      this.b?.remove()
      this.b = null
    }
    this.pinta()
    // Los navegadores no dejan sonar nada hasta el primer toque: se intenta ya y, si no, entonces.
    for (const n of GESTOS) addEventListener(n, this.toque)
    document.addEventListener('visibilitychange', this.vista)
    this.suena()
  }
  private libre = false
  /** Acabada la carga, el tema se baja entero para que empiece sin espera. */
  descarga(tras: Promise<unknown>) {
    void tras.then(() => {
      this.libre = true
      if (this.a && !this.fin) this.a.preload = 'auto'
    })
  }
  private toque = (e: Event) => {
    if (!this.b?.contains(e.target as Node)) this.suena()
  }
  private vista = () => {
    if (document.hidden) this.a?.pause()
    else this.suena()
  }
  private suena() {
    if (!this.quiere || this.fin || document.hidden) return
    void this.a?.play().catch(() => {
      // el navegador aún no deja: se avisa de que basta un toque
      if (!this.fin && this.a?.paused) this.b?.classList.add('espera')
    })
  }
  private pinta() {
    // encendida por defecto, aunque el navegador espere al primer toque
    this.b?.setAttribute('aria-pressed', String(this.quiere))
    if (this.a && !this.a.paused) this.b?.classList.remove('espera')
  }
  /** Se apaga poco a poco al entrar en la calle. */
  cierra() {
    this.fin = true
    for (const n of GESTOS) removeEventListener(n, this.toque)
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
