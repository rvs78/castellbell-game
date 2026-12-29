/** Superficies realistas: texturas CC0 (Poly Haven) proyectadas según la posición, sin coordenadas UV en la malla. */
import * as THREE from 'three'
import MEAN from './texmeans.json'
import { nivel } from './geo'
import { load, type WorldMap } from './map'

/** Orden de las capas en las láminas de public/tex. */
export const L = {
  plaster: 0,
  stone: 1,
  brick: 2,
  roof: 3,
  asphalt: 4,
  paver: 5,
  grass: 6,
  forest: 7,
  rock: 8,
  gravel: 9,
  concrete: 10,
  wood: 11,
  panot: 12,
  losa: 13,
  persiana: 14,
  rubble: 15,
  flaked: 16,
  deck: 17,
  canvas: 18,
  granite: 19,
}
const NL = 20
const blank = (v: number[]) => {
  const t = new THREE.DataArrayTexture(
    new Uint8Array(NL * 4).map((_, i) => v[i % 4]),
    1,
    1,
    NL,
  )
  t.needsUpdate = true
  return t
}
const ruidoLiso = new THREE.DataTexture(new Uint8Array([128, 128, 0, 128]), 1, 1)
ruidoLiso.needsUpdate = true
export const surf = {
  uCol: { value: blank([148, 148, 148, 255]) },
  uNor: { value: blank([128, 128, 200, 255]) },
  /** Calidad: 0 sin relieve, 1 con suciedad y grano, 2 además con más manchas y más grano. */
  uDet: { value: 1 },
  /** Ruido de tools/textures/ruido.mjs: R manchas, B grietas; en G y A, la pendiente del grano. */
  uRui: { value: ruidoLiso as THREE.Texture },
  /** Cota del terreno, y su origen, celda y tamaño: con el ancho a 0 no hay suciedad en los bajos. */
  uCota: { value: null as THREE.Texture | null },
  uCotaM: { value: new THREE.Vector4(0, 0, 1, 0) },
  /** Luz rebotada del centro: mapa, fuerza (0 lo apaga) y luz del sol. */
  uReb: { value: null as THREE.Texture | null },
  uRebK: { value: 0 },
  uSol: { value: new THREE.Color() },
}
/** Alturas del terreno para que el sombreador sepa cuánto levanta un muro sobre la calle. Se llama con el relieve ya ajustado. */
export function cotaSuelo(m: WorldMap) {
  const t = new THREE.DataTexture(m.h, m.nx + 1, m.nz + 1, THREE.RedFormat, THREE.FloatType)
  t.needsUpdate = true
  surf.uCota.value = t
  surf.uCotaM.value.set(m.x0, m.z0, m.s, m.nx)
}
/** Mapa de tools/bake-map/rebote.py: 512 celdas de 2 m desde (-400, -512). Se pide una vez, solo en calidad alta. */
let rebote: Promise<void> | null = null
export async function luzRebotada(on: boolean) {
  surf.uRebK.value = on && surf.uReb.value ? 1 : 0
  if (!on) return
  rebote ??= load('rebote.dat').then(
    b => {
      // Un servidor estático puede responder con index.html y estado 200 si falta el mapa.
      if (b.byteLength !== 512 * 512 * 4) {
        console.warn('Sin luz rebotada: tamaño de textura incorrecto')
        return
      }
      const t = new THREE.DataTexture(new Uint8Array(b), 512, 512)
      t.minFilter = t.magFilter = THREE.LinearFilter
      t.needsUpdate = true
      surf.uReb.value = t
    },
    e => console.warn('Sin luz rebotada', e),
  )
  await rebote
  surf.uRebK.value = nivel.q > 1 && surf.uReb.value ? 1 : 0
}
/** Las casas tapan cielo y a cambio devuelven su color; el suelo al sol aclara los bajos. Se apaga con la altura.
 * Los interiores y los minijuegos están a cota 0: no les afecta. */
