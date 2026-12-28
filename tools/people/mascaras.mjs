// Máscaras de piel, pelo, prenda superior, prenda inferior y calzado de cada adulto, y medidas de su cabeza.
// Uso: node mascaras.mjs <carpeta public/people> (necesita @gltf-transform/core, extensions, meshoptimizer y sharp)
import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer'
import sharp from 'sharp'
import fs from 'node:fs'
await MeshoptDecoder.ready
const io = new NodeIO()
    .registerExtensions(ALL_EXTENSIONS)
    .registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder }),
  P = process.argv[2],
  N = 256,
  OUT = {},
  RUBIO = /Female_Adult_(01|17)|Male_Adult_16/
const mul = (a, b) => {
    const o = Array(16).fill(0)
    for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k]
    return o
  },
  ap = (m, p) => [0, 1, 2].map(r => m[r] * p[0] + m[4 + r] * p[1] + m[8 + r] * p[2] + m[12 + r])
const lin = v => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4),
  ss = (a, b, x) => {
    const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
    return t * t * (3 - 2 * t)
  },
  med = a => a.sort((x, y) => x - y)[a.length >> 1]
const blur = (m, n = 1) => {
  for (let q = 0; q < n; q++) {
    const o = m.slice()
    for (let y = 1; y < N - 1; y++)
      for (let x = 1; x < N - 1; x++) {
        let s = 0
        for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) s += o[(y + a) * N + x + b]
        m[y * N + x] = s / 9
      }
  }
  return m
}
fs.mkdirSync(`${P}/mascaras`, { recursive: true })
for (const f of fs.readdirSync(P).filter(f => /_Adult_.*low\.glb$/.test(f) && !/Female_Adult_06/.test(f))) {
  const id = f.replace('.low.glb', ''),
    r = (await io.read(`${P}/${f}`)).getRoot(),
    tiles = { body: null, skin: null, head: null, opacity: null },
    mean = {},
    D = {}
  let hb = null
  const dim = { top: -9, wide: 0, back: 9, front: -9, eye: null }
  for (const n of r.listNodes()) {
    const m = n.getMesh(),
      sk = n.getSkin()
    if (!m) continue
    const J = sk.listJoints(),
      nm = J.map(j =>
        j
          .getName()
          .replace(/^Bip01[ _]?/, '')
          .replace(/ /g, '_'),
      ),
      ib = sk.getInverseBindMatrices(),
      M = J.map((j, i) => mul(j.getWorldMatrix(), ib.getElement(i, [])))
    const h = J[nm.indexOf('Head')].getWorldTranslation(),
      e = ['LEye', 'REye'].map(k => J[nm.findIndex(q => q === k)]?.getWorldTranslation())
    hb = h
    if (e[0] && e[1]) ((dim.eye = [0, 1, 2].map(i => (e[0][i] + e[1][i]) / 2 - h[i])), (dim.ipd = Math.abs(e[0][0] - e[1][0])))
    for (const p of m.listPrimitives()) {
      const po = p.getAttribute('POSITION'),
        uv = p.getAttribute('TEXCOORD_0'),
        ji = p.getAttribute('JOINTS_0'),
        we = p.getAttribute('WEIGHTS_0'),
        ix = p.getIndices().getArray(),
        C = po.getCount(),
        dom = [],
        W = [],
        U = [],
        kind = p
          .getMaterial()
          .getName()
          .match(/head|body|opacity/)[0]
      for (let i = 0; i < C; i++) {
        const w = we.getElement(i, []),
          j = ji.getElement(i, []),
          q = po.getElement(i, []),
          v = [0, 0, 0]
        let b = 0,
          bi = 0
        w.forEach((x, k) => {
          if (x) ap(M[j[k]], q).forEach((u, t) => (v[t] += u * x))
          if (x > b) {
            b = x
            bi = j[k]
          }
        })
        dom.push(nm[bi])
        W.push(v)
        U.push(uv.getElement(i, []))
        if (kind !== 'body' && /Head|Masseter|Eye|Brow|Jaw/.test(nm[bi])) {
          const a = v.map((x, t) => x - h[t])
          dim.top = Math.max(dim.top, a[1])
          if (a[1] > 0.1) {
            dim.wide = Math.max(dim.wide, Math.abs(a[0]))
            dim.back = Math.min(dim.back, a[2])
            dim.front = Math.max(dim.front, a[2])
          }
        }
      }
      D[kind] = {
        ix,
        dom,
        W,
        U,
        img: await sharp(Buffer.from(p.getMaterial().getBaseColorTexture().getImage()))
          .resize(N, N, { fit: 'fill' })
          .ensureAlpha()
          .raw()
          .toBuffer(),
        h,
      }
    }
  }
  const raster = (d, fn) => {
    for (let t = 0; t < d.ix.length; t += 3) {
      const [a, b, c] = [d.ix[t], d.ix[t + 1], d.ix[t + 2]],
        A = d.U[a],
        B = d.U[b],
        K = d.U[c],
        x = [A, B, K].map(q => q[0] * N),
        y = [A, B, K].map(q => q[1] * N),
        den = (y[1] - y[2]) * (x[0] - x[2]) + (x[2] - x[1]) * (y[0] - y[2])
      if (Math.abs(den) < 1e-6) continue
      for (let j = Math.max(0, Math.floor(Math.min(...y)) - 1); j <= Math.min(N - 1, Math.max(...y) + 1); j++)
        for (let i = Math.max(0, Math.floor(Math.min(...x)) - 1); i <= Math.min(N - 1, Math.max(...x) + 1); i++) {
          const u = ((y[1] - y[2]) * (i + 0.5 - x[2]) + (x[2] - x[1]) * (j + 0.5 - y[2])) / den,
            v = ((y[2] - y[0]) * (i + 0.5 - x[2]) + (x[0] - x[2]) * (j + 0.5 - y[2])) / den,
            w = 1 - u - v,
            e = -0.6 / Math.sqrt(Math.abs(den))
          if (u < e || v < e || w < e) continue
          fn(j * N + i, t, u, v, w, a, b, c)
        }
    }
  }
  const px = (d, o) => [d.img[o * 4], d.img[o * 4 + 1], d.img[o * 4 + 2]].map(lin),
    skinRef = l => [med(l.map(c => c[0] / (c[1] + 0.004))), med(l.map(c => c[1] / (c[2] + 0.004))), med(l.map(c => c[1]))],
    near = (c, R) =>
      (1 - ss(0.16, 0.34, Math.abs(c[0] / (c[1] + 0.004) / R[0] - 1))) *
      (1 - ss(0.2, 0.45, Math.abs(c[1] / (c[2] + 0.004) / R[1] - 1))) *
      ss(0.12, 0.3, c[1] / R[2]) *
      (1 - ss(2, 2.8, c[1] / R[2]))
  const avg = (d, m) => {
    const s = [0, 0, 0]
    let w = 0
    for (let o = 0; o < N * N; o++)
      if (m[o] > 0.5 && d.img[o * 4 + 3] > 128) {
        const c = px(d, o)
        for (let k = 0; k < 3; k++) s[k] += c[k]
        w++
      }
    return w > 40 ? s.map(v => +(v / w).toFixed(4)) : null
  }
  {
    // cuerpo: islas de la textura según los huesos que las mueven
    const d = D.body,
      par = d.U.map((_, i) => i),
      find = i => {
        while (par[i] !== i) i = par[i] = par[par[i]]
        return i
      },
      key = new Map()
    d.U.forEach((u, i) => {
      const k = u.map(v => Math.round(v * 2048)).join()
      key.has(k) ? (par[find(i)] = find(key.get(k))) : key.set(k, i)
    })
    for (let t = 0; t < d.ix.length; t += 3) {
      par[find(d.ix[t])] = find(d.ix[t + 1])
      par[find(d.ix[t + 1])] = find(d.ix[t + 2])
    }
    const cnt = {},
      cls = b => (/Hand|Finger/.test(b) ? 3 : /Foot|Toe/.test(b) ? 2 : /Thigh|Calf|Pelvis/.test(b) ? 1 : 0)
    d.dom.forEach((b, i) => (cnt[find(i)] ??= [0, 0, 0, 0])[cls(b)]++)
    const L = i => {
      const c = cnt[find(i)]
      return c.indexOf(Math.max(...c))
    }
    const lab = new Int8Array(N * N).fill(-1),
      hand = []
    raster(d, (o, t, u, v, w, a) => {
      lab[o] = L(a) === 3 && !/Hand|Finger|Forearm/.test(d.dom[a]) ? 0 : L(a)
    })
    for (let o = 0; o < N * N; o++)
      if (lab[o] === 3) {
        const c = px(d, o)
        if (c[0] > c[1] * 1.08 && c[1] > 0.01) hand.push(c)
      }
    const R = skinRef(hand)
    const s = new Float32Array(N * N),
      m = [0, 1, 2].map(() => new Float32Array(N * N))
    for (let o = 0; o < N * N; o++)
      if (lab[o] >= 0) {
        s[o] = lab[o] === 3 ? (near(px(d, o), R) > 0.15 ? 1 : 0) : near(px(d, o), R)
      }
    if (/Female_Adult_05/.test(id))
      raster(d, (o, t, u, v, w, a) => {
        if (lab[o] === 0 && /Spine|Clavicle|UpperArm|Pelvis/.test(d.dom[a])) s[o] = 0
      }) // chaqueta de color parecido a la piel
    blur(s, 2)
    for (let o = 0; o < N * N; o++) {
      s[o] = ss(0.42, 0.62, s[o])
      if (lab[o] >= 0) m[lab[o] === 3 ? 0 : lab[o]][o] = 1 - s[o]
    }
    // prendas dibujadas en la misma isla: bajo la cadera cuenta como prenda inferior
    {
      const Y = new Float32Array(N * N).fill(-1)
      raster(d, (o, t, u, v, w, a, b, c) => {
        Y[o] = d.W[a][1] * u + d.W[b][1] * v + d.W[c][1] * w
      })
      const low = m[1].map((x, o) => (Y[o] < 0.7 ? x : 0)),
        T = avg(d, m[0]),
        Q = avg(d, low) ?? avg(d, m[1]),
        far = (c, r) => (r ? Math.hypot(...c.map((x, k) => Math.cbrt(x) - Math.cbrt(r[k]))) : 9)
      for (let o = 0; o < N * N; o++) {
        if (Y[o] < 0.6 || lab[o] > 1 || lab[o] < 0) continue
        const k = px(d, o),
          a = far(k, T),
          b = far(k, Q)
        if (lab[o] === 0 && Y[o] < 0.92 && b < a * 0.8) {
          m[1][o] = Math.max(m[1][o], 1 - s[o])
          m[0][o] = 0
        } else if (/Female_Adult_14/.test(id) && lab[o] === 1 && a < b * 0.8) {
          m[0][o] = m[1][o]
          m[1][o] = 0
        }
      }
    }
    m.forEach(q => blur(q))
    tiles.body = m
    tiles.skin = [s, null, null]
    mean.top = avg(d, m[0])
    mean.bottom = avg(d, m[1])
    mean.shoes = avg(d, m[2])
    mean.skin = avg(d, s)
  }
  {
    const d = D.head,
      s = new Float32Array(N * N),
      g = new Float32Array(N * N),
      z = new Float32Array(N * N).fill(-1),
      face = [],
      E = dim.eye
    raster(d, (o, t, u, v, w, a, b, c) => {
      const eye = /Eye$|Tongue/.test(d.dom[a]),
        q = [0, 1, 2].map(k => d.W[a][k] * u + d.W[b][k] * v + d.W[c][k] * w - d.h[k])
      if (eye) {
        z[o] = -1
        return
      }
      if (
        RUBIO.test(id) &&
        ((d.U[a][1] > 0.62 && d.U[a][0] > 0.36 && /Head/.test(d.dom[a]) && q[1] > -0.02) ||
          q[1] > E[1] + 0.052 ||
          (q[2] < 0.012 && q[1] > E[1] - 0.085))
      ) {
        z[o] = 2
        return
      }
      z[o] = q[2] > E[2] - 0.035 && q[1] < E[1] + 0.013 && Math.abs(q[0]) < 0.06 ? 1 : q[1] < E[1] - 0.075 ? 0.5 : 0
      if (z[o] === 1 && q[1] < E[1] - 0.01 && Math.abs(q[0]) > 0.02) face.push(px(d, o))
    })
    const R = skinRef(face)
    for (let o = 0; o < N * N; o++)
      if (z[o] >= 0) {
        const c = px(d, o),
          k = near(c, R),
          mouth = Math.floor(o / N) > N * 0.62 && o % N < N * 0.36
        if (mouth) continue
        s[o] = z[o] === 2 ? 0 : z[o] === 1 ? 1 : k
        g[o] = z[o] === 2 ? 1 : z[o] === 1 ? 0 : 1 - k
      }
    blur(s, 2)
    blur(g, 2)
    for (let o = 0; o < N * N; o++) {
      s[o] = ss(0.25, 0.7, s[o])
      g[o] = ss(0.4, 0.75, g[o])
    }
    tiles.head = [s, g, null]
    mean.face = avg(d, s)
    mean.hair = avg(d, g)
  }
  if (D.opacity) {
    const d = D.opacity,
      g = new Float32Array(N * N)
    raster(d, (o, t, u, v, w, a) => {
      g[o] = /Eye/.test(d.dom[a]) ? 0 : 1
    })
    tiles.opacity = [null, g, null]
    mean.lock = avg(d, g)
  }
  const O = Buffer.alloc(N * N * 4 * 3)
  ;[tiles.body, tiles.skin, tiles.head, tiles.opacity].forEach((t, i) =>
    t?.forEach(
      (m, k) =>
        m &&
        m.forEach((v, o) => {
          O[(((i >> 1) * N + Math.floor(o / N)) * N * 2 + (i & 1) * N + (o % N)) * 3 + k] = Math.round(v * 255)
        }),
    ),
  )
  const info = await sharp(O, { raw: { width: N * 2, height: N * 2, channels: 3 } })
    .webp({ quality: 82, effort: 6 })
    .toFile(`${P}/mascaras/${id}.webp`)
  const R3 = o => (Array.isArray(o) ? o.map(v => +v.toFixed(4)) : +o.toFixed(4))
  OUT[id] = { ...mean, dim: Object.fromEntries(Object.entries(dim).map(([k, v]) => [k, R3(v)])) }
  console.log(id, info.size, JSON.stringify(OUT[id].dim), mean.hair ? '' : 'SIN PELO', mean.shoes ? '' : 'SIN ZAPATOS')
}
fs.writeFileSync(`${P}/mascaras/medidas.json`, JSON.stringify(OUT))
