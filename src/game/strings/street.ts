// Street events of the open map (street.ts), as [Malay, English]. They are invented.
// street.talk.<news>: called out, shown as a subtitle; street.toast.<news>; street.goal.<phase>; street.say.*: when spoken to
const TEXT: Record<string, [string, string]> = {
  "street.who.trader": ["Penjaja", "Trader"],
  "street.who.child": ["Budak kecil", "Small boy"],
  "street.who.mother": ["Ibu", "Mother"],
  "chat.opt.goods": ["Ini barangnya. Ambillah kembali.", "Here are the goods. Take them back."],
  "chat.opt.walk": ["Mari, saya hantar pulang", "Come, I'll take you home"],
  "street.toast.pay": ["+{n} pitis", "+{n} pitis"],

  "street.talk.pencuri.start": ["Pencuri! Barang saya! Tolong, tangkap dia!", "Thief! My goods! Stop him, somebody!"],
  "street.toast.pencuri.start": ["Seorang pencuri lari ke arah anda", "A thief is running your way"],
  "street.toast.pencuri.caught": ["Pencuri ditangkap. Pulangkan barang kepada penjaja.", "Thief caught. Take the goods back to the trader."],
  "street.toast.pencuri.away": ["Pencuri itu terlepas", "The thief got away"],
  "street.goal.run": ["Kejar pencuri itu.", "Chase the thief."],
  "street.goal.goods": ["Pulangkan barang kepada penjaja.", "Take the goods back to the trader."],
  "street.say.chase": ["Ke sana, tuan! Dia lari ke sana!", "That way! He ran that way!"],
  "street.say.goods": ["Tuan dapat tangkap dia? Barang saya ada pada tuan?", "You caught him? Do you have my goods?"],
  "street.say.returned": ["Syukur! Inilah rezeki anak-anak saya. Ambillah sedikit tanda terima kasih.", "Thank heaven! This feeds my children. Take a little something, with my thanks."],

  "street.talk.peras.start": ["Tuan, saya sudah bayar semalam! Saya tak ada lagi!", "Sir, I paid yesterday! I have nothing left!"],
  "street.toast.peras.start": ["Peronda Feringgi memeras seorang penjaja", "A Portuguese patrol is squeezing a trader"],
  "street.toast.peras.freed": ["Penjaja itu sempat lari", "The trader slipped away"],
  "street.toast.peras.paid": ["Peronda itu mengambil wangnya lalu beredar", "The patrol took the coins and moved on"],
  "street.goal.bully": ["Alihkan perhatian peronda: lempar batu, atau tampil di depan mereka.", "Draw the patrol off: throw a stone, or let them see you."],
  "street.goal.thanks": ["Temui penjaja itu apabila keadaan selamat.", "Find the trader once it is safe."],
  "street.say.toll": ["Jangan dekat, tuan! Nanti tuan pula yang kena.", "Keep back! They'll turn on you next."],
  "street.say.freed": ["Tuan yang buat mereka berpaling? Saya nampak. Ambillah ini, dan jaga diri.", "It was you who turned their heads? I saw. Take this, and look after yourself."],

  "street.toast.anak.start": ["Terdengar suara budak menangis berhampiran", "Somewhere near, a child is crying"],
  "street.talk.anak.cry": ["Mak... mak di mana?", "Mother... where are you?"],
  "street.talk.anak.wait": ["Tunggu saya!", "Wait for me!"],
  "street.talk.anak.home": ["Anak mak! Terima kasih kerana menghantarnya pulang. Ambillah ini.", "My boy! Bless you for bringing him home. Please, take this."],
  "street.toast.anak.neighbour": ["Seorang jiran menghantar budak itu pulang", "A neighbour is taking the boy home"],
  "street.goal.lost": ["Seorang budak tersesat. Cakap dengannya.", "A boy is lost. Speak to him."],
  "street.goal.walk": ["Hantar budak itu pulang kepada ibunya. Jangan berjalan terlalu laju.", "Walk the boy home to his mother. Don't get too far ahead."],
  "street.say.lost": ["Saya ikut orang ramai tadi, lepas itu tak jumpa jalan. Rumah saya dekat sana...", "I followed the crowd, and then I couldn't find the way. My house is over there..."],
  "street.say.come": ["Betul? Jangan jalan laju-laju, ya.", "Really? Don't walk too fast."],
  "street.say.follow": ["Saya ikut belakang.", "I'm right behind you."],
  "street.say.safe": ["Terima kasih!", "Thank you!"],
  "street.say.waiting": ["Tuan ada nampak anak saya? Kecil lagi budaknya.", "Have you seen my son? He's only little."],
  "street.say.mother": ["Budi tuan takkan kami lupa.", "We won't forget your kindness."],
  "street.say.bye": ["Selamat jalan, tuan.", "Go safely."],
};

export const ms: Record<string, string> = {};
export const en: Record<string, string> = {};
for (const [k, [m, e]] of Object.entries(TEXT)) {
  ms[k] = m;
  en[k] = e;
}
