/** Partículas en un solo dibujo: humo, fuego, chispas, destellos y agua pulverizada. La tarjeta gráfica calcula su trayectoria; aquí solo se anota dónde y cómo nacen. */
import * as THREE from 'three'

export type Clase = 'humo' | 'fuego' | 'chispa' | 'destello' | 'gota' | 'neumatico'
const CLASES: Clase[] = ['humo', 'fuego', 'chispa', 'destello', 'gota']
export interface Emision {
  x: number
  y: number
  z: number
  vx?: number
  vy?: number
  vz?: number
  /** Segundos. */ vida: number
  /** Radio al nacer y al morir. */ r: [number, number]
  color?: THREE.ColorRepresentation
  alfa?: number
  /** Resistencia del aire. */ freno?: number
  /** Aceleración vertical: negativa cae, positiva sube como el humo caliente. */ g?: number
  /** Segundos que tarda en nacer. */ espera?: number
}
const N = 1100,
  LADO = 128

/** Cuatro bocanadas distintas en una lámina: en R y G, hacia dónde mira cada punto; en B, lo densa que es. */
function bocanadas() {
  const S = LADO * 2,
    d = new Uint8Array(S * S * 4),
    h = (i: number, j: number, s: number) => {
      const v = Math.sin(i * 127.1 + j * 311.7 + s * 74.7) * 43758.5453
      return v - Math.floor(v)
    },
    ruido = (x: number, y: number, s: number) => {
      const i = Math.floor(x),
        j = Math.floor(y),
        u = x - i,
        v = y - j,
        a = u * u * (3 - 2 * u),
        b = v * v * (3 - 2 * v)
      return (h(i, j, s) * (1 - a) + h(i + 1, j, s) * a) * (1 - b) + (h(i, j + 1, s) * (1 - a) + h(i + 1, j + 1, s) * a) * b
    }
  for (let c = 0; c < 4; c++) {
    const D = new Float32Array(LADO * LADO)
    for (let y = 0; y < LADO; y++)
      for (let x = 0; x < LADO; x++) {
        const u = (x + 0.5) / LADO - 0.5,
          v = (y + 0.5) / LADO - 0.5
        let f = 0,
          a = 0.5
        for (let o = 0, k = 4; o < 5; o++, k *= 2.03, a *= 0.52) f += a * (1 - Math.abs(2 * ruido(u * k + 9, v * k + 9, c * 7 + o) - 1))
        D[y * LADO + x] =
          Math.max(0, Math.min(1, (0.46 - Math.hypot(u, v)) * 3.4 + (f - 0.62) * 1.5)) * Math.min(1, (0.5 - Math.hypot(u, v)) * 9)
      }
    const at = (x: number, y: number) => D[Math.max(0, Math.min(LADO - 1, y)) * LADO + Math.max(0, Math.min(LADO - 1, x))]
    for (let y = 0; y < LADO; y++)
      for (let x = 0; x < LADO; x++)
        d.set(
          [
            Math.max(0, Math.min(255, 128 + (at(x - 2, y) - at(x + 2, y)) * 260)),
            Math.max(0, Math.min(255, 128 + (at(x, y - 2) - at(x, y + 2)) * 260)),
            Math.max(0, at(x, y)) * 255,
            255,
          ],
          ((y + (c >> 1) * LADO) * S + x + (c & 1) * LADO) * 4,
        )
  }
  const t = new THREE.DataTexture(d, S, S)
  t.magFilter = THREE.LinearFilter
  t.minFilter = THREE.LinearMipmapLinearFilter
  t.generateMipmaps = true
  t.needsUpdate = true
  return t
}
const VERTICE = `attribute vec4 aP,aV,aC,aS;attribute vec2 aK;uniform float uT;uniform vec3 uViento;
varying vec2 vU;varying vec4 vC;varying float vE,vCl;varying vec2 vG;varying float vId,vAltura;
void main(){
  float t=uT-aP.w,e=t/max(aV.w,.001); vU=position.xy; vC=aC; vE=e; vCl=aK.x; vId=aK.y; vG=vec2(1.,0.);
  if(t<0.||e>=1.){gl_Position=vec4(2.,2.,2.,1.);return;}
  float k=max(aS.z,.001),d=(1.-exp(-k*t))/k; vec3 v=aV.xyz*exp(-k*t)+vec3(0.,aS.w*d,0.);
  vec3 p=aP.xyz+aV.xyz*d+vec3(0.,aS.w/k*(t-d),0.); if(aK.x<.5)p+=uViento*(t-d);
  float r=mix(aS.x,aS.y,1.-(1.-e)*(1.-e)); vec4 m=viewMatrix*vec4(p,1.);
  vec2 q=position.xy;
  if(aK.x>1.5&&aK.x<2.5||aK.x>3.5){ // las chispas y las gotas se alargan en el sentido de la marcha
    vec2 w=(viewMatrix*vec4(v,0.)).xy; float l=length(w); vec2 a=l>.01?w/l:vec2(0.,1.); float s=1.+min(l*(aK.x>3.5?.22:.5),9.);
    q=a*q.y*s+vec2(a.y,-a.x)*q.x;
  }else{ float g=aK.y*6.283+t*(aK.y-.5)*.9; vG=vec2(cos(g),sin(g)); q=mat2(vG.x,vG.y,-vG.y,vG.x)*q; }
  // Altura de cada esquina respecto al centro inicial de la bocanada, en metros.
  vAltura=p.y-aP.y+dot(viewMatrix[1].xy,q)*r;
  m.xy+=q*r; gl_Position=projectionMatrix*m;
}`
const FRAGMENTO = `uniform sampler2D tB;uniform vec3 uSol,uAmb,uDir;varying vec2 vU;varying vec4 vC;varying float vE,vCl;varying vec2 vG;varying float vId,vAltura;
void main(){
  float r=length(vU),suma=0.,a; vec3 c;
  if(vCl<1.5){
    float n=floor(vId*3.999); vec3 b=texture2D(tB,(vU*.49+.5+vec2(mod(n,2.),floor(n*.5)))*.5).rgb;
    vec2 g=(b.rg*2.-1.); g=mat2(vG.x,vG.y,-vG.y,vG.x)*g; float z=sqrt(max(1.-dot(g,g),0.)),luz=.5+.5*dot(vec3(g,z),uDir);
    float roe=vE*.62; a=smoothstep(roe,roe+.42,b.b)*(1.-vE*vE);
    if(vCl<0.){
      // Espesor de una nube esférica a lo largo del rayo. Absorción según la densidad local.
      float espesor=2.*sqrt(max(0.,1.-r*r));
      a=(1.-exp(-espesor*a))*smoothstep(-.19,.13,vAltura);
    }
    c=vC.rgb*(uAmb+uSol*luz*luz);
    if(vCl>.5){ // bola de fuego: blanca al nacer, naranja después y hollín al final
      float q=clamp(b.b*1.5-vE*1.9+.12,0.,1.); c=mix(c,vec3(9.,3.1,.55)*q*q+vec3(2.2,.5,.05)*q,smoothstep(.02,.3,q)); suma=smoothstep(.1,.6,q)*.75; a=max(a,q);
    }
    a*=smoothstep(0.,.05,vE);
  }else if(vCl<2.5){a=(1.-smoothstep(.1,1.,r))*(1.-vE*vE);c=vC.rgb*7.;suma=.9;}
  else if(vCl<3.5){a=pow(max(1.-r,0.),2.2)*(1.-vE)*(1.-vE);c=vC.rgb*9.;suma=1.;}
  else{a=(1.-smoothstep(.2,1.,r))*(1.-vE);c=vC.rgb*(uAmb*1.2+uSol*.8);}
  a*=vC.a; if(a<.004)discard;
  gl_FragColor=vec4(c,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  gl_FragColor=vec4(gl_FragColor.rgb*a,a*(1.-suma));
}`

