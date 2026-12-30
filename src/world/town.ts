/** Edificios, calles, puentes, vías y río a partir de los datos catastrales y de OSM. */
import * as THREE from 'three'
import { WorldMap, rnd, Road } from './map'
import { Geo } from './geo'
import { materialCauce } from './rio'
import { surfaceMaterial, solid, L, ALTO_V, ALTO_F } from './surface'
import { MUROS } from '../places/calles/comun'

export const night = { value: 0 }
const WALL = ['#e9dcc0', '#dcb98f', '#f2ead9', '#cf9a72', '#e6cdab', '#f4f0e6', '#c08f6c', '#d9d2c2', '#b06d4f', '#e3b9a0', '#eadfa9'].map(
  c => new THREE.Color(c),
)
const CAL = new THREE.Color(1.42, 1.32, 1.2)
const ROOF = ['#b5623f', '#a9573a', '#c07148', '#9c5238'].map(c => new THREE.Color(c))
/** Tierra apagada con la que se rebaja el color del canto de las tejas. */
const TIERRA = new THREE.Color('#a58d78')
const FLAT = ['#b9a48c', '#a8553b', '#c8bda9'].map(c => new THREE.Color(c))

export const facade = surfaceMaterial({
  attrs: 'attribute vec3 aw; attribute vec4 fuv; flat varying vec3 vAw; varying vec2 vF; flat varying vec2 vM;' + ALTO_V,
  vars: 'vAw=aw; vF=fuv.xy; vM=fuv.zw; vAlto=alto(vWp,vWn);',
  uniforms: { uNight: night },
  // aw.x: tipo (0 pared ciega, 1 vivienda, 2 nave, 3 teja, 4 azotea); aw.y: semilla; aw.z: plantas; fuv.zw: ancho de tramo y alto de planta en metros
  head: `${ALTO_F} flat varying vec3 vAw; varying vec2 vF; flat varying vec2 vM; uniform float uNight;
  vec3 slats(float y,float step,vec3 c,float fade){float t=fract(y/step);gBump=mix(gBump,vec3(0.,(t-.5)*1.1,0.),fade);return c*mix(1.,.62+.5*smoothstep(0.,.35,t),fade);}
  float sh(vec2 q,vec2 r){vec2 e=r-abs(q);return .45+.55*smoothstep(0.,.32,min(e.x,min(e.y,r.y-q.y)));}`,
  body: `
  vec3 N=normalize(vWn),T,B; vec3 tint=diffuseColor.rgb; float sd=vAw.y; int ty=int(vAw.x+.5);bool shop=ty==5;if(shop)ty=1; float mc=macro(vec2(vWp.x+vWp.z,vWp.y*.7+vWp.z*.3));
  if(ty>=3||N.y>.5){
    if(abs(N.y)>.985){T=vec3(1.,0.,0.);B=vec3(0.,0.,-1.);}else{T=normalize(vec3(N.z,0.,-N.x));B=cross(N,T);}
    vec2 p=vec2(dot(vWp,T),dot(vWp,B)); if(ty==3){vec3 rc=tint*lay(p,3,4.2,1.1,T,B);tint=mix(vec3(dot(rc,vec3(.33))),rc,.78)*mc*mc*.92;} else tint*=lay(p,ty==4?5:10,ty==4?1.6:4.,.6,T,B)*mc;
  }else{
    T=normalize(vec3(N.z,0.,-N.x));B=vec3(0.,1.,0.); vec2 p=vec2(dot(vWp,T),vWp.y); vec3 V=normalize(cameraPosition-vWp),Vt=vec3(dot(V,T),V.y,max(dot(V,N),.12));
    float st=fract(sd*7.31); int l=st>.93?1:st>.80?2:0; float zoc=vF.y*vM.y;
    vec3 base=l==0?mix(vec3(1.),lay(p,0,3.2,.9,T,B),.75):lay(p,l,l==1?2.4:1.15,1.,T,B); if(l>0)tint=mix(tint,vec3(.62,.56,.48),l==1?.75:.25);
    base*=tint*mix(1.,mc,.8);
    float gr=texture(uCol,vec3(vec2(p.x*.55,p.y*.045)+sd,9.)).g/.3111; base*=mix(1.,clamp(gr,.6,1.1),.35);
    if(ty==1&&l==0&&fract(sd*17.7)>.45){float z=smoothstep(.02,-.02,zoc-.95);base=mix(base,vec3(.46,.42,.37)*tx(p/2.,10),z*.85);}
    base*=1.-.32*smoothstep(1.1,0.,zoc)*(.5+.5*gr); base*=1.-.22*smoothstep(.5,0.,(vAw.z-vF.y)*vM.y);
    float ru=.5; if(uDet>.5){if(uDet>1.5||vAlto<1.7)ru=texture(uRui,p*.19+sd).r;base=bajos(base,vAlto,ru);
      // chorretones bajo el alero: largos donde la veta es oscura
      float al=(vAw.z-vF.y)*vM.y,ch=smoothstep(.25+2.4*(1.-clamp(gr,0.,1.)),0.,al);base*=1.-ch*vec3(.24,.25,.27);gRough=mix(gRough,1.,ch*.6);grano(p*1.1,l==0?.6:.8,T,B);}
    if((ty==1||ty==2)&&vF.y>0.){
      vec2 id=floor(vF),m=fract(vF)*vM,w=max(fwidth(vF*vM)*.6,vec2(.002)); float fade=clamp(1.5-max(w.x,w.y)*6.,0.,1.),s=h21(id+floor(sd*97.)),cx=vM.x*.5;
      float k=floor(fract(sd*13.7)*5.); vec3 wood=k<1.?vec3(.045,.12,.075):k<2.?vec3(.16,.075,.035):k<3.?vec3(.52,.50,.46):k<4.?vec3(.30,.17,.08):vec3(.22,.24,.26);
      bool gf=id.y<.5,gar=gf&&s>.66,bal=!gf&&fract(sd*31.)>.5&&mod(id.x,2.)<.5; float dp=.2; vec2 c,r;
      if(ty==2){c=vec2(cx,vM.y*.72);r=vec2(vM.x*.42,vM.y*.13);gar=false;gf=false;dp=.12;}
      else if(gf){r=gar?vec2(min(1.35,cx-.2),1.2):vec2(.52,1.1);c=vec2(cx,r.y);}
      else if(bal){r=vec2(.55,1.12);c=vec2(cx,1.14);}
      else{r=vec2(.52+.08*fract(sd*5.),.68);c=vec2(cx,1.62);}
      // recerco y alféizar
      float fr=bx(m,c+vec2(0.,gf||bal?.06:0.),r+vec2(.13,gf||bal?.07:.13),w); if(ty==1&&fract(sd*23.)>.4)base=mix(base,mix(tint*1.2+.05,vec3(.62,.58,.5),fract(sd*3.))*mix(1.,mc,.5),fr*fade*(shop&&gf?0.:1.));
      if(ty==1&&!gf&&!bal){float si=bx(m,vec2(c.x,c.y-r.y-.05),vec2(r.x+.12,.045),w);base=mix(base,vec3(.55,.51,.45),si*fade);base*=1.-.35*fade*bx(m,vec2(c.x,c.y-r.y-.17),vec2(r.x+.1,.07),w+.03);
        // lavado del alféizar, más marcado en las esquinas
        if(uDet>.5){float by=c.y-r.y-.1-m.y,bw=abs(m.x-c.x);base*=1.-step(0.,by)*smoothstep(.35+.9*ru,0.,by)*smoothstep(r.x+.16,r.x+.02,bw)*(.35+.65*smoothstep(.1,r.x,bw))*vec3(.26,.27,.29);}}
      float op=shop&&gf?0.:bx(m,c,r,w); vec2 q=m-c; vec3 inn=base; vec3 bump0=gBump; float ro=gRough,me=0.; vec3 em=vec3(0.);
      if(op>.001){
        vec2 h=q-Vt.xy/Vt.z*dp; vec2 a=abs(h)-r; float occ=sh(h,r);
        if(max(a.x,a.y)>0.&&fade>.05){ // jamba, dintel o alféizar vistos de canto
          float d2=dp-max(max(abs(q.x)-r.x,abs(q.y)-r.y),0.);(void)(d2);
          inn=base*(a.x>a.y?.62:h.y>0.?.34:.95); gBump=a.x>a.y?-T*sign(h.x)*.9:vec3(0.,h.y>0.?-.9:.9,0.);
        }else{
          gBump=vec3(0.); float fd=clamp(1.3-max(w.x,w.y)*22.,0.,1.);
          if(gf&&gar){inn=slats(h.y,.11,mix(vec3(.36,.36,.35),wood,step(.5,fract(s*9.))),fd)*occ;ro=.5;}
          else if(gf){float pn=bx(vec2(abs(h.x),h.y),vec2(.26,.45),vec2(.16,.42),w+.01)+bx(vec2(abs(h.x),h.y),vec2(.26,-.6),vec2(.16,.3),w+.01);float gl=step(.55,fract(s*7.))*bx(h,vec2(0.,.45),vec2(.36,.42),w);
            inn=wood*(1.-.28*pn)*(1.-.5*fd*smoothstep(.02,.004,abs(h.x)));inn=mix(inn,vec3(.02,.025,.03),gl);ro=mix(.55,.08,gl);inn*=occ;}
          else{
            float drop=ty==2?0.:s>.78?1.:s>.42?fract(s*13.)*.7:0.,top=(r.y-h.y)/(2.*r.y);
            vec3 fc=k<1.5?vec3(.24,.14,.08):vec3(.60,.59,.56);
            float bars=1.-bx(abs(h),vec2(r.x*.5+.01,0.),vec2(r.x*.5-.05,r.y-.06),w); float cu=step(.4,fract(s*21.))*smoothstep(.1,.3,abs(h.x)/r.x-.25+.1*sin(h.x*60.)*.3);
            vec3 gl=mix(vec3(.018,.022,.026),vec3(.30,.28,.25)*(.8+.2*sin(h.x*70.)),cu*.6);
            float on=step(.52,h21(id*3.1+sd*50.)); em=vec3(1.,.62,.27)*on*uNight*(1.-bars)*(.55+.5*cu)*.8;
            inn=mix(gl,fc,bars); ro=mix(.06,.5,bars);
            if(top<drop){inn=slats(h.y,.055,mix(wood,wood*1.3+.05,step(.5,fract(sd*41.))),fd);ro=.55;em*=0.;}
            inn*=mix(1.,occ,.85);
          }
        }
        op*=fade; base=mix(base*mix(1.,.72,op),inn,op); gBump=mix(bump0,gBump,op); gRough=mix(gRough,ro,op); gEmit=em*op;
      }
      if(ty==2)base*=.93+.07*step(.5,fract(p.x*2.6));
    }
    tint=base;
  }
  diffuseColor.rgb=tint;`
    .replace('(void)(d2);', '')
    .replace(/float d2=[^;]+;/, ''),
})

