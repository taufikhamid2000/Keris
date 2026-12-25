export const MS = {
  'Loading the jetty': 'Memuatkan jeti',
  'Getting the graphics ready': 'Menyediakan grafik',
  'walk': 'jalan',
  'run': 'lari',
  'Space': 'Bar ruang',
  'jump or climb': 'lompat atau panjat',
  'let go or drop': 'lepaskan pegangan atau turun',
  'talk': 'bercakap',
  'Talk to': 'Bercakap dengan',
  'Mouse': 'Tetikus',
  'look: drag, or click once to lock': 'pandang: seret, atau klik sekali untuk kunci',
  'free the mouse': 'lepaskan tetikus',
  'hide this': 'sorok ini',
  'Controller: left stick walks, right stick looks, R2 runs, A talks or jumps, B drops': 'Alat kawalan: kayu kiri jalan, kayu kanan pandang, R2 lari, A bercakap atau lompat, B turun',
  'Running on the slower graphics chip, so the picture is softer': 'Berjalan dengan cip grafik yang lebih perlahan, jadi gambar kurang tajam',
  'Older game: the market': 'Permainan lama: pasar',
  'Open this on a computer or a Steam Deck': 'Buka di komputer atau Steam Deck',
  'It needs a keyboard or a controller, and a stronger graphics chip than most phones have.': 'Ia perlukan papan kekunci atau alat kawalan, dan cip grafik yang lebih kuat daripada kebanyakan telefon.',
  'On a phone, play the older market game': 'Di telefon, main permainan pasar yang lama',
  'Try the jetty here anyway': 'Cuba juga jeti di sini',
  'This browser can’t show the jetty. Try Chrome or Edge on a computer.': 'Pelayar ini tidak dapat memaparkan jeti. Cuba Chrome atau Edge di komputer.'
}
const pick = () => {
  try { const l = localStorage.getItem('keris-lang'); if (l === 'ms' || l === 'en') return l } catch {}
  return String(navigator.language ?? '').toLowerCase().startsWith('ms') ? 'ms' : 'en'
}
export const lang = pick()
export const say = (s) => lang === 'ms' ? MS[s] ?? s : s
export function translate(root) {
  document.documentElement.lang = lang
  for (const e of root.querySelectorAll('[data-say]')) e.textContent = say(e.textContent.trim())
}
