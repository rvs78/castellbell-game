import * as THREE from 'three'
import { WorldMap, rnd } from './map'
import { flora } from './detail'
import { night } from './town'

/** Pinar mediterráneo: solo se instancian los sectores próximos. */
export class Forest {
  group = new THREE.Group()
  private cells = new Map<string, THREE.InstancedMesh | null>()
  private geo = flora.near
  private low = flora.far
  private S = 128
  private sector = ''
  constructor(private map: WorldMap) {}
  update(x: number, z: number, quality: number) {
    const R = quality > 1 ? 3 : quality > 0 ? 2 : 1,
      ci = Math.floor(x / this.S),
      cj = Math.floor(z / this.S)
    let made = 0
    // El nivel de detalle solo cambia al cruzar el límite de sector o ajustar calidad.
    const sector = ci + ':' + cj + ':' + quality
    if (this.sector === sector) return
    for (const [k, m] of this.cells) {
      const [i, j] = k.split(',').map(Number)
      if (!m) continue
      const d = Math.max(Math.abs(i - ci), Math.abs(j - cj))
      m.visible = d <= R
      m.geometry = d < quality ? this.geo : this.low
      m.castShadow = d < 1 && quality > 0
    }
    for (let r = 0; r <= R; r++)
      for (let i = ci - r; i <= ci + r; i++)
        for (let j = cj - r; j <= cj + r; j++) {
          const k = `${i},${j}`
          if (this.cells.has(k)) continue
          if (made++ > 0) {
            this.sector = ''
            return
          }
          this.cells.set(k, this.make(i, j))
        }
    if (!made) this.sector = sector
  }
  private make(ci: number, cj: number) {
    const m4: THREE.Matrix4[] = [],
      S = this.S,
      step = 9
    for (let i = 0; i < S / step; i++)
      for (let j = 0; j < S / step; j++) {
        const n = ci * 131 + cj * 977 + i * 17.3 + j * 5.7,
          x = ci * S + (i + rnd(n)) * step,
          z = cj * S + (j + rnd(n + 1)) * step
        if (!this.map.enMapa(x, z, 10) || this.map.fino?.en(x, z)) continue
        const c = this.map.classAt(x, z)
        if (!(c === 0 && rnd(n + 2) < 0.72) && !(c === 1 && rnd(n + 2) < 0.1)) continue
        let near = false
        for (const [a, b] of [
          [4, 0],
          [-4, 0],
          [0, 4],
          [0, -4],
        ]) {
          const q = this.map.classAt(x + a, z + b)
          if (q === 7 || q === 8 || q === 2 || q === 4) near = true
        }
        if (near || this.map.slope(x, z) > 1.1 || this.map.deckAt(x, z) > 0) continue
        const s = 0.75 + rnd(n + 3) * 0.85
        m4.push(
          new THREE.Matrix4().compose(
            new THREE.Vector3(x, this.map.terrain(x, z) - 0.2, z),
            new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), rnd(n + 4) * 6.3),
            new THREE.Vector3(s, s * (0.85 + rnd(n + 5) * 0.4), s),
          ),
        )
      }
    const T = this.map.orto.trees // árboles del casco urbano, en su sitio
    for (let i = 0; i < T.length; i += 3) {
      const x = T[i],
        z = T[i + 1]
      if (Math.floor(x / S) !== ci || Math.floor(z / S) !== cj) continue
      const k = this.map.classAt(x, z)
      if (
        k === 0 ||
        k === 4 ||
        this.map.slope(x, z) > 0.8 ||
        (!this.map.orto.fijos?.has(x) && this.map.blocked(x, z, 0.6, this.map.terrain(x, z) + 0.5))
      )
        continue
      const s = (T[i + 2] / 40) * (0.75 + rnd(i) * 0.3)
      m4.push(
        new THREE.Matrix4().compose(
          new THREE.Vector3(x, this.map.terrain(x, z) - 0.1, z),
          new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), rnd(i + 4) * 6.3),
          new THREE.Vector3(s, s, s),
        ),
      )
    }
    if (!m4.length) return null
    const m = new THREE.InstancedMesh(this.low, flora.mat, m4.length)
    m4.forEach((q, i) => m.setMatrixAt(i, q))
    m.computeBoundingSphere()
    this.group.add(m)
    return m
  }
}

