import { packager } from '@electron/packager'
import { cp, mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
const here = import.meta.dirname, dist = join(here, '..', 'dist'), dir = await mkdtemp(join(tmpdir(), 'keris-')), to = process.argv.slice(2)
for (const f of ['main.cjs', 'preload.cjs', 'package.json']) await cp(join(here, f), join(dir, f))
await cp(dist, join(dir, 'game'), { recursive: true, filter: (f) => f !== join(dist, 'market') && !f.endsWith('sw.js') })
const made = await packager({ dir, out: join(here, 'out'), overwrite: true, platform: to.length ? to : ['win32'], arch: 'x64', electronVersion: '45.8.3', asar: false, prune: false, name: 'Keris', appCopyright: 'Keris', win32metadata: { FileDescription: 'Keris', ProductName: 'Keris' } })
await rm(dir, { recursive: true, force: true })
console.log(made.join('\n'))