const REBOTE = `#include <lights_fragment_end>
if(uRebK>0.&&vWp.y>100.){
  vec2 rq=(vWp.xz+vWn.xz*2.6-vec2(-400.,-512.))/1024.,rb=min(rq,1.-rq); float rk=uRebK*smoothstep(0.,.05,min(rb.x,rb.y));
  if(rk>0.){
    vec4 r=texture2D(uReb,rq); float alto=max(vWp.y-(120.+r.a*153.),0.),oc=min(dot(r.rgb,vec3(.333))*2.1,1.),baja=exp(-alto*.13);
    reflectedLight.indirectDiffuse*=1.-.55*oc*baja*rk; reflectedLight.indirectSpecular*=1.-.5*oc*baja*rk;
    reflectedLight.indirectDiffuse+=material.diffuseColor*uSol*rk*(r.rgb*.22*baja+vec3(.5,.45,.38)*.085*(1.-abs(vWn.y))*exp(-alto*.4)*(1.-.6*oc));
  }
}`

async function sheet(name: string, srgb: boolean) {
  const img = await createImageBitmap(await (await fetch(`${import.meta.env.BASE_URL}tex/${name}.webp`)).blob(), {
    colorSpaceConversion: 'none',
  })
  const N = img.width / 4,
    c = document.createElement('canvas')
  c.width = img.width
  c.height = img.height
  const g = c.getContext('2d', { willReadFrequently: true })!
  g.drawImage(img, 0, 0)
  const out = new Uint8Array(N * N * 4 * NL)
  for (let i = 0; i < NL; i++) out.set(g.getImageData((i % 4) * N, (i >> 2) * N, N, N).data, i * N * N * 4)
  const t = new THREE.DataArrayTexture(out, N, N, NL)
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.minFilter = THREE.LinearMipmapLinearFilter
  t.magFilter = THREE.LinearFilter
  t.generateMipmaps = true
  t.anisotropy = 4
  if (srgb) t.colorSpace = THREE.SRGBColorSpace
  t.needsUpdate = true
  img.close()
  return t
}
/** El grano se guarda como pendiente: una sola lectura da la normal y, de lejos, los mipmaps la aplanan solos. */
async function ruido() {
  const img = await createImageBitmap(await (await fetch(`${import.meta.env.BASE_URL}tex/ruido.webp`)).blob(), {
      colorSpaceConversion: 'none',
    }),
    N = img.width,
    c = document.createElement('canvas')
  c.width = c.height = N
  const g = c.getContext('2d', { willReadFrequently: true })!
  g.drawImage(img, 0, 0)
  img.close()
  const s = g.getImageData(0, 0, N, N).data,
    out = new Uint8Array(s),
    h = (x: number, y: number) => s[(((y + N) % N) * N + ((x + N) % N)) * 4 + 1]
  for (let y = 0, o = 0; y < N; y++)
    for (let x = 0; x < N; x++, o += 4) {
      out[o + 1] = 128 + (h(x - 1, y) - h(x + 1, y)) * 0.8
      out[o + 3] = 128 + (h(x, y - 1) - h(x, y + 1)) * 0.8
    }
  const t = new THREE.DataTexture(out, N, N)
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.minFilter = THREE.LinearMipmapLinearFilter
  t.magFilter = THREE.LinearFilter
  t.generateMipmaps = true
  t.needsUpdate = true
  surf.uRui.value = t
}
/** Si las texturas no llegan, el juego sigue con colores lisos. */
export async function loadSurfaces() {
  void ruido().catch(e => console.warn('Sin ruido', e))
  try {
    ;[surf.uCol.value, surf.uNor.value] = await Promise.all([sheet('color', true), sheet('relieve', false)])
  } catch (e) {
    console.warn('Sin texturas', e)
  }
}

