/** Texturas hechas solo con código: la tarjeta gráfica las calcula una vez y quedan repetibles, con mipmaps.
 * En R y G, la pendiente; en B, lo hondo de grietas y juntas (0 es fondo); en A, el tono. */
import * as THREE from 'three'

const COMUN = `varying vec2 v;
float h(vec2 p,float s){return fract(sin(dot(p,vec2(127.1,311.7))+s*74.7)*43758.5453);}
/** Ruido que se repite cada P celdas. */
float vn(vec2 p,vec2 P,float s){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec2 a=mod(i,P),b=mod(i+1.,P);
  return mix(mix(h(a,s),h(vec2(b.x,a.y),s),f.x),mix(h(vec2(a.x,b.y),s),h(b,s),f.x),f.y);}
float fb(vec2 u,vec2 P,float s){float r=0.,a=.5;for(int i=0;i<5;i++){r+=a*vn(u*P,P,s+float(i));P*=2.;a*=.5;}return r;}
/** Celdas: distancia al centro más cercano y al segundo. */
vec2 celda(vec2 p,vec2 P,float s){vec2 i=floor(p),f=fract(p);float a=9.,b=9.;
  for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 g=vec2(x,y),c=mod(i+g,P);float d=length(g+vec2(h(c,s),h(c,s+5.))*.8+.1-f);if(d<a){b=a;a=d;}else b=min(b,d);}return vec2(a,b);}
`
/** Cada receta devuelve altura, hondura y tono. */
const RECETAS = {
  /** Losa de arenisca, 6 m: bloques, fisuras finas y vetas de estrato. */
  roca: `vec3 receta(vec2 u){vec2 w=vec2(fb(u,vec2(4.),1.),fb(u,vec2(4.),2.))-.5;
    vec2 a=celda(u*vec2(5.,9.)+w*2.2,vec2(5.,9.),3.),b=celda(u*vec2(17.,23.)+w*4.,vec2(17.,23.),4.);
    float m=fb(u,vec2(3.),9.),g=smoothstep(0.,.10,a.y-a.x),f=mix(1.,smoothstep(0.,.13,b.y-b.x),smoothstep(.42,.6,m)),e=abs(fract(u.y*16.+w.x*3.)-.5)*2.,r=fb(u,vec2(12.),6.);
    float veta=mix(1.,smoothstep(0.,.22,e),smoothstep(.55,.42,m)*.8);
    return vec3(g*.75+f*.22+veta*.16+r*.4,g*mix(.55,1.,f)*mix(.72,1.,veta),r*.6+m*.4);}`,
  /** Corteza, 1 m de contorno por 2 de alto: placas alargadas con surcos hondos. */
  corteza: `vec3 receta(vec2 u){float w=fb(u,vec2(3.,4.),1.)-.5;vec2 a=celda(vec2(u.x*9.+w*2.4,u.y*5.+w),vec2(9.,5.),3.);
    float s=smoothstep(.02,.34,a.y-a.x),f=fb(u,vec2(24.,6.),4.);return vec3(s*.9+f*.45,s*.8+.2*f,f*.55+.45*h(floor(vec2(u.x*9.,u.y*5.)),7.)*s);}`,
  /** Tablón, 1 m a lo largo por 0,25: veta que corre a lo largo, con nudos. */
  madera: `vec3 receta(vec2 u){float w=fb(u,vec2(2.,3.),1.)-.5;vec2 k=celda(u*vec2(2.,2.),vec2(2.),8.);float n=exp(-k.x*k.x*60.);
    float g=.5+.5*sin((u.y*11.+w*3.2+n*2.6)*6.2832),f=vn(u*vec2(6.,96.),vec2(6.,96.),4.),r=vn(u*vec2(3.,40.),vec2(3.,40.),5.);float raja=smoothstep(.07,.13,r);
    return vec3(g*.35+f*.4+raja*.4,raja*(.75+.25*f),g*.5+f*.35-n*.5);}`,
  /** Musgo, 1 m: almohadillas apretadas. */
  musgo: `vec3 receta(vec2 u){vec2 a=celda(u*14.,vec2(14.),1.),b=celda(u*52.,vec2(52.),2.);float t=fb(u,vec2(6.),3.);
    return vec3((1.-a.x)*.7+(1.-b.x)*.45+t*.3,1.-a.x*.9,t*.6+(1.-b.x)*.4);}`,
  /** Agua, 5 m: rizos en la pendiente, malla de espuma en B y ruido suelto en A. */
  onda: `vec3 receta(vec2 u){float s=0.,a=.5;vec2 k=vec2(2.,3.);
    s=vn(u*8.,vec2(8.),1.)*.6+vn(u*17.,vec2(17.),2.)*.34+vn(u*35.,vec2(35.),3.)*.16;
    vec2 w=vec2(fb(u,vec2(5.),5.),fb(u,vec2(5.),6.))-.5,c=celda(u*13.+w*2.6,vec2(13.),7.),d=celda(u*31.+w*4.,vec2(31.),8.);
    float e=max(1.-smoothstep(0.,.24,c.y-c.x),.65*(1.-smoothstep(0.,.28,d.y-d.x)));return vec3(s,e,fb(u,vec2(9.),11.));}`,
} as const
export type Receta = keyof typeof RECETAS
const FUERZA: Record<Receta, number> = { roca: 3.2, corteza: 5, madera: 1.6, musgo: 4, onda: 5 }

export function hornea(r: THREE.WebGLRenderer, k: Receta, lado = 512) {
  const rt = new THREE.WebGLRenderTarget(lado, lado, {
      depthBuffer: false,
      generateMipmaps: true,
      minFilter: THREE.LinearMipmapLinearFilter,
      wrapS: THREE.RepeatWrapping,
      wrapT: THREE.RepeatWrapping,
      anisotropy: 4,
    }),
    m = new THREE.ShaderMaterial({
      depthTest: false,
      depthWrite: false,
      blending: THREE.NoBlending,
      vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: `${COMUN}${RECETAS[k]}
void main(){float e=1./${lado}.;vec3 c=receta(v);vec2 g=vec2(receta(v-vec2(e,0.)).x-receta(v+vec2(e,0.)).x,receta(v-vec2(0.,e)).x-receta(v+vec2(0.,e)).x)*${FUERZA[k].toFixed(1)};
  gl_FragColor=vec4(clamp(g*.5+.5,0.,1.),clamp(c.yz,0.,1.));}`,
    }),
    q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m),
    antes = r.getRenderTarget()
  q.frustumCulled = false
  const s = new THREE.Scene()
  s.add(q)
  r.setRenderTarget(rt)
  r.render(s, new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1))
  r.setRenderTarget(antes)
  m.dispose()
  q.geometry.dispose()
  return rt.texture
}
