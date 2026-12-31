/** Todo lo que se graba: quién dice cada frase, en qué lengua y con qué carácter. Lo leen tools/voces.mjs y las pruebas; el juego no lo carga. */
import { CHAT, DICE as D, DOOR, FAVORES, OFFICE, XERRADA } from '../places/content'
import encargos from '../places/datos/encargos.json'
import recados from '../places/datos/recados.json'
import { BOLAS, FRASES, GRITO, cantado } from '../juegos/bingoReglas'
import { PERSONAL } from '../places/personal'
import { CALLE, rolDe, rolEncargo } from './voces'

/** Frases en catalán dentro de una lista mezclada. */
const CATALAN = /^(Tros|Poca|Auxili)/
export interface Linea {
  rol: string
  texto: string
  lengua: 'es' | 'ca'
}
/** Voz de Gemini y carácter de cada papel. */
export const PAPEL: Record<string, [string, string]> = {
  vecina1: ['Leda', 'Mujer joven, risueña, charlando en la calle.'],
  vecina2: ['Gacrux', 'Mujer madura, cercana y con calma.'],
  vecino1: ['Iapetus', 'Hombre de unos cuarenta años, natural y simpático.'],
  vecino2: ['Algenib', 'Hombre mayor, socarrón y tranquilo.'],
  toni: ['Zubenelgenubi', 'Cajero de supermercado, joven y amable.'],
  berta: ['Callirrhoe', 'Funcionaria de ventanilla, educada y un poco cansada.'],
  barra: ['Schedar', 'Camarero de bar de pueblo, ágil y cordial.'],
  taller: ['Orus', 'Mecánico de taller, campechano.'],
  farmacia: ['Achernar', 'Farmacéutica, atenta y suave.'],
  agente: ['Alnilam', 'Policía municipal, firme pero correcto.'],
  mossos: ['Rasalgethi', 'Agente de policía, serio y tajante.'],
  ejercito: ['Fenrir', 'Militar por megafonía, enérgico.'],
  conductor: ['Umbriel', 'Conductor de autobús, relajado.'],
  socorrista: ['Zephyr', 'Socorrista joven que llama la atención en voz alta.'],
  dani: ['Algieba', 'Artista urbano, joven, con ironía.'],
  locutor: ['Sadachbia', 'Locutor de fútbol en televisión, vibrante.'],
  claus: ['Aoede', 'Mujer de mediana edad, un poco apurada.'],
  barra2: ['Achird', 'Hombre de mediana edad, dueño de un bar, con prisa pero amable.'],
  foto: ['Vindemiatrix', 'Mujer nostálgica y dulce.'],
  sopar: ['Charon', 'Hombre irónico y pausado.'],
  collar: ['Despina', 'Mujer joven, preocupada por su perra.'],
  menta: ['Sulafat', 'Mujer madura, con la garganta seca y buen humor.'],
  carta: ['Enceladus', 'Hombre tranquilo, algo guasón.'],
  pilota: ['Alnilam', 'Entrenador de fútbol infantil, animoso.'],
  petanca: ['Laomedeia', 'Mujer competitiva y divertida.'],
  record: ['Puck', 'Chico joven, retador.'],
  rellotge: ['Autonoe', 'Mujer cansada de las cuestas, agradecida.'],
  llibre: ['Erinome', 'Mujer lectora, culta y apresurada.'],
  padel: ['Sadaltager', 'Hombre joven, deportista y directo.'],
  cartera: ['Algenib', 'Abuelo preocupado, entrañable.'],
  yria: ['Kore', 'Camarera de bar, alegre y con mucha energía.'],
  ana: ['Sulafat', 'Camarera de bar, acogedora y tranquila.'],
  yebes: ['Pulcherrima', 'Camarera joven, rápida y simpática.'],
  juan: ['Puck', 'Chico joven que sirve mesas, educado y algo tímido.'],
  mati: ['Laomedeia', 'Camarera veterana, bromista y directa.'],
  silvia: ['Autonoe', 'Camarera tranquila y amable.'],
  elenin: ['Despina', 'Mujer joven detrás de la barra, dulce y cercana.'],
  loli: ['Vindemiatrix', 'Cajera de supermercado, madura, cariñosa y habladora.'],
  paula: ['Aoede', 'Dependienta de tienda de ropa, moderna y atenta.'],
  luisantonio: ['Charon', 'Estanquero, tranquilo, con humor seco.'],
  carla: ['Leda', 'Dependienta de panadería, muy joven, risueña y vivaz.'],
  mireia: ['Callirrhoe', 'Panadera de unos cuarenta años, cordial y resuelta.'],
  txell: ['Achernar', 'Dependienta de panadería, suave y atenta.'],
}

