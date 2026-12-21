// RR-489 · parts, levels, pass marks, dates and fees of the six Danish tests, each with its official page.
import type { Metadata } from "next";
import Link from "next/link";
import { CHECKED_ON, DATES, FEES, LISTENING_DRILLS, NO_LISTENING, PASS_RULE, SRC, TESTS } from "@/lib/dk/exam-facts";

export const revalidate = false;
export const metadata: Metadata = {
  title: "Danish tests: parts, levels, pass marks, dates and fees",
  description: "Prøve i Dansk 1, 2 and 3, Studieprøven, Indfødsretsprøven and Medborgerskabsprøven: the parts and times under the 2026 rules, the pass marks, the 2027 dates and fees, with official links.",
  alternates: { canonical: "/exams/facts" },
};
const LINK = "font-semibold text-almi-coral-deep underline";

export default function FactsPage() {
  return (
    <main className="bg-almi-bg text-almi-text">
      <div className="mx-auto max-w-3xl px-6 py-12">
        <h1 className="text-3xl font-semibold text-almi-ink sm:text-4xl">Danish tests: parts, pass marks, dates and fees</h1>
        <p className="mt-3 text-base text-almi-text">
          Read on {CHECKED_ON} in <a href={SRC.order} target="_blank" rel="noopener noreferrer" className={LINK}>the order in force since 1 January 2026</a> and on the official test site.
          Check the official page before you sign up.
        </p>
        <p className="mt-3 text-base text-almi-text">{NO_LISTENING} {LISTENING_DRILLS}</p>
        <p className="mt-3 text-base text-almi-text">For Prøve i Dansk 2 and 3: {PASS_RULE}</p>

        <div className="mt-8 space-y-4">
          {TESTS.map((t) => (
            <section key={t.slug} className="rounded-2xl border border-almi-bg-peach bg-almi-paper p-5">
              <h2 className="text-lg font-semibold text-almi-ink"><Link href={`/exams/${t.slug}`} className="hover:underline">{t.name}</Link></h2>
              <p className="text-sm text-almi-text">{t.level}</p>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-base text-almi-text">{t.parts.map((p) => <li key={p}>{p}</li>)}</ul>
              <p className="mt-2 text-base text-almi-text"><b className="text-almi-ink">To pass:</b> {t.pass}</p>
              <p className="mt-2 text-sm"><a href={t.src} target="_blank" rel="noopener noreferrer" className={LINK}>Official page</a></p>
            </section>
          ))}
        </div>
        <p className="mt-4 text-sm text-almi-text">New in 2026: Prøve i Dansk 1 has a longer reading part, a picture text in the writing part and a 15-minute oral test alone. Our two complete Prøve i Dansk 1 mocks follow the 2026 test task by task; the shorter Prøve i Dansk 1 practice tasks practise the same level, not the new task types.</p>

        <h2 className="mt-10 text-xl font-semibold text-almi-ink">Dates in 2027</h2>
        <ul className="mt-3 space-y-2 text-base text-almi-text">{DATES.map((d) => <li key={d.what}><b className="text-almi-ink">{d.what}:</b> {d.date}</li>)}</ul>
        <h2 className="mt-8 text-xl font-semibold text-almi-ink">Fees</h2>
        <ul className="mt-3 space-y-2 text-base text-almi-text">{FEES.map((f) => <li key={f.what}><b className="text-almi-ink">{f.what}:</b> {f.fee}</li>)}</ul>
        <p className="mt-3 text-sm"><a href={SRC.home} target="_blank" rel="noopener noreferrer" className={LINK}>Official dates and fees</a></p>
        <p className="mt-8 text-sm"><Link href="/mock" className={LINK}>All timed mocks</Link></p>
      </div>
    </main>
  );
}
