import { describe, expect, it } from 'vitest'
import { ACTUAL, fecha, NOVEDADES, rotulo } from '../src/ui/novedades'
import paquete from '../package.json'

describe('novedades para jugadores', () => {
  it('van de la más reciente a la más antigua, sin repetir versión ni fecha', () => {
    const v = NOVEDADES.map(n => Number(n.v)),
      f = NOVEDADES.map(n => n.f)
    expect(v).toEqual([...v].sort((a, b) => b - a))
    expect(f).toEqual([...f].sort().reverse())
    expect(new Set(v).size).toBe(v.length)
    expect(new Set(f).size).toBe(f.length)
  })
  it('las fechas existen y no son futuras respecto a la última', () => {
    for (const n of NOVEDADES) {
      expect(n.f).toMatch(/^20\d\d-\d\d-\d\d$/)
      expect(new Date(`${n.f}T12:00:00Z`).toISOString().slice(0, 10)).toBe(n.f)
      expect(n.c.length).toBeGreaterThan(0)
    }
  })
  it('la versión publicada es la primera de la lista', () => {
    expect(paquete.version).toBe(`${ACTUAL.v}.0`)
  })
  it('la fecha se escribe en castellano', () => {
    expect(fecha('2027-01-01')).toBe('1 de enero de 2027')
    expect(rotulo({ v: '1.4', f: '2026-12-31', c: [] })).toBe('Versión 1.4 · 31 de diciembre de 2026')
  })
  it('no cuentan nada interno ni personal', () => {
    for (const c of NOVEDADES.flatMap(n => n.c)) {
      // códigos de tarea, correos, direcciones ajenas y nombres de herramientas o servicios
      expect(c).not.toMatch(/\b[A-Z]{3,4}-\d/)
      expect(c).not.toMatch(/@/)
      expect(c.replace('castellbell.vercel.app', '')).not.toMatch(/https?:|www\.|\.(com|app|io|es|cat|dev)\b/)
      expect(c).not.toMatch(
        /github|vercel(?!\.app)|cloudflare|openrouter|gemini|suno|blender|three|vite|playwright|mapillary|lidar|icgc|catastro|agente|prueba|\bIA\b|token|clave/i,
      )
      expect(c).not.toMatch(/armadura|secreto/i)
      expect(c.length).toBeLessThanOrEqual(110)
      expect(c).not.toMatch(/\.$/)
    }
  })
})
