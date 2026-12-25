// Deterministic, honest, varied content generator for the pSEO matrix.
// Every page is composed from its axes' REAL attributes; phrasing variants are
// selected by hash(slug) so text distributes across millions of pages without
// thin duplication. Honesty guardrails (spec §7): readiness = band/estimate,
// never an official SIRI / Ministry result; the citizenship and residence rules come
// from lib/dk/exam-facts.ts (official sources, with the day they were read).

import { ALL_EXAMS, examBySlug, type ExamMeta } from "@/lib/dk/registry";
import {
  hash, pick, studyPath, jobsPath,
  UNIVERSITIES, COUNTRIES, HUBS,
  type SeoUniversity, type SeoRole, type SeoCountry, type SeoSubject, type SeoHub,
} from "@/lib/seo/axes";
import { uniTeaches } from "@/lib/seo/subject-mapper";
import { CITIZENSHIP_RULE, DECIDES, LISTENING_DRILLS, NO_LISTENING, PASS_RULE, RESIDENCE_FAST, RESIDENCE_FOUR, RESIDENCE_RULE, MEDBORGER_SHORT, testFact } from "@/lib/dk/exam-facts";
import type { OriginBlock } from "@/lib/seo/origin-localization";

// Strip trailing punctuation from a concern fragment so it reads cleanly when
// we quote it inline (e.g. `"…recognised back home"` not `"…back home?."`).
const cleanConcern = (s: string) => s.replace(/\s*[.?;]+\s*$/, "").trim();

const SITE = "https://almidanish.almiworld.com";

export interface SeoPage {
  h1: string;
  subtitle: string;
  metaTitle: string;
  metaDescription: string;
  canonicalPath: string;
  /** Taught-gate: false = thin/untaught cell → route emits robots:{index:false}. */
  indexable: boolean;
  intro: string[];
  sections: { heading: string; body: string[] }[];
  faq: { q: string; a: string }[];
  related: { href: string; label: string }[];
  breadcrumbs: { name: string; path: string }[];
  jsonLd: Record<string, unknown>;
}

// Honest per-subject descriptors + whether the field is typically regulated.
const SUBJECT_META: Record<string, { field: string; regulated: boolean }> = {
  "medicine-health-sciences": { field: "medicine, nursing and the health sciences", regulated: true },
  "engineering-technology": { field: "engineering and applied technology", regulated: false },
  "computer-science-it": { field: "computer science, software and IT", regulated: false },
  "business-management": { field: "business, management and economics", regulated: false },
  "law": { field: "law and legal studies", regulated: true },
  "natural-sciences": { field: "the natural sciences", regulated: false },
  "arts-humanities": { field: "the arts and humanities", regulated: false },
  "social-sciences": { field: "the social sciences", regulated: false },
  "education": { field: "education and teaching", regulated: true },
  "mathematics-statistics": { field: "mathematics and statistics", regulated: false },
  "architecture-design": { field: "architecture and design", regulated: true },
  "agriculture-environment": { field: "agriculture and environmental science", regulated: false },
};

// The exam anchors the funnel links to. Prøve i Dansk 3 (B2) is the
// citizenship language exam and the lead hook; Prøve i Dansk 2 (B1 / B1+) is the
// permanent-residence exam; Studieprøven (C1) is the university route; the
// Indfødsretsprøven is the citizenship society-knowledge test.
const PD3 = examBySlug("prove-i-dansk-3")!; // citizenship language exam (B2)
const PD2 = examBySlug("prove-i-dansk-2")!; // permanent residence (B1 / B1+)
const STUDIE = examBySlug("studieproven")!; // university admission (C1)
const INDF = examBySlug("indfodsretsproven")!; // citizenship knowledge test

// A short roster of well-known Danish universities, named generically so the
// copy never fabricates a specific programme claim.
const DK_UNIS = "the University of Copenhagen, Aarhus University and other Danish universities";

// Shared honest fragments -----------------------------------------------------
const READINESS_LINE =
  "AlmiDanish gives you an honest readiness estimate — a per-skill band (Clear or Borderline) against each exam's real criteria — never an invented official SIRI or Ministry result.";
