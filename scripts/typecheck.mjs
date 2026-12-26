#!/usr/bin/env node
// Sandbox-safe workspace typecheck runner.
// Mirrors `turbo typecheck` (every workspace package that defines a
// `typecheck` script) but expands scripts and spawns the underlying Node
// shims directly, so it does not depend on `bun` being executable.
import { readFileSync, existsSync, readdirSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { join, resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");

function readJson(p) {
  return JSON.parse(readFileSync(p, "utf8"));
}

function workspaces() {
  const rootPkg = readJson(join(root, "package.json"));
  const dirs = [];
  for (const pattern of rootPkg.workspaces ?? []) {
    const base = pattern.replace(/\/\*$/, "");
    const dir = join(root, base);
    if (!existsSync(dir)) continue;
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (!entry.isDirectory()) continue;
      const pkgDir = join(dir, entry.name);
      if (existsSync(join(pkgDir, "package.json"))) dirs.push(pkgDir);
    }
  }
  return dirs.sort();
}

function findBin(cwd, name) {
  let dir = cwd;
  while (true) {
    const candidate = join(dir, "node_modules", ".bin", name);
    if (existsSync(candidate)) return candidate;
    if (dir === root || dir === dirname(dir)) break;
    dir = dirname(dir);
  }
  const rootCandidate = join(root, "node_modules", ".bin", name);
  return existsSync(rootCandidate) ? rootCandidate : null;
}

function runCommand(cwd, command, scripts, seen = new Set()) {
  const trimmed = command.trim();
  if (!trimmed) return true;
  const parts = trimmed.split(/\s+/);
  let [bin, ...args] = parts;

  // `bun run <script>` / `bun <script>` → expand the package script.
  if (bin === "bun") {
    if (args[0] === "run") args = args.slice(1);
    const name = args[0];
    if (!name || seen.has(name)) return true;
    if (!scripts?.[name]) {
      console.error(`[typecheck] unknown script "${name}" in ${cwd}`);
      return false;
    }
    seen.add(name);
    return runCommand(cwd, scripts[name], scripts, seen);
  }

  // `bun --cwd <dir> <cmd>` is not used by typecheck scripts.
  const binPath = findBin(cwd, bin);
  if (!binPath) {
    console.error(`[typecheck] could not resolve binary "${bin}" from ${cwd}`);
    return false;
  }
  let executable = binPath;
  let finalArgs = args;
  try {
    const head = readFileSync(binPath, "utf8").slice(0, 120);
    if (head.startsWith("#!") && head.includes("node")) {
      executable = process.execPath;
      finalArgs = [binPath, ...args];
    }
  } catch {
    // native binary or unreadable — spawn directly
  }
  const res = spawnSync(executable, finalArgs, { cwd, stdio: "inherit" });
  if (res.error) {
    console.error(`[typecheck] failed to spawn ${bin}: ${res.error.message}`);
    return false;
  }
  return res.status === 0;
}

function runScript(cwd, scriptName) {
  const pkg = readJson(join(cwd, "package.json"));
  const script = pkg.scripts?.[scriptName];
  if (!script) return null;
  // Split on `&&` outside of quotes (scripts here are simple chains).
  const commands = script.split(/\s*&&\s*/);
  const seen = new Set([scriptName]);
  for (const cmd of commands) {
    if (!runCommand(cwd, cmd, pkg.scripts, seen)) return false;
  }
  return true;
}

const targets = [];
for (const dir of workspaces()) {
  const pkg = readJson(join(dir, "package.json"));
  if (pkg.scripts?.typecheck) targets.push({ dir, name: pkg.name });
}

let failed = 0;
for (const t of targets) {
  console.log(`\n=== ${t.name} (typecheck) ===`);
  const ok = runScript(t.dir, "typecheck");
  if (ok !== true) {
    failed++;
    console.error(`✗ ${t.name} typecheck failed`);
  } else {
    console.log(`✓ ${t.name}`);
  }
}
if (failed > 0) {
  console.error(`\n${failed} package(s) failed typecheck`);
  process.exit(1);
}
console.log(`\nAll ${targets.length} package(s) passed typecheck`);
