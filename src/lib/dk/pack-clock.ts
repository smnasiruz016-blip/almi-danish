// RR-489 · the section clock of the 2026 mocks: the network mock countdown standard, as in AlmiPortuguese RR-486
// src/lib/pt/mock-clock.ts. (The older AlmiDanish mocks keep lib/dk/mock-shared.ts; same rules, another store.)
//
// Imports nothing: PackMockRunner (a client component) and the RR-489 gate both read it.
//
//   - each section's deadline is stored in the browser with the learner's answers, so a reload keeps both;
//   - a stored, unfinished attempt asks first: "Resume mock" or "Start a new mock";
//   - at zero while the learner is on the page the section ends by itself: inputs lock, "Time is up for this section",
//     what was answered is kept, and the next section is offered;
//   - if the deadline passed while the learner was away, NOTHING is submitted silently: the learner chooses "Submit what
//     I had" or "Start this section again".

export type StoredSection = { deadline: number; answers: Record<string, string>; done?: boolean };
export type ClockPhase = "fresh" | "running" | "expired-away";

export const packKey = (slug: string, section: string) => `almidanish.pack2026.${slug}.${section}`;

export function parseStored(raw: string | null): StoredSection | null {
  if (!raw) return null;
  try {
    const v = JSON.parse(raw) as Partial<StoredSection>;
    if (typeof v.deadline !== "number" || !Number.isFinite(v.deadline)) return null;
    const answers: Record<string, string> = {};
    if (v.answers && typeof v.answers === "object" && !Array.isArray(v.answers))
      for (const [k, x] of Object.entries(v.answers)) if (typeof x === "string") answers[k] = x;
    return v.done === true ? { deadline: v.deadline, answers, done: true } : { deadline: v.deadline, answers };
  } catch {
    return null;
  }
}
/** What a page load finds for the section the learner is in. */
export function phaseOnLoad(stored: StoredSection | null, now: number): ClockPhase {
  if (!stored) return "fresh";
  return now >= stored.deadline ? "expired-away" : "running";
}
/** The section to resume: the first one not closed; -1 when every section is closed. */
export const resumeIndex = (stored: (StoredSection | null)[]): number => stored.findIndex((s) => !s?.done);
export const hasUnfinished = (stored: (StoredSection | null)[]): boolean => stored.some(Boolean);
export const newDeadline = (now: number, minutes: number): number => now + minutes * 60_000;
export const secondsLeft = (deadline: number, now: number): number => Math.max(0, Math.ceil((deadline - now) / 1000));

export const TIME_UP_COPY = "Time is up for this section";
export const AWAY_COPY = "Time ran out for this section while you were away";
export const SUBMIT_WHAT_I_HAD = "Submit what I had";
export const START_AGAIN = "Start this section again";
export const RESUME_MOCK = "Resume mock";
export const START_NEW_MOCK = "Start a new mock";
