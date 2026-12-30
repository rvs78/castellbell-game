/** Pase final: sombra de contacto, resplandor, corrección de color y viñeta en un solo dibujo. En alta, además, niebla y desenfoque. */
import * as THREE from 'three'
import type { Sky } from './nature'
import type { Vehicle } from '../vehicles/vehicle'

/** Niebla del Llobregat, en metros: altura en la que pierde dos tercios y alcance del cálculo. */
const NIEBLA = { alto: 13, lejos: 900 }
/** Bruma por altura con solución exacta a lo largo del rayo: ni pasos, ni bandas, ni halos en los contornos. */
const ALTA = `uniform mat4 uW,uV,uCaja;uniform vec3 uCam,uNF,uNS,uSd;uniform vec2 uDer;uniform float uN,uK;uniform bool uHaz;uniform sampler2D tH;
      float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+1.),f.x),f.y);}
      vec3 niebla(vec3 c){float d=textureLod(tD,v,0.).r;vec4 p=uW*vec4(vec3(v,d)*2.-1.,1.);vec3 r=p.xyz/p.w;float D=length(r);r/=D;
        float y=uCam.y,k=max(dot(r,uSd),0.),g=pow(k,5.);D=min(D,NL);if(r.y<0.)D=min(D,max(y+6.,1.)/-r.y);
        float e=r.y*D/NH,o=exp(-max(y,-6.)/NH)*D*(abs(e)<.001?1.:(1.-exp(-e))/e);
        vec2 q=uCam.xz+uDer;o*=.45+.55*vn((q+r.xz*min(D,60.))/38.)+.55*vn((q.yx+r.zx*min(D,260.))/95.);
        c=mix(c,mix(uNF,uNS,.12+.75*g),(1.-exp(-o*uN*.011))*.86);
        return uHaz?c+uNS*texture2D(tH,v).r*(.2+.8*g):c;}
      bool propio(vec2 u,float d){vec4 p=uCaja*vec4(vec3(u,d)*2.-1.,1.);vec3 q=abs(p.xyz/p.w);return max(q.x,max(q.y,q.z))<1.;}
      /** Estela del movimiento de la cámara. El vehículo propio ni se emborrona ni mancha lo que tiene detrás. */
      vec3 estela(vec3 c){float d=textureLod(tD,v,0.).r;if(propio(v,d))return c;
        vec4 p=uV*vec4(vec3(v,d)*2.-1.,1.);vec2 a=vec2(uR.x/uR.y,1.),m=(v-p.xy/p.w*.5-.5)*a*uK;float l=length(m);if(p.w<=0.||l<.0008)return c;
        m*=min(1.,LARGO/l)*smoothstep(.06,.42,length((v-.5)*a))/a;
        float g=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584)))),w=1.;
        for(int i=0;i<8;i++){vec2 u=v+m*((float(i)+g)/8.-.5);if(u.x<0.||u.y<0.||u.x>1.||u.y>1.||propio(u,textureLod(tD,u,0.).r))continue;c+=min(textureLod(tC,u,0.).rgb,vec3(40.));w++;}
        return c/w;}`
/** AgX con el retoque de contraste y saturación que pide el sol de aquí. Ocupa el hueco `CustomToneMapping` de Three para que
 * lo usen igual el pase final y, en baja, cada material. Conserva el dibujo de revocos y aceras claras donde ACES los quemaba. */
const TONOS = `vec3 CustomToneMapping(vec3 color){
  color=mat3(vec3(.8566272,.137319,.1118982),vec3(.0951212,.761242,.0767994),vec3(.0482516,.101439,.8113024))*(LINEAR_SRGB_TO_LINEAR_REC2020*(color*toneMappingExposure));
  color=agxDefaultContrastApprox(clamp((log2(max(color,1e-10))+12.47393)/16.5,0.,1.));
  color=pow(max(color,0.),vec3(1.4));color=max(mix(vec3(dot(color,vec3(.2126,.7152,.0722))),color,1.25),0.);
  color=mat3(vec3(1.1271006,-.1413298,-.1413298),vec3(-.1106066,1.1578237,-.1106066),vec3(-.0164939,-.0164939,1.2519364))*color;
  return clamp(LINEAR_REC2020_TO_LINEAR_SRGB*pow(max(color,0.),vec3(2.2)),0.,1.);}`
