/** Zona de prueba: el azud del Borràs con roca agrietada, árboles fractales, hojas recortadas, texturas hechas con código, sombra blanda,
 * oclusión, reflejo, corriente, bruma, haces de luz y faroles. Se construye a trozos la primera vez que alguien se acerca. */
import * as THREE from 'three'
import type { Game } from '../game'
import { ABAJO, ARRIBA, corona, corriente, dentro, enMuro, losa, muro, PENAS, Relieve, SALTO, TARIMA, ZONA } from '../places/azud'
import { rnd, type WorldMap } from './map'
import { hornea, type Receta } from './horno'
import { arbol, ESPECIES, lamina, Malla } from './fractal'
import { mat } from './geo'
import { surfaceMaterial } from './surface'
import { PAL, SUELO, WT } from './terrain'
import { materialAgua, night, waterUniforms } from './town'

/** Metros a los que se monta y a los que se ve. Desde la plaza, a unos 250, no se dibuja. */
const MONTA = 280,
  CERCA = 210,
  V = THREE.Vector3,
  C = [252, 225] as const,
  /** Texturas del horno y corriente, comunes a los materiales de la zona. */
  T = {
    uRoca: { value: null as THREE.Texture | null },
    uCort: { value: null as THREE.Texture | null },
    uMad: { value: null as THREE.Texture | null },
    uMus: { value: null as THREE.Texture | null },
    uOnda: { value: null as THREE.Texture | null },
    uFlu: { value: null as THREE.Texture | null },
    uT: waterUniforms.uT,
  }
const PENDIENTE = 'vec2 pd(sampler2D t,vec2 u){return texture(t,u).rg*2.-1.;}'
/** Roca y musgo, para el suelo y para el muro. `h` es la altura sobre el agua del lado que toca y `av` lo mojado por la caída. */
const ROCA = `uniform sampler2D uRoca,uMus;${PENDIENTE}
vec3 roca(vec3 P,vec3 N,float h,float av,float ao,float limpio){
  vec3 w=pow(abs(N),vec3(5.));w/=w.x+w.y+w.z;vec3 g=vec3(0.);float hondo=0.,tono=0.;
  // tres proyecciones: en los cantos no se estira ni se ve la junta
  if(w.y>.04){vec4 a=texture(uRoca,P.xz/6.),b=texture(uRoca,P.zx/1.7+.3);vec2 q=(a.rg*2.-1.)+(b.gr*2.-1.)*.45;g+=w.y*vec3(q.x,0.,q.y);hondo+=w.y*a.b*mix(.6,1.,b.b);tono+=w.y*(a.a*.7+b.a*.3);}
  if(w.x>.04){vec4 a=texture(uRoca,P.zy/6.),b=texture(uRoca,P.zy/1.7+.3);vec2 q=(a.rg*2.-1.)+(b.rg*2.-1.)*.45;g+=w.x*vec3(0.,q.y,q.x);hondo+=w.x*a.b*mix(.6,1.,b.b);tono+=w.x*(a.a*.7+b.a*.3);}
  if(w.z>.04){vec4 a=texture(uRoca,P.xy/6.),b=texture(uRoca,P.xy/1.7+.3);vec2 q=(a.rg*2.-1.)+(b.rg*2.-1.)*.45;g+=w.z*vec3(q.x,q.y,0.);hondo+=w.z*a.b*mix(.6,1.,b.b);tono+=w.z*(a.a*.7+b.a*.3);}
  float m=macro(P.xz*1.7),moja=max(1.-smoothstep(.15,.75,h+tono*.35),av*.85);
  vec3 c=mix(vec3(.30,.29,.27),vec3(.60,.53,.42),smoothstep(.35,.68,tono+(m-1.)*.55));c=mix(c,vec3(.44,.30,.17),smoothstep(.62,.8,tono)*.35);
  c*=mix(.2,1.,smoothstep(.0,.75,hondo))*mix(.45,1.,ao);gRough=.93;gBump=g*1.25;
  c*=mix(1.,.42,moja);gRough=mix(gRough,.34,moja);
  // el musgo crece en lo llano, en las grietas y donde salpica
  vec4 u=w.y>.45?texture(uMus,P.xz*1.1):w.x>w.z?texture(uMus,P.zy*1.1):texture(uMus,P.xy*1.1);float k=smoothstep(.62,.84,u.a*.45+tono*.45+av*.3+(1.-smoothstep(.2,1.5,h))*.22+(1.-hondo)*.22+N.y*.12-limpio*.35);
  c=mix(c,mix(vec3(.030,.042,.016),vec3(.105,.130,.050),u.a*.6+u.b*.5),k);gBump=mix(gBump,vec3(u.r*2.-1.,0.,u.g*2.-1.)*1.1,k);gRough=mix(gRough,.97,k);
  return c;}`
const BLANDA = <M extends THREE.Material>(m: M) => {
  m.defines = { ...m.defines, BLANDA: 1 }
  return m
}

