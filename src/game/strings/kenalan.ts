// The named people of the town (kenalan.ts), as [Malay, English]. They are invented.
// kenalan.<id>.name; .about: asked for news; .hello.<n>: their greeting once n of the jobs of their story are done
const TEXT: Record<string, [string, string]> = {
  "kenalan.awang.name": ["Pak Awang, pandai besi", "Pak Awang, the smith"],
  "kenalan.awang.about": ["Budin itu anak yatim, tuan. Dia tidur di rumah saya dan makan apa yang saya makan.", "Budin's an orphan. He sleeps under my roof and eats what I eat."],
  "kenalan.awang.hello.0": ["Mari, tuan. Maaf, tangan saya hitam dek arang. Budak suruhan saya tak datang hari ini.", "Come in. Forgive my hands, they're black with charcoal. My errand boy hasn't come today."],
  "kenalan.awang.hello.1": ["Ah, Jebat, yang hantar bilah ke Upeh! Duduk dulu. Saya risau akan si Budin.", "Ah, Jebat, who took the blades to Upeh! Sit a moment. I'm worried about Budin."],
  "kenalan.awang.hello.2": ["Lihat, Jebat, Budin sudah kembali bekerja! Landasan ini berbunyi lebih merdu sekarang.", "Look, Jebat, Budin's back at work! The anvil rings sweeter for it."],
  "kenalan.awang.hello.3": ["Kamu sudah seperti keluarga, Jebat. Petang nanti singgahlah makan di rumah.", "You're family now, Jebat. Come and eat with us this evening."],

  "kenalan.budin.name": ["Budin, budak suruhan", "Budin, the errand boy"],
  "kenalan.budin.about": ["Pak Awang kata, kalau saya rajin, tahun depan saya boleh pegang tukul.", "Pak Awang says if I work hard, next year I can hold the hammer."],
  "kenalan.budin.hello.0": ["Tuan bukan orang Feringgi, kan? Mereka kejar saya dekat jambatan...", "You're not with the Portuguese, are you? They chased me by the bridge..."],
  "kenalan.budin.hello.1": ["Abang Jebat! Saya dah tak takut. Sikit saja.", "Brother Jebat! I'm not afraid any more. Only a little."],
  "kenalan.budin.hello.2": ["Abang Jebat! Petang ini ada ikan bakar Mak Dara!", "Brother Jebat! There's Mak Dara's grilled fish this evening!"],

  "kenalan.dara.name": ["Mak Dara, penjual ikan kering", "Mak Dara, the dried-fish seller"],
  "kenalan.dara.about": ["Suami saya Jusuh nelayan, tuan. Dahulu sebelum subuh dia sudah di laut.", "My husband Jusuh is a fisherman. He used to be at sea before dawn."],
  "kenalan.dara.hello.0": ["Ikan kering, tuan? Tinggal ini sahaja. Tiada siapa turun ke laut sekarang.", "Dried fish? This is all that's left. Nobody puts to sea now."],
  "kenalan.dara.hello.1": ["Tuan yang baik hati! Jemuran saya penuh, tetapi hati saya tidak senang. Jusuh termenung sahaja di rumah.", "My kind friend! My rack is full, but my heart isn't easy. Jusuh only sits at home and broods."],
  "kenalan.dara.hello.2": ["Dengar, Jebat? Jusuh sudah pandai berjenaka semula. Terima kasih.", "Hear that, Jebat? Jusuh is making jokes again. Thank you."],
  "kenalan.dara.hello.3": ["Jangan lupa petang ini, tuan. Saya simpankan ikan yang paling besar.", "Don't forget this evening. I'm keeping the biggest fish for you."],

  "kenalan.jusuh.name": ["Jusuh, nelayan", "Jusuh, the fisherman"],
  "kenalan.jusuh.about": ["Laut tak pernah berdusta, tuan. Manusia sahaja yang begitu.", "The sea never lies. Only people do that."],
  "kenalan.jusuh.hello.0": ["Duduklah kalau mahu. Saya tiada apa-apa untuk dijual.", "Sit if you like. I've nothing to sell."],
  "kenalan.jusuh.hello.1": ["Jebat! Pagi tadi kail saya mengena sebelum matahari naik.", "Jebat! I had a bite this morning before the sun was up."],
  "kenalan.jusuh.hello.2": ["Kapal-kapal itu masih di laut, tuan. Tetapi kami masih di sini juga.", "Those ships are still out there. But so are we."],

  "kenalan.melur.name": ["Melur, penjual sirih", "Melur, the betel seller"],
  "kenalan.melur.about": ["Ibu saya yang mengajar saya melipat sirih. Lipatannya kemas sekali, saya belum dapat menirunya.", "My mother taught me to fold the leaf. Hers are so neat, I still can't match them."],
  "kenalan.melur.hello.0": ["Sirih, tuan? Pinangnya baru dikupas pagi ini.", "Betel? The areca was peeled this morning."],
  "kenalan.melur.hello.1": ["Tuan! Ibu saya peluk tepak itu sampai tertidur. Tetapi batuknya makin teruk.", "It's you! Mother fell asleep holding that box. But her cough is worse."],
  "kenalan.melur.hello.2": ["Lihat siapa yang duduk di sebelah saya, Jebat! Dia tak berhenti menegur lipatan saya.", "Look who's sitting beside me, Jebat! She won't stop finding fault with my folding."],
  "kenalan.melur.hello.3": ["Tuan datang petang ini? Ibu mahu tuan duduk dekat dengannya.", "Are you coming this evening? Mother wants you to sit by her."],

  "kenalan.suri.name": ["Mak Suri", "Mak Suri"],
  "kenalan.suri.about": ["Sudah banyak raja dan kapal saya lihat datang, nak. Kota ini tetap berniaga esok harinya.", "I've seen many kings and many ships come, child. The town still traded the next morning."],
  "kenalan.suri.hello.0": ["Masuklah, nak... maafkan batuk saya ini.", "Come in, child... forgive this cough."],
  "kenalan.suri.hello.1": ["Ah, Jebat, budak baik. Mari, saya lipatkan sirih untuk kamu.", "Ah, Jebat, good child. Come, I'll fold you a leaf."],
  "kenalan.suri.hello.2": ["Duduk dekat saya petang ini, nak. Ada cerita lama yang patut kamu dengar.", "Sit by me this evening, child. There are old stories you ought to hear."],
};

export const ms: Record<string, string> = {};
export const en: Record<string, string> = {};
for (const [k, [m, e]] of Object.entries(TEXT)) {
  ms[k] = m;
  en[k] = e;
}
