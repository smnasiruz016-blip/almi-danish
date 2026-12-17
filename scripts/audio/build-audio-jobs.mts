// RR-445 · the list of listening clips to pre-render ONCE (scripts/audio/render-edge.py reads it). Built in TypeScript
// because a practice clip is named by the item's stableItemId (src/lib/dk/items.ts).
//
//   npx tsx scripts/audio/build-audio-jobs.mts      → scripts/audio/audio-jobs.json
//
// Voices (free Edge, edge-tts, no key): da-DK-JeppeNeural (male) and da-DK-ChristelNeural (female), the only two Danish
// voices Edge offers. A third or fourth speaker in a scene reuses a voice at a lower pitch to stay distinguishable.
//
// Speaker labels are NEVER spoken. 56 of the 60 transcripts are one voice (announcements, messages, talks), spoken
// exactly as written. 4 are scenes whose turns are introduced by a label written INLINE ("Kunde: … Ekspedient: …").
// Those labels are listed here BY HAND (checked against every sentence-start "Word:" in all 60 transcripts), each mapped
// to a voice; the text is split at those labels only, and an unlisted scene with a label fails the build.
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { getItems, stableItemId } from "../../src/lib/dk/items";

const JEPPE = "da-DK-JeppeNeural";
const CHRISTEL = "da-DK-ChristelNeural";
type Turn = { voice: string; pitch: number; text: string };
type Job = { name: string; out: string; url: string; rate: number; turns: Turn[]; kind: "practice"; title: string };

// Pace by exam level: Prøve i Dansk 1 slowest, Studieprøven at normal speed.
const RATE: Record<string, number> = { PD1: -10, PD2: -8, PD3: -5, STUDIEPROVEN: 0 };

// label → [voice, pitch offset in Hz]
const DIALOGUES: Record<string, Record<string, [string, number]>> = {
  "At the bakery": { Kunde: [JEPPE, 0], Ekspedient: [CHRISTEL, 0] },
  "Debate on tuition": { Ordstyrer: [CHRISTEL, 0], "Debattør A": [JEPPE, 0], "Debattør B": [CHRISTEL, -14] },
  "Discussion on statistics": { Interviewer: [CHRISTEL, 0], Forsker: [JEPPE, 0] },
  "Speakers and views": { Ordstyrer: [CHRISTEL, 0], Anders: [JEPPE, 0], Beate: [CHRISTEL, -14], Christian: [JEPPE, -14] },
};

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
function splitDialogue(text: string, labels: Record<string, [string, number]>): Turn[] {
  const names = Object.keys(labels).sort((a, b) => b.length - a.length);
  const re = new RegExp(`(?:^|(?<=[.!?…]\\s))(${names.map(esc).join("|")}):\\s*`, "g");
  const marks = [...text.matchAll(re)];
  if (!marks.length || marks[0].index !== 0) throw new Error(`scene does not start with a known label: ${text.slice(0, 40)}`);
  return marks.map((m, i) => {
    const [voice, pitch] = labels[m[1]];
    const end = i + 1 < marks.length ? marks[i + 1].index : text.length;
    return { voice, pitch, text: text.slice(m.index + m[0].length, end).trim() };
  });
}

const jobs: Job[] = [];
const seenIds = new Set<string>();
for (const it of getItems({}).filter((i) => i.skill === "LISTENING")) {
  const id = stableItemId(it);
  if (seenIds.has(id)) throw new Error(`duplicate practice id ${id}`);
  seenIds.add(id);
  const text = String((it.payload as { transcript?: string }).transcript ?? "").trim();
  if (!text) throw new Error(`${it.title}: no transcript`);
  if (!DIALOGUES[it.title] && /(?:^|[.!?]\s+)[A-ZÆØÅ][\wæøåÆØÅ]*(?: [A-Z])?:/.test(text)) throw new Error(`${it.title}: looks like a labelled scene but is not listed`);
  const turns = DIALOGUES[it.title]
    ? splitDialogue(text, DIALOGUES[it.title])
    : [{ voice: parseInt(id.slice(-1), 36) % 2 ? JEPPE : CHRISTEL, pitch: 0, text }];
  jobs.push({ kind: "practice", title: it.title, name: id, out: `public/audio/dk/practice/${id}.mp3`, url: `/audio/dk/practice/${id}.mp3`, rate: RATE[it.exam] ?? 0, turns });
}
const used = Object.keys(DIALOGUES).filter((t) => jobs.some((j) => j.title === t));
if (used.length !== Object.keys(DIALOGUES).length) throw new Error(`a dialogue title was not found: ${Object.keys(DIALOGUES).filter((t) => !used.includes(t))}`);
for (const j of jobs) for (const t of j.turns) if (/^(Kunde|Ekspedient|Ordstyrer|Debattør [AB]|Interviewer|Forsker|Anders|Beate|Christian):/.test(t.text)) throw new Error(`${j.title}: a label would be spoken`);
writeFileSync(join(process.cwd(), "scripts", "audio", "audio-jobs.json"), JSON.stringify(jobs, null, 2) + "\n");
console.log(`${jobs.length} clips (scenes ${used.length}, turns ${jobs.filter((j) => j.turns.length > 1).map((j) => j.turns.length).join("/")}; Jeppe-led ${jobs.filter((j) => j.turns[0].voice === JEPPE).length}, Christel-led ${jobs.filter((j) => j.turns[0].voice === CHRISTEL).length})`);
