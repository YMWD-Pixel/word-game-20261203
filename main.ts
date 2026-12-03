// Vowel Heist — hand-in program.
//
// Copies the playable game (game/) and its screenshots (screenshots/) from
// this repository into the output directory, then writes dossier.json there
// with the dossier library in vendor/. The gate scorer rebuilds the same
// dossier from the same files and requires a byte-for-byte match, so this
// program does no editing, filtering or renaming of its own: what is in the
// repository is exactly what is handed in.
//
// Run it with plain Node 22+ (type stripping, no build, no install):
//
//   MAKEFUN_OUTPUT_DIR=/tmp/out node main.ts
//
// Outside the grader MAKEFUN_OUTPUT_DIR stands in for /output; when the
// variable is unset the program writes to /output, as the grader expects.

import { copyFileSync, existsSync, lstatSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-game.ts";

// The repository root is the directory this file lives in, so the program
// works no matter which directory it is started from.
const REPO_ROOT = dirname(fileURLToPath(import.meta.url));

// The grader hands the program a writable /output; a local run points it
// somewhere harmless with MAKEFUN_OUTPUT_DIR instead.
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR || "/output";

// The caps the gate scorer hands buildDossier from its gate.json. Passing
// the same caps here means a dossier this program writes is the dossier
// the scorer rebuilds; a tighter cap here would fail a hand-in the gate
// would accept, and a looser one would hide a failure until grading.
const DOSSIER_CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

const GAME_DIR_NAME = "game";
const SHOTS_DIR_NAME = "screenshots";
const DOSSIER_FILE_NAME = "dossier.json";

// Copy one directory tree, regular files and directories only. A symbolic
// link is refused outright: the gate rejects symlinks under game/, so a
// hand-in that silently followed one could ship files the gate then refuses.
function copyTree(sourceDir: string, targetDir: string): number {
  if (!existsSync(sourceDir) || !statSync(sourceDir).isDirectory()) {
    throw new Error(`missing source directory: ${sourceDir}`);
  }
  mkdirSync(targetDir, { recursive: true });
  let copied = 0;
  for (const name of readdirSync(sourceDir).sort()) {
    const from = join(sourceDir, name);
    const to = join(targetDir, name);
    const info = lstatSync(from);
    if (info.isSymbolicLink()) {
      throw new Error(`refusing to copy symbolic link: ${from}`);
    }
    if (info.isDirectory()) {
      copied += copyTree(from, to);
    } else if (info.isFile()) {
      copyFileSync(from, to);
      copied += 1;
    } else {
      throw new Error(`refusing to copy special file: ${from}`);
    }
  }
  return copied;
}

function countFiles(dir: string): number {
  let total = 0;
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    total += lstatSync(path).isDirectory() ? countFiles(path) : 1;
  }
  return total;
}

function main(): void {
  mkdirSync(OUTPUT_DIR, { recursive: true });

  // Clear any previous hand-in first: buildDossier reads whatever sits in
  // the output directory, so a file deleted from the repository would
  // otherwise survive in a re-run and be handed in (and judged) as if it
  // were still part of the game. Only the two directories this program
  // owns are removed; anything else in the output directory is left alone.
  for (const dirName of [GAME_DIR_NAME, SHOTS_DIR_NAME]) {
    rmSync(join(OUTPUT_DIR, dirName), { recursive: true, force: true });
  }

  const gameFiles = copyTree(join(REPO_ROOT, GAME_DIR_NAME), join(OUTPUT_DIR, GAME_DIR_NAME));
  const shotFiles = copyTree(join(REPO_ROOT, SHOTS_DIR_NAME), join(OUTPUT_DIR, SHOTS_DIR_NAME));

  // buildDossier reads game/ and screenshots/ back out of the output
  // directory and throws (DossierError) on anything it refuses, so a
  // broken hand-in fails here with a named cap instead of at grading.
  const dossier = buildDossier(OUTPUT_DIR, DOSSIER_CAPS);
  const dossierPath = join(OUTPUT_DIR, DOSSIER_FILE_NAME);
  writeFileSync(dossierPath, dossier);

  const dossierBytes = statSync(dossierPath).size;
  const shotNames = readdirSync(join(OUTPUT_DIR, SHOTS_DIR_NAME)).sort().join(", ");
  console.log(`handed in ${gameFiles} game files and ${shotFiles} screenshots (${shotNames})`);
  console.log(`wrote ${dossierPath} (${dossierBytes} bytes, ${countFiles(join(OUTPUT_DIR, GAME_DIR_NAME))} files under game/)`);
}

try {
  main();
} catch (error) {
  console.error(`hand-in failed: ${error instanceof Error ? error.message : String(error)}`);
  process.exit(1);
}
