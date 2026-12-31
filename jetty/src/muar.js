export const HOMES = [["besar", 1262, -207, 0.1], ["dapur", 1312, -206, -0.1], ["rumah", 1335, -209, -0.2], ["tinggi", 1318, -177, 3], ["nelayan", 1252, -174, 3.2], ["gudang", 1276, -174, 3.14], ["pondok", 1240, -204, 0.4], ["serambi", 1288, -209, 0], ["kecil", 1334, -178, 3.3], ["pondok", 1301, -174.5, 3], ["dapur", 1300, -222, 0.2], ["tinggi", 1280, -223, -0.2]];
export const PEOPLE = [
  { id: "indera", who: "steward", tone: [0.88, 0.8, 0.73], cloth: [0.66, 0.5, 0.3], name: "Encik Indera, keeper of the landing", at: { xz: [1289.38, -126.9], y: 0, face: 1.2 }, act: "idle", lines: [
    "Muar, Captain. Smaller than Melaka, and it smells better.", "Incense wood comes down our river from the hills. China burns it as fast as we can carry it.", "The strait bends here. Your robbers don’t come this far. Not enough to steal."] },
  { id: "jati", who: "jusuh", tone: [0.74, 0.66, 0.59], cloth: [0.5, 0.42, 0.34], name: "Jati, incense wood gatherer", at: { xz: [1279, -166.6], face: 0.4 }, act: "chop", lines: [
    "A sick tree makes the sweet wood. You smell it before you find it.", "Up the river, over a short piece of land, and down another. Pull your boat across and you’re in Pahang.", "Ten trees cut, one with resin. That is why it costs so much."] },
  { id: "saodah", who: "dara", woman: true, tone: [0.9, 0.83, 0.76], cloth: [0.7, 0.45, 0.5], name: "Mak Saodah", at: { xz: [1311, -169.5], face: 0.2 }, act: "lay", lines: [
    "Cloth! Did you bring cloth? The traders sell it all before it gets to us.", "Everyone sails past. You stopped. Sit, the fish is nearly dry."] },
  { id: "kundur", who: "awang", tone: [0.84, 0.77, 0.7], cloth: [0.9, 0.92, 0.85], name: "Tok Kundur", at: { xz: [1294.5, -186], face: 0.3 }, act: "rest", lines: [
    "They say our old Sultan sleeps upriver, at Pagoh. I was there when they carried him past.", "If trouble ever comes to Melaka, people will come here. Rivers remember the way inland."] },
  { id: "ros", who: "melur", woman: true, tone: [0.9, 0.83, 0.76], cloth: [0.8, 0.55, 0.35], name: "Cik Ros", at: { xz: [1305.5, -198], face: 2.6 }, act: "sweep", lines: [
    "Sweep the leaves, the tree drops more. We understand each other by now.", "Melaka is where everybody shouts. Here I can hear my own broom."] },
  { id: "tahir", who: "rempah", tone: [0.78, 0.7, 0.63], cloth: [0.45, 0.5, 0.36], name: "Tahir, boatman", at: { walk: "muar", from: 11, to: 3, carry: "wood" }, lines: [
    "This wood goes to the landing. My back goes to bed.", "Up the river takes three days. Down takes one, and no paddling."] },
  { id: "nenek", who: "suri", woman: true, tone: [0.92, 0.85, 0.79], cloth: [0.55, 0.42, 0.5], name: "Nek Yam", at: { xz: [1322, -199], face: 0.2 }, act: "wind", lines: [
    "Sit where I can see you. My eyes stop at the fence.", "My son is in Melaka. He says he’ll be back when the wind turns. Which wind, he didn’t say."] },
  { id: "kechil", who: "budin", tone: [0.86, 0.79, 0.73], cloth: [0.6, 0.8, 0.5], name: "Kechil", at: { walk: "muar", from: 1, to: 10 }, lines: [
    "Is that your ship? Can I steer it? Just once?", "I counted nine sails today. Yours is the only one that came in."] },
  { id: "bibah", who: "budin", tone: [0.92, 0.85, 0.79], cloth: [0.9, 0.55, 0.4], name: "Leman", at: { walk: "landing", from: 0, to: 3 }, lines: [
    "I’m guarding the jetty. From crabs, mostly.", "Kechil says he counted nine sails. He can only count to six."] }
];
