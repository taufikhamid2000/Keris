// Jobs of the open map (jobs.ts), as [Malay, English]. The people and their errands are invented.
// job.<id>.ask, .yes, .wait, .goal.<step> (the HUD's line), .give.<step> (what is said when that step is done)
const JOB_TEXT: Record<string, [string, string]> = {
  "chat.opt.job": ["Tanya tentang kerja", "Ask about work"],
  "chat.opt.jobGive": ["Serahkan", "Hand it over"],
  "chat.opt.jobYes": ["Baik, saya buat", "I'll do it"],
  "chat.opt.jobNo": ["Bukan sekarang", "Not now"],
  "chat.job.no": ["Tidak mengapa, tuan. Kalau berubah hati, saya di sini.", "No matter. If you change your mind, I'm here."],
  "job.title": ["Kerja orang kota", "Townsfolk's jobs"],
  "job.none": ["Tiada kerja sekarang. Tanya para pekedai di Pasar waktu siang.", "No work in hand. Ask the traders at the Pasar by day."],
  "job.all": ["Semua kerja sudah selesai.", "Every job is done."],
  "job.pay": ["Upah: {n} pitis", "Pay: {n} pitis"],
  "chat.job.pay": ["Upahnya {n} pitis.", "There are {n} pitis in it."],
  "job.shut": ["Kedai sudah tutup. Datang semula waktu siang.", "The stalls are shut. Come back by day."],
  "job.toast.taken": ["Kerja diterima: {name}", "Job taken: {name}"],
  "job.toast.found": ["Tepak sirih dijumpai. Pulangkan kepada tuannya.", "You found the betel box. Take it back to its owner."],
  "job.toast.done": ["{name} selesai: +{n} pitis", "{name} done: +{n} pitis"],
  "map.kind.job": ["Kerja", "Job"],
  "map.layer.jobs": ["Kerja", "Jobs"],
  "map.job.offer": ["Pekedai di sini memerlukan bantuan", "A trader here needs help"],

  "job.bilah.name": ["Bilah untuk dua landasan", "Blades for two forges"],
  "job.bilah.ask": [
    "Bilah-bilah ini sudah siap, tetapi budak suruhan saya takut akan peronda Feringgi. Boleh tuan hantar kepada pandai besi di kota raja, kemudian yang di Upeh, seberang jambatan?",
    "These blades are finished, but my errand boy is afraid of the Portuguese patrols. Would you take them to the smith in the royal town, then the one in Upeh, across the bridge?",
  ],
  "job.bilah.yes": ["Terima kasih, tuan. Balut elok-elok, dan jauhi peronda. Pandai besi di Upeh akan membayar upahnya.", "Thank you. Keep them wrapped, and keep clear of the patrols. The smith in Upeh will pay you."],
  "job.bilah.wait": ["Bilah itu belum habis dihantar, tuan. Kota raja dahulu, kemudian Upeh.", "The blades aren't all delivered yet. The royal town first, then Upeh."],
  "job.bilah.goal.0": ["Hantar bilah kepada pandai besi di kota raja.", "Take the blades to the smith in the royal town."],
  "job.bilah.goal.1": ["Hantar baki bilah kepada pandai besi di Upeh, seberang jambatan.", "Take the rest of the blades to the smith in Upeh, across the bridge."],
  "job.bilah.give.0": ["Ah, dari landasan Pasar! Elok tempaannya. Yang selebihnya untuk Upeh, tuan.", "Ah, from the Pasar's forge! Fine work. The rest are for Upeh."],
  "job.bilah.give.1": ["Sampai juga akhirnya! Ini upah tuan. Tak ramai yang berani melintas jambatan sekarang.", "Here at last! Your pay. Not many dare cross the bridge these days."],

  "job.ikan.name": ["Ikan untuk jemuran", "Fish for the drying rack"],
  "job.ikan.ask": [
    "Jemuran saya kosong, tuan. Nelayan saya tak berani turun ke laut sejak kapal Feringgi datang. Boleh carikan tiga ekor ikan segar? Pancing sendiri, atau beli daripada nelayan lain.",
    "My drying rack is bare. My fisherman won't put to sea since the Portuguese ships came. Could you find me three fresh fish? Catch them, or buy them from another fisherman.",
  ],
  "job.ikan.yes": ["Syukurlah. Kalau tuan hendak memancing, kail ada saya jual di sini.", "Bless you. If you mean to fish for them, I sell hook and line here."],
  "job.ikan.wait": ["Tiga ekor ikan segar, tuan. Yang besar tak boleh, lambat keringnya.", "Three fresh fish, please. Not the big ones, they're too slow to dry."],
  "job.ikan.goal.0": ["Bawa 3 ekor ikan segar kepada penjual ikan kering di Pasar. Ada: {have}", "Bring 3 fresh fish to the dried-fish seller at the Pasar. You have: {have}"],
  "job.ikan.give.0": ["Segar lagi! Petang ini juga saya garamkan. Ambillah upahnya, tuan.", "Still fresh! I'll have them salted by this evening. Here's your pay."],

  "job.tepak.name": ["Tepak sirih yang tertinggal", "The betel box left behind"],
  "job.tepak.ask": [
    "Saya singgah minum di Perigi Raja di kaki Bukit Cina, dan tertinggal tepak sirih ibu saya di situ. Jauh jalannya, dan gerai ini tak boleh saya tinggalkan. Boleh tuan carikan?",
    "I stopped to drink at the Perigi Raja below Bukit Cina, and left my mother's betel box there. It's a long road, and I can't leave the stall. Would you look for it?",
  ],
  "job.tepak.yes": ["Terima kasih banyak, tuan. Tepak tembaga, di tepi perigi itu.", "Thank you so much. It's a brass box, beside the well."],
  "job.tepak.wait": ["Sudah jumpa tepak ibu saya, tuan? Di tepi Perigi Raja, di kaki Bukit Cina.", "Have you found my mother's box? Beside the Perigi Raja, below Bukit Cina."],
  "job.tepak.goal.0": ["Cari tepak sirih di tepi Perigi Raja, di kaki Bukit Cina.", "Look for the betel box beside the Perigi Raja, below Bukit Cina."],
  "job.tepak.goal.1": ["Pulangkan tepak itu kepada penjual sirih di Pasar.", "Take the box back to the betel seller at the Pasar."],
  "job.tepak.give.1": ["Inilah dia! Tepak ini daripada nenek saya kepada ibu saya. Budi tuan takkan saya lupa.", "This is it! My grandmother gave it to my mother. I won't forget your kindness."],
};

export const ms: Record<string, string> = {};
export const en: Record<string, string> = {};
for (const [k, [m, e]] of Object.entries(JOB_TEXT)) {
  ms[k] = m;
  en[k] = e;
}
