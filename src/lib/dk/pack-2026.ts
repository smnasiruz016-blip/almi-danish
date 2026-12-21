// RR-495 · 2 × Prøve i Dansk 1 in the 2026 shape (src/data/pack2026/pd1.json, original; see pd1() below).
// RR-489 · the 2026 mocks: 3 × Prøve i Dansk 2, 3 × Prøve i Dansk 3 (reading, writing, oral; there is NO listening paper),
// 3 × Indfødsretsprøven, 3 × Medborgerskabsprøven.
//
// SERVER ONLY. src/data/pack2026/*.json are the owner's packs byte for byte (_handoffs/factory/AlmiDanish/pack2026, keys
// checked blind in the *_KEYCHECK.md files). They hold every key and model answer, so a page gets toClientPack(), never a
// raw mock; the rest goes out with the marks, after Finish (gradePack).
//
// THE 2026 RULES. The pack was written from BEK 1627/2024. BEK 1687/2025 (in force since 1 Jan 2026, amended by BEK 300/2026)
// was compared with it on 20 Dec 2026: parts, levels, times and pass rules of Prøve i Dansk 2 and 3 are the same. What our
// tasks do NOT copy from the real test is said on the page (shorter texts; three pictures, not two).
import pdRaw from "@/data/pack2026/pd.json";
import pd1Raw from "@/data/pack2026/pd1.json";
import citizenshipRaw from "@/data/pack2026/citizenship.json";
import type { DanishItemSeed } from "./items";
import { SRC } from "./exam-facts";
import type { CefrLevel, DanishExam, DanishSkill, DanishTrack } from "./types";
import type { PackGroup, PackMark, PackMockClient, PackModel, PackPart, PackReveal, PackSpeakTask, PackTurn } from "./pack-shared";

/* ── the packs' own shapes ────────────────────────────────────────────────────────────────────────────────────────── */
interface RawCivic { id: string; section: "study_material" | "current_affairs" | "values"; theme: string; type: "mcq3" | "yes_no"; stem: string; options: Record<string, string>; key: string; answer: string; explanation_en: string; source: { title: string; url: string; checked: string }; as_of?: string }
interface RawItem { n: number; q?: string; key?: string; answer?: string; accept?: string[]; options?: Record<string, string>; reason_en: string; evidence: string }
interface RawTask { id: string; type: string; instructions_da: string; title?: string; text?: string; ads?: Record<string, string>; bank?: Record<string, string>; sentences?: Record<string, string>; texts?: Record<string, string>; paragraphs?: Record<string, string>; items: RawItem[] }
interface RawWrite { prompt_da: string; content_points?: string[]; min_words?: number | null; model_just_pass: string; model_strong: string; criteria_notes_en: { just_pass: string; strong: string }; chart?: { title: string; categories: string[]; series: Record<string, number[]> } }
interface RawQ { q: string; model_da: string }
interface RawPD2 {
  id: string; reading_1: { tasks: RawTask[] }; reading_2: { tasks: RawTask[] };
  writing: { part_1: { tasks: Record<"A" | "B", RawWrite> }; part_2: RawWrite };
  oral: { monologue: { topic_da: string; keyword_sheet_example: string[]; model_answer_da: string; examiner_questions: RawQ[] }; picture_conversation: { pictures_da: string[]; task_da: string; model_answer_da: string; examiner_questions: RawQ[] }; pair_conversation: { task_da: string; model_dialogue_da: ["A" | "B", string][] } };
}
interface RawPD3 {
  id: string; reading_1: RawTask; reading_2_and_3: { tasks: RawTask[] };
  writing: { part_1: RawWrite; part_2: { tasks: Record<"A" | "B", RawWrite> } };
  oral: { part_1_prepared: { topic_da: string; model_presentation_da: string; examiner_questions: RawQ[] }; part_2_unprepared: { topic_da: string; pictures_da: string[]; model_answer_da: string; examiner_questions: RawQ[] } };
}
const PD = pdRaw as unknown as { PD2: { mocks: RawPD2[] }; PD3: { mocks: RawPD3[] } };
const CITIZEN = citizenshipRaw as unknown as Record<"indfodsretsproven" | "medborgerskabsproven", { mocks: { id: string; questions: RawCivic[] }[] }>;

/* ── sound: Edge voices, rendered once (scripts/seed/render-audio.py); nothing speaks at runtime ──────────────────── */
export const FEMALE = "da-DK-ChristelNeural", MALE = "da-DK-JeppeNeural";
export const packClip = (id: string) => `/audio/dk/pack2026/${id}.mp3`;
export const packPicture = (id: string) => `/pictures/dk/${id}.svg`;
const CLIPS = new Map<string, { voice: string; text: string }[]>();
const clip = (id: string, voice: string, text: string) => { CLIPS.set(id, [{ voice, text }]); return packClip(id); };
/** Every pre-recorded sound, word for word from the packs: scripts/seed/build-audio-manifest.mts writes it out. */
export const packClips = () => CLIPS;

