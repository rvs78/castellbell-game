import * as THREE from 'three'
import { WorldMap, rnd } from './map'
import { Geo, flat } from './geo'
import { night } from './town'

function pine() {
  const g = new Geo(); g.cyl(.13, .22, 3, 0, 1.5, 0, '#7a5a42', 5)
  g.ball(1.7, 0, 4.1, 0, '#5f7f3f', 1, .72, 1, 0, 0); g.ball(1.15, .9, 3.4, .4, '#557538', 1, .7, 1, 0, 0); g.ball(1.1, -.7, 4.9, -.3, '#6d8e48', 1, .75, 1, 0, 0)
  return g.build()
}
/** Copa simplificada para los sectores lejanos. */
function far() { const g = new Geo(); g.ball(1.9, 0, 4.05, 0, '#5f7f3f', 1, .85, 1, 0, 0); g.box(.3, 3, .3, 0, 1.5, 0, '#7a5a42'); return g.build() }
/** Pinar mediterráneo: solo se instancian los sectores próximos. */
export class Forest {
  group = new THREE.Group(); private cells = new Map<string, THREE.InstancedMesh | null>(); private geo = pine(); private low = far(); private S = 128
  constructor(private map: WorldMap) {}
  update(x: number, z: number, quality: number) {
    const R = quality > 1 ? 3 : quality > 0 ? 2 : 1, ci = Math.floor(x / this.S), cj = Math.floor(z / this.S); let made = 0
    for (const [k, m] of this.cells) { const [i, j] = k.split(',').map(Number); if (!m) continue; const d = Math.max(Math.abs(i - ci), Math.abs(j - cj)); m.visible = d <= R; m.geometry = d < 2 && quality > 0 ? this.geo : this.low; m.castShadow = d < 1 && quality > 1 }
    for (let r = 0; r <= R; r++) for (let i = ci - r; i <= ci + r; i++) for (let j = cj - r; j <= cj + r; j++) {
      const k = `${i},${j}`; if (this.cells.has(k)) continue; if (made++ > 0) return; this.cells.set(k, this.make(i, j))
    }
  }
  private make(ci: number, cj: number) {
    const m4: THREE.Matrix4[] = [], S = this.S, step = 9
    for (let i = 0; i < S / step; i++) for (let j = 0; j < S / step; j++) {
      const n = ci * 131 + cj * 977 + i * 17.3 + j * 5.7, x = ci * S + (i + rnd(n)) * step, z = cj * S + (j + rnd(n + 1)) * step
      if (!this.map.inside(x, z, 10)) continue
      const c = this.map.classAt(x, z); if (!(c === 0 && rnd(n + 2) < .72) && !(c === 1 && rnd(n + 2) < .1)) continue
      let near = false; for (const [a, b] of [[4, 0], [-4, 0], [0, 4], [0, -4]]) { const q = this.map.classAt(x + a, z + b); if (q === 7 || q === 8 || q === 2 || q === 4) near = true }
      if (near || this.map.slope(x, z) > 1.1 || this.map.deckAt(x, z) > 0) continue
      const s = .75 + rnd(n + 3) * .85
      m4.push(new THREE.Matrix4().compose(new THREE.Vector3(x, this.map.terrain(x, z) - .2, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), rnd(n + 4) * 6.3), new THREE.Vector3(s, s * (.85 + rnd(n + 5) * .4), s)))
    }
    if (!m4.length) return null
    const m = new THREE.InstancedMesh(this.geo, flat, m4.length); m4.forEach((q, i) => m.setMatrixAt(i, q)); m.computeBoundingSphere(); this.group.add(m); return m
  }
}

/** Cielo, sol y ciclo de día y noche. */
export class Sky {
  sun = new THREE.DirectionalLight('#fff', 2); hemi = new THREE.HemisphereLight('#cfe3ff', '#8b7a5c', 1); dome: THREE.Mesh
  fog = new THREE.Fog('#cfdde6', 250, 4200); private u = { top: { value: new THREE.Color() }, bot: { value: new THREE.Color() }, sun: { value: new THREE.Vector3(0, 1, 0) }, night }
  constructor(scene: THREE.Scene) {
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(9000, 24, 12), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: this.u,
      vertexShader: 'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec3 d;uniform vec3 top,bot,sun;uniform float night;float h(vec3 p){return fract(sin(dot(p,vec3(12.9,78.2,37.7)))*43758.5);}
      void main(){vec3 n=normalize(d);float y=max(n.y,0.);vec3 c=mix(bot,top,pow(y,.55));float s=max(dot(n,normalize(sun)),0.);c+=vec3(1.,.8,.5)*(pow(s,350.)*1.4+pow(s,9.)*.18)*(1.-night);
      c+=step(.9975,h(floor(n*130.)))*night*smoothstep(.02,.3,y)*.8;gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
      }` }))
    this.dome.renderOrder = -10; this.dome.frustumCulled = false
    this.sun.castShadow = true; this.sun.shadow.mapSize.set(1024, 1024); const c = this.sun.shadow.camera; c.left = c.bottom = -45; c.right = c.top = 45; c.near = 1; c.far = 260; this.sun.shadow.bias = -.0012; this.sun.shadow.normalBias = .06
    scene.fog = this.fog; scene.add(this.dome, this.sun, this.sun.target, this.hemi)
  }
  /** hora: 0–24 */
  update(hour: number, p: THREE.Vector3) {
    const a = ((hour - 6.2) / 14.2) * Math.PI, day = THREE.MathUtils.smoothstep(Math.sin(a), -.06, .28) * (hour > 5 && hour < 22 ? 1 : 0), gold = Math.max(0, 1 - Math.abs(Math.sin(a) - .12) / .28) * day
    night.value = 1 - day
    const t = this.u.top.value.set('#0c1733').lerp(new THREE.Color('#4a93cf'), day), b = this.u.bot.value.set('#25324f').lerp(new THREE.Color('#d5e6ec'), day).lerp(new THREE.Color('#f3b27a'), gold * .75); void t
    const dir = day > .02 ? new THREE.Vector3(Math.cos(a), Math.max(.12, Math.sin(a)), .45) : new THREE.Vector3(-.4, .8, .3)
    dir.normalize(); this.u.sun.value.copy(dir)
    this.sun.color.set('#9db4e8').lerp(new THREE.Color('#fff1d6'), day).lerp(new THREE.Color('#ffb070'), gold * .7); this.sun.intensity = .5 + day * 2.1
    this.hemi.intensity = .75 + day * .75; this.hemi.color.set('#6377ad').lerp(new THREE.Color('#d6e8ff'), day)
    this.sun.position.copy(p).addScaledVector(dir, 130); this.sun.target.position.copy(p); this.fog.color.copy(b); this.dome.position.copy(p)
  }
}
