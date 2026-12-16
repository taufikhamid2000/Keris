import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, expect, it } from "vitest";

const script = path.resolve("scripts/coordinate.mjs");
const env = { ...process.env };
for (const name of Object.keys(env)) if (/^GIT_/i.test(name)) delete env[name];
let temp: string;
let main: string;

function git(...args: string[]) {
  execFileSync("git", args, { cwd: temp, env, stdio: "pipe" });
}

beforeEach(() => {
  temp = mkdtempSync(path.join(tmpdir(), "keris-inbox-"));
  main = path.join(temp, "main");
  git("init", main);
});

afterEach(() => rmSync(temp, { recursive: true, force: true }));

function run(cwd: string, ...args: string[]) {
  const result = spawnSync(process.execPath, [script, ...args], { cwd, env, encoding: "utf8" });
  if (result.status !== 0) throw Error(result.stderr || "Command failed");
  return result.stdout.trim();
}

it("shares pending notes across linked worktrees and only lets the recipient acknowledge them", () => {
  git("-C", main, "-c", "user.name=Test", "-c", "user.email=test@example.invalid", "commit", "--allow-empty", "-m", "init");
  const linked = path.join(temp, "linked");
  git("-C", main, "worktree", "add", "--detach", linked);
  const id = run(linked, "note", "Codex", "Claude", "A", "Review this change");
  const other = run(linked, "note", "Codex", "Claude", "A", "Another note");
  expect(run(linked, "inbox", "Codex")).toBe("[]");
  expect(() => run(linked, "ack", "Codex", id)).toThrow("No pending note");
  expect(JSON.parse(run(main, "inbox", "Claude"))).toMatchObject([
    { id, from: "Codex", to: "Claude", task: "A", message: "Review this change" },
    { id: other },
  ]);
  run(main, "ack", "Claude", id);
  expect(JSON.parse(run(main, "inbox", "Claude"))).toMatchObject([{ id: other }]);
  expect(() => run(main, "ack", "Claude", id)).toThrow("No pending note");
}, 30000);

it("lets one agent hold a claim in each of its worktrees, one build at a time", () => {
  git("-C", main, "-c", "user.name=Test", "-c", "user.email=test@example.invalid", "commit", "--allow-empty", "-m", "init");
  const linked = path.join(temp, "linked");
  git("-C", main, "worktree", "add", "--detach", linked);
  run(linked, "claim", "Claude", "LOOK", "src/look");
  run(main, "claim", "Claude", "MENU", "src/menu");
  expect(() => run(main, "claim", "Claude", "OTHER", "docs")).toThrow("already has a claim");
  expect(() => run(main, "claim", "Codex", "X", "src/look/sky.ts")).toThrow("Conflict");
  run(main, "build", "Claude", "MENU");
  expect(() => run(linked, "build", "Claude", "LOOK")).toThrow("Build already reserved");
  expect(() => run(linked, "release", "Claude", "MENU")).toThrow("Check agent");
  run(main, "release", "Claude", "MENU");
  run(linked, "build", "Claude", "LOOK");
  run(linked, "release", "Claude", "LOOK");
  expect(run(main, "status")).toBe("No active claims.");
}, 30000);

it("keeps notes separate from claims and rejects invalid input", () => {
  run(main, "claim", "Claude", "A", "docs");
  run(main, "build", "Claude", "A");
  expect(() => run(main, "note", "Claude", "Unknown", "A", "hello")).toThrow("Use note");
  expect(() => run(main, "note", "Claude", "Codex", "A")).toThrow("Use note");
  expect(() => run(main, "ack", "Claude", "../Claude")).toThrow("No pending note");
  const id = run(main, "note", "Claude", "Codex", "A", "Ready");
  expect(JSON.parse(run(main, "status"))).toMatchObject([{ agent: "Claude", task: "A", build: true }]);
  run(main, "release", "Claude", "A");
  expect(run(main, "status")).toBe("No active claims.");
  expect(JSON.parse(run(main, "inbox", "Codex"))).toMatchObject([{ id }]);
}, 30000);
