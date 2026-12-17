// RR-450 gate (AlmiDanish, 17 Dec 2026): the writing counter and the writing target use the SAME unit, words.
//
//   W1 COUNTER  every component that shows a writing band counts with countWords() and labels both sides BAND_UNIT
//               ("words"); none counts text.length against a band, none says "characters" next to one
//   W2 ITEMS    every productive item in the bank: each WRITING task has a band, the band is a plausible WORD range
//               (20 ≤ min < max ≤ 600) and rises with the level (PD1 ≤ PD2 ≤ PD3 ≤ Studieprøven by max); speaking
//               tasks carry no writing band
//   W3 COUNT    countWords() counts words: spaces, new lines and punctuation behave as a learner expects; RR-456: a word
//               must contain a letter or a digit, so a lone dash, dot or bullet is not a word
//   W4 FLOOR    RR-456: the 20-character AI floor counts real words only, the same on the server route, the composer and
//               the mock runner (gradableLength + MIN_GRADE_CHARS; no raw text.length / response.length against 20)
//
//   npx tsx scripts/gates/rr450-word-counter.mts              → GREEN or RED with the rule that failed
//   npx tsx scripts/gates/rr450-word-counter.mts --red=all    → each injected fault must turn the gate RED by its own rule
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { BAND_UNIT, MIN_GRADE_CHARS, countWords, gradableLength } from "../../src/lib/dk/length";

const ROOT = join(import.meta.dirname, "..", "..");
const rd = (p: string) => readFileSync(join(ROOT, p), "utf8").replace(/\r\n/g, "\n");
const SHOW = ["src/components/dk/ProductiveComposer.tsx", "src/components/dk/MockFormRunner.tsx"];
const FLOOR = [...SHOW, "src/app/api/dk/grade/route.ts"];

interface Item { title: string; exam: string; skill: string; taskType: string; payload?: { charBand?: { min: number; max: number }; minSeconds?: number } }
interface World { files: Map<string, string>; items: Item[]; unit: string; count: (s: string) => number; floor: (s: string) => number; min: number }

function load(): World {
  const files = new Map(FLOOR.map((p) => [p, rd(p)] as [string, string]));
  const items: Item[] = [];
  for (const f of readdirSync(join(ROOT, "src/data/items"))) {
    const j = JSON.parse(rd(`src/data/items/${f}`));
    items.push(...((Array.isArray(j) ? j : j.items ?? []) as Item[]));
  }
  return { files, items, unit: BAND_UNIT, count: countWords, floor: gradableLength, min: MIN_GRADE_CHARS };
}

const ORDER = ["PD1", "PD2", "PD3", "STUDIEPROVEN"];

