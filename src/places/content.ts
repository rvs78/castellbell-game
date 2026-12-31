/** Textos y datos de juego: cartas de bar, tienda, vecinos, fichas de patrimonio y misiones. Todos los personajes son ficticios. */
import type { Mission } from '../systems/state'
export interface Item {
  id: string
  name: string
  price: number
  drunk?: number
  sub?: string
}
const I = (id: string, name: string, price: number, drunk = 0, sub = ''): Item => ({ id, name, price, drunk, sub })
const cafe = I('cafe', 'Café con leche', 1.6),
  canya = I('canya', 'Caña', 2.2, 0.18),
  aigua = I('aigua', 'Agua fresca', 1.5)
export const MENUS: Record<string, Item[]> = {
  forn: [
    { id: 'pages', name: 'Pan de payés', price: 2.6, sub: 'Media hogaza, corteza crujiente' },
    { id: 'coca', name: 'Coca de forner', price: 3.2, sub: 'Con azúcar y anís' },
    { id: 'croissant', name: 'Cruasán de mantequilla', price: 1.5 },
    { id: 'cafe', name: 'Café con leche', price: 1.6 },
  ],
  lacova: [
    I('vermut', 'Vermut de la casa con olivas', 3.5, 0.2, 'Lo que toca en la terraza'),
    canya,
    I('braves', 'Patatas bravas', 5.5),
    I('entrepa', 'Bocadillo de butifarra', 6),
    cafe,
    aigua,
  ],
  jackpot: [cafe, canya, I('bikini', 'Bikini', 4), I('refresc', 'Refresco', 2.2), aigua],
  hostalnou: [I('pizza', 'Pizza de la casa', 9.5), I('menu', 'Menú del día', 14), I('vi', 'Copa de vino del Bages', 3, 0.2), cafe, aigua],
  calmau: [cafe, I('croissant', 'Cruasán', 1.8), canya, I('truita', 'Bocadillo de tortilla', 5), aigua],
  elraco: [I('menu', 'Menú del día', 13.5), canya, cafe, aigua],
  braseria: [I('carn', 'Carne a la brasa', 13), I('vi', 'Copa de vino del Bages', 3, 0.2), cafe, aigua],
  refugi: [canya, I('entrepa', 'Bocadillo de lomo', 5.5), cafe, aigua],
  cafebures: [cafe, I('coca', 'Coca de vidrio', 2.5), I('refresc', 'Refresco', 2.2), aigua],
  caliu: [I('carn', 'Conejo a la brasa', 12.5), canya, cafe, aigua],
  xai: [I('carn', 'Costillas de cordero', 13.5), I('vi', 'Copa de vino del Bages', 3, 0.2), cafe, aigua],
}
export const SHOP: Record<string, { title: string; items: Item[] }> = {
  carn: {
    title: 'Mostrador de carne',
    items: [I('botifarra', 'Butifarra cruda', 3.9), I('pollastre', 'Pollo', 5.2), I('hamburguesa', 'Hamburguesas', 4.1)],
  },
  formatge: {
    title: 'Quesos y fiambre',
    items: [I('fuet', 'Fuet', 2.9), I('formatge', 'Queso tierno', 4.5), I('pernil', 'Jamón en lonchas', 5.8)],
  },
  peix: {
    title: 'Mostrador de pescado',
    items: [I('lluc', 'Merluza', 6.9), I('sardines', 'Sardinas', 3.4), I('gambes', 'Gambas', 8.2), I('musclos', 'Mejillones', 3.1)],
  },
  rebost: {
    title: 'Pan y despensa',
    items: [I('pa', 'Pan de payés', 2.4), I('oli', 'Aceite de oliva', 8.9), I('galetes', 'Galletas', 1.9)],
  },
  fruita: {
    title: 'Fruta y bebidas',
    items: [I('tomaquet', 'Tomates de colgar', 2.6), I('pomes', 'Manzanas', 2.2), I('aigua6', 'Pack de agua', 2.1)],
  },
  nevera: {
    title: 'Neveras',
    items: [I('iogurts', 'Yogures', 1.8), I('pizzafreda', 'Pizza refrigerada', 3.6)],
  },
}
/** Lo que piden los vecinos: tiene grabada su frase (src/audio/guion.ts). */
export const FAVORES = Object.entries(SHOP)
  .filter(([k]) => k !== 'nevera')
  .flatMap(([k, s]) => s.items.map(i => ({ ...i, peix: k === 'peix' })))
