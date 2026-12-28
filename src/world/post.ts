/** Pase final: sombra de contacto, resplandor, corrección de color y viñeta en un solo dibujo. */
import * as THREE from 'three'
export class Post {
  /** Vista de quien ha bebido: 0 a 1, versión reducida y reloj. */ ebrio = 0
  suave = false
  t = 0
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
        uP: { value: new THREE.Matrix4() },
        uR: { value: new THREE.Vector2() },
        uNight: { value: 0 },
        uWarm: { value: 0 },
        uAo: { value: 1 },
        uE: { value: new THREE.Vector3() },
      },
      vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: `varying vec2 v;uniform sampler2D tC,tA;uniform highp sampler2D tD;uniform mat4 uP;uniform vec2 uR;uniform float uNight,uWarm,uAo;uniform vec3 uE;
      float lz(float d){return uP[3][2]/(d*2.-1.+uP[2][2]);}
      float ao(){float z=lz(textureLod(tD,v,0.).r),s=0.,w=.0001;vec2 e=2./uR;for(int i=0;i<4;i++)for(int j=0;j<4;j++){vec2 q=textureLod(tA,v+(vec2(i,j)-1.5)*e,0.).rg;float k=exp(-abs(q.g*100.-min(z,100.))*4./(1.+z*.12));s+=q.r*k;w+=k;}return w<.01?1.:s/w;}
      void main(){vec3 c=min(textureLod(tC,v,0.).rgb,vec3(40.));if(uE.x>0.){float t=uE.z;vec2 w=v+vec2(sin(v.y*8.+t*1.6),cos(v.x*6.+t*1.2))*.007*uE.y,d=vec2(cos(t*.8),.4*sin(t*1.1))*.016*uE.y;float l=uE.x*(.35+2.3*smoothstep(.1,.5,length(v-.5+vec2(sin(t*.7),cos(t*.5))*.2*uE.y)));c=min((textureLod(tC,w+d,l).rgb+textureLod(tC,w-d,l).rgb)*.5,vec3(40.));}
        if(!(c.r+c.g+c.b>=0.))c=vec3(0.);
        c*=mix(1.,ao(),uAo);
        vec3 b=vec3(0.);vec2 e=1./uR;for(int i=0;i<4;i++){vec2 o=vec2(i<2?-1.:1.,(i&1)==0?-1.:1.);b+=max(textureLod(tC,v+o*e*4.,3.).rgb-1.1,0.)*.3+max(textureLod(tC,v+o*e*12.,4.5).rgb-1.,0.)*.4+max(textureLod(tC,v+o*e*30.,6.).rgb-.9,0.)*.3;}
        c+=b*.25*mix(.22,.8,uNight);
        float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,1.08);c*=mix(vec3(1.),vec3(1.06,1.,.91),uWarm);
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
      vec3 vp(vec2 u){vec4 p=uI*vec4(vec3(u,textureLod(tD,u,0.).r)*2.-1.,1.);return p.xyz/p.w;}
      float ao(out float z){float d=textureLod(tD,v,0.).r;z=1.;if(d>=1.)return 1.;vec3 p=vp(v);z=min(-p.z/100.,1.);if(-p.z>90.)return 1.;vec2 e=1./uR;
        vec3 a=vp(v+vec2(e.x,0.))-p,b=p-vp(v-vec2(e.x,0.)),c=vp(v+vec2(0.,e.y))-p,f=p-vp(v-vec2(0.,e.y));
        vec3 n=cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(f.z)?c:f);n/=max(length(n),1e-9);
        float R=clamp(-p.z*.05,.45,1.6),k=min(R*uP[1][1]*.5/-p.z,.18),s=0.,g=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))*6.283;
        for(int i=0;i<TAPS;i++){float t=(float(i)+.5)/float(TAPS),an=g+t*17.6;vec2 o=vec2(cos(an),sin(an))*t*k*vec2(uR.y/uR.x,1.);vec3 q=vp(v+o)-p;float l=dot(q,q);s+=max(0.,dot(q,n)-.02+p.z*.0015-.14*sqrt(l))/(l+.02)*step(l,R*R*4.);}
        return mix(clamp(1.-s*1.9*R/float(TAPS),.25,1.),1.,smoothstep(50.,90.,-p.z));}
      void main(){float z;float a=ao(z);gl_FragColor=vec4(a,z,0.,1.);}`,
    })
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.mat)
    this.quad.frustumCulled = false
    this.scene.add(this.quad)
  }
  render(scene: THREE.Scene, cam: THREE.PerspectiveCamera, quality: number, night: number, warm: number) {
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
    } else if (this.rt.width !== s.x || this.rt.height !== s.y) this.rt.setSize(s.x, s.y)
    this.r.setRenderTarget(this.rt)
    this.r.render(scene, cam)
    this.r.setRenderTarget(null)
    const u = this.mat.uniforms,
      info = { ...this.r.info.render }
    u.tC.value = this.rt.texture
    u.tD.value = this.rt.depthTexture
    u.uP.value.copy(cam.projectionMatrix)
    u.uR.value.copy(s)
    u.uNight.value = night
    u.uWarm.value = warm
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
    Object.assign(this.r.info.render, { calls: info.calls + 2, triangles: info.triangles })
  }
}