function check(w: World): [string, string][] {
  const bad: [string, string][] = [];
  if (w.unit !== "words") bad.push(["W1", `BAND_UNIT is "${w.unit}", not "words"`]);
  for (const [p, s] of w.files) {
    if (!SHOW.includes(p)) continue;
    if (!/charBand/.test(s)) { bad.push(["W1", `${p} no longer shows the band — update this gate`]); continue; }
    if (!/countWords\(/.test(s)) bad.push(["W1", `${p} shows a writing band but does not count with countWords()`]);
    // (text.length is fine elsewhere: the AI's own 20-character minimum is a different rule, not the length target)
    for (const line of s.split("\n")) if (/\btext(\.trim\(\))?\.length\b/.test(line) && /charBand|BAND_UNIT|characters|inBand|Count\b/.test(line)) bad.push(["W1", `${p} counts characters (text.length) next to a word band: ${line.trim().slice(0, 70)}`]);
    if (/inBand/.test(s) && !/inBand = [^\n]*wordCount >= /.test(s)) bad.push(["W1", `${p} decides "in band" without the word count`]);
    if (/characters?/i.test(s.replace(/\/\/[^\n]*/g, "").replace(/too short to grade \(under \d+ characters\)/g, ""))) bad.push(["W1", `${p} says "characters" next to a word band`]);
    const unitUses = (s.match(/BAND_UNIT/g) ?? []).length;
    if (unitUses < 3) bad.push(["W1", `${p} labels the count and the target with BAND_UNIT only ${unitUses - 1} time(s) (needs both)`]);
  }
  const maxByExam = new Map<string, number>();
  let writing = 0;
  for (const it of w.items) {
    const b = it.payload?.charBand;
    const isWriting = it.skill === "WRITING";
    if (isWriting) {
      writing++;
      if (!b) { bad.push(["W2", `${it.exam} "${it.title}": a writing task without a length band`]); continue; }
      if (!Number.isInteger(b.min) || !Number.isInteger(b.max) || b.min < 20 || b.max > 600 || b.min >= b.max) bad.push(["W2", `${it.exam} "${it.title}": band ${b.min}–${b.max} is not a plausible word range`]);
      maxByExam.set(it.exam, Math.max(maxByExam.get(it.exam) ?? 0, b.max));
    } else if (b) bad.push(["W2", `${it.exam} ${it.skill} "${it.title}": a non-writing task carries a writing band`]);
  }
  if (writing === 0) bad.push(["W2", "no writing tasks found"]);
  const seq = ORDER.filter((e) => maxByExam.has(e)).map((e) => maxByExam.get(e)!);
  if (seq.some((v, i) => i > 0 && v < seq[i - 1])) bad.push(["W2", `the longest band does not rise with the level: ${ORDER.map((e) => `${e} ${maxByExam.get(e)}`).join(", ")}`]);
  const cases: [string, number][] = [["", 0], ["   ", 0], ["Jeg synes", 2], ["Jeg  synes,\nat det er godt.", 6], ["Først: sortering — det er vigtigt!", 5],
    ["Jeg bor i København — det er godt.", 7], ["— – - … • *", 0], ["Jeg - du", 2], ["e-mail og 12 kr.", 4], ["1) Hej", 2]];
  for (const [t, n] of cases) if (w.count(t) !== n) bad.push(["W3", `countWords(${JSON.stringify(t)}) = ${w.count(t)}, expected ${n}`]);
  const owner = Array.from({ length: 150 }, (_, i) => (i % 7 === 0 ? "affaldssortering," : "det")).join(" ");
  if (w.count(owner) !== 150) bad.push(["W3", `a 150-word answer counts ${w.count(owner)}`]);
  if (w.min !== 20) bad.push(["W4", `MIN_GRADE_CHARS is ${w.min}, not 20`]);
  const floorCases: [string, boolean][] = [["— — — — — — — — — — — — —", false], ["...................................", false], ["Jeg   bor  —  i  Aarhus", false], ["Jeg bor i Aarhus med min familie.", true]];
  for (const [t, ok] of floorCases) if ((w.floor(t) >= w.min) !== ok) bad.push(["W4", `gradableLength(${JSON.stringify(t)}) = ${w.floor(t)}: ${ok ? "refused" : "accepted"} by the AI floor`]);
  for (const p of FLOOR) {
    const s = w.files.get(p)!;
    if (!/gradableLength\([^)]*\) *(<|>=) *MIN_GRADE_CHARS/.test(s)) bad.push(["W4", `${p} does not apply the AI floor with gradableLength() and MIN_GRADE_CHARS`]);
    for (const line of s.split("\n")) if (/\b(text|response)(\.trim\(\))?\.length *(<|>=) *20\b/.test(line)) bad.push(["W4", `${p} measures the AI floor on raw characters: ${line.trim().slice(0, 70)}`]);
  }
  return bad;
}