/** Tonos comunes a las tres calidades. */
export function tonos(r: THREE.WebGLRenderer) {
  const c = THREE.ShaderChunk
  c.tonemapping_pars_fragment = c.tonemapping_pars_fragment.replace(/vec3 CustomToneMapping\([^}]*}/, TONOS)
  r.toneMapping = THREE.CustomToneMapping
  r.toneMappingExposure = 1.72
}
export class Post {
  /** Vista de quien ha bebido: 0 a 1, versión reducida y reloj. */ ebrio = 0
  suave = false
  t = 0
  /** Vehículo propio, si toca desenfocar al conducir, y duración del fotograma. */ coche: Vehicle | null = null
  dt = 0
  /** Cota del agua en el tramo más cercano. */ cauce = 134
  private nivel = 134
  private antes = new THREE.Matrix4()
  private ojo = new THREE.Vector3()
  private vista = new THREE.Quaternion()
  private deCoche: Vehicle | null = null
  private rt!: THREE.WebGLRenderTarget
  private quad: THREE.Mesh
  private cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  private scene = new THREE.Scene()
  private mat: THREE.ShaderMaterial
  private aoMat: THREE.ShaderMaterial
  private aoRt = new THREE.WebGLRenderTarget(1, 1, {
    type: THREE.HalfFloatType,
    format: THREE.RGFormat,
    depthBuffer: false,
    minFilter: THREE.NearestFilter,
    magFilter: THREE.NearestFilter,
  })
  /** Haces de sol, a un cuarto de resolución: son suaves. */
  private hazMat: THREE.ShaderMaterial
  private hazRt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, format: THREE.RedFormat, depthBuffer: false })
  /** Copia a un cuarto con solo las luces y los destellos recortados, de la que salen los halos: sin recortar, un reflejo del sol se ve como una mancha. */
  private luzMat: THREE.ShaderMaterial
  private luzRt = new THREE.WebGLRenderTarget(1, 1, {
    type: THREE.HalfFloatType,
    depthBuffer: false,
    generateMipmaps: true,
    minFilter: THREE.LinearMipmapLinearFilter,
  })
  private size = new THREE.Vector2()
  private samples = -1
  constructor(private r: THREE.WebGLRenderer) {
    this.mat = new THREE.ShaderMaterial({
      depthTest: false,
      depthWrite: false,
      uniforms: {
        tC: { value: null },
        tD: { value: null },
        tA: { value: null },
        tB: { value: null },
        uP: { value: new THREE.Matrix4() },
        uR: { value: new THREE.Vector2() },
        uNight: { value: 0 },
        uWarm: { value: 0 },
        uAo: { value: 1 },
        uE: { value: new THREE.Vector3() },
        uL: { value: 0 },
        tH: { value: null },
        uW: { value: new THREE.Matrix4() },
        uV: { value: new THREE.Matrix4() },
        uCaja: { value: new THREE.Matrix4() },
        uCam: { value: new THREE.Vector3() },
        uNF: { value: new THREE.Color() },
        uNS: { value: new THREE.Color() },
        uSd: { value: new THREE.Vector3() },
        uDer: { value: new THREE.Vector2() },
        uN: { value: 0 },
        uK: { value: 0 },
        uHaz: { value: false },
      },
      defines: { NH: NIEBLA.alto.toFixed(1), NL: NIEBLA.lejos.toFixed(1), LARGO: '.035' },
      vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: `varying vec2 v;uniform sampler2D tC,tA,tB;uniform highp sampler2D tD;uniform mat4 uP;uniform vec2 uR;uniform float uNight,uWarm,uAo,uL;uniform vec3 uE;
      float lz(float d){return uP[3][2]/(d*2.-1.+uP[2][2]);}
      float ao(){float z=lz(textureLod(tD,v,0.).r),s=0.,w=.0001;vec2 e=2./uR;for(int i=0;i<4;i++)for(int j=0;j<4;j++){vec2 q=textureLod(tA,v+(vec2(i,j)-1.5)*e,0.).rg;float k=exp(-abs(q.g*100.-min(z,100.))*4./(1.+z*.12));s+=q.r*k;w+=k;}return w<.01?1.:s/w;}
      /** Nivel del mipmap con filtro bicúbico (cuatro lecturas): halo redondo, sin los cuadros del filtro lineal. */
      vec3 luz(float l){l+=uL;vec2 s=vec2(textureSize(tB,int(l))),p=v*s-.5,f=fract(p),f2=f*f,f3=f2*f,o=(1.-f)*(1.-f)*(1.-f)/6.,q=(4.-6.*f2+3.*f3)/6.,t=f3/6.,g=o+q,h=1.-g;p+=.5-f;vec2 a=(p-1.+q/g)/s,b=(p+1.+t/h)/s;
        return g.y*(g.x*textureLod(tB,a,l).rgb+h.x*textureLod(tB,vec2(b.x,a.y),l).rgb)+h.y*(g.x*textureLod(tB,vec2(a.x,b.y),l).rgb+h.x*textureLod(tB,b,l).rgb);}
      #ifdef ALTA
      ${ALTA}
      #endif
      void main(){vec3 c=min(textureLod(tC,v,0.).rgb,vec3(40.));if(uE.x>0.){float t=uE.z;vec2 w=v+vec2(sin(v.y*8.+t*1.6),cos(v.x*6.+t*1.2))*.007*uE.y,d=vec2(cos(t*.8),.4*sin(t*1.1))*.016*uE.y;float l=uE.x*(.35+2.3*smoothstep(.1,.5,length(v-.5+vec2(sin(t*.7),cos(t*.5))*.2*uE.y)));c=min((textureLod(tC,w+d,l).rgb+textureLod(tC,w-d,l).rgb)*.5,vec3(40.));}
        if(!(c.r+c.g+c.b>=0.))c=vec3(0.);
        #ifdef ALTA
        if(uK>0.)c=estela(c);
        #endif
        c*=mix(1.,ao(),uAo);
        #ifdef ALTA
        if(uN>0.)c=niebla(c);
        #endif
        // el umbral ya lo ha puesto la copia
        c+=(luz(1.)*.3+luz(2.)*.35+luz(4.)*.35)*mix(.07,1.7,uNight);
        float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,mix(1.08,.96,uNight));c*=mix(vec3(1.),vec3(1.06,1.,.91),uWarm);
        vec2 q=v-.5;c*=1.-dot(q,q)*.42;
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        gl_FragColor.rgb+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/160.;}`,
    })
    this.aoMat = new THREE.ShaderMaterial({
      depthTest: false,
      depthWrite: false,
      defines: { TAPS: 12 },
      uniforms: {
        tD: { value: null },
        uP: { value: new THREE.Matrix4() },
        uI: { value: new THREE.Matrix4() },
        uR: { value: new THREE.Vector2() },
      },
      vertexShader: this.mat.vertexShader,
      fragmentShader: `varying vec2 v;uniform highp sampler2D tD;uniform mat4 uP,uI;uniform vec2 uR;
      // en alta, la posición se toma en el centro del punto leído: entre dos puntos, el redondeo dejaba rayas en las paredes de refilón
      vec3 vp(vec2 u){
        #if TAPS > 7
        vec2 t=vec2(textureSize(tD,0));u=(floor(u*t)+.5)/t;
        #endif
        vec4 p=uI*vec4(vec3(u,textureLod(tD,u,0.).r)*2.-1.,1.);return p.xyz/p.w;}
      float ao(out float z){float d=textureLod(tD,v,0.).r;z=1.;if(d>=1.)return 1.;vec3 p=vp(v);z=min(-p.z/100.,1.);if(-p.z>90.)return 1.;vec2 e=1./uR;
        vec3 a=vp(v+vec2(e.x,0.))-p,b=p-vp(v-vec2(e.x,0.)),c=vp(v+vec2(0.,e.y))-p,f=p-vp(v-vec2(0.,e.y));
        vec3 n=cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(f.z)?c:f);n/=max(length(n),1e-9);
        float R=clamp(-p.z*.05,.45,1.6),k=min(R*uP[1][1]*.5/-p.z,.18),s=0.,g=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))*6.283;
        for(int i=0;i<TAPS;i++){float t=(float(i)+.5)/float(TAPS),an=g+t*17.6;vec2 o=vec2(cos(an),sin(an))*t*k*vec2(uR.y/uR.x,1.);vec3 q=vp(v+o)-p;float l=dot(q,q);s+=max(0.,dot(q,n)-.02+p.z*.0015-.14*sqrt(l))/(l+.02)*step(l,R*R*4.);}
        return mix(clamp(1.-s*1.9*R/float(TAPS),.25,1.),1.,smoothstep(50.,90.,-p.z));}
      void main(){float z;float a=ao(z);gl_FragColor=vec4(a,z,0.,1.);}`,
    })
    this.luzMat = new THREE.ShaderMaterial({
      depthTest: false,
      depthWrite: false,
      uniforms: { tC: { value: null }, uR: this.mat.uniforms.uR, uNight: this.mat.uniforms.uNight },
      vertexShader: this.mat.vertexShader,
      fragmentShader: `varying vec2 v;uniform sampler2D tC;uniform vec2 uR;uniform float uNight;
      // de noche pasan ventanas, rótulos y luces; de día, solo el sol y sus destellos
      vec3 q(vec2 o){vec3 c=textureLod(tC,v+o/uR,0.).rgb;float k=max(c.r,max(c.g,c.b)),t=mix(1.6,.55,uNight);return k>t?min(c,vec3(8.))*smoothstep(t,t*2.,k):vec3(0.);}
      void main(){gl_FragColor=vec4((q(vec2(-1.,-1.))+q(vec2(1.,-1.))+q(vec2(-1.,1.))+q(vec2(1.)))*.25,1.);}`,
    })
    this.hazMat = new THREE.ShaderMaterial({
      depthTest: false,
      depthWrite: false,
      uniforms: { tD: { value: null }, uS: { value: new THREE.Vector3() }, uA: { value: 1 } },
      vertexShader: this.mat.vertexShader,
      // cuánto cielo hay entre cada punto y el sol, con más peso cerca de él
      fragmentShader: `varying vec2 v;uniform highp sampler2D tD;uniform vec3 uS;uniform float uA;
      void main(){vec2 d=(uS.xy-v)*.9;float s=0.,g=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))));
        for(int i=0;i<20;i++){vec2 u=v+d*(float(i)+g)/20.;s+=step(1.,textureLod(tD,u,0.).r)*exp(-dot((u-uS.xy)*vec2(uA,1.),(u-uS.xy)*vec2(uA,1.))*7.);}
        gl_FragColor=vec4(s/20.*uS.z);}`,
    })
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.mat)
    this.quad.frustumCulled = false
    this.scene.add(this.quad)
  }
  /** Imagen intermedia en la que se dibuja la escena, al tamaño de la pantalla. */
  private lienzo(quality: number) {
    const s = this.r.getDrawingBufferSize(this.size),
      n = quality > 1 ? 4 : 2
    if (this.samples !== n || !this.rt) {
      this.rt?.dispose()
      this.rt = new THREE.WebGLRenderTarget(s.x, s.y, {
        type: THREE.HalfFloatType,
        samples: n,
        generateMipmaps: true,
        minFilter: THREE.LinearMipmapLinearFilter,
        depthTexture: new THREE.DepthTexture(s.x, s.y, THREE.UnsignedIntType),
      })
      this.samples = n
      this.aoMat.defines.TAPS = quality > 1 ? 12 : 7
      this.aoMat.needsUpdate = true
      if (quality > 1) this.mat.defines.ALTA = 1
      else delete this.mat.defines.ALTA
      this.mat.needsUpdate = true
      this.r.initRenderTarget(this.rt)
    } else if (this.rt.width !== s.x || this.rt.height !== s.y) {
      this.rt.texture.generateMipmaps = true
      this.rt.setSize(s.x, s.y)
      this.r.initRenderTarget(this.rt)
    }
    return s
  }
  /** Compila en segundo plano los materiales de la escena, para que ninguno dé un tirón al verse por primera vez.
   * El sombreador depende de dónde se dibuja: hay que fijar antes el destino. */
  async compila(scene: THREE.Scene, cam: THREE.Camera, quality: number) {
    if (quality) this.lienzo(quality)
    this.r.setRenderTarget(quality ? this.rt : null)
    const q = this.r.compileAsync(scene, cam)
    this.r.setRenderTarget(null)
    await q
  }
  render(scene: THREE.Scene, cam: THREE.PerspectiveCamera, quality: number, night: number, warm: number, sky?: Sky) {
    if (quality < 2) this.deCoche = null
    const e = this.suave ? this.ebrio * 0.3 : this.ebrio,
      lienzo = this.r.domElement,
      f = !quality && e > 0.05 ? `blur(${(e * 1.8).toFixed(1)}px)` : ''
    if (lienzo.style.filter !== f) lienzo.style.filter = f
    this.mat.uniforms.uE.value.set(e, this.suave ? 0 : e, this.t)
    if (!quality) {
      this.r.setRenderTarget(null)
      this.r.render(scene, cam)
      return
    }
    const s = this.lienzo(quality)
    // reservados al crearla, los mipmaps de la imagen entera solo se rehacen para la vista borrosa
    this.rt!.texture.generateMipmaps = e > 0
    this.r.setRenderTarget(this.rt)
    this.r.render(scene, cam)
    this.r.setRenderTarget(null)
    const u = this.mat.uniforms,
      info = { ...this.r.info.render }
    u.tC.value = this.rt!.texture
    u.tD.value = this.rt!.depthTexture
    u.uP.value.copy(cam.projectionMatrix)
    u.uR.value.copy(s)
    u.uNight.value = night
    u.uWarm.value = warm
    u.uL.value = Math.max(0, Math.round(Math.log2(Math.min(s.x, s.y) / 390)))
    const w4 = s.x >> 2,
      h4 = s.y >> 2
    if (this.luzRt.width !== w4 || this.luzRt.height !== h4) this.luzRt.setSize(w4, h4)
    this.luzMat.uniforms.tC.value = this.rt!.texture
    u.tB.value = this.luzRt.texture
    this.quad.material = this.luzMat
    this.r.setRenderTarget(this.luzRt)
    this.r.render(this.scene, this.cam)
    if (quality > 1) {
      this.estela(cam, sky ? this.coche : null)
      this.niebla(cam, sky)
    }
    const w = s.x >> 1,
      h = s.y >> 1,
      a = this.aoMat.uniforms
    if (this.aoRt.width !== w || this.aoRt.height !== h) this.aoRt.setSize(w, h)
    a.tD.value = u.tD.value
    a.uP.value.copy(cam.projectionMatrix)
    a.uI.value.copy(cam.projectionMatrixInverse)
    a.uR.value.set(w, h)
    u.tA.value = this.aoRt.texture
    this.quad.material = this.aoMat
    this.r.setRenderTarget(this.aoRt)
    this.r.render(this.scene, this.cam)
    this.quad.material = this.mat
    this.r.setRenderTarget(null)
    this.r.render(this.scene, this.cam)
    const pases = quality > 1 && u.uHaz.value ? 4 : 3
    Object.assign(this.r.info.render, { calls: info.calls + pases, triangles: info.triangles + 2 * pases })
  }
  /** Matriz del fotograma anterior. Tras un salto, un cambio de vehículo o de vista, ese fotograma va sin desenfoque. */
  private estela(cam: THREE.PerspectiveCamera, v: Vehicle | null) {
    const u = this.mat.uniforms,
      p = cam.matrixWorld,
      pos = new THREE.Vector3().setFromMatrixPosition(p),
      giro = new THREE.Quaternion().setFromRotationMatrix(p),
      dt = Math.max(this.dt, 1 / 240),
      sigue =
        !!v &&
        v === this.deCoche &&
        !this.ebrio &&
        dt < 0.12 &&
        pos.distanceTo(this.ojo) < 1 + Math.abs(v.v) * dt * 2.5 &&
        giro.angleTo(this.vista) < 0.12 + dt * 2.5
    // obturador de 1/80 s, sea cual sea la velocidad de dibujo; nada al maniobrar
    u.uK.value = sigue ? Math.min(2, 0.0125 / dt) * THREE.MathUtils.smoothstep(Math.abs(v.v), 3, 9) : 0
    if (u.uK.value) {
      const inv = p.clone().multiply(cam.projectionMatrixInverse),
        { len, wid, h, two } = v!.m,
        alto = two ? 2.1 : h + 0.15
      u.uV.value.multiplyMatrices(this.antes, inv)
      v!.root.updateMatrixWorld()
      u.uCaja.value
        .makeScale(2 / (wid + (two ? 0.7 : 0.45)), 2 / (alto - 0.06), 2 / (len + 0.3))
        .multiply(new THREE.Matrix4().makeTranslation(0, -(alto + 0.06) / 2, 0))
        .multiply(v!.root.matrixWorld.clone().invert())
        .multiply(inv)
    }
    this.antes.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)
    this.ojo.copy(pos)
    this.vista.copy(giro)
    this.deCoche = v
  }
  private niebla(cam: THREE.PerspectiveCamera, sky?: Sky) {
    const u = this.mat.uniforms,
      n = (u.uN.value = sky?.bruma ?? 0)
    u.uHaz.value = false
    if (!sky || !n) return
    const sol = u.uSd.value.copy(sky.sun.position).sub(sky.sun.target.position).normalize() as THREE.Vector3,
      dia = 1 - u.uNight.value
    u.uCam.value.setFromMatrixPosition(cam.matrixWorld)
    // la cota se cuenta desde el agua, que sube con el río
    this.nivel += (this.cauce - this.nivel) * 0.02
    u.uCam.value.y -= this.nivel
    u.uW.value.copy(cam.matrixWorld).setPosition(0, 0, 0).multiply(cam.projectionMatrixInverse)
    u.uNF.value.copy(sky.fog.color).multiplyScalar(0.55 + 0.6 * dia)
    u.uNS.value
      .copy(sky.sun.color)
      .lerp(new THREE.Color(1, 1, 1), 0.25 * dia)
      .multiplyScalar(0.12 + 1.2 * dia)
    u.uDer.value.set(this.t * 1.1, this.t * 0.6)
    // el sol en pantalla; se apaga al salir de ella y de noche
    if (dia <= 0) return
    const p = new THREE.Vector4(sol.x, sol.y, sol.z, 0).applyMatrix4(cam.matrixWorldInverse).applyMatrix4(cam.projectionMatrix)
    if (p.w <= 0) return
    const h = this.hazMat.uniforms,
      x = p.x / p.w / 2 + 0.5,
      y = p.y / p.w / 2 + 0.5,
      fuera = Math.max(-x, x - 1, -y, y - 1, 0)
    if (fuera >= 0.35) return
    u.uHaz.value = true
    h.uS.value.set(x, y, (1 - fuera / 0.35) * n * dia)
    h.uA.value = cam.aspect
    h.tD.value = this.rt.depthTexture
    const w = this.rt.width >> 2,
      a = this.rt.height >> 2
    if (this.hazRt.width !== w || this.hazRt.height !== a) this.hazRt.setSize(w, a)
    u.tH.value = this.hazRt.texture
    this.quad.material = this.hazMat
    this.r.setRenderTarget(this.hazRt)
    this.r.render(this.scene, this.cam)
  }
}