/* ── one gradable task, for the existing AI grader ────────────────────────────────────────────────────────────────── */
const PLACE = {
  pd1: { exam: "PD1" as DanishExam, track: "GETTING_STARTED" as DanishTrack },
  pd2: { exam: "PD2" as DanishExam, track: "PERMANENT_RESIDENCE" as DanishTrack },
  pd3: { exam: "PD3" as DanishExam, track: "CITIZENSHIP" as DanishTrack },
  indfodsret: { exam: "INDFODSRETSPROVEN" as DanishExam, track: "CITIZENSHIP" as DanishTrack },
  medborger: { exam: "MEDBORGERSKABSPROVEN" as DanishExam, track: "PERMANENT_RESIDENCE" as DanishTrack },
};
const TASKS = new Map<string, DanishItemSeed>();
function task(id: string, group: "pd1" | "pd2" | "pd3", skill: "WRITING" | "SPEAKING", prompt: string, criteria: string[]) {
  // PD2 is B1 in writing and B1+ in the oral test; the level list has no B1+, so the oral tasks are read at B1
  TASKS.set(id, { ...PLACE[group], skill: skill as DanishSkill, taskType: skill === "WRITING" ? "WRITING_PROMPT" : "SPEAKING_PROMPT", difficulty: "CORE", cefr: (group === "pd1" ? (skill === "WRITING" ? "A1" : "A2") : group === "pd2" ? "B1" : "B2") as CefrLevel, title: id, prompt, payload: { criteria }, answer: null, maxPoints: 0 });
}
export const packSeedById = (id: string): DanishItemSeed | undefined => TASKS.get(id);

/* ── a mock: what the page gets, and what it gets only after Finish ───────────────────────────────────────────────── */
interface Key { answer: string; accepted: string[] | null; shown: string; reason: string; evidence: string | null; source: PackMark["source"]; part: string; stem: string; options: { id: string; text: string }[]; place: { exam: DanishExam; track: DanishTrack }; skill: DanishSkill; asOf: string | null }
export interface PackMock { page: PackMockClient; keys: Map<string, Key>; models: Record<string, PackModel>; examSlug: string; official: { url: string; read: string }[] }
const READ = "2026-12-20";

/** More ways to say the same right answer (the pack lists one or two). Additive: the pack's own answers stay. */
const ALSO: Record<string, string[]> = {
  "PD2-M1-1.1-1": ["alle dage fra kl. 7 til 22", "hver dag kl. 7-22", "alle dage 7-22", "kl. 7-22"],
  "PD2-M1-1.1-3": ["i 14 dage", "to uger", "2 uger"],
  "PD2-M1-1.1-4": ["hvis man afleverer mere end 7 dage for sent", "mere end 7 dage for sent", "efter syv dage"],
  "PD2-M1-1.1-5": ["caféen på 1. sal", "på 1. sal", "i caféen", "caféen på første sal"],
  "PD2-M1-1.1-6": ["tilmelde sig", "man skal tilmelde sig på hjemmesiden"],
  "PD2-M1-1.1-7": ["to kroner"],
  "PD2-M2-1.1-1": ["1. april", "1/4"],
  "PD2-M2-1.1-2": ["plast og papir"],
  "PD2-M2-1.1-4": ["hver anden uge", "hver 2. uge", "hver fjortende dag"],
  "PD2-M2-1.1-5": ["på biblioteket", "i borgerservice", "på biblioteket eller i borgerservice", "biblioteket og borgerservice"],
  "PD2-M2-1.1-6": ["senest en uge før", "1 uge før", "en uge i forvejen"],
  "PD2-M2-1.1-7": ["på genbrugspladsen"],
  "PD2-M3-1.1-2": ["0 kr.", "0 kroner", "det koster ikke noget"],
  "PD2-M3-1.1-3": ["gå i bad", "tage bad", "bade uden badetøj", "vaske sig uden badetøj"],
  "PD2-M3-1.1-4": ["fotografere", "man må ikke tage billeder", "tage fotos"],
  "PD2-M3-1.1-5": ["voksne, der ikke kan svømme"],
  "PD2-M3-1.1-6": ["receptionen"],
  "PD2-M3-1.1-7": ["i 30 dage", "en måned"],
};

/** The real task B gives SIX statements; the pack has two per mock. Four more per mock, so the task has the real shape. The
 *  pack's two stay first: its model answers write about "det første" and "det andet udsagn". */
export const MORE_STATEMENTS: Record<string, string[]> = {
  "PD3-M1": ["»Børn lærer bedre, når de skriver i hånden.«", "»Det er forældrenes ansvar, at børn bruger skærme fornuftigt.«", "»Digitale hjælpemidler gør skolen mere lige for elever, der har svært ved at læse.«", "»Læreren skal selv bestemme, hvornår eleverne bruger computer.«"],
  "PD3-M2": ["»Man lærer mere af et job end af endnu et år på skolebænken.«", "»Et sabbatår er kun for unge, hvis forældre har penge.«", "»Samfundet har brug for, at de unge bliver hurtigere færdige med uddannelsen.«", "»Den, der har holdt en pause, vælger oftere den rigtige uddannelse.«"],
  "PD3-M3": ["»Flere busser og tog hjælper mere end nye afgifter.«", "»Det er urimeligt, at de rige kan købe sig til at køre, mens andre må lade være.«", "»Ren luft er vigtigere end hurtig transport.«", "»Butikkerne i centrum lukker, hvis kunderne ikke kan køre derind.«"],
};

