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
  'Salleh, deckhand': 'Salleh, kelasi',
  'Mind the ropes, they trip everyone once.': 'Jaga-jaga tali itu, semua orang pernah tersadung.',
  'We scrub this deck at dawn and it’s dirty by noon.': 'Kami gosok geladak ini waktu subuh, tengah hari sudah kotor.',
  'The ladder over the side goes down to the water. Handy if you fall in.': 'Tangga di sisi kapal turun sampai ke air. Berguna kalau anda terjatuh.',
  'Nakhoda Idris, master of the ship': 'Nakhoda Idris, ketua kapal',
  'Welcome aboard. Touch nothing that is tied down.': 'Selamat datang ke kapal. Jangan usik apa-apa yang berikat.',
  'We wait for the wind to turn. It never asks if we are ready.': 'Kami menunggu angin bertukar. Ia tidak pernah bertanya sama ada kami bersedia.',
  'Gujarat cloth in, Maluku cloves out. That is our whole life.': 'Kain Gujarat masuk, cengkih Maluku keluar. Itulah hidup kami.',
  'Tok Man, helmsman': 'Tok Man, jurumudi',
  'From here I can feel every plank of her.': 'Dari sini saya dapat rasa setiap papan kapal ini.',
  'Steer by the stars, and by your stomach.': 'Kemudi ikut bintang, dan ikut perut.',
  'Jamal, lookout': 'Jamal, peninjau',
  'I saw you on the jetty long before you saw me.': 'Saya nampak anda di jeti lama sebelum anda nampak saya.',
  'In this mist you hear a ship before you see it.': 'Dalam kabus begini, kapal didengar dahulu sebelum dilihat.',
  'Oi, someone’s coming aboard!': 'Oi, ada orang naik kapal!',
  'Come up, come up! Watch your step!': 'Naik, naik! Jaga langkah!',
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