export const ITEM_NAME: Record<string, string> = Object.fromEntries(
  [
    { senglar: 'Estofado de jabalí', peixriu: 'Pescado del río', id: 'cigarret', name: 'Cigarrillos' },
    { id: 'esprai', name: 'Juego de espráis' },
    { id: 'pedra', name: 'Piedras' },
    { id: 'llauna', name: 'Latas vacías' },
    { id: 'petard', name: 'Petardos' },
    { id: 'dinamita', name: 'Cartuchos de barrenero' },
    { id: 'caramels', name: 'Caramelos de menta' },
    ...Object.values(SHOP).flatMap(s => s.items),
    ...Object.values(MENUS).flat(),
  ].map(i => [i.id, i.name]),
)
export const CHAT = [
  '¿Has visto cómo baja hoy el Llobregat? Después de la lluvia se pone marrón.',
  'Si vas a La Cova, pide el vermut fuera. Dentro también, pero fuera se está mejor.',
  'Dicen que por la noche hay quien se cuela en la piscina. Yo no he dicho nada.',
  'Desde el castillo se ve Montserrat entero. La subida se hace larga, eso sí.',
  'El viernes y el sábado por la noche hay fiesta. Y petardos, para disgusto del perro.',
  'Ojo con correr por la avenida, que la Guàrdia Municipal está muy atenta.',
  '¿Una partida de petanca? En la plaza siempre hay alguien esperando rival.',
  'El tren va con retraso. Bueno, el tren va, que ya es algo.',
  'Mi abuela trabajó en la colonia toda la vida. Entraba con catorce años.',
  'En la iglesia de la Bauma aún se ve hasta dónde llegó el agua en el 71.',
  'Busco piso en el pueblo, pero en cuanto sale uno ya está cogido.',
  'En el bonÀrea me lío siempre: voy a por pan y salgo con tres fuets.',
  'Si te has pasado con las cañas, deja el coche. Se vive más y sale más barato.',
  '¿Tú pescas? Aquí en el río, con paciencia, algo cae.',
  'El Pont Vell lleva siglos ahí y ni una grieta. Mi terraza, en cambio, tres años.',
  'Hoy hace bueno. Mañana ya veremos.',
]
export const XERRADA = [
  'Has vist com baixa avui el Llobregat? Quan plou es torna marró.',
  'Si vas a La Cova, demana el vermut a fora. A dins també, però a fora s’hi està millor.',
  'Des del castell es veu Montserrat sencer. La pujada es fa llarga, això sí.',
  'Divendres i dissabte a la nit hi ha festa. I petards, pobre gos.',
  'El tren va amb retard. Bé, el tren va, que ja és molt.',
  'La meva àvia va treballar tota la vida a la colònia. Hi va entrar amb catorze anys.',
  'Al bonÀrea sempre m’embolico: hi vaig a buscar pa i surto amb tres fuets.',
  'Si t’has passat amb les canyes, deixa el cotxe. Es viu més i surt més barat.',
  'El Pont Vell fa segles que és aquí i ni una esquerda. La meva terrassa, en canvi, tres anys.',
  'Avui fa bo. Demà ja ho veurem.',
]
/** Nombres de la gente de la calle, para que concuerden con la figura y con su voz. */
export const NOMBRE = {
  f: [
    'Maria',
    'Montserrat',
    'Núria',
    'Fatima',
    'Carme',
    'Laia',
    'Conxita',
    'Isabel',
    'Lourdes',
    'Rosa',
    'Aina',
    'Teresa',
    'Assumpta',
    'Sílvia',
    'Ona',
    'Yasmina',
    'Berta',
    'Pilar',
  ],
  m: [
    'Josep',
    'Jordi',
    'Andrés',
    'Marc',
    'Mohamed',
    'Xavi',
    'Gerard',
    'Eloi',
    'Pep',
    'Ramon',
    'Joan',
    'Hassan',
    'Miquel',
    'Nil',
    'Lluís',
    'Enric',
    'Biel',
    'Oriol',
  ],
}
/** Cada persona habla siempre la misma lengua: depende solo de su nombre. */
export const enCatalan = (n: string) => {
  let h = 7
  for (const c of n) h = (h * 31 + c.charCodeAt(0)) % 9973
  return h % 2 === 0
}
export const DOOR = {
  none: ['Nadie contesta. Se oye una tele al fondo.', 'No hay nadie en casa.', 'Un perro ladra, pero no abre.'],
  angry: [
    '¡Estaba durmiendo la siesta!',
    'Ya tenemos luz, gas y fibra. ¡Adiós!',
    '¿Otra vez tú? Que voy a llamar a la Guàrdia.',
    'Si es por el coche de la acera, no es mío.',
  ],
  chat: [
    '¡Hombre! ¿Tú eres de aquí? Me suena tu cara.',
    'Pasa, pasa… bueno, mejor no, que tengo el suelo mojado.',
    'Si buscas al del segundo, estará en La Cova.',
    '¿Vienes por lo de la fiesta mayor? Apúntame para bailar.',
    'Buenas. ¿Sabes si ya han abierto la piscina?',
  ],
  gift: [
    'Me han sobrado canelones. Toma, para un café.',
    'Has traído buen tiempo. Anda, cómprate algo.',
    'Pareces cansado. Toma, para un bocadillo.',
  ],
  favor: [
    '¿Me harías un favor? Necesito {i} del bonÀrea y tengo la pierna fatal.',
    'Estoy con la comida a medias y me falta {i}. ¿Me lo traes del bonÀrea?',
  ],
}
/** Frases sueltas de quien atiende o se cruza contigo. Están aquí, y no en cada sistema, porque también tienen grabación (src/audio/guion.ts). */
export const DICE = {
  pongo: '¿Qué te pongo?',
  tabaco: '¿Qué va a ser?',
  cestoVacio: 'Aún no llevas nada en el cesto. Elige en los mostradores y vuelve.',
  bolsa: '¿Bolsa? Gracias, ¡que vaya bien!',
  ventanilla: 'Buenos días. ¿En qué puedo ayudarle?',
  ventanillaMulta: 'Buenos días. Aquí consta una multa pendiente.',
  enRegla: 'Todo en regla. Que tenga un buen día.',
  hora: '¿Tú has visto qué hora es?',
  cambio: '¡Qué rapidez! Quédate el cambio.',
  pizza: '¡Por fin! Huele de maravilla.',
  vermut: '¡Salud! Dale las gracias a La Cova.',
  bolsas: 'Déjalo ahí, gracias. ¿Llevas los huevos?',
  notificacion: '¿Del Ajuntament? A ver qué quieren ahora.',
  piscinaNoche: '¡Hay alguien en la piscina! ¡Llamo a la Guàrdia!',
  piscinaDia: '¡Oye! ¡La entrada se paga!',
  ambulancia: '¡Una ambulancia, por favor!',
  atropello: ['¡Pero mira por dónde vas!', 'Ai! Que no em veus?', '¡Animal! ¡Que esto es un paso!'],
  dolor: ['¡Ay! ¿Pero qué haces?', 'Ai! Que et passa?'],
  insulto: [
    '¡Serás merluzo! ¡Ahora verás!',
    '¡Sinvergüenza! ¡A mí no me toques!',
    '¡Pedazo de alcornoque! ¿De qué vas?',
    'Tros de quòniam! Ara veuràs!',
    'Poca-solta! A mi no em toquis!',
  ],
  socorro: ['¡Socorro! ¡Que alguien llame a la Guàrdia!', '¡Déjame en paz!', "Auxili! M'està pegant!"],
  quieto: '¡Eh, usted! ¡Quieto ahí!',
  altoAhi: '¡Alto! ¡No corra!',
  espontaneo: '¡Atención, que hay un espontáneo en el campo!',
  robo: '¡Eh, eso no es tuyo!',
  tallerDentro: 'Déjalo ahí mismo, que le echo un ojo.',
  taller: '¿Qué le ha pasado esta vez?',
  farmacia: '¿Qué necesita?',
  guardiaMulta: 'Tienes multas pendientes. Se pueden pagar aquí o en el Ajuntament.',
  guardia: 'Todo tranquilo por aquí. Que siga así.',
  alto: [
    'Documentación, por favor.',
    'Bájese un momento, si es tan amable.',
    'Un momento, si es tan amable.',
    'Ya van dos avisos este mes.',
  ],
  altoMossos: 'Todas las salidas están cortadas. Acompáñenos.',
  altoEjercito: 'Está rodeado. Se acabó la carrera: queda en manos de la policía.',
  autobus: '¿Adónde vas?',
  muralista: 'El mural del año pasado lo hice yo. Tú ya vas camino de quitarme el puesto.',
  esprais: 'Vendo espráis para murales. Lo que hagas luego con ellos es cosa tuya: pintar sin permiso es vandalismo y la Guàrdia lo sabe.',
  gol: '¡Gol!',
  paradon: '¡Paradón!',
  descanso: 'Descanso y cambio de campo',
  final: 'Final del partido',
  ocupadoEs: 'Veo que ya andas con otro recado. Termínalo y hablamos.',
  ocupadoCa: 'Sembla que ja tens feina. Acaba-la i en parlem.',
}
export const OFFICE = [
  {
    q: '¿Qué puedo hacer en el pueblo?',
    a: 'Bañarse en la piscina, subir al castillo, jugar a la petanca… y los viernes y sábados por la noche, fiesta en la plaza.',
  },
  { q: 'Quiero empadronarme.', a: 'Traiga el DNI, el contrato, una factura y paciencia. O vuelva el martes, que está Ferran.' },
  { q: '¿Cuándo pasa el tren?', a: 'A su hora. Lo que no le puedo decir es a cuál.' },
]
export interface Heritage {
  id: string
  title: string
  text: string
  src: string
  /** Apartados de la ficha ampliada y su fuente. */ mas?: [string, string][]
  enlace?: [string, string]
}
export const HERITAGE: Heritage[] = [
  {
    id: 'bauma',
    title: 'Sagrada Família de la Bauma',
    text: 'Iglesia de la colonia textil de la Bauma, obra modernista del arquitecto Alexandre Soler i March. Se levantó entre 1905 y 1908.\nLa riada de 1971 la dañó gravemente y los propios vecinos la reconstruyeron. En la fachada, la línea azul recuerda aquella crecida.',
    src: 'Viquipèdia, «La Sagrada Família de la Bauma»',
    mas: [
      [
        'Una iglesia para la colonia',
        'La promovió Joan Vial para quienes trabajaban en la fábrica. Las obras empezaron en 1905 y la inauguró el obispo Torras i Bages el 3 de mayo de 1908.',
      ],
      [
        'El agua de 1971',
        'La crecida del Llobregat dejó su altura marcada en el muro. Vecinos y vecinas pusieron las manos para volver a abrirla.',
      ],
      [
        'Cómo está hoy',
        'El inventario de patrimonio, con datos de 2016, la describe cerrada por desprendimientos y con los vitrales tapiados. Su estado puede haber cambiado desde entonces.',
      ],
    ],
    enlace: ['Mapa de Patrimoni Cultural, Diputació de Barcelona', 'https://patrimonicultural.diba.cat/print/pdf/node/45117'],
  },
  {
    id: 'castell',
    title: 'Castell de Castellbell',
    text: 'Aparece documentado en el año 924 como Castelobello. Se alza sobre un peñasco rodeado por un meandro del Llobregat.\nEn 1719 lo mandó destruir su propio dueño, el segundo marqués de Castellbell, para que no lo ocuparan los miquelets. Es bien cultural de interés nacional.',
    src: 'Viquipèdia, «Castell de Castellbell»',
  },
  {
    id: 'pontvell',
    title: 'Pont Vell',
    text: 'Puente medieval en lomo de asno, de sillares de gres. Une las dos orillas del Llobregat a los pies del castillo.\nEn el siglo XVI se cobraba peaje por cruzarlo. Se restauró entre 1984 y 1987.',
    src: 'Catalunya Medieval, «Pont Vell»',
  },
  {
    id: 'vilar',
    title: 'Santa Maria del Vilar',
    text: 'Documentada ya en el siglo XI. El edificio actual es del XVIII, con una sola nave y cuatro capillas laterales.\nFue parroquia desde 1859 y el campanario se añadió hacia 1910.',
    src: 'Viquipèdia, «Santa Maria del Vilar»',
  },
  {
    id: 'casino',
    title: 'Casino Borràs',
    text: 'La colonia Borràs nació en 1876 y su Casino se inauguró en 1922. Desde entonces ha sido el teatro del pueblo y la casa de sus grupos escénicos.',
    src: 'Ajuntament de Castellbell i el Vilar; Arquitectura Catalana, «Colonia el Borràs»',
  },
]
export const TRIPS: Record<string, { t: string; price: number; hours: number; text: string }[]> = {
  renfe: [
    { t: 'Manresa, ida y vuelta', price: 6, hours: 3, text: 'Paseo por la Seu, un café en la plaza y de vuelta con el sol de cara.' },
    { t: 'Barcelona, ida y vuelta', price: 12, hours: 6, text: 'Mucha gente, mucho ruido. Al bajar en el Borràs respiras mejor.' },
  ],
  fgc: [
    {
      t: 'Monistrol de Montserrat, ida y vuelta',
      price: 5,
      hours: 3,
      text: 'Has visto las agujas de cerca. Desde abajo imponen todavía más.',
    },
  ],
}
export const MISSIONS: Mission[] = [
  {
    id: 'arrivada',
    title: 'Recién llegado',
    reward: 25,
    next: 'volant',
    steps: [
      { text: 'Entra en La Cova', on: 'enter', id: 'lacova' },
      { text: 'Pide algo en la barra', on: 'buy' },
      { text: 'Siéntate en una terraza', on: 'sit' },
      { text: 'Habla con un vecino', on: 'talk' },
    ],
  },
  {
    id: 'volant',
    title: 'Al volante',
    reward: 30,
    next: 'poble',
    steps: [
      { text: 'Sube a tu coche', on: 'drive' },
      { text: 'Llévalo al taller Santos Tyres', on: 'repair', id: 'taller' },
      { text: 'Completa un reparto del Hostal Nou', on: 'job', id: 'hostalnou' },
    ],
  },
  {
    id: 'poble',
    title: 'Vida de pueblo',
    reward: 60,
    steps: [
      { text: 'Date un baño', on: 'swim' },
      { text: 'Llama a tres puertas', on: 'knock', count: 3 },
      { text: 'Juega una partida de petanca', on: 'petanca' },
      { text: 'Sube al castillo y lee su ficha', on: 'card', id: 'castell' },
    ],
  },
]
/** Lugar al que apunta el minimapa en cada paso. */
export const STEP_PLACE: Record<string, string> = {
  'swim:': 'piscina',
  'repair:taller': 'taller',
  'job:hostalnou': 'hostalnou',
  'enter:lacova': 'lacova',
  'buy:': 'lacova',
  'sit:': 'lacova',
  'card:castell': 'castell',
  'petanca:': '@petanca',
  'drive:': '@car',
}
export const CREDITS =
  'Juego sin ánimo de lucro hecho por Rubén y ambientado en Castellbell i el Vilar. No es una obra oficial ni está vinculada al Ajuntament ni a los negocios que aparecen. Todos los personajes son ficticios.\nCalles, río y puntos de interés: © colaboradores de OpenStreetMap (ODbL). Tejados y árboles: Institut Cartogràfic i Geològic de Catalunya (CC BY 4.0). Edificios: Dirección General del Catastro. Relieve: Terrain Tiles, AWS Open Data (Mapzen). Texturas: Poly Haven (CC0). Personas y animaciones: Microsoft Rocketbox (MIT). Voces de los vecinos: sintéticas, generadas con Gemini; no imitan a nadie. Título: letras generadas con IA.'
