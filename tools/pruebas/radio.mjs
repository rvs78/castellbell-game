// Cada canción de playlist.json se reproduce de verdad en la radio del coche.
import { start } from './lib.mjs'
export default async p => {
  await start(p)
  await p.evaluate(() => {
    at('lacova', 6)
    game.enterCar(game.mine)
  })
  const n = await p.evaluate(() => game.audio.stations.map(s => s.tracks.length))
  console.log('canciones por emisora', JSON.stringify(n))
  for (let i = 0; i < n.length; i++)
    for (let j = 0; j < n[i]; j++) {
      await p.evaluate(
        ([i, j]) => {
          const a = game.audio,
            s = a.stations[i],
            l = s.tracks
          s.tracks = [l[j]]
          game.sintoniza(i)
          s.tracks = l
        },
        [i, j],
      )
      const ok = await p
        .waitForFunction(() => game.audio.el?.currentTime > 0.3, null, { timeout: 8000 })
        .then(
          () => true,
          () => false,
        )
      console.log(ok ? 'suena' : 'NO SUENA', await p.evaluate(() => document.querySelector('#rDial').textContent))
      if (!ok) throw new Error('canción sin sonido')
    }
}
