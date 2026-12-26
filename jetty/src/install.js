import { say } from './words.js'
const $ = (i) => document.getElementById(i), KEY = 'keris-offline'
const apple = /iPhone|iPad|iPod/.test(navigator.userAgent) || ('standalone' in navigator && navigator.maxTouchPoints > 1)
export const installed = () => navigator.standalone === true || (!document.fullscreenElement && matchMedia('(display-mode: fullscreen), (display-mode: standalone), (display-mode: minimal-ui)').matches)

export function offerInstall() {
  const buttons = [$('get'), $('add')]
  let ask = null
  const show = (to) => {
    ask = to
    for (const b of buttons) b.hidden = !ask
  }
  addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault()
    show(e)
  })
  addEventListener('appinstalled', () => show(null))
  for (const b of buttons) b.onclick = () => {
    b.blur()
    ask?.prompt().catch(() => {})
    show(null)
  }
  $('get').title = say('Install the game')
  $('share').hidden = !apple || installed()
}

function sign() {
  try {
    if (localStorage.getItem(KEY)) return
    localStorage.setItem(KEY, '1')
  } catch {
    return
  }
  $('saved').classList.add('on')
  setTimeout(() => $('saved').classList.remove('on'), 6000)
}

export async function saveOffline() {
  const sw = navigator.serviceWorker
  if (!sw) return
  const tell = () => sw.controller?.postMessage(document.querySelector('meta[name=build]').content)
  sw.addEventListener('message', (e) => e.data === 'saved' && sign())
  sw.addEventListener('controllerchange', tell)
  try {
    if (installed()) navigator.storage?.persist?.()
    const r = await sw.register('sw.js', { updateViaCache: 'none' })
    tell()
    await r.update()
  } catch {
  }
}