const CH = 256
/** Las calzadas pesan poco: sectores mayores, menos llamadas. */
const CR = 512
/** Coronación de una casa genérica, para darle volumen de cerca: contorno del muro y, con cubierta inclinada, del vuelo; ambos en x, y, z y con los mismos vértices. */
export interface Remate {
  x: number
  z: number
  planta: number[]
  muro: number[]
  vuelo?: number[]
  tono: THREE.Color
  teja: THREE.Color
  nave: boolean
  /** Escala del vuelo: menor en tapias y cobertizos. */
  k: number
}
export function buildTown(map: WorldMap, skip: Set<number>, shops: Set<number>) {
  const bal: number[] = [],
    root = new THREE.Group(),
    buckets = new Map<string, { g: Geo; aw: number[]; f: number[]; bal: number[] }>(),
    remates: Remate[] = []
  for (const [i, b] of map.buildings.entries()) {
    if (b.patio || skip.has(b.g)) continue
    const cx = b.r[0],
      cz = b.r[1],
      k = `${Math.floor(cx / CH)},${Math.floor(cz / CH)}`
    let q = buckets.get(k)
    if (!q) buckets.set(k, (q = { g: new Geo(false), aw: [], f: [], bal }))
    building(q, b.r, b.y, b.lo, b.f, b.g, shops.has(b.g), map.orto.roofs[i], MUROS[i], b.m, remates)
  }
  for (const { g, aw, f } of buckets.values()) {
    const geo = g.build()
    geo.setAttribute('aw', new THREE.Float32BufferAttribute(aw, 3))
    geo.setAttribute('fuv', new THREE.Float32BufferAttribute(f, 4))
    const m = new THREE.Mesh(geo, facade)
    m.castShadow = m.receiveShadow = true
    m.matrixAutoUpdate = false
    root.add(m)
  }
  return { root, balconies: bal, remates }
}
function building(
  q: { g: Geo; aw: number[]; f: number[]; bal: number[] },
  r: number[],
  y: number,
  lo: number,
  fl: number,
  id: number,
  shop: boolean,
  hex = 0,
  muro?: { c: string; s: number; n: [number, number]; todo?: boolean; medida?: boolean },
  med?: number[],
  remates: Remate[] = [],
) {
  // la foto aérea está a pleno sol: se baja la luminosidad hasta un color propio del material
  const real = hex ? new THREE.Color(hex).multiplyScalar(0.52) : null,
    tile = !real || (hex >> 16) - (hex & 255) > 34
  const { g } = q,
    n = r.length / 2
  let area = 0,
    mx = 0,
    mz = 0
  for (let i = 0, j = n - 1; i < n; j = i++) {
    area += r[j * 2] * r[i * 2 + 1] - r[i * 2] * r[j * 2 + 1]
    mx += r[i * 2] / n
    mz += r[i * 2 + 1] / n
  }
  const ccw = area > 0
  area = Math.abs(area) / 2
  const ind = area > 900 && fl < 4,
    // las fachadas modeladas con fotografías mandan sobre la medida
    m5 = muro && !muro.medida ? undefined : med,
    H = m5 ? Math.max(m5[0] / 10, shop ? 3.2 : 0) : ind ? fl * 5 : fl * 3 + (fl > 1 ? 0.2 : -0.2),
    top = y + H,
    seed = rnd(id * 1.37)
  // el Catastro cuenta plantas que no siempre se ven: se reparten según la altura medida
  if (m5 && (ind || H / fl < 2.5 || H / fl > 4.1)) fl = Math.max(1, Math.round(H / (ind ? 5 : 3.05)))
  const wall = WALL[Math.floor(seed * WALL.length)].clone()
  if (ind) wall.set(seed > 0.5 ? '#cfcac0' : '#b98a6c')
  if (muro) wall.set(muro.c)
  // los blancos de cal: vetas, zócalo y cielo les quitan luz y los enfrían; se compensa para que sigan siendo blancos
  if (muro && wall.b > 0.75) wall.multiply(CAL)
  const type = ind ? 2 : area < 22 ? 0 : shop ? 5 : 1
  const quad = (a: number[], b: number[], c: number[], d: number[], col: THREE.Color, fa: number[][], t: number, bw: number) => {
    const o = g.n
    g.pos.push(...a, ...b, ...c, ...d)
    for (let i = 0; i < 4; i++) {
      g.col.push(col.r, col.g, col.b)
      q.aw.push(t, muro ? 0.013 + muro.s / 7.31 : seed, fl)
      q.f.push(...fa[i], bw, H / fl)
    }
    g.idx.push(o, o + 1, o + 2, o, o + 2, o + 3)
  }
  const roofTri = (a: number[], b: number[], c: number[], col: THREE.Color, t = 3) => {
    // orienta siempre hacia arriba
    const up = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]) > 0
    g.tri(a, up ? b : c, up ? c : b, col)
    for (let i = 0; i < 3; i++) {
      q.aw.push(t, seed, fl)
      q.f.push(0, 0, 1, 1)
    }
  }
  for (let i = 0; i < n; i++) {
    let a = i,
      b = (i + 1) % n
    if (ccw) [a, b] = [b, a]
    const x0 = r[a * 2],
      z0 = r[a * 2 + 1],
      x1 = r[b * 2],
      z1 = r[b * 2 + 1],
      L = Math.hypot(x1 - x0, z1 - z0)
    if (L < 0.05) continue
    const bays = L < 2.3 ? 0 : Math.max(1, Math.round(L / (ind ? 6 : 3.3))),
      own = muro && (muro.todo || ((z0 - z1) * muro.n[0] + (x1 - x0) * muro.n[1]) / L > 0.3),
      t = bays && !own ? (type === 5 && muro ? 1 : type) : 0,
      u = Math.max(bays, 1),
      v0 = (lo - y) / (H / fl)
    quad(
      [x0, lo, z0],
      [x1, lo, z1],
      [x1, top, z1],
      [x0, top, z0],
      wall,
      [
        [0, v0],
        [u, v0],
        [u, fl],
        [0, fl],
      ],
      t,
      L / u,
    )
    if ((t === 1 || t === 5) && (seed * 31) % 1 > 0.5)
      for (let k = 0; k < bays; k += 2)
        for (let e = 1; e < fl; e++) {
          const m = (k + 0.5) / bays
          q.bal.push(x0 + (x1 - x0) * m, y + (e * H) / fl, z0 + (z1 - z0) * m, Math.atan2(-(z1 - z0), x1 - x0))
        }
  }
  /** Las fachadas modeladas a mano ya llevan su cornisa. */
  const remata = (muro3: number[], vuelo: number[] | undefined, teja: THREE.Color) => {
    if (!muro)
      remates.push({
        x: mx,
        z: mz,
        planta: r,
        muro: muro3,
        vuelo,
        tono: wall.clone().multiplyScalar(1.08),
        teja: teja.clone().lerp(TIERRA, 0.35),
        nave: ind,
        k: H < 3.5 ? 0.6 : 1,
      })
  }
  const P = (i: number, h: number, o = 1) => [mx + (r[i * 2] - mx) * o, h, mz + (r[i * 2 + 1] - mz) * o]
  if (m5?.[4]) {
    const g5 = (m5[2] * Math.PI) / 180,
      k = m5[4] / 100,
      eje = m5[3] / 10,
      T = (x: number, z: number) => (x - r[0]) * Math.cos(g5) + (z - r[1]) * Math.sin(g5) - eje,
      cum = y + Math.max(m5[1] / 10, H),
      A = (x: number, z: number) => Math.max(cum - k * Math.abs(T(x, z)), top)
    // hastiales: lo que la cubierta sube por encima del alero
    for (let i = 0; i < n; i++) {
      let a = i,
        b = (i + 1) % n
      if (ccw) [a, b] = [b, a]
      const p = [r[a * 2], r[a * 2 + 1]],
        o = [r[b * 2], r[b * 2 + 1]],
        t0 = T(p[0], p[1]),
        t1 = T(o[0], o[1]),
        L = [p]
      if (t0 * t1 < -0.01) L.push([p[0] + ((o[0] - p[0]) * t0) / (t0 - t1), p[1] + ((o[1] - p[1]) * t0) / (t0 - t1)])
      L.push(o)
      for (let j = 1; j < L.length; j++) {
        const [[x0, z0], [x1, z1]] = [L[j - 1], L[j]],
          h0 = A(x0, z0),
          h1 = A(x1, z1)
        if (h0 < top + 0.05 && h1 < top + 0.05) continue
        const z4 = [0, 0]
        quad([x0, top, z0], [x1, top, z1], [x1, h1, z1], [x0, h0, z0], wall, [z4, z4, z4, z4], 0, 1)
      }
    }
    // cada triángulo de la planta se parte por la cumbrera; el vuelo sigue la pendiente
    const vuelo = 1 + 0.3 / Math.sqrt(area / 3),
      R = Array.from({ length: n }, (_, i) => new THREE.Vector2(mx + (r[i * 2] - mx) * vuelo, mz + (r[i * 2 + 1] - mz) * vuelo)),
      c = real && tile ? real.lerp(ROOF[Math.floor(seed * 71) % 4], 0.45) : (real ?? ROOF[Math.floor(seed * 71) % 4])
    for (const t of THREE.ShapeUtils.triangulateShape(R, []))
      for (const s of [1, -1]) {
        const o: number[][] = []
        for (let i = 0; i < 3; i++) {
          const a = R[t[i]],
            b = R[t[(i + 1) % 3]],
            ta = T(a.x, a.y) * s,
            tb = T(b.x, b.y) * s
          if (ta >= 0) o.push([a.x, cum - k * ta, a.y])
          if (ta * tb < 0) o.push([a.x + ((b.x - a.x) * ta) / (ta - tb), cum, a.y + ((b.y - a.y) * ta) / (ta - tb)])
        }
        for (let i = 2; i < o.length; i++) roofTri(o[0], o[i - 1], o[i], c, tile && !ind ? 3 : 0)
      }
    const w3: number[] = [],
      v3: number[] = []
    for (let i = 0; i < n; i++) {
      const a = R[i],
        b = R[(i + 1) % n],
        ta = T(a.x, a.y),
        tb = T(b.x, b.y),
        cruza = ta * tb < -0.01 ? [0, ta / (ta - tb)] : [0]
      for (const t of cruza) {
        const x = a.x + (b.x - a.x) * t,
          z = a.y + (b.y - a.y) * t,
          X = mx + (x - mx) / vuelo,
          Z = mz + (z - mz) / vuelo
        v3.push(x, cum - k * Math.abs(T(x, z)), z)
        w3.push(X, cum - k * Math.abs(T(X, Z)), Z)
      }
    }
    remata(w3, v3, c)
    return
  }
  const d = (i: number, j: number) => Math.hypot(r[i * 2] - r[j * 2], r[i * 2 + 1] - r[j * 2 + 1])
  if (!m5 && tile && n === 4 && !ind && fl < 5 && area > 14) {
    // cubierta a dos aguas de teja
    const c = real ? real.lerp(ROOF[Math.floor(seed * 71) % 4], 0.45) : ROOF[Math.floor(seed * 71) % 4],
      s = d(0, 1) + d(2, 3) < d(1, 2) + d(3, 0) ? 0 : 1,
      I = [0, 1, 2, 3].map(i => (i + s) % 4),
      w = Math.min(d(I[0], I[1]), 9),
      h = top + w * 0.24
    const E = I.map(i => P(i, top - 0.12, 1.05)),
      m = (a: number[], b: number[]) => [(a[0] + b[0]) / 2, h, (a[2] + b[2]) / 2],
      A = m(E[0], E[1]),
      B = m(E[2], E[3])
    const G = (a: number, b: number) => {
      const u = P(a, 0),
        v = P(b, 0)
      return [(u[0] + v[0]) / 2, h - 0.06, (u[2] + v[2]) / 2]
    }
    roofTri(E[1], E[2], B, c)
    roofTri(E[1], B, A, c)
    roofTri(E[3], E[0], A, c)
    roofTri(E[3], A, B, c)
    // cada cara lleva sus propios vértices: compartidos, las normales opuestas se anulan y el muro sale en blanco
    for (const [a, b, t] of [
      [P(I[0], top), P(I[1], top), G(I[0], I[1])],
      [P(I[2], top), P(I[3], top), G(I[2], I[3])],
    ])
      for (const cara of [
        [a, b, t],
        [a, t, b],
      ]) {
        const o = g.n
        for (const p of cara) {
          g.pos.push(...p)
          g.col.push(wall.r, wall.g, wall.b)
          q.aw.push(0, seed, fl)
          q.f.push(0, 0, 1, 1)
        }
        g.idx.push(o, o + 1, o + 2)
      }
    const v3 = [E[0], A, E[1], E[2], B, E[3]]
    remata(
      v3.flatMap(p => [mx + (p[0] - mx) / 1.05, p[1] + (h - p[1]) / 21, mz + (p[2] - mz) / 1.05]),
      v3.flat(),
      c,
    )
    return
  }
  const col = real ?? (ind ? new THREE.Color('#a9a59c') : FLAT[Math.floor(seed * 53) % 3]),
    pts = []
  for (let i = 0; i < n; i++) pts.push(new THREE.Vector2(r[i * 2], r[i * 2 + 1]))
  for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(pts, []))
    roofTri(
      P(a, top - (ind ? 0 : 0.02)),
      P(b, top - (ind ? 0 : 0.02)),
      P(c, top - (ind ? 0 : 0.02)),
      col,
      ind ? 0 : m5 && tile && real ? 3 : 4,
    )
  remata(
    pts.flatMap(p => [p.x, top, p.y]),
    undefined,
    col,
  )
}

