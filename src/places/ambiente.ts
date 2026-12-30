/** Cuándo se llena cada local. El día 1 es viernes. */
const LLENOS: Record<string, Partial<Record<number, [number, number]>>> = {
  // viernes por la tarde, sábado y domingo desde el mediodía
  jackpot: { 0: [17, 24], 1: [12, 24], 2: [12, 24] },
  // sábado y domingo por la mañana
  lacova: { 1: [9, 13], 2: [9, 13] },
}
export function gentio(local: string, dia: number, hora: number) {
  const f = LLENOS[local]?.[(dia - 1) % 7]
  return !!f && hora >= f[0] && hora < f[1]
}
/** Personas en la puerta del Jackpot: ocho de media, según la hora; la mitad en calidad baja. */
export const corro = (dia: number, hora: number, calidad: number) =>
  gentio('jackpot', dia, hora) ? (calidad ? 7 + ((dia + Math.floor(hora)) % 3) : 4) : 0