export class Particulas {
  mesh: THREE.Mesh
  private geo = new THREE.InstancedBufferGeometry()
  private at: Record<'aP' | 'aV' | 'aC' | 'aS' | 'aK', THREE.InstancedBufferAttribute>
  private mat: THREE.ShaderMaterial
  private i = 0
  private t = 0
  /** Cuándo muere la última. */ private fin = 0
  private c = new THREE.Color()
  /** Las que se han anotado y siguen vivas, como mucho. */
  get vivas() {
    return this.geo.instanceCount
  }
  constructor(s: THREE.Scene) {
    const q = new THREE.PlaneGeometry(2, 2),
      A = (n: number) => new THREE.InstancedBufferAttribute(new Float32Array(N * n), n).setUsage(THREE.DynamicDrawUsage)
    this.geo.setAttribute('position', q.attributes.position)
    this.geo.setIndex(q.index)
    this.at = { aP: A(4), aV: A(4), aC: A(4), aS: A(4), aK: A(2) } as typeof this.at
    for (const [k, a] of Object.entries(this.at)) this.geo.setAttribute(k, a)
    this.geo.instanceCount = 0
    this.mat = new THREE.ShaderMaterial({
      uniforms: {
        uT: { value: 0 },
        tB: { value: bocanadas() },
        uViento: { value: new THREE.Vector3(0.7, 0, 0.35) },
        uSol: { value: new THREE.Color() },
        uAmb: { value: new THREE.Color() },
        uDir: { value: new THREE.Vector3(0, 1, 0) },
      },
      vertexShader: VERTICE,
      fragmentShader: FRAGMENTO,
      transparent: true,
      depthWrite: false,
      // color ya multiplicado por la opacidad: con opacidad cero, la partícula solo suma luz
      blending: THREE.CustomBlending,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor,
    })
    this.mesh = new THREE.Mesh(this.geo, this.mat)
    this.mesh.frustumCulled = false
    this.mesh.renderOrder = 5
    s.add(this.mesh)
  }
  pon(clase: Clase, e: Emision) {
    const i = this.i++ % N,
      { aP, aV, aC, aS, aK } = this.at,
      n = this.t + (e.espera ?? 0)
    aP.setXYZW(i, e.x, e.y, e.z, n)
    aV.setXYZW(i, e.vx ?? 0, e.vy ?? 0, e.vz ?? 0, e.vida)
    this.c.set(e.color ?? '#ffffff')
    aC.setXYZW(i, this.c.r, this.c.g, this.c.b, e.alfa ?? 1)
    aS.setXYZW(i, e.r[0], e.r[1], e.freno ?? 0, e.g ?? 0)
    aK.setXY(i, clase === 'neumatico' ? -1 : CLASES.indexOf(clase), Math.random())
    for (const a of Object.values(this.at)) {
      a.addUpdateRange(i * a.itemSize, a.itemSize)
      a.needsUpdate = true
    }
    this.fin = Math.max(this.fin, n + e.vida)
    this.geo.instanceCount = Math.min(N, Math.max(this.geo.instanceCount, i + 1))
  }
  update(dt: number) {
    if (!this.geo.instanceCount) return
    this.t += dt
    if (this.t > this.fin) {
      this.geo.instanceCount = this.i = this.t = this.fin = 0
      return
    }
    this.mat.uniforms.uT.value = this.t
  }
  /** Luz de la escena, para que el humo sea claro al sol y oscuro de noche. */
  luz(sol: THREE.DirectionalLight, cam: THREE.Camera, noche: number) {
    const u = this.mat.uniforms
    u.uSol.value.copy(sol.color).multiplyScalar(sol.intensity * 0.3)
    u.uAmb.value.setRGB(0.34, 0.38, 0.45).multiplyScalar(1 - 0.86 * noche)
    ;(u.uDir.value as THREE.Vector3).copy(sol.position).sub(sol.target.position).normalize().transformDirection(cam.matrixWorldInverse)
  }
}