const RC: Record<string, string> = {
  track: '#b89c76',
  path: '#c2a982',
  footway: '#cfc6b4',
  steps: '#c4b7a0',
  pedestrian: '#c9bba4',
  cycleway: '#c9807c',
  rail: '#8f8579',
}
const roadMaterial = () =>
  surfaceMaterial({
    attrs: 'attribute vec4 rd; varying vec4 vR;',
    vars: 'vR=rd;',
    params: { polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 },
    // rd: posición transversal en metros, avance en metros, ancho, tipo (0 camino, 1 calle, 2 carretera, 3 vía)
    head: 'varying vec4 vR; float ln(float d,float w){float a=fwidth(d);return smoothstep(w+a,w-a*.2,abs(d))*clamp(w*3./max(a,.0001),0.,1.);}',
    body: `vec3 c=diffuseColor.rgb;float x=vR.x,hw=vR.z*.5; vec3 T=vec3(1.,0.,0.),B=vec3(0.,0.,-1.); vec2 p=vec2(vWp.x,-vWp.z); float mc=macro(p*1.7);
  if(vR.w>2.5){c*=lay(p,9,2.,1.4,T,B)*1.1;float t=fract(vR.y*1.6),sl=step(abs(x),1.2)*step(.55,t);c=mix(c,vec3(.10,.07,.05)*mc,sl);float ra=max(ln(x-.6,.05),ln(x+.6,.05));c=mix(c,vec3(.45,.42,.40),ra);gRough=mix(gRough,.3,ra);gMetal=ra*.8;gBump*=1.-ra;}
  else if(vR.w>.5){
    c*=lay(p,4,3.4,.8,T,B)*mix(.72,1.12,smoothstep(.75,1.2,mc)); // parches y desgaste
    float ru=exp(-pow((abs(abs(x)-hw*.5)-.75)*2.2,2.));c*=1.-.13*ru; gRough=clamp(gRough-.08*ru,.3,1.);
    vec4 r=uDet>.5?texture(uRui,p*.085):vec4(.5,.5,0.,.5); // en calidad media esta lectura sustituye a la de la roca
    float cr=uDet>.5&&uDet<1.5?.45+r.r*1.1:texture(uCol,vec3(p*.11,8.)).g/.2832; c*=1.-.35*smoothstep(.62,.5,cr)*step(1.5,uDet);
    float ed=hw-abs(x);
    if(uDet>.5){
      // zanjas tapadas: un rectángulo de asfalto más nuevo en uno de cada cuatro tramos de 11 m, con la junta sellada
      float tr=vR.y/11.,id=floor(tr),s=h21(vec2(id,floor(vR.z*7.+.37))); vec2 q=vec2(x-(s*4.-.5)*hw*.9,(tr-id-.5)*11.),t=vec2(.55+s*2.2,1.+s*12.),w=max(fwidth(vec2(x,vR.y)),vec2(.015));
      if(s<.25){float z=bx(q,vec2(0.),t,w)*step(.6,ed),j=bx(q,vec2(0.),t+.05,w)*step(.6,ed)-z;c*=1.-.24*z-.45*max(j,0.);gRough=mix(gRough,gRough*.8,z);}
      float mo=smoothstep(.52,.8,r.r);c*=1.-.2*mo;gRough=mix(gRough,gRough*.72,mo);
      c*=1.-.45*smoothstep(.45,.9,r.b)*smoothstep(.5,.7,1.-r.r);
      float po=smoothstep(.35+1.1*r.r,.3,ed);c=mix(c,vec3(.30,.27,.22),po*.38);gRough=mix(gRough,1.,po);
      grano(p*1.3,.8,T,B);
    }
    vec3 kerb=vec3(.50,.48,.44)*tx(p/1.5,10)*(1.-.5*ln(fract(vR.y)-.5,.012));
    if(vR.w<1.5){float k=smoothstep(.40,.37,ed);c=mix(c,kerb,k);c*=1.-.45*smoothstep(.12,0.,abs(ed-.42));}
    if(vR.w>1.5){float wr=smoothstep(.62,.95,cr*.6+mc*.4)*.75+.12;c=mix(c,vec3(.78),max(ln(abs(x)-hw+.35,.06),ln(x,.06)*step(.5,fract(vR.y/9.)))*wr);}
  }else{c*=lay(p,9,2.8,1.2,T,B)*mc;if(uDet>.5){float r=texture(uRui,p*.06).r,h=smoothstep(.5,.2,r);c*=mix(vec3(1.),vec3(1.12,1.07,.97),smoothstep(.5,.8,r))*(1.-.24*h);gRough=clamp(gRough-.14*h,.3,1.);grano(p*.9,.9,T,B);}}
  diffuseColor.rgb=c;`,
  })
