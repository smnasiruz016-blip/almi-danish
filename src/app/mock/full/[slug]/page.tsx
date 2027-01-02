// RR-489 · one 2026 mock. Signed out: what it is, and sign in. Signed in without the paid plan: the unlock card (mocks are
// never part of the free 48 hours). Paid: the runner, which gets the tasks WITHOUT keys, reasons, transcripts or models.
import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { hasPaidAccess } from "@/lib/billing/plans";
import { PACK_MOCKS, packBySlug, toClientPack } from "@/lib/dk/pack-2026";
import { sectionMinutes } from "@/lib/dk/pack-shared";
import { PackMockRunner } from "@/components/dk/PackMockRunner";

export const dynamic = "force-dynamic";
export const generateStaticParams = () => PACK_MOCKS.map((m) => ({ slug: m.page.slug }));

type Params = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const m = packBySlug((await params).slug)?.page;
  return m ? { title: m.title, description: `${m.title}. ${m.lead} Original AlmiDanish material, not an official exam.`, alternates: { canonical: `/mock/full/${m.slug}` } } : {};
}

export default async function FullMockPage({ params }: Params) {
  const mock = packBySlug((await params).slug);
  if (!mock) notFound();
  const m = toClientPack(mock), user = await getCurrentUser();
  return (
    <div className="flex flex-1 flex-col bg-almi-bg">
      <main className="mx-auto w-full max-w-3xl flex-1 px-6 py-12">
        <p className="text-xs font-bold uppercase tracking-wider text-almi-accent-text"><Link href="/mock" className="hover:underline">Mock tests</Link></p>
        <h1 className="mt-2 text-3xl font-semibold text-almi-ink">{m.title}</h1>
        <p className="mt-3 text-base text-almi-text">{m.lead}</p>
        <p className="mt-2 text-sm text-almi-text">{m.sections.length > 1 ? `${m.sections.length} timed parts` : "One timed part"}, {sectionMinutes(m)} minutes in all. Original AlmiDanish material; a practice estimate, never an official result.</p>
        {mock.official.length ? (
          <p className="mt-2 text-xs text-almi-text-muted">
            Official page: {mock.official.map((o, i) => <span key={o.url}>{i ? " · " : ""}<a href={o.url} className="underline" target="_blank" rel="noopener noreferrer">{new URL(o.url).hostname}</a> (read {o.read})</span>)}
          </p>
        ) : null}
        <div className="mt-8">
          {!user ? (
            <div className="rounded-2xl border border-almi-bg-peach bg-almi-paper p-6">
              <p className="font-semibold text-almi-ink">Sign in to sit the mock</p>
              <p className="mt-1 text-sm text-almi-text">The mock tests are part of AlmiDanish at $15/month. Cancel anytime.</p>
              <div className="mt-4 flex flex-wrap gap-3">
                <Link href="/login" className="rounded-full bg-almi-coral px-5 py-2.5 font-semibold text-almi-ink">Log in</Link>
                <Link href="/pricing" className="rounded-full border border-almi-bg-peach px-5 py-2.5 font-semibold text-almi-ink">See pricing</Link>
              </div>
            </div>
          ) : !hasPaidAccess(user) ? (
            <div className="rounded-2xl border border-almi-bg-peach bg-almi-paper p-6">
              <p className="font-semibold text-almi-ink">The mock tests are part of the $15/month plan</p>
              <p className="mt-1 text-sm text-almi-text">They are not part of the free 48 hours. Unlock them, with every practice skill, for $15/month.</p>
              <Link href="/pricing" className="mt-4 inline-block rounded-full bg-almi-coral px-5 py-2.5 font-semibold text-almi-ink">Unlock for $15/month</Link>
            </div>
          ) : <PackMockRunner mock={m} />}
        </div>
      </main>
    </div>
  );
}
