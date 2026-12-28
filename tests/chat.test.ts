import { describe, expect, it } from 'vitest'
import { LARGO, apodoValido, igual, limpia, revisa } from '../servidor/chat/src/reglas'
import { PALABRAS } from '../servidor/chat/src/palabras'

const m = (s: string) => {
  const r = revisa(s, PALABRAS)
  return 'motivo' in r ? r.motivo : 'bien'
}
describe('filtro del chat', () => {
  it('deja pasar la conversación corriente en las dos lenguas', () => {
    for (const s of [
      '¡Hola! ¿Alguien por La Cova?',
      'Vaig cap a la Bauma amb el bus',
      'Muy bien. Es que voy tarde',
      'El tren va amb retard',
      'He ganado 500 € en la quinta pared',
      'Quedamos a las 17:30',
      'Tod@s a la plaza',
      'En este punto es difícil',
      '2-1 para el Castellbell',
      'Compro 12 huevos y 3 fuets',
      'Tinc 4 estrelles i 2500 €',
      'La computadora disputa la partida',
      'Me ha tocado el 777',
    ])
      expect(m(s), s).toBe('bien')
  })
  it('para enlaces, correos y cuentas', () => {
    for (const s of ['mira https://malo.example', 'www.malo.cat', 'entra en malo.com', 'malo punto com', 'malo . com'])
      expect(m(s), s).toBe('enlace')
    for (const s of ['yo@correo.example', 'soy pepe arroba correo', 'sígueme en @pepito', 'mi insta es pepe', 'pepe@gmail'])
      expect(m(s), s).toBe('correo')
  })
  it('para teléfonos aunque se disfracen', () => {
    for (const s of [
      '600 000 000',
      '6-0-0-0-0-0-0-0-0',
      'llama al +34600000000',
      'seis cero cero uno dos tres cuatro cinco seis',
      'sis zero zero un 1 2 dos tres',
    ])
      expect(m(s), s).toBe('telefono')
  })
  it('para insultos aunque se disfracen', () => {
    for (const s of ['eres subnormal', 'SUBNORMALES', 'g1l1p0ll4s', 'imbéééécil', 'p u t a', 'cabrón', 'ets un malparit', 'm.a.r.i.c.o.n'])
      expect(m(s), s).toBe('insulto')
  })
  it('limita el largo y quita caracteres invisibles', () => {
    expect(m('a'.repeat(LARGO + 1))).toBe('largo')
    expect(m('😀'.repeat(LARGO))).toBe('bien')
    expect(m(' \u200b ')).toBe('vacio')
    expect(m('pu\u200bta')).toBe('insulto')
    expect(limpia('a\u202eb\n c')).toBe('ab c')
    expect(limpia(5)).toBe('')
  })
  it('apodos: letras y números, sin insultos ni datos', () => {
    for (const s of ['Laia', 'Àlex 08', "Pau d'Or"]) expect(apodoValido(s, PALABRAS)).toBe(s)
    for (const s of ['ab', 'x'.repeat(17), 'puta', '600000000', '<b>hola', 'pepe.com', 'Аdmin', ''])
      expect(apodoValido(s, PALABRAS), s).toBe(null)
    expect(igual('Àlex 08', 'alex08')).toBe(true)
    expect(igual('Pau', 'Paula')).toBe(false)
  })
})
