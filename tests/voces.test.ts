// @ts-expect-error el proyecto no instala los tipos de Node
import { existsSync, readdirSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { guion, PAPEL } from '../src/audio/guion'
import { CALLE, clave, dicho, duracion, grabada, nombra, rolDe, sexo } from '../src/audio/voces'
import { NOMBRE } from '../src/places/content'

describe('voces de los vecinos', () => {
  it('cada frase del guion tiene su grabación, y no sobra ninguna', () => {
    const L = guion(),
      k = new Set(L.map(l => clave(l.rol, l.texto)))
    expect(k.size).toBe(L.length)
    for (const l of L) {
      expect(PAPEL[l.rol], l.rol).toBeDefined()
      expect(grabada(clave(l.rol, l.texto)), `${l.rol}: ${l.texto}. Falta grabarla con tools/voces.mjs`).toBe(true)
      expect(existsSync(`public/voces/${clave(l.rol, l.texto)}.mp3`), l.texto).toBe(true)
    }
    expect(readdirSync('public/voces').filter((f: string) => !k.has(f.replace('.mp3', '')))).toEqual([])
  })
  it('duran lo que cuesta decirlas', () => {
    for (const l of guion()) {
      const s = duracion(l.rol, l.texto),
        n = dicho(l.texto).length
      expect(s, `${clave(l.rol, l.texto)} ${l.texto}`).toBeGreaterThan(n / 28)
      expect(s, `${clave(l.rol, l.texto)} ${l.texto}`).toBeLessThan(2.5 + n / 8)
    }
  })
  it('la voz y el nombre concuerdan con la figura', () => {
    for (let i = 0; i < 40; i++) {
      expect(NOMBRE.f).toContain(nombra('Female_Adult_07', i / 40))
      expect(NOMBRE.m).toContain(nombra('Delivery_Male_01', i / 40))
    }
    expect(rolDe('Male_Adult_03', 'Pep')).toBe('vecino2')
    expect(rolDe('Female_Adult_01', 'Ona')).toBe('vecina1')
    expect(rolDe('Business_Male_07', '')).toBe('barra')
    expect(rolDe('Police_Male_03', 'Agente')).toBe('agente')
    expect(rolDe('Female_Child_01', 'Ona')).toBeNull()
    expect(sexo(undefined)).toBeNull()
    for (const n of [...NOMBRE.f, ...NOMBRE.m]) {
      expect(CALLE).toContain(rolDe(undefined, n))
      expect(rolDe(undefined, n)).toBe(rolDe(undefined, n))
    }
  })
})
