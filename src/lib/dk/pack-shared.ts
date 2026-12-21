// RR-489 · what the browser and the server share about the 2026 mocks (Prøve i Dansk 2 and 3, Indfødsretsprøven,
// Medborgerskabsprøven). Imports nothing from the packs: no key, reason or model answer can reach the page through this
// file. The packs themselves are read only by pack-2026.ts (server).

export interface PackOption { id: string; text: string }
export interface PackQuestion { id: string; stem: string; options: PackOption[]; /** a current-affairs question: the day its answer was checked */ asOf: string | null }
export interface PackChart { title: string; categories: string[]; series: { name: string; values: number[] }[]; picture: string }

export type PackPart =
  /** texts to read; they stay on the screen while the tasks after them are answered */
  | { kind: "texts"; id: string; title: string; instruction: string | null; texts: { id: string; title: string; body: string }[] }
  /** pick one option per question (2, 3 or 4 options) */
  | { kind: "quiz"; id: string; title: string; instruction: string | null; items: PackQuestion[] }
  /** pick one of a shared list per question; `listed` = the list is printed above (long entries), else only in the menus */
  | { kind: "match"; id: string; title: string; instruction: string; bank: PackOption[]; listed: boolean; once: boolean; items: { id: string; stem: string }[] }
  /** a few words, typed */
  | { kind: "short"; id: string; title: string; instruction: string; items: { id: string; stem: string }[] }
  | { kind: "write"; id: string; title: string; note: string | null; prompt: string; choices: { id: string; text: string; points: string[]; chart: PackChart | null; statements: string[] }[] | null; points: string[]; min: number | null }
  | { kind: "speak"; id: string; tasks: PackSpeakTask[] };

/** One turn: an optional recorded line of the examiner or the partner, then the learner speaks. */
export interface PackTurn { audio: string | null; who: "examiner" | "partner" | null; prep: number; seconds: number }
export interface PackSpeakTask { id: string; title: string; note: string | null; prompt: string; promptAudio: string | null; pictures: { src: string; alt: string }[]; notes: boolean; turns: PackTurn[] }
export interface PackSection { code: string; name: string; minutes: number; notes: string[]; parts: PackPart[] }
export type PackGroup = "pd1" | "pd2" | "pd3" | "indfodsret" | "medborger";
export interface PackMockClient {
  slug: string; group: PackGroup; title: string; lead: string; sections: PackSection[];
  /** the topic of the prepared talk: the real test lets you prepare it at home */
  ahead: string | null;
  /** knowledge tests: the real pass rule */
  real: { name: string; total: number; need: number; values: { total: number; need: number } | null } | null;
  /** the day the current-affairs questions were checked */
  asOf: string | null;
}

/* ── what comes back after Finish ─────────────────────────────────────────────────────────────────────────────────── */
export interface PackMark { id: string; ok: boolean; answer: string; reason: string; evidence: string | null; source: { title: string; url: string; checked: string } | null }
export interface PackModel { texts: { name: string; text: string; note: string | null; audio: string | null }[]; lines: { who: string; text: string; audio: string | null }[]; points: string[] }
export interface PackReveal { marks: PackMark[]; score: { right: number; of: number; parts: { name: string; right: number; of: number }[] } | null; models: Record<string, PackModel> }

/** Prøve i Dansk 1 (2026): no grades. The written part and the oral part each get 'god', 'acceptabel' or 'under niveau'. You pass
 *  when both are god or acceptabel; a written 'under niveau' still passes with an oral 'god'; an oral 'under niveau' fails. */
export const PD1_RESULTS = ["god", "acceptabel", "under niveau"] as const;
export type Pd1Result = (typeof PD1_RESULTS)[number];
export const pd1Passes = (written: Pd1Result, oral: Pd1Result) => oral !== "under niveau" && (written !== "under niveau" || oral === "god");

export const sectionMinutes = (m: Pick<PackMockClient, "sections">) => m.sections.reduce((n, s) => n + s.minutes, 0);

/* ── the grade estimate of Prøve i Dansk 2 and 3 ──────────────────────────────────────────────────────────────────── */
export const GRADES = [-3, 0, 2, 4, 7, 10, 12] as const;
export type Grade = (typeof GRADES)[number];
export const gradeName = (g: Grade) => (g === 0 ? "00" : g === 2 ? "02" : String(g));
/** Reading marks to a grade. OUR OWN estimate (the pack's practice band): the official conversion is not published. */
export function readingGrade(right: number, of: number): Grade {
  const p = of ? (right / of) * 100 : 0;
  return p >= 90 ? 12 : p >= 80 ? 10 : p >= 65 ? 7 : p >= 50 ? 4 : p >= 40 ? 2 : p >= 20 ? 0 : -3;
}
/** The official rule: three grades, the oral one counts double, pass = an average of at least 2.0. */
export const average = (reading: Grade, writing: Grade, oral: Grade) => (reading + writing + 2 * oral) / 4;
export const passes = (reading: Grade, writing: Grade, oral: Grade) => average(reading, writing, oral) >= 2;
/** The AI gives three bands, not a grade. This is where each one stands in our estimate; the learner can change it. */
export const bandGrade = (b: "CLEAR" | "BORDERLINE" | "BELOW" | null): Grade => (b === "CLEAR" ? 7 : b === "BORDERLINE" ? 2 : b === "BELOW" ? 0 : -3);
const down = (x: number): Grade => [...GRADES].reverse().find((g) => g <= x) ?? -3;
/** One writing grade for two parts. PD3: part 2 decides, and without a pass in part 2 the grade stays below 02.
 *  PD2: an answer to part 1 only cannot pass. */
export function writingGrade(group: "pd2" | "pd3", part1: Grade | null, part2: Grade | null): Grade {
  if (part1 === null && part2 === null) return -3;
  const one = part1 ?? -3, two = part2 ?? -3;
  if (group === "pd3") return two < 2 ? down(Math.min(two, 0)) : part1 === null ? down(Math.min(two, 4)) : two;
  return part2 === null ? down(Math.min(one, 0)) : down((one + two) / 2);
}
export const oralGrade = (tasks: (Grade | null)[]): Grade => down(tasks.reduce<number>((n, g) => n + (g ?? -3), 0) / Math.max(1, tasks.length));
