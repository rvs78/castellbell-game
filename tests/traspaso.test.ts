import { describe, expect, it } from 'vitest'
import { PRESETS } from '../src/player/avatar'
import { newSave, type Save } from '../src/systems/state'
import { exporta, importa } from '../src/systems/traspaso'

const llena = (): Save => ({
  ...newSave({ ...PRESETS[0], name: 'Núria', real: 'Female_Adult_08', ropa: 'Female_Adult_01' }),
  day: 7,
  money: 321.5,
  pos: [104.2, 3, -30.7],
  bag: { pa: 2 },
  encargos: { hechos: ['claus'], activo: { id: 'barra', n: 0, extra: 0 }, ofrecidos: [] },
  heli: [1, 2, 3],
  dos: { id: 'bici', color: '#ff0000', health: 90, fuel: 0 },
  ropero: Array.from({ length: 30 }, (_, i) => `prenda-${i}`),
  record: { baile: 1200 },
})
/** Un código bien formado con el contenido que se quiera. */
const codigo = (x: unknown) => exporta(x as Save)

describe('código para pasar la partida', () => {
  it('ida y vuelta sin perder nada, salvo dibujos y calidad gráfica', async () => {
    const d = { ...llena(), quality: 2, pintadas: { a: 'data:image/webp;base64,' + 'A'.repeat(20000) } },
      t = await exporta(d),
      { pintadas: _, ...resto } = d
    expect(t.length).toBeLessThan(2500)
    expect(await importa(t)).toEqual({ ...resto, quality: -1 })
  })
  it('lo encuentra dentro de un mensaje y partido en líneas', async () => {
    const t = await exporta(llena()),
      roto = `Mi partida:\n${t.replace(/(.{60})/g, '$1\n ')}\nEnviado desde el móvil`
    expect((await importa(roto))?.money).toBe(321.5)
  })
  it('rechaza lo incompleto, lo alterado y lo que no es una partida', async () => {
    const t = await exporta(llena()),
      i = t.length >> 1
    for (const x of [
      '',
      'hola',
      t.slice(0, -1),
      t.slice(0, i) + t.slice(i + 1),
      t.slice(0, i) + (t[i] === 'A' ? 'B' : 'A') + t.slice(i + 1),
      await codigo({ v: 2, look: {} }),
      await codigo({ v: 1 }),
      await codigo({ a: 1 }),
      await codigo({ ...llena(), pos: ['x', 0, 0] }),
      await codigo({ v: 1, look: {}, relleno: 'a'.repeat(400_000) }),
    ])
      expect(await importa(x)).toBeNull()
  })
  it('no deja pasar código de página, tipos cambiados ni valores imposibles', async () => {
    const d = (await importa(
      await codigo({
        ...llena(),
        look: { name: '<img src=x onerror=alert(1)>', topColor: 'red;background:url(x)', real: '../../x' },
        money: 1e300,
        energia: -5,
        bag: 'no',
        invento: 1,
        cards: ['"><script>'],
      }),
    ))!
    expect(JSON.stringify(d)).not.toMatch(/<|>|url\(|\.\.\/|invento/)
    expect(d.money).toBe(1e7)
    expect(d.energia).toBe(1)
    expect(d.bag).toEqual({})
  })
})
