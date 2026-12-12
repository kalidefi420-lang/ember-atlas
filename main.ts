// Ember Atlas — entry program for the roguelike deckbuilder bounty.
// Copies game/ and screenshots/ next to this file into the output
// directory (MAKEFUN_OUTPUT_DIR, else /output) and writes dossier.json
// with the kit's buildDossier. Paths resolve from this file's location,
// never from the working directory, so the grader can run it anywhere.
import { cpSync, mkdirSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-game.ts";

const root = dirname(fileURLToPath(import.meta.url));
const out = resolve(process.env.MAKEFUN_OUTPUT_DIR ?? "/output");

// The scorer's caps: only text_max_bytes shapes the dossier bytes; the
// rest refuse an entry that is over a limit instead of trimming it.
const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

// V3 top-10 attack (Dec 13, after round 1 ranked 5600/8608): 9-floor
// run, Ember Chain, potions, card rarity, battle log, boss phase II,
// named relics, painted card art and mid-run screenshot staging.
// Fail loudly here rather than at the gate if the screenshots are wrong.
const shotNames = readdirSync(join(root, "screenshots"))
  .filter((n) => !n.startsWith(".") && /\.(jpe?g|png)$/i.test(n)).sort();
if (shotNames.length < 3 || shotNames.length > 4) {
  throw new Error(`Ember Atlas: screenshots/ must hold 3 or 4 images, found ${shotNames.length}`);
}
mkdirSync(out, { recursive: true });
for (const part of ["game", "screenshots"]) {
  cpSync(join(root, part), join(out, part), { recursive: true });
}
const dossier = buildDossier(out, caps);
writeFileSync(join(out, "dossier.json"), dossier);
console.log(`Ember Atlas v3: game/ + ${shotNames.length} screenshot(s) [${shotNames.join(", ")}] + dossier.json (${dossier.length} bytes) -> ${out}`);
