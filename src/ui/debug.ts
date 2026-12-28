import type { Game } from '../game'
import { $, el } from './ui'
/** Contador de rendimiento con ?debug y exportación del mapa a GLB en desarrollo. */
export function debug(g: Game) {
  const d = $('#debug')
  d.hidden = false
  setInterval(() => {
    const i = g.r.info.render
    d.textContent = `${Math.round(g.fps)} fps  cal ${g.quality}  ${i.calls} llamadas  ${Math.round(i.triangles / 1000)}k tri\n${g.x.toFixed(0)}, ${g.y.toFixed(0)}, ${g.z.toFixed(0)}`
  }, 500)
  if (!import.meta.env.DEV) return
  const b = el('button', 'round', 'GLB')
  b.style.cssText = 'position:fixed;left:200px;top:10px;font-size:12px;z-index:9'
  b.setAttribute('aria-label', 'Exportar el mapa a GLB')
  document.body.append(b)
  b.onclick = async () => {
    const { GLTFExporter } = await import('three/examples/jsm/exporters/GLTFExporter.js'),
      o = (await new GLTFExporter().parseAsync(g.mapGroup, { binary: true, onlyVisible: true })) as ArrayBuffer,
      a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([o], { type: 'model/gltf-binary' }))
    a.download = 'castellbell.glb'
    a.click()
  }
}
