// RR-489 · first the 12 complete timed mocks of the 2026 packs, then the older short ones.
// RR-445 · the list of AlmiDanish timed mocks: Indfødsretsprøven-style A and B, Medborgerskabsprøven-style A, and one
// short timed mock per language exam. Public page (no sign-in needed to read it). The mocks themselves are part of the paid plan.
import Link from "next/link";
import type { Metadata } from "next";
import { PackMockList } from "@/components/dk/PackMockList";
import { LISTENING_DRILLS, NO_LISTENING } from "@/lib/dk/exam-facts";
import { MOCK_FORMS, mockItemsOf } from "@/lib/dk/mocks";
import { CURRENT_AS_OF, PACK_LINE, packGroup } from "@/lib/dk/pack-2026";
import type { PackGroup } from "@/lib/dk/pack-shared";
import { CourseLink } from "@/components/CourseLink";

const GROUPS: { g: PackGroup; name: string; text: string }[] = [
  { g: "pd1", name: "Prøve i Dansk 1", text: "The 2026 test: reading 1 hour 15 minutes (tasks 1A to 5), writing 45 minutes (a short text about you, then two notices and a form), then the oral test with three picture sheets and a recorded examiner. Two model answers for every writing task." },
  { g: "pd2", name: "Prøve i Dansk 2", text: "Reading 30 + 60 minutes, writing 90 minutes, then the oral test with a recorded examiner and a recorded partner. Two model answers for every writing task." },
  { g: "pd3", name: "Prøve i Dansk 3", text: "Reading 25 + 65 minutes, writing 2 hours 30 minutes, then the oral test with a recorded examiner. Two model answers for every writing task." },
  { g: "indfodsret", name: "Indfødsretsprøven", text: "45 questions in 45 minutes. You need 36, including 4 of the 5 values questions, and we show both." },
  { g: "medborger", name: "Medborgerskabsprøven", text: "25 questions in 30 minutes. You need 20." },
];

export const metadata: Metadata = {
  alternates: { canonical: "/mock" },
  title: "Indfødsretsprøven and Medborgerskabsprøven-style practice tests and timed Danish mocks",
  description:
    `${PACK_LINE}, with a reason for every answer and model answers. Plus short timed mocks for every exam. Original AlmiDanish material.`,
};

export default function MockListPage() {
  return (
    <div className="flex flex-1 flex-col bg-almi-bg">
      <main className="mx-auto w-full max-w-3xl flex-1 px-6 py-12">
        <p className="text-xs font-bold uppercase tracking-wider text-almi-accent-deep">Mock tests</p>
        <h1 className="mt-2 text-3xl font-semibold text-almi-ink">Knowledge-test practice and timed Danish mocks</h1>
        <p className="mt-3 text-sm text-almi-text">
          {PACK_LINE}, with the times and pass rules of the real tests. {NO_LISTENING} All material is original AlmiDanish content. The
          mocks are part of the $15/month plan; practice, never an official result.
        </p>
        <div className="mt-5">
          <CourseLink />
        </div>
        {GROUPS.map((x) => (
          <section key={x.g} id={x.g} className="mt-10 scroll-mt-32">
            <h2 className="text-xl font-semibold text-almi-ink">{x.name}</h2>
            <p className="mt-1 text-sm text-almi-text">
              {x.text}
              {x.g === "indfodsret" ? ` The current-affairs questions were checked on ${CURRENT_AS_OF} and are refreshed before each sitting.` : ""}
            </p>
            <PackMockList mocks={packGroup(x.g).map((m) => m.page)} />
          </section>
        ))}
        <h2 className="mt-12 text-xl font-semibold text-almi-ink">Short timed mocks</h2>
        <p className="mt-1 text-sm text-almi-text">
          Shorter practice with a countdown; when it reaches zero your answers are submitted. Speaking answers are typed and graded as
          text. {LISTENING_DRILLS}
        </p>
        <div className="mt-4 space-y-4">
          {MOCK_FORMS.map((f) => {
            const its = mockItemsOf(f);
            const q = its.reduce((n, i) => n + (i.questions?.length ?? 0), 0);
            const t = its.filter((i) => !i.questions).length;
            return (
              <Link key={f.slug} href={`/mock/${f.slug}`} className="block rounded-2xl border border-almi-bg-peach bg-almi-paper p-5 shadow-sm transition hover:border-almi-coral">
                <p className="font-semibold text-almi-ink">{f.name}</p>
                <p className="mt-1 text-sm text-almi-text">
                  {q ? `${q} questions` : ""}
                  {q && t ? " + " : ""}
                  {t ? `${t} writing and speaking tasks` : ""} · {f.sections.map((s) => `${s.label} ${s.minutes} min`).join(" · ")}
                </p>
              </Link>
            );
          })}
        </div>
      </main>
    </div>
  );
}
