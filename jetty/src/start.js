import { translate, say } from './words.js'
import { landscape, onTap, widen } from './wide.js'
import { offerInstall, installed, saveOffline } from './install.js'
const $ = (i) => document.getElementById(i), query = new URLSearchParams(location.search)
const phone = !matchMedia('(any-pointer: fine)').matches && navigator.maxTouchPoints > 0 && !query.has('try') && !installed()
translate(document.body)
offerInstall()
async function play() {
  if (!query.has('test')) landscape()
  const testing = query.has('test') || query.has('still')
  try {
    await import('./main.js')
    if (query.has('saved')) history.replaceState(null, '', '?try')
    if (!testing) saveOffline()
  } catch (e) {
    console.error(e)
    if (navigator.serviceWorker?.controller && !testing && !query.has('saved')) location.replace('?try&saved')
    else {
      $('load').hidden = false
      $('load').textContent = say('This browser can’t show the jetty. Try Chrome or Edge on a computer.')
    }
  }
}
if (phone) {
  $('load').hidden = true
  $('phone').hidden = false
  $('play').onclick = (e) => {
    e.preventDefault()
    widen().then((ok) => ok || onTap())
    history.replaceState(null, '', '?try')
    query.set('try', '')
    $('phone').hidden = true
    document.body.dataset.tapped = 1
    $('load').hidden = false
    play()
  }
} else {
  onTap()
  play()
}