const letters = (o: Record<string, string>) => Object.entries(o).map(([id, text]) => ({ id, text }));
/** One reading task → the parts on the page, and its keys. */
function reading(mock: string, group: "pd2" | "pd3", t: RawTask, keys: PackMock["keys"]): PackPart[] {
  const base = `${mock}-${t.id}`, part = `${t.title ?? t.instructions_da.split(". ")[0]}`;
  const put = (i: RawItem, options: { id: string; text: string }[], accepted: string[] | null): string => {
    const id = `${base}-${i.n}`, answer = accepted ? i.answer! : i.key!;
    keys.set(id, { answer, accepted, shown: accepted ? accepted[0] : `${answer}${options.length ? `. ${options.find((o) => o.id === answer)!.text}` : ""}`, reason: i.reason_en, evidence: i.evidence, source: null, part, stem: i.q ?? "", options, place: PLACE[group], skill: "READING", asOf: null });
    return id;
  };
  const stemOf = (i: RawItem) => (!i.q || /^\[\d+\]$/.test(i.q) ? `Hul ${i.n}` : i.q);
  const text = (body: string): PackPart => ({ kind: "texts", id: `${base}-T`, title: t.title ?? "", instruction: null, texts: [{ id: `${base}-T1`, title: t.title ?? "Tekst", body }] });
  const bank = t.ads ?? t.bank ?? t.sentences ?? t.texts ?? t.paragraphs;
  if (t.type === "short_answer") return [text(t.text!), { kind: "short", id: base, title: t.title ?? "", instruction: t.instructions_da, items: t.items.map((i) => ({ id: put(i, [], [i.answer!, ...(i.accept ?? []), ...(ALSO[`${base}-${i.n}`] ?? [])]), stem: i.q! })) }];
  if (t.type === "mcq3" || t.type === "cloze4") return [text(t.text!), { kind: "quiz", id: base, title: t.title ?? "", instruction: t.instructions_da, items: t.items.map((i) => ({ id: put(i, letters(i.options!), null), stem: stemOf(i), options: letters(i.options!), asOf: null })) }];
  if (!bank) throw new Error(`${base}: unknown task type ${t.type}`);
  const options = letters(bank), words = t.type === "gap_bank";
  return [...(t.text ? [text(t.text)] : []), { kind: "match", id: base, title: t.title ?? "", instruction: t.instructions_da, bank: options, listed: !words, once: t.type !== "scan_match", items: t.items.map((i) => ({ id: put(i, options, null), stem: stemOf(i) })) }];
}

const PD2_CRITERIA = ["All four points of the task are answered", "The tone fits the reader and the kind of text", "The text holds together: order, paragraphs, linking words", "Vocabulary, word order and grammar at B1"];
const PD3_CRITERIA = ["Every point of the task is answered", "Clear structure and linking; the argument can be followed", "Varied vocabulary that fits the reader", "Grammar and word order at B2: complex sentences, few errors"];
const ORAL2 = ["Answers the task and gives reasons or examples", "Understands the questions and answers what is asked", "Connected, understandable Danish", "Vocabulary and grammar at B1+"];
const ORAL3 = ["Presents and argues clearly, with reasons and examples", "Understands the questions and answers them fully", "Connected, fairly varied Danish", "Vocabulary and grammar at B2"];
const BOTH = (w: RawWrite, points: string[]): PackModel => ({ texts: [{ name: "Model answer: just passes", text: w.model_just_pass, note: w.criteria_notes_en.just_pass, audio: null }, { name: "Model answer: strong", text: w.model_strong, note: w.criteria_notes_en.strong, audio: null }], lines: [], points });

/** A talk followed by the examiner's questions, each one recorded. */
function talk(id: string, o: { title: string; note: string | null; prompt: string; promptAudio?: boolean; pictures?: string[]; notes?: boolean; first: PackTurn; qs: RawQ[]; answer: number; model: string; points: string[]; voices: [string, string]; group: "pd1" | "pd2" | "pd3"; modelName: string }, models: PackMock["models"]): PackSpeakTask {
  const [ask, say] = o.voices, pictures = o.pictures ?? [];
  task(id, o.group, "SPEAKING", [o.prompt, pictures.length ? pictures.join("\n") : "", `Eksaminators spørgsmål:\n${o.qs.map((q) => `- ${q.q}`).join("\n")}`].filter(Boolean).join("\n\n"), o.points);
  models[id] = {
    points: o.points, texts: [{ name: o.modelName, text: o.model, note: null, audio: clip(`${id}-M`, say, o.model) }],
    lines: o.qs.flatMap((q, i) => [{ who: "Eksaminator", text: q.q, audio: clip(`${id}-Q${i + 1}`, ask, q.q) }, { who: "Dig", text: q.model_da, audio: clip(`${id}-A${i + 1}`, say, q.model_da) }]),
  };
  return { id, title: o.title, note: o.note, prompt: o.prompt, promptAudio: o.promptAudio ? clip(`${id}-P`, ask, o.prompt) : null, notes: Boolean(o.notes), pictures: pictures.map((alt, i) => ({ src: packPicture(`${id}-${i + 1}`), alt: alt.replace(/^Billede \d: /, "") })), turns: [o.first, ...o.qs.map((_, i): PackTurn => ({ audio: packClip(`${id}-Q${i + 1}`), who: "examiner", prep: 0, seconds: o.answer }))] };
}
const MORE_PICTURES = "The real test shows two pictures for a topic; here you get three.";
const SHORTER = "Our texts are shorter than in the real test, so use the time to check your answers.";