/** Cielo, sol y ciclo de día y noche. */
export class Sky {
  sun = new THREE.DirectionalLight('#fff', 2)
  hemi = new THREE.HemisphereLight('#cfe3ff', '#8b7a5c', 1)
  dome: THREE.Mesh
  fog = new THREE.Fog('#cfdde6', 250, 4200)
  private u = {
    top: { value: new THREE.Color() },
    bot: { value: new THREE.Color() },
    sun: { value: new THREE.Vector3(0, 1, 0) },
    night,
    disc: { value: 1 },
    fino: { value: 0 },
    T: { value: 0 },
    tint: { value: new THREE.Color() },
  }
  private env = new THREE.Scene()
  private pm: THREE.PMREMGenerator
  private envT: THREE.WebGLRenderTarget | null = null
  private envH = -9
  warm = 0
  /** Niebla del río, de 0 a 1: espesa al amanecer, menos al atardecer y casi nada a mediodía. */ bruma = 0
  constructor(
    private scene: THREE.Scene,
    r: THREE.WebGLRenderer,
  ) {
    this.pm = new THREE.PMREMGenerator(r)
    this.dome = new THREE.Mesh(
      new THREE.SphereGeometry(9000, 24, 12),
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
        uniforms: this.u,
        vertexShader: 'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader: `varying vec3 d;uniform vec3 top,bot,sun,tint;uniform float night,disc,T,fino;float h(vec3 p){return fract(sin(dot(p,vec3(12.9,78.2,37.7)))*43758.5);}
      float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
      float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*vn(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}
      void main(){vec3 n=normalize(d),S=normalize(sun);float y=max(n.y,0.),s=max(dot(n,S),0.);vec3 c=mix(bot,top,pow(y,.48));
        c+=tint*(mix(pow(s,900.)*28.,pow(s,70000.)*20.+pow(s,1800.)*.35,fino)*disc+pow(s,60.)*mix(.35,.12,fino)+pow(s,7.)*.16)*(1.-night);
        if(n.y>.015){vec2 p=n.xz/(n.y+.16)*1.5+vec2(T*.0035,T*.002);float k=fb(p+fb(p*.6)*.7),cv=smoothstep(.50,.78,k),l=smoothstep(.0,.16,k-fb(p+S.xz*.14+fb(p*.6)*.7)+.06);
          vec3 cl=mix(bot*.72+.05,tint*1.15+.12,l)*(1.-night*.93)+pow(s,12.)*tint*.4*(1.-night);c=mix(c,cl,cv*.82*smoothstep(.015,.2,n.y));}
        c+=step(.9975,h(floor(n*130.)))*night*(1.-fino)*smoothstep(.02,.3,y)*.45;
        if(n.y<0.)c=mix(c,mix(bot,vec3(.30,.25,.19),.75)*(1.-night*.85),smoothstep(0.,-.12,n.y)*(1.-disc));
        if(disc<.5)c=mix(vec3(dot(c,vec3(.3,.55,.15))),c,.5)*vec3(1.04,1.,.95);
        gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }`,
      }),
    )
    this.env.add(new THREE.Mesh(this.dome.geometry, this.dome.material))
    this.dome.renderOrder = -10
    this.dome.frustumCulled = false
    this.sun.castShadow = true
    this.sun.shadow.mapSize.set(1024, 1024)
    const c = this.sun.shadow.camera
    c.left = c.bottom = -45
    c.right = c.top = 45
    c.near = 1
    c.far = 260
    this.sun.shadow.bias = -0.0006
    this.sun.shadow.normalBias = 0.05
    scene.fog = this.fog
    scene.add(this.dome, this.sun, this.sun.target, this.hemi)
  }
  /** hora: 0–24 */
  update(hour: number, p: THREE.Vector3, sol?: THREE.Vector3 | null) {
    const a = ((hour - 6.2) / 14.2) * Math.PI,
      day = THREE.MathUtils.smoothstep(Math.sin(a), -0.06, 0.28) * (hour > 5 && hour < 22 ? 1 : 0),
      gold = Math.max(0, 1 - Math.abs(Math.sin(a) - 0.12) / 0.28) * day
    night.value = 1 - day
    const t = this.u.top.value.set('#0c1733').lerp(new THREE.Color('#2f6fb8'), day),
      b = this.u.bot.value
        .set('#25324f')
        .lerp(new THREE.Color('#b9d2e2'), day)
        .lerp(new THREE.Color('#f3b27a'), gold * 0.75)
    if (sol) {
      // ocaso encendido de la presentación
      b.lerp(new THREE.Color('#ff9226'), 0.72)
      t.lerp(new THREE.Color('#3b4c96'), 0.6)
    }
    const dir = day > 0.02 ? new THREE.Vector3(Math.cos(a), Math.max(0.12, Math.sin(a)), 0.45) : new THREE.Vector3(-0.4, 0.8, 0.3)
    dir.normalize()
    if (sol) dir.copy(sol)
    // tras la Foradada el disco es del tamaño real; en el resto, un resplandor ancho
    this.u.fino.value = sol ? 1 : 0
    this.u.sun.value.copy(dir)
    this.sun.color
      .set('#9db4e8')
      .lerp(new THREE.Color('#fff1d6'), day)
      .lerp(new THREE.Color('#ffb070'), gold * 0.7)
    this.sun.intensity = 0.35 + day * 3.3
    if (sol) this.sun.intensity *= 0.35
    this.u.tint.value.copy(this.sun.color)
    this.warm = gold * 0.8 + 0.15 * day
    this.bruma = 0.05 + 0.95 * Math.exp(-(((hour - 6.9) / 1.3) ** 2)) + 0.7 * Math.exp(-(((hour - 20) / 1.2) ** 2)) + 0.2 * night.value
    this.hemi.intensity = 1.15 - day * 0.8
    this.hemi.groundColor.setRGB(0.08 + 0.21 * day, 0.09 + 0.12 * day, 0.15 - 0.025 * day)
    this.hemi.color.set('#6377ad').lerp(new THREE.Color('#d6e8ff'), day)
    this.sun.position.copy(p).addScaledVector(dir, 130)
    this.sun.target.position.copy(p)
    this.fog.color.copy(b)
    // a contraluz, la montaña queda oscura
    if (sol) this.fog.color.set('#4d4560')
    this.dome.position.copy(p)
    // la luz ambiental y los reflejos salen del propio cielo
    if (Math.abs(hour - this.envH) > 0.2) {
      this.envH = hour
      this.u.disc.value = 0
      const t = this.pm.fromScene(this.env, 0, 0.1, 9500)
      this.u.disc.value = 1
      this.scene.environment = t.texture
      this.envT?.dispose()
      this.envT = t
    }
    this.scene.environmentIntensity = 0.75 + night.value * 1.1
    this.u.T.value = performance.now() / 1000
  }
}
