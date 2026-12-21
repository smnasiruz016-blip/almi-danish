// RR-489 gate. Reads what production serves: the packs through lib/dk/pack-2026.ts, public/audio/dk/pack2026,
// public/pictures/dk, lib/dk/pack-clock.ts, lib/dk/exam-facts.ts and the page sources.
//
//   npx tsx scripts/gates/rr489-world-class.mts             GREEN on the real sources, or exit 1
//   npx tsx scripts/gates/rr489-world-class.mts --red=all   inject each fault in memory; exit 0 only if EVERY fault is
//                                                           caught by ITS OWN rule
//
//  G1  SHAPE     14 mocks with the times, counts and pass rules of the 2026 order and danskogproever.dk; no listening part
//  G2  KEYS      the key is an option; every reason, source and evidence is there; the evidence stands in its text
//  G3  AUDIO     every sound is a real mp3 (over 3 KB); only the two Danish voices; every linked sound is in the list
//  G4  PICTURES  every picture exists, differs from the others, holds no script or link; the chart shows the pack's numbers
//  G5  NO LEAK   what the page receives holds no key, reason, evidence or model
//  G6  MARKS     all right = full score, blank = 0; short answers forgive form, never content
//  G7  MODELS    every open task has its models inside the exam's length rules and can be marked by the AI grader
//  G8  CLOCK     the countdown standard
//  G9  CLAIMS    the retired claims are nowhere in src; the approved sentences are on their pages
//  G10 FACTS     every fact has an official link; the approved sentences are word for word
//  G11 ROWS      one database row per question and task, unique ids, none equal to a served item
//  G12 GRADES    the 7-step estimate: oral counts double, 2.0 passes, PD3 part 2 decides; PD1 god/acceptabel/under niveau
//  RR-495: G1 also holds Prøve i Dansk 1 to the 2026 sheet (danskogproever.dk, read 21 Dec 2026): reading tasks 1A, 1B, 2,
//          3A, 3B, 4, 5 with 3/3/3/2/2/3 questions and a form; 1B four options, 4 three, 2 four ads, 3A/3B five words; writing
//          about 40 words (A or B) then notices and a form; oral three picture sheets and extra questions
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import * as pack from "../../src/lib/dk/pack-2026";
import * as clock from "../../src/lib/dk/pack-clock";
import * as facts from "../../src/lib/dk/exam-facts";
import * as shared from "../../src/lib/dk/pack-shared";
import { getItemById, getItems } from "../../src/lib/dk/items";
import { countWords } from "../../src/lib/dk/length";
import type { PackMockClient } from "../../src/lib/dk/pack-shared";

const ROOT = join(import.meta.dirname, "..", "..");
function walk(dir: string, out: string[] = []): string[] {
  for (const n of readdirSync(dir)) {
    const p = join(dir, n);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (/\.(ts|tsx)$/.test(n)) out.push(relative(ROOT, p).replace(/\\/g, "/"));
  }
  return out;
}