function pd2(m: RawPD2, n: number): PackMock {
  const keys: PackMock["keys"] = new Map(), models: PackMock["models"] = {}, id = (x: string) => `${m.id}-${x}`;
  const voices: [string, string] = n % 2 ? [FEMALE, MALE] : [MALE, FEMALE], w1 = m.writing.part_1.tasks, w2 = m.writing.part_2, o = m.oral;
  for (const k of ["A", "B"] as const) { task(id(`W1-${k}`), "pd2", "WRITING", `${w1[k].prompt_da}\n\nDe fire punkter: ${w1[k].content_points!.join("; ")}`, PD2_CRITERIA); models[id(`W1-${k}`)] = BOTH(w1[k], PD2_CRITERIA); }
  task(id("W2"), "pd2", "WRITING", w2.prompt_da, [...PD2_CRITERIA, "At least 100 words"]); models[id("W2")] = BOTH(w2, [...PD2_CRITERIA, "At least 100 words"]);
  const pair = o.pair_conversation, A = pair.model_dialogue_da.filter(([s]) => s === "A").map(([, t]) => t), B = pair.model_dialogue_da.filter(([s]) => s === "B").map(([, t]) => t);
  task(id("O3"), "pd2", "SPEAKING", `${pair.task_da}\n\nDen anden deltager siger:\n${A.map((t) => `- ${t}`).join("\n")}`, ORAL2);
  models[id("O3")] = { points: ORAL2, texts: [], lines: pair.model_dialogue_da.map(([s, text], i) => ({ who: s === "A" ? "Den anden deltager" : "Dig", text, audio: clip(`${id("O3")}-${s}${Math.floor(i / 2) + 1}`, s === "A" ? voices[0] : voices[1], text) })) };
  const tasks: PackSpeakTask[] = [
    talk(id("O1"), { title: "Delprøve 1 · fortæl om et emne", note: "About 1½ minutes, then the examiner's questions. In the real test you choose your own topic and may bring one A4 page of key words.", prompt: o.monologue.topic_da, notes: true, first: { audio: null, who: null, prep: 0, seconds: 90 }, qs: o.monologue.examiner_questions, answer: 45, model: o.monologue.model_answer_da, modelName: "Model talk", points: ORAL2, voices, group: "pd2" }, models),
    talk(id("O2"), { title: "Delprøve 2 · samtale om billeder", note: MORE_PICTURES, prompt: o.picture_conversation.task_da, promptAudio: true, pictures: o.picture_conversation.pictures_da, first: { audio: null, who: null, prep: 30, seconds: 150 }, qs: o.picture_conversation.examiner_questions, answer: 60, model: o.picture_conversation.model_answer_da, modelName: "Model answer", points: ORAL2, voices, group: "pd2" }, models),
    { id: id("O3"), title: "Delprøve 2 · samtale med den anden deltager", note: "The real test is taken in pairs. Here the other person is recorded: listen, then answer.", prompt: pair.task_da, promptAudio: clip(`${id("O3")}-P`, voices[1], pair.task_da), notes: false, pictures: [], turns: A.map((_, i) => ({ audio: packClip(`${id("O3")}-A${i + 1}`), who: "partner" as const, prep: i ? 0 : 30, seconds: 30 })) },
  ];
  if (A.length !== B.length) throw new Error(`${m.id}: the pair conversation is not one line each`);
  return {
    keys, models, examSlug: "prove-i-dansk-2", official: [{ url: SRC.pd2, read: READ }, { url: SRC.order, read: READ }],
    page: {
      slug: `prove-i-dansk-2-${n}`, group: "pd2", title: `Prøve i Dansk 2 · complete timed mock ${n}`, real: null, asOf: null, ahead: o.monologue.topic_da,
      lead: "Reading, writing and the oral test, with the official times. There is no separate listening paper: you listen in the oral test.",
      sections: [
        { code: "L1", name: "Læseforståelse 1", minutes: 30, notes: ["No dictionary.", SHORTER], parts: m.reading_1.tasks.flatMap((t) => reading(m.id, "pd2", t, keys)) },
        { code: "L2", name: "Læseforståelse 2", minutes: 60, notes: ["No dictionary.", SHORTER], parts: m.reading_2.tasks.flatMap((t) => reading(m.id, "pd2", t, keys)) },
        { code: "SKR", name: "Skriftlig fremstilling", minutes: 90, notes: ["You may use a dictionary. You get one grade for both parts; with part 1 only you cannot pass."], parts: [
          { kind: "write", id: id("W1"), title: "Delprøve 1 · formel henvendelse", note: "Choose A or B. The real test sets no length for this part.", prompt: "Vælg opgave A eller B.", points: [], min: null, choices: (["A", "B"] as const).map((k) => ({ id: id(`W1-${k}`), text: w1[k].prompt_da, points: w1[k].content_points!, chart: null, statements: [] })) },
          { kind: "write", id: id("W2"), title: "Delprøve 2 · uformel e-mail", note: null, prompt: w2.prompt_da, points: w2.content_points!, min: w2.min_words ?? 100, choices: null },
        ] },
        { code: "MDT", name: "Mundtlig kommunikation", minutes: 20, notes: ["The real oral test takes 30 minutes for two people, or 20 minutes alone, with the grading."], parts: [{ kind: "speak", id: id("O"), tasks }] },
      ],
    },
  };
}