/** Tipo de vía para el sombreador: 0 camino, 1 calle con bordillo, 2 carretera, 3 vía de tren. */
export const tipoVia = (r: Road) => (r.k === 'rail' ? 3 : RC[r.k] ? 0 : r.w >= 6.5 || r.k.includes('primary') || r.k === 'trunk' ? 2 : 1)
/** Borde, eje y borde de la calzada en el punto `i`, tal como se dibujan. */
export function filaCalzada(map: WorldMap, r: Road, i: number) {
  const p = r.p,
    n = p.length / 3,
    hw = r.k === 'rail' ? 1.7 : r.w / 2,
    type = tipoVia(r),
    lift = r.b ? 0.02 : type === 0 ? 0.05 : type === 3 ? 0.12 : 0.08,
    a = Math.max(0, i - 1),
    b = Math.min(n - 1, i + 1),
    tx = p[b * 3] - p[a * 3],
    tz = p[b * 3 + 2] - p[a * 3 + 2],
    l = Math.hypot(tx, tz) || 1,
    y = p[i * 3 + 1]
  return [-1, 0, 1].map((u): [number, number, number] => {
    const vx = p[i * 3] - (tz / l) * hw * u,
      vz = p[i * 3 + 2] + (tx / l) * hw * u
    return [vx, (r.b ? y : Math.max(map.terrain(vx, vz), u ? 0 : y)) + lift, vz]
  })
}
export function buildRoads(map: WorldMap) {
  const root = new THREE.Group(),
    buckets = new Map<string, { g: Geo; rd: number[] }>(),
    c = new THREE.Color(),
    bridges = new Map<string, Geo>()
  for (const r of map.roads) {
    c.set(RC[r.k] ?? '#77767a')
    const p = r.p,
      n = p.length / 3,
      hw = r.k === 'rail' ? 1.7 : r.w / 2
    const type = tipoVia(r)
    let s = 0,
      prev = -1,
      pk = ''
    for (let i = 0; i < n; i++) {
      if (i) s += Math.hypot(p[i * 3] - p[i * 3 - 3], p[i * 3 + 2] - p[i * 3 - 1])
      const x = p[i * 3],
        z = p[i * 3 + 2],
        fila = filaCalzada(map, r, i)
      const row = (q: { g: Geo; rd: number[] }) => {
        const o = q.g.n
        fila.forEach((v, u) => {
          q.g.pos.push(...v)
          q.g.col.push(c.r, c.g, c.b)
          q.rd.push((u - 1) * hw, s, r.w, type)
        })
        return o
      }
      const k = `${Math.floor(x / CR)},${Math.floor(z / CR)}`
      let q = buckets.get(k)
      if (!q) buckets.set(k, (q = { g: new Geo(false), rd: [] }))
      if (i && prev >= 0) {
        const w = buckets.get(pk)!,
          o = row(w)
        for (const e of [0, 1]) w.g.idx.push(prev + e, prev + e + 1, o + e, o + e, prev + e + 1, o + e + 1)
        prev = k === pk ? o : row(q)
      } else prev = row(q)
      pk = k
    }
    // un sector por malla: así solo se dibujan los puentes cercanos
    if (r.b) {
      const o = Math.floor(r.p.length / 6) * 3,
        k = `${Math.floor(r.p[o] / CR)},${Math.floor(r.p[o + 2] / CR)}`
      let q = bridges.get(k)
      if (!q) bridges.set(k, (q = new Geo(false)))
      bridge(q, r, map)
    }
  }
  const m = roadMaterial()
  for (const { g, rd } of buckets.values()) {
    const geo = g.build()
    geo.setAttribute('rd', new THREE.Float32BufferAttribute(rd, 4))
    const e = new THREE.Mesh(geo, m)
    e.receiveShadow = true
    e.matrixAutoUpdate = false
    e.renderOrder = 1
    root.add(e)
  }
  for (const q of bridges.values()) {
    const b = new THREE.Mesh(q.build(), solid)
    b.castShadow = b.receiveShadow = true
    root.add(b)
  }
  return root
}
function bridge(g: Geo, r: Road, map: WorldMap) {
  const p = r.p,
    stone = r.n === 'el Pont Vell',
    col = new THREE.Color(stone ? '#c09a74' : r.w < 3 ? '#8b6f55' : '#c4bfb4'),
    hw = r.w / 2 + 0.3,
    th = stone ? 1.6 : r.w < 3 ? 0.35 : 1
  g.layer = stone ? L.stone + 1 : L.concrete + 1
  let s = 0,
    next = 14
  for (let i = 0; i + 5 < p.length; i += 3) {
    const a = [p[i], p[i + 1], p[i + 2]],
      b = [p[i + 3], p[i + 4], p[i + 5]],
      dx = b[0] - a[0],
      dz = b[2] - a[2],
      L = Math.hypot(dx, dz) || 1,
      ry = Math.atan2(dx, dz),
      rx = -Math.atan2(b[1] - a[1], L),
      len = Math.hypot(L, b[1] - a[1]) + 0.15
    const X = (a[0] + b[0]) / 2,
      Y = (a[1] + b[1]) / 2,
      Z = (a[2] + b[2]) / 2
    const put = (w: number, h: number, ox: number, oy: number, c: THREE.ColorRepresentation) =>
      g.add(
        new THREE.BoxGeometry(w, h, len),
        c,
        new THREE.Matrix4()
          .makeRotationFromEuler(new THREE.Euler(rx, ry, 0, 'YXZ'))
          .setPosition(X, Y, Z)
          .multiply(new THREE.Matrix4().makeTranslation(ox, oy, 0)),
      )
    put(hw * 2, th, 0, -th / 2 - 0.03, col)
    if (r.k !== 'rail')
      for (const e of [-1, 1])
        stone
          ? put(0.3, 1, e * hw, 0.4, '#b38d68')
          : (put(0.08, 0.09, e * hw, 0.95, '#6b7a80'),
            put(0.08, 0.07, e * hw, 0.5, '#6b7a80'),
            put(0.09, 1, e * hw, 0.45, '#6b7a80'.replace('6b', '7b')).pos)
    s += L
    if (!stone && s > next && r.w > 2) {
      const gy = map.terrain(b[0], b[2]) - 2,
        hh = b[1] - th - gy
      next = s + 24
      if (hh > 4)
        g.add(
          new THREE.BoxGeometry(hw * 1.3, hh, 1.5),
          '#b3aea3',
          new THREE.Matrix4().makeRotationY(ry).setPosition(b[0], gy + hh / 2, b[2]),
        )
    }
  }
  if (stone) arches(g, p, hw, map)
}
/** Arcos apuntados y tajamares del Pont Vell. */
function arches(g: Geo, p: Float32Array, hw: number, map: WorldMap) {
  const step = 0.7,
    span = 17,
    pier = 4,
    rise = 6.6
  let s = 0
  for (let i = 0; i + 5 < p.length; i += 3) {
    const dx = p[i + 3] - p[i],
      dy = p[i + 4] - p[i + 1],
      dz = p[i + 5] - p[i + 2],
      L = Math.hypot(dx, dz) || 1,
      ry = Math.atan2(dx, dz),
      n = Math.max(1, Math.round(L / step))
    for (let k = 0; k < n; k++) {
      const t = (k + 0.5) / n,
        q = s + t * L,
        x = p[i] + dx * t,
        z = p[i + 2] + dz * t,
        top = p[i + 1] + dy * t - 1.5,
        gy = map.terrain(x, z) - 2,
        m = ((q + span * 0.25) % span) / span,
        u = Math.abs(m * span - span / 2) / ((span - pier) / 2),
        at = (w: number, a: number, b: number, c: string) => {
          if (b > a)
            g.add(new THREE.BoxGeometry(w, b - a, L / n + 0.04), c, new THREE.Matrix4().makeRotationY(ry).setPosition(x, (a + b) / 2, z))
        }
      if (u >= 1) {
        at(hw * 2, gy, top, '#b38d68')
        at(hw * 2 + 2.6 * Math.max(0, 1 - (Math.abs(m > 0.5 ? 1 - m : m) * span) / 2), gy, top - rise - 1, '#a67f5c')
      } else {
        const soffit = top - 0.7 - rise * (1 - Math.sqrt(Math.max(0, 1 - u * u * 0.98 - u * 0.02)))
        at(hw * 2, Math.max(gy, soffit), top, '#b89370')
        at(hw * 2 + 0.16, Math.max(gy, soffit), soffit + 0.6, '#d3b48d')
      }
    }
    s += L
  }
}

