/** Penumbra del sol en calidad alta y, en media, en los materiales que definen BLANDA: sombra nítida en el contacto y más blanda cuanto más lejos está lo que la da. */
import * as THREE from 'three'

// El mapa de sombras compara por hardware y no deja leer la distancia. Se lee de su imagen de color, que three ya dibuja y no
// usa: aquí pasa a guardar la profundidad en dos canales de 8 bits (4 mm de paso).
THREE.ShaderLib.depth.fragmentShader = THREE.ShaderLib.depth.fragmentShader.replace(
  'gl_FragColor = vec4( vec3( 1.0 - fragCoordZ ), opacity );',
  'float hondo = clamp( fragCoordZ, 0., 1. ) * 255.; gl_FragColor = vec4( floor( hondo ) / 255., fract( hondo ), 0., 1. );',
)

let sol: THREE.DirectionalLight | null = null
/** Pone la penumbra a esta luz, o la quita con nulo. Devuelve la que la tenía. */
export function penumbra(l: THREE.DirectionalLight | null) {
  const antes = sol
  sol = l
  return antes
}
/** Lo comparten todos los materiales: three copia los uniformes que son texturas o matrices de JavaScript, pero no este objeto. */
const uHondo = {
  value: {
    length: 1,
    get 0() {
      return sol?.shadow.map?.texture ?? null
    },
  },
}
for (const s of Object.values(THREE.ShaderLib)) if ('directionalShadowMatrix' in s.uniforms) s.uniforms.uHondo = uHondo

const C = THREE.ShaderChunk as Record<string, string>
// Medidas en puntos del mapa, de 4,4 cm. FONDO son los metros entre los planos de la cámara de sombra del sol (`nature.ts`).
C.shadowmap_pars_fragment += /* glsl */ `
#if defined( USE_SHADOWMAP ) && ( NUM_DIR_LIGHT_SHADOWS > 1 || defined( BLANDA ) )
uniform sampler2D uHondo[ 1 ];
#if NUM_DIR_LIGHT_SHADOWS > 1
const float FONDO = 259., ABRE = .7, MINIMO = 1.3, MAXIMO = 12.;
const int BUSCA = 10, FILTRA = 16;
#else
// en media, cada punto del mapa mide el doble
const float FONDO = 259., ABRE = .42, MINIMO = 1., MAXIMO = 7.;
const int BUSCA = 7, FILTRA = 9;
#endif
float sombraSol( sampler2DShadow mapa, vec2 tam, float fuerza, float sesgo, vec4 coord ) {
  vec3 p = coord.xyz / coord.w, dx = dFdx( p ), dy = dFdy( p );
  if ( p.x < 0. || p.y < 0. || p.x > 1. || p.y > 1. || p.z > 1. ) return 1.;
  // inclinación de la propia superficie vista desde el sol: sin ella, al ampliar el círculo se haría sombra a sí misma
  float det = dx.x * dy.y - dx.y * dy.x;
  vec2 g = abs( det ) > 1e-14 ? vec2( dy.y * dx.z - dx.y * dy.z, dx.x * dy.z - dy.x * dx.z ) / det : vec2( 0. );
  g *= min( 1., 3. / max( length( g ), 1e-4 ) );
  p.z += sesgo;
  float giro = interleavedGradientNoise( gl_FragCoord.xy ) * PI2, n = 0., s = 0.;
  for ( int i = 0; i < BUSCA; i ++ ) {
    vec2 o = vogelDiskSample( i, BUSCA, giro );
    o *= length( o ) * MAXIMO;
    float h = p.z + dot( g, o / tam ) - dot( texelFetch( uHondo[ 0 ], ivec2( clamp( p.xy + o / tam, 0., .9999 ) * tam ), 0 ).rg, vec2( 1., 1. / 255. ) );
    // lo que queda más apartado de lo que abre su penumbra no llega a tapar este punto
    if ( h > 0. && h * FONDO * ABRE + MINIMO > length( o ) ) { n ++; s += h; }
  }
  // sin nada cerca bastan cinco lecturas, pero hacen falta: si no, el borde del contacto queda en dientes de sierra
  int k = n < .5 ? 5 : FILTRA;
  float r = clamp( s / max( n, 1. ) * FONDO * ABRE, MINIMO, MAXIMO );
  s = 0.;
  for ( int i = 0; i < k; i ++ ) {
    vec2 o = vogelDiskSample( i, k, giro ) * r / tam;
    s += texture( mapa, vec3( p.xy + o, p.z + dot( g, o ) ) );
  }
  return mix( 1., s / float( k ), fuerza );
}
#endif
`
// solo el sol y solo con la segunda cascada, que es la señal de calidad alta
C.lights_fragment_begin = C.lights_fragment_begin.replace(
  /directLight\.color \*= [^\n]*getShadow\( directionalShadowMap\[ i \][^\n]*/,
  m => `#if UNROLLED_LOOP_INDEX == 0 && ( NUM_DIR_LIGHT_SHADOWS > 1 || defined( BLANDA ) )
		directLight.color *= ( directLight.visible && receiveShadow ) ? sombraSol( directionalShadowMap[ 0 ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias, vDirectionalShadowCoord[ 0 ] ) : 1.;
		#else
		${m}
		#endif`,
)
