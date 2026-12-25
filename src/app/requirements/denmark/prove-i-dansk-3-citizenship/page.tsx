import type { Metadata } from "next";
import Link from "next/link";
import { CHECKED_ON, CITIZENSHIP_FACTS, CITIZENSHIP_RULE, DANISH_READ_ON, DECIDES, IR_PASS, LISTENING_DRILLS, NO_LISTENING, PASS_RULE, PD3_LEVEL, SRC, testFact } from "@/lib/dk/exam-facts";
import { PACK_COUNTS } from "@/lib/dk/pack-2026";
import { BySignIn } from "@/components/BySignIn";

// What Danish you need for citizenship: Prøve i Dansk 3 (B2) and Indfødsretsprøven, and how to PREPARE for them. RR-489:
// every rule comes from lib/dk/exam-facts.ts (official sources, with the day they were read).
// HOLDING 2026-08-09 — was `2592000` (30-day ISR). No recurring regeneration under holding; the
// page is static content that only changes on redeploy anyway. Restore `2592000` to reverse.
export const revalidate = false;

const PATH = "/requirements/denmark/prove-i-dansk-3-citizenship";

export const metadata: Metadata = {
  title: { absolute: "Prøve i Dansk 3 for Danish citizenship: level, parts and pass rule" },
  description:
    "Danish citizenship normally needs Prøve i Dansk 3 (CEFR B2) and Indfødsretsprøven. The three parts, the pass rule (the oral grade counts double), and how to prepare.",
  alternates: { canonical: PATH },
  openGraph: {
    title: "Prøve i Dansk 3 for citizenship: level, parts and pass rule",
    description: "Reading, writing and an oral test at B2, an average of at least 2.0, and Indfødsretsprøven. With official sources.",
  },
};

const PD3 = testFact("prove-i-dansk-3")!;
const FAQ = [
  { q: "What Danish level do I need for citizenship?", a: `${PD3_LEVEL} ${CITIZENSHIP_RULE}` },
  { q: "Does Prøve i Dansk 3 have a listening part?", a: `${NO_LISTENING} ${LISTENING_DRILLS}` },
  { q: "How do I pass Prøve i Dansk 3?", a: `${PASS_RULE} Without a pass in writing part 2 you cannot get 02 or more in writing.` },
  { q: "Is passing Prøve i Dansk 3 enough for citizenship?", a: `No. You also need Indfødsretsprøven (${IR_PASS}) and you must meet the other conditions. ${DECIDES}` },
  { q: "How does AlmiDanish help?", a: `${PACK_COUNTS.pd3} complete timed mocks of Prøve i Dansk 3 and ${PACK_COUNTS.ir} of Indfødsretsprøven, with model answers, a reason for every answer and an estimate of your grade. It is practice, never an official result.` },
];

const faqJsonLd = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: FAQ.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
};
const CARD = "mt-10 rounded-2xl border border-almi-bg-peach bg-almi-paper p-6";
const LINK = "font-semibold text-almi-coral-deep underline";
const PILL = "inline-block rounded-full border border-almi-bg-peach bg-almi-paper px-3 py-1.5 text-sm text-almi-ink hover:border-almi-coral";