export const waterUniforms = { uT: { value: 0 } }
/** Agua de las piscinas, con las teselas del fondo. */
export const materialAgua = () =>
  surfaceMaterial({
    uniforms: { uT: waterUniforms.uT },
    params: { vertexColors: false, side: THREE.DoubleSide, forceSinglePass: true, transparent: true, opacity: 0.9 },
    head: `uniform float uT;
    vec2 wv(vec2 p){vec2 n=vec2(0.);float a=.5,f=1.;for(int i=0;i<4;i++){vec2 d=vec2(cos(float(i)*2.4+.6),sin(float(i)*2.4+.6));n+=d*cos(dot(p*f,d)*1.3+uT*(1.1+float(i)*.35)+sin(dot(p*f,d.yx)*.8))*a;a*=.68;f*=1.93;}return n;}`,
    body: `float ds=length(cameraPosition-vWp);vec2 n=wv(vWp.xz)*.035/(1.+ds*.02);gBump=vec3(n.x,0.,n.y);gRough=.07;vec3 V=normalize(cameraPosition-vWp);float fr=pow(1.-max(V.y,0.),4.);
      float ca=pow(.5+.5*sin(vWp.x*3.1+n.x*30.+uT)*sin(vWp.z*2.7+n.y*30.-uT*.8),6.);vec2 t=abs(fract(vWp.xz*4.)-.5);float jo=step(.46,max(t.x,t.y))*clamp(1.-ds*.05,0.,1.);
      diffuseColor.rgb=mix(vec3(.05,.52,.66),vec3(.5,.85,.88),ca*.4)*(1.-.18*jo);diffuseColor.a=mix(.8,.84,fr);`,
  })
