import { describe, expect, it } from 'vitest'
import { CLAVE, contenido, LARGO, MOTIVOS, revisa, tope } from '../src/ui/buzon'
import fuente from '../src/ui/buzon.ts?raw'

const carta = (texto: string, correo = '', motivo = 0) => ({ motivo, texto, correo })

describe('buzón para escribir al autor', () => {
  it('pide un mensaje de verdad y acepta el correo solo si está bien escrito', () => {
    expect(revisa(carta(''))).toMatch(/mensaje/)
    expect(revisa(carta('   hola   '))).toMatch(/mensaje/)
    expect(revisa(carta('x'.repeat(LARGO[1] + 1)))).toMatch(/no puede pasar/)
    expect(revisa(carta('Faltan bancos en la plaza'))).toBeNull()
    expect(revisa(carta('Faltan bancos en la plaza', 'alguien@ejemplo.org'))).toBeNull()
    for (const c of ['alguien', 'alguien@', 'a b@ejemplo.org', 'alguien@ejemplo', 'x'.repeat(120) + '@ejemplo.org'])
      expect(revisa(carta('Faltan bancos en la plaza', c))).toMatch(/correo/)
    expect(revisa(carta('Faltan bancos en la plaza', '', 9))).toMatch(/motivo/)
  })
  it('frena los envíos seguidos y los de más de cinco al día', () => {
    const t = 1_800_000_000_000,
      min = 60e3
    expect(tope(t, [])).toBeNull()
    expect(tope(t, [t - 1 * min])).toMatch(/Espera/)
    expect(tope(t, [t - 3 * min])).toBeNull()
    expect(
      tope(
        t,
        [5, 4, 3, 2, 1].map(h => t - h * 60 * min),
      ),
    ).toMatch(/cinco/)
    expect(
      tope(
        t,
        [30, 29, 28, 27, 26].map(h => t - h * 60 * min),
      ),
    ).toBeNull()
    // un reloj cambiado no bloquea el buzón para siempre
    expect(tope(t, [t + 99 * min])).toBeNull()
  })
  it('solo viajan el mensaje y cuatro datos del juego', () => {
    const j = { version: '1.5', idioma: 'ca', tactil: true, sitio: 'castellbell.vercel.app' },
      c = contenido('clave', carta('  Faltan bancos en la plaza  ', ' alguien@ejemplo.org ', 1), j)
    expect(Object.keys(c).sort()).toEqual(
      ['Diálogos', 'Dirección', 'Dispositivo', 'Mensaje', 'Motivo', 'Versión', 'access_key', 'email', 'from_name', 'subject'].sort(),
    )
    expect(c).toMatchObject({ Mensaje: 'Faltan bancos en la plaza', email: 'alguien@ejemplo.org', Motivo: MOTIVOS[1], Diálogos: 'catalán' })
    expect(contenido('clave', carta('Faltan bancos en la plaza'), j)).not.toHaveProperty('email')
  })
  it('el correo del autor no está en el código y la clave publicada es una clave o nada', () => {
    expect(fuente).not.toMatch(/[\w.+-]+@[\w-]+\.[a-z]{2,}/i)
    expect(CLAVE).toMatch(/^$|^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/)
  })
})
