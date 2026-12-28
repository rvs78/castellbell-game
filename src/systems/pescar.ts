/** Reglas de la pesca: especies del río, tensión del sedal, cesta y tope. Sin gráficos. */
export interface Captura { e: number; kg: number }
export interface Pesca { total: number; cesta: Captura[]; buena: boolean }
export const TOPE = 50, PARA_CANA = 5
export const ESPECIES = [
  { id: 'madrilla', nombre: 'Madrilla', kg: [.05, .2], euros: 9, color: '#8a9478', fuerza: .55, largo: .2 },
  { id: 'barbo', nombre: 'Barbo', kg: [.4, 2.2], euros: 4, color: '#8d7446', fuerza: 1, largo: .42 },
  { id: 'carpa', nombre: 'Carpa', kg: [1, 5.5], euros: 2.6, color: '#7a6234', fuerza: 1.35, largo: .55 },
  { id: 'anguila', nombre: 'Anguila', kg: [.2, .9], euros: 9, color: '#3f4632', fuerza: 1.1, largo: .6 }
] as const
export const nueva = (): Pesca => ({ total: 0, cesta: [], buena: false })
/** Especie y peso; la caña buena llega a peces mayores. */
export function sortea(r: () => number, buena: boolean): Captura { const q = r(), e = q < (buena ? .22 : .42) ? 0 : q < .74 ? 1 : q < .92 ? 2 : 3, [a, b] = ESPECIES[e].kg; return { e, kg: Math.round((a + (b - a) * Math.pow(r(), buena ? 1.1 : 1.8)) * 100) / 100 } }
/** Guarda la captura. Avisa al ganar la caña buena y al llegar al tope. */
export function guarda(p: Pesca, c: Captura) { if (p.total >= TOPE) return { cana: false, fin: true }; p.total++; p.cesta.push(c); const cana = p.total >= PARA_CANA && !p.buena; if (cana) p.buena = true; return { cana, fin: p.total >= TOPE } }
export const valor = (L: Captura[]) => Math.round(L.reduce((s, c) => s + Math.max(1, ESPECIES[c.e].euros * c.kg), 0))
export interface Pelea { tension: number; metros: number; floja: number }
/** Un paso de pelea: recoger acerca y tensa; soltar afloja y deja que se aleje. `tira` es el tirón del pez, de 0 a 1. */
export function pelea(s: Pelea, dt: number, recoge: boolean, tira: number, fuerza: number, buena: boolean): 'sigue' | 'rompe' | 'escapa' | 'fuera' {
  const k = buena ? .72 : 1
  s.tension = Math.max(0, s.tension + ((recoge ? 34 : -58) + tira * 46 * fuerza * (recoge ? 1 : .55)) * k * dt)
  s.metros = Math.min(22, Math.max(0, s.metros + (recoge ? -(buena ? 2.6 : 1.9) * (1 - tira * .7) : tira * 2.4 * fuerza + .25) * dt))
  s.floja = s.tension < 8 ? s.floja + dt : 0
  return s.tension >= 100 ? 'rompe' : s.floja > 2.6 ? 'escapa' : s.metros <= .6 ? 'fuera' : 'sigue'
}
