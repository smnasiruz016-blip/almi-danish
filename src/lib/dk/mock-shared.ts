// RR-445 · constants the mock RUNNER (a client component) needs. Kept apart from mocks.ts, which reads the item bundles
// from disk (fs) and must never be bundled for the browser.

/** The pack's area for the Danish-values questions (Indfødsretsprøven: 5 per form, 4 of 5 needed on the real test). */
export const VALUES_PART = "Værdier";
