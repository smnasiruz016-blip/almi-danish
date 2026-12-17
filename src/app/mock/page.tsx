// RR-445 · the list of AlmiDanish timed mocks: Indfødsretsprøven-style A and B, Medborgerskabsprøven-style A, and one
// short timed mock per language exam. Public page (no sign-in needed to read it). The mocks themselves are part of the paid plan.
import Link from "next/link";
import type { Metadata } from "next";
import { MOCK_FORMS, mockItemsOf } from "@/lib/dk/mocks";

export const metadata: Metadata = {
  title: "Indfødsretsprøven and Medborgerskabsprøven-style practice tests and timed Danish mocks",
  description:
    "Practice tests in the style of the Indfødsretsprøven (45 questions, 45 minutes) and the Medborgerskabsprøven (25 questions, 30 minutes), with results per area and explanations. Plus short timed mocks for Prøve i Dansk 1, 2, 3 and Studieprøven. Original AlmiDanish material.",
};

export default function MockListPage() {
  return (
    <div className="flex flex-1 flex-col bg-almi-bg">
      <main className="mx-auto w-full max-w-3xl flex-1 px-6 py-12">
        <p className="text-xs font-bold uppercase tracking-wider text-almi-accent-deep">Mock tests</p>
        <h1 className="mt-2 text-3xl font-semibold text-almi-ink">Knowledge-test practice and timed Danish mocks</h1>
        <p className="mt-3 text-sm text-almi-text">
          Timed mocks with a visible countdown; when it reaches zero your answers are submitted. Listening clips play once.
          Speaking answers are typed and graded as text. At the end you see your raw result with the right answers. All
          material is original AlmiDanish content. The mocks are part of the $12/month plan; they are practice tests in the
          style of the real ones, not real results.
        </p>
        <div className="mt-8 space-y-4">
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
