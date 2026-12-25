// RR-489 · permanent residence or citizenship: what do I still need? Rules from lib/dk/exam-facts.ts only.
import type { Metadata } from "next";
import Link from "next/link";
import { RequirementChecker } from "@/components/dk/RequirementChecker";
import { CITIZENSHIP_FACTS, CITIZENSHIP_RULE, DANISH_READ_ON, MEDBORGER_SHORT, RESIDENCE_FAST, RESIDENCE_FOUR, RESIDENCE_RULE, SRC } from "@/lib/dk/exam-facts";

export const revalidate = false;
export const metadata: Metadata = {
  title: "Permanent residence or citizenship in Denmark: what do I still need?",
  description: "Answer a few questions and see which Danish test, knowledge test and other conditions you still need for permanent residence or Danish citizenship. With official sources.",
  alternates: { canonical: "/requirements/denmark/check" },
};

export default function CheckPage() {
  return (
    <main className="bg-almi-bg text-almi-text">
      <div className="mx-auto max-w-3xl px-6 py-12">
        <p className="text-sm font-bold uppercase tracking-widest text-almi-accent-deep">Requirements · Denmark</p>
        <h1 className="mt-2 text-3xl font-semibold leading-tight text-almi-ink sm:text-4xl">What do I still need?</h1>
        <p className="mt-3 text-base text-almi-text">Your answers stay on this page; nothing is saved or sent.</p>
        <div className="mt-6"><RequirementChecker /></div>

        <section className="mt-10">
          <h2 className="text-xl font-semibold text-almi-ink">Permanent residence</h2>
          <p className="mt-3 text-base text-almi-text">{RESIDENCE_RULE}</p>
          <ol className="mt-3 list-decimal space-y-1 pl-5 text-base text-almi-text">{RESIDENCE_FOUR.map((x) => <li key={x}>{x}</li>)}</ol>
          <p className="mt-3 text-base text-almi-text">{RESIDENCE_FAST}</p>
          <p className="mt-3 text-base text-almi-text">{MEDBORGER_SHORT}</p>
        </section>
        <section className="mt-10">
          <h2 className="text-xl font-semibold text-almi-ink">Citizenship</h2>
          <p className="mt-3 text-base text-almi-text">{CITIZENSHIP_RULE}</p>
          <ul className="mt-3 list-disc space-y-1 pl-5 text-base text-almi-text">{CITIZENSHIP_FACTS.map((x) => <li key={x}>{x}</li>)}</ul>
          <p className="mt-3 text-sm text-almi-text-muted">Source for the Danish test: <a href={SRC.danish} target="_blank" rel="noopener noreferrer" className="font-semibold text-almi-coral-deep underline">the ministry, Danish skills</a>, read {DANISH_READ_ON}.</p>
        </section>
        <p className="mt-8 text-sm">
          <Link href="/exams/facts" className="font-semibold text-almi-coral-deep underline">Test parts, pass marks, dates and fees</Link>
          {" · "}
          <Link href="/mock" className="font-semibold text-almi-coral-deep underline">All timed mocks</Link>
        </p>
      </div>
    </main>
  );
}
