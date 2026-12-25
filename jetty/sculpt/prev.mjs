import { writeFileSync } from 'node:fs'
import { nets } from './field.mjs'
const m = await import('./' + process.argv[2] + '.mjs'), t = Date.now()
const k = +(process.argv[4] ?? 1.4)
const { pos, idx } = nets(m.flesh.d, m.size.lo, m.size.hi, m.size.step * k)
const nor = []
for (let i = 0; i < pos.length; i += 3) nor.push(...m.flesh.grad(pos[i], pos[i + 1], pos[i + 2]))
console.log(pos.length / 3, idx.length / 3, Date.now() - t)
writeFileSync(process.argv[3], JSON.stringify({ pos, idx, nor }, (k, v) => typeof v === 'number' ? +v.toFixed(4) : v))
