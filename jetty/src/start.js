import { translate, say } from './words.js'
const $ = (i) => document.getElementById(i), query = new URLSearchParams(location.search)
const phone = !matchMedia('(any-pointer: fine)').matches && navigator.maxTouchPoints > 0 && !query.has('try')
translate(document.body)
if (phone) {
  $('load').hidden = true
  $('phone').hidden = false
} else {
  try {
    await import('./main.js')
  } catch (e) {
    console.error(e)
    $('load').hidden = false
    $('load').textContent = say('This browser can’t show the jetty. Try Chrome or Edge on a computer.')
  }
}