const CITIZENSHIP_HEDGE =
  `${CITIZENSHIP_RULE} ${DECIDES} Check the rules for your own case before you plan. We help you prepare fairly; we never claim to help anyone shortcut or beat the process.`;
const MISSION_LINE =
  "25% of AlmiDanish proceeds fund the Shamool Foundation's social mission.";
// RR-495: what a signed-in learner reads instead (their 48 hours began at sign-up). FunnelPage picks by sign-in state.
export const CTA_SIGNED_IN: Record<string, string> = {};
const CTA_LINE =
  "Reading and Listening practice is free. Try Writing and Speaking free for 48 hours, no card, with one AI-scored answer of each; unlimited AI feedback and the timed mocks are $15/month after, cancel anytime.";
CTA_SIGNED_IN[CTA_LINE] = "Reading and Listening practice is free. Unlimited AI feedback on Writing and Speaking (speaking answers are typed and graded as text) and the timed mocks are $15/month, cancel anytime.";

function levelForSubject(subjectSlug: string): ExamMeta {
  // Danish-taught study often asks for Studieprøven (C1) or Prøve i Dansk 3 (B2); the university decides. Regulated
  // fields point at Studieprøven, the others at Prøve i Dansk 3.
  return SUBJECT_META[subjectSlug]?.regulated ? STUDIE : PD3;
}

// Display label for an exam. Append the level only when the name doesn't already
// carry it, to avoid "Prøve i Dansk 3 (B2)" duplication when the name already
// shows the level. Knowledge tests carry "Knowledge test" as their level label.
function examLabel(e: ExamMeta): string {
  return e.name.includes(e.cefr) ? e.name : `${e.name} (${e.cefr})`;
}

// A few sibling internal links (same subject, other origin countries).
function relatedStudy(subject: SeoSubject, country: SeoCountry, seed: number): { href: string; label: string }[] {
  const others = COUNTRIES.filter((c) => c.slug !== country.slug);
  const picks = [others[seed % others.length], others[(seed * 7 + 3) % others.length], others[(seed * 13 + 5) % others.length]]
    .filter((c, i, a) => c && a.findIndex((x) => x.slug === c.slug) === i);
  const uniPick = UNIVERSITIES[(seed * 17) % UNIVERSITIES.length];
  return picks.map((c) => ({ href: studyPath(subject.slug, c.slug, uniPick.slug), label: `${subject.name} in Denmark from ${c.name}` }));
}