export class Azud {
  group = new THREE.Group()
  /** Agua con corriente: también recibe el reflejo. */ agua: THREE.Mesh
  private lejos: THREE.Mesh
  private obra: Generator | null = null
  private hecho = false
  private R = 4171
  private bruma = 0
  private salpica = 0
  private haces?: THREE.ShaderMaterial
  private faroles?: THREE.MeshBasicMaterial
  /** Ruido del salto, de 0 a 1. */ ruido = 0
  /** Cerca del muro: el reflejo también funciona en calidad media. */ aqui = false
  constructor(
    private map: WorldMap,
    private f: Relieve,
  ) {
    const plano = (dy: number, m: THREE.Material) => {
      const pos: number[] = [],
        idx: number[] = []
      for (const p of map.planos) {
        const o = pos.length / 3,
          pts = []
        for (let i = 0; i < p.r.length; i += 2) {
          pos.push(p.r[i], p.h + dy, p.r[i + 1])
          pts.push(new THREE.Vector2(p.r[i], p.r[i + 1]))
        }
        for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(pts, [])) idx.push(o + a, o + c, o + b)
      }
      const g = new THREE.BufferGeometry(),
        n = pos.length / 3
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
      g.setAttribute(
        'normal',
        new THREE.Float32BufferAttribute(
          Array.from({ length: n * 3 }, (_, i) => +(i % 3 === 1)),
          3,
        ),
      )
      g.setAttribute('kind', new THREE.Float32BufferAttribute(new Float32Array(n), 1))
      g.setIndex(idx)
      g.computeBoundingSphere()
      const e = new THREE.Mesh(g, m)
      e.renderOrder = 2
      e.receiveShadow = true
      return e
    }
    this.lejos = plano(0, materialAgua())
    this.agua = plano(0, this.corriente())
    this.agua.visible = false
    this.group.add(this.lejos, this.agua)
  }
  private r() {
    return rnd((this.R += 1.37))
  }
  private corriente() {
    const [x0, z0, x1, z1] = ZONA
    return BLANDA(
      surfaceMaterial({
        uniforms: T,
        params: { vertexColors: false, transparent: true, defines: { LADERA: 1 } } as THREE.MeshStandardMaterialParameters,
        head: `uniform sampler2D uOnda,uFlu;uniform float uT;`,
        // la textura avanza con la corriente en dos copias desfasadas: cuando una se estira demasiado, manda la otra
        body: `vec2 q=(vWp.xz-vec2(${x0}.,${z0}.))/vec2(${x1 - x0}.,${z1 - z0}.);vec4 F=texture(uFlu,q);vec2 v=(F.rg*2.-1.)*2.5;float rap=length(v),ds=length(cameraPosition-vWp);
        float f=uT*.42+texture(uOnda,vWp.xz*.021).a*1.6,a=fract(f),b=fract(f+.5),w=abs(1.-2.*a);
        vec2 p=vWp.xz/5.,p1=p-v*(a-.5)*.46,p2=p-v*(b-.5)*.46+.37;vec4 A=mix(texture(uOnda,p1),texture(uOnda,p2),w),B=mix(texture(uOnda,p1*2.7),texture(uOnda,p2*2.7),w);
        vec2 n=((A.rg*2.-1.)*.62+(B.rg*2.-1.)*.38)*mix(.10,.55,smoothstep(.1,1.5,rap))/(1.+ds*.018);
        float e=F.b,red=A.b*.6+B.b*.5+A.a*.25,esp=smoothstep(1.04-e*1.05,1.36-e*1.05,red)*step(.02,e);esp=max(esp,smoothstep(.72,1.,e)*.85);
        float fo=F.a;vec3 V=normalize(cameraPosition-vWp);float fr=pow(1.-max(V.y,0.),4.);
        gBump=vec3(n.x,0.,n.y);gRough=mix(.06,.8,esp);
        diffuseColor.rgb=mix(mix(vec3(.12,.11,.055),vec3(.030,.052,.034),smoothstep(0.,.6,fo)),vec3(.74,.77,.75),esp);
        diffuseColor.a=max(mix(mix(.30,.985,smoothstep(0.,.42,fo)),.97,fr)*smoothstep(0.,.035,fo),esp*.95);`,
      }),
    )
  }
  /** Avanza la construcción durante unos milisegundos; sin límite, la termina. */
  monta(g: Game, ms = Infinity) {
    this.obra ??= this.construye(g)
    const t = performance.now()
    do this.hecho = !!this.obra.next().done
    while (!this.hecho && performance.now() - t < ms)
  }
  update(g: Game, dt: number) {
    const p = g.cam.position,
      d = Math.hypot(p.x - C[0], p.z - C[1]),
      ver = d < CERCA && !g.room
    if (d < MONTA && !g.room && !this.hecho) {
      this.monta(g, 7)
    }
    const on = ver && this.hecho
    this.aqui = on && d < 95
    for (const o of this.group.children) o.visible = o === this.lejos ? !on : on
    const m = muro(g.x, g.z),
      s = Math.min(SALTO[1], Math.max(SALTO[0], m.s)),
      q = enMuro(s)
    this.ruido = Math.max(0, 1 - Math.hypot(q.x - g.x, q.z - g.z) / 75) ** 1.6
    if (!on) return
    this.haces!.uniforms.uK.value = (1 - night.value) * (0.25 + 0.6 * g.sky.warm + 0.7 * g.sky.bruma)
    this.haces!.uniforms.uSol.value.copy(g.sky.sun.position).sub(g.sky.sun.target.position).normalize()
    this.haces!.uniforms.uCol.value.copy(g.sky.sun.color)
    this.faroles!.color.setRGB(1, 0.66, 0.3).multiplyScalar(0.55 + 7 * night.value)
    if (d > 100) return
    // bruma que levanta la caída y gotas que saltan al pie
    const k = [0.4, 0.8, 1][g.quality]
    for (this.bruma += dt * 26 * k; this.bruma > 1; this.bruma--) {
      const c = enMuro(SALTO[0] + Math.random() * (SALTO[1] - SALTO[0])),
        l = 2.6 + Math.random() * 1.6
      g.particulas.pon('humo', {
        x: c.x + c.nx * l,
        y: ABAJO + 0.25,
        z: c.z + c.nz * l,
        vx: c.nx * (0.7 + Math.random()),
        vy: 0.75 + Math.random() * 0.8,
        vz: c.nz * (0.7 + Math.random()),
        vida: 2.6 + Math.random() * 2,
        r: [0.7, 2.9],
        color: '#dfe7ea',
        alfa: 0.15,
        freno: 0.9,
        g: 0.08,
      })
    }
    for (this.salpica += dt * 70 * k; this.salpica > 1; this.salpica--) {
      const c = enMuro(SALTO[0] + Math.random() * (SALTO[1] - SALTO[0])),
        l = 2.3 + Math.random() * 0.7
      g.particulas.pon('gota', {
        x: c.x + c.nx * l,
        y: ABAJO + 0.05,
        z: c.z + c.nz * l,
        vx: c.nx * Math.random() * 1.8 + Math.random() - 0.5,
        vy: 1.2 + Math.random() * 2.4,
        vz: c.nz * Math.random() * 1.8 + Math.random() - 0.5,
        vida: 0.55,
        r: [0.018, 0.012],
        color: '#eef4f5',
        alfa: 0.75,
        g: -9.8,
      })
    }
  }
  private pon(g: THREE.BufferGeometry, m: THREE.Material, sombra = true) {
    const e = new THREE.Mesh(g, m)
    e.castShadow = sombra
    e.receiveShadow = true
    e.visible = false
    this.group.add(e)
    return e
  }
  private *construye(g: Game): Generator {
    for (const [u, k] of [
      ['uRoca', 'roca'],
      ['uCort', 'corteza'],
      ['uMad', 'madera'],
      ['uMus', 'musgo'],
      ['uOnda', 'onda'],
    ] as [keyof typeof T, Receta][])
      T[u].value = hornea(g.r, k) as never
    yield
    yield* this.relieve(g)
    this.fluye()
    yield
    this.penas(g.quality > 1)
    this.dique()
    this.cae()
    yield
    yield* this.plantas()
    this.tablas(g)
    this.luz()
    yield
    // compilar ahora evita el tirón al aparecer
    for (const o of this.group.children) o.visible = o !== this.lejos
    yield
  }
  /** Suelo a medio metro en la losa y en las orillas, y más basto donde no se aprecia. */
  private *relieve(g: Game): Generator {
    const f = this.f,
      [x0, z0, x1, z1] = ZONA,
      fino = g.quality > 1 ? 0.5 : 1,
      eje = (L: [number, number][]) => {
        const o: number[] = []
        for (let i = 0; i + 1 < L.length; i++) for (let v = L[i][0]; v < L[i + 1][0] - 1e-6; v += L[i][1]) o.push(v)
        return [...o, L[L.length - 1][0]]
      },
      X = eje([
        [x0, 2],
        [226, 0.5],
        [g.quality > 1 ? 276 : 260, fino],
        [300, 2],
        [x1, 0],
      ]),
      Z = eje([
        [z0, 2],
        [166, fino],
        [184, 0.5],
        [212, fino],
        [222, g.quality > 1 ? 1 : 2],
        [262, 2],
        [z1, 0],
      ]),
      pos: number[] = [],
      nor: number[] = [],
      col: number[] = [],
      cw: number[] = [],
      ex: number[] = [],
      idx: number[] = [],
      n = new V(),
      m = this.map,
      hondo: boolean[] = []
    for (let j = 0; j < Z.length; j++) {
      for (let i = 0; i < X.length; i++) {
        const x = X[i],
          z = Z[j],
          y = f.y(x, z),
          e = 0.5,
          l = f.nivel(x, z)
        pos.push(x, y, z)
        n.set(f.y(x - e, z) - f.y(x + e, z), 2 * e, f.y(x, z - e) - f.y(x, z + e)).normalize()
        nor.push(n.x, n.y, n.z)
        // oclusión: cuánto sobresale lo de alrededor
        let o = 0
        for (const [a, b] of [
          [1.5, 0],
          [-1.5, 0],
          [0, 1.5],
          [0, -1.5],
        ])
          o += Math.max(-0.4, f.y(x + a, z + b) - y)
        const k = m.classAt(x, z),
          tierra = k === 3 || k === 4 ? 1 : k,
          t = rnd(Math.round(x) * 3.1 + Math.round(z) * 7.7),
          c = new THREE.Color().copy(PAL[tierra]).multiplyScalar(0.94 + t * 0.12),
          q = muro(x, z),
          av = q.d > 0 && q.s > SALTO[0] - 6 && q.s < SALTO[1] + 6 ? Math.max(0, 1 - q.d / 9) : 0
        col.push(c.r, c.g, c.b)
        cw.push(...WT[tierra])
        ex.push(Math.max(f.roca(x, z), y < l - 0.1 ? 0.75 : 0), y - l, av, Math.min(1, Math.max(0, 1 - o * 0.28)))
        hondo.push(y < l - 1.25)
      }
      if (j % 18 === 17) yield
    }
    const W = X.length
    for (let j = 0; j + 1 < Z.length; j++)
      for (let i = 0; i + 1 < W; i++) {
        const a = j * W + i,
          b = a + 1,
          c = a + W,
          d = c + 1
        // el fondo hondo no se ve bajo el agua turbia
        if (!(hondo[a] && hondo[b] && hondo[c])) idx.push(a, c, b)
        if (!(hondo[b] && hondo[c] && hondo[d])) idx.push(b, c, d)
      }
    const G = new THREE.BufferGeometry(),
      A = (k: string, a: number[], n: number) => G.setAttribute(k, new THREE.Float32BufferAttribute(a, n))
    A('position', pos, 3)
    A('normal', nor, 3)
    A('color', col, 3)
    A('cw', cw, 4)
    A('ex', ex, 4)
    G.setIndex(idx)
    G.computeBoundingSphere()
    const suelo = this.pon(
      G,
      BLANDA(
        surfaceMaterial({
          attrs: 'attribute vec4 cw,ex;varying vec4 vC,vX;',
          vars: 'vC=cw;vX=ex;',
          uniforms: T,
          head: `varying vec4 vC,vX;${ROCA}`,
          body: `if(vX.x<.99){${SUELO}
            // la orilla está húmeda
            float hu=1.-smoothstep(.05,.8,vX.y);diffuseColor.rgb*=mix(1.,.5,hu)*mix(.6,1.,vX.w);gRough=mix(gRough,.55,hu);}
          if(vX.x>.01){vec3 a=diffuseColor.rgb,ba=gBump;float ra=gRough,k=clamp(vX.x+(texture(uRoca,vWp.xz/6.).a-.5)*.9*(1.-abs(2.*vX.x-1.)),0.,1.);k=smoothstep(.35,.65,k);
            vec3 r=roca(vWp,normalize(vWn),vX.y,vX.z,vX.w,0.);diffuseColor.rgb=mix(a,r,k);gBump=mix(ba,gBump,k);gRough=mix(ra,gRough,k);}`,
        }),
      ),
      false,
    )
    suelo.castShadow = g.quality > 1
  }
  /** Mapa de corriente: dirección en R y G, espuma en B y fondo en A. */
  private fluye() {
    const [x0, z0, x1, z1] = ZONA,
      W = x1 - x0,
      H = z1 - z0,
      d = new Uint8Array(W * H * 4)
    for (let j = 0; j < H; j++)
      for (let i = 0; i < W; i++) {
        const x = x0 + i + 0.5,
          z = z0 + j + 0.5,
          [vx, vz, e] = corriente(this.f, x, z)
        d.set(
          [
            128 + (vx / 2.5) * 127,
            128 + (vz / 2.5) * 127,
            e * 255,
            255 * Math.min(1, Math.max(0, (this.f.nivel(x, z) - this.f.y(x, z)) / 2.4)),
          ].map(v => Math.max(0, Math.min(255, v))),
          (j * W + i) * 4,
        )
      }
    const t = new THREE.DataTexture(d, W, H)
    t.minFilter = t.magFilter = THREE.LinearFilter
    t.needsUpdate = true
    T.uFlu.value = t
  }
  /** Peñas del cauce y bloques caídos al pie del muro y de la losa: esferas talladas con las mismas grietas que la losa. */
  private penas(sombra: boolean) {
    const pos: number[] = [],
      nor: number[] = [],
      ex: number[] = [],
      p = new V(),
      n = new V(),
      R = () => this.r(),
      L: [number, number, number, number][] = PENAS.map(([x, z, r, h]) => [x, z, r * 1.12, h + 0.12])
    for (let i = 0; i < 46; i++) {
      const q = enMuro(30 + R() * 74),
        d = 2.6 + R() ** 2 * 7,
        r = 0.28 + R() ** 2 * 0.85
      L.push([q.x + q.nx * d, q.z + q.nz * d, r, r * 0.45])
    }
    for (let k = 0, t = 0; k < 30 && t < 3000; t++) {
      const x = 228 + R() * 62,
        z = 188 + R() * 40,
        h = this.f.y(x, z) - ABAJO,
        r = 0.3 + R() ** 2 * 1
      if (h < -0.5 || h > 0.5 || muro(x, z).d < 3) continue
      L.push([x, z, r, h + r * 0.55])
      k++
    }
    for (const [x, z, r, alto] of L) {
      const g = new THREE.IcosahedronGeometry(1, r > 1.4 ? 6 : r > 0.6 ? 2 : 1),
        a = g.attributes.position,
        giro = R() * 6.283,
        largo = 0.75 + R() * 0.5,
        hy = Math.max(r * 0.62, alto + 0.5),
        y0 = ABAJO + alto - hy,
        punto = (o: THREE.Vector3) => {
          // se achata por arriba, se escalona en estratos y se abre en grietas
          const cx = Math.cos(giro),
            sx = Math.sin(giro),
            u = o.x * largo,
            w = o.z / largo,
            q = Math.sign(o.y) * Math.abs(o.y) ** 0.72,
            X = x + (u * cx - w * sx) * r,
            Z = z + (u * sx + w * cx) * r,
            l = losa(X * 1.5 + 40, Z * 1.5 + q * r * 1.7, q * hy * 1.3),
            f = 1 + l * Math.min(0.34, 0.2 / r + 0.06)
          return new V(x + (X - x) * f, y0 + q * hy * f, z + (Z - z) * f)
        },
        T1 = new V(),
        T2 = new V()
      for (let i = 0; i < a.count; i++) {
        p.fromBufferAttribute(a, i)
        n.copy(p)
        const o = punto(p)
        T1.set(Math.abs(n.y) > 0.9 ? 1 : 0, Math.abs(n.y) > 0.9 ? 0 : 1, 0)
          .cross(n)
          .normalize()
        T2.copy(n).cross(T1)
        const e = r > 1.4 ? 0.09 : 0.2,
          A = punto(n.clone().addScaledVector(T1, e).normalize()).sub(o),
          B = punto(n.clone().addScaledVector(T2, e).normalize()).sub(o)
        A.cross(B).normalize()
        if (A.dot(n) < 0) A.negate()
        pos.push(o.x, o.y, o.z)
        nor.push(A.x, A.y, A.z)
        const q = muro(o.x, o.z)
        ex.push(
          1,
          o.y - ABAJO,
          q.s > SALTO[0] - 2 && q.s < SALTO[1] + 2 ? Math.max(0, 1 - q.d / 7) : 0,
          0.55 + 0.45 * Math.min(1, Math.max(0, (o.y - ABAJO) * 1.6)),
        )
      }
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3))
    g.setAttribute('ex', new THREE.Float32BufferAttribute(ex, 4))
    g.computeBoundingSphere()
    this.pon(
      g,
      BLANDA(
        surfaceMaterial({
          attrs: 'attribute vec4 ex;varying vec4 vX;',
          vars: 'vX=ex;',
          uniforms: T,
          params: { vertexColors: false },
          head: `varying vec4 vX;${ROCA}`,
          body: 'diffuseColor.rgb=roca(vWp,normalize(vWn),vX.y,vX.z,vX.w,.1);',
        }),
      ),
      sombra,
    )
  }
  /** Muro de mampostería, de 121 m. */
  private dique() {
    const m = new Malla(),
      ex: number[] = [],
      P = (s: number): [number, number][] => {
        const c = corona(s)
        return [
          [-1.5, 126],
          [-1.5, c - 0.06],
          [-1.42, c],
          [1.38, c],
          [1.5, c - 0.08],
          [2, 125.4],
        ]
      },
      N = 121
    for (let k = 0; k < 5; k++)
      for (let s = 0; s <= N; s++) {
        const q = enMuro(Math.min(s, 120.9)),
          [a, b] = [P(s)[k], P(s)[k + 1]],
          l = Math.hypot(b[0] - a[0], b[1] - a[1]),
          n = new V((-q.nx * (a[1] - b[1])) / l, (b[0] - a[0]) / l, (-q.nz * (a[1] - b[1])) / l)
        for (const p of [a, b]) {
          m.v(new V(q.x + q.nx * p[0], p[1], q.z + q.nz * p[0]), n, s, p[1] - 125, 1)
          const av = s > SALTO[0] - 1 && s < SALTO[1] + 1 ? 1 : 0.25
          ex.push(k > 2 ? av : k < 1 ? 0.2 : av * 0.8)
        }
        if (s < N) {
          const o = m.n - 2
          m.idx.push(o, o + 1, o + 2, o + 2, o + 1, o + 3)
        }
      }
    const g = m.hecha()
    g.setAttribute('av', new THREE.Float32BufferAttribute(ex, 1))
    this.pon(
      g,
      BLANDA(
        surfaceMaterial({
          attrs: 'attribute float av;varying vec3 vM;',
          vars: 'vM=vec3(uv,av);',
          uniforms: T,
          params: { defines: { USE_UV: '' }, side: THREE.DoubleSide } as THREE.MeshStandardMaterialParameters,
          head: `varying vec3 vM;${ROCA}`,
          // sillares en hiladas, a matajunta, sobre la misma roca
          body: `vec3 N=normalize(vWn);bool top=N.y>.5;vec2 p=top?vec2(vM.x,dot(vWp.xz,vec2(1.,-.22))*1.02):vM.xy;vec2 t=top?vec2(1.35,.95):vec2(.95,.46);float fi=floor(p.y/t.y);p.x+=mod(fi,2.)*t.x*.5+h21(vec2(fi,2.))*.3;
            vec2 id=vec2(floor(p.x/t.x),fi),q=abs(fract(p/t)-.5)*t,j=t*.5-q;float d=min(j.x,j.y)-.012+ (texture(uRoca,p*.7).a-.5)*.03,ju=smoothstep(.0,.035,d);
            vec3 r=roca(vWp+h21(id)*vec3(7.,5.,9.),N,vWp.y-(vM.z>.9?${ABAJO}:${ABAJO}+.2),vM.z*(top?.55:.8),1.,.15);diffuseColor.rgb=r*mix(.75,1.2,h21(id))*mix(.3,1.,ju);gBump*=.75;`,
        }),
      ),
    )
  }
  /** Lámina de agua que salta el muro. */
  private cae() {
    const m = new Malla(),
      ex: number[] = [],
      M = 12,
      L = SALTO[1] - SALTO[0]
    for (let i = 0; i <= L; i++) {
      const s = SALTO[0] + i,
        q = enMuro(s),
        y0 = corona(s) + 0.09
      for (let k = 0; k <= M; k++) {
        // un tramo sobre la coronación y luego una parábola
        const c = k < 4 ? k / 3 : 1,
          t = Math.max(0, k - 3) / (M - 3),
          d = -1.7 + 3.15 * c + 1.05 * Math.sqrt(t) * (0.85 + 0.3 * rnd(i * 3.3)),
          y = y0 - 0.04 * c - (y0 - ABAJO + 0.12) * t
        m.v(
          new V(q.x + q.nx * d, y, q.z + q.nz * d),
          new V(q.nx * (0.25 + t), k < 4 ? 1 : 0.5, q.nz * (0.25 + t)).normalize(),
          s,
          c * 3 + t * 3,
          1,
        )
        ex.push(t)
        if (i < L && k < M) {
          const o = i * (M + 1) + k
          m.idx.push(o, o + 1, o + M + 1, o + M + 1, o + 1, o + M + 2)
        }
      }
    }
    const g = m.hecha()
    g.setAttribute('av', new THREE.Float32BufferAttribute(ex, 1))
    const e = this.pon(
      g,
      surfaceMaterial({
        attrs: 'attribute float av;varying vec3 vM;',
        vars: 'vM=vec3(uv,av);',
        uniforms: T,
        params: {
          transparent: true,
          side: THREE.DoubleSide,
          depthWrite: false,
          forceSinglePass: true,
          defines: { USE_UV: '' },
        } as THREE.MeshStandardMaterialParameters,
        head: 'varying vec3 vM;uniform sampler2D uOnda;uniform float uT;',
        body: `float t=vM.z,y=vM.y-uT*mix(.9,2.6,smoothstep(0.,.5,t));vec2 u=vec2(vM.x,y);
          vec4 A=texture(uOnda,u*vec2(.23,.045)),B=texture(uOnda,u*vec2(.71,.10)+.4),D=texture(uOnda,vec2(vM.x*.11,.3));
          // hilos: donde el caudal es menor, la lámina se abre y se ve la piedra
          float h=A.a*.5+B.a*.6,ca=smoothstep(.36,.62,D.a+.08),hilo=smoothstep(.44,.66,h+ca*.10+t*.12),b=smoothstep(${SALTO[0]}.,${SALTO[0] + 2}.,vM.x)*smoothstep(${SALTO[1]}.,${SALTO[1] - 2}.,vM.x);
          float bl=mix(.10,1.,smoothstep(.02,.4,t))*hilo;bl=max(bl,smoothstep(.86,1.,t)*(.55+.45*B.b));
          gBump=vec3(B.r-.5,(A.g-.5)*.4,B.g-.5)*.9;gRough=mix(.08,.6,bl);
          diffuseColor.rgb=mix(vec3(.05,.075,.055),vec3(.92,.95,.95),bl);diffuseColor.a=b*mix(mix(.18,.55,ca),.96,bl)*smoothstep(1.02,.95,t);`,
      }),
      false,
    )
    e.renderOrder = 3
  }
  private *plantas(): Generator {
    const f = this.f,
      ramas = new Malla(),
      finas = new Malla(),
      hojas = new Malla(),
      R = () => this.r(),
      seco = (x: number, z: number) => f.y(x, z) > f.nivel(x, z) + 0.15,
      A = (x: number, z: number, e: keyof typeof ESPECIES, k: number) =>
        arbol(ramas, finas, hojas, new V(x, f.y(x, z) - 0.15, z), ESPECIES[e], k, R)
    // árboles: orilla norte, isla frente a la losa, orilla sur y margen de aguas abajo
    for (const [x, z, e, k] of [
      [189, 165, 'chopo', 1.15],
      [197, 163.5, 'aliso', 1.1],
      [206, 165.5, 'chopo', 1.25],
      [214, 163, 'aliso', 1],
      [266, 220, 'aliso', 1.15],
      [274, 224, 'chopo', 1.1],
      [283, 221, 'sauce', 1.05],
      [292, 225, 'aliso', 1.2],
      [301, 222, 'chopo', 1.1],
      [310, 226, 'sauce', 1],
      [196, 219, 'sauce', 1.1],
      [204, 224, 'aliso', 1.2],
      [209.5, 233, 'chopo', 1.2],
      [212, 242, 'aliso', 1.1],
      [217, 253, 'sauce', 1.15],
      [224, 262, 'chopo', 1.2],
      [234, 271, 'aliso', 1.1],
      [241, 277, 'chopo', 1.15],
      [268, 268, 'aliso', 1.1],
      [277, 263, 'sauce', 1.05],
      [287, 262, 'chopo', 1.2],
      [297, 259, 'aliso', 1.1],
      [307, 262, 'chopo', 1.15],
    ] as [number, number, keyof typeof ESPECIES, number][]) {
      if (!seco(x, z)) continue
      A(x, z, e, k)
      yield
    }
    const up = new V(0, 1, 0),
      mata = (
        x: number,
        z: number,
        celda: number,
        w: number,
        h: number,
        n: number,
        tumba: number,
        aire: number,
        l: number,
        tono: [number, number],
      ) => {
        const y = f.y(x, z) - 0.05
        for (let i = 0; i < n; i++) {
          const a = (i / n) * 3.1416 * (tumba > 0.3 ? 2 : 1) + R(),
            c = new THREE.Color().setHSL(tono[0] + (R() - 0.5) * 0.03, tono[1] * 0.3, l * (0.9 + R() * 0.35)),
            s = h * (0.8 + R() * 0.4)
          hojas.carta(
            new V(x + (R() - 0.5) * 0.3, y, z + (R() - 0.5) * 0.3),
            new V(Math.cos(a) * w, 0, Math.sin(a) * w),
            new V(-Math.sin(a) * s * tumba, s * Math.sqrt(1 - tumba * tumba), Math.cos(a) * s * tumba),
            celda,
            up,
            c,
            0,
            aire,
          )
        }
      },
      // busca puntos a cierta altura sobre el agua, a los dos lados del muro
      siembra = (n: number, vale: (x: number, z: number, h: number) => boolean, pon: (x: number, z: number) => void) => {
        for (let t = 0, k = 0; t < n * 60 && k < n; t++) {
          const x = ZONA[0] + 3 + R() * 130,
            z = ZONA[1] + 3 + R() * 118
          if (Math.abs(muro(x, z).d) < 3 || (Math.abs(x - 256) < 9.5 && Math.abs(z - 272) < 8)) continue
          if (vale(x, z, f.y(x, z) - f.nivel(x, z))) {
            pon(x, z)
            k++
          }
        }
      }
    // cañas en las orillas de tierra
    siembra(
      150,
      (x, z, h) => h > -0.1 && h < 0.75 && f.roca(x, z) < 0.2 && (x < 226 || z > 236 || x > 262),
      (x, z) => mata(x, z, 3, 2.6, 3.4 + R(), 2, 0.08, 0.16, 0.62, [0.24, 0.42]),
    )
    yield
    // helechos en lo húmedo: al pie de la losa, entre peñas y bajo los árboles
    siembra(
      130,
      (x, z, h) => h > 0.15 && h < 1.7 && muro(x, z).d > 0 && (f.roca(x, z) > 0.4 || z < 232) && z < 256,
      (x, z) => mata(x, z, 1, 0.95, 0.85, 5, 0.62, 0.05, 0.6, [0.27, 0.5]),
    )
    yield
    // hiedra que cuelga del muro, en los tramos secos, y del canto de la losa
    for (let i = 0; i < 34; i++) {
      const s = i < 16 ? 27 + R() * 9.5 : SALTO[1] + 2 + R() * 24,
        q = enMuro(s),
        l = 1.1 + R() * 1.2,
        c = new THREE.Color().setHSL(0.25, 0.14, 0.55 + R() * 0.2)
      hojas.carta(
        new V(q.x + q.nx * (1.66 + l * 0.12), corona(s) - l + 0.05, q.z + q.nz * (1.66 + l * 0.12)),
        new V(q.nz * 1.5, 0, -q.nx * 1.5),
        new V(-q.nx * l * 0.09, l, -q.nz * l * 0.09),
        2,
        new V(q.nx, 0.4, q.nz).normalize(),
        c,
        0.03,
        0,
      )
    }
    for (let k = 0, t = 0; k < 40 && t < 4000; t++) {
      const x = 230 + R() * 60,
        z = 186 + R() * 30,
        dx = f.y(x + 0.8, z) - f.y(x - 0.8, z),
        dz = f.y(x, z + 0.8) - f.y(x, z - 0.8),
        p = Math.hypot(dx, dz)
      if (p < 1.5 || f.roca(x, z) < 0.6 || f.y(x, z) < ABAJO + 0.6 || dentro([228, 186, 292, 186, 292, 218, 228, 218], x, z) < 0) continue
      const nx = -dx / p,
        nz = -dz / p,
        l = 0.9 + R() * 0.9
      hojas.carta(
        new V(x + nx * 0.65, f.y(x, z) - l * 0.6, z + nz * 0.65),
        new V(nz * 1.3, 0, -nx * 1.3),
        new V(-nx * 0.5, l, -nz * 0.5),
        2,
        new V(nx, 0.6, nz).normalize(),
        new THREE.Color().setHSL(0.25, 0.14, 0.6),
        0.02,
        0,
      )
      k++
    }
    yield
    const madera = BLANDA(
      surfaceMaterial({
        attrs: 'attribute float aire;varying vec2 vM;uniform float uT;',
        vars: 'vM=uv;transformed.x+=aire*sin(uT*1.1+position.x*.3+position.z*.2);transformed.z+=aire*.6*sin(uT*.9+position.z*.3);',
        uniforms: T,
        params: { defines: { USE_UV: '' } } as THREE.MeshStandardMaterialParameters,
        head: `varying vec2 vM;uniform sampler2D uCort,uMus;`,
        // corteza con musgo por la cara norte y en la base
        body: `vec4 t=texture(uCort,vM);vec3 N=normalize(vWn),X=normalize(vec3(N.z,0.,-N.x)+1e-4);gBump=X*(t.r*2.-1.)*1.1+vec3(0.,(t.g*2.-1.)*.7,0.);gRough=.95;
            diffuseColor.rgb*=mix(vec3(.045,.032,.022),mix(vec3(.21,.165,.12),vec3(.33,.30,.25),t.a),smoothstep(.05,.8,t.b));
            vec4 m=texture(uMus,vM*vec2(1.,2.)*1.5);float k=smoothstep(.5,.72,m.a*.4+(1.-t.b)*.12-N.z*.34+.26-smoothstep(130.,135.5,vWp.y)*.22);diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.04,.065,.014),vec3(.15,.20,.045),m.a*.7+m.b*.4),k);`,
      }),
    )
    this.pon(ramas.hecha(), madera)
    this.pon(finas.hecha(), madera, false)
    const M = BLANDA(
      new THREE.MeshStandardMaterial({
        map: lamina(),
        vertexColors: true,
        alphaTest: 0.4,
        alphaToCoverage: true,
        side: THREE.DoubleSide,
        roughness: 0.8,
      }),
    )
    M.onBeforeCompile = s => {
      s.uniforms.uT = T.uT
      s.vertexShader = s.vertexShader
        .replace('#include <common>', '#include <common>\nattribute float aire;uniform float uT;varying vec3 vMira;')
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
          { float r=sin(uT*.6+position.x*.05+position.z*.04)*.5+.8; transformed.x+=aire*r*(sin(uT*1.7+position.x*.6+position.z*.4+position.y)+.6); transformed.z+=aire*r*.7*sin(uT*1.3+position.z*.7+position.x*.2); transformed.y+=min(aire,.05)*.4*sin(uT*3.1+position.x*2.+position.z*3.); vMira=normalize(position-cameraPosition); }`,
        )
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vMira;')
        .replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;')
        // a contraluz la hoja deja pasar el sol
        .replace(
          '#include <lights_fragment_end>',
          `#include <lights_fragment_end>
          // una hoja mate no lanza un brillo blanco al sol rasante
          reflectedLight.directSpecular*=.12;
          #if NUM_DIR_LIGHTS > 0
          reflectedLight.directDiffuse+=diffuseColor.rgb*vec3(1.1,1.1,.6)*directionalLights[0].color*pow(max(dot((viewMatrix*vec4(vMira,0.)).xyz,directionalLights[0].direction),0.),4.)*.07;
          #endif`,
        )
    }
    this.pon(hojas.hecha(), M)
  }
  /** Tarima de madera con barandilla, y sus dos faroles. */
  private tablas(g: Game) {
    const m = new Malla(),
      t = TARIMA,
      R = () => this.r(),
      c = () => new THREE.Color().setScalar(0.8 + R() * 0.35),
      x0 = t.x - t.hx,
      x1 = t.x + t.hx,
      z0 = t.z - t.hz,
      z1 = t.z + t.hz,
      caja = (w: number, h: number, d: number, x: number, y: number, z: number, ry = 0) =>
        m.caja(w, h, d, mat(x, y, z, 0, ry), c(), Math.floor(R() * 90))
    for (let x = x0 + 0.1; x < x1; x += 0.2) caja(0.182, 0.045, t.hz * 2 + 0.06 + R() * 0.05, x, t.y - 0.022 - R() * 0.006, t.z)
    for (const z of [z0 + 0.15, t.z, z1 - 0.15]) caja(t.hx * 2, 0.2, 0.12, t.x, t.y - 0.15, z)
    for (const x of [x0 + 0.2, t.x, x1 - 0.2])
      for (const z of [z0 + 0.15, z1 - 0.15]) {
        const y = this.f.y(x, z) - 0.6
        if (y < t.y - 0.4) caja(0.2, t.y - 0.2 - y, 0.2, x, (t.y - 0.2 + y) / 2, z)
      }
    // barandilla: pies, pasamanos y barrotes
    const lado = (ax: number, az: number, bx: number, bz: number) => {
      const l = Math.hypot(bx - ax, bz - az),
        ry = Math.abs(bx - ax) > Math.abs(bz - az) ? 0 : Math.PI / 2,
        n = Math.round(l / 1.85),
        px = (ax + bx) / 2,
        pz = (az + bz) / 2
      for (let i = 0; i <= n; i++) caja(0.1, 1.08, 0.1, ax + ((bx - ax) * i) / n, t.y + 0.54, az + ((bz - az) * i) / n)
      caja(l + 0.12, 0.05, 0.15, px, t.y + 1.1, pz, ry)
      caja(l, 0.07, 0.05, px, t.y + 0.95, pz, ry)
      caja(l, 0.07, 0.05, px, t.y + 0.16, pz, ry)
      for (let d = 0.14; d < l; d += 0.155) caja(0.032, 0.74, 0.032, ax + ((bx - ax) * d) / l, t.y + 0.55, az + ((bz - az) * d) / l)
    }
    lado(x0, z0, x1, z0)
    lado(x0, z0, x0, z1 - 1.5)
    lado(x1, z0, x1, z1 - 1.5)
    const luz = new Malla()
    for (const x of [x0, x1]) {
      const y = t.y + 1.12
      caja(0.1, 1.05, 0.1, x, y + 0.5, z0)
      caja(0.36, 0.03, 0.36, x, y + 1.44, z0)
      caja(0.27, 0.03, 0.27, x, y + 1.06, z0)
      for (const a of [-0.115, 0.115]) for (const b of [-0.115, 0.115]) caja(0.022, 0.36, 0.022, x + a, y + 1.25, z0 + b)
      luz.caja(0.17, 0.27, 0.17, mat(x, y + 1.22, z0), 1)
      g.ext.lampPos.push(new V(x, y + 1.25, z0 + 0.1))
    }
    this.pon(
      m.hecha(),
      BLANDA(
        surfaceMaterial({
          attrs: 'varying vec2 vM;',
          vars: 'vM=uv;',
          uniforms: T,
          params: { defines: { USE_UV: '' } } as THREE.MeshStandardMaterialParameters,
          head: 'varying vec2 vM;uniform sampler2D uMad,uMus;',
          // madera agrisada por el sol, con veta, rajas y verdín en las juntas
          body: `vec4 t=texture(uMad,vM);vec3 N=normalize(vWn);vec3 X=abs(N.y)>.5?vec3(1.,0.,0.):normalize(vec3(N.z,0.,-N.x));gBump=X*(t.g*2.-1.)*.55;gRough=mix(.82,.7,t.a);
            float s=smoothstep(.3,.8,N.y+(macro(vWp.xz*3.)-1.)*.8);diffuseColor.rgb*=mix(mix(vec3(.10,.055,.028),vec3(.34,.20,.105),t.a),mix(vec3(.17,.145,.115),vec3(.43,.38,.31),t.a),s*.75)*mix(.35,1.,t.b);
            float k=smoothstep(.62,.8,texture(uMus,vWp.xz*.6+vWp.y).a+.12*(1.-t.b));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.10,.13,.045),k*.55);`,
        }),
      ),
    )
    this.faroles = new THREE.MeshBasicMaterial({ color: '#ffb860' })
    this.pon(luz.hecha(), this.faroles, false).receiveShadow = false
  }
  /** Haces de sol que atraviesan la bruma y las copas: láminas que miran a la cámara y siguen la dirección de la luz. */
  private luz() {
    const N = 34,
      g = new THREE.InstancedBufferGeometry(),
      q = new THREE.PlaneGeometry(2, 1, 1, 6),
      a = new Float32Array(N * 4)
    for (let i = 0; i < N; i++) {
      const c = enMuro(SALTO[0] + ((i % 12) / 12) * (SALTO[1] - SALTO[0]) + this.r() * 4),
        d = 3 + this.r() * 8
      if (i < 12) a.set([c.x + c.nx * d, ABAJO, c.z + c.nz * d, 0.5 + this.r() * 1.1], i * 4)
      else a.set([262 + this.r() * 46, ABAJO, 226 + this.r() * 18, 0.45 + this.r() * 0.9], i * 4)
    }
    g.setAttribute('position', q.attributes.position)
    g.setIndex(q.index)
    g.setAttribute('aP', new THREE.InstancedBufferAttribute(a, 4))
    g.boundingSphere = new THREE.Sphere(new V(262, 130, 232), 60)
    this.haces = new THREE.ShaderMaterial({
      uniforms: { ...T, uSol: { value: new V(0, 1, 0) }, uCol: { value: new THREE.Color() }, uK: { value: 0 } },
      vertexShader: `attribute vec4 aP;uniform vec3 uSol;varying vec3 vQ,vP;varying float vD;
        void main(){vec3 b=aP.xyz,p=b+uSol*(position.y+.5)*8.;vec3 l=normalize(cross(uSol,normalize(cameraPosition-p)));p+=l*position.x*aP.w*(1.-.35*(position.y+.5));
          vQ=vec3(position.x,position.y+.5,b.x*.37+b.z*.21);vD=distance(cameraPosition,p);vP=p;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
      fragmentShader: `uniform sampler2D uOnda;uniform vec3 uCol;uniform vec3 uSol;uniform float uK,uT;varying vec3 vQ,vP;varying float vD;
        void main(){float x=1.-vQ.x*vQ.x,n=texture2D(uOnda,vec2(vQ.x*.12+vQ.z,vQ.y*.35-uT*.012)).a,r=texture2D(uOnda,vec2(vQ.x*.07+vQ.z*1.7+uT*.004,vQ.z)).a;
          float a=x*x*smoothstep(0.,.12,vQ.y)*smoothstep(1.,.35,vQ.y)*smoothstep(.25,.75,n)*smoothstep(.3,.7,r)*smoothstep(2.,9.,vD)*smoothstep(120.,60.,vD)*uK;
          // el aire húmedo devuelve mucha más luz mirando hacia el sol
          a*=.45+2.4*pow(max(dot(normalize(vP-cameraPosition),uSol),0.),3.);
          gl_FragColor=vec4(uCol*a*.9,1.);
          #include <colorspace_fragment>
        }`,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
    })
    const e = this.pon(g, this.haces, false)
    e.receiveShadow = false
    e.renderOrder = 6
  }
}
export { ARRIBA }
