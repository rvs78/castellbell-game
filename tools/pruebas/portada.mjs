import { comprueba } from './lib.mjs'
export default async (p, shot) => {
  const { ok, fin } = comprueba()
  const w = ms => p.waitForTimeout(ms),
    bad = []
  p.on('response', r => r.status() >= 400 && bad.push(r.status() + ' ' + r.url()))
  await p.waitForSelector('[data-k=new]')
  await shot('portada')
  await p.evaluate(() => document.querySelector('[data-k=new]').click())
  await w(5000)
  await p.evaluate(() => document.querySelector('#maker [data-p="1"]').click())
  await w(3000)
  await shot('creador')
  await p.evaluate(() => document.querySelector('#maker .big').click())
  await w(6000)
  await shot('calle')
  ok('sin errores http', !bad.length, bad.slice(0, 5).join(' '))
  ok('sale a la calle', await p.evaluate(() => !document.querySelector('#hud').hidden && !document.querySelector('#maker')?.offsetParent))
  fin()
}