// ---- STUDY PAGE -------------------------------------------------------------
export function buildStudyPage(subject: SeoSubject, country: SeoCountry, uni: SeoUniversity, origin: OriginBlock): SeoPage {
  const path = studyPath(subject.slug, country.slug, uni.slug);
  const seed = hash(path);
  const sm = SUBJECT_META[subject.slug] ?? { field: subject.name.toLowerCase(), regulated: false };
  const level = levelForSubject(subject.slug);
  const uniPlace = [uni.city, uni.countryName].filter(Boolean).join(", ");

  // TAUGHT-GATE (rule #3): index only where the reference institution actually
  // lists the subject. A thin, untaught cell is noindexed and canonicals UP to
  // the subject hub — a route that EXISTS — never to a subject×origin URL with
  // no page (404). Taught leaves stay self-canonical + indexed (real intent).
  const taught = uniTeaches(uni, subject.slug);
  const canonicalPath = taught ? path : `/study-in-denmark/${subject.slug}`;

  const recognitionSection = {
    heading: `Using a Danish degree back in ${country.name}`,
    body: [
      origin.localized
        ? `In ${country.name}, recognition of a foreign degree goes through ${origin.recognitionBody}${origin.recognitionUrl ? ` (${origin.recognitionUrl})` : ""}. ${origin.equivalenceNote}`
        : origin.equivalenceNote,
      `A common concern for students from ${country.name} — "${cleanConcern(origin.commonConcern)}" — is worth planning early, alongside the language requirement.${origin.sourceNote ? ` (${origin.sourceNote})` : ""}${origin.searchTerms.length ? ` Students from ${country.name} commonly search for: ${origin.searchTerms.join(", ")}.` : ""}`,
    ],
  };

  const introVariants = [
    `Planning to study ${sm.field} in Denmark from ${country.name}? ${DK_UNIS} offer strong programmes across ${subject.name.toLowerCase()}. Many master's courses are taught in English — but for a Danish-taught programme, and for daily life, the step students most often underestimate is Danish itself.`,
    `${subject.name} is a popular reason students from ${country.name} look to Denmark. Whichever university and town you aim for, one thing shapes how smoothly you settle in and follow a Danish-taught programme: your Danish.`,
    `If you're coming from ${country.name} to study ${sm.field} in Denmark, the academic side is only half the picture — where a programme is taught in Danish, the language pathway is what turns an offer into a place you can fully live and learn in.`,
  ];
  const uniLine = taught
    ? `${uni.name} — based in ${uniPlace} — lists programmes associated with ${subject.name.toLowerCase()}${uni.subjects.length ? ` (fields such as ${uni.subjects.slice(0, 3).join(", ")})` : ""}. Your degree background matters for admission, but Danish proficiency is assessed separately.`
    : `${uni.name} — based in ${uniPlace} — is in our directory, but its public listing doesn't specifically show ${subject.name.toLowerCase()}. For a verified overview see the ${subject.name} in Denmark guide; here we focus on the Danish-language pathway, which applies wherever you study.`;

  return {
    h1: `Study ${subject.name} in Denmark from ${country.name}`,
    subtitle: `Reference institution: ${uni.name} (${uniPlace})`,
    metaTitle: `Study ${subject.name} in Denmark from ${country.name} — Danish language pathway`,
    metaDescription: `The Danish-language route for ${country.name} students studying ${sm.field} in Denmark — typical level (${examLabel(level)}), degree recognition via ${origin.recognitionBody}, and honest readiness practice. A practice estimate, not an official result.`,
    canonicalPath,
    indexable: taught,
    intro: [pick(introVariants, seed), uniLine],
    sections: [
      {
        heading: "The Danish-language requirement",
        body: [
          `Denmark offers a number of English-taught programmes, especially at master's level — those may not require Danish for admission. Danish-taught programmes ask for a Danish test, often Studieprøven (C1) or ${PD3.name} (B2). Either way you'll need Danish for paperwork, part-time work and everyday life. Confirm the exact requirement with the specific university and programme.`,
          sm.regulated
            ? `${subject.name} is often a regulated field: beyond admission, professional practice in Denmark can require a set Danish level plus separate recognition of your qualifications (for example authorisation through the Danish Patient Safety Authority, Styrelsen for Patientsikkerhed, for healthcare roles). Treat the exam as one step and confirm recognition with the relevant Danish authority.`
            : `For ${sm.field}, a solid B2 helps you follow a Danish-taught programme, write assignments and integrate — aim a level above the minimum if you can.`,
        ],
      },
      recognitionSection,
      {
        heading: `Practise for ${examLabel(level)} — honestly`,
        body: [
          `AlmiDanish lets you practise the four skills — Reading (Læseforståelse), Listening (Lytteforståelse), Writing (Skriftlig fremstilling) and Speaking (Mundtlig kommunikation) — at ${level.name} and the surrounding levels. ${READINESS_LINE}`,
          CTA_LINE,
        ],
      },
      {
        heading: "Thinking about staying after your studies?",
        body: [`If you plan to remain in Denmark after graduating, the language also matters for residency and, later, citizenship. ${CITIZENSHIP_HEDGE}`],
      },
    ],
    faq: [
      { q: `Do I need Danish to study ${subject.name} in Denmark?`, a: `For Danish-taught programmes, yes: often Studieprøven (C1) or Prøve i Dansk 3 (B2). Many English-taught master's waive it for admission, but you'll still need Danish day-to-day. Confirm with the university.` },
      { q: `Will a Danish degree be recognised in ${country.name}?`, a: origin.localized
        ? `Recognition of a foreign degree in ${country.name} goes through ${origin.recognitionBody}. ${origin.equivalenceNote} Confirm the current process on the official site${origin.recognitionUrl ? ` (${origin.recognitionUrl})` : ""}.`
        : origin.equivalenceNote },
      { q: `Which level should I aim for?`, a: `Danish-taught higher education often asks for Studieprøven (C1) or ${PD3.name} (B2); the university decides. Regulated fields and professional practice may need more. AlmiDanish shows an honest per-skill readiness band, not an official score.` },
      { q: `Is the readiness estimate my real result?`, a: `No. It's a practice estimate against the real criteria to guide your prep. Only the official assessment issues a real result.` },
    ],
    related: [
      { href: `/exams/${level.slug}`, label: `${examLabel(level)} exam guide` },
      { href: `/exams/${STUDIE.slug}`, label: `Studieprøven — university admission` },
      { href: `/exams/${PD3.slug}`, label: `Prøve i Dansk 3 (B2) — citizenship language exam` },
      ...relatedStudy(subject, country, seed),
    ],
    breadcrumbs: [
      { name: "Study in Denmark", path: "/study-in-denmark" },
      { name: subject.name, path: `/study-in-denmark/${subject.slug}` },
      { name: country.name, path: path },
    ],
    jsonLd: faqJsonLd([
      { q: `Do I need Danish to study ${subject.name} in Denmark?`, a: `For Danish-taught programmes, yes: often Studieprøven (C1) or Prøve i Dansk 3 (B2); many English-taught master's waive it for admission. Confirm with the university.` },
    ], `${SITE}${path}`, `Study ${subject.name} in Denmark from ${country.name}`),
  };
}

