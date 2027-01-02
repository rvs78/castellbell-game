/** Dibujos de los objetos de la mochila y las tiendas. SVG propios, de 48 × 48. */
const p = (d: string, f: string, x = '') => `<path d="${d}" fill="${f}" ${x}/>`
const c = (x: number, y: number, r: number, f: string, ry = r) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${ry}" fill="${f}"/>`
const l = (d: string, s: string, w = 2) => `<path d="${d}" fill="none" stroke="${s}" stroke-width="${w}" stroke-linecap="round"/>`
const plato = c(24, 31, 20, '#dfe5e8', 9) + c(24, 30, 16, '#fbfcfc', 6.5)
const vaso = (f: string, espuma = '') => p('M15 10h18l-2 30H17z', '#d6e4ea') + p('M16 17h16l-1.6 21.5H17.5z', f) + espuma
const pez = (a: string, b: string, y = 24, s = 1) =>
  `<g transform="translate(24 ${y}) scale(${s}) translate(-24 -24)">` +
  p('M6 24c7-11 20-11 28 0-8 11-21 11-28 0z', a) +
  p('M8 26c8 7 18 7 25-2-8 5-17 6-25 2z', b) +
  p('M32 24l11-8-3 8 3 8z', a) +
  c(12, 22.5, 1.6, '#16203a') +
  '</g>'