const HEAD_V = '#include <common>\nvarying vec3 vWp; varying vec3 vWn;'
/** Altura del vértice sobre el terreno que tiene delante. Los interiores y los minijuegos, a cota 0, no se ensucian. */
export const ALTO_V = `varying float vAlto; uniform sampler2D uCota; uniform vec4 uCotaM; uniform float uDet;
float alto(vec3 p,vec3 n){
  if(uDet<.5||uCotaM.w<1.||p.y<100.)return 99.;
  vec2 q=clamp((p.xz+n.xz*.6-uCotaM.xy)/uCotaM.z,vec2(0.),vec2(textureSize(uCota,0))-1.001),f=fract(q); ivec2 i=ivec2(q);
  float a=texelFetch(uCota,i,0).r,b=texelFetch(uCota,i+ivec2(1,0),0).r,c=texelFetch(uCota,i+ivec2(0,1),0).r,d=texelFetch(uCota,i+1,0).r;
  return p.y-mix(mix(a,b,f.x),mix(c,d,f.x),f.y);
}`
export const ALTO_F = 'varying float vAlto;'
const BODY_V =
  '#include <begin_vertex>\n\n#ifdef USE_INSTANCING\nmat4 iM=modelMatrix*instanceMatrix;\n#else\nmat4 iM=modelMatrix;\n#endif\nvWp=(iM*vec4(transformed,1.)).xyz; vWn=normalize(mat3(iM)*objectNormal);'
const HEAD_F = `#include <common>
precision highp sampler2DArray;
varying vec3 vWp; varying vec3 vWn; uniform sampler2DArray uCol,uNor; uniform float uDet,uRebK; uniform sampler2D uReb,uRui; uniform vec3 uSol;
const vec3 MEAN[20]=vec3[20](${MEAN.map(m => `vec3(${m.map(v => v.toFixed(4)).join(',')})`).join(',')});
float gRough=.9,gMetal=0.; vec3 gBump=vec3(0.),gEmit=vec3(0.);
float h21(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float bx(vec2 p,vec2 c,vec2 r,vec2 w){vec2 d=abs(p-c)-r;vec2 e=smoothstep(w,-w,d);return e.x*e.y;}
vec3 tx(vec2 uv,int l){return texture(uCol,vec3(uv,float(l))).rgb/MEAN[l];}
/** Manchas grandes para romper la repetición. */
float macro(vec2 p){return .62+.38*texture(uCol,vec3(p*.021,8.)).g/.2832*.5+.38*texture(uCol,vec3(p*.0083+.3,0.)).g/.3258*.5;}
/** Color de la capa y relieve en el marco T (derecha) y B (arriba). */
vec3 lay(vec2 p,int l,float sc,float k,vec3 T,vec3 B){vec2 uv=vec2(p.x,-p.y)/sc;vec3 c=tx(uv,l);if(uDet>.5){vec3 n=texture(uNor,vec3(uv,float(l))).rgb;gBump=(T*(n.r-.5)+B*(n.g-.5))*2.*k;gRough=clamp(n.b,.25,1.);}return c;}
/** Normal del grano, solo de cerca: se desvanece entre 6 y 14 m, o entre 3 y 8 en calidad media. Se llama después de lay(). */
void grano(vec2 p,float k,vec3 T,vec3 B){
  float ds=distance(vWp,cameraPosition); float fin=uDet>1.5?14.:8.; if(uDet<.5||ds>fin)return;
  vec2 n=(texture(uRui,p).ga-.5)*2.*k*(1.-smoothstep(fin*.4,fin,ds)); gBump+=T*n.x+B*n.y;
}
/** Polvo y salpicaduras en los bajos de un muro: a es la altura sobre la calle y r la mancha, que hace irregular el borde. */
vec3 bajos(vec3 c,float a,float r){
  float s=smoothstep(.12+1.5*r*r,-.05,a)*(.45+.55*r); gRough=mix(gRough,1.,s*.8); return c*mix(vec3(1.),vec3(.52,.46,.39),s);
}
`
/** Aplica a un material estándar un fragmento GLSL que puede leer vWp/vWn y escribir diffuseColor, gRough, gMetal, gBump y gEmit. */
export function surfaceMaterial(o: {
  attrs?: string
  vars?: string
  head?: string
  body: string
  params?: THREE.MeshStandardMaterialParameters
  uniforms?: Record<string, THREE.IUniform>
}) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, metalness: 0, ...o.params })
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, surf, o.uniforms)
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `${HEAD_V}\n${o.attrs ?? ''}`)
      .replace('#include <begin_vertex>', `${BODY_V}\n${o.vars ?? ''}`)
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `${HEAD_F}\n${o.head ?? ''}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n{${o.body}}`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=gRough;')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor=gMetal;')
      .replace(
        '#include <normal_fragment_maps>',
        '#include <normal_fragment_maps>\nnormal=normalize(normal+(viewMatrix*vec4(gBump,0.)).xyz);',
      )
      .replace('#include <lights_fragment_end>', REBOTE)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=gEmit;')
  }
  m.customProgramCacheKey = () => o.body + (o.head ?? '')
  return m
}
/** Capas especiales de `solid`: vidrio y metal. */
export const GLASS = 101,
  METAL = 102,
  CLOTH = 103,
  SMOOTH = 104,
  /** Vidrio de escaparate con el local detrás. El color del vértice no es un color: cota del suelo, centro a lo largo de la fachada y semiancho más 16 veces la semilla. */
  VITRINA = 105
