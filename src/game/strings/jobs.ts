// Jobs of the open map (jobs.ts), as [Malay, English]. The people and their errands are invented.
// job.toast.found.<id>: a thing found; job.<id>.ask, .yes, .wait, .goal.<step> (the HUD's line), .give.<step> (what is said when that step is done)
const JOB_TEXT: Record<string, [string, string]> = {
  "chat.opt.job": ["Kerja apa yang perlu dibuat?", "What work needs doing?"],
  "chat.opt.jobGive": ["Ini barangnya.", "Here it is."],
  "chat.opt.jobYes": ["Baik, saya buat", "I'll do it"],
  "chat.opt.jobNo": ["Bukan sekarang", "Not now"],
  "chat.job.no": ["Tidak mengapa, tuan. Kalau berubah hati, saya di sini.", "No matter. If you change your mind, I'm here."],
  "job.title": ["Kerja orang kota", "Townsfolk's jobs"],
  "job.none": ["Tiada kerja sekarang. Tanya para penjaja di Pasar waktu siang.", "No work in hand. Ask the traders at the Pasar by day."],
  "job.all": ["Semua kerja sudah selesai.", "Every job is done."],
  "job.pay": ["Upah: {n} pitis", "Pay: {n} pitis"],
  "chat.job.pay": ["Upahnya {n} pitis.", "There are {n} pitis in it."],
  "job.shut": ["Semua orang sudah tidur atau pulang. Datang semula waktu siang.", "Everyone has gone home or to bed. Come back by day."],
  "job.toast.taken": ["Kerja diterima: {name}", "Job taken: {name}"],
  "job.toast.found.tepak": ["Tepak sirih dijumpai. Pulangkan kepada tuannya.", "You found the betel box. Take it back to its owner."],
  "job.toast.done": ["{name} selesai: +{n} pitis", "{name} done: +{n} pitis"],
  "map.kind.job": ["Kerja", "Job"],
  "map.layer.jobs": ["Kerja", "Jobs"],
  "map.job.offer": ["Seseorang di sini memerlukan bantuan", "Someone here needs help"],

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

  "job.budin.name": ["Budak suruhan yang takut", "The frightened errand boy"],
  "job.budin.ask": [
    "Budin dikejar peronda dekat jambatan. Sejak itu dia tak mahu keluar dari rumah, dan beras kami pun sudah habis. Boleh tuan bawakan dua cupak beras kepadanya? Dia akan dengar cakap tuan.",
    "A patrol chased Budin by the bridge. He won't leave my house since, and we're out of rice. Would you take him two measures of it? He'd listen to you.",
  ],
  "job.budin.yes": ["Rumah saya dekat sahaja dengan landasan ini. Beras ada dijual di Pasar.", "My house is just by the forge. They sell rice at the Pasar."],
  "job.budin.wait": ["Budin masih di rumah, tuan. Bawakan dia dua cupak beras.", "Budin is still at the house. Take him two measures of rice."],
  "job.budin.goal.0": ["Bawa 2 cupak beras kepada Budin di rumah Pak Awang. Ada: {have}", "Bring 2 measures of rice to Budin at Pak Awang's house. You have: {have}"],
  "job.budin.goal.1": ["Beritahu Pak Awang bahawa Budin akan kembali bekerja.", "Tell Pak Awang that Budin is coming back to work."],
  "job.budin.give.0": ["Untuk saya? Pak Awang tak marah? Kalau tuan pun lalu jambatan itu, esok saya pergi kerja. Beritahu dia, ya?", "For me? Pak Awang isn't angry? If you can cross that bridge, I'll go to work tomorrow. Will you tell him?"],
  "job.budin.give.1": ["Budak itu berani rupanya. Terima kasih, tuan. Biar dia jaga meja jualan dahulu, jauh dari jalan.", "He's a brave one after all. Thank you. I'll have him mind the bench to start with, away from the road."],

  "job.jusuh.name": ["Nelayan yang tidak ke laut", "The fisherman ashore"],
  "job.jusuh.ask": [
    "Suami saya lari daripada perahu kapal Feringgi, dan sejak itu dia duduk sahaja di pintu. Dengan saya dia diam. Boleh tuan tanya apa yang tak kena?",
    "My husband fled from the Portuguese ships' boats, and since then he only sits in the doorway. He won't speak of it to me. Would you ask him what's wrong?",
  ],
  "job.jusuh.yes": ["Rumah kami di hilir Pasar, dekat sungai. Jangan kata saya yang suruh.", "Our house is past the Pasar, near the river. Don't say I sent you."],
  "job.jusuh.wait": ["Sudah jumpa Jusuh, tuan? Dia di rumah, dekat sungai.", "Have you seen Jusuh? He's at home, near the river."],
  "job.jusuh.goal.0": ["Tanya Jusuh di rumahnya, dekat sungai.", "Speak to Jusuh at his house, near the river."],
  "job.jusuh.goal.1": ["Cari kotak kail Jusuh di tebing sungai.", "Look for Jusuh's tackle box on the river bank."],
  "job.jusuh.goal.2": ["Pulangkan kotak kail itu kepada Jusuh.", "Take the tackle box back to Jusuh."],
  "job.jusuh.give.0": ["Dara yang suruh, kan? ...Saya lari, tuan. Kotak kail bapa saya tercicir di tebing sungai, dan saya malu hendak kembali mencarinya.", "Dara sent you, didn't she? ...I ran. I dropped my father's tackle box on the river bank, and I'm ashamed to go back for it."],
  "job.jusuh.give.2": ["Kail bapa saya... semuanya masih ada. Esok sebelum subuh saya turun. Ambillah ini, dan jangan beritahu Dara saya menangis.", "My father's hooks... all still here. Tomorrow I go out before dawn. Take this, and don't tell Dara I wept."],
  "job.toast.found.jusuh": ["Kotak kail dijumpai. Pulangkan kepada Jusuh.", "You found the tackle box. Take it back to Jusuh."],

  "job.suri.name": ["Batuk Mak Suri", "Mak Suri's cough"],
  "job.suri.ask": [
    "Batuk ibu saya tak sembuh-sembuh. Penjual rempah di hujung Pasar berjanji memberi halia dan cengkih, tetapi saya tak boleh tinggalkan gerai. Boleh tuan ambil dan hantarkan kepada ibu?",
    "Mother's cough won't mend. The spice seller across the Pasar promised me ginger and cloves, but I can't leave the stall. Would you fetch them and take them to her?",
  ],
  "job.suri.yes": ["Terima kasih, tuan. Katakan Melur yang minta. Rumah kami di belakang Pasar.", "Thank you. Say Melur asked. Our house is just behind the Pasar."],
  "job.suri.wait": ["Ibu sudah minum air halianya, tuan?", "Has Mother had her ginger water yet?"],
  "job.suri.goal.0": ["Ambil halia dan cengkih daripada penjual rempah di Pasar.", "Fetch ginger and cloves from the spice seller at the Pasar."],
  "job.suri.goal.1": ["Hantar halia dan cengkih kepada Mak Suri di rumahnya.", "Take the ginger and cloves to Mak Suri at her house."],
  "job.suri.give.0": ["Untuk ibu Melur? Ambillah, tak payah bayar. Dia orang pertama yang senyum kepada saya di kota ini.", "For Melur's mother? Take them, no charge. She was the first in this town to smile at me."],
  "job.suri.give.1": ["Wanginya... Duduklah sekejap, nak. Esok saya mahu duduk di gerai. Lipatan Melur itu mesti ada yang menegur.", "How good it smells... Sit a while, child. Tomorrow I want to be at the stall. Someone must see to Melur's folding."],

  "job.kenduri.name": ["Kenduri di rumah Pak Awang", "A meal at Pak Awang's"],
  "job.kenduri.ask": [
    "Budin bekerja, Jusuh ke laut, Mak Suri sihat. Dalam masa begini, itu patut disyukuri. Saya mahu buat kenduri kecil di rumah. Boleh tuan jemput Mak Dara dan Melur?",
    "Budin works, Jusuh is at sea, Mak Suri is well. In times like these, that calls for thanks. I want to give a small meal at my house. Would you ask Mak Dara and Melur?",
  ],
  "job.kenduri.yes": ["Suruh mereka bawa Jusuh dan Mak Suri sekali. Nasi ada, ikan harap-harap ada.", "Have them bring Jusuh and Mak Suri. There's rice, and fish, I hope."],
  "job.kenduri.wait": ["Sudah dijemput semuanya, tuan?", "Have you asked them all?"],
  "job.kenduri.goal.0": ["Jemput Mak Dara ke kenduri.", "Ask Mak Dara to the meal."],
  "job.kenduri.goal.1": ["Jemput Melur ke kenduri.", "Ask Melur to the meal."],
  "job.kenduri.goal.2": ["Beritahu Pak Awang bahawa semuanya akan datang.", "Tell Pak Awang they are all coming."],
  "job.kenduri.give.0": ["Kenduri? Tentu kami datang! Biar Jusuh bawa tangkapannya yang paling besar.", "A meal? Of course we'll come! Jusuh shall bring the biggest of his catch."],
  "job.kenduri.give.1": ["Ibu tentu suka! Saya bawa sirih untuk semua.", "Mother will love it! I'll bring betel for everyone."],
  "job.kenduri.give.2": ["Semuanya? Alhamdulillah. Mulai hari ini kami makan bersama setiap petang, dan tempat tuan sentiasa ada.", "All of them? Praise God. From today we eat together every evening, and there's always a place for you."],
};

export const ms: Record<string, string> = {};
export const en: Record<string, string> = {};
for (const [k, [m, e]] of Object.entries(JOB_TEXT)) {
  ms[k] = m;
  en[k] = e;
}
