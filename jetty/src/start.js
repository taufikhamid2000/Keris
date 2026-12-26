import { translate, say } from './words.js'
import { offerInstall, installed, saveOffline } from './install.js'
const $ = (i) => document.getElementById(i), query = new URLSearchParams(location.search)
const phone = !matchMedia('(any-pointer: fine)').matches && navigator.maxTouchPoints > 0 && !query.has('try') && !installed()
translate(document.body)
offerInstall()
if (phone) {
  $('load').hidden = true
  $('phone').hidden = false
} else {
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