/** Hora del día para lo que se ve tras los escaparates: noche y tienda abierta, de 0 a 1. */
export const vitrina = { uNoche: { value: 0 }, uAbre: { value: 1 } }
/** Un local de 4,4 m de fondo calculado por rayo: suelo, techo con luces, estantes al fondo y a los lados, y mostrador. */
const LOCAL = `
vec3 local(vec3 q){
  vec3 N=normalize(vWn);
  vec3 T=normalize(vec3(N.z,0.,-N.x)),V=normalize(vWp-cameraPosition); float lejos=smoothstep(16.,42.,distance(vWp,cameraPosition));
  vec3 d=vec3(dot(V,T),V.y,max(-dot(V,N),.02)),p=vec3(dot(vWp,T)-q.g,vWp.y-q.r,0.); d+=step(abs(d),vec3(1e-4))*1e-4;
  float n0=floor(q.b/16.),s=h21(vec2(n0,3.)),W=q.b-n0*16.+.5,H=3.,D=4.4; vec3 lado=vec3(sign(d.x)*W,d.y>0.?H:0.,D),k=(lado-p)/d; float t=min(k.x,min(k.y,k.z)); vec3 h=p+d*t,c;
  vec3 pared=s<.33?vec3(.62,.56,.46):s<.66?vec3(.50,.55,.56):vec3(.60,.50,.42),madera=mix(vec3(.30,.18,.10),vec3(.55,.52,.48),step(.5,fract(s*7.)));
  if(t==k.y){
    if(d.y>0.)c=mix(pared*.75,vec3(1.7,1.6,1.4),step(abs(fract(h.x/1.6+.5)-.5),.07)*step(abs(fract(h.z/1.5)-.5),.36));
    else{vec2 b=fract(h.xz/.6);c=mix(vec3(.34,.31,.27),vec3(.26,.24,.21),step(.5,h21(floor(h.xz/.6)+s)))*mix(1.,.8,step(.96,max(b.x,b.y))*(1.-lejos));}
  }else{
    // estantes: baldas cada 40 cm con género de colores apagados
    float u=t==k.x?h.z:h.x+20.; c=pared; float e=h.y/.42,f=fract(e);
    if(h.y<2.3&&h.y>.1&&(t==k.z||s>.4)){vec2 id=vec2(floor(u/.24),floor(e));float r=h21(id+floor(s*90.)),a=.3+.5*fract(r*17.);
      vec3 g=mix(vec3(.55,.22,.16),vec3(.20,.34,.42),fract(r*5.));g=mix(g,vec3(.66,.60,.42),step(.6,fract(r*11.)));g=mix(g,vec3(.28,.40,.22),step(.8,fract(r*23.)));
      c=mix(madera*.45,g*(.7+.3*smoothstep(0.,.4,f)),step(.12,f)*step(f,.12+a)*step(.12,fract(u/.24))*step(.15,r));c=mix(c,madera,step(f,.1));c=mix(c,mix(madera*.6,vec3(.40,.34,.27),.5),lejos);}
  }
  c*=mix(1.,.5,smoothstep(.5,4.4,h.z))*(.75+.25*smoothstep(0.,.5,min(h.y,min(H-h.y,D-h.z))));
  // mostrador a mitad del local
  float m=(2.5-p.z)/d.z,cx=(fract(s*13.)-.5)*W*.7; vec3 z=p+d*m; if(m<t&&abs(z.x-cx)<W*.45&&z.y<1.02)c=z.y>.96?vec3(.62,.58,.52):madera*(.75-.12*step(.94,fract(z.x*1.6)));
  // zócalo y género expuesto junto al cristal
  float n=.45/d.z; z=p+d*n; float o=.16+.2*h21(vec2(floor(z.x/.42),s*50.)); if(n<t&&z.y<.42)c=mix(madera*.85,madera*.6,step(z.y,.36)); else if(n<t&&z.y<.42+o&&abs(fract(z.x/.42)-.5)<.3&&fract(s*29.)>.35)c=mix(vec3(.60,.30,.20),vec3(.70,.66,.56),h21(vec2(floor(z.x/.42),s*9.)))*(.65+.35*(z.y-.42)/o);
  return c;
}` /** Piezas sueltas (iglesia, castillo, puentes, mobiliario): la capa va por vértice; 0 = sin textura. */
export const solid = surfaceMaterial({
  attrs: 'attribute float lay; flat varying int vLay;' + ALTO_V,
  vars: 'vLay=int(lay+.5); vAlto=alto(vWp,vWn);',
  head: 'flat varying int vLay; uniform float uNoche,uAbre;' + ALTO_F + LOCAL,
  uniforms: vitrina,
  params: { flatShading: true },
  body: `gRough=.72; if(vLay==104){gRough=.55;}else if(vLay==103){gRough=.95;float q=smoothstep(3.,5.5,length(cameraPosition-vWp));if(h21(floor(gl_FragCoord.xy/2.)+.5)>q*1.04-.02)discard;}else if(vLay==101){gRough=.05;}else if(vLay==105){gRough=.05;vec3 c=local(diffuseColor.rgb);diffuseColor.rgb=vec3(.012);gEmit=c*mix(.32,.85*uAbre+.02,uNoche);}else if(vLay==102){gRough=.38;gMetal=.65;}else if(vLay>0){ int l=vLay-1; vec3 fw=fwidth(vWn);vec3 N=dot(fw,fw)<1e-6?normalize(vWn):normalize(cross(dFdx(vWp),dFdy(vWp))),T,B; vec2 p; if(abs(N.y)>.8){T=vec3(1.,0.,0.);B=vec3(0.,0.,-1.);p=vec2(vWp.x,-vWp.z);}else{T=normalize(vec3(N.z,0.,-N.x));B=cross(N,T);p=vec2(dot(vWp,T),dot(vWp,B));}
    float sc=l==1?2.4:l==3?3.6:l==11?1.6:l==12?1.6:l==13?1.8:l==14?1.2:l==15?2.2:l==16?2.6:l==17?1.4:l==18?.9:l==19?1.8:3.;if(l==17)p=p.yx; diffuseColor.rgb*=lay(p,l,sc,.8,T,B)*macro(vWp.xz+vWp.y);
    // Veladuras verticales sobre revoco y piedra, con la lámina existente.
    if(uDet>.5 && (l==0 || l==19) && abs(N.y)<.25){
      float cerca=1.-smoothstep(12.,42.,distance(vWp,cameraPosition));
      float veta=textureLod(uCol,vec3(p*vec2(.38,.048),16.),2.).g;
      float desgaste=cerca*(1.-smoothstep(.06,.45,veta));
      diffuseColor.rgb*=1.-desgaste*vec3(.09,.115,.14);
      gRough=mix(gRough,.96,desgaste);
    }
    if(uDet>.5&&l!=3&&l!=6&&l!=7&&l!=18){
      bool muro=abs(N.y)<.3; float r=vAlto<1.7&&vAlto>-.6?texture(uRui,p*.19).r:.5;
      if(muro)diffuseColor.rgb=bajos(diffuseColor.rgb,vAlto,r);
      else if(N.y>.8){float s=smoothstep(.5,.85,r)*step(-.5,vAlto)*step(vAlto,.6);diffuseColor.rgb*=1.-s*vec3(.20,.21,.23);gRough=mix(gRough*.86,.98,smoothstep(.3,.75,r));}
      grano(p*1.1,l==11||l==17||l==14?.25:muro?.6:.4,T,B);
    } }`,
})
