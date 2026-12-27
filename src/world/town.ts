/** Edificios, calles, puentes, vías y río a partir de los datos catastrales y de OSM. */
import * as THREE from 'three'
import { WorldMap, rnd, Road } from './map'
import { Geo, flat } from './geo'

export const night = { value: 0 }
const WALL = ['#e9dcc0', '#dcb98f', '#f2ead9', '#cf9a72', '#e6cdab', '#f4f0e6', '#c08f6c', '#d9d2c2', '#b06d4f', '#e3b9a0', '#eadfa9'].map(c => new THREE.Color(c))
const ROOF = ['#b5623f', '#a9573a', '#c07148', '#9c5238'].map(c => new THREE.Color(c))
const FLAT = ['#b9a48c', '#a8553b', '#c8bda9'].map(c => new THREE.Color(c))

function facadeMaterial() {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true })
  m.onBeforeCompile = s => {
    s.uniforms.uNight = night
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aw; flat varying vec3 vAw; varying vec2 vF; attribute vec2 fuv;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvAw=aw; vF=fuv;')
    // aw.x: tipo (0 sin ventanas, 1 vivienda, 2 nave), aw.y: semilla, aw.z: plantas
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      flat varying vec3 vAw; varying vec2 vF; uniform float uNight; vec3 lit;
      float h21(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float bx(vec2 p,vec2 c,vec2 r,vec2 w){vec2 d=abs(p-c)-r;vec2 e=smoothstep(w,-w,d);return e.x*e.y;}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      lit=vec3(0.);
      if(vAw.x>.5&&vF.y>0.){
        vec2 id=floor(vF),f=fract(vF),w=max(fwidth(vF)*.6,vec2(.001));float fade=clamp(1.6-max(w.x,w.y)*7.,0.,1.);
        float s=h21(id+floor(vAw.y*97.)),b=floor(fract(vAw.y*13.7)*4.);
        vec3 sh=b<1.?vec3(.16,.30,.22):b<2.?vec3(.32,.18,.10):b<3.?vec3(.55,.52,.46):vec3(.18,.26,.36);
        vec3 glass=vec3(.10,.14,.18)+.10*s;vec3 base=diffuseColor.rgb;
        if(vAw.x<1.5){
          if(id.y<.5){ // planta baja: puerta o garaje
            float gar=step(.62,s);float d=bx(f,vec2(.5,.36),vec2(mix(.17,.36,gar),.36),w);
            base=mix(base*.93,mix(sh*.8,vec3(.45,.44,.42)*(.85+.15*step(.5,fract(f.y*8.))),gar),d*fade);
          }else{
            float fr=bx(f,vec2(.5,.5),vec2(.23,.31),w),win=bx(f,vec2(.5,.5),vec2(.17,.27),w);
            float drop=step(.45,s)*step(.5+.3*(1.-s),f.y);
            base=mix(base,base*1.12+.04,fr*fade);base=mix(base,mix(glass,sh,drop),win*fade);
            float bal=step(.7,fract(vAw.y*31.))*bx(f,vec2(.5,.17),vec2(.36,.09),w);
            base=mix(base,mix(vec3(.12),base,step(.35,fract(f.x*22.))),bal*fade*.8);
            float on=step(.52,h21(id*3.1+vAw.y*50.));lit=vec3(1.,.74,.38)*win*(1.-drop)*on*uNight*.85;
          }
          base*=1.-.10*(1.-smoothstep(0.,.05,vF.y));
        }else{ float st=bx(f,vec2(.5,.72),vec2(.42,.12),w);base=mix(base*(.95+.05*step(.5,fract(f.x*6.))),glass,st*fade);}
        diffuseColor.rgb=base;
      }`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=lit;')
  }
  return m
}
export const facade = facadeMaterial()

const CH = 256
export function buildTown(map: WorldMap, skip: Set<number>) {
  const root = new THREE.Group(), buckets = new Map<string, { g: Geo; aw: number[]; f: number[] }>()
  for (const b of map.buildings) {
    if (skip.has(b.g)) continue
    const cx = b.r[0], cz = b.r[1], k = `${Math.floor(cx / CH)},${Math.floor(cz / CH)}`
    let q = buckets.get(k); if (!q) buckets.set(k, q = { g: new Geo(false), aw: [], f: [] })
    building(q, b.r, b.y, b.lo, b.f, b.g)
  }
  for (const { g, aw, f } of buckets.values()) {
    const geo = g.build(); geo.setAttribute('aw', new THREE.Float32BufferAttribute(aw, 3)); geo.setAttribute('fuv', new THREE.Float32BufferAttribute(f, 2))
    const m = new THREE.Mesh(geo, facade); m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false; root.add(m)
  }
  return root
}
function building(q: { g: Geo; aw: number[]; f: number[] }, r: number[], y: number, lo: number, fl: number, id: number) {
  const { g } = q, n = r.length / 2; let area = 0, mx = 0, mz = 0
  for (let i = 0, j = n - 1; i < n; j = i++) { area += r[j * 2] * r[i * 2 + 1] - r[i * 2] * r[j * 2 + 1]; mx += r[i * 2] / n; mz += r[i * 2 + 1] / n }
  const ccw = area > 0; area = Math.abs(area) / 2
  const ind = area > 900 && fl < 4, H = ind ? fl * 5 : fl * 3 + (fl > 1 ? .2 : -.2), top = y + H, seed = rnd(id * 1.37)
  const wall = WALL[Math.floor(seed * WALL.length)].clone(); if (ind) wall.set(seed > .5 ? '#cfcac0' : '#b98a6c')
  const type = ind ? 2 : area < 22 ? 0 : 1
  const quad = (a: number[], b: number[], c: number[], d: number[], col: THREE.Color, fa: number[][], t: number) => {
    const o = g.n; g.pos.push(...a, ...b, ...c, ...d); for (let i = 0; i < 4; i++) { g.col.push(col.r, col.g, col.b); q.aw.push(t, seed, fl); q.f.push(...fa[i]) }
    g.idx.push(o, o + 1, o + 2, o, o + 2, o + 3)
  }
  const roofTri = (a: number[], b: number[], c: number[], col: THREE.Color) => {
    // orienta siempre hacia arriba
    const up = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]) > 0
    g.tri(a, up ? b : c, up ? c : b, col); for (let i = 0; i < 3; i++) { q.aw.push(0, seed, fl); q.f.push(0, 0) }
  }
  for (let i = 0; i < n; i++) {
    let a = i, b = (i + 1) % n; if (ccw) [a, b] = [b, a]
    const x0 = r[a * 2], z0 = r[a * 2 + 1], x1 = r[b * 2], z1 = r[b * 2 + 1], L = Math.hypot(x1 - x0, z1 - z0); if (L < .05) continue
    const bays = L < 2.3 ? 0 : Math.max(1, Math.round(L / (ind ? 6 : 3.3))), t = bays ? type : 0, u = Math.max(bays, 1), v0 = (lo - y) / (H / fl)
    quad([x0, lo, z0], [x1, lo, z1], [x1, top, z1], [x0, top, z0], wall, [[0, v0], [u, v0], [u, fl], [0, fl]], t)
  }
  const P = (i: number, h: number, o = 1) => [mx + (r[i * 2] - mx) * o, h, mz + (r[i * 2 + 1] - mz) * o]
  const d = (i: number, j: number) => Math.hypot(r[i * 2] - r[j * 2], r[i * 2 + 1] - r[j * 2 + 1])
  if (n === 4 && !ind && fl < 5 && area > 14) { // cubierta a dos aguas de teja
    const c = ROOF[Math.floor(seed * 71) % 4], s = d(0, 1) + d(2, 3) < d(1, 2) + d(3, 0) ? 0 : 1, I = [0, 1, 2, 3].map(i => (i + s) % 4), w = Math.min(d(I[0], I[1]), 9), h = top + w * .24
    const E = I.map(i => P(i, top - .12, 1.05)), m = (a: number[], b: number[]) => [(a[0] + b[0]) / 2, h, (a[2] + b[2]) / 2], A = m(E[0], E[1]), B = m(E[2], E[3])
    roofTri(E[1], E[2], B, c); roofTri(E[1], B, A, c); roofTri(E[3], E[0], A, c); roofTri(E[3], A, B, c)
    for (const [a, b, t] of [[E[0], E[1], A], [E[2], E[3], B]]) { const o = g.n; for (const p of [a, b, t]) { g.pos.push(...p); g.col.push(wall.r, wall.g, wall.b); q.aw.push(0, seed, fl); q.f.push(0, 0) } g.idx.push(o, o + 1, o + 2, o, o + 2, o + 1) }
    return
  }
  const col = ind ? new THREE.Color('#a9a59c') : FLAT[Math.floor(seed * 53) % 3], pts = []
  for (let i = 0; i < n; i++) pts.push(new THREE.Vector2(r[i * 2], r[i * 2 + 1]))
  for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(pts, [])) roofTri(P(a, top - (ind ? 0 : .02)), P(b, top - (ind ? 0 : .02)), P(c, top - (ind ? 0 : .02)), col)
}

const RC: Record<string, string> = { track: '#b89c76', path: '#c2a982', footway: '#cfc6b4', steps: '#c4b7a0', pedestrian: '#c9bba4', cycleway: '#b98a78', rail: '#8f8579' }
function roadMaterial() {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 })
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 rd; varying vec4 vR;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvR=rd;')
    // rd: posición transversal en metros, avance en metros, ancho, tipo (0 liso, 1 calle, 2 carretera, 3 vía)
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vR; float ln(float d,float w){float a=fwidth(d);return smoothstep(w+a,w-a*.2,abs(d))*clamp(w*3./max(a,.0001),0.,1.);}')
      .replace('#include <color_fragment>', `#include <color_fragment>
      vec3 c=diffuseColor.rgb;float x=vR.x,hw=vR.z*.5;
      if(vR.w>2.5){c*=.9+.1*step(.45,fract(vR.y*1.6));c=mix(c,vec3(.30,.22,.16),step(abs(x),1.2)*step(.55,fract(vR.y*1.6)));c=mix(c,vec3(.62,.60,.58),max(ln(x-.6,.06),ln(x+.6,.06)));}
      else if(vR.w>.5){c=mix(c,vec3(.72,.68,.60),smoothstep(hw-.42,hw-.36,abs(x))*step(vR.w,1.5));
        if(vR.w>1.5){c=mix(c,vec3(.93),ln(abs(x)-hw+.35,.07));c=mix(c,vec3(.93),ln(x,.07)*step(.5,fract(vR.y/9.)));}}
      diffuseColor.rgb=c;`)
  }
  return m
}
export function buildRoads(map: WorldMap) {
  const root = new THREE.Group(), buckets = new Map<string, { g: Geo; rd: number[] }>(), c = new THREE.Color(), bridges = new Geo(false)
  for (const r of map.roads) {
    c.set(RC[r.k] ?? '#77767a'); const p = r.p, n = p.length / 3, hw = r.k === 'rail' ? 1.7 : r.w / 2
    const type = r.k === 'rail' ? 3 : RC[r.k] ? 0 : r.w >= 6.5 || r.k.includes('primary') || r.k === 'trunk' ? 2 : 1
    let s = 0, prev = -1, pk = ''
    const lift = r.b ? .02 : type === 0 ? .05 : type === 3 ? .12 : .08
    for (let i = 0; i < n; i++) {
      const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1); let tx = p[b * 3] - p[a * 3], tz = p[b * 3 + 2] - p[a * 3 + 2]; const l = Math.hypot(tx, tz) || 1; tx /= l; tz /= l
      if (i) s += Math.hypot(p[i * 3] - p[i * 3 - 3], p[i * 3 + 2] - p[i * 3 - 1])
      const x = p[i * 3], y = p[i * 3 + 1], z = p[i * 3 + 2]
      const row = (q: { g: Geo; rd: number[] }) => {
        const o = q.g.n
        for (const u of [-1, 0, 1]) { const vx = x - tz * hw * u, vz = z + tx * hw * u; q.g.pos.push(vx, (r.b ? y : Math.max(map.terrain(vx, vz), u ? 0 : y)) + lift, vz); q.g.col.push(c.r, c.g, c.b); q.rd.push(u * hw, s, r.w, type) }
        return o
      }
      const k = `${Math.floor(x / CH)},${Math.floor(z / CH)}`; let q = buckets.get(k); if (!q) buckets.set(k, q = { g: new Geo(false), rd: [] })
      if (i && prev >= 0) {
        const w = buckets.get(pk)!, o = row(w); for (const e of [0, 1]) w.g.idx.push(prev + e, prev + e + 1, o + e, o + e, prev + e + 1, o + e + 1)
        prev = k === pk ? o : row(q)
      } else prev = row(q)
      pk = k
    }
    if (r.b) bridge(bridges, r, map)
  }
  const m = roadMaterial()
  for (const { g, rd } of buckets.values()) {
    const geo = g.build(); geo.setAttribute('rd', new THREE.Float32BufferAttribute(rd, 4))
    const e = new THREE.Mesh(geo, m); e.receiveShadow = true; e.matrixAutoUpdate = false; e.renderOrder = 1; root.add(e)
  }
  const b = new THREE.Mesh(bridges.build(), flat); b.castShadow = b.receiveShadow = true; root.add(b)
  return root
}
function bridge(g: Geo, r: Road, map: WorldMap) {
  const p = r.p, stone = r.n === 'el Pont Vell', col = new THREE.Color(stone ? '#c09a74' : r.w < 3 ? '#8b6f55' : '#c4bfb4'), hw = r.w / 2 + .3, th = stone ? 1.6 : r.w < 3 ? .35 : 1
  let s = 0, next = 14
  for (let i = 0; i + 5 < p.length; i += 3) {
    const a = [p[i], p[i + 1], p[i + 2]], b = [p[i + 3], p[i + 4], p[i + 5]], dx = b[0] - a[0], dz = b[2] - a[2], L = Math.hypot(dx, dz) || 1, ry = Math.atan2(dx, dz), rx = -Math.atan2(b[1] - a[1], L), len = Math.hypot(L, b[1] - a[1]) + .15
    const X = (a[0] + b[0]) / 2, Y = (a[1] + b[1]) / 2, Z = (a[2] + b[2]) / 2
    const put = (w: number, h: number, ox: number, oy: number, c: THREE.ColorRepresentation) => g.add(new THREE.BoxGeometry(w, h, len), c, new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, 0, 'YXZ')).setPosition(X, Y, Z).multiply(new THREE.Matrix4().makeTranslation(ox, oy, 0)))
    put(hw * 2, th, 0, -th / 2 - .03, col)
    if (r.k !== 'rail') for (const e of [-1, 1]) stone ? put(.3, 1, e * hw, .4, '#b38d68') : (put(.08, .09, e * hw, .95, '#6b7a80'), put(.08, .07, e * hw, .5, '#6b7a80'), put(.09, 1, e * hw, .45, '#6b7a80'.replace('6b', '7b')).pos)
    s += L
    if (!stone && s > next && r.w > 2) {
      const gy = map.terrain(b[0], b[2]) - 2, hh = b[1] - th - gy; next = s + 24
      if (hh > 4) g.add(new THREE.BoxGeometry(hw * 1.3, hh, 1.5), '#b3aea3', new THREE.Matrix4().makeRotationY(ry).setPosition(b[0], gy + hh / 2, b[2]))
    }
  }
  if (stone) arches(g, p, hw, map)
}
/** Arcos apuntados y tajamares del Pont Vell. */
function arches(g: Geo, p: Float32Array, hw: number, map: WorldMap) {
  const step = .7, span = 17, pier = 4, rise = 6.6; let s = 0
  for (let i = 0; i + 5 < p.length; i += 3) {
    const dx = p[i + 3] - p[i], dy = p[i + 4] - p[i + 1], dz = p[i + 5] - p[i + 2], L = Math.hypot(dx, dz) || 1, ry = Math.atan2(dx, dz), n = Math.max(1, Math.round(L / step))
    for (let k = 0; k < n; k++) {
      const t = (k + .5) / n, q = s + t * L, x = p[i] + dx * t, z = p[i + 2] + dz * t, top = p[i + 1] + dy * t - 1.5, gy = map.terrain(x, z) - 2, m = ((q + span * .25) % span) / span, u = Math.abs(m * span - span / 2) / ((span - pier) / 2), at = (w: number, a: number, b: number, c: string) => { if (b > a) g.add(new THREE.BoxGeometry(w, b - a, L / n + .04), c, new THREE.Matrix4().makeRotationY(ry).setPosition(x, (a + b) / 2, z)) }
      if (u >= 1) { at(hw * 2, gy, top, '#b38d68'); at(hw * 2 + 2.6 * Math.max(0, 1 - Math.abs(m > .5 ? 1 - m : m) * span / 2), gy, top - rise - 1, '#a67f5c') } else { const soffit = top - .7 - rise * (1 - Math.sqrt(Math.max(0, 1 - u * u * .98 - u * .02))); at(hw * 2, Math.max(gy, soffit), top, '#b89370'); at(hw * 2 + .16, Math.max(gy, soffit), soffit + .6, '#d3b48d') }
    } s += L
  }
}

export const waterUniforms = { uT: { value: 0 } }
export function buildWater(map: WorldMap) {
  const pos: number[] = [], idx: number[] = [], seen = new Map<number, number>()
  const v = (i: number, j: number) => { const k = j * 1000 + i; let o = seen.get(k); if (o === undefined) { const x = map.x0 + i * 4, z = map.z0 + j * 4; o = pos.length / 3; pos.push(x, lv(x, z), z); seen.set(k, o) } return o }
  const { line, lev } = map.raw.water
  const lv = (x: number, z: number) => { let b = 1e9, r = 0; for (let i = 0; i < lev.length; i++) { const d = (line[i * 2] - x) ** 2 + (line[i * 2 + 1] - z) ** 2; if (d < b) { b = d; r = lev[i] } } return r }
  for (const [j, a, b] of map.raw.water.cells) for (let i = a; i < b; i++) idx.push(v(i, j), v(i, j + 1), v(i + 1, j), v(i + 1, j), v(i, j + 1), v(i + 1, j + 1))
  for (const p of map.raw.pools) {
    const o = pos.length / 3, pts = []; for (let i = 0; i < p.r.length; i += 2) { pos.push(p.r[i], p.h + .12, p.r[i + 1]); pts.push(new THREE.Vector2(p.r[i], p.r[i + 1])) }
    for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(pts, [])) idx.push(o + a, o + c, o + b, o + a, o + b, o + c)
  }
  const poolStart = seen.size, kind = new Float32Array(pos.length / 3).fill(1, poolStart)
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('kind', new THREE.BufferAttribute(kind, 1)); g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setIndex(idx)
  const m = new THREE.MeshLambertMaterial({ color: '#ffffff', side: THREE.DoubleSide, transparent: true, opacity: .86 })
  m.onBeforeCompile = s => {
    s.uniforms.uT = waterUniforms.uT
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float kind;varying float vK;varying vec2 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvK=kind;vW=position.xz;')
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vK;varying vec2 vW;uniform float uT;')
      .replace('#include <color_fragment>', `#include <color_fragment>
      float a=sin(vW.x*.55+uT*.9+sin(vW.y*.4))*sin(vW.y*.6-uT*.7+sin(vW.x*.33));float sp=smoothstep(.72,.95,a);
      diffuseColor.rgb=mix(mix(vec3(.20,.37,.32),vec3(.27,.46,.40),a*.5+.5),mix(vec3(.10,.60,.74),vec3(.25,.75,.85),a*.5+.5),vK)+sp*.16;`)
  }
  const e = new THREE.Mesh(g, m); e.renderOrder = 2; e.receiveShadow = true; return e
}
