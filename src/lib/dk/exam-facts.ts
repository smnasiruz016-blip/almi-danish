// RR-489 · ONE place for what the official sources say about the Danish tests. Pages, the checker and the gate read it here.
//
// The 2026 rules are BEK 1687 of 16 Dec 2025 (in force since 1 Jan 2026; BEK 300 of 20 Feb 2026 changes only § 41, how the
// results are recorded). It was read in full on 20 Dec 2026 and compared with the 2024 order. Prøve i Dansk 1 is NEW in
// 2026; Prøve i Dansk 2, 3 and Studieprøven have the same parts, levels, times and pass rules as before.
// Pass marks, fees and dates: danskogproever.dk (SIRI), read 20 Dec 2026. Permanent residence: nyidanmark.dk, read 18 Dec
// 2026; its income and fee figures were 2024 levels, so no page shows them.
export const CHECKED_ON = "2026-12-20";
const SIRI = "https://danskogproever.dk/borger";
export const SRC = {
  order: "https://www.retsinformation.dk/eli/lta/2025/1687",
  pd1: `${SIRI}/danskproever/om-proeve-i-dansk-1-og-krav-til-at-bestaa/`,
  pd2: `${SIRI}/danskproever/om-proeve-i-dansk-2-og-krav-til-at-bestaa/`,
  pd3: `${SIRI}/danskproever/om-proeve-i-dansk-3-indhold-og-bedoemmelse/`,
  sp: `${SIRI}/danskproever/om-studieproeven-sp-og-krav-til-at-bestaa/`,
  ir: `${SIRI}/indfoedsretsproeve-statsborgerskab/om-indfoedsretsproeven/`,
  mb: `${SIRI}/medborgerskabsproeve-permanent-ophold/om-medborgerskabsproeven/`,
  home: "https://danskogproever.dk/tilmeldingsfrister-og-proevedatoer/",
  ministry: "https://uim.dk/statsborgerskab/udenlandske-statsborgere/",
  danish: "https://uim.dk/statsborgerskab/udenlandske-statsborgere/betingelser/danskkundskaber/",
  years: "https://uim.dk/statsborgerskab/udenlandske-statsborgere/betingelser/ophold/",
  residence: "https://www.nyidanmark.dk/da/Du-vil-ans%C3%B8ge/Permanent-ophold/Permanent-ophold",
  citizenship: "https://uim.dk/media/gdqbaiqc/ansoegning-om-statsborgerskab-voksen-med-bilag-januar-2026.pdf",
} as const;

/* ── the approved sentences (DANISH_site_copy_fixes.md), pasted as they are ───────────────────────────────────────── */
export const NO_LISTENING = "The Danish tests (Prøve i Dansk 1, 2 and 3) have three parts: reading, writing and an oral test. There is no separate listening paper. Listening is assessed inside the oral test.";
export const LISTENING_DRILLS = "Our listening drills are oral-test preparation. They are not a separate part of the official exam.";
export const PD2_LEVEL = "Prøve i Dansk 2 is at CEFR level B1 in the written parts and B1+ in the oral test.";
export const PD3_LEVEL = "Prøve i Dansk 3 is at CEFR level B2 in all parts, written and oral.";
/** For Prøve i Dansk 2 and 3 (Prøve i Dansk 1 is passed or not passed; Studieprøven needs 02 in each part). */
export const PASS_RULE = "Each test gives three grades on the 7-point scale, for reading, writing and oral. The oral grade counts double, and you pass with an average of at least 2.0.";
export const RESIDENCE_RULE = "For permanent residence you must pass Prøve i Dansk 2 (or a test at the same or a higher level). You must meet the other basic conditions too, and at least 2 of 4 extra conditions:";
export const RESIDENCE_FOUR = [
  "pass Prøve i Dansk 3 (or a test at the same or a higher level);",
  "pass Medborgerskabsprøven, or show at least one year of active citizenship;",
  "have worked full time for at least 4 years within the last 4 years and 6 months;",
  "have a high enough average taxable income over the last 2 years.",
] as const;
export const RESIDENCE_FAST = "If you meet all 4 extra conditions, you can apply after 4 years of residence instead of 8.";
export const MEDBORGER_SHORT = "Medborgerskabsprøven is one way to meet a permanent-residence condition. You can meet the same condition with one year of active citizenship instead. Indfødsretsprøven does not count for this.";
export const IR_PASS = "36 of 45, including at least 4 of the 5 values questions";
export const MB_PASS = "20 of 25";
/** The Danish test: the ministry's page SRC.danish ("Prøve i Dansk 2"), read again on 2026-12-25. The rule is about NOT having received
 *  benefits; until that day this line said the opposite. */
