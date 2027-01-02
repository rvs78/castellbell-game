/**
 * Novedades del juego, para quien juega: una versión por día con cambios, la más reciente arriba.
 * Solo lo que se nota al jugar. Nada de códigos de tarea, herramientas, servicios, costes ni cómo se hizo;
 * ningún dato personal, y sin destripar el final. Reglas en agentes/flujos/publicar.md.
 */
import { esc } from './ui'
import type { UI } from './ui'

export interface Version {
  /** Número de versión: coincide con los dos primeros de package.json. */ v: string
  /** Fecha, año-mes-día. */ f: string
  /** Cambios, una frase corta cada uno. */ c: string[]
}

export const NOVEDADES: Version[] = [
  {
    v: '1.8',
    f: '2027-01-02',
    c: [
      'Con un arma, el tirachinas o una piedra en la mano se ve por los ojos del personaje, con punto de mira',
      'Mantén pulsado para acercar la vista: el rifle tiene mira telescópica de cuatro aumentos',
      'La munición que te queda está siempre a la vista',
      'Dieciséis cajas de munición por el municipio, marcadas en el mapa. Se rellenan cada día',
      'En la radio del coche, el título y el autor se desplazan para leerlos enteros',
      'El juego cuenta las visitas, sin cookies ni direcciones IP',
      'El autor del juego ve el nombre que escribes y cuánto juegas; se borra a los 30 días',
      'Si no quieres que se envíe, deja el nombre vacío. Se explica en «Sobre el juego»',
    ],
  },
  {
    v: '1.5',
    f: '2027-01-01',
    c: [
      'Buzón para escribir al autor: sugerencias, fallos y peticiones de cambio',
      'Lista de novedades, como esta, en «Sobre el juego»',
      'La versión del juego se ve junto a los créditos',
      'En ordenador y tableta la portada se ve entera y los paisajes pasan a su ritmo, aunque el equipo sea lento',
      'Si el navegador no puede mostrar gráficos 3D, el juego lo avisa y dice cómo activarlos',
    ],
  },
  {
    v: '1.4',
    f: '2026-12-31',
    c: [
      'El juego se llama Castellbell City y estrena título',
      'Nueva dirección: castellbell.vercel.app. Desde la antigua puedes traerte la partida con un botón',
      'Botón QR en la portada para compartir el juego o instalarlo como app',
      'Diálogos traducidos al castellano o al catalán, a elegir en la portada',
      'Pantalla completa, en la portada y en Ajustes',
      'El Pont Vell tiene sus cuatro arcos, y el canal del Burés lleva agua',
      'La portada aparece antes: descarga la mitad',
    ],
  },
  {
    v: '1.3',
    f: '2026-12-30',
    c: [
      'La partida se guarda sola: puedes salir, continuar o empezar de nuevo',
      'Código para pasar la partida de un dispositivo a otro',
      'Los vecinos hablan con voz',
      'Se puede entrar en La Cova, el Jackpot, el bonÀrea y el Estanc Cal Misto',
      'Bingo en El Refugi',
      'Los coches se abollan y se averían con los golpes',
      'Más ambiente en los bares el fin de semana y tienda de ropa con probador',
      'Más peinados, barbas y complementos al crear el personaje',
      'Coches aparcados en cada calle, iglesia y plaza de la Bauma, y El Caliu con su explanada',
      'El río lleva corriente',
    ],
  },
  {
    v: '1.2',
    f: '2026-12-29',
    c: [
      'Juegos con pantalla propia: petanca, pesca, pádel y baile de fiesta mayor',
      'Las tiendas abren y cierran a su hora',
      'Si te escondes, la policía te pierde el rastro',
      'Vecinos que pasean al perro, barren y riegan; bancos, papeleras y jardineras en las calles',
      'El pueblo tiene su relieve real y las casas, su altura',
      'Mejor luz: sombras largas, reflejos en el río y niebla por la mañana',
      'Fachadas de Joaquim Borràs, El Refugi, Correos y el instituto',
      'Mejores controles en el móvil',
    ],
  },
  {
    v: '1.1',
    f: '2026-12-28',
    c: [
      'Crea tu personaje: cara, ropa, colores y complexión',
      'Coches con interior y radio; motos, bicicletas y patinetes',
      'Música propia en la portada y en la radio',
      'Dinero, hambre, energía y mochila',
      'Encargos de los vecinos, con diálogos en castellano y en catalán, y un final',
      'Autobús, pintadas, campo de fútbol y piscina',
      'Rotonda del Jackpot, plaça de Barcelona y Avinguda de Catalunya',
    ],
  },
  {
    v: '1.0',
    f: '2026-12-27',
    c: ['Primera versión: Castellbell i el Vilar en 3D, para recorrer a pie y en coche', 'Vecinos, motos y ciclistas por las calles'],
  },
]

export const ACTUAL = NOVEDADES[0]

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']
/** «1 de enero de 2027», sin depender del idioma ni de la hora del dispositivo. */
export const fecha = (f: string) => {
  const [a, m, d] = f.split('-').map(Number)
  return `${d} de ${MESES[m - 1]} de ${a}`
}
/** Rótulo de una versión, igual en los créditos y en la lista. */
export const rotulo = (n: Version) => `Versión ${n.v} · ${fecha(n.f)}`

const lista = (n: Version[]) =>
  `<div class="nov">${n.map(x => `<h3>${esc(rotulo(x))}</h3><ul>${x.c.map(c => `<li>${esc(c)}</li>`).join('')}</ul>`).join('')}</div>`

/** Ficha de novedades: las dos últimas versiones y, si se piden, todas. */
export async function novedades(ui: UI): Promise<void> {
  const resto = NOVEDADES.length > 2
  if ((await ui.card('Novedades', '', resto ? [{ t: 'Ver versiones anteriores' }] : [], { html: lista(NOVEDADES.slice(0, 2)) })) === 0)
    await ui.card('Novedades', '', [], { html: lista(NOVEDADES) })
}
