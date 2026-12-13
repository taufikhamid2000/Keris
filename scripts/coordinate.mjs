// Local to one clone, shared by its linked Git worktrees. No network or game files involved.
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, readdirSync, rmdirSync, unlinkSync, writeFileSync } from "node:fs";
import path from "node:path";

const git = (...args) => execFileSync("git", args, { encoding: "utf8" }).trim();
const root = git("rev-parse", "--show-toplevel");
const dir = path.resolve(git("rev-parse", "--git-common-dir"), "keris-claims");
const lock = path.join(dir, "busy");
const [action = "status", agent, ...args] = process.argv.slice(2);
const overlap = (a, b) => a === b || a.startsWith(b + "/") || b.startsWith(a + "/");

function run() {
  const claims = readdirSync(dir).filter(f => f.endsWith(".json"))
    .map(f => JSON.parse(readFileSync(path.join(dir, f), "utf8")));
  if (action === "status") {
    console.log(claims.length ? JSON.stringify(claims, null, 2) : "No active claims.");
    return;
  }
  if (!["Claude", "Codex"].includes(agent)) throw Error("Specify Claude or Codex.");
  const file = path.join(dir, agent + ".json");
  const mine = claims.find(c => c.agent === agent);
  if (action === "claim") {
    const [task, ...paths] = args;
    if (!task || !paths.length) throw Error("Provide a task ID and file or directory paths.");
    if (mine) throw Error("Agent already has a claim.");
    const files = paths.map(p => {
      const rel = path.relative(root, path.resolve(p)).replaceAll("\\", "/").toLowerCase();
      if (!rel || rel.startsWith("..") || path.isAbsolute(rel) || /[*?]/.test(rel)) throw Error("Use literal paths inside the repo.");
      return rel;
    });
    for (const c of claims) {
      if (c.root === root || c.task === task || c.files.some(a => files.some(b => overlap(a, b))))
        throw Error("Conflict with " + c.agent + " on " + c.task + ". Check status.");
    }
    writeFileSync(file, JSON.stringify({ agent, root, task, files, since: new Date() }), { flag: "wx" });
  } else {
    if (!mine || mine.root !== root || args[0] !== mine.task) throw Error("Check agent, checkout and task ID.");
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
