// Quita de las texturas las marcas y dibujos reconocibles, tapándolos con tela de al lado. Uso: node sin-marcas.mjs <carpeta public/people>
import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer'
import sharp from 'sharp'
await MeshoptDecoder.ready
await MeshoptEncoder.ready
const io = new NodeIO()
    .registerExtensions(ALL_EXTENSIONS)
    .registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder }),
  P = process.argv[2]
// [x, y, ancho, alto, desplazamiento de la tela que se copia]
const Z = {
  Male_Adult_17: [[262, 251, 26, 18, 28, -7]],
  Male_Adult_09: [
    [272, 397, 38, 34, -46, 0],
    [224, 270, 74, 78, 0, 80],
  ],
}
for (const [id, l] of Object.entries(Z)) {
  const f = `${P}/${id}.low.glb`,
    d = await io.read(f),
    t = d
      .getRoot()
      .listMaterials()
      .find(m => /body/.test(m.getName()))
      .getBaseColorTexture(),
    { data, info } = await sharp(Buffer.from(t.getImage())).raw().toBuffer({ resolveWithObject: true }),
    C = info.channels,
    W = info.width,
    S = () => Buffer.from(data)
  for (const [x, y, w, h, dx, dy] of l) {
    const src = S()
    for (let j = 0; j < h; j++)
      for (let i = 0; i < w; i++) {
        const e = Math.min(1, Math.min(i, j, w - 1 - i, h - 1 - j) / 5),
          o = ((y + j) * W + x + i) * C,
          q = ((y + j + dy) * W + x + i + dx) * C
        for (let k = 0; k < 3; k++) data[o + k] = Math.round(src[o + k] * (1 - e) + src[q + k] * e)
      }
  }
  t.setImage(new Uint8Array(await sharp(data, { raw: info }).webp({ quality: 90 }).toBuffer())).setMimeType('image/webp')
  await io.write(f, d)
  await sharp(data, { raw: info }).png().toFile(`${process.argv[3]}/${id}.png`)
}
