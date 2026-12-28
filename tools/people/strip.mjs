// Uso: node strip.mjs <carpeta GLB low de rocketbox-threejs> <destino> <Personaje…> (necesita @gltf-transform/core, extensions, functions, meshoptimizer y sharp)
import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS, EXTMeshoptCompression } from '@gltf-transform/extensions'
import { prune, dedup, textureCompress, meshopt } from '@gltf-transform/functions'
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer'
import sharp from 'sharp'
import fs from 'node:fs'
await MeshoptDecoder.ready
await MeshoptEncoder.ready
const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder })
const [src, out, ...ids] = process.argv.slice(2)
fs.mkdirSync(out, { recursive: true })
let tot = 0
for (const id of ids) {
  const d = await io.read(`${src}/${id}.low.glb`),
    r = d.getRoot()
  let tri = 0,
    pr = 0
  for (const m of r.listMeshes()) {
    m.setWeights([])
    const e = m.getExtras()
    delete e.targetNames
    m.setExtras(e)
    for (const p of m.listPrimitives()) {
      for (const t of p.listTargets()) {
        p.removeTarget(t)
        t.dispose()
      }
      pr++
      tri += p.getIndices().getCount() / 3
    }
  }
  for (const n of r.listNodes()) n.setWeights([])
  await d.transform(
    prune(),
    dedup(),
    textureCompress({ encoder: sharp, targetFormat: 'webp', slots: /normal|metallic|occlusion/i, resize: [256, 256], quality: 80 }),
    meshopt({ encoder: MeshoptEncoder, level: 'high' }),
  )
  await io.write(`${out}/${id}.low.glb`, d)
  const s = fs.statSync(`${out}/${id}.low.glb`).size
  tot += s
  console.log(
    id,
    ((s / 1024) | 0) + 'KB',
    tri + ' tri',
    pr + ' prim',
    r
      .listTextures()
      .map(t => (t.getSize() ?? []).join('x'))
      .join(' '),
  )
}
console.log('total MB', (tot / 1e6).toFixed(1))