const pan = (f: string) => p('M5 30c0-12 9-17 19-17s19 5 19 17c0 6-38 6-38 0z', f) + l('M15 18l5 7M23 16l4 8M31 17l4 7', '#f0d3a0', 2.5)
const bocadillo = (x: string) => p('M5 22c2-9 36-9 38 0z', '#d79b52') + p('M4 22h40v5H4z', x) + p('M5 27h38c0 9-38 9-38 0z', '#c98a45')
const D: Record<string, string> = {
  puno:
    p('M12 22h25v11c0 6-4 9-9 9h-8c-5 0-8-4-8-9z', '#f1c7a3') +
    [11, 18, 25, 32]
      .map(
        (x, i) =>
          `<rect x="${x}" y="${[13, 10, 11, 14][i]}" width="7.4" height="${[15, 18, 17, 14][i]}" rx="3.6" fill="#f6d3b3" stroke="#a9693f" stroke-width="1.6"/>`,
      )
      .join('') +
    l('M12 31c6-3 13-3 17 1', '#a9693f', 2.4),
  bate: l('M10 40L20 29', '#8d5a33', 4) + l('M20 29L37 10', '#d3a768', 8),
  tirachinas:
    l('M24 44V27M24 27C14 24 14 16 14 9M24 27C34 24 34 16 34 9', '#8a5a33', 5) +
    l('M14 10C18 20 30 20 34 10', '#c0392b', 2.5) +
    c(24, 18, 3, '#cfd6da'),
  pistola: p('M6 14h35v9H25l-2 5h-5l-4 14H6l4-16-4-3z', '#4b5157') + p('M6 14h35v4H6z', '#6b7379') + l('M23 23c1 4-1 6-4 6', '#2a2d31'),
  revolver:
    p('M16 15h28v5H28v6h-9z', '#6b7379') +
    c(23, 20, 6, '#8b9399') +
    p('M16 15l5 11-6 16H6l5-17z', '#7a4a2a') +
    l('M14 14l-3-4', '#4b5157', 3),
  pedra: p('M7 31l6-13 12-5 13 8 3 12-10 6H14z', '#8d8a82') + p('M13 18l12-5 13 8-14 3z', '#aaa79e'),
  llauna: p('M15 9h18v31H15z', '#c23b32') + c(24, 9, 9, '#d5dadd', 3) + c(24, 40, 9, '#9aa1a5', 3) + p('M15 20h18v8H15z', '#f3efe6'),
  petard:
    [10, 21, 32]
      .map(x => p(`M${x} 18h8v24h-8z`, '#c62f2b') + p(`M${x} 27h8v5h-8z`, '#e8b93c') + l(`M${x + 4} 18c0-5 3-5 4-9`, '#8d8a82', 1.8))
      .join('') + c(18, 8, 2.5, '#ffb347'),
  dinamita:
    [11, 20, 29].map(x => p(`M${x} 15h8v29h-8z`, '#b8372c')).join('') +
    p('M9 21h30v4H9zM9 34h30v4H9z', '#2b2a28') +
    l('M24 15c0-7 8-3 10-10', '#8d8a82', 2) +
    c(35, 5, 3, '#ffb347'),
  escopeta: l('M20 25L45 12', '#4b5157', 4) + l('M22 27L34 21', '#7a4a2a', 6) + p('M3 33l16-10 4 6-13 11z', '#7a4a2a'),
  rifle: l('M18 26L45 14', '#33373b', 2.5) + p('M3 35l14-11 16-6 2 4-15 8-10 10z', '#7a4a2a') + l('M19 18l13-6', '#33373b', 4),
  esprai:
    '<path d="M15 20h18v23H15z" fill="#d8352a"/><path d="M15 27h18v8H15z" fill="#f4c22b"/><path d="M18 14h12l3 6H15z" fill="#c9ced2"/><path d="M21 8h6v6h-6z" fill="#17181a"/>',
  senglar: plato + c(24, 27, 13, '#6e3d22', 5.5) + c(19, 26, 4, '#a5633a', 3) + c(28, 28, 4.5, '#8b4c2a', 3) + c(24, 25, 2.5, '#e08a3c'),
  peixriu: plato + pez('#8d7446', '#d8c79a', 26, 0.75),
  cesta:
    p('M6 22h36l-5 20H11z', '#b98a4e') +
    l('M10 22C12 4 36 4 38 22', '#8f6430', 3) +
    l('M9 29h30M10 36h28', '#8f6430') +
    p('M14 22c4-9 12-9 14 0z', '#9aa3a0'),
  cana: l('M8 42L40 6', '#26323f', 3) + l('M40 6v24', '#9fb0b8', 1.5) + c(14, 34, 4, '#c22f2b') + c(40, 32, 3, '#d9362b'),
  botifarra: l('M9 14c0 22 30 22 30 0', '#b9614e', 11) + l('M9 14c0 22 30 22 30 0', '#d08370', 3),
  pollastre: c(22, 25, 15, '#d9974f', 12) + c(18, 21, 6, '#e9b573', 4) + l('M34 30l8 7', '#d9974f', 7) + c(42, 38, 3, '#f6eee0'),
  hamburguesa:
    p('M7 21c0-14 34-14 34 0z', '#d79a50') +
    p('M5 21h38v4H5z', '#6f9a4c') +
    p('M6 25h36v7H6z', '#6b3a28') +
    p('M7 32h34c0 8-34 8-34 0z', '#c98a45'),
  carn: plato + p('M12 27c1-9 22-11 25-2 1 6-24 9-25 2z', '#8b4a35') + l('M18 28l4-7M25 28l4-7', '#5b2c1e'),
  lluc: pez('#9fb0b8', '#e8eef0', 24, 1.1),
  sardines: pez('#6f8fa6', '#dfe8ec', 14, 0.8) + pez('#7d9bb0', '#dfe8ec', 25, 0.8) + pez('#6f8fa6', '#dfe8ec', 36, 0.8),
  gambes:
    l('M34 12c-22-4-28 22-8 26', '#e58a66', 8) +
    l('M14 22l8 3M16 30l8-3M27 13l2 8', '#c9684a') +
    l('M34 12l9-5M34 13l10 0', '#e58a66', 1.5) +
    p('M25 34l12 1-9 8z', '#e58a66'),
  musclos:
    p('M8 30c0-14 14-20 18-18 0 12-6 22-18 18z', '#2b3550') +
    p('M22 38c2-14 16-18 20-15-1 11-10 19-20 15z', '#364262') +
    p('M25 36c3-9 10-12 15-11-2 7-8 12-15 11z', '#e79a4c'),
  fuet: l('M10 38L38 10', '#8a3a34', 9) + l('M12 34L34 12', '#d9c3b4', 2) + l('M38 10l4-5', '#e9dcc0', 2),
  formatge: p('M5 30l30-17 8 9v14H5z', '#f0c350') + p('M5 30h38v6H5z', '#dba632') + c(18, 33, 2.5, '#c68f22') + c(31, 27, 3, '#dba632'),
  pernil: plato + p('M11 28c4-10 12 0 14-4s10-4 12 2-22 9-26 2z', '#b8433f') + l('M14 27c5-5 8 1 12-2s6-2 8 1', '#f0c9bd'),
  pa: pan('#c07f3a'),
  pages: pan('#b0702f'),
  coca: p('M4 28c0-9 40-9 40 0s-40 9-40 0z', '#d79a50') + [12, 20, 28, 36].map((x, i) => c(x, 26 + (i % 2) * 4, 2, '#fff6de')).join(''),
  croissant: p('M4 33c0-20 40-20 40 0-5-8-9-9-12-8l-4 5h-8l-4-5c-3-1-7 0-12 8z', '#cf8a3e') + l('M17 24l-2-7M31 24l2-7', '#9c5f22'),
  galetes:
    c(18, 26, 13, '#cf9a55') +
    c(33, 28, 11, '#dcae6e') +
    [
      [14, 22],
      [21, 28],
      [17, 32],
      [33, 24],
      [37, 31],
    ]
      .map(q => c(q[0], q[1], 1.8, '#5b3420'))
      .join(''),
  tomaquet: c(18, 28, 11, '#c93a2c', 10) + c(33, 30, 9, '#d9503c', 8) + l('M18 19l-3-5M18 19l5-4M33 23l2-5', '#4f7a3c', 2.5),
  pomes: c(19, 28, 11, '#b7332d') + c(33, 30, 9, '#7fae42') + l('M19 18l2-7M33 22l1-6', '#5b4226', 2.5),
  aigua6: [8, 19, 30].map(x => p(`M${x + 2} 10h5v5l3 5v22h-11V20l3-5z`, '#9fcbe0') + p(`M${x - 1} 25h11v8h-11z`, '#2c55b4')).join(''),
  aigua: vaso('#a9d6ea'),
  refresc: vaso('#8a4a22') + l('M27 14l5-9', '#c22f2b', 2.5),
  canya: vaso('#e2a52f', p('M14 11c3-5 17-5 20 0v7H15z', '#fffaf0')),
  vermut: p('M12 14h24l-3 24H15z', '#d6e4ea') + p('M13 22h22l-2 14H15z', '#7d2a20') + c(27, 22, 4, '#7d8f3a'),
  vi:
    p('M15 8h18c1 13-4 17-9 17S14 21 15 8z', '#d6e4ea') +
    p('M15.5 14h17c-1 7-5 9.5-8.5 9.5S16 21 15.5 14z', '#7a1f33') +
    l('M24 25v14M16 40h16', '#aebfc8', 2.5),
  cafe:
    p('M9 18h24v12c0 9-24 9-24 0z', '#f4f1ea') +
    c(21, 18, 12, '#7b4b2a', 3.5) +
    l('M33 21c8-1 8 9 0 9', '#f4f1ea', 3) +
    l('M17 11c-2-3 2-4 0-7M25 11c-2-3 2-4 0-7', '#9fb0b8', 1.5),
  braves:
    plato +
    [
      [15, 26],
      [23, 24],
      [31, 27],
      [20, 30],
      [28, 31],
    ]
      .map(q => p(`M${q[0] - 4} ${q[1] - 3}h8v6h-8z`, '#e6b04c'))
      .join('') +
    l('M14 25c6-4 14 4 20 0', '#c33d25', 3.5),
  entrepa: bocadillo('#8a4a35'),
  truita: bocadillo('#f0c440'),
  bikini: p('M6 34L24 10l18 24z', '#d9a45c') + p('M10 34h28l-3 5H13z', '#f0c440') + l('M17 27l12-3', '#a5692e'),
  pizza:
    p('M24 42L7 13c10-7 24-7 34 0z', '#e6b04c') +
    p('M7 13c10-7 24-7 34 0l-2 4c-9-6-21-6-30 0z', '#b8752f') +
    c(20, 20, 3, '#c33d25') +
    c(29, 21, 3, '#c33d25') +
    c(24, 30, 3, '#c33d25'),
  pizzafreda:
    p('M5 9h38v30H5z', '#e9ecec') +
    c(24, 24, 12, '#e6b04c') +
    c(24, 24, 9.5, '#c9552f') +
    c(20, 21, 2.5, '#f4ead0') +
    c(28, 26, 2.5, '#f4ead0'),
  iogurts:
    p('M6 18h16l-2 22H8z', '#f4f1ea') +
    p('M26 18h16l-2 22H28z', '#f4f1ea') +
    p('M5 14h18v5H5zM25 14h18v5H25z', '#7ab8cf') +
    c(14, 29, 3.5, '#c9405a') +
    c(34, 29, 3.5, '#c9405a'),
  menu: plato + c(18, 28, 6, '#d9974f', 4) + p('M25 26h11v5H25z', '#6f9a4c') + l('M4 16v22M44 16v22', '#8d9aa3', 2.5),
  oli: p('M20 5h8v8l5 7v23H15V20l5-7z', '#5f7a35') + p('M15 26h18v10H15z', '#f1e9c8'),
  cigarret:
    p('M10 14h28v28H10z', '#e9e6df') +
    p('M10 14h28v9H10z', '#6d7276') +
    [15, 21, 27].map(x => p(`M${x} 5h5v11h-5z`, '#fff') + p(`M${x} 5h5v4h-5z`, '#d79b52')).join(''),
  municion:
    p('M5 18h38v23H5z', '#4c5b32') +
    p('M3 13h42v7H3z', '#64763f') +
    p('M14 25h20v10H14z', '#f4b730') +
    [18, 24, 30].map(x => l(`M${x} 28v4`, '#37432a', 2.6)).join(''),
  caramels: p('M7 17l9 7-9 7zM41 17l-9 7 9 7z', '#8fd0c0') + c(24, 24, 11, '#4fb39c', 9) + l('M18 20l12 8', '#e6fffa', 3),
  Venda: c(24, 24, 15, '#f2efe6') + c(24, 24, 5, '#cfc8b8') + l('M24 12a12 12 0 0 1 12 12', '#cfc8b8'),
  Botiquín: p('M6 15h36v25H6z', '#c22f2b') + p('M17 9h14v6H17z', '#8c1f1c') + p('M21 20h6v5h5v6h-5v5h-6v-5h-5v-6h5z', '#fff'),
  'Vida extra': p('M24 41C2 25 10 8 24 17 38 8 46 25 24 41z', '#c22f2b'),
}
/** Dibujo de un objeto; si no lo hay, un paquete. */
export const dibujo = (id: string) =>
  `<svg viewBox="0 0 48 48" aria-hidden="true">${D[id] ?? p('M7 15l17-8 17 8v20l-17 8-17-8z', '#c9a66b') + l('M7 15l17 8 17-8M24 23v20', '#8f6f3e')}</svg>`