export const DANISH_READ_ON = "2026-12-25";
export const CITIZENSHIP_RULE = "For Danish citizenship you normally need Prøve i Dansk 3 and Indfødsretsprøven, nine years of unbroken residence (fewer for some groups), work, and more. Prøve i Dansk 2 is enough if you have not received help under the Active Social Policy Act or the Integration Act in the last 2 years, and have not received benefits under these laws for more than 3 months in the last 9 years.";
/** the conditions in the ministry's application form (January 2026) and on its page on residence */
export const CITIZENSHIP_FACTS = [
  "Prøve i Dansk 3 and Indfødsretsprøven",
  "Normally 9 years of unbroken residence in Denmark; fewer for some groups, for example refugees (8) and Nordic citizens (2)",
  "Full-time work for at least 3 years and 6 months in the last 4 years",
  "You support yourself",
  "No overdue debt to the public",
] as const;
export const RESIDENCE_READ_ON = "2026-12-18";
/** the ministry's page SRC.ministry, read on 2 January 2027 */
export const DECIDES = "Only Folketinget can grant citizenship. On 2 January 2027 the Ministry of Immigration and Integration said that it does not process applications for citizenship until it is clear which conditions will apply, so the conditions here can change: read its page before you apply. The immigration authorities decide on residence.";

/* ── the tests, one by one ────────────────────────────────────────────────────────────────────────────────────────── */
export interface TestFact { slug: string; name: string; level: string; parts: string[]; pass: string; src: string }
export const TESTS: TestFact[] = [
  { slug: "prove-i-dansk-1", name: "Prøve i Dansk 1", level: "A1 written, A2+ oral", src: SRC.pd1, pass: "The whole test is passed or not passed; there are no grades.", parts: [
    "Reading: five tasks in 1 hour 15 minutes",
    "Writing: 45 minutes. A short text of about 40 words on a topic from your own everyday life, with your own pictures; then two notices and a form with contact details",
    "Oral: 15 minutes alone with the examiner, about a topic you chose, with a portfolio of three products",
  ] },
  { slug: "prove-i-dansk-2", name: "Prøve i Dansk 2", level: "B1 written, B1+ oral", src: SRC.pd2, pass: "Three grades; oral counts double; an average of at least 2.0.", parts: [
    "Reading: part 1 in 30 minutes, part 2 in 60 minutes, about 13 pages in all",
    "Writing: 1 hour 30 minutes. A formal letter (four points, task A or B) and an informal e-mail of at least 100 words",
    "Oral: 30 minutes in pairs. Your own topic with questions, a picture topic, and a conversation with the other candidate",
  ] },
  { slug: "prove-i-dansk-3", name: "Prøve i Dansk 3", level: "B2 written and oral", src: SRC.pd3, pass: "Three grades; oral counts double; an average of at least 2.0. Without a pass in writing part 2 you cannot get 02 or more in writing.", parts: [
    "Reading: part 1 in 25 minutes, parts 2 and 3 in 65 minutes, about 15 pages in all",
    "Writing: 2 hours 30 minutes. An informal e-mail, and a text of at least 200 words (task A or B)",
    "Oral: 15 minutes alone. A talk on a topic you get five working days before, then a topic you have not seen, with pictures",
  ] },
  { slug: "studieproven", name: "Studieprøven", level: "C1 written and oral", src: SRC.sp, pass: "At least 02 in each of the three parts.", parts: [
    "Reading: 25 and 65 minutes, 30–35 pages in all",
    "Writing: three hours, at least 400 words, one of three tasks",
    "Oral: 30 minutes",
  ] },
  { slug: "indfodsretsproven", name: "Indfødsretsprøven", level: "Knowledge test", src: SRC.ir, pass: `${IR_PASS}.`, parts: ["45 questions in 45 minutes with two or three options: 35 from the study material, 5 on current affairs, 5 on Danish values"] },
  { slug: "medborgerskabsproven", name: "Medborgerskabsprøven", level: "Knowledge test", src: SRC.mb, pass: `${MB_PASS}.`, parts: ["25 questions in 30 minutes with two or three options"] },
];
export const testFact = (slug: string) => TESTS.find((t) => t.slug === slug);

export const FEES = [
  { what: "Prøve i Dansk 1, 2 or 3 in 2027, if you pay yourself", fee: "1,689 kr.", src: SRC.home },
  { what: "Studieprøven in 2027, if you pay yourself", fee: "2,024 kr.", src: SRC.home },
  { what: "Indfødsretsprøven and Medborgerskabsprøven in 2027", fee: "Not yet set on 2 January 2027", src: SRC.home },
] as const;
export const DATES = [
  { what: "Studieprøven, written", date: "10 May 2027", src: SRC.home },
  { what: "Prøve i Dansk 3, written", date: "11 May 2027", src: SRC.home },
  { what: "Prøve i Dansk 2, written", date: "12 May 2027", src: SRC.home },
  { what: "Prøve i Dansk 1, written", date: "13 May 2027", src: SRC.home },
  { what: "Oral tests", date: "14–25 June 2027", src: SRC.home },
  { what: "Last day to sign up for the summer tests", date: "1 March 2027", src: SRC.home },
  { what: "Indfødsretsprøven and Medborgerskabsprøven", date: "26 May 2027 (sign up by 21 April 2027)", src: SRC.home },
] as const;
