// Runner page for one exam + skill. Server component: authenticates, applies the
// skill-split guard (productive skills require paid access), loads a deterministic
// practice set, and renders the objective runner or the productive composer.

import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { hasPracticeAccess } from "@/lib/billing/free-access";
import { FreeTimeBanner } from "@/components/FreeTimeBanner";
import { examBySlug, SKILL_LABELS } from "@/lib/dk/registry";
import { isFreeSkill } from "@/lib/dk/types";
import type { DanishSkill } from "@/lib/dk/types";
import { pickPracticeFor, practiceDay, stableItemId } from "@/lib/dk/items";
import { LISTENING_DRILLS } from "@/lib/dk/exam-facts";
import { PracticeRunner } from "@/components/dk/PracticeRunner";
import { ProductiveComposer } from "@/components/dk/ProductiveComposer";

export default async function SkillRunnerPage({
  params,
  searchParams,
}: {
  params: Promise<{ exam: string; skill: string }>;
  searchParams: Promise<{ set?: string }>;
}) {
  const user = await requireUser();
  const { exam: examSlug, skill: skillParam } = await params;

  const exam = examBySlug(examSlug);
  if (!exam) notFound();

  const skill = exam.skills.find(
    (s) => s.toLowerCase() === skillParam.toLowerCase(),
  ) as DanishSkill | undefined;
  if (!skill) notFound();

  // SKILL-SPLIT GUARD: objective skills (Reading/Listening) are free to taste, as before;
  // RR-397: productive skills (Writing/Speaking) are open to paid users and inside the free 48 hours (no card), with ONE
  // AI-scored answer of each kind in that time. Outside it the page says so honestly and offers the unlock.
  const label = SKILL_LABELS[skill];
  const objective = isFreeSkill(skill);
  const locked = !objective && !hasPracticeAccess(user);
  // RR-445: a set of its own for each learner, changing daily and on "Next set" (pickPracticeFor), so every item and every
  // task type of the bank can appear. Before, every learner saw the same first items (112 of 270 reachable).
  const setNo = Math.min(999, Math.max(0, Number.parseInt((await searchParams).set ?? "0", 10) || 0));
  const items = locked ? [] : pickPracticeFor(exam.exam, skill, objective ? 8 : 4, user.id, practiceDay() + setNo);
  const aiKind = skill === "WRITING" || skill === "SPEAKING" ? skill : undefined;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <header>
        <p className="text-xs font-bold uppercase tracking-wider text-almi-accent-deep">
          <Link href="/practice" className="hover:underline">
            Choose a test
          </Link>{" "}
          ·{" "}
          <Link href={`/practice/${exam.slug}`} className="hover:underline">
            {exam.name}
          </Link>
        </p>
        <h1 className="mt-1 text-3xl font-semibold text-almi-ink">{label.en}</h1>
        <p className="mt-1 text-sm text-almi-text-muted">{label.da}</p>
      </header>

      {skill === "LISTENING" ? <p className="text-sm text-almi-text">{LISTENING_DRILLS}</p> : null}
      {!objective && <FreeTimeBanner user={user} ai={aiKind} />}

      {locked ? null : items.length === 0 ? (
        <div className="rounded-2xl border border-almi-accent/40 bg-almi-accent/10 px-4 py-6 text-sm text-almi-ink">
          No practice items are available for this skill yet. Content is being added — check back
          soon.
        </div>
      ) : objective ? (
        <PracticeRunner
          key={`${practiceDay()}-${setNo}`}
          examName={exam.name}
          skill={skill}
          goalCefr={exam.goalCefr}
          items={items.map((it) => ({
            id: stableItemId(it),
            title: it.title,
            prompt: it.prompt,
            exam: it.exam,
            skill: it.skill,
            taskType: it.taskType,
            cefr: it.cefr,
            payload: it.payload,
            maxPoints: it.maxPoints,
          }))}
        />
      ) : (
        <ProductiveComposer
          key={`${practiceDay()}-${setNo}`}
          examName={exam.name}
          skill={skill}
          items={items.map((it) => ({
            id: stableItemId(it),
            title: it.title,
            prompt: it.prompt,
            exam: it.exam,
            skill: it.skill,
            taskType: it.taskType,
            cefr: it.cefr,
            payload: it.payload,
          }))}
        />
      )}

      {items.length > 0 ? (
        <Link
          href={`/practice/${exam.slug}/${skillParam}?set=${setNo + 1}`}
          className="inline-block text-sm font-semibold text-almi-coral hover:underline"
        >
          Next set →
        </Link>
      ) : null}

      <p className="text-xs text-almi-text-muted">
        Original to AlmiDanish. Every readout is a practice estimate, never an official result.
      </p>
    </div>
  );
}
