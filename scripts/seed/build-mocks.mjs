// RR-445 · AlmiDanish mocks builder: Indfødsretsprøven-style mock A and B (45 questions each) and Medborgerskabsprøven-style mock A (25).
//
// Reads the canonical pack scripts/seed/raw/mocks/almidanish_mocks_content.json (a byte-copy of the owner's file) and
// writes src/data/mocks.json: one flat array of the pack's items in the pack's own order. Items are copied VERBATIM:
// this builder never edits a text, option, answer, model answer or explanation. It only checks, and fails loud.
//
// Why a separate file: the 295 practice items in src/data/items/*.json stay the practice bank exactly as they are
// (RR-445 goal 2). The mocks are fixed forms; the practice pages never list these items.
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, "..", "..");
const SRC = join(__dirname, "raw", "mocks", "almidanish_mocks_content.json");
const OUT = join(ROOT, "src", "data", "mocks.json");
const BANK_DIR = join(ROOT, "src", "data", "items");

const EXAMS = {
  INDFODSRETSPROVEN: { skills: ["KNOWLEDGE"], forms: { A: 45, B: 45 } },
  MEDBORGERSKABSPROVEN: { skills: ["KNOWLEDGE"], forms: { A: 25 } },
};
const OPTIONS = { KNOWLEDGE: 3 };
const TASK = { READING: "MCQ_SINGLE", LISTENING: "MCQ_SINGLE", KNOWLEDGE: "MCQ_SINGLE", WRITING: "WRITING_PROMPT", SPEAKING: "SPEAKING_PROMPT" };

const pack = JSON.parse(readFileSync(SRC, "utf8"));
const errors = [];
const fail = (m) => errors.push(m);

const seen = new Set();
for (const f of readdirSync(BANK_DIR).filter((f) => f.endsWith(".json")))
  for (const it of JSON.parse(readFileSync(join(BANK_DIR, f), "utf8"))) seen.add(it.title);
const practiceTitles = seen.size;

const out = [];
for (const [exam, spec] of Object.entries(EXAMS)) {
  const items = pack.items?.[exam];
  const sum = pack.summary?.[exam];
  if (!Array.isArray(items)) { fail(`${exam}: no items`); continue; }
  const counts = {};
  const perForm = {};
  for (const it of items) {
    const where = `${exam} "${it.title}"`;
    if (it.exam !== exam) fail(`${where}: exam ${it.exam}`);
    if (!spec.skills.includes(it.skill)) fail(`${where}: skill ${it.skill}`);
    if (it.taskType !== TASK[it.skill]) fail(`${where}: taskType ${it.taskType}`);
    if (!(it.mockForm in spec.forms)) fail(`${where}: mockForm ${it.mockForm}`);
    if (!it.part) fail(`${where}: no part`);
    if (seen.has(it.title)) fail(`${where}: duplicate title (with the practice bank or within the pack)`);
    seen.add(it.title);
    const p = it.payload ?? {};
    if (OPTIONS[it.skill]) {
      for (const q of p.questions ?? []) {
        counts[it.skill] = (counts[it.skill] ?? 0) + 1;
        perForm[it.mockForm] = (perForm[it.mockForm] ?? 0) + 1;
        if (!q.id || !q.stem) fail(`${where} ${q.id}: missing id/stem`);
        if (!Array.isArray(q.options) || q.options.length !== OPTIONS[it.skill]) fail(`${where} ${q.id}: ${q.options?.length} options, expected ${OPTIONS[it.skill]}`);
        else if (!q.options.some((o) => o.id === q.answer)) fail(`${where} ${q.id}: answer "${q.answer}" is not an option`);
        if (!q.explanation) fail(`${where} ${q.id}: no explanation`);
      }
      if ((p.questions ?? []).length !== 1) fail(`${where}: ${(p.questions ?? []).length} questions, expected 1`);
      if (!(p.questions ?? []).length) fail(`${where}: no questions`);
    } else {
      counts[it.skill] = (counts[it.skill] ?? 0) + 1;
      if (!p.task) fail(`${where}: no task`);
      if (!p.modelAnswer?.text) fail(`${where}: no model answer`);
      if (!(p.modelAnswer?.markingPoints ?? []).length) fail(`${where}: no marking points`);
      if (it.skill === "SPEAKING" && !(p.speakSeconds > 0 && p.prepSeconds >= 0)) fail(`${where}: speaking without prep/speak seconds`);
    }
    out.push(it);
  }
  for (const s of spec.skills) if ((counts[s] ?? 0) !== sum?.counts?.[s]) fail(`${exam} ${s}: ${counts[s] ?? 0}, summary says ${sum?.counts?.[s]}`);
  for (const [form, want] of Object.entries(spec.forms)) if (want !== null && perForm[form] !== want) fail(`${exam} form ${form}: ${perForm[form]} questions, expected ${want}`);
  console.log(`${exam}: ${items.length} items · ${spec.skills.map((s) => `${s} ${counts[s] ?? 0}`).join(" · ")}${Object.keys(perForm).length > 1 ? ` · per form ${JSON.stringify(perForm)}` : ""}`);
}

if (errors.length) {
  for (const e of errors) console.error(`  ✗ ${e}`);
  console.error(`\n✗ ${errors.length} problem(s); src/data/mocks.json NOT written`);
  process.exit(1);
}
writeFileSync(OUT, JSON.stringify(out, null, 2) + "\n");
const back = JSON.parse(readFileSync(OUT, "utf8"));
const verbatim = JSON.stringify(back) === JSON.stringify(Object.values(pack.items).flat());
console.log(`✓ ${out.length} items written to src/data/mocks.json (verbatim: ${verbatim}; ${practiceTitles} practice titles, none reused)`);
if (!verbatim) process.exit(1);