function pd3(m: RawPD3, n: number): PackMock {
  const keys: PackMock["keys"] = new Map(), models: PackMock["models"] = {}, id = (x: string) => `${m.id}-${x}`;
  const voices: [string, string] = n % 2 ? [MALE, FEMALE] : [FEMALE, MALE], w1 = m.writing.part_1, { A, B } = m.writing.part_2.tasks, o1 = m.oral.part_1_prepared, o2 = m.oral.part_2_unprepared;
  const long = [...PD3_CRITERIA, "At least 200 words"];
  task(id("W1"), "pd3", "WRITING", w1.prompt_da, PD3_CRITERIA); models[id("W1")] = BOTH(w1, PD3_CRITERIA);
  const given = [...B.prompt_da.matchAll(/»[^«]+«/g)].map((x) => x[0]), statements = [...given, ...MORE_STATEMENTS[m.id]];
  if (given.length !== 2 || !B.prompt_da.startsWith("Læs de to udsagn:")) throw new Error(`${m.id}: task B has another shape`);
  // "Læs de to udsagn: 1) … 2) … Skriv …" → the six statements are a list; the instruction keeps the pack's words
  const taskB = `Læs de seks udsagn. ${B.prompt_da.slice(B.prompt_da.lastIndexOf("«") + 1).trim().replace("kommenterer et eller begge udsagn", "kommenterer et eller to af udsagnene").replace("kommenterer udsagnene", "kommenterer et eller to af udsagnene")}`;
  task(id("W2-A"), "pd3", "WRITING", `${A.prompt_da}\n\n${A.chart!.title}\n${Object.entries(A.chart!.series).map(([y, v]) => `${y}: ${A.chart!.categories.map((c, i) => `${c} ${v[i]}`).join(", ")}`).join("\n")}`, long); models[id("W2-A")] = BOTH(A, long);
  task(id("W2-B"), "pd3", "WRITING", `${taskB}\n\n${statements.map((s, i) => `${i + 1}) ${s}`).join("\n")}`, long); models[id("W2-B")] = BOTH(B, long);
  const tasks: PackSpeakTask[] = [
    talk(id("O1"), { title: "Delprøve 1 · forberedt oplæg", note: "About 2 minutes, then the examiner's questions. In the real test the examiner chooses the topic and you get it five working days before.", prompt: o1.topic_da, notes: true, first: { audio: null, who: null, prep: 0, seconds: 120 }, qs: o1.examiner_questions, answer: 50, model: o1.model_presentation_da, modelName: "Model presentation", points: ORAL3, voices, group: "pd3" }, models),
    talk(id("O2"), { title: "Delprøve 2 · uforberedt emne", note: `You have about ten seconds to look at the pictures. ${MORE_PICTURES}`, prompt: `${o2.topic_da}. Fortæl, hvad billederne viser om emnet, og hvad du selv mener.`, promptAudio: true, pictures: o2.pictures_da, first: { audio: null, who: null, prep: 10, seconds: 150 }, qs: o2.examiner_questions, answer: 50, model: o2.model_answer_da, modelName: "Model answer", points: ORAL3, voices, group: "pd3" }, models),
  ];
  return {
    keys, models, examSlug: "prove-i-dansk-3", official: [{ url: SRC.pd3, read: READ }, { url: SRC.order, read: READ }],
    page: {
      slug: `prove-i-dansk-3-${n}`, group: "pd3", title: `Prøve i Dansk 3 · complete timed mock ${n}`, real: null, asOf: null, ahead: o1.topic_da,
      lead: "Reading, writing and the oral test, with the official times. There is no separate listening paper: you listen in the oral test.",
      sections: [
        { code: "L1", name: "Læseforståelse 1", minutes: 25, notes: ["No dictionary.", SHORTER], parts: reading(m.id, "pd3", m.reading_1, keys) },
        { code: "L23", name: "Læseforståelse 2 og 3", minutes: 65, notes: ["No dictionary.", SHORTER], parts: m.reading_2_and_3.tasks.flatMap((t) => reading(m.id, "pd3", t, keys)) },
        { code: "SKR", name: "Skriftlig fremstilling", minutes: 150, notes: ["You may use a dictionary. Part 2 decides the grade: without a pass in part 2 you cannot get 02 or more in writing."], parts: [
          { kind: "write", id: id("W1"), title: "Delprøve 1 · uformel e-mail", note: "The real test sets no length for this part.", prompt: w1.prompt_da, points: w1.content_points!, min: null, choices: null },
          { kind: "write", id: id("W2"), title: "Delprøve 2 · sammenhængende tekst", note: "Choose A or B.", prompt: "Vælg opgave A eller B.", points: [], min: 200, choices: [
            { id: id("W2-A"), text: A.prompt_da, points: [], statements: [], chart: { title: A.chart!.title, categories: A.chart!.categories, series: Object.entries(A.chart!.series).map(([name, values]) => ({ name, values })), picture: packPicture(id("W2-A")) } },
            { id: id("W2-B"), text: taskB, points: [], statements, chart: null },
          ] },
        ] },
        { code: "MDT", name: "Mundtlig kommunikation", minutes: 15, notes: ["The real oral test takes 15 minutes, with the grading."], parts: [{ kind: "speak", id: id("O"), tasks }] },
      ],
    },
  };
}

/* ── Prøve i Dansk 1 (RR-495) ───────────────────────────────────────────────────────────────────────────────────────
 * The 2026 test, from danskogproever.dk ("Information om Prøve i Dansk 1 til selvstuderende", read 21 Dec 2026):
 * reading 1 h 15 without aids (1A short answers, 1B four options, 2 situations and ads, 3A and 3B two gaps and five words,
 * 4 text-message conversations, 5 a form), writing 45 minutes with a dictionary (about 40 words on your own topic; two
 * notices and a form), oral 15 minutes alone (three picture sheets of about 2 minutes, then extra questions). */
