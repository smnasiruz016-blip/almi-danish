// RR-445 · one mock. Signed out: what the mock is, and sign in. Signed in without the paid plan: the unlock card (mocks
// are never part of the free 48 hours, as before RR-445). Paid: the runner, which receives the items WITHOUT keys,
// explanations or transcripts (toClientItem).
import Link from "next/link";
import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { hasPaidAccess } from "@/lib/billing/plans";
import { LISTEN_READ_SECONDS, MOCK_FORMS, RETIRED_FORMS, mockFormBySlug, mockItemsOf, toClientItem } from "@/lib/dk/mocks";
import { MockFormRunner } from "@/components/dk/MockFormRunner";

export const dynamic = "force-dynamic";

export function generateStaticParams() {
  return MOCK_FORMS.map((f) => ({ form: f.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ form: string }> }): Promise<Metadata> {
  const f = mockFormBySlug((await params).form);
  return f ? { title: `${f.name} · ${f.kind}`, description: `${f.name} · ${f.kind}: a timed practice test with original AlmiDanish tasks. Practice only, never a result of the real exam.`, alternates: { canonical: `/mock/${f.slug}` } } : {};
}

export default async function MockFormPage({ params }: { params: Promise<{ form: string }> }) {
  const slug = (await params).form;
  if (RETIRED_FORMS[slug]) permanentRedirect(RETIRED_FORMS[slug]);
  const form = mockFormBySlug(slug);
  if (!form) notFound();
  const user = await getCurrentUser();
  const items = mockItemsOf(form);
  const total = form.sections.reduce((n, s) => n + s.minutes, 0);
  const knowledge = form.passLine !== null;
  const qCount = items.reduce((n, i) => n + (i.questions?.length ?? 0), 0);

  return (
    <div className="flex flex-1 flex-col bg-almi-bg">
      <main className="mx-auto w-full max-w-3xl flex-1 px-6 py-12">
        <p className="text-xs font-bold uppercase tracking-wider text-almi-accent-deep">
          <Link href="/mock" className="hover:underline">Mock tests</Link> · {form.name}
        </p>
        <h1 className="mt-2 text-3xl font-semibold text-almi-ink">{form.name}</h1>
        {knowledge ? (
          <p className="mt-3 text-sm text-almi-text">
            A practice test in the style of the {form.exam === "INDFODSRETSPROVEN" ? "Indfødsretsprøven" : "Medborgerskabsprøven"}:{" "}
            {qCount} questions with three options, {total} minutes. A visible countdown; at zero your answers are submitted.
            At the end you see your result as x of {qCount}
            {form.values ? ", values x of 5," : ""} and per area, with an explanation for every question. For comparison:
            on the real test, {form.passLine}. Original AlmiDanish material; this practice result is not a pass or a fail.
          </p>
        ) : (
          <p className="mt-3 text-sm text-almi-text">
            {form.sections.length} timed parts, {total} minutes in all: a short practice mock, not the length of the real
            test. A visible countdown per part; at zero your answers are submitted. Raw results at the end, with the right
            answers and AI feedback on your writing and speaking. Practice only: not a real result and not a pass or fail.
          </p>
        )}
        <ul className="mt-3 space-y-0.5 text-sm text-almi-text">
          {form.sections.map((s) => {
            const its = items.filter((i) => i.skill === s.skill);
            const q = its.reduce((n, i) => n + (i.questions?.length ?? 0), 0);
            return (
              <li key={s.skill}>
                {s.labelDa} · {s.label}: {q ? `${q} questions` : `${its.length} tasks`}, {s.minutes} minutes
              </li>
            );
          })}
        </ul>
        {form.sections.some((s) => s.skill === "LISTENING") ? (
          <p className="mt-3 text-xs text-almi-text-muted">Listening is audio only and each clip plays once.</p>
        ) : null}
        {form.sections.some((s) => s.skill === "SPEAKING") ? (
          <p className="mt-3 text-xs text-almi-text-muted">
            Speaking answers are typed: you write what you would say, and the AI grades it as text (not your pronunciation).
          </p>
        ) : null}
        {form.exam === "INDFODSRETSPROVEN" ? (
          <p className="mt-3 text-xs text-almi-text-muted">
            The real test also asks about recent news, which no practice can predict; our 5 &lsquo;aktuelt&rsquo; questions use
            recent fixed facts.
          </p>
        ) : null}

        <div className="mt-8">
          {!user ? (
            <div className="rounded-2xl border border-almi-bg-peach bg-almi-paper p-6">
              <p className="font-semibold text-almi-ink">Sign in to sit the mock</p>
              <p className="mt-1 text-sm text-almi-text">The mock tests are part of AlmiDanish at $15/month. Cancel anytime.</p>
              <div className="mt-4 flex flex-wrap gap-3">
                <Link href="/login" className="rounded-full bg-almi-coral px-5 py-2 font-semibold text-almi-ink">Log in</Link>
                <Link href="/pricing" className="rounded-full border border-almi-bg-peach px-5 py-2 font-semibold text-almi-ink">See pricing</Link>
              </div>
            </div>
          ) : !hasPaidAccess(user) ? (
            <div className="rounded-2xl border border-almi-bg-peach bg-almi-paper p-6">
              <p className="font-semibold text-almi-ink">The mock tests are part of the $15/month plan</p>
              <p className="mt-1 text-sm text-almi-text">They are not part of the free 48 hours. Unlock them, with every practice skill, for $15/month.</p>
              <Link href="/pricing" className="mt-4 inline-block rounded-full bg-almi-coral px-5 py-2 font-semibold text-almi-ink">Unlock for $15/month</Link>
            </div>
          ) : (
            <MockFormRunner form={form} items={items.map(toClientItem)} readSeconds={LISTEN_READ_SECONDS} />
          )}
        </div>
      </main>
    </div>
  );
}