/** Agua del río y, aparte, la de las piscinas. */
export function buildWater(map: WorldMap) {
  const pos: number[] = [],
    idx: number[] = [],
    seen = new Map<number, number>()
  const v = (i: number, j: number) => {
    const k = j * 1000 + i
    let o = seen.get(k)
    if (o === undefined) {
      const x = map.x0 + i * 4,
        z = map.z0 + j * 4
      o = pos.length / 3
      pos.push(x, lv(x, z), z)
      seen.set(k, o)
    }
    return o
  }
  const { line, lev } = map.raw.water
  const lv = (x: number, z: number) => {
    let b = 1e9,
      r = 0
    for (let i = 0; i < lev.length; i++) {
      const d = (line[i * 2] - x) ** 2 + (line[i * 2 + 1] - z) ** 2
      if (d < b) {
        b = d
        r = lev[i]
      }
    }
    return r
  }
  for (const [j, a, b] of map.raw.water.cells)
    for (let i = a; i < b;) {
      // el agua es plana: las celdas seguidas al mismo nivel forman un solo rectángulo
      const h = [lv(map.x0 + i * 4, map.z0 + j * 4), lv(map.x0 + i * 4, map.z0 + j * 4 + 4)]
      let e = i + 1
      while (
        e < b &&
        [0, 1].every(k => lv(map.x0 + e * 4 + 4, map.z0 + (j + k) * 4) === h[k] && lv(map.x0 + e * 4, map.z0 + (j + k) * 4) === h[k])
      )
        e++
      idx.push(v(i, j), v(i, j + 1), v(e, j), v(e, j), v(i, j + 1), v(e, j + 1))
      i = e
    }
  const rio = lamina(pos, idx, materialCauce(map))
  pos.length = idx.length = 0
  for (const p of map.raw.pools) {
    const o = pos.length / 3,
      pts = []
    for (let i = 0; i < p.r.length; i += 2) {
      pos.push(p.r[i], p.h + 0.12, p.r[i + 1])
      pts.push(new THREE.Vector2(p.r[i], p.r[i + 1]))
    }
    for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(pts, [])) idx.push(o + a, o + c, o + b, o + a, o + b, o + c)
  }
  return { rio, piscinas: lamina(pos, idx, materialAgua()) }
}
/** Superficie de agua, siempre mirando hacia arriba. */
function lamina(pos: number[], idx: number[], m: THREE.Material) {
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute(
    'normal',
    new THREE.Float32BufferAttribute(
      pos.map((_, i) => (i % 3 === 1 ? 1 : 0)),
      3,
    ),
  )
  g.setIndex(idx.slice())
  const e = new THREE.Mesh(g, m)
  e.renderOrder = 2
  e.receiveShadow = true
  return e
}
