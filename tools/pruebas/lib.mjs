export const start = async p => {
  await p.waitForSelector('[data-k=new]')
  await p.evaluate(() => {
    game.setQuality(0)
    document.querySelector('[data-k=new]').click()
  })
  await p.waitForSelector('.panel > .big')
  await p.waitForTimeout(600)
  await p.evaluate(() => document.querySelector('.panel > .big').click())
  // los vecinos llegan en segundo plano: la calle los espera
  await p.waitForFunction(() => game.state && game.mode === 'walk', null, { timeout: 60000 })
  await p.waitForTimeout(1200)
  await p.evaluate(() => {
    const Q0 = location.search.includes('calidad=0') ? 0 : 1
    game.state.d.quality = Q0
    game.setQuality(Q0)
    window.tp = (x, z, yaw = 0, pitch = 0.2) => {
      if (game.car) game.exitCar(true)
      const q = game.free(x, z)
      game.x = q[0]
      game.z = q[1]
      game.y = game.map.ground(q[0], q[1], 1e4)
      game.vy = 0
      game.yaw = game.camYaw = yaw
      game.camPitch = pitch
      for (let i = 0; i < 40; i++) {
        game.terrain.update(game.x, game.z, 1)
        game.forest.update(game.x, game.z, 1)
      }
    }
    window.at = (id, d = 9, u = 0, pitch = 0.2) => {
      const p = game.map.place(id)
      tp(p.x + p.nx * d + p.nz * u, p.z + p.nz * d - p.nx * u, Math.atan2(-p.nx * d - p.nz * u, -p.nz * d + p.nx * u), pitch)
    }
    window.act = () => game.act.fire()
    window.label = () => (document.querySelector('#act').hidden ? null : document.querySelector('#act').textContent)
    window.info = () => {
      const c = {}
      game.scene.traverseVisible(o => {
        if (o.isMesh) {
          const g = o.geometry,
            n = ((g.index ? g.index.count : g.attributes.position.count) / 3) * (o.isInstancedMesh ? o.count : 1)
          const k = (o.isInstancedMesh ? 'I' : o.isSkinnedMesh ? 'S' : 'M') + o.parent?.children.length
          c[k] ??= [0, 0]
          c[k][0]++
          c[k][1] += Math.round(n)
        }
      })
      return JSON.stringify(c)
    }
  })
}
export const go = async (p, f, a) => {
  await p.evaluate(f, a)
  await p.waitForTimeout(1300)
}
/** Deja de dibujar entre capturas: la máquina de pruebas va mucho más rápida. Devuelve la función de captura. */
export const ligero = async (p, foto) => {
  await p.evaluate(() => {
    game.r0 = game.post.render
    game.post.render = () => {}
  })
  return async n => {
    await p.evaluate(() => {
      game.post.render = game.r0
    })
    await p.waitForTimeout(160)
    await foto(n)
    await p.evaluate(() => {
      game.post.render = () => {}
    })
  }
}
/** Anota comprobaciones: `ok` escribe el resultado y `fin`, al acabar la prueba, falla si alguna no se cumple. */
export const comprueba = () => {
  const mal = []
  return {
    ok: (nombre, v, dato = '') => {
      console.log(nombre, !!v, dato)
      if (!v) mal.push(`${nombre} ${dato}`.trim())
    },
    fin: () => {
      if (mal.length) throw new Error(mal.join(' | '))
    },
  }
}
