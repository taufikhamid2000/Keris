// The story missions as the people of the town tell them (cerita.ts), as [Malay, English]. The people and what they
// tell are invented; the mountain's shrine belongs to a legend. The missions' own words are in strings/missions.ts.
// cerita.<level>.who: the teller, for the map and the HUD; .ask: what is wanted;
// .after: what they say once it is done
const TEXT: Record<string, [string, string]> = {
  "chat.opt.story": ["Ada berita penting?", "Is there grave news?"],
  "chat.opt.storyGo": ["Saya pergi sekarang.", "I'll go now."],
  "chat.opt.storyNo": ["Belum lagi.", "Not yet."],
  "cerita.no": ["Baiklah. Bersiap dahulu. Saya tunggu di sini.", "Very well. Make ready first. I'll be here."],
  "cerita.back": ["Jebat! Syukurlah kamu selamat. Tetapi perkara itu belum selesai.", "Jebat! Thank goodness you're safe. But that matter isn't settled."],
  "cerita.return": ["Kembali ke bandar", "Back to the town"],
  "cerita.goal": ["Cerita: jumpa {who}.", "Story: go and see {who}."],
  "cerita.shut": ["Cerita: {who} tiada pada waktu ini. Datang semula waktu siang.", "Story: {who} can't be seen at this hour. Come back by day."],
  "cerita.title": ["Cerita", "Story"],
  "cerita.count": ["{n} daripada {total} misi selesai", "{n} of {total} missions done"],
  "cerita.all": ["Semua misi cerita sudah selesai.", "Every story mission is done."],
  "cerita.rekaan": ["Orang dan misi ini rekaan.", "These people and missions are invented."],
  "map.kind.story": ["Misi cerita", "Story mission"],
  "map.layer.story": ["Misi cerita", "Story mission"],

  "cerita.harbour.who": ["Pak Awang di landasan besi Pasar", "Pak Awang at the Pasar's forge"],
  "cerita.harbour.ask": [
    "Meriam Feringgi di jambatan itu sudah boleh dihalakan ke arah kita. Kapitannya berjalan di situ setiap hari, seolah-olah bandar ini miliknya. Kalau dia tumbang, baterinya buta. Susur bumbung, senyap-senyap, dan keluar ikut jeti.",
    "Those Portuguese guns at the bridge can be turned on us now. Their Kapitan walks there every day as if he owned the town. With him gone, the battery is blind. Go by the roofs, quietly, and leave by the jetty.",
  ],
  "cerita.harbour.after": ["Pagi ini tiada siapa menjerit perintah di jambatan. Saya dengar sendiri senyapnya. Syukur.", "Nobody shouted orders at the bridge this morning. I heard the quiet myself. Thank God."],

  "cerita.kampung.who": ["Melur di gerai sirih Pasar", "Melur at the Pasar's betel stall"],
  "cerita.kampung.ask": [
    "Ada seorang kerani pelabuhan yang selalu membeli sirih di sini. Minggu lepas dia membayar dengan wang Feringgi, dan tangannya menggigil. Dialah yang menjual pelan bateri kita. Sekarang dia bersembunyi di Kampung Hulu, di depan balai penghulu. Sebelum dia menjual yang lain pula...",
    "There's a harbour clerk who always bought his betel here. Last week he paid in Portuguese coin, and his hands were shaking. He's the one who sold our battery's plans. Now he's hiding in Kampung Hulu, before the penghulu's hall. Before he sells something else...",
  ],
  "cerita.kampung.after": ["Jadi, kerani itu tidak akan menjual apa-apa lagi. Saya masih ingat dia minta pinang lebih. Dunia ini pelik.", "So the clerk will sell nothing more. I still remember him asking for extra areca. It's a strange world."],

  "cerita.plans.who": ["Budin, budak suruhan Pak Awang", "Budin, Pak Awang's errand boy"],
  "cerita.plans.ask": [
    "Saya ada rahsia. Masa saya hantar paku ke balai penghulu, saya nampak kerani itu menolak sebuah peti ke bawah lantai. Mesti pelan itu ada di dalamnya! Tapi jangan sampai seorang pengawal pun nampak. Kalau mereka membunyikan penggera, habislah kita.",
    "I've got a secret. When I took nails to the penghulu's hall, I saw that clerk push a chest in under the floor. The plans must be inside! But don't let even one guard see you. If they raise the alarm, we're finished.",
  ],
  "cerita.plans.after": ["Betul kan? Bawah lantai! Saya tak beritahu sesiapa pun. Pak Awang saja. Eh, dan Melur. Tapi bulatan separuh hitam itu... Pak Awang terus diam bila saya tanya.", "I was right, wasn't I? Under the floor! I haven't told anyone. Only Pak Awang. Oh, and Melur. But that circle, half black... Pak Awang went quiet when I asked him."],

  "cerita.jungle.who": ["Penjaja buah di Pasar", "The fruit seller at the Pasar"],
  "cerita.jungle.ask": [
    "Buah saya datang dari dusun di hulu, tetapi pemungutnya sudah tak berani masuk hutan. Ada khemah orang Feringgi di utara Kampung Hulu, dan kapten mereka melukis setiap denai. Dengan peta itu mereka boleh datang dari belakang kita. Seekor kuda menunggu di pintu timur laut.",
    "My fruit comes from the orchards upriver, but the pickers no longer dare go into the jungle. There's a Portuguese camp north of Kampung Hulu, and their captain is drawing every trail. With that map they could come at us from behind. A horse is waiting at the north-east gate.",
  ],
  "cerita.jungle.after": ["Pemungut saya sudah kembali ke dusun! Katanya khemah itu sudah tidak berketua. Ambillah sebiji, yang manis ini.", "My pickers are back in the orchards! They say that camp has no one to lead it now. Take one, this sweet one here."],

  "cerita.ledang.who": ["Mak Suri, ibu Melur", "Mak Suri, Melur's mother"],
  "cerita.ledang.ask": [
    "Orang tua-tua bercerita tentang puteri di Gunung Ledang. Itu legenda, nak, tetapi persembahan di puncaknya benar-benar diletakkan orang: sebuah tepak sireh emas. Sekarang askar Feringgi menjaganya di balai keramat itu. Dakilah dalam kabus, dan bawa tepak itu turun.",
    "The old people tell of a princess on Gunung Ledang. That's a legend, child, but people truly did leave an offering at the summit: a golden betel box. Now Portuguese soldiers hold it at the shrine. Climb in the mist, and bring the box down.",
  ],
  "cerita.ledang.after": ["Kamu sudah sampai ke puncak, nak? Dulu ibu saya kata, gunung itu hanya melepaskan orang yang naik dengan hormat.", "You've been to the summit, child? My mother used to say the mountain only lets go of those who climb with respect."],

  "cerita.wayang.who": ["Melur di gerai sirih Pasar", "Melur at the Pasar's betel stall"],
  "cerita.wayang.ask": [
    "Orang tok dalang baru membeli sirih untuk malam ini. Dia mahu menuturkan kisah Bateri Jambatan, dan dia mahu kamu sendiri, Jebat, di belakang kelirnya! Cuma ingat, dekat dengan pelita, bayang jadi besar, dan pengawal pun menatap layar.",
    "The dalang's people just bought betel for tonight. He means to tell the tale of the Bridge Battery, and he wants you yourself, Jebat, behind his screen! Only remember, close to the lamp a shadow grows huge, and the guards watch the screen too.",
  ],
  "cerita.wayang.after": ["Ibu ketawa sampai batuk! Katanya bayang di layar itu berjalan betul-betul macam kamu.", "Mother laughed until she coughed! She says the shadow on the screen walked exactly like you."],

  "cerita.penjara.who": ["Mak Dara di gerai ikan kering Pasar", "Mak Dara at the Pasar's dried-fish stall"],
  "cerita.penjara.ask": [
    "Mereka bawa Pak Long Hasan malam tadi. Dialah yang membina perahu Jusuh, dan separuh perahu Sultan. Dia kenal setiap alur pelabuhan ini, dan orang Feringgi mahu tahu semuanya. Dia dikurung di sel paling dalam di penjara. Di belakang sel itu ada parit lama ke sungai. Tolong bawa dia keluar.",
    "They took Pak Long Hasan last night. He built Jusuh's boat, and half the Sultan's. He knows every channel of this harbour, and the Portuguese want to know them all. He's in the deepest cell of the prison. Behind it there's an old drain to the river. Please get him out.",
  ],
  "cerita.penjara.after": ["Pak Long Hasan ada di tempat yang selamat. Jangan tanya di mana. Dia kirim salam, dan dia sudah merungut tentang nasinya.", "Pak Long Hasan is somewhere safe. Don't ask where. He sends his greetings, and he's already grumbling about the rice."],

  "cerita.gualanun.who": ["Jusuh, nelayan", "Jusuh, the fisherman"],
  "cerita.gualanun.ask": [
    "Nelayan yang pulang pagi ini nampak perahu ufti Sultan dirampas di luar Tanjung Tuan. Lanun itu membawanya masuk ke sebuah gua, dan mereka akan belayar dengan air pasang. Peti emas Pahang ada pada ketua mereka. Masuk ikut celah batu, jauhi obor, dan keluar ikut pintu air.",
    "The fishermen who came in this morning saw the Sultan's tribute boat taken off Tanjung Tuan. Those raiders ran her into a cave, and they'll sail with the tide. Their chief has Pahang's gold casket. Go in by the cleft in the rock, keep away from the torches, and leave by the water gate.",
  ],
  "cerita.gualanun.after": ["Air pasang menutup gua itu betul-betul selepas kamu keluar, kan? Saya sudah kira dari sini. Dan tanda di kain itu... nelayan tua ada nama untuk orang yang berdagang di bawahnya. Pakatan Bayang. Tiada siapa pernah nampak muka mereka.", "The tide closed that cave just behind you, didn't it? I was counting it from here. And that mark on the cloth... the old fishermen have a name for those who trade under it. The Pakatan Bayang. Nobody has ever seen their faces."],

  "cerita.masjid.who": ["Tuan guru di rumah ulama, dekat kota raja", "The teacher at the scholar's house, near the royal town"],
  "cerita.masjid.ask": [
    "Sepucuk warkah untuk utusan Sultan disimpan di bawah lantai rumah beduk di masjid. Setiap pembawa pesanan diperiksa di jalan. Ambillah warkah itu dan serahkan kepada tukang perahu di jeti, tanpa seorang pengawal pun tahu. Dan ingat, di kawasan masjid tiada senjata yang dihunus.",
    "A letter for the Sultan's envoy is kept beneath the floor of the beduk house at the masjid. Every messenger is searched on the road. Take it up and give it to the boatman at the jetty, with not one guard the wiser. And remember, no weapon is drawn in the masjid's grounds.",
  ],
  "cerita.masjid.after": ["Warkah itu sudah sampai ke tangan yang berhak. Amanah yang dijaga dengan senyap, itulah yang paling berat. Semoga Allah membalasnya.", "The letter has reached the hands it was meant for. A trust kept in silence is the heaviest kind. May God reward you."],

  "cerita.kota.who": ["Pandai besi di kota raja", "The smith in the royal town"],
  "cerita.kota.ask": [
    "Mereka paksa saya menempa engsel untuk kota batu yang sedang mereka naikkan. Jadi saya tahu: malam ini kapten-kapten mereka bermesyuarat di menara, dengan peta Melaka di atas meja. Pintu depan bising. Batu karang di barat sunyi tetapi curam. Dan belakangnya... belakang sentiasa lemah. Ambil peta itu.",
    "They made me forge hinges for the stone fort they're raising. So I know: tonight their captains sit in the tower, with a map of Melaka on the table. The front gate is loud. The rocks on the west are quiet but steep. And the back... the back is always weak. Take that map.",
  ],
  "cerita.kota.after": ["Tanpa peta itu, mereka merancang dalam gelap. Engsel yang saya tempa untuk mereka pun berkarat cepat. Entah kenapa. Tetapi kalau Pakatan Bayang mahukan keris kamu, Jebat, jangan letakkannya walau semalam.", "Without that map they plan in the dark. The hinges I forged for them are rusting quickly, too. I can't think why. But if the Pakatan Bayang want your keris, Jebat, don't put it down for a single night."],
};

export const ms: Record<string, string> = {};
export const en: Record<string, string> = {};
for (const [k, [m, e]] of Object.entries(TEXT)) {
  ms[k] = m;
  en[k] = e;
}
