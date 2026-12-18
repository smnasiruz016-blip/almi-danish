// RR-450 · writing length. Every Danish writing task's `charBand` is a WORD target, despite its name (PD1 40–120, PD2
// 80–180, PD3 120–250, Studieprøven 200–400: as characters, a PD3 opinion text with two arguments would be ~30 words).
// The composers counted characters against it ("817 characters · target 150–250" for a 150-word answer). The counter
// and the target now use the same unit: words. Gate: scripts/gates/rr450-word-counter.mts.
export const BAND_UNIT = "words";

// RR-456 · a word must contain a letter or a digit (the Goethe #38 rule). Before, every run of non-space characters
// counted, so a lone dash was a word: "Jeg bor i København — det er godt." showed 8 words for 7.
const IS_WORD = /[\p{L}\p{N}]/u;
const realWords = (text: string) => text.split(/\s+/).filter((t) => IS_WORD.test(t));

/** Words as a learner counts them: whitespace-separated pieces that contain a letter or a digit. */
export function countWords(text: string): number {
  return realWords(text).length;
}

/** The AI feedback floor: at least this many characters of real words (dashes, dots and extra spaces do not count). */
export const MIN_GRADE_CHARS = 20;

/** Characters of the answer's real words, joined by one space: what the AI floor measures. */
export function gradableLength(text: string): number {
  return realWords(text).join(" ").length;
}
