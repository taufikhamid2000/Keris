const { PI, hypot } = Math;
export const DAY = 240;
export const NODES = {
  west: { at: [-49, -158], to: ["loom"] },
  loom: { at: [-44.6, -165.6], to: ["west", "meals", "far"] },
  far: { at: [-44.6, -174.2], to: ["loom", "store"] },
  store: { at: [-49.7, -174.4], to: ["far"] },
  meals: { at: [-37, -168.4], to: ["loom", "mid"] },
  mid: { at: [-30, -165], to: ["meals", "kitchen"] },
  kitchen: { at: [-22, -164.4], to: ["mid", "well"] },
  well: { at: [-15.2, -165.1], to: ["kitchen", "women"] },
  women: { at: [-9, -169.8], to: ["well", "wash", "east"] },
  wash: { at: [-8.4, -166.4], to: ["women"] },
  east: { at: [0.4, -168.2], to: ["women", "men", "block"] },
  block: { at: [3.4, -166], to: ["east"] },
  men: { at: [9.5, -168.8], to: ["east"] }
};
const spot = (node, at, face, via = [], y) => ({ node, at, face, via, y }), W = [[-9, -171.6], [-9, -176.2]], M = [[9.5, -169.6], [9.5, -174.2]], T = [[-37, -170], [-37, -172.6]], K = [[-22, -166.8]];
export const SPOTS = {
  fire1: spot("kitchen", [-24.5, -168.95], PI, [...K, [-24.3, -168]]),
  fire2: spot("kitchen", [-22, -168.95], PI, K),
  fire3: spot("kitchen", [-19.7, -168.95], PI, [...K, [-21, -168.4]]),
  prep: spot("kitchen", [-19.3, -167.1], PI, [...K, [-20.4, -167]]),
  jars: spot("kitchen", [-25.55, -167.6], -PI / 2, [...K, [-24, -167.4]]),
  well: spot("well", [-12, -165.4], 0, [[-13.6, -166.4]]),
  wash1: spot("wash", [-9.35, -164.2], -PI / 2, [[-8.7, -165]]),
  wash2: spot("wash", [-10.3, -163.2], PI, [[-8.6, -164.8], [-8.5, -163.4], [-9.2, -162.1], [-10.2, -162.3]]),
  mortar: spot("well", [-15.6, -167.8], PI, []),
  loom: spot("loom", [-47.45, -166], -PI / 2, [[-45.6, -166]]),
  thread: spot("loom", [-47.6, -164.85], PI * 0.75, [[-45.6, -165]]),
  store: spot("store", [-50.1, -179.2], -PI / 2, [[-49.7, -176], [-49.7, -178.3]]),
  sweep1: spot("mid", [-31.6, -162.4], -0.7),
  sweep2: spot("meals", [-40.4, -168.4], 2.2),
  sweep3: spot("women", [-3.6, -170.4], 1.4, [[-7, -170.2]]),
  block: spot("block", [1.8, -162.85], 0, [[3.1, -164.4], [2.4, -163.5]]),
  stack: spot("kitchen", [-28.75, -170.4], PI / 2, [[-28.4, -164.8], [-29, -168]]),
  pile: spot("block", [3.65, -163.9], PI / 2),
  bench1: spot("east", [-1.7, -164.6], 2.6, [[-1.7, -166.4]], 0.45),
  bench2: spot("east", [-0.4, -164.6], -2.6, [[-0.4, -166.4]], 0.45),
  hens: spot("east", [-1.9, -168.3], -1.9),
  t1a: spot("meals", [-40.1, -174.8], PI / 2, [...T, [-40.1, -173.2]]),
  t1b: spot("meals", [-38.3, -174.8], -PI / 2, [...T, [-37.6, -174]]),
  t1c: spot("meals", [-39.2, -175.7], 0, [...T, [-37.1, -175.7]]),
  t2a: spot("meals", [-35.7, -174.8], PI / 2, [...T, [-36.4, -174]]),
  t2b: spot("meals", [-33.9, -174.8], -PI / 2, [...T, [-33.9, -173.2]]),
  t2c: spot("meals", [-34.8, -175.7], 0, [...T, [-36.9, -175.7]]),
  w1: spot("women", [-12.9, -178.5], 0, [...W, [-12.6, -176.7]]),
  w2: spot("women", [-11, -178.5], 0, [...W, [-11, -176.7]]),
  w3: spot("women", [-7, -178.5], 0, [...W, [-7, -176.7]]),
  m1: spot("men", [6.1, -176.5], 0, [...M, [6.3, -174.7]]),
  m2: spot("men", [8, -176.5], 0, [...M, [8, -174.7]]),
  m3: spot("men", [11, -176.5], 0, [...M, [11, -174.7]])
};
export function route(from, to, lane, start) {
  const queue = [[from.node]], seen = new Set([from.node]);
  let way = queue[0];
  while (queue.length) {
    way = queue.shift();
    if (way.at(-1) === to.node) break;
    for (const n of NODES[way.at(-1)].to) if (!seen.has(n)) {
      seen.add(n);
      queue.push([...way, n]);
    }
  }
  const mids = from.node === to.node ? [] : way.map((n) => NODES[n].at.map((v) => v + lane));
  const back = [...from.via].reverse(), there = [...to.via];
  while (from.node === to.node && back.length && there.length && hypot(back.at(-1)[0] - there[0][0], back.at(-1)[1] - there[0][1]) < 0.01 && hypot((back.at(-2) ?? [99])[0] - (there[1] ?? [98])[0], (back.at(-2) ?? [0, 99])[1] - (there[1] ?? [0, 98])[1]) < 0.01) back.pop(), there.shift();
  return [start, ...back, ...mids, ...there, to.at];
}
const LADIES = { who: "dara", woman: true };
export const FOLK = [
  { ...LADIES, tone: [0.92, 0.86, 0.8], cloth: [0.75, 0.5, 0.42], name: "Mak Kembang, head cook", day: [[0, "fire1", "stir"], [96, "fire2", "stir"], [138, "t2a", "eat", "tray"], [180, "bench2", "rest"], [226, "fire1", "stir"]], lines: {
    stir: ["Rice for forty, and somebody always wants more.", "Tamarind goes in last. Too early and the fish falls apart.", "Mind the fires. The hall gets its food first, then we eat."],
    eat: ["I cooked it, so I know which piece to take.", "Sit. Nobody leaves my kitchen hungry."],
    rest: ["Let me sit. The pots can watch themselves for a while."],
    walk: ["Careful, this is hot.", "Come through, but don’t touch the pots."] } },
  { who: "melur", woman: true, tone: [1, 0.96, 0.92], cloth: [0.6, 0.85, 0.7], name: "Dayang Seri", day: [[0, "prep", "prep"], [64, "t1a", "eat", "tray"], [126, "wash1", "wash", "basket"], [188, "w1", "sleep"]], lines: {
    prep: ["Long beans, turmeric, ginger. Tomorrow, the same again.", "I can do this with my eyes shut. Mak Kembang says please don’t."],
    eat: ["Right hand, small bites, and leave the last fish for Tok Wan."],
    wash: ["The Sultan’s guests spill more than children do.", "Cold water, then sun, if the sun ever comes out."],
    walk: ["The hall is waiting for nobody today. Still, I walk fast."] } },
  { who: "suri", woman: true, tone: [0.96, 0.92, 0.88], cloth: [0.95, 0.7, 0.45], name: "Dayang Limah", day: [[0, "fire2", "stir"], [66, "t1b", "eat", "tray"], [122, "fire3", "stir"], [166, "thread", "wind"], [218, "fire2", "stir"]], lines: {
    stir: ["Keep stirring or the coconut milk splits.", "This pot is older than I am."],
    eat: ["The best part of the day, and the shortest."],
    wind: ["Red for the border, gold for the pattern. Don’t tangle them."],
    walk: ["So much to do, and only two hands."] } },
  { ...LADIES, tone: [0.84, 0.77, 0.7], cloth: [0.42, 0.5, 0.85], name: "Mak Intan, weaver", day: [[0, "loom", "weave"], [60, "t1c", "eat"], [122, "loom", "weave"], [186, "w3", "sleep"]], lines: {
    weave: ["I lean back and the threads go tight. My own back is half the loom.", "One hand’s width a day. This cloth began before the rains.", "Silk from China, dye from here. The patience is mine."],
    eat: ["Wash your hands well. Turmeric never leaves silk."],
    walk: ["My knees remember every cloth I ever made."] } },
  { who: "melur", woman: true, tone: [0.86, 0.8, 0.74], cloth: [0.95, 0.55, 0.6], name: "Dayang Puspa", day: [[0, "wash1", "wash"], [62, "t2a", "eat"], [126, "mortar", "pound"], [172, "wash2", "wash", "basket"]], lines: {
    wash: ["This red cloth hung behind the throne. Please don’t splash.", "The well never runs dry, thank God."],
    pound: ["Pound, turn, pound. That is how rice loses its coat.", "You hear that thump? That is supper on its way."],
    eat: ["We share the tray. It tastes better that way."],
    walk: ["Mind the wet stones by the well."] } },
  { who: "rempah", folds: true, tone: [0.86, 0.8, 0.76], cloth: [0.55, 0.5, 0.45], name: "Pak Leman, woodcutter", day: [[0, "block", "chop"], [34, "stack", "lay", "wood"], [70, "t2b", "eat"], [120, "block", "chop"], [168, "pile", "lay", "wood"], [180, "m1", "sleep"]], lines: {
    chop: ["Stand back a little. Chips fly.", "Three fires, all day long. I feed them, they feed us."],
    lay: ["Dry wood at the bottom, wet wood on top."],
    eat: ["A man who cuts wood is allowed a second helping."],
    walk: ["Coming through. Wood on the shoulder!"] } },
  { who: "jusuh", tone: [0.95, 0.88, 0.82], cloth: [0.5, 0.62, 0.55], name: "Dolah, water carrier", day: [[0, "well", "draw"], [28, "jars", "pour", "pails"], [50, "well", "draw", "pails"], [82, "jars", "pour", "pails"], [104, "well", "draw", "pails"], [132, "t1a", "eat"], [166, "well", "draw"], [184, "jars", "pour", "pails"], [198, "bench1", "rest"]], lines: {
    draw: ["Twenty trips a day. I count them so I don’t think about them.", "Sweet water, this. The wells by the beach taste of salt."],
    pour: ["Full by the morning, empty by noon."],
    eat: ["Rice first. Talk later."],
    rest: ["Five breaths of rest. Then back to the well."],
    walk: ["Water coming! Don’t make me spill it."] } },
  { who: "steward", tone: [0.95, 0.9, 0.86], cloth: [0.9, 0.62, 0.35], name: "Tok Wan, keeper of the store", day: [[0, "store", "scoop"], [46, "prep", "rest", "basket"], [84, "store", "scoop"], [134, "t1b", "eat"], [172, "store", "scoop"]], lines: {
    scoop: ["Rice from Java and Siam, measured in and measured out.", "Every coconut in here is counted. Yes, that one too."],
    eat: ["If the bins are full, I eat in peace."],
    rest: ["In the last Sultan’s time I carried these sacks myself."],
    walk: ["Rice for the kitchen. Counted twice."] } },
  { who: "beras", tone: [0.82, 0.75, 0.7], cloth: [0.62, 0.55, 0.42], name: "Tok Usin, sweeper", day: [[0, "sweep3", "sweep"], [44, "sweep1", "sweep"], [90, "sweep2", "sweep"], [128, "t2b", "eat"], [160, "m2", "sleep"]], lines: {
    sweep: ["The hens undo my work as fast as I do it.", "I sweep by the back steps first. Great men look at their feet."],
    eat: ["Sit, eat, and keep your crumbs on the mat."],
    walk: ["One yard, one broom, thirty years."] } },
  { who: "budin", tone: [0.95, 0.9, 0.85], cloth: [0.6, 0.8, 1], name: "Kasim, kitchen boy", day: [[0, "m3", "sleep"], [34, "hens", "feed"], [68, "t2c", "eat"], [128, "hens", "feed"], [172, "mortar", "pound"], [204, "m3", "sleep"]], lines: {
    feed: ["That brown hen is the Sultan’s favourite. I made that up.", "Come, come! They only like me when I have rice."],
    pound: ["Mak Kembang says pounding makes your arms strong. Look!"],
    eat: ["I got the crispy rice from the bottom of the pot!"],
    walk: ["I’m allowed to run errands, not to run."] } }
];
