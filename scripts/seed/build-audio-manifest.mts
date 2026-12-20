// RR-489 · writes the list of every sound of the 2026 mocks, word for word from the packs, for render-audio.py.
//
//   npx tsx scripts/seed/build-audio-manifest.mts <manifest.json>
//   python scripts/seed/render-audio.py <manifest.json> public/audio/dk/pack2026
//
// Runs on the author's computer only, once. Nothing speaks on the site.
import { writeFileSync } from "node:fs";
import { packClips } from "../../src/lib/dk/pack-2026";

const out = Object.fromEntries([...packClips()].map(([id, lines]) => [id, lines.map((l) => ({ voice: l.voice, pitch: "+0Hz", rate: "+0%", text: l.text }))]));
writeFileSync(process.argv[2], JSON.stringify(out));
console.log(`${Object.keys(out).length} clips, ${Object.values(out).flat().reduce((n, l) => n + l.text.length, 0)} characters`);
