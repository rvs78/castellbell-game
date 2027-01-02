/** Tipos de listas.js para el juego, que se compila sin leer JavaScript. Los valores se comprueban al ejecutar, con `valido`. */
export type Suceso =
  | 'visita'
  | 'dis'
  | 'nav'
  | 'idi'
  | 'sitio'
  | 'ref'
  | 'app'
  | 'gpu'
  | 'cal'
  | 'fps'
  | 'partida'
  | 'mision'
  | 'encargo'
  | 'final'
  | 'juego'
  | 'fallo'
  | 'baja'
export type Par = [Suceso, string]
export type Aparato = 'movil' | 'tableta' | 'pc'
export interface Envio {
  s: string
  d: Aparato
  t: number
  e: Par[]
  n?: string
}
export const SUCESOS: Readonly<Record<Suceso, readonly string[]>>
export const SENAL: RegExp
export const MAXIMO: number
export const LARGO: number
export function nombre(x: unknown): string
export function valido(t: unknown, v: unknown): boolean
export function limpia(x: unknown): Envio | null
export function campo(p: Par): string