const sub = (w: World, p: string, a: string, b: string) => {
  const s = w.files.get(p)!;
  if (!s.includes(a)) throw new Error(`fault could not be injected in ${p}: ${a}`);
  w.files.set(p, s.replace(a, b));
};
const FAULTS: Record<string, [string, (w: World) => void]> = {
  "composer-chars": ["W1", (w) => sub(w, SHOW[0], "countWords(text)", "text.trim().length")],
  "composer-label": ["W1", (w) => sub(w, SHOW[0], "{wordCount} {BAND_UNIT} ·", "{wordCount} characters ·")],
  "mock-chars": ["W1", (w) => sub(w, SHOW[1], "{countWords(text)} {BAND_UNIT}", "{text.length} characters")],
  "unit-chars": ["W1", (w) => { w.unit = "characters"; }],
  "band-in-chars": ["W2", (w) => { const i = w.items.findIndex((x) => x.skill === "WRITING"); w.items[i] = { ...w.items[i], payload: { ...w.items[i].payload, charBand: { min: 750, max: 1250 } } }; }],
  "missing-band": ["W2", (w) => { const i = w.items.findIndex((x) => x.skill === "WRITING"); w.items[i] = { ...w.items[i], payload: { ...w.items[i].payload, charBand: undefined } }; }],
  "speaking-band": ["W2", (w) => { const i = w.items.findIndex((x) => x.skill === "SPEAKING"); w.items[i] = { ...w.items[i], payload: { ...w.items[i].payload, charBand: { min: 40, max: 120 } } }; }],
  "level-order": ["W2", (w) => { for (const it of w.items) if (it.exam === "STUDIEPROVEN" && it.payload?.charBand) it.payload = { ...it.payload, charBand: { min: 30, max: 60 } }; }],
  "count-chars": ["W3", (w) => { w.count = (s) => s.trim().length; }],
  "count-dash": ["W3", (w) => { w.count = (s) => s.trim().match(/\S+/g)?.length ?? 0; }],
  "floor-raw": ["W4", (w) => { w.floor = (s) => s.trim().length; }],
  "route-raw": ["W4", (w) => sub(w, FLOOR[2], "gradableLength(response) < MIN_GRADE_CHARS", "response.length < 20")],
  "composer-raw": ["W4", (w) => sub(w, SHOW[0], "gradableLength(text) >= MIN_GRADE_CHARS", "text.trim().length >= 20")],
  "mock-raw": ["W4", (w) => sub(w, SHOW[1], "gradableLength(text) < MIN_GRADE_CHARS", "text.length < 20")],
};

const red = process.argv.find((a) => a.startsWith("--red="))?.slice(6);
const clone = (): World => { const b = load(); return { ...b, files: new Map(b.files), items: b.items.map((x) => ({ ...x })) }; };
if (red) {
  const names = red === "all" ? Object.keys(FAULTS) : red.split(",");
  let ok = 0;
  for (const n of names) {
    const [rule, inject] = FAULTS[n];
    const w = clone();
    inject(w);
    const hit = check(w).filter(([r]) => r === rule);
    if (hit.length) { ok++; console.log(`RED   --red=${n.padEnd(15)} → ${rule}  ${hit[0][1]}`); } else console.log(`✗ --red=${n} did NOT turn ${rule} red`);
  }
  if (ok !== names.length) process.exit(1);
  console.log(`✓ all ${ok} injected fault(s) turned the gate RED by their own rule`);
} else {
  const w = clone();
  const writing = w.items.filter((x) => x.skill === "WRITING").length;
  console.log(`=== RR-450/456 word-counter gate — ${w.items.length} bank items · ${writing} writing tasks with a word band · ${SHOW.length} components ===`);
  const bad = check(w);
  if (bad.length) { for (const [r, m] of bad.slice(0, 20)) console.error(`✗ ${r}  ${m}`); console.error(`RED — ${bad.length} problem(s)`); process.exit(1); }
  console.log("✓ W1 counter and target both in words · W2 every writing task has a plausible word band, rising with the level · W3 countWords counts words, a lone dash is not one · W4 the AI floor counts real words on server, composer and mock");
}