const BANNED: [RegExp, string][] = [
  [/≈\s?C1/, "Studieprøven is C1"],
  [/Prøve i Dansk 3[^.\n]{0,40}B1[–-]B2/, "Prøve i Dansk 3 is B2"],
  [/Prøve i Dansk 2[^.\n]{0,40}A2[–-]B1/, "Prøve i Dansk 2 is B1 / B1+"],
  [/tests? (the four|Reading, Listening)|assess(es|ing) (the four|Reading,? (\([^)]*\), )?Listening)|across Reading, Listening, Writing|all four language skills|Listening, Written Presentation/i, "the Danish tests have no listening part"],
  [/(requires?|requires:) [`"']?Prøve i Dansk 2[^.\n]{0,20}(and the|\+) Medborgerskabsprøven/, "Medborgerskabsprøven is one way to meet one of four conditions"],
  [/(citizenship|applications)[^.\n]{0,60}handled by SIRI|handled by\s+<strong>SIRI|decided by SIRI|SIRI for residency and citizenship/i, "SIRI does not decide on citizenship"],
  [/guaranteed (pass|#1)/i, "no guarantee"],
  [/official (mock|paper|test) (by|from) AlmiDanish/i, "our mocks are not official"],
];
const MUST: [string, RegExp, string][] = [
  ["src/app/page.tsx", /\$\{NO_LISTENING\} \$\{LISTENING_DRILLS\}[\s\S]*\$\{PD2_LEVEL\} \$\{PD3_LEVEL\} \$\{PASS_RULE\}[\s\S]*\$\{IR_PASS\}[\s\S]*\$\{RESIDENCE_RULE\}/, "the approved answers on the home page"],
  ["src/app/page.tsx", /\$\{PACK_LINE\}/, "the true mock counts on the home page"],
  ["src/app/page.tsx", /<HeroAccountLink \/>/, "the link that follows sign-in"],
  ["src/app/pricing/page.tsx", /\$\{PACK_LINE\}/, "the true mock counts on the pricing page"],
  ["src/app/exams/page.tsx", /\{NO_LISTENING\}[\s\S]*\{PD2_LEVEL\} \{PD3_LEVEL\} \{PASS_RULE\}[\s\S]*\{MEDBORGER_SHORT\}/, "the parts, levels and pass rule on the exam hub"],
  ["src/app/requirements/denmark/check/page.tsx", /<RequirementChecker \/>[\s\S]*\{RESIDENCE_RULE\}[\s\S]*\{MEDBORGER_SHORT\}[\s\S]*\{CITIZENSHIP_RULE\}/, "the checker and both rules"],
  ["src/app/requirements/denmark/prove-i-dansk-3-citizenship/page.tsx", /\{PD3_LEVEL\}[\s\S]*\{NO_LISTENING\}[\s\S]*\{PASS_RULE\}/, "level, parts and pass rule on the citizenship page"],
  ["src/app/(app)/practice/[exam]/page.tsx", /LISTENING_DRILLS/, "what the listening drills are"],
  ["src/app/(app)/practice/[exam]/[skill]/page.tsx", /skill === "LISTENING" \?[\s\S]*\{LISTENING_DRILLS\}/, "what the listening drills are, next to them"],
  ["src/app/mock/page.tsx", /\{NO_LISTENING\}[\s\S]*\{LISTENING_DRILLS\}/, "that the tests have no listening part, on the mock list"],
  ["src/lib/dk/mocks.ts", /label: "Listening for the oral test"/, "that the short mocks' listening prepares for the oral test"],
  ["src/app/sitemap.ts", /requirements\/denmark\/check[\s\S]*\/exams\/facts[\s\S]*PACK_MOCKS/, "the new pages in the sitemap"],
  ["src/app/api/dk/pack/submit/route.ts", /if \(!hasPaidAccess\(user\)\)[\s\S]*gradePack\(/, "the paid check before any marking"],
  ["src/app/mock/full/[slug]/page.tsx", /!hasPaidAccess\(user\) \?[\s\S]*<PackMockRunner mock=\{m\}/, "the paid check on the mock page"],
  ["src/lib/dk/grade-attempt.ts", /if \(isPackId\(itemId\)\) return \{ ok: false/, "that practice cannot reveal a mock key"],
  ["src/components/dk/PackMockRunner.tsx", /AlmiDanish estimate · not an official result/, "the estimate label on the grade"],
  ["src/components/dk/PackMockRunner.tsx", /Prøve i Dansk 1 gives no grades[\s\S]*mock\.group === "pd1" && score \? <Pd1Estimate/, "the Prøve i Dansk 1 result rule, not a 7-step grade"],
  ["src/components/dk/PackMockRunner.tsx", /the recording stays on this device/, "where the recording goes"],
  ["src/components/dk/PackMockRunner.tsx", /sends the sound to its own speech service/, "where dictation sends the sound"],
  ["src/components/dk/PackMockRunner.tsx", /Current affairs, as of \{day\(q\.asOf\)\}/, "the date on a current-affairs question"],
  ["src/components/dk/PackMockRunner.tsx", /are refreshed before each sitting/, "that the current-affairs questions are refreshed"],
];
/** DANISH_site_copy_fixes.md, word for word. */
const APPROVED: [keyof typeof facts, string][] = [
  ["NO_LISTENING", "The Danish tests (Prøve i Dansk 1, 2 and 3) have three parts: reading, writing and an oral test. There is no separate listening paper. Listening is assessed inside the oral test."],
  ["LISTENING_DRILLS", "Our listening drills are oral-test preparation. They are not a separate part of the official exam."],
  ["PD2_LEVEL", "Prøve i Dansk 2 is at CEFR level B1 in the written parts and B1+ in the oral test."],
  ["PD3_LEVEL", "Prøve i Dansk 3 is at CEFR level B2 in all parts, written and oral."],
  ["PASS_RULE", "Each test gives three grades on the 7-point scale, for reading, writing and oral. The oral grade counts double, and you pass with an average of at least 2.0."],
  ["RESIDENCE_FAST", "If you meet all 4 extra conditions, you can apply after 4 years of residence instead of 8."],
  ["MEDBORGER_SHORT", "Medborgerskabsprøven is one way to meet a permanent-residence condition. You can meet the same condition with one year of active citizenship instead. Indfødsretsprøven does not count for this."],
];

interface World { pack: typeof pack; clock: typeof clock; facts: typeof facts; shared: typeof shared; files: Map<string, string>; size: (p: string) => number; read: (p: string) => string }
const real = (): World => ({
  pack, clock, facts, shared,
  files: new Map(walk(join(ROOT, "src")).map((p) => [p, readFileSync(join(ROOT, p), "utf8").replace(/\r\n/g, "\n")])),
  size: (p) => { try { return statSync(join(ROOT, p)).size; } catch { return 0; } },
  read: (p) => { try { return readFileSync(join(ROOT, p), "utf8"); } catch { return ""; } },
});
const flat = (s: string) => s.toLowerCase().replace(/[«»"“”'’.,;:!?…()\s–—-]+/g, " ").trim();
const served: string[] = getItems().map((i) => flat(`${i.prompt} ${JSON.stringify(i.payload)}`));
const SHAPE: Record<string, { n: number; minutes: string; keys: number; pictures: number }> = {
  pd1: { n: 2, minutes: "75,45,15", keys: 21, pictures: 3 },
  pd2: { n: 3, minutes: "30,60,90,20", keys: 35, pictures: 3 }, pd3: { n: 3, minutes: "25,65,150,15", keys: 31, pictures: 4 },
  indfodsret: { n: 3, minutes: "45", keys: 45, pictures: 0 }, medborger: { n: 3, minutes: "30", keys: 25, pictures: 0 },
};

function check(w: World): string[] {
  const out: string[] = [], bad = (s: string) => out.push(s), P = w.pack;
  /* G1 */
  for (const [g, s] of Object.entries(SHAPE)) {
    const ms = P.PACK_MOCKS.filter((m) => m.page.group === g);
    if (ms.length !== s.n) bad(`G1 SHAPE ${ms.length} ${g} mocks, not ${s.n}`);
    for (const m of ms) {
      const minutes = m.page.sections.map((x) => x.minutes).join();
      if (minutes !== s.minutes || m.keys.size !== s.keys) bad(`G1 SHAPE ${m.page.slug}: ${m.keys.size} questions, ${minutes} minutes; must be ${s.keys}, ${s.minutes}`);
      if (m.page.sections.some((x) => /lytte|listening/i.test(x.name))) bad(`G1 SHAPE ${m.page.slug} has a listening part`);
    }
  }
  for (const m of P.PACK_MOCKS.filter((x) => x.page.group === "pd1")) {
    const s = m.page.slug, [read, write, oral] = m.page.sections, qs = (read?.parts ?? []).filter((p): p is Extract<shared.PackPart, { kind: "quiz" | "match" | "short" }> => p.kind === "quiz" || p.kind === "match" || p.kind === "short");
    const shape = qs.map((p) => `${p.title}:${p.kind}:${p.items.length}`).join();
    if (shape !== "Opgave 1A:short:3,Opgave 1B:quiz:3,Opgave 2:match:3,Opgave 3A:match:2,Opgave 3B:match:2,Opgave 4:quiz:3,Opgave 5:short:5") bad(`G1 SHAPE ${s}: the reading tasks are ${shape}`);
    for (const p of qs) {
      const want = p.title === "Opgave 1B" ? 4 : p.title === "Opgave 4" ? 3 : 0;
      if (p.kind === "quiz" && p.items.some((i) => i.options.length !== want)) bad(`G1 SHAPE ${s} ${p.title}: not ${want} options`);
      if (p.kind === "match" && p.bank.length !== (p.title === "Opgave 2" ? 4 : 5)) bad(`G1 SHAPE ${s} ${p.title}: ${p.bank.length} in the list`);
    }
    if (/lyt|listen/i.test(JSON.stringify(m.page.sections.map((x) => x.name)))) bad(`G1 SHAPE ${s} has a listening part`);
    const w = write?.parts ?? [];
    if (w.length !== 2 || w[0].kind !== "write" || w[0].choices?.length !== 2 || !/40 words/.test(w[0].note ?? "") || w[1].kind !== "write" || !/opslag/i.test(w[1].prompt) || !/skema/i.test(w[1].prompt)) bad(`G1 SHAPE ${s}: writing is not 40 words (A or B), then notices and a form`);
    const sp = oral?.parts[0];
    if (sp?.kind !== "speak" || sp.tasks.length !== 4 || sp.tasks.slice(0, 3).some((t) => t.pictures.length !== 1) || sp.tasks[3].pictures.length) bad(`G1 SHAPE ${s}: the oral test is not three picture sheets and extra questions`);
  }
  for (const m of P.PACK_MOCKS) {
    const r = m.page.real, want = m.page.group === "indfodsret" ? "45/36/5/4" : m.page.group === "medborger" ? "25/20" : "";
    if ((r ? [r.total, r.need, ...(r.values ? [r.values.total, r.values.need] : [])].join("/") : "") !== want) bad(`G1 SHAPE ${m.page.slug}: the pass rule is not ${want || "the grade rule"}`);
    if (m.page.group === "indfodsret" && w.pack.gradePack(m, {}).score?.parts.map((p) => p.of).sort((a, b) => a - b).join() !== "5,5,35") bad(`G1 SHAPE ${m.page.slug}: not 35 + 5 + 5 questions`);
    for (const p of m.page.sections.flatMap((s) => s.parts)) if (p.kind === "write") {
      const want2 = /^PD2-M\d-W2$/.test(p.id) ? 100 : /^PD3-M\d-W2$/.test(p.id) ? 200 : null;
      if (p.min !== want2) bad(`G1 SHAPE ${p.id}: at least ${p.min} words, the rule is ${want2}`);
      if (/^PD3-M\d-W2$/.test(p.id) && p.choices?.[1].statements.length !== 6) bad(`G1 SHAPE ${p.id}: task B has ${p.choices?.[1].statements.length} statements, the real one has six`);
    }
  }

  const pictures = new Set<string>(), letters: Record<string, number> = {};
  for (const m of P.PACK_MOCKS) {
    const page = P.toClientPack(m), json = JSON.stringify(page), slug = page.slug, blank = P.gradePack(m, {}), parts = page.sections.flatMap((s) => s.parts);
    const pics = [...new Set(json.match(/\/pictures\/[^"\\]+/g) ?? [])];
    if (pics.length !== SHAPE[page.group]?.pictures) bad(`G4 PICTURES ${slug} shows ${pics.length} pictures`);
    pics.forEach((u) => pictures.add(u));
    const readable = flat(parts.flatMap((p) => (p.kind === "texts" ? p.texts.map((t) => t.body) : p.kind === "match" ? p.bank.map((b) => b.text) : [])).join(" "));
    /* G2 */
    for (const [id, k] of m.keys) {
      if (k.accepted ? !k.accepted.length : !k.options.some((o) => o.id === k.answer)) bad(`G2 KEYS ${id}: the key ${k.answer} is not an option`);
      if (new Set(k.options.map((o) => flat(o.text))).size !== k.options.length) bad(`G2 KEYS ${id}: two options are the same`);
      if (!k.reason.trim()) bad(`G2 KEYS ${id}: no reason`);
      if (page.real && (!/^https:\/\//.test(k.source?.url ?? "") || !/^\d{4}-\d\d-\d\d$/.test(k.source?.checked ?? ""))) bad(`G2 KEYS ${id}: no source with a date`);
      if (page.real) letters[k.answer] = (letters[k.answer] ?? 0) + 1;
      if (!page.real && !k.evidence?.split(/\s*(?:…|\.\.\.|\[…\]|\[\d+\]|_+| \/ )\s*/).every((x) => readable.includes(flat(x)))) bad(`G2 KEYS ${id}: the evidence is not in its text ("${k.evidence}")`);
    }
    if (page.group === "indfodsret") {
      const dated = [...m.keys.values()].filter((k) => k.part === "Current affairs");
      if (!page.asOf || dated.some((k) => !k.asOf)) bad(`G2 KEYS ${slug}: a current-affairs question has no date`);
    }
    /* G5 */
    const secrets = [...blank.marks.flatMap((x) => [x.reason, x.evidence ?? ""]), ...Object.values(blank.models).flatMap((x) => [...x.texts.flatMap((t) => [t.text, t.note ?? ""]), ...x.lines.map((l) => l.text)])].filter((s) => s.length > 24);
    for (const s of secrets) if (json.includes(JSON.stringify(s).slice(1, -1)) && !readable.includes(flat(s))) { bad(`G5 NO LEAK ${slug}: the page holds "${s.slice(0, 50)}"`); break; }
    if (/"(key|answer|reason|evidence|accepted|accept|explanation|models|model|lines)"/.test(json)) bad(`G5 NO LEAK ${slug}: the page holds a key field`);
    /* G6 */
    const all = P.gradePack(m, Object.fromEntries([...m.keys].map(([id, k]) => [id, k.answer])));
    if (all.score?.right !== m.keys.size || all.score.of !== m.keys.size) bad(`G6 MARKS ${slug}: all right gives ${all.score?.right} of ${all.score?.of}`);
    if (blank.score?.right !== 0 || blank.marks.some((x) => x.ok)) bad(`G6 MARKS ${slug}: a blank mock gets points`);
    const wrong = P.gradePack(m, Object.fromEntries([...m.keys].map(([id, k]) => [id, k.accepted ? `ikke ${k.answer}` : k.options.find((o) => o.id !== k.answer)!.id])));
    if (wrong.score?.right !== 0) bad(`G6 MARKS ${slug}: wrong answers get ${wrong.score?.right} points`);
    for (const [id, k] of m.keys) for (const a of k.accepted ?? []) if (P.gradePack(m, { [id]: `  ${a.toUpperCase()}. ` }).score?.right !== 1) bad(`G6 MARKS ${id}: "${a}" in capitals is not accepted`);
    /* G7 */
    for (const p of parts) {
      const open = p.kind === "write" ? (p.choices ? p.choices.map((c) => c.id) : [p.id]) : p.kind === "speak" ? p.tasks.map((t) => t.id) : [];
      for (const id of open) {
        const md = blank.models[id];
        if (p.kind === "write" ? md?.texts.length !== 2 || md.texts.some((t) => !t.text || !t.note) : !md?.lines.some((l) => l.who === "Dig")) bad(`G7 MODELS ${id}: a model answer is missing`);
        if (!md?.points.length) bad(`G7 MODELS ${id}: no marking points`);
        if (!getItemById(id)) bad(`G7 MODELS ${id}: the grader does not know this task`);
        if (p.kind === "write" && p.min) for (const t of md?.texts ?? []) if (countWords(t.text) < p.min) bad(`G7 MODELS ${id}: a model has ${countWords(t.text)} words, the exam asks for ${p.min}`);
      }
      if (p.kind === "speak") for (const t of p.tasks) for (const turn of t.turns) if (turn.seconds < 30 || (turn.who && !turn.audio)) bad(`G7 MODELS ${t.id}: a turn has no sound or no time`);
    }
  }
  const total = Object.values(letters).reduce((a, b) => a + b, 0);
  for (const [l, n] of Object.entries(letters)) if (n / total > 0.45) bad(`G2 KEYS ${l} is the key of ${n} of ${total} questions`);
  /* G3 */
  const clips = P.packClips();
  for (const [id, ls] of clips) {
    if (w.size(`public/audio/dk/pack2026/${id}.mp3`) < 3072) bad(`G3 AUDIO ${id}.mp3 is missing or empty`);
    if (ls.some((l) => l.voice !== pack.FEMALE && l.voice !== pack.MALE)) bad(`G3 AUDIO ${id} has another voice`);
  }
  for (const u of new Set(JSON.stringify(P.PACK_MOCKS.map((m) => [m.page, m.models])).match(/\/audio\/dk\/pack2026\/[^"\\]+/g) ?? [])) if (!clips.has(u.replace(/^.*\/|\.mp3$/g, ""))) bad(`G3 AUDIO ${u} is not in the audio list`);
  /* G4 */
  const seen = new Map<string, string>();
  for (const u of pictures) {
    const s = w.read(`public${u}`);
    if (!s.startsWith("<svg")) { bad(`G4 PICTURES ${u} is missing`); continue; }
    if (/<script|href=|onload=|undefined|\bNaN\b/.test(s)) bad(`G4 PICTURES ${u} holds a script, a link or a broken number`);
    if (seen.has(s)) bad(`G4 PICTURES ${u} is the same picture as ${seen.get(s)}`);
    seen.set(s, u);
  }
  for (const m of P.PACK_MOCKS) for (const p of m.page.sections.flatMap((s) => s.parts)) if (p.kind === "write") for (const c of p.choices ?? []) if (c.chart) {
    const s = w.read(`public${c.chart.picture}`), drawn = [...s.matchAll(/>(\d+(?:[.,]\d+)?)(?: %)?<\/text>/g)].map((x) => x[1]);
    for (const v of c.chart.series.flatMap((x) => x.values)) if (!drawn.includes(String(v))) bad(`G4 PICTURES ${c.id}: the chart does not show ${v}`);
    if (!/fiktive tal/i.test(c.chart.title)) bad(`G4 PICTURES ${c.id}: the numbers are not labelled invented`);
  }
  /* G8 */
  const C = w.clock, t0 = 1_760_000_000_000, d = C.newDeadline(t0, 60), st = C.parseStored(JSON.stringify({ deadline: d, answers: { a: "1" } }));
  if (d !== t0 + 3_600_000 || st?.deadline !== d || st.answers.a !== "1" || C.phaseOnLoad(st, t0 + 1) !== "running") bad("G8 CLOCK the deadline does not survive a reload");
  if (C.phaseOnLoad(st, d) !== "expired-away") bad("G8 CLOCK a part that ran out during an absence is not asked about");
  if (!C.hasUnfinished([st, null])) bad("G8 CLOCK an unfinished attempt is not asked about");
  const run = w.files.get("src/components/dk/PackMockRunner.tsx") ?? "";
  for (const x of ["{RESUME_MOCK}", "{START_NEW_MOCK}", "{SUBMIT_WHAT_I_HAD}", "{START_AGAIN}", "{TIME_UP_COPY}", "{AWAY_COPY}", "phaseOnLoad(", "hasUnfinished(", `ph === "expired-away" ? "away"`]) if (!run.includes(x)) bad(`G8 CLOCK the runner does not use ${x}`);
  /* G9 */
  for (const [p, s] of w.files) for (const [re, what] of BANNED) { const m = re.exec(s); if (m) bad(`G9 CLAIMS ${p}: ${what} ("${m[0]}")`); }
  for (const [p, re, what] of MUST) if (!re.test(w.files.get(p) ?? "")) bad(`G9 CLAIMS ${p}: missing ${what}`);
  if (/>\s*Already have an account/.test(w.files.get("src/app/page.tsx") ?? "")) bad("G9 CLAIMS the home page has a fixed Log in line");
  /* G10 */
  const X = w.facts;
  for (const u of [...Object.values(X.SRC), ...X.FEES.map((f) => f.src), ...X.DATES.map((f) => f.src), ...X.TESTS.map((t) => t.src)]) if (!/^https:\/\/(danskogproever\.dk|www\.retsinformation\.dk|www\.nyidanmark\.dk|uim\.dk)\//.test(u)) bad(`G10 FACTS ${u} is not an official source`);
  for (const [k, s] of APPROVED) if (X[k] !== s) bad(`G10 FACTS ${k} is not the approved sentence`);
  if (!/at least 2 of 4 extra conditions/.test(X.RESIDENCE_RULE) || X.RESIDENCE_FOUR.length !== 4) bad("G10 FACTS the residence rule is not 2 of 4 extra conditions");
  if (!/36 of 45.*4 of the 5 values/.test(X.IR_PASS) || X.MB_PASS !== "20 of 25") bad("G10 FACTS a pass mark is wrong");
  /* G11 */
  const rows = P.packRows(), ids = new Set(rows.map((r) => r.id));
  if (ids.size !== rows.length) bad(`G11 ROWS ${rows.length} rows, ${ids.size} ids`);
  for (const m of P.PACK_MOCKS) for (const id of [...m.keys.keys(), ...Object.keys(m.models)]) if (!ids.has(id)) bad(`G11 ROWS ${id} has no row`);
  for (const r of rows) { const t = flat(r.prompt); if (t.split(" ").length > 8 && served.some((s) => s.includes(t))) bad(`G11 ROWS ${r.id} repeats an item that is already served`); }
  const stems = rows.filter((r) => r.skill === "KNOWLEDGE").map((r) => flat(r.prompt));
  if (new Set(stems).size !== stems.length) bad("G11 ROWS two knowledge questions are the same");
  /* G12 */
  const S = w.shared;
  if (S.average(2, 2, 4) !== 3 || S.average(4, 4, 0) !== 2) bad("G12 GRADES the oral grade does not count double");
  if (!S.passes(4, 4, 0) || S.passes(2, 2, 0)) bad("G12 GRADES the pass line is not an average of 2.0");
  if (S.writingGrade("pd3", 12, 0) >= 2 || S.writingGrade("pd3", 12, null) >= 2) bad("G12 GRADES Prøve i Dansk 3 passes writing without part 2");
  if (S.writingGrade("pd2", 12, null) >= 2) bad("G12 GRADES Prøve i Dansk 2 passes writing with part 1 only");
  if (S.readingGrade(0, 35) !== -3 || S.readingGrade(35, 35) !== 12) bad("G12 GRADES the reading estimate does not run from −3 to 12");
  if (!S.pd1Passes("acceptabel", "acceptabel") || !S.pd1Passes("under niveau", "god") || S.pd1Passes("under niveau", "acceptabel") || S.pd1Passes("god", "under niveau")) bad("G12 GRADES the Prøve i Dansk 1 pass rule is wrong");
  return out;
}

const file = (p: string, f: (s: string) => string) => (w: World): World => { const a = w.files.get(p)!, b = f(a); if (a === b) throw new Error(`the fault changed nothing in ${p}`); return { ...w, files: new Map(w.files).set(p, b) }; };
const withPack = (o: Partial<typeof pack>) => (w: World): World => ({ ...w, pack: { ...w.pack, ...o } });
const edit = (slug: string, f: (m: pack.PackMock) => void) => withPack({ PACK_MOCKS: pack.PACK_MOCKS.map((m) => { if (m.page.slug !== slug) return m; const c = structuredClone(m); f(c); return c; }) });
const client = (f: (m: PackMockClient) => void) => withPack({ toClientPack: (m) => { const c = structuredClone(pack.toClientPack(m)); f(c); return c; } });
const withFacts = (o: Partial<Record<keyof typeof facts, unknown>>) => (w: World): World => ({ ...w, facts: { ...w.facts, ...o } as typeof facts });
const withShared = (o: Partial<typeof shared>) => (w: World): World => ({ ...w, shared: { ...w.shared, ...o } });
const first = (m: pack.PackMock) => [...m.keys.values()][0];
const FAULTS: [string, string, (w: World) => World][] = [
  ["one citizenship mock is missing", "G1", withPack({ PACK_MOCKS: pack.PACK_MOCKS.filter((m) => m.page.slug !== "indfodsretsproven-2026-3") })],
  ["the pass mark is 32", "G1", edit("indfodsretsproven-2026-1", (m) => { m.page.real!.need = 32; })],
  ["the values rule is gone", "G1", edit("indfodsretsproven-2026-1", (m) => { m.page.real!.values = null; })],
  ["PD3 writing lasts two hours", "G1", edit("prove-i-dansk-3-2", (m) => { m.page.sections[2].minutes = 120; })],
  ["a listening part comes back", "G1", edit("prove-i-dansk-2-1", (m) => { m.page.sections[1].name = "Lytteforståelse"; })],
  ["PD3 task B has two statements again", "G1", edit("prove-i-dansk-3-1", (m) => { for (const p of m.page.sections[2].parts) if (p.kind === "write" && p.choices) p.choices[1].statements.length = 2; })],
  ["PD1 gets a listening part", "G1", edit("prove-i-dansk-1-1", (m) => { m.page.sections[0].name = "Lytning"; })],
  ["PD1 reading is one hour", "G1", edit("prove-i-dansk-1-2", (m) => { m.page.sections[0].minutes = 60; })],
  ["PD1 task 1B has three options", "G1", edit("prove-i-dansk-1-1", (m) => { for (const p of m.page.sections[0].parts) if (p.kind === "quiz" && p.title === "Opgave 1B") for (const i of p.items) i.options.length = 3; })],
  ["PD1 loses its form task", "G1", edit("prove-i-dansk-1-2", (m) => { m.page.sections[0].parts = m.page.sections[0].parts.filter((p) => p.kind === "speak" || p.title !== "Opgave 5"); })],
  ["PD1 oral has no pictures", "G1", edit("prove-i-dansk-1-1", (m) => { const p = m.page.sections[2].parts[0]; if (p.kind === "speak") for (const t of p.tasks) t.pictures = []; })],
  ["PD1 writing asks for 100 words", "G1", edit("prove-i-dansk-1-1", (m) => { const p = m.page.sections[1].parts[0]; if (p.kind === "write") p.min = 100; })],
  ["a key is not an option", "G2", edit("medborgerskabsproven-2026-2", (m) => { first(m).answer = "D"; })],
  ["a question has no source", "G2", edit("indfodsretsproven-2026-2", (m) => { first(m).source = null; })],
  ["an evidence is not in its text", "G2", edit("prove-i-dansk-2-2", (m) => { first(m).evidence = "dette står ikke i teksten"; })],
  ["a current-affairs question has no date", "G2", edit("indfodsretsproven-2026-2", (m) => { for (const k of m.keys.values()) k.asOf = null; })],
  ["a sound is missing", "G3", (w) => ({ ...w, size: (p) => (p.endsWith("PD2-M1-O1-Q1.mp3") ? 0 : w.size(p)) })],
  ["a picture is missing", "G4", (w) => ({ ...w, read: (p) => (p.endsWith("PD3-M2-O2-2.svg") ? "" : w.read(p)) })],
  ["two pictures are the same", "G4", (w) => ({ ...w, read: (p) => w.read(p.replace("PD2-M1-O2-1", "PD2-M1-O2-2")) })],
  ["the chart shows another number", "G4", edit("prove-i-dansk-3-1", (m) => { for (const p of m.page.sections[2].parts) if (p.kind === "write" && p.choices) p.choices[0].chart!.series[0].values[0] = 99; })],
  ["the page holds the key", "G5", client((m) => { (m as unknown as { key: string }).key = "A"; })],
  ["the page holds a model answer", "G5", client((m) => { const t = Object.values(pack.packBySlug(m.slug)!.models)[0]?.texts[0]?.text; if (t) m.lead += t; })],
  ["a blank mock gets points", "G6", withPack({ gradePack: (m, a) => pack.gradePack(m, Object.keys(a).length ? a : { [[...m.keys][0][0]]: first(m).answer }) })],
  ["short answers are compared letter by letter", "G6", withPack({ gradePack: (m, a) => { const r = pack.gradePack(m, a); for (const x of r.marks) { const k = m.keys.get(x.id)!; if (k.accepted) x.ok = k.accepted.includes(a[x.id]); } return { ...r, score: { ...r.score!, right: r.marks.filter((x) => x.ok).length } }; } })],
  ["a model answer is gone", "G7", withPack({ gradePack: (m, a) => { const r = structuredClone(pack.gradePack(m, a)); delete r.models["PD3-M1-W1"]; return r; } })],
  ["a model is too short", "G7", withPack({ gradePack: (m, a) => { const r = structuredClone(pack.gradePack(m, a)); if (r.models["PD3-M1-W2-A"]) r.models["PD3-M1-W2-A"].texts[0].text = "For kort."; return r; } })],
  ["a part that ran out during an absence just continues", "G8", (w) => ({ ...w, clock: { ...w.clock, phaseOnLoad: () => "running" } })],
  ["four skills are tested again", "G9", file("src/app/exams/page.tsx", (s) => s.replace("{NO_LISTENING} Pick", "{NO_LISTENING} Each language exam tests Reading, Listening, Writing and Speaking. Pick"))],
  ["Prøve i Dansk 3 is B1–B2 again", "G9", file("src/lib/dk/registry.ts", (s) => s.replace("Prøve i Dansk 3 (B2) +", "Prøve i Dansk 3 (B1–B2) +"))],
  ["Prøve i Dansk 2 is A2–B1 again", "G9", file("src/lib/dk/registry.ts", (s) => s.replace("Prøve i Dansk 2 (B1 / B1+)", "Prøve i Dansk 2 (A2–B1)"))],
  ["SIRI decides on citizenship again", "G9", file("src/lib/seo/content.ts", (s) => s.replace("${DECIDES} Check", "Citizenship applications are handled by SIRI. Check"))],
  ["the listening drills lose their label", "G9", file("src/app/(app)/practice/[exam]/[skill]/page.tsx", (s) => s.replace("{LISTENING_DRILLS}</p>", "</p>"))],
  ["the home page says Log in to everyone", "G9", file("src/app/page.tsx", (s) => s.replace("<HeroAccountLink />", `<Link href="/login">Already have an account? Log in</Link>`))],
  ["marking before the paid check", "G9", file("src/app/api/dk/pack/submit/route.ts", (s) => s.replace("if (!hasPaidAccess(user))", "if (false)"))],
  ["practice reveals a mock key", "G9", file("src/lib/dk/grade-attempt.ts", (s) => s.replace("if (isPackId(itemId))", "if (false)"))],
  ["PD1 gets a 7-step grade", "G9", file("src/components/dk/PackMockRunner.tsx", (s) => s.replace('mock.group === "pd1" && score ? <Pd1Estimate reading={score} />', 'mock.group === "pd1" && score ? <GradeEstimate group="pd2" reading={score} writing={0} oral={0} waiting={false} />'))],
  ["the grade loses its estimate label", "G9", file("src/components/dk/PackMockRunner.tsx", (s) => s.replaceAll("AlmiDanish estimate · not an official result", "Your grade"))],
  ["a fee cites a blog", "G10", withFacts({ FEES: facts.FEES.map((f) => ({ ...f, src: "https://blog.example.com/fees" })) })],
  ["the pass rule is reworded", "G10", withFacts({ PASS_RULE: "You pass with an average of 4." })],
  ["two rows share an id", "G11", withPack({ packRows: () => [...pack.packRows(), pack.packRows()[0]] })],
  ["the oral grade counts once", "G12", withShared({ average: (r, wr, o) => (r + wr + o) / 3 })],
  ["PD3 writing passes without part 2", "G12", withShared({ writingGrade: () => 7 })],
  ["PD1 fails when the oral is god", "G12", withShared({ pd1Passes: (wr, o) => wr !== "under niveau" && o !== "under niveau" })],
];

const world = real();
if (process.argv.includes("--red=all")) {
  const base = new Set(check(world));
  let missed = 0;
  for (const [name, rule, f] of FAULTS) {
    const hit = check(f(world)).filter((x) => !base.has(x)).find((x) => x.startsWith(`${rule} `));
    console.log(hit ? `RED   ${name} → ${hit.slice(0, 150)}` : `✗ NOT CAUGHT BY ${rule}: ${name}`);
    if (!hit) missed++;
  }
  console.log(missed ? `✗ ${missed} of ${FAULTS.length} faults were not caught` : `✓ all ${FAULTS.length} faults turned the gate RED by their own rule`);
  process.exit(missed ? 1 : 0);
}
const bad = check(world);
for (const x of bad.filter((x, i) => i < 60 && !x.startsWith("G3"))) console.error(`✗ ${x}`);
if (bad.some((x) => x.startsWith("G3"))) console.error(`✗ ${bad.filter((x) => x.startsWith("G3")).length} sounds: ${bad.find((x) => x.startsWith("G3"))}`);
console.log(bad.length ? `RR-489 gate: RED (${bad.length})` : `RR-489 gate: GREEN · ${pack.PACK_LINE} · ${pack.packClips().size} sounds · ${pack.packRows().length} rows · compared with ${served.length} served items`);
process.exit(bad.length ? 1 : 0);
