import { describe, expect, it } from 'vitest'
import { PRESETS } from '../src/player/avatar'
import { newSave } from '../src/systems/state'
import { exporta, importa } from '../src/systems/traspaso'
import { enlace, llegada, NOMBRE, SITIO } from '../src/ui/sitio'

describe('mudanza a la dirección nueva', () => {
  it('la dirección oficial es segura y acaba en barra', () => {
    expect(SITIO).toMatch(/^https:\/\/[a-z0-9.-]+\/$/)
    expect(SITIO).toContain(NOMBRE)
  })
  it('la partida y el idioma viajan en el enlace, detrás de la almohadilla', async () => {
    const d = { ...newSave({ ...PRESETS[0], name: 'Jordi' }), day: 4, money: 777 },
      e = enlace(await exporta(d), 'ca', SITIO),
      u = new URL(e)
    expect(u.origin + u.pathname).toBe(SITIO)
    expect(u.search).toBe('')
    expect(e.length).toBeLessThan(4000)
    const v = llegada(u.hash)
    expect(v?.l).toBe('ca')
    expect(await importa(v!.codigo!)).toMatchObject({ day: 4, money: 777, look: { name: 'Jordi' } })
  })
  it('sin partida solo lleva el idioma', () => {
    expect(llegada(new URL(enlace(null, 'es', SITIO)).hash)).toEqual({ codigo: null, l: 'es' })
  })
  it('una dirección normal no es una mudanza, y un enlace roto no trae partida', async () => {
    expect(llegada('')).toBeNull()
    expect(llegada('#')).toBeNull()
    expect(llegada('#l=fr')).toEqual({ codigo: null, l: null })
    const roto = llegada('#p=CV1%3AAAAA%3A&l=ca')
    expect(await importa(roto!.codigo!)).toBeNull()
  })
})
