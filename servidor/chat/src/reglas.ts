/** Reglas puras del chat. Las comparten el servidor, que es quien decide, y el juego, que solo avisa antes. */
export const LARGO = 200,
  APODO = [3, 16] as const,
  ESPERA = 3000,
  AFORO = 100,
  DIAS = 7,
  FALLOS = 6,
  SILENCIO = 10 * 60000,
  AVISOS = 3
export type Motivo =
  'vacio' | 'largo' | 'enlace' | 'correo' | 'telefono' | 'insulto' | 'rapido' | 'repetido' | 'silencio' | 'apodo' | 'ocupado' | 'lleno'
export const TEXTO: Record<Motivo, string> = {
  vacio: 'Escribe algo antes de enviar.',
  largo: `Como máximo, ${LARGO} caracteres.`,
  enlace: 'No se pueden enviar enlaces.',
  correo: 'No compartas correos ni cuentas de redes.',
  telefono: 'No compartas números de teléfono.',
  insulto: 'Ese mensaje no se envía: cuida las palabras.',
  rapido: 'Espera tres segundos entre mensajes.',
  repetido: 'Ya has enviado ese mensaje.',
  silencio: 'Varias personas te han denunciado: no puedes escribir durante diez minutos.',
  apodo: `El apodo ha de tener entre ${APODO[0]} y ${APODO[1]} letras o números, sin datos personales ni insultos.`,
  ocupado: 'Ese apodo ya está en uso. Prueba con otro.',
  lleno: 'El chat está lleno. Vuelve en un rato.',
}
/** Quita caracteres invisibles o de control y espacios de más. */
export const limpia = (s: unknown) =>
  typeof s === 'string'
    ? s
        .normalize('NFC')
        .replace(/[\p{Cf}\p{Co}\p{Cn}\u115f\u1160\u3164]+/gu, '')
        .replace(/\p{Cc}+/gu, ' ')
        .replace(/\p{M}{3,}/gu, '')
        .replace(/\s+/gu, ' ')
        .trim()
    : ''
const sinTilde = (s: string) => s.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase()
// «Muy bien. Es que…» no es una dirección: las terminaciones que también son palabras solo cuentan pegadas al punto
const DOMINIO =
  /https?:|www\.|\w\/\/|[a-z0-9-]{2,}\.(?:com|es|cat|net|org|info|io|me|gg|tv|app|link|xyz|ru|co|eu|online|site|shop|ly|be)(?![a-zà-ÿ])|[a-z0-9-]{2,}\s*\.\s*(?:com|net|org)(?![a-zà-ÿ])|[a-z0-9-]{2,}\s*\(?\s*(?:punto|punt|dot)\s*\)?\s*(?:com|net|org|cat)(?![a-zà-ÿ])/i
const CORREO =
  /\S@\S+\.\S|@\s?(?:gmail|hotmail|outlook|yahoo|icloud)|(?:^|\s)@\w{3,}|\b(?:arroba|arrova)\b|\b(?:mi|meu|my)\s+(?:insta|instagram|ig|tiktok|snap|snapchat|discord|telegram|whatsapp|wasap)\b/i
const CIFRA = 'cero|zero|uno|una|un|dos|dues|tres|cuatro|quatre|cinco|cinc|seis|sis|siete|set|ocho|vuit|nueve|nou'
/** Un teléfono tiene al menos siete cifras seguidas, aunque se separen o se escriban con letra. */
function telefono(s: string) {
  const t = sinTilde(s)
  return /(?:\d[\s().,/_*-]*){7,}/.test(t) || new RegExp(`(?:\\b(?:${CIFRA}|\\d)\\b[\\s,.-]*){7,}`).test(t)
}
/** Formas en que se puede leer una palabra: cifras por letras y letras repetidas. */
function lecturas(s: string) {
  const t = sinTilde(s).replace(
      /[013457@$!€]/g,
      c => ({ 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', '@': 'a', $: 's', '!': 'i', '€': 'e' })[c]!,
    ),
    p = t.split(/[^a-zñç]+/).filter(Boolean),
    sueltas = (t.match(/(?:\b[a-zñç]\b[^a-zñç]*){3,}/g) ?? []).map(q => q.replace(/[^a-zñç]/g, ''))
  return [...p, ...sueltas].flatMap(q => [q, q.replace(/(.)\1+/g, '$1'), q.replace(/(.)\1{2,}/g, '$1$1')])
}
export function insulta(s: string, L: readonly string[]) {
  const V = new Set(L)
  return lecturas(s).some(p => V.has(p) || V.has(p.replace(/(?:es|s)$/, '')))
}
/** Revisa un mensaje. Devuelve el texto limpio o el motivo del rechazo. */
export function revisa(s: unknown, L: readonly string[] = []): { texto: string } | { motivo: Motivo } {
  const t = limpia(s)
  if (!t) return { motivo: 'vacio' }
  if ([...t].length > LARGO) return { motivo: 'largo' }
  if (DOMINIO.test(t)) return { motivo: 'enlace' }
  if (CORREO.test(t)) return { motivo: 'correo' }
  if (telefono(t)) return { motivo: 'telefono' }
  if (insulta(t, L)) return { motivo: 'insulto' }
  return { texto: t }
}
export function apodoValido(s: unknown, L: readonly string[] = []) {
  const t = limpia(s),
    n = [...t].length
  return n >= APODO[0] &&
    n <= APODO[1] &&
    /^[\p{Script=Latin}\d][\p{Script=Latin}\p{M}\d ·'’_-]*$/u.test(t) &&
    'texto' in revisa(t, L) &&
    !/\d{5,}/.test(t)
    ? t
    : null
}
/** Dos apodos se confunden si solo cambian tildes, mayúsculas o signos. */
export const igual = (a: string, b: string) => {
  const k = (s: string) => sinTilde(s).replace(/[^a-z0-9ñç]/g, '')
  return k(a) === k(b)
}
