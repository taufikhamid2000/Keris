const two = (...l) => l.map((s) => s.split("|"));
export const GREET = two("Peace be upon you.|Assalamualaikum.", "How are you today?|Apa khabar hari ini?", "You look well.|Sihat nampaknya.", "May your day be an easy one.|Semoga dipermudahkan urusan hari ini.", "I hope I’m not in your way.|Harap aku tak mengganggu.");
export const INSULT = two("Out of my way.|Ke tepi.", "What are you looking at?|Apa tengok-tengok?", "You talk too much.|Mulut kau ni banyak sangat.", "Is that all you do all day?|Ini saja kerja kau sepanjang hari?", "I’ve met smarter goats.|Kambing pun lagi cerdik.");
export const POOLS = {
  any: {
    nice: two("And upon you. Good to see a friendly face.|Waalaikumsalam. Senang hati jumpa orang baik.", "You have manners. Your mother raised you well.|Elok budi bahasa kau. Pandai mak kau mengajar.", "Well enough, thank God. And you?|Alhamdulillah, sihat. Kau pula?", "Kind words cost nothing, and still so few spend them.|Budi bahasa tak perlu dibeli, tapi ramai yang kedekut."),
    rude: two("Who taught you to speak like that?|Siapa ajar kau bercakap macam tu?", "Mind your tongue, or lose your friends.|Jaga mulut. Sebab mulut badan binasa.", "Go and wash that mouth in the sea.|Pergi basuh mulut tu dekat laut.", "I’ll remember that face.|Aku ingat muka kau.")
  },
  seller: {
    nice: two("For you, I’d almost lower the price. Almost.|Untuk kau, nak juga aku kurangkan harga. Nak saja.", "Look as long as you like. Looking is free.|Tengoklah lama mana pun. Tengok percuma.", "Come back tomorrow, I’ll keep the best for you.|Esok datang lagi, aku simpan yang elok."),
    rude: two("My prices just went up. Only for you.|Harga baru naik. Untuk kau seorang.", "Then take your empty purse somewhere else.|Kalau macam tu, bawa pundi kosong kau ke tempat lain.", "I’ve thrown out better men than you before breakfast.|Sebelum sarapan pun dah ramai aku halau.")
  },
  elder: {
    nice: two("Ah, a young one who still greets old people.|Ha, ada juga orang muda yang tegur orang tua.", "Sit when you have time. I have stories older than that palace.|Nanti duduklah sekejap. Cerita aku lebih tua dari istana tu.", "My knees hurt, but my heart is fine.|Lutut sakit, hati baik-baik saja."),
    rude: two("I was catching crocodiles when you were catching colds.|Masa kau hingus meleleh, aku dah tangkap buaya.", "I’m old, child, not deaf.|Aku tua, nak, bukan pekak.", "The more the rice fills, the lower it bows. You stand very straight.|Padi makin berisi makin tunduk. Kau ni tegak sangat.")
  },
  child: {
    nice: two("Can you really jump off the roof? Show me!|Betul ke abang boleh lompat dari bumbung? Tunjuklah!", "When I grow up I’ll have a keris too.|Bila besar nanti saya pun nak ada keris.", "You’re nice. Most grown-ups say go home.|Abang baik. Orang lain semua suruh balik."),
    rude: two("I’m telling my father!|Saya bagitahu ayah!", "Your headcloth is crooked!|Tengkolok abang senget!", "You run funny!|Abang lari pelik!")
  },
  guard: {
    nice: two("Move along, friend. And thank you.|Jalan terus, kawan. Terima kasih.", "Quiet day. Let us keep it that way.|Hari ini aman. Biar terus aman.", "Few people greet a man with a spear.|Jarang orang tegur orang yang pegang tombak."),
    rude: two("Say that again, and say it to the Temenggung.|Ulang sekali lagi, depan Temenggung.", "I have a spear and a long day. Think about it.|Aku ada tombak dan hari masih panjang. Fikirlah.", "Keep walking while you still can.|Jalan sementara kaki masih boleh jalan.")
  },
  faith: {
    nice: two("And upon you be peace, and mercy.|Waalaikumsalam warahmatullah.", "Your place in the row is always open.|Tempat kamu dalam saf sentiasa ada."),
    rude: two("I will pray for you. Twice.|Saya doakan kamu. Dua kali.", "Anger is a fire. Go and take your wash.|Marah itu api. Pergilah ambil wuduk.")
  },
  sea: {
    nice: two("Fair winds to you.|Semoga angin baik menyebelahi kau.", "A good word before sailing brings luck.|Kata yang baik sebelum belayar, bawa tuah.", "The sea is calm, and so are you. Good.|Laut tenang, kau pun tenang. Bagus."),
    rude: two("I’ve heard worse from seagulls.|Burung camar pun bising lagi teruk.", "On my ship you would swim home.|Kalau atas kapal aku, kau balik berenang.", "Big mouth, small boat.|Mulut besar, perahu kecil.")
  },
  field: {
    nice: two("The soil is good to those who greet it.|Tanah baik dengan orang yang berbudi.", "Thank you. Have some shade while you’re here.|Terima kasih. Berteduhlah sekejap."),
    rude: two("My buffalo has better manners.|Kerbau aku lagi bersopan.", "Say it again with your feet in the mud.|Cuba cakap lagi dengan kaki dalam lumpur.")
  },
  court: {
    nice: two("You speak softly. That is wise, in this hall.|Lembut tutur kamu. Itu bijak, di balai ini.", "I shall remember the courtesy.|Budi bahasa itu akan beta ingat."),
    rude: two("In this hall, walls listen and guards arrive.|Di balai ini dinding mendengar dan pengawal datang.", "How brave. And how foolish.|Beraninya. Dan bodohnya.")
  }
};
export const AGAIN = two("You again! You’ll wear out my name.|Kau lagi! Nanti habis nama aku kau sebut.", "We have greeted each other enough for one day.|Cukuplah bertegur sapa hari ini.", "Yes, yes. Still well.|Ya, ya. Masih sihat.");
export const COLD = two("I have nothing to say to you.|Aku tak ada apa nak cakap dengan kau.", "No. Not after what you said.|Tak. Bukan selepas apa yang kau cakap.", "Hmph.|Hmph.");
export const SOFTEN = two("Hm. That’s better. Let us start again.|Hm. Begitulah. Kita mula semula.", "I’ll forget the other thing. Mostly.|Yang tadi tu aku lupakan. Sikit-sikit.");
export const OWN = {
  "Nyai Sekar": { nice: two("Smell this clove. That’s what kindness smells like.|Cuba hidu cengkih ni. Macam inilah bau budi.", "In Tuban we say a sweet mouth gets a fair weight.|Di Tuban, mulut manis dapat timbangan betul."), rude: two("I can insult you in nine languages. Choose.|Aku boleh maki kau dalam sembilan bahasa. Pilihlah.", "Careful, or I’ll put long pepper in your eyes.|Jaga-jaga, nanti aku tabur lada panjang dalam mata.") },
  "Siti": { nice: two("Sit, I’ll fold you a leaf. No good friend leaves without one.|Duduk, aku lipatkan sirih. Kawan tak balik tangan kosong."), rude: two("My grandmother spat further than you think.|Nenek aku ludah lagi jauh dari yang kau sangka.") },
  "Lim Guan": { nice: two("Good manners and careful elbows. You may touch the blue bowl.|Sopan, siku pun berhati-hati. Boleh sentuh mangkuk biru tu."), rude: two("Words break faster than porcelain. Porcelain costs more.|Kata lebih cepat pecah dari tembikar. Tembikar lagi mahal.") },
  "Wira": { nice: two("If you ever reach Japara, say my name at the harbour.|Kalau sampai Japara, sebut nama aku di pelabuhan."), rude: two("Achoo! Sorry. I’m allergic to fools.|Hacim! Maaf. Aku alah dengan orang bodoh.") },
  "Mak Jenab": { nice: two("Have you eaten? You have not. I can tell.|Dah makan? Belum. Mak tahu sangat.", "You smile like my youngest. He’s in Pasai now.|Senyum kau macam anak bongsu Mak. Dia di Pasai sekarang."), rude: two("Hungry people are rude. Buy rice, then say sorry.|Orang lapar memang biadab. Beli nasi, lepas tu minta maaf.") },
  "Cik Bunga": { nice: two("So sweet! I thought only my mangoes could do that.|Manisnya! Ingatkan mangga aku saja yang manis."), rude: two("A durian can fall on anyone, my dear. Anyone.|Durian boleh jatuh atas sesiapa, sayang. Sesiapa.") },
  "Wak Long": { nice: two("A coconut for your thoughts. Well, half.|Kelapa sebiji untuk kau. Eh, separuh."), rude: two("I open coconuts all day. Hard heads don’t scare me.|Hari-hari aku kopek kelapa. Kepala keras aku tak hairan.") },
  "Pak Kassim": { nice: two("You greet me and you don’t hold your nose. A true friend!|Tegur aku tanpa tutup hidung. Kawan sejati!"), rude: two("Something stinks, and for once it isn’t my fish.|Ada bau busuk, dan kali ni bukan ikan aku.") },
  "Devi": { nice: two("You have an eye for cloth and a tongue like silk.|Mata kau kenal kain, lidah kau macam sutera."), rude: two("I crossed two monsoons. You’re a light drizzle.|Aku redah dua musim tengkujuh. Kau ni gerimis saja.") },
  "Mamat": { nice: two("You can be my second-best friend. The cat’s the first.|Abang boleh jadi kawan kedua saya. Nombor satu kucing."), rude: two("I’ll charge you two pitis to say that again!|Nak cakap lagi sekali, bayar dua pitis!") },
  "Gopal": { nice: two("Good words, full weight. I’d not clip that coin.|Kata elok, berat penuh. Syiling begini aku tak potong."), rude: two("I’ve weighed you. Light.|Dah aku timbang kau. Ringan.") },
  "Tok Hassan": { nice: two("Upeh is proud of guests like you.|Upeh bangga dapat tetamu macam kamu."), rude: two("I settle quarrels here. Don’t start one you’ll lose.|Aku yang leraikan gaduh di sini. Jangan mula yang kau takkan menang.") },
  "Deraman": { nice: two("Straight words, like straight planks. Hard to find.|Cakap lurus macam papan lurus. Susah nak cari."), rude: two("I hit crooked things with a mallet until they’re straight.|Yang bengkok aku ketuk dengan tukul sampai lurus.") },
  "Encik Latif": { nice: two("Politeness! I shall write it in the ledger.|Sopan santun! Akan saya catat dalam daftar."), rude: two("That’s a harbour fine. I’m still deciding how much.|Itu kena denda pelabuhan. Saya tengah fikir berapa.") },
  "Encik Samad": { nice: two("If every captain spoke like you, I’d go home early.|Kalau semua nakhoda macam kamu, awal saya balik."), rude: two("Your papers just became very complicated.|Surat-menyurat kamu baru saja jadi rumit.") },
  "Tok Selat": { nice: two("Sixty years at sea, and a good greeting still warms me.|Enam puluh tahun di laut, salam yang baik tetap menghangatkan."), rude: two("I’ve outlived storms, pirates and two wives. You’re nothing.|Ribut, lanun dan dua isteri dah aku tempuh. Kau bukan apa-apa.") },
  "Mak Rokiah": { nice: two("Come and pound some rice, and I’ll feed you after.|Mari tolong tumbuk padi, lepas tu Mak bagi makan."), rude: two("This pestle is heavy, and my arm is strong.|Antan ni berat, lengan Mak pun kuat.") },
  "Batin Galuh": { nice: two("The forest heard you speak kindly. It will let you pass.|Hutan dengar kamu berbudi. Dia beri kamu lalu."), rude: two("The tiger is also loud. He is often hungry.|Harimau pun bising. Dia selalu lapar.") },
  "Imam Yusuf": { nice: two("Wa alaikumussalam. Will you stand with us when the drum calls?|Waalaikumussalam. Nanti bila beduk berbunyi, solat bersama kami?"), rude: two("Something weighs on you. The door is open when you want to put it down.|Ada yang membebankan kamu. Pintu terbuka bila kamu nak letakkannya.") },
  "Bilal Osman": { nice: two("If my drum wakes you, it is doing its work.|Kalau beduk saya kejutkan kamu, kerjanya dah selesai."), rude: two("I beat a drum for a living. Don’t tempt me.|Kerja saya memukul beduk. Jangan uji saya.") },
  "Nakhoda Idris": { nice: two("You’d make a fine hand aboard. Think about it.|Kau sesuai jadi anak kapal. Fikirkanlah."), rude: two("Jamal! Show this one how deep the water is.|Jamal! Tunjuk pada dia berapa dalam air tu.") },
  "Tok Man": { nice: two("Steady voice, steady hand. You could steer.|Suara tenang, tangan tenang. Kau boleh pegang kemudi."), rude: two("The wind changes. So will your luck.|Angin berubah. Nasib kau pun nanti.") },
  "Jamal": { nice: two("From up there you look small. Down here, you’re all right.|Dari atas nampak kecil. Dari dekat, boleh tahan kau ni."), rude: two("I can spit from the crow’s nest. Remember that.|Aku boleh ludah dari atas tiang. Ingat tu.") },
  "Raja Mendeliar": { nice: two("Such grace. One might almost trust you.|Santun sekali. Hampir boleh dipercayai."), rude: two("I collect small insults. They become large debts.|Hinaan kecil beta kumpul. Lama-lama jadi hutang besar.") },
  "Tun Kadir": { nice: two("Good. The hall remembers a soft step and a soft word.|Bagus. Balai ini ingat langkah dan kata yang lembut."), rude: two("Lower your voice, or someone will lower it for you.|Rendahkan suara, atau ada yang akan rendahkannya.") },
  "Dang Sari": { nice: two("You’ve found the end of the vine, then? It’s kindness.|Jadi, dah jumpa hujung sulur tu? Budi namanya."), rude: two("The carvings here have more to say than you.|Ukiran di sini lebih banyak isinya daripada kata kamu.") },
  "Pak Damar": { nice: two("Silat starts with a greeting. You’ve learned the first move.|Silat bermula dengan salam. Langkah pertama kau dah pandai."), rude: two("Good. Bring that anger to the ring, and I’ll empty it for you.|Bagus. Bawa marah tu ke gelanggang, biar aku kosongkan.") },
  "Si Kitol": { nice: two("You’re kind to me? What do you want?|Kau baik dengan aku? Apa kau nak?"), rude: two("Everyone in this town owes me an apology. Now you too.|Semua orang di sini hutang maaf dengan aku. Kau pun sekarang.") }
};
const every = (o) => Array.isArray(o) ? typeof o[0] === "string" ? [o] : o.flatMap(every) : Object.values(o).flatMap(every);
export const LINES = Object.fromEntries([GREET, INSULT, POOLS, AGAIN, COLD, SOFTEN, OWN].flatMap(every));