export default function Page() {
  return (
    <main className="bg-almi-bg text-almi-text">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }} />

      <div className="mx-auto max-w-3xl px-6 py-12">
        <nav aria-label="Breadcrumb" className="mb-6 text-xs text-almi-text-muted">
          <ol className="flex flex-wrap items-center gap-1">
            <li><Link href="/" className="hover:text-almi-coral">Home</Link></li>
            <li className="flex items-center gap-1"><span aria-hidden>/</span><Link href="/exams" className="hover:text-almi-coral">Danish exams</Link></li>
            <li className="flex items-center gap-1"><span aria-hidden>/</span><span>Prøve i Dansk 3: citizenship Danish</span></li>
          </ol>
        </nav>

        <header>
          <p className="text-sm font-bold uppercase tracking-widest text-almi-accent-deep">Requirements · Denmark</p>
          <h1 className="mt-2 text-3xl font-semibold leading-tight text-almi-ink sm:text-4xl">
            What Danish do you need for citizenship? Prøve i Dansk 3, at B2.
          </h1>
          <p className="mt-3 text-base text-almi-text">{PD3_LEVEL} {CITIZENSHIP_RULE}</p>
        </header>

        <section className={CARD}>
          <h2 className="text-xl font-semibold text-almi-ink">The three parts</h2>
          <ul className="mt-3 list-disc space-y-2 pl-5 text-base text-almi-text">{PD3.parts.map((p) => <li key={p}>{p}.</li>)}</ul>
          <p className="mt-3 text-base text-almi-text">{NO_LISTENING}</p>
          <p className="mt-2 text-sm text-almi-text">{LISTENING_DRILLS}</p>
        </section>

        <section className={CARD}>
          <h2 className="text-xl font-semibold text-almi-ink">How Prøve i Dansk 3 is passed</h2>
          <p className="mt-3 text-base text-almi-text">{PASS_RULE} Without a pass in writing part 2 you cannot get 02 or more in writing.</p>
        </section>

        <section className={CARD}>
          <h2 className="text-xl font-semibold text-almi-ink">Citizenship asks for more than the language test</h2>
          <ul className="mt-3 list-disc space-y-2 pl-5 text-base text-almi-text">{CITIZENSHIP_FACTS.map((x) => <li key={x}>{x}</li>)}</ul>
          <p className="mt-3 text-base text-almi-text">There are more conditions and some exceptions. {DECIDES}</p>
          <p className="mt-3 text-base"><Link href="/requirements/denmark/check" className={LINK}>Check what you still need</Link></p>
        </section>

        <section className="mt-10 rounded-2xl border border-almi-bg-peach bg-almi-paper p-6 text-center shadow-sm">
          <p className="text-base font-semibold text-almi-ink">Practise Prøve i Dansk 3 and Indfødsretsprøven.</p>
          <BySignIn
            signedOut={<>
              <Link
                href="/signup"
                className="mt-4 inline-flex min-h-[48px] items-center justify-center rounded-full bg-almi-coral px-7 py-3 text-base font-semibold text-almi-ink hover:bg-almi-coral-deep"
              >
                Try free for 48 hours
              </Link>
              <p className="mt-3 text-xs text-almi-text-muted">No card · then $15/month · cancel anytime</p>
            </>}
            signedIn={<Link href="/practice/prove-i-dansk-3" className="mt-4 inline-flex min-h-[48px] items-center justify-center rounded-full bg-almi-coral px-7 py-3 text-base font-semibold text-almi-ink hover:bg-almi-coral-deep">Practise Prøve i Dansk 3</Link>}
          />
        </section>

        <section className="mt-10">
          <h2 className="text-xl font-semibold text-almi-ink">Questions</h2>
          <dl className="mt-4 space-y-4">
            {FAQ.map((f) => (
              <div key={f.q} className="rounded-2xl border border-almi-bg-peach bg-almi-paper p-5">
                <dt className="font-semibold text-almi-ink">{f.q}</dt>
                <dd className="mt-1 text-sm text-almi-text">{f.a}</dd>
              </div>
            ))}
          </dl>
        </section>

        <p className="mt-6 text-sm text-almi-text">
          Sources, read {CHECKED_ON}: <a href={SRC.order} target="_blank" rel="noopener noreferrer" className={LINK}>the order on the Danish tests</a>,{" "}
          <a href={SRC.pd3} target="_blank" rel="noopener noreferrer" className={LINK}>danskogproever.dk</a> and{" "}
          <a href={SRC.ministry} target="_blank" rel="noopener noreferrer" className={LINK}>the ministry</a>. The rule on Prøve i Dansk 2: <a href={SRC.danish} target="_blank" rel="noopener noreferrer" className={LINK}>the ministry, Danish skills</a>, read {DANISH_READ_ON}. General information, not legal advice.
        </p>

        <section className="mt-10">
          <h2 className="text-lg font-semibold text-almi-ink">Related</h2>
          <ul className="mt-3 flex flex-wrap gap-2">
            <li><Link href="/exams/prove-i-dansk-3" className={PILL}>Prøve i Dansk 3 (B2) guide</Link></li>
            <li><Link href="/exams/indfodsretsproven" className={PILL}>Indfødsretsprøven guide</Link></li>
            <li><Link href="/exams/facts" className={PILL}>Test parts, pass marks, dates and fees</Link></li>
            <li><Link href="/mock#pd3" className={PILL}>Timed mocks</Link></li>
          </ul>
        </section>
      </div>
    </main>
  );
}
