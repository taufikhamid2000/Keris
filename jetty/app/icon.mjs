import { writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
const { chromium } = createRequire(import.meta.url)('playwright'), OUT = new URL('./icons/', import.meta.url)
const TOP = 62, BASE = 318, side = (sign) => {
  const p = []
  for (let i = 0; i <= 120; i++) {
    const t = i / 120, y = TOP + (BASE - TOP) * t, sway = 17 * Math.sin(t * Math.PI * 5) * Math.min(1, t * 3) * (1 - t * 0.45), half = 3 + 33 * t ** 0.62
    p.push(`${(256 + sway + sign * half).toFixed(1)} ${y.toFixed(1)}`)
  }
  return p
}
const left = side(-1), right = side(1), middle = left.map((p, i) => p.split(' ').map((n, k) => ((+n + +right[i].split(' ')[k]) / 2).toFixed(1)).join(' '))
const blade = `M${left.join('L')}L${[...right].reverse().join('L')}Z`, lit = `M${left.join('L')}L${[...middle].reverse().join('L')}Z`
const keris = `<g transform="rotate(38 256 256) translate(0 6)">
<path d="${blade}" fill="#5d6f78"/><path d="${lit}" fill="#f7f1e2"/>
<path d="M168 308Q210 322 256 312Q304 302 350 310Q340 346 288 348H224Q184 346 168 308Z" fill="#ffc862"/>
<path d="M234 346h44v17h-44z" fill="#c4772a"/>
<path d="M235 363h42q2 26 12 44q12 26 -8 42q-22 16 -44 2q-16 -12 -10 -32q8 -26 8 -56z" fill="#7a3416"/>
<path d="M243 366h12q0 30 -9 56q-4 14 2 22q-14 -8 -10 -26q6 -24 5 -52z" fill="#c8693a"/>
</g>`
const art = (scale, corner) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><defs>
<linearGradient id="sky" x2="0" y2="1"><stop stop-color="#0d1a20"/><stop offset=".62" stop-color="#24424a"/><stop offset="1" stop-color="#0c1519"/></linearGradient>
<radialGradient id="sun" cx=".5" cy=".4" r=".62"><stop stop-color="#f3903c"/><stop offset="1" stop-color="#b3401f"/></radialGradient></defs>
<rect width="512" height="512" rx="${corner}" fill="url(#sky)"/>
<g transform="translate(256 256) scale(${scale}) translate(-256 -256)"><circle cx="256" cy="256" r="158" fill="url(#sun)"/>${keris}</g></svg>`
await writeFile(new URL('icon.svg', OUT), art(1.3, 112) + '\n')
const browser = await chromium.launch(), page = await browser.newPage()
for (const [name, size, scale, corner] of [['icon-192', 192, 1.3, 112], ['icon-512', 512, 1.3, 112], ['icon-180', 180, 1.2, 0], ['icon-mask-192', 192, 1.04, 0], ['icon-mask-512', 512, 1.04, 0]]) {
  await page.setViewportSize({ width: size, height: size })
  await page.setContent(`<style>body{margin:0}svg{display:block}</style>${art(scale, corner)}`)
  await page.screenshot({ path: new URL(name + '.png', OUT).pathname, omitBackground: true })
}
await browser.close()
