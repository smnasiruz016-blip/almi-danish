// RR-450 · writing length. Every Danish writing task's `charBand` is a WORD target, despite its name (PD1 40–120, PD2
// 80–180, PD3 120–250, Studieprøven 200–400: as characters, a PD3 opinion text with two arguments would be ~30 words).
// The composers counted characters against it ("817 characters · target 150–250" for a 150-word answer). The counter
// and the target now use the same unit: words. Gate: scripts/gates/rr450-word-counter.mts.
export const BAND_UNIT = "words";

/** Words as a learner counts them: runs of non-space characters. */
export function countWords(text: string): number {
  return text.trim().match(/\S+/g)?.length ?? 0;
}