// ---- JOBS PAGE --------------------------------------------------------------
export function buildJobsPage(role: SeoRole, country: SeoCountry, hub: SeoHub, origin: OriginBlock): SeoPage {
  const path = jobsPath(role.slug, country.slug, hub.slug);
  const seed = hash(path);
  const clientFacing = role.collar === "pink" || role.collar === "white";

  const introVariants = [
    `Moving from ${country.name} to work as a ${role.name} in ${hub.name}, Denmark? ${hub.profile} How much Danish you need depends a lot on the role — and it's easy to underestimate.`,
    `${role.name}s from ${country.name} looking at ${hub.name} face two questions: is there demand, and how good does my Danish need to be? ${hub.profile}`,
    `Working in Denmark as a ${role.name} — coming from ${country.name} — often starts with the language. ${hub.name}: ${hub.profile}`,
  ];

  return {
    h1: `Work in Denmark as a ${role.name} from ${country.name}`,
    subtitle: `${hub.name} · ${hub.region}`,
    metaTitle: `Work in Denmark as a ${role.name} from ${country.name} (${hub.name}) — the Danish you'll need`,
    metaDescription: `The Danish-language side of working as a ${role.name} in ${hub.name}, Denmark, coming from ${country.name} — how much you'll need, which level, home-qualification recognition via ${origin.recognitionBody}, and honest readiness practice. Confirm specifics with employers and regulators.`,
    canonicalPath: path,
    indexable: true,
    intro: [pick(introVariants, seed)],
    sections: [
      {
        heading: `How much Danish does a ${role.name} need?`,
        body: [
          clientFacing
            ? `As a ${role.name}, you'll likely deal with colleagues, clients or patients directly, so employers often expect conversational-to-professional Danish — think B1–B2 and up. Even in workplaces that use English, Danish widens your options in ${hub.name}.`
            : `A ${role.name} in a technical or international team in ${hub.name} may work largely in English — common in parts of Danish tech, life sciences and shipping. But Danish still helps with admin, teammates and everyday life — and it's important if you plan to stay long-term.`,
          `Some professions are regulated and need formal recognition plus a set Danish level — confirm the exact requirement with the employer and the relevant Danish regulator. ${origin.localized ? `If you trained in ${country.name}, your qualification's home recognition runs through ${origin.recognitionBody}${origin.recognitionUrl ? ` (${origin.recognitionUrl})` : ""}; ${origin.equivalenceNote}` : origin.equivalenceNote} A common concern coming from ${country.name}: "${cleanConcern(origin.commonConcern)}".${origin.searchTerms.length ? ` Searches from ${country.name} often include: ${origin.searchTerms.join(", ")}.` : ""}`,
        ],
      },
      {
        heading: "Residency, and later citizenship",
        body: [`If working in ${hub.name} is a step toward settling in Denmark, the language matters beyond the job. ${CITIZENSHIP_HEDGE} ${origin.citizenshipNote}`],
      },
      {
        heading: "Practise the Danish you'll actually use — honestly",
        body: [
          `Practise Reading, Listening, Writing and Speaking at the level you need. ${READINESS_LINE}`,
          CTA_LINE,
        ],
      },
    ],
    faq: [
      { q: `Do I need Danish to work as a ${role.name} in Denmark?`, a: `It depends on the role. Client-facing and regulated jobs usually expect B1–B2 or more; some technical roles in ${hub.name} run in English. You'll still need Danish for daily life and long-term stay. Confirm with the employer.` },
      { q: `Which Danish level should I practise?`, a: `Prøve i Dansk 2 (B1 / B1+) is the language test for permanent residence and many jobs want B1–B2. AlmiDanish shows an honest readiness band, never an official result.` },
    ],
    related: [
      { href: `/exams/${PD3.slug}`, label: `Prøve i Dansk 3 (B2) — citizenship language exam` },
      { href: `/exams/${PD2.slug}`, label: `${examLabel(PD2)} exam guide` },
      ...HUBS.filter((h) => h.slug !== hub.slug).map((h) => ({ href: jobsPath(role.slug, country.slug, h.slug), label: `${role.name} in ${h.name}` })),
    ],
    breadcrumbs: [
      { name: "Work in Denmark", path: "/work-in-denmark" },
      { name: role.name, path: `/work-in-denmark/${role.slug}` },
      { name: `${country.name} · ${hub.name}`, path: path },
    ],
    jsonLd: faqJsonLd([
      { q: `Do I need Danish to work as a ${role.name} in Denmark?`, a: `It depends on the role; client-facing and regulated jobs usually expect B1–B2. Confirm with the employer.` },
    ], `${SITE}${path}`, `Work in Denmark as a ${role.name} from ${country.name}`),
  };
}

