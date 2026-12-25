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
  'My red kite’s stuck on the high roof. Can you jump across from the low one?': 'Layang-layang merah saya tersangkut di atas bumbung tinggi itu. Boleh lompat ke sana dari bumbung yang rendah?',
  'You found Budin’s kite. Take it to him just past the sheds.': 'Anda jumpa layang-layang Budin. Pulangkan kepadanya di hujung bangsal.',
  'You got it back! Look, it’s flying higher than the lamps!': 'Dapat juga! Tengok, dah terbang lebih tinggi daripada tanglung!',
  'Hoi! Get down from there!': 'Hoi! Turun dari situ!',
  'Careful, that thatch is slippery!': 'Hati-hati, atap itu licin!',
  'Look, he’s on the roof!': 'Tengok, dia di atas bumbung!',
  'Mind you don’t fall!': 'Jaga-jaga, nanti jatuh!',
  'Row the sampan': 'Kayuh sampan',
  'Row': 'Kayuh',
  'Get out of the sampan': 'Keluar dari sampan',
  'Get out': 'Keluar',
  'W S row · A D turn · Shift harder': 'W S kayuh · A D belok · Shift laju',
  'Mouse': 'Tetikus',
  'look: drag, or click once to lock': 'pandang: seret, atau klik sekali untuk kunci',
  'free the mouse': 'lepaskan tetikus',
  'hide this': 'sorok ini',
  'sound on or off': 'hidupkan atau matikan bunyi',
  'Controller: left stick walks, right stick looks, R2 runs, A talks or jumps, B drops': 'Alat kawalan: kayu kiri jalan, kayu kanan pandang, R2 lari, A bercakap atau lompat, B turun',
  'Running on the slower graphics chip, so the picture is softer': 'Berjalan dengan cip grafik yang lebih perlahan, jadi gambar kurang tajam',
  'Older game: the market': 'Permainan lama: pasar',
  'Play on this phone': 'Main di telefon ini',
  'Breath': 'Nafas',
  'Dive': 'Selam',
  'Surface': 'Timbul',
  'Swim up': 'Timbul ke permukaan',
  'Climb': 'Panjat',
  'Climb out': 'Panjat keluar dari air',
  'C dives, Space comes up or climbs out, Shift swims faster': 'C untuk menyelam, Bar ruang untuk timbul atau panjat keluar, Shift untuk renang laju',
  'B dives, A comes up or climbs out': 'B untuk menyelam, A untuk timbul atau panjat keluar',
  'Jump': 'Lompat',
  'Drop': 'Turun',
  'Talk': 'Cakap',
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