interface Pd1Item { n: number; q?: string; key?: string; answer?: string; accept?: string[]; options?: Record<string, string>; reason_en: string; evidence: string }
interface Pd1Texts { instructions_da: string; texts: { id: string; title: string; body: string }[]; items: Pd1Item[] }
interface Pd1Gap { instructions_da: string; title: string; text: string; bank: Record<string, string>; items: Pd1Item[] }
interface Pd1Sheet { picture_da: string; prompt_da: string; model_da: string; examiner_questions: RawQ[] }
interface RawPD1 {
  id: string;
  reading: { t1a: Pd1Texts; t1b: Pd1Texts; t2: { instructions_da: string; ads: Record<string, string>; items: Pd1Item[] }; t3a: Pd1Gap; t3b: Pd1Gap; t4: Pd1Texts; t5: { instructions_da: string; title: string; text: string; form_title: string; items: Pd1Item[] } };
  writing: { w1: Record<"A" | "B", RawWrite>; w2: RawWrite };
  oral: { topic_da: string; sheets: Pd1Sheet[]; extra: Omit<Pd1Sheet, "picture_da"> };
}
const PD1 = pd1Raw as unknown as { PD1: { mocks: RawPD1[] } };
const PD1_WRITE = ["The text answers the task and the reader understands it", "Simple sentences about everyday life", "Vocabulary and grammar at A1"];
const PD1_ORAL = ["Tells about the picture and the topic", "Understands the examiner's questions and answers them", "Simple, understandable Danish at A2"];

function pd1(m: RawPD1, n: number): PackMock {
  const keys: PackMock["keys"] = new Map(), models: PackMock["models"] = {}, id = (x: string) => `${m.id}-${x}`, r = m.reading;
  const voices: [string, string] = n % 2 ? [FEMALE, MALE] : [MALE, FEMALE];
  const put = (part: string, code: string, i: Pd1Item, options: { id: string; text: string }[]): string => {
    const qid = id(`${code}-${i.n}`), accepted = i.answer ? [i.answer, ...(i.accept ?? [])] : null, answer = accepted ? i.answer! : i.key!;
    keys.set(qid, { answer, accepted, shown: accepted ? accepted[0] : `${answer}. ${options.find((o) => o.id === answer)!.text}`, reason: i.reason_en, evidence: i.evidence, source: null, part, stem: i.q ?? "", options, place: PLACE.pd1, skill: "READING", asOf: null });
    return qid;
  };
  const texts = (code: string, title: string, ts: { id: string; title: string; body: string }[]): PackPart => ({ kind: "texts", id: id(`${code}-T`), title, instruction: null, texts: ts.map((t) => ({ id: id(`${code}-T-${t.id}`), title: t.title, body: t.body })) });
  const quiz = (code: string, title: string, t: Pd1Texts): PackPart[] => [texts(code, title, t.texts), { kind: "quiz", id: id(code), title, instruction: t.instructions_da, items: t.items.map((i) => { const o = letters(i.options!); return { id: put(title, code, i, o), stem: i.q!, options: o, asOf: null }; }) }];
  const short = (code: string, title: string, instruction: string, items: Pd1Item[]): PackPart => ({ kind: "short", id: id(code), title, instruction, items: items.map((i) => ({ id: put(title, code, i, []), stem: i.q! })) });
  const gap = (code: string, title: string, t: Pd1Gap): PackPart[] => { const bank = letters(t.bank); return [texts(code, title, [{ id: "1", title: t.title, body: t.text }]), { kind: "match", id: id(code), title, instruction: t.instructions_da, bank, listed: true, once: true, items: t.items.map((i) => ({ id: put(title, code, i, bank), stem: `Hul ${i.n}` })) }]; };
  const ads = letters(r.t2.ads);
  const w1 = m.writing.w1, w2 = m.writing.w2, o = m.oral;
  for (const k of ["A", "B"] as const) { task(id(`W1-${k}`), "pd1", "WRITING", `${w1[k].prompt_da}\n\n${w1[k].content_points!.join("\n")}`, PD1_WRITE); models[id(`W1-${k}`)] = BOTH(w1[k], PD1_WRITE); }
  task(id("W2"), "pd1", "WRITING", `${w2.prompt_da}\n\n${w2.content_points!.join("\n")}`, PD1_WRITE); models[id("W2")] = BOTH(w2, PD1_WRITE);
  const sheet = (s: Pd1Sheet, i: number) => talk(id(`O${i + 1}`), { title: `Billedark ${i + 1} · ${o.topic_da}`, note: i ? null : "In the real test you bring three products about your topic (picture sheets you made). Tell about each one for about 2 minutes; the examiner asks a few questions.", prompt: s.prompt_da, pictures: [s.picture_da], first: { audio: null, who: null, prep: 15, seconds: 120 }, qs: s.examiner_questions, answer: 30, model: s.model_da, modelName: "Model answer", points: PD1_ORAL, voices, group: "pd1" }, models);
  const tasks: PackSpeakTask[] = [
    ...o.sheets.map(sheet),
    talk(id("O4"), { title: "Ekstra spørgsmål", note: "About 2 minutes: your favourite, your home country, your plans.", prompt: o.extra.prompt_da, first: { audio: null, who: null, prep: 0, seconds: 30 }, qs: o.extra.examiner_questions, answer: 30, model: o.extra.model_da, modelName: "Model answer", points: PD1_ORAL, voices, group: "pd1" }, models),
  ];
  return {
    keys, models, examSlug: "prove-i-dansk-1", official: [{ url: SRC.pd1, read: "2026-12-21" }],
    page: {
      slug: `prove-i-dansk-1-${n}`, group: "pd1", title: `Prøve i Dansk 1 · complete timed mock ${n}`, real: null, asOf: null, ahead: o.topic_da,
      lead: "The 2026 test: reading (five tasks), writing and the oral test, with the official times. There is no listening paper: you listen in the oral test.",
      sections: [
        { code: "LAES", name: "Læsning", minutes: 75, notes: ["No dictionary or other aids."], parts: [
          texts("1A", "Opgave 1A", r.t1a.texts), short("1A", "Opgave 1A", r.t1a.instructions_da, r.t1a.items),
          ...quiz("1B", "Opgave 1B", r.t1b),
          { kind: "match", id: id("2"), title: "Opgave 2", instruction: r.t2.instructions_da, bank: ads, listed: true, once: true, items: r.t2.items.map((i) => ({ id: put("Opgave 2", "2", i, ads), stem: i.q! })) },
          ...gap("3A", "Opgave 3A", r.t3a), ...gap("3B", "Opgave 3B", r.t3b),
          ...quiz("4", "Opgave 4", r.t4),
          texts("5", "Opgave 5", [{ id: "1", title: r.t5.title, body: r.t5.text }]), short("5", "Opgave 5", `${r.t5.instructions_da} Blanket: ${r.t5.form_title}.`, r.t5.items),
        ] },
        { code: "SKR", name: "Skrivning", minutes: 45, notes: ["You may use a dictionary, a picture dictionary, a word list and a verb list."], parts: [
          { kind: "write", id: id("W1"), title: "Delprøve 1 · en kort tekst om dig selv", note: "About 40 words. In the real test you prepare two topics with 1–3 of your own pictures each, and one is drawn by lot.", prompt: "Vælg emne A eller B.", points: [], min: null, choices: (["A", "B"] as const).map((k) => ({ id: id(`W1-${k}`), text: w1[k].prompt_da, points: w1[k].content_points!, chart: null, statements: [] })) },
          { kind: "write", id: id("W2"), title: "Delprøve 2 · opslag og skema", note: null, prompt: w2.prompt_da, points: w2.content_points!, min: null, choices: null },
        ] },
        { code: "MDT", name: "Mundtlig prøve", minutes: 15, notes: ["The real oral test takes 15 minutes alone with the examiner, with the result."], parts: [{ kind: "speak", id: id("O"), tasks }] },
      ],
    },
  };
}