// ---- EXAM LEVEL PAGE --------------------------------------------------------
export function buildLevelPage(exam: ExamMeta): SeoPage {
  const path = `/exams/${exam.slug}`;
  const isLead = exam.lead === true; // Prøve i Dansk 3 — citizenship language exam
  const isUniversity = exam.track === "UNIVERSITY"; // Studieprøven
  const isKnowledge = exam.knowledge === true; // Indfødsretsprøven / Medborgerskabsprøven

  const leadLine = ` It is the Danish test normally required for Danish citizenship. ${NO_LISTENING} ${PASS_RULE}`;
  const universityLine = ` It is the Danish test for admission to Danish-taught university programmes. It has three parts (reading, writing and oral) and no separate listening paper; you need at least 02 in each part.`;
  const knowledgeLine = ` It is a multiple-choice test of Danish society, history and culture — a knowledge test, not a language-proficiency exam.`;
  const ladderLine = ` ${NO_LISTENING}${exam.exam === "PD2" ? ` ${PASS_RULE}` : ""}`;
  const trackLine = isLead ? leadLine : isUniversity ? universityLine : isKnowledge ? knowledgeLine : ladderLine;

  const fact = testFact(exam.slug)!;
  const levelSentence = isKnowledge
    ? `${exam.name} is a Danish society knowledge test.`
    : `${exam.name} is at CEFR ${fact.level}.`;
  const levelQ = `What is the ${exam.name}?`;
  const levelA = isKnowledge
    ? `${exam.name} is a multiple-choice knowledge test about Danish society — not a language exam. ${fact.parts[0]}. You pass with ${fact.pass} AlmiDanish gives you honest practice, never an official result.`
    : `${exam.name} is a Danish language test at CEFR ${fact.level}. ${fact.pass} AlmiDanish shows an honest per-skill readiness band, not an official result.`;

  const skillsAssessed = isKnowledge
    ? ` ${fact.parts[0]}. You pass with ${fact.pass}`
    : ` ${LISTENING_DRILLS}`;

  return {
    h1: isLead
      ? `${exam.name} (${exam.cefr}) — the Danish citizenship language exam`
      : isKnowledge
        ? `${exam.name} — Danish society knowledge test`
        : `${examLabel(exam)} — Danish exam`,
    subtitle: exam.blurb,
    metaTitle: isLead
      ? `${exam.name}: the Danish citizenship language exam — format & honest practice`
      : isKnowledge
        ? `${exam.name} — Danish society knowledge test practice`
        : `${examLabel(exam)} — Danish exam format & honest practice`,
    metaDescription: `${examLabel(exam)}: what it tests, how it's structured, and honest readiness practice. ${isLead ? "Normally required for Danish citizenship." : isKnowledge ? "A practice knowledge test, not the official question bank." : "A practice estimate, not an official result."}`,
    canonicalPath: path,
    indexable: true,
    intro: [
      `${levelSentence}${trackLine}${skillsAssessed}`,
    ],
    sections: [
      ...(isKnowledge ? [] : [{ heading: `The parts of ${exam.name}`, body: [...fact.parts.map((p) => `${p}.`), fact.pass] }]),
      ...(exam.track === "PERMANENT_RESIDENCE" ? [{ heading: "Permanent residence", body: [`${RESIDENCE_RULE} ${RESIDENCE_FOUR.map((x, i) => `(${i + 1}) ${x}`).join(" ")}`, RESIDENCE_FAST, MEDBORGER_SHORT] }] : []),
      isLead
        ? { heading: "Prøve i Dansk 3, residency and citizenship", body: [CITIZENSHIP_HEDGE] }
        : isKnowledge
          ? { heading: `About the ${exam.name}`, body: [`${exam.blurb} Our questions are original practice in the spirit of the real test — they are not the official question bank, and no practice score is an official result.`] }
          : { heading: `Who ${exam.name} is for`, body: [`${exam.blurb} It suits learners who can already handle Danish near that level and want an honest read on whether they're ready for every part.`] },
      {
        heading: "Honest readiness, not a fake score",
        body: [
          isKnowledge
            ? `Every question is auto-marked so you see exactly where you stand. ${READINESS_LINE}`
            : `Reading and Listening are auto-marked to a clear per-skill band — Clear or Borderline — against the real criteria. Writing and Speaking get AI feedback labelled an estimate (speaking answers are typed and graded as text). ${READINESS_LINE}`,
          CTA_LINE,
        ],
      },
      {
        heading: "Prepare by where you're coming from",
        body: [`Studying or working in Denmark? See the language pathway for your situation — from any country, for study or work.`],
      },
    ],
    faq: [
      { q: levelQ, a: levelA },
      isLead
        ? { q: `Is Prøve i Dansk 3 what I need for Danish citizenship?`, a: `${CITIZENSHIP_RULE} ${DECIDES}` }
        : { q: `Is my AlmiDanish result official?`, a: `No — it's an honest practice estimate to guide your prep. Only the official assessment issues a real result.` },
    ],
    related: [
      { href: "/mock", label: "Timed mocks" },
      { href: "/exams/facts", label: "Test parts, pass marks, dates and fees" },
      ...ALL_EXAMS.filter((e) => e.slug !== exam.slug).map((e) => ({ href: `/exams/${e.slug}`, label: examLabel(e) })),
    ],
    breadcrumbs: [
      { name: "Danish exams", path: "/exams" },
      { name: examLabel(exam), path: path },
    ],
    jsonLd: faqJsonLd(
      [{ q: levelQ, a: levelA }],
      `${SITE}${path}`,
      `${examLabel(exam)} — Danish exam`,
    ),
  };
}

function faqJsonLd(faq: { q: string; a: string }[], url: string, name: string): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "WebPage", "@id": url, name, url },
      { "@type": "FAQPage", mainEntity: faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) },
    ],
  };
}

export { MISSION_LINE, INDF };
