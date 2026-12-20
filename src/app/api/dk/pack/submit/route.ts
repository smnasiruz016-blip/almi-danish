// RR-489 · marks one of the 2026 mocks. PAID ONLY, like every AlmiDanish mock.
//
// The browser posts { mock, answers } ONCE, at the end. The closed questions are marked here against server-held keys, and only
// then does the reply carry the right answers, reasons, transcripts and models. Writing and speaking are not marked here: the
// runner sends each one to the existing AI grader (/api/dk/grade), with its existing limits.
//
// One DanishAttempt per answered question or task is saved. If the database fails, the learner still gets the marks and the
// page says the answers were not saved.
import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { hasPaidAccess } from "@/lib/billing/plans";
import { lockedCopy } from "@/lib/billing/free-access";
import { prisma } from "@/lib/prisma";
import { gradePack, isPackId, packBySlug } from "@/lib/dk/pack-2026";

export const runtime = "nodejs";

export async function POST(req: Request): Promise<NextResponse> {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ ok: false, error: "Not authenticated" }, { status: 401 });
  if (!hasPaidAccess(user)) {
    const c = lockedCopy(user);
    return NextResponse.json({ ok: false, error: `${c.title}. ${c.line}`, upgradeUrl: "/pricing" }, { status: 402 });
  }
  const body = (await req.json().catch(() => null)) as { mock?: unknown; answers?: unknown } | null;
  if (!body || typeof body !== "object") return NextResponse.json({ ok: false, error: "Invalid body" }, { status: 400 });
  const mock = packBySlug(String(body.mock ?? ""));
  if (!mock) return NextResponse.json({ ok: false, error: "Unknown mock" }, { status: 404 });

  const answers: Record<string, string> = {};
  if (body.answers && typeof body.answers === "object" && !Array.isArray(body.answers))
    for (const [k, v] of Object.entries(body.answers).slice(0, 120)) if (typeof v === "string") answers[k] = v.slice(0, 8000);

  const reveal = gradePack(mock, answers);
  const at = new Date();
  // a text is saved under the task the learner chose ("<part>|choice"), a speaking text under its own task
  const texts = Object.entries(answers).flatMap(([k, text]) => {
    const id = answers[`${k}|choice`] ?? k;
    return !k.includes("|") && text.trim() && id in mock.models && isPackId(id) ? [{ id, text }] : [];
  });
  let saved = false;
  try {
    await prisma.danishAttempt.createMany({
      data: [
        ...reveal.marks.map((m) => ({ userId: user.id, itemId: m.id, status: "SCORED" as const, response: { mock: mock.page.slug, chosen: answers[m.id] ?? null }, points: m.ok ? 1 : 0, maxPoints: 1, readiness: null, submittedAt: at })),
        ...texts.map((t) => ({ userId: user.id, itemId: t.id, status: "EVALUATED" as const, response: { mock: mock.page.slug, text: t.text }, points: null, maxPoints: null, readiness: null, submittedAt: at })),
      ],
    });
    saved = true;
  } catch (e) {
    console.error("[dk/pack/submit] ATTEMPTS NOT SAVED", { mock: mock.page.slug, error: e instanceof Error ? e.message : String(e) });
  }
  return NextResponse.json({ ok: true, reveal, saved });
}