/* ── the two knowledge tests ──────────────────────────────────────────────────────────────────────────────────────── */
const SECTION = { study_material: "Official study material", current_affairs: "Current affairs", values: "Danish values" } as const;
function civics(kind: "indfodsretsproven" | "medborgerskabsproven", m: { id: string; questions: RawCivic[] }, n: number): PackMock {
  const ir = kind === "indfodsretsproven", keys: PackMock["keys"] = new Map(), name = ir ? "Indfødsretsprøven" : "Medborgerskabsprøven";
  const asOf = m.questions.find((q) => q.as_of)?.as_of ?? null;
  for (const q of m.questions) keys.set(q.id, { answer: q.key, accepted: null, shown: `${q.key}. ${q.options[q.key]}`, reason: q.explanation_en, evidence: null, source: { title: q.source.title, url: q.source.url, checked: q.source.checked }, part: ir ? SECTION[q.section] : q.theme[0].toUpperCase() + q.theme.slice(1), stem: q.stem, options: letters(q.options), place: PLACE[ir ? "indfodsret" : "medborger"], skill: "KNOWLEDGE", asOf: q.as_of ?? null });
  return {
    keys, models: {}, examSlug: kind, official: [{ url: ir ? SRC.ir : SRC.mb, read: READ }],
    page: {
      slug: `${kind}-2026-${n}`, group: ir ? "indfodsret" : "medborger", title: `${name} · complete timed mock ${n}`, ahead: null, asOf,
      lead: ir ? "45 questions in 45 minutes: 35 from the study material, 5 on current affairs and 5 on Danish values." : "25 questions in 30 minutes on democracy, everyday life, culture and history.",
      real: ir ? { name, total: 45, need: 36, values: { total: 5, need: 4 } } : { name, total: 25, need: 20, values: null },
      sections: [{ code: "TEST", name, minutes: ir ? 45 : 30, notes: [], parts: [{ kind: "quiz", id: m.id, title: name, instruction: null, items: m.questions.map((q) => ({ id: q.id, stem: q.stem, options: letters(q.options), asOf: q.as_of ?? null })) }] }],
    },
  };
}

export const PACK_MOCKS: PackMock[] = [
  ...PD1.PD1.mocks.map((m, i) => pd1(m, i + 1)),
  ...PD.PD2.mocks.map((m, i) => pd2(m, i + 1)),
  ...PD.PD3.mocks.map((m, i) => pd3(m, i + 1)),
  ...CITIZEN.indfodsretsproven.mocks.map((m, i) => civics("indfodsretsproven", m, i + 1)),
  ...CITIZEN.medborgerskabsproven.mocks.map((m, i) => civics("medborgerskabsproven", m, i + 1)),
];
export const packBySlug = (slug: string) => PACK_MOCKS.find((m) => m.page.slug === slug);
export const packGroup = (g: PackGroup) => PACK_MOCKS.filter((m) => m.page.group === g);
export const packForExam = (slug: string) => PACK_MOCKS.filter((m) => m.examSlug === slug);
/** What the page gets: nothing in it gives an answer away. */
export const toClientPack = (m: PackMock): PackMockClient => m.page;

