import type { State } from './state'

export const etapas = [
  { id: 'casino', accion: 'Recoger el programa', premio: 8, tiempo: 100 },
  { id: 'ajuntament', accion: 'Sellar el programa', premio: 12, tiempo: 90 },
  { id: 'jackpot', accion: 'Entregar el programa', premio: 20, tiempo: 150 },
]
export const secretos = [
  { id: 'forn', objeto: 'Venda', pista: 'Busca donde huele a pan.' },
  { id: 'farmacia', objeto: 'Botiquín', pista: 'Busca la cruz de la farmacia.' },
  { id: 'calmau', objeto: 'Vida extra', pista: 'Busca junto a Cal Mau.' },
]
export function ruta(s: State) {
  return (s.d.ruta ??= { etapa: 0, segundos: etapas[0].tiempo, salud: 100, vidas: 3, secretos: [], activa: false })
}
export function iniciar(s: State) {
  const r = ruta(s)
  if (r.activa || !etapas[r.etapa]) return
  if (!r.vidas) {
    r.vidas = 3
    r.salud = 100
  }
  r.activa = true
}
export function avanzar(s: State, dt: number) {
  const r = ruta(s)
  if (!r.activa || !(dt > 0)) return
  r.segundos -= dt
  if (r.segundos > 0) return
  r.segundos = etapas[r.etapa].tiempo
  r.salud = Math.max(0, r.salud - 50)
  if (r.salud > 0) return 'Herida de reto · −50 de salud. Puedes usar la mochila.'
  r.vidas--
  if (!r.vidas) {
    r.activa = false
    return 'Fin del reto. Reintenta esta etapa desde Pausa.'
  }
  r.salud = 100
  return 'Has muerto en el reto. Reapareces aquí con una vida menos.'
}
export function completar(s: State, id: string) {
  const r = ruta(s),
    e = etapas[r.etapa]
  if (!r.activa || e?.id !== id) return
  s.earn(e.premio)
  const siguiente = etapas[++r.etapa]
  r.activa = !!siguiente
  r.segundos = siguiente?.tiempo ?? 0
  return (siguiente ? 'Etapa completada' : 'Ruta del Borràs completada') + ' · +' + e.premio + ' €'
}
export function recoger(s: State, id: string) {
  const r = ruta(s),
    item = secretos.find(a => a.id === id)
  if (!item || r.secretos.includes(id)) return
  r.secretos.push(id)
  s.add(item.objeto)
  return item.objeto
}
export function usar(s: State, objeto: string) {
  const r = ruta(s)
  if (!s.d.bag[objeto] || !r.vidas) return false
  if (objeto === 'Vida extra') r.vidas++
  else if (r.salud < 100 && (objeto === 'Venda' || objeto === 'Botiquín')) {
    r.salud = Math.min(100, r.salud + (objeto === 'Venda' ? 25 : 100))
  } else return false
  s.add(objeto, -1)
  return true
}
