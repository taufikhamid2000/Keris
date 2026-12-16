// Local to one clone, shared by its linked Git worktrees. No network or game files involved.
import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { mkdirSync, readFileSync, readdirSync, rmdirSync, unlinkSync, writeFileSync } from "node:fs";
import path from "node:path";

const git = (...args) => execFileSync("git", args, { encoding: "utf8" }).trim();
const root = git("rev-parse", "--show-toplevel");
const dir = path.resolve(git("rev-parse", "--git-common-dir"), "keris-claims");
const inbox = path.join(dir, "inbox");
const lock = path.join(dir, "busy");
const [action = "status", agent, ...args] = process.argv.slice(2);
const overlap = (a, b) => a === b || a.startsWith(b + "/") || b.startsWith(a + "/");

const agents = ["Claude", "Codex"];

function messages() {
  mkdirSync(inbox, { recursive: true });
  if (action === "note") {
    const [to, task, ...words] = args;
    const message = words.join(" ").trim();
    if (!agents.includes(to) || !task?.trim() || !message) throw Error("Use note <from> <to> <task> <message>.");
    const id = randomUUID();
    const note = { id, from: agent, to, task, message, sent: new Date() };
    writeFileSync(path.join(inbox, id + ".json"), JSON.stringify(note), { flag: "wx" });
    console.log(id);
    return;
  }

  const files = readdirSync(inbox).filter(name => name.endsWith(".json"));
  const read = name => JSON.parse(readFileSync(path.join(inbox, name), "utf8"));
  if (action === "ack") {
    const name = args[0] + ".json";
    if (args.length !== 1 || !files.includes(name) || read(name).to !== agent)
      throw Error("No pending note with that ID for " + agent + ".");
    unlinkSync(path.join(inbox, name));
    console.log("Acknowledged", args[0]);
    return;
  }
  const notes = files.map(read).filter(note => note.to === agent).sort((a, b) => a.sent.localeCompare(b.sent));
  console.log(JSON.stringify(notes, null, 2));
}

function run() {
  if (action !== "status" && !agents.includes(agent)) throw Error("Specify Claude or Codex.");
  if (["note", "inbox", "ack"].includes(action)) return messages();
  // one claim per checkout: an agent may hold several, one in each of its worktrees (a file per claim)
  const named = readdirSync(dir).filter(f => f.endsWith(".json"))
    .map(f => ({ name: f, claim: JSON.parse(readFileSync(path.join(dir, f), "utf8")) }));
  const claims = named.map(n => n.claim);
  if (action === "status") {
    console.log(claims.length ? JSON.stringify(claims, null, 2) : "No active claims.");
    return;
  }
  const mineNamed = named.find(n => n.claim.agent === agent && n.claim.root === root);
  const mine = mineNamed?.claim;
  if (action === "claim") {
    const [task, ...paths] = args;
    if (!task || !paths.length) throw Error("Provide a task ID and file or directory paths.");
    if (mine) throw Error("This checkout already has a claim.");
    const files = paths.map(p => {
      const rel = path.relative(root, path.resolve(p)).replaceAll("\\", "/").toLowerCase();
      if (!rel || rel.startsWith("..") || path.isAbsolute(rel) || /[*?]/.test(rel)) throw Error("Use literal paths inside the repo.");
      return rel;
    });
    for (const c of claims) {
      if (c.root === root || c.task === task || c.files.some(a => files.some(b => overlap(a, b))))
        throw Error("Conflict with " + c.agent + " on " + c.task + ". Check status.");
    }
    const file = path.join(dir, agent + "-" + task.replace(/[^A-Za-z0-9_-]/g, "_") + ".json");
    writeFileSync(file, JSON.stringify({ agent, root, task, files, since: new Date() }), { flag: "wx" });
  } else {
    if (!mine || args[0] !== mine.task) throw Error("Check agent, checkout and task ID.");
    const file = path.join(dir, mineNamed.name);
    if (action === "release") unlinkSync(file);
    else if (action === "build") {
      if (claims.some(c => c.build && c !== mine)) throw Error("Build already reserved.");
      writeFileSync(file, JSON.stringify({ ...mine, build: true }));
    } else throw Error("Use status, claim, build or release.");
  }
  console.log(action, agent, args[0]);
}

mkdirSync(dir, { recursive: true });
try {
  mkdirSync(lock);
  try { run(); } finally { rmdirSync(lock); }
} catch (error) {
  console.error(error.code === "EEXIST" ? "Coordination busy. Retry shortly." : error.message);
  process.exitCode = 1;
}
