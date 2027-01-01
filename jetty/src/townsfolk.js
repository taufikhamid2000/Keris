import { PEOPLE } from "./muar.js";
const { PI } = Math;
const stall = (n) => ({ house: ["lapak", n] });
export const TRADES = ["rempah", "sirih", "tembikar", "lada", "anyam", "anyam", "nasi", "buah", "kelapa", "ikan", "kain", "kain", "lauk", "sayur", "buah", "anyam", "kain", "ikan", "kelapa", "sayur"];

export const TOWN = [
  { id: "sekar", who: "dara", woman: true, tone: [0.9, 0.84, 0.78], cloth: [0.7, 0.35, 0.3], name: "Nyai Sekar, spice seller", at: stall(0), act: "sell", lines: [
    "Cloves from Maluku, nutmeg from Banda. Smell first, then we argue.", "I was born in Tuban. I was raised in this market.", "Eighty-four tongues are spoken in Melaka. I can bargain in nine."] },
  { id: "siti", who: "melur", woman: true, tone: [0.94, 0.88, 0.82], cloth: [0.5, 0.75, 0.45], name: "Siti, betel seller", at: stall(1), act: "sell", lines: [
    "Leaf, lime, a sliver of areca. No good talk starts without it.", "My grandmother chewed betel for seventy years. Lovely smile. All red."] },
  { id: "lim", who: "jusuh", tone: [1.12, 1.04, 0.96], cloth: [0.4, 0.45, 0.62], name: "Lim Guan, porcelain trader", at: stall(2), act: "sell", sells: [["pot", 3, 2]], lines: [
    "Blue and white, all the way from Jingdezhen. Mind your elbows.", "One storm off Champa and I lose half a year. Two storms and I go home a poet.", "If you break it, you have bought it."] },
  { id: "wira", who: "rempah", tone: [0.9, 0.82, 0.76], cloth: [0.55, 0.42, 0.3], name: "Wira, pepper trader from Japara", at: stall(3), act: "sell", lines: [
    "Pepper is black gold. It just makes you sneeze more.", "My ship leaves when the wind turns. Everything here waits for the wind."] },
  { id: "jenab", who: "melur", woman: true, tone: [0.88, 0.82, 0.76], cloth: [0.9, 0.62, 0.35], name: "Mak Jenab, rice seller", at: stall(6), act: "sell", sells: [["nasi", 4, 3]], lines: [
    "Rice parcels, still warm! I tied them before sunrise.", "Eat. A man with an empty stomach buys foolish things.", "Coconut rice, wrapped in banana leaf. My mother’s way."] },
  { id: "bunga", who: "suri", woman: true, tone: [0.92, 0.86, 0.8], cloth: [0.85, 0.5, 0.55], name: "Cik Bunga, fruit seller", at: stall(7), act: "sell", sells: [["mango", 4, 1], ["banana", 2, 1], ["durian", 2, 4]], lines: [
    "This durian fell by itself. That’s how you know it’s ready.", "Mangoes from upriver, sweet as gossip.", "Squeeze it and you buy it, my dear."] },
  { id: "wak", who: "steward", tone: [0.86, 0.8, 0.74], cloth: [0.5, 0.55, 0.42], name: "Wak Long, coconut seller", at: stall(8), act: "sell", sells: [["coconut", 4, 2]], buys: { coconut: 1, durian: 2, mango: 0.5, banana: 0.5, melaka: 0.5 }, lines: [
    "Drink the water, eat the flesh, burn the husk. What else gives you so much?", "Bring me fruit you’ve picked yourself and I’ll pay for it."] },
  { id: "kassim", who: "beras", tone: [0.8, 0.73, 0.68], cloth: [0.42, 0.55, 0.62], name: "Pak Kassim, fishmonger", at: stall(9), act: "sell", sells: [["fish", 4, 3]], buys: { fresh: 1.5 }, lines: [
    "Fresh fish? I pay better than Mak Dara. Don’t tell her I said so.", "The sun dries it, the salt keeps it, and the cats steal it."] },
  { id: "devi", who: "dara", woman: true, tone: [0.72, 0.64, 0.57], cloth: [0.95, 0.45, 0.3], name: "Devi, cloth trader from Coromandel", at: stall(10), act: "sell", lines: [
    "Two monsoons at sea, this cloth, and the red never ran.", "Touch it. Then tell me the price is too high.", "Yellow? Not here. Yellow belongs to the Sultan, and I like my head where it is."] },
  { id: "andak", who: "melur", woman: true, tone: [0.96, 0.9, 0.84], cloth: [0.6, 0.45, 0.38], name: "Mak Andak, cook", at: { house: ["lapak", 12], put: [1.7, 0, 0.2, 0.5] }, act: "stir", lines: [
    "Tamarind, turmeric, and a fish that was swimming this morning.", "Sailors come for the food. They say it’s for the market, but I know."] },
  { id: "mamat", who: "budin", tone: [0.88, 0.8, 0.74], cloth: [0.9, 0.8, 0.5], name: "Mamat", at: { walk: "quay", from: 1, to: 9 }, lines: [
    "I can carry that for you! For one piti. Or half.", "I know every roof in Upeh. Don’t tell my father.", "Are you from across the bridge? You walk like it."] },
  { id: "gopal", who: "awang", tone: [0.7, 0.62, 0.56], cloth: [0.95, 0.9, 0.8], name: "Gopal, money changer", at: { house: ["kedai", 32] }, act: "rest", lines: [
    "Pitis, gold from Pahang, silver from China. I weigh them all.", "I never forget a coin. Faces, sometimes.", "Tin is honest. It’s people who are not always the right weight."] },
  { id: "penghulu", who: "steward", tone: [1, 0.94, 0.88], cloth: [0.72, 0.4, 0.3], name: "Tok Hassan, headman of Upeh", at: { house: ["balai", 0] }, act: "rest", lines: [
    "Every quarrel in Upeh ends up on this floor. Sit down before you start.", "Javanese, Tamil, Chinese, Malay. They shout at each other all day and marry each other’s daughters by the rains."] },
  { id: "ismail", who: "awang", tone: [0.86, 0.78, 0.7], cloth: [0.62, 0.72, 0.9], name: "Nakhoda Rahim, captain from Cambay", at: { xz: [-196, -34.5], face: 0.4 }, act: "idle", lines: [
    "Sixty days from Cambay, if the wind is kind. It wasn’t.", "They talk of white men with ships full of cannon. I have seen one. I didn’t like how quiet they were.", "Watch the horizon, my friend. I do."] },
  { id: "bahar", who: "rempah", tone: [0.78, 0.7, 0.64], cloth: [0.5, 0.45, 0.4], name: "Bahar, porter", at: { walk: "quay", from: 12, to: 40, carry: "wood" }, lines: [
    "Make way! This is heavier than it looks.", "Ship to store, store to ship. The pepper sees more of the world than I do."] },
  { id: "deraman", who: "jusuh", tone: [0.84, 0.77, 0.7], cloth: [0.55, 0.6, 0.45], name: "Deraman, boatbuilder", at: { xz: [-255.5, -18.5], face: -1.2 }, act: "chop", lines: [
    "A good boat is a tree that learned to swim.", "No nails. Pegs and patience. Nails rust, and so do men in a hurry.", "The Helang Laut, at the jetty there? I built her. Take her out. Pay me when the sea pays you."] },
  { id: "latif", who: "awang", tone: [0.94, 0.87, 0.8], cloth: [0.62, 0.78, 0.7], name: "Encik Latif, harbour master’s clerk", at: { xz: [-290.62, 8.6], y: 0, face: 1.2 }, act: "idle", lines: [
    "Every ship is written down. Where from, what cargo, and how much the captain lies.", "Ships from the west pay six in the hundred. Ships from the east bring gifts. Guess who grumbles.", "No ship here? I’ll send for yours. It’s what I’m paid for."] },
  { id: "esah", who: "dara", woman: true, tone: [0.96, 0.9, 0.86], cloth: [0.48, 0.55, 0.8], name: "Mak Esah, weaver", at: { house: ["rumah", 4], spot: 0 }, act: "wind", lines: [
    "Red, then gold, then red. If I lose count I start talking to the thread.", "Come up, come up. Mind the third step."] },
  { id: "selat", who: "beras", tone: [0.88, 0.81, 0.75], cloth: [0.66, 0.6, 0.5], name: "Tok Selat, old sailor", at: { house: ["gudang", 2], put: [2.4, 0, 4.6, 0] }, act: "rest", lines: [
    "I’ve seen Pasai, Siam and Ryukyu. The best rice is still here.", "My knees tell me when the rain is coming. Not today.", "In my day the whole strait was ours. Maybe I only remember it bigger."] },
  { id: "timun", who: "melur", woman: true, tone: [0.9, 0.84, 0.78], cloth: [0.7, 0.8, 0.95], name: "Cik Timah, egg seller", at: { walk: "upeh", from: 6, to: 34, carry: "basket" }, lines: [
    "Eggs. Please don’t make me laugh, I’ll drop them.", "Three streets, forty eggs, no accidents. So far."] },
  { id: "hong", who: "jusuh", tone: [1.08, 1, 0.92], cloth: [0.7, 0.5, 0.5], name: "Tan Hong, tea trader", at: { walk: "upeh", from: 40, to: 12 }, lines: [
    "Good wares in the morning, good stories in the evening.", "I came for one season. That was eleven years ago."] },
  { id: "ustaz", who: "awang", tone: [0.95, 0.88, 0.82], cloth: [2.2, 2.4, 2.5], name: "Ustaz Daud, teacher", at: { house: ["rumah", 9], spot: 0 }, act: "rest", lines: [
    "The children know their letters. Now they must learn to sit still.", "Read something every day, even if it’s only the sky."] },

  { id: "melor", who: "suri", woman: true, tone: [0.98, 0.92, 0.86], cloth: [0.55, 0.62, 0.85], name: "Cik Melor, a merchant’s wife", at: { xz: [-234.6, -81.6], face: PI + 0.2 }, act: "idle", lines: [
    "My husband says blue. My husband isn’t the one wearing it.", "She asks for ten, I say four, we both know it’s six."] },
  { id: "seng", who: "awang", tone: [1.08, 1, 0.94], cloth: [0.45, 0.5, 0.42], name: "Ah Seng, sailor", at: { xz: [-217.5, -76.7], face: 1.4 }, act: "eat", lines: [
    "Two months of dry biscuit, and then this. I could cry.", "Tomorrow we load, the day after we sail. Today I eat."] },
  { id: "suri2", who: "dara", woman: true, tone: [0.86, 0.79, 0.72], cloth: [0.8, 0.8, 0.45], name: "Mak Su", at: { xz: [-211.2, -91.4], face: 0.2 }, act: "idle", lines: [
    "I came for turmeric. That was this morning. You know how it is.", "Don’t pay the first price. It hurts their feelings."] },
  { id: "raju", who: "beras", tone: [0.68, 0.6, 0.53], cloth: [0.75, 0.42, 0.28], name: "Raju, dock worker", at: { walk: "aisle", from: 0, to: 8, carry: "basket" }, lines: [
    "Cinnamon. Smell my hands. My wife says I should never wash them.", "Excuse me, excuse me. Hot curry! No, it’s not. But you moved."] },
  { id: "puteh", who: "melur", woman: true, tone: [1, 0.93, 0.87], cloth: [0.95, 0.75, 0.8], name: "Puteh", at: { walk: "front", from: 8, to: 0, carry: "basket" }, lines: [
    "Have you seen the new cloth at Devi’s? I’ve looked three times.", "My feet hurt, and I’ve bought nothing. A perfect day."] },
  { id: "uteh", who: "budin", tone: [0.92, 0.85, 0.8], cloth: [0.6, 0.95, 0.75], name: "Uteh", at: { walk: "aisle", from: 8, to: 1 }, lines: [
    "I’m not stealing. I’m only standing close to the mangoes.", "Race you to the bridge!"] },

  { id: "hitam", who: "steward", tone: [0.76, 0.69, 0.63], cloth: [0.6, 0.3, 0.26], name: "Pak Hitam, keeper of the bridge", at: { xz: [-160.4, -114.6], face: 0.5 }, act: "idle", lines: [
    "The bridge belongs to the Sultan. The gossip on it belongs to everyone.", "Walk your horse if you please. These planks are older than me.", "Twenty shops used to stand on this bridge. After the last flood, six."] },
  { id: "minah", who: "melur", woman: true, tone: [0.86, 0.79, 0.73], cloth: [0.5, 0.8, 0.75], name: "Minah, seller on the bridge", at: { xz: [-146.2, -113.2], y: 1.75, face: PI }, act: "idle", sells: [["mango", 2, 1], ["banana", 1, 1]], shelf: [-146.8, 1.98, -114.05], lines: [
    "Best spot in Melaka. Everybody has to walk past me.", "Look down. See the fish? They wait for my scraps."] },
  { id: "jali", who: "budin", tone: [0.95, 0.88, 0.82], cloth: [0.5, 0.65, 0.85], name: "Jali", at: { xz: [-127.4, -110.1], y: 1.75, face: 0 }, act: "idle", lines: [
    "They bite better when you don’t talk. Oh. Now I’ve talked.", "I saw a crocodile last week. This big! Well, this big."] },

  { id: "mat", who: "beras", tone: [0.84, 0.76, 0.7], cloth: [0.55, 0.66, 0.42], name: "Pak Mat, gardener", at: { xz: [-124.6, -262], face: 1.2 }, act: "sweep", lines: [
    "Bananas, betel, hibiscus. If it grows, I’ve talked to it.", "Bunga Raya, they call this village. I planted half of the flowers myself."] },
  { id: "rokiah", who: "dara", woman: true, tone: [0.92, 0.85, 0.79], cloth: [0.75, 0.6, 0.4], name: "Mak Rokiah", at: { xz: [-128.5, -286], face: -1.1 }, act: "pound", lines: [
    "Pound, turn, pound. You can hear supper from the river.", "My son went to work at the palace. He comes home only when he’s hungry."] },
  { id: "musa", who: "rempah", tone: [0.88, 0.8, 0.74], cloth: [0.62, 0.66, 0.4], name: "Musa, pepper grower", at: { walk: "north", from: 26, to: 60, carry: "basket" }, lines: [
    "Up the road empty, down the road full. That’s farming.", "If you’re going north, take water. And don’t whistle after dark."] },

  { id: "ngah", who: "dara", woman: true, tone: [0.8, 0.72, 0.66], cloth: [0.5, 0.42, 0.62], name: "Mak Ngah, rice farmer", at: { xz: [34.5, -580.5], face: 0.3 }, act: "plant", lines: [
    "My back is bent, but my rows are straight.", "Want to try? Three seedlings to a hole, no more.", "Plant with the new moon, harvest before the rats do."] },
  { id: "sahak", who: "jusuh", tone: [0.78, 0.7, 0.64], cloth: [0.6, 0.55, 0.45], name: "Sahak, rice farmer", at: { xz: [40.5, -583], face: 0.1 }, act: "plant", lines: [
    "Water in, water out. The river does half of the work.", "Mud keeps you young. Look at my feet. Don’t look at my face."] },
  { id: "adam", who: "steward", tone: [0.86, 0.78, 0.72], cloth: [0.7, 0.62, 0.45], name: "Tok Adam", at: { house: ["pondok", 17] }, act: "rest", lines: [
    "I pull the string, the rattle rattles, and the birds laugh at me.", "From here you can see the whole valley. And every boy who walks on my bunds."] },
  { id: "long", who: "budin", tone: [0.82, 0.74, 0.68], cloth: [0.7, 0.9, 0.7], name: "Long", at: { xz: [92.5, -596], face: 2.4 }, act: "plant", lines: [
    "There’s an eel in here longer than you. I nearly had him.", "My mother says I’m planting rice. I am. Mostly."] },

  { id: "mei", who: "suri", woman: true, tone: [1.02, 0.96, 0.9], cloth: [0.6, 0.72, 0.82], name: "Nek Mei, keeper of the well", at: { xz: [373.7, -490.6], face: -2.3 }, act: "draw", lines: [
    "They say whoever drinks from this well comes back to Melaka one day.", "My grandmother came with the princess from China. She never left this hill.", "You have thirsty eyes. Drink. It’s free, and it always will be."] },
  { id: "su", who: "rempah", tone: [0.84, 0.76, 0.7], cloth: [0.5, 0.6, 0.5], name: "Pak Su, grass cutter", at: { xz: [449, -650], face: 0.6 }, act: "rest", lines: [
    "From up here even the palace fits under my thumb.", "Sit. The wind is free and nobody can ask you to work.", "On a clear morning I count the sails. There are more of them every year."] },
  { id: "embun", who: "melur", woman: true, tone: [0.9, 0.83, 0.77], cloth: [0.45, 0.62, 0.42], name: "Cik Embun, herb seller", at: { walk: "east", from: 22, to: 62, carry: "basket" }, lines: [
    "Leaves for fever, roots for a broken heart. The roots cost more.", "I pick on the hill and sell at the palace. It’s all downhill after that."] },

  { id: "teh", who: "beras", tone: [0.76, 0.69, 0.62], cloth: [0.45, 0.6, 0.7], name: "Pak Teh, net mender", at: { xz: [343, -36], face: 0.2 }, act: "wind", lines: [
    "A net is a lot of holes tied together.", "The sea gives, the sea takes, and I sew.", "Hilir smells of fish. We say it smells of money."] },
  { id: "samad", who: "steward", tone: [0.84, 0.76, 0.69], cloth: [0.5, 0.6, 0.78], name: "Encik Samad, harbour master’s clerk", at: { xz: [409.38, -11.9], y: 0, face: 1.2 }, act: "idle", lines: [
    "Fish out, rice in. That’s Hilir in four words.", "Sell your rice here, Captain. The sea grows none.", "I count the boats at dusk. Some nights one is missing."] },
  { id: "limah", who: "dara", woman: true, tone: [0.84, 0.77, 0.7], cloth: [0.9, 0.7, 0.42], name: "Mak Teh", at: { xz: [329, -38.6], face: 1.6 }, act: "lay", lines: [
    "Turn them twice a day, or the flies get a feast.", "He mends, I dry, and between us we have never once been bored."] },
  { id: "daud", who: "jusuh", tone: [0.8, 0.72, 0.66], cloth: [0.4, 0.5, 0.6], name: "Seman, fisherman", at: { walk: "shore", from: 26, to: 52, carry: "basket" }, lines: [
    "Fish for the palace, before the sun finds it!", "The big boats stir up the bottom. We have to go further out every month."] },
  { id: "melati", who: "budin", tone: [0.9, 0.82, 0.76], cloth: [1, 0.62, 0.5], name: "Atan", at: { xz: [361, -33.5], face: 0.1 }, act: "idle", lines: [
    "I can hold my breath until the crab gives up.", "When I’m big I’ll have a ship. With a kitchen."] },

  { id: "jah", who: "melur", woman: true, tone: [0.9, 0.83, 0.77], cloth: [0.85, 0.5, 0.4], name: "Mak Jah, fish seller", at: { house: ["hilir", 2] }, act: "sell", sells: [["fish", 3, 2]], lines: [
    "Still wet from the sea. That’s not a promise, look at it.", "The clerk wants a tax, the cat wants a tail. I give the cat more."] },
  { id: "itam", who: "steward", tone: [0.74, 0.66, 0.59], cloth: [0.5, 0.56, 0.4], name: "Pak Itam, coconut seller", at: { house: ["hilir", 3] }, act: "sell", sells: [["coconut", 3, 1]], lines: [
    "Coconuts. They fall, I sell. Easy life, hard hat.", "Drink one before you sail. The sea is all water and none of it helps."] },
  { id: "yah", who: "dara", woman: true, tone: [0.88, 0.8, 0.74], cloth: [0.45, 0.65, 0.4], name: "Kak Yah, vegetable seller", at: { house: ["hilir", 4] }, act: "sell", lines: [
    "Kangkung, long beans, fern tips. All picked while you were asleep.", "Everyone here eats fish. Somebody has to sell them a leaf."] },
  { id: "salleh", who: "awang", tone: [0.88, 0.81, 0.74], cloth: [0.95, 0.95, 0.88], name: "Tok Salleh, headman of Hilir", at: { house: ["hilir", 0], spot: 0 }, act: "rest", lines: [
    "Upeh has the rich. Hilir has the fish. Ask me who sleeps better.", "When boats stay out past dark, the whole village sits here and says nothing."] },
  { id: "jenal", who: "beras", tone: [0.8, 0.72, 0.65], cloth: [0.55, 0.45, 0.35], name: "Pak Jenal", at: { house: ["hilir", 0], spot: 1 }, act: "rest", lines: [
    "I came to settle a quarrel about a net. That was before noon prayer yesterday.", "He talks, I agree, then we talk again."] },
  { id: "longsiti", who: "suri", woman: true, tone: [0.92, 0.85, 0.79], cloth: [0.6, 0.4, 0.55], name: "Mak Long, rope maker", at: { house: ["hilir", 24], spot: 0 }, act: "wind", lines: [
    "Coconut fibre, twisted twice. It holds a boat, so it will hold a husband.", "Come up out of the sun. The floor is cool here."] },
  { id: "paklong", who: "rempah", tone: [0.78, 0.7, 0.63], cloth: [0.4, 0.5, 0.62], name: "Pak Long, old fisherman", at: { house: ["hilir", 25], spot: 1 }, act: "rest", lines: [
    "Sixty years at sea. My knees still think the floor is moving.", "Red sky last night. Tie your boat twice."] },
  { id: "tipah", who: "melur", woman: true, tone: [0.95, 0.88, 0.82], cloth: [0.7, 0.35, 0.3], name: "Cik Tipah", at: { house: ["hilir", 8], spot: 1 }, act: "prep", lines: [
    "Slice it thin, or the pot tells everyone.", "If you smell burning, that’s next door."] },
  { id: "kiah", who: "suri", woman: true, tone: [0.84, 0.77, 0.7], cloth: [0.62, 0.55, 0.38], name: "Nek Kiah", at: { house: ["hilir", 11], spot: 0 }, act: "pound", lines: [
    "Black pepper, prawn paste, patience. Pound all three.", "Stand back. It jumps for the eyes."] },
  { id: "siah", who: "melur", woman: true, tone: [0.87, 0.8, 0.73], cloth: [0.4, 0.55, 0.7], name: "Siah", at: { house: ["hilir", 13], spot: 0 }, act: "wash", lines: [
    "Fishermen’s clothes. You wash them, and they still smell of work.", "The line is full, and look at that cloud."] },
  { id: "bakar", who: "jusuh", tone: [0.8, 0.73, 0.66], cloth: [0.5, 0.42, 0.32], name: "Bakar, boat mender", at: { house: ["hilir", 12], spot: 0 }, act: "chop", lines: [
    "A hole this small sank my uncle. Now I look for small holes.", "Bring her up on the sand and I’ll look at her. Bring cakes, I’ll look longer."] },
  { id: "andeh", who: "dara", woman: true, tone: [0.9, 0.82, 0.76], cloth: [0.85, 0.68, 0.45], name: "Mak Andeh", at: { house: ["hilir", 34], spot: 0 }, act: "feed", lines: [
    "Eat, eat. You’ll be curry by Friday, and you don’t even know it.", "Eleven chickens. This morning there were twelve. I’m watching that boy."] },
  { id: "enab", who: "melur", woman: true, tone: [0.93, 0.86, 0.8], cloth: [0.5, 0.72, 0.62], name: "Cik Enab", at: { house: ["hilir", 63], spot: 0 }, act: "sweep", lines: [
    "The back lane is quieter. You only hear the hammering, the chickens and my mother.", "I sweep it to there. After that it’s Dolah’s sand."] },
  { id: "dolah", who: "awang", tone: [0.82, 0.74, 0.67], cloth: [0.7, 0.5, 0.3], name: "Dolah", at: { house: ["hilir", 65], spot: 1 }, act: "eat", lines: [
    "Rice, salt fish, nobody calling me. Perfect.", "I’m not resting. I’m between two jobs."] },
  { id: "mahat", who: "rempah", tone: [0.82, 0.74, 0.67], cloth: [0.58, 0.62, 0.7], name: "Mahat, fish carrier", at: { walk: "shore", from: 28, to: 46, carry: "basket" }, lines: [
    "Fresh fish coming through! Smell it before you see it!", "From the boats to the drying racks, and back. I know every stone."] },
  { id: "biah", who: "dara", woman: true, tone: [0.9, 0.83, 0.77], cloth: [0.78, 0.45, 0.55], name: "Cik Biah", at: { walk: "shore", from: 50, to: 36, carry: "basket" }, lines: [
    "Going to the stalls. If I stop at every house I’ll get there tomorrow.", "Did you see my brother? Small, loud, wet."] },
  { id: "usop", who: "budin", tone: [0.88, 0.8, 0.74], cloth: [0.95, 0.7, 0.35], name: "Usop", at: { walk: "hilir", from: 6, to: 24 }, lines: [
    "I’m not running away. I’m running to somewhere else.", "Mak Andeh’s chicken followed me. It’s not my fault!"] },
  { id: "hamid", who: "jusuh", tone: [0.76, 0.68, 0.61], cloth: [0.46, 0.4, 0.5], name: "Hamid", at: { walk: "hilir", from: 32, to: 14, carry: "wood" }, lines: [
    "Posts for my new house. My wife chose the spot. Far from her mother.", "Every house here is built by the whole village. Mine is next."] },

  { id: "batin", who: "steward", tone: [0.7, 0.62, 0.55], cloth: [0.5, 0.42, 0.3], name: "Batin Galuh, who knows the forest", at: { house: ["balai", 1] }, act: "rest", lines: [
    "The forest isn’t thick. You only walk as if it were.", "We bring out rattan, resin and honey. The town sends back salt and noise.", "If you get lost, follow the water. All of it goes to Melaka in the end."] },
  { id: "dollah", who: "rempah", tone: [0.76, 0.68, 0.61], cloth: [0.6, 0.5, 0.42], name: "Dollah, woodcutter", at: { xz: [-63.4, -897.6], face: 0.8 }, act: "chop", lines: [
    "One tree a week. Any more and the forest stops talking to us.", "There’s a second axe, if your hands are bored.", "You hear that? No. Exactly. Something big is listening too."] },
  { id: "jantan", who: "awang", tone: [0.8, 0.72, 0.65], cloth: [0.55, 0.5, 0.4], name: "Jantan, rattan gatherer", at: { walk: "deep", from: 40, to: 6, carry: "wood" }, lines: [
    "Rattan on the shoulder, leeches on the ankles.", "Durians fall at night. Wear something on your head."] },

  ...PEOPLE
];
