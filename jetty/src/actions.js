const move = { up: "Jump", dash: "Sprint" };
const speed = { up: null, dash: "Sprint" };
const fight = { up: "Dodge", dash: "Strike", retreat: true };
const guns = { up: null, dash: "Fire" };
const none = { up: null, dash: null };

export function primaryActions(mode) {
  if (!mode || mode.name === "ride") return move;
  if (mode.steady) return none;
  if (mode.name === "helm") return guns;
  if (mode.name === "fight") return mode.out ? none : fight;
  if (mode.name === "swim" || mode.name === "row" || mode.name === "ship") return speed;
  return none;
}
