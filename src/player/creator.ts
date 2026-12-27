/** Portada y creador de avatar. */
import * as THREE from 'three'
import { Avatar, Look, OPT, PRESETS } from './avatar'
import { HEROES, heroLook } from './people'
import { el, $, esc, UI } from '../ui/ui'
import { CREDITS } from '../places/content'

function thumbs(): string[] {
  const c = document.createElement('canvas'); c.width = 132; c.height = 156; const r = new THREE.WebGLRenderer({ canvas: c, antialias: true, alpha: true, preserveDrawingBuffer: true }), s = new THREE.Scene(), cam = new THREE.PerspectiveCamera(26, c.width / c.height, .1, 20)
  cam.position.set(.35, 1.55, 2.25); cam.lookAt(0, 1.32, 0); s.add(new THREE.HemisphereLight('#fff', '#9a8a70', 2)); const d = new THREE.DirectionalLight('#fff', 2.2); d.position.set(2, 3, 4); s.add(d)
  const out = PRESETS.map(p => { const a = new Avatar(p); a.update(1); s.add(a.root); r.render(s, cam); const u = c.toDataURL('image/png'); a.dispose(); return u }); r.dispose(); r.forceContextLoss(); return out
}
let cache: string[] | null = null
export function home(ui: UI, saved: boolean): Promise<'new' | 'continue'> {
  return new Promise(res => {
    const s = el('div', 'screen', `<div class="plate title"><h1>Castellbell</h1><p>i el Vilar</p></div><div class="go">${saved ? '<button class="big" data-k="continue">Continuar la partida</button>' : ''}<button class="big ${saved ? 'alt' : ''}" data-k="new">${saved ? 'Empezar de nuevo' : 'Elegir personaje'}</button><button class="note" data-k="info">Obra no oficial. Créditos y datos</button></div>`); s.id = 'home'; $('#screens').append(s)
    s.onclick = async e => {
      const k = (e.target as HTMLElement).closest('button')?.dataset.k; if (!k) return; if (k === 'info') { void ui.card('Sobre el juego', CREDITS); return }
      if (k === 'new' && saved && await ui.card('¿Empezar de nuevo?', 'Se borrará la partida guardada en este dispositivo.', [{ t: 'Borrar y empezar', main: true }], { close: 'Conservarla' }) !== 0) return
      s.remove(); res(k as 'new' | 'continue')
    }
  })
}
/** Devuelve el aspecto elegido. `show` actualiza el modelo 3D en vivo. */
export function maker(show: (l: Look) => void, start?: Look): Promise<Look> {
  return new Promise(res => {
    let k: Look = { ...(start ?? heroLook(0)) }, tab = start && !start.real ? 'cara' : 'presets'; cache ??= thumbs(); const pics = cache
    const s = el('div', 'screen', `<div class="panel"><h2>¿Quién eres?</h2><input type="text" maxlength="14" aria-label="Nombre" autocomplete="off"><div class="tabs" role="tablist"></div><div class="body"></div><button class="big">${start ? 'Guardar cambios' : 'Salir a la calle'}</button></div>`); s.id = 'maker'; $('#screens').append(s)
    const name = $<HTMLInputElement>('input', s), tabs = $('.tabs', s), body = $('.body', s); name.value = k.name; name.oninput = () => { k.name = name.value }
    const T: Record<string, string> = { presets: 'Personajes', cuerpo: 'Cuerpo', cara: 'Cara', ropa: 'Ropa', extra: 'Extras' }
    const chips = (label: string, key: keyof Look, l: string[]) => `<div class="field"><span>${label}</span><div class="chips">${l.map((t, i) => `<button data-key="${key}" data-v="${i}" aria-pressed="${k[key] === i}">${t}</button>`).join('')}</div></div>`
    const COLOR: Record<string, string> = { '#f2efe6': 'blanco', '#23272e': 'negro', '#b3262e': 'rojo', '#1d3f8f': 'azul', '#f2b632': 'amarillo', '#2f7d5b': 'verde', '#d9772f': 'naranja', '#7b4fa0': 'morado', '#e58fa8': 'rosa', '#7ab8cf': 'celeste', '#6d5a45': 'marrón', '#a7b08a': 'oliva' }
    const sw = (label: string, key: keyof Look, l: string[]) => `<div class="field"><span>${label}</span><div class="chips">${l.map((c, i) => `<button class="sw" style="background:${c}" data-key="${key}" data-s="${c}" aria-label="${label}, ${COLOR[c] ?? 'tono ' + (i + 1)}" aria-pressed="${k[key] === c}"></button>`).join('')}</div></div>`
    const range = (label: string, key: 'body' | 'height') => `<label class="field"><span>${label}</span><input type="range" min="0" max="1" step=".05" value="${k[key]}" data-key="${key}"></label>`
    const draw = () => {
      tabs.innerHTML = Object.entries(T).map(([i, t]) => `<button role="tab" data-tab="${i}" aria-selected="${i === tab}">${t}</button>`).join('')
      body.innerHTML = tab === 'presets' ? [['Realistas', HEROES.map((_, i) => heroLook(i)), 0], ['Ilustrados, para personalizar', PRESETS, HEROES.length]].map(([t, l, o]) => `<h3>${t}</h3><div class="presets">${(l as Look[]).map((p, i) => `<button data-p="${i + (o as number)}" aria-pressed="${p.real ? p.real === k.real : !k.real && p.name === k.name}">${p.real ? `<i class="cara" style="background-image:url(./people/retratos.webp);background-position-x:${i / (HEROES.length - 1) * 100}%"></i>` : `<img src="${pics[i]}" alt="">`}${esc(p.name)}</button>`).join('')}</div>`).join('')
        : tab === 'cuerpo' ? range('Complexión', 'body') + range('Altura', 'height') + sw('Tono de piel', 'skin', OPT.skin)
        : tab === 'cara' ? chips('Pelo', 'hair', OPT.hair) + sw('Color de pelo', 'hairColor', OPT.hairColor) + chips('Barba', 'beard', OPT.beard) + chips('Gafas', 'glasses', OPT.glasses)
        : tab === 'ropa' ? chips('Arriba', 'top', OPT.top) + sw('Color de arriba', 'topColor', OPT.color) + chips('Abajo', 'bottom', OPT.bottom) + sw('Color de abajo', 'bottomColor', OPT.color) + sw('Zapatos', 'shoes', OPT.color.slice(0, 6))
        : chips('Cabeza', 'hat', OPT.hat) + sw('Color del gorro', 'hatColor', OPT.color) + chips('Bolso', 'bag', OPT.bag)
      show(k)
    }
    s.onclick = e => {
      const b = (e.target as HTMLElement).closest('button'); if (!b) return; const d = b.dataset
      if (b.classList.contains('big')) { k.name = name.value.trim() || 'Forastero'; s.remove(); res(k); return }
      if (d.tab) tab = d.tab; else if (d.p) { k = { ...(+d.p < HEROES.length ? heroLook(+d.p) : PRESETS[+d.p - HEROES.length]) }; name.value = k.name } else if (d.key) { delete k.real; (k as unknown as Record<string, unknown>)[d.key] = d.s ?? +d.v! }
      const y = d.tab ? 0 : body.scrollTop; draw(); body.scrollTop = y
      const sel = d.tab ? `[data-tab="${d.tab}"]` : d.p ? `[data-p="${d.p}"]` : `[data-key="${d.key}"][data-${d.s ? 's' : 'v'}="${d.s ?? d.v}"]`; ($(sel, s) as HTMLElement | null)?.focus({ preventScroll: true })
    }
    body.oninput = e => { const t = e.target as HTMLInputElement; if (t.type === 'range') { delete k.real; (k as unknown as Record<string, unknown>)[t.dataset.key!] = +t.value; show(k) } }
    draw()
  })
}