interface Vecino {
  id: string
  idioma: string
  espera: string
  dialogo: Record<string, { t: string }>
  vuelta: { t: string; r: unknown[][] }
}
export function guion(): Linea[] {
  const L = new Map<string, Linea>(),
    pon = (roles: string | string[], textos: string | string[], lengua: 'es' | 'ca' = 'es') => {
      for (const rol of [roles].flat()) for (const texto of [textos].flat()) L.set(rol + texto, { rol, texto, lengua })
    },
    golpes = [D.ambulancia, D.atropello[0], D.atropello[2], D.dolor[0]],
    cops = [D.atropello[1], D.dolor[1]]
  pon(CALLE, CHAT)
  pon(CALLE, XERRADA, 'ca')
  pon(CALLE, [
    ...DOOR.angry,
    ...DOOR.chat,
    ...DOOR.gift,
    D.hora,
    D.cambio,
    D.pizza,
    D.vermut,
    D.bolsas,
    D.notificacion,
    D.robo,
    D.pongo,
    D.tabaco,
  ])
  CALLE.forEach((rol, i) => {
    for (const q of FAVORES) pon(rol, DOOR.favor[i % 2].replace('{i}', q.name.toLowerCase()))
  })
  for (const t of [...D.insulto, ...D.socorro]) pon(CALLE, t, CATALAN.test(t) ? 'ca' : 'es')
  pon('agente', [D.quieto, D.altoAhi])
  pon('locutor', D.espontaneo)
  pon([...CALLE, 'agente'], golpes)
  pon([...CALLE, 'agente'], cops, 'ca')
  pon('toni', [D.cestoVacio, D.bolsa])
  for (const f of Object.values(PERSONAL)) pon(f.id, [f.saluda, f.sirve])
  pon('loli', [D.cestoVacio, D.bolsa])
  for (const r of recados) {
    pon(rolDe(r.cara, r.quien)!, [r.pide, ...(r.vuelve ? [r.vuelve] : [])])
    pon(CALLE, r.puerta)
  }
  pon('elenin', [...Object.values(FRASES), ...Array.from({ length: BOLAS }, (_, i) => cantado(i + 1))])
  pon(CALLE, Object.values(GRITO))
  pon('berta', [D.ventanilla, D.ventanillaMulta, D.enRegla, ...OFFICE.map(o => o.a)])
  pon('barra', D.pongo)
  pon('vecina2', D.piscinaNoche)
  pon('socorrista', D.piscinaDia)
  pon('taller', [D.tallerDentro, D.taller])
  pon('farmacia', D.farmacia)
  pon('agente', [D.guardiaMulta, D.guardia, ...D.alto])
  pon('mossos', D.altoMossos)
  pon('ejercito', D.altoEjercito)
  pon('conductor', D.autobus)
  pon('dani', [D.muralista, D.esprais])
  pon('locutor', [D.gol, D.paradon, D.descanso, D.final])
  for (const e of encargos as unknown as Vecino[]) {
    const l = e.idioma as 'es' | 'ca'
    pon(
      rolEncargo(e.id),
      [
        ...Object.values(e.dialogo).map(d => d.t),
        e.espera,
        e.vuelta.t,
        ...e.vuelta.r.map(r => r[2]).filter((t): t is string => typeof t === 'string'),
        l === 'ca' ? D.ocupadoCa : D.ocupadoEs,
      ],
      l,
    )
  }
  return [...L.values()]
}