/** A pack question or task is marked only by its own mock, never by the practice route. */
const IDS = new Set([...TASKS.keys(), ...PACK_MOCKS.flatMap((m) => [...m.keys.keys()])]);
export const isPackId = (id: string) => IDS.has(id);

/* ── marks and everything shown after Finish ──────────────────────────────────────────────────────────────────────── */
/** Short answers: capitals, dash type, spaces, a final full stop, "kr." and small opening words do not matter. */
const plain = (s: string) => s.toLowerCase().replace(/[–—−]/g, "-").replace(/\s*-\s*/g, "-").replace(/\bkr\b\.?/g, "kroner").replace(/\bkl\b\.?|\bklokken\b/g, "").replace(/[,;!?»«"]/g, " ").replace(/\s+/g, " ").trim().replace(/\.+$/, "").replace(/^(?:(?:den|det|i|på|ved|til|man skal|efter at have)\s+)+/, "");
export const shortAnswerOk = (accepted: string[], given: string) => Boolean(plain(given)) && accepted.some((a) => plain(a) === plain(given));

export function gradePack(m: PackMock, answers: Record<string, string>): PackReveal {
  const parts = new Map<string, { name: string; right: number; of: number }>();
  const marks = [...m.keys].map(([id, k]): PackMark => {
    const ok = k.accepted ? shortAnswerOk(k.accepted, answers[id] ?? "") : answers[id] === k.answer;
    const p = parts.get(k.part) ?? { name: k.part, right: 0, of: 0 };
    p.of++; if (ok) p.right++;
    parts.set(k.part, p);
    return { id, ok, answer: k.shown, reason: k.reason, evidence: k.evidence, source: k.source };
  });
  return { marks, models: m.models, score: { right: marks.filter((x) => x.ok).length, of: marks.length, parts: [...parts.values()] } };
}
/** The part name that counts for the "4 of the 5 values questions" rule. */
export const VALUES_PART = SECTION.values;

/* ── one database row per question or task ────────────────────────────────────────────────────────────────────────── */
export interface PackRow { id: string; track: DanishTrack; exam: DanishExam; skill: DanishSkill; taskType: "MCQ_SINGLE" | "TRUE_FALSE" | "MATCHING" | "CLOZE" | "WRITING_PROMPT" | "SPEAKING_PROMPT"; difficulty: "CORE"; title: string; prompt: string; payload: object; answer: object | null; maxPoints: number; active: true }
export function packRows(): PackRow[] {
  const rows = new Map<string, PackRow>();
  for (const m of PACK_MOCKS) for (const [id, k] of m.keys) {
    const taskType = k.accepted ? "CLOZE" : k.options.length === 2 ? "TRUE_FALSE" : k.options.length > 4 ? "MATCHING" : "MCQ_SINGLE";
    rows.set(id, {
      id, ...k.place, skill: k.skill, taskType, difficulty: "CORE", title: id, prompt: k.stem && !/^\[\d+\]$/.test(k.stem) ? k.stem : `${k.part}: hul ${id.split("-").pop()}`,
      payload: { pack: "2026-12", mock: m.page.slug, part: k.part, ...(k.accepted ? { shortAnswer: true } : { options: k.options.map((o) => o.text) }), explanation: k.reason, ...(k.evidence ? { evidence: k.evidence } : {}), ...(k.source ? { source: k.source } : {}), ...(k.asOf ? { asOf: k.asOf, refreshBeforeEachSitting: true } : {}) },
      answer: k.accepted ? { type: "SHORT_ANSWER", accepted: k.accepted } : { type: "OPTION", correctIndex: k.options.findIndex((o) => o.id === k.answer) }, maxPoints: 1, active: true,
    });
  }
  const models = Object.assign({}, ...PACK_MOCKS.map((m) => m.models)) as Record<string, PackModel>;
  for (const [id, seed] of TASKS)
    rows.set(id, { id, track: seed.track, exam: seed.exam, skill: seed.skill, taskType: seed.taskType as PackRow["taskType"], difficulty: "CORE", title: id, prompt: seed.prompt, payload: { pack: "2026-12", criteria: (seed.payload as { criteria: string[] }).criteria, model: models[id] }, answer: null, maxPoints: 0, active: true });
  return [...rows.values()];
}

/** Numbers the pages may state, counted from the mocks themselves. */
export const PACK_COUNTS = { pd1: packGroup("pd1").length, pd2: packGroup("pd2").length, pd3: packGroup("pd3").length, ir: packGroup("indfodsret").length, mb: packGroup("medborger").length, rows: IDS.size };
export const PACK_FULL = PACK_MOCKS.length;
/** the one sentence the pages use for what these mocks are */
export const PACK_LINE = `${PACK_FULL} complete timed mocks: ${PACK_COUNTS.pd1} for Prøve i Dansk 1, ${PACK_COUNTS.pd2} for Prøve i Dansk 2 and ${PACK_COUNTS.pd3} for Prøve i Dansk 3 (reading, writing and oral), ${PACK_COUNTS.ir} for Indfødsretsprøven and ${PACK_COUNTS.mb} for Medborgerskabsprøven`;
/** the day the current-affairs questions were checked (they are refreshed before each sitting) */
export const CURRENT_AS_OF = PACK_MOCKS.map((m) => m.page.asOf).filter((x): x is string => Boolean(x)).sort()[0];
