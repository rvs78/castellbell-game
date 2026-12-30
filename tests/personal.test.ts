import { describe, expect, it } from 'vitest'
import { PERSONAL, terraza, turno } from '../src/places/personal'
import { PAPEL } from '../src/audio/guion'
import { BARBAS, PEINADOS, admite } from '../src/player/pelo'
import { GENTE } from '../src/player/wardrobe'

describe('personal fijo de los locales', () => {
  const L = Object.values(PERSONAL),
    todas = [...GENTE.f, ...GENTE.m]
  it('cada persona tiene figura, peinado posible, voz y frases', () => {
    expect(L.length).toBe(10)
    for (const p of L) {
      expect(todas, p.id).toContain(p.look.real)
      if (p.look.ropa) expect(todas, p.id).toContain(p.look.ropa)
      if (p.look.peinado) {
        expect(
          PEINADOS.map(q => q[1]),
          p.id,
        ).toContain(p.look.peinado)
        expect(admite(p.look.real!, p.look.peinado), p.id).toBe(true)
      }
      if (p.look.barba !== undefined) expect(BARBAS[p.look.barba], p.id).toBeDefined()
      expect(/Female/.test(p.look.real!), p.id).toBe(p.sexo === 'f')
      expect(PAPEL[p.id], p.id).toBeDefined()
      expect(p.saluda && p.sirve).toBeTruthy()
    }
  })
  it('a cualquier hora hay alguien detrás de cada mostrador', () => {
    for (const local of ['lacova', 'jackpot', 'refugi', 'bonarea', 'calmisto', 'ropa'])
      for (let h = 0; h < 24; h += 0.5) expect(turno(local, h).length, `${local} ${h}`).toBeGreaterThan(0)
    for (let h = 0; h < 24; h++) expect(turno('lacova', h).length).toBe(2)
    expect(turno('farmacia', 12)).toEqual([])
  })
  it('Yebes y Juan sirven la terraza de La Cova y nadie está en dos sitios a la vez', () => {
    const T = terraza('lacova')
    expect(T.map(t => t.fijo.id).sort()).toEqual(['juan', 'yebes'])
    for (const t of T) for (let h = t.from; h < t.to; h += 0.5) expect(turno('lacova', h).map(p => p.id)).not.toContain(t.fijo.id)
  })
  it('Juan es menor: no trabaja de noche', () => {
    expect(PERSONAL.juan.menor).toBe(true)
    for (const h of [21, 22, 23, 0, 2]) expect(turno('lacova', h).map(p => p.id)).not.toContain('juan')
  })
})
