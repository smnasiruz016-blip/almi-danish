"use client";

// RR-445 · the runner for every AlmiDanish timed mock: Indfødsretsprøven-style A and B, Medborgerskabsprøven-style A,
// and the Prøve i Dansk 1, 2, 3 and Studieprøven-style language mocks.
//
// - The mock runs part by part, each on its own countdown to a fixed end time (a slow tab cannot stretch it). At 0:00
//   the part closes on its own and the next one opens; after the last part the mock is submitted automatically. The
//   learner may end a part early.
// - Listening: each clip plays ONCE after a short reading time (PlayOnceFragment). No transcript during the mock.
// - Speaking answers are TYPED (what you would say) and graded as text, as everywhere in AlmiDanish. The page says so.
// - Nothing is marked until Finish. Then /api/dk/mock/submit marks the objective questions against server-held keys and
//   returns the review material; each writing/speaking answer goes to the EXISTING AI grader (/api/dk/grade), with its
//   existing limits. No self-rating.
// - The review shows raw results ("x of 45", "values x of 5" and per area for the knowledge tests), every question with
//   the right option and its explanation where the item has one, and transcripts. The real test's pass line is stated
//   as a fact about the real test; this result is never called a pass or a fail.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { MockClientItem, MockFormMeta, MockMark, MockReveal } from "@/lib/dk/mocks";
import { VALUES_PART } from "@/lib/dk/mock-shared";
import type { PlayState } from "@/lib/dk/play-once";
import { PlayOnceFragment } from "./PlayOnceFragment";
import { gradeProductive, type AiFeedback } from "./shared";
import { BAND_UNIT, MIN_GRADE_CHARS, countWords, gradableLength } from "@/lib/dk/length";

type Phase = "intro" | "running" | "marking" | "done";
type AiResult = { status: "graded"; feedback: AiFeedback } | { status: "unavailable" } | { status: "error"; message: string } | { status: "short" } | { status: "empty" };
interface Step { key: string; label: string; seconds: number; items: MockClientItem[] }

const clock = (s: number) => {
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const ss = String(s % 60).padStart(2, "0");
  return h ? `${h}:${String(m).padStart(2, "0")}:${ss}` : `${m}:${ss}`;
};

export function MockFormRunner({ form, items, readSeconds }: { form: MockFormMeta; items: MockClientItem[]; readSeconds: number }) {
  const sections = form.sections;
  const steps = useMemo<Step[]>(
    () =>
      sections.map((s, i) => ({
        key: s.skill,
        label: `${s.labelDa} (${i + 1}/${sections.length})`,
        seconds: s.minutes * 60,
        items: items.filter((it) => it.skill === s.skill),
      })),
    [items, sections],
  );
  const hasListening = sections.some((s) => s.skill === "LISTENING");
  const hasSpeaking = sections.some((s) => s.skill === "SPEAKING");
  const hasProductive = items.some((i) => !i.objective);

  const [phase, setPhase] = useState<Phase>("intro");
  const [idx, setIdx] = useState(0);
  const [endsAt, setEndsAt] = useState(0);
  const [now, setNow] = useState(0);
  const [answers, setAnswers] = useState<Record<string, Record<string, string>>>({});
  const [texts, setTexts] = useState<Record<string, string>>({});
  const [plays, setPlays] = useState<Record<string, PlayState>>({});
  const [marks, setMarks] = useState<MockMark[]>([]);
  const [reveal, setReveal] = useState<Map<string, MockReveal>>(new Map());
  const [ai, setAi] = useState<Record<string, AiResult>>({});
  const [error, setError] = useState<string | null>(null);
  const answersRef = useRef(answers);
  answersRef.current = answers;
  const textsRef = useRef(texts);
  textsRef.current = texts;
  const closing = useRef(false);

  const step = steps[idx];
  const remaining = phase === "running" ? Math.max(0, Math.ceil((endsAt - now) / 1000)) : 0;
  const last = idx === steps.length - 1;

  const finish = useCallback(async () => {
    setPhase("marking");
    setError(null);
    try {
      const res = await fetch("/api/dk/mock/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ form: form.slug, answers: answersRef.current }),
      });
      const data = (await res.json().catch(() => null)) as { ok?: boolean; error?: string; marks?: MockMark[]; reveal?: MockReveal[] } | null;
      if (!res.ok || !data?.ok) throw new Error(data?.error ?? "The mock could not be marked. Your answers are still here; try again.");
      setMarks(data.marks ?? []);
      setReveal(new Map((data.reveal ?? []).map((r) => [r.itemId, r])));
      setPhase("done");
      // each writing/speaking answer → the existing AI grader (same route, same limits as practice), a few at a time
      const queue = items.filter((i) => !i.objective);
      const work = async () => {
        for (let it = queue.shift(); it; it = queue.shift()) {
          const id = it.id;
          const text = (textsRef.current[id] ?? "").trim();
          if (!text) { setAi((a) => ({ ...a, [id]: { status: "empty" } })); continue; }
          if (gradableLength(text) < MIN_GRADE_CHARS) { setAi((a) => ({ ...a, [id]: { status: "short" } })); continue; }
          // The existing grader re-loads the task by id on the server (level, criteria, text), with its existing limits.
          const r = await gradeProductive({ itemId: it.id, response: text });
          setAi((a) => ({ ...a, [id]: r }));
        }
      };
      await Promise.all([work(), work(), work()]);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      setPhase("running");
    }
  }, [form.slug, items]);

  const endStep = useCallback(() => {
    if (closing.current) return;
    closing.current = true;
    if (last) {
      void finish();
    } else {
      setIdx((i) => i + 1);
      setEndsAt(Date.now() + steps[idx + 1].seconds * 1000);
      setNow(Date.now());
    }
    window.scrollTo({ top: 0 });
    setTimeout(() => (closing.current = false), 300);
  }, [finish, idx, last, steps]);

  useEffect(() => {
    if (phase !== "running") return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [phase]);
  // auto-submit: when the clock of the part reaches 0 the part closes; after the last part the mock is marked
  useEffect(() => {
    if (phase === "running" && endsAt > 0 && now >= endsAt) endStep();
  }, [endStep, endsAt, now, phase]);

  function start() {
    setIdx(0);
    setEndsAt(Date.now() + steps[0].seconds * 1000);
    setNow(Date.now());
    setPhase("running");
  }

  if (phase === "intro") {
    return (
      <div className="rounded-2xl border border-almi-bg-peach bg-almi-paper p-6">
        <p className="font-semibold text-almi-ink">{form.name} · {form.kind}</p>
        <ul className="mt-3 space-y-1 text-sm text-almi-text">
          {sections.map((s) => (
            <li key={s.skill}>
              {s.labelDa} · {s.label}: {countOf(items.filter((i) => i.skill === s.skill))}, {s.minutes} minutes
            </li>
          ))}
        </ul>
        <p className="mt-3 text-sm text-almi-text">
          {sections.length > 1 ? "Each part has its own clock, which starts when the part opens." : "The clock starts when you press Start."}{" "}
          When it reaches 0:00 {sections.length > 1 ? "the part closes and the next one opens; after the last part " : ""}your
          answers are submitted automatically.{" "}
          {hasListening ? `In Lytteforståelse each clip plays once, after ${readSeconds} seconds of reading time, with no replay and no transcript. ` : ""}
          {hasSpeaking ? "Speaking answers are typed: write what you would say. They are graded as text, not as speech. " : ""}
          Nothing is marked until the end. Then you see your raw result{form.byArea ? ", also per area," : ""} with the right answers
          {hasListening ? ", the transcripts" : ""}
          {hasProductive ? " and AI feedback on your writing and speaking" : ""}. This is practice in the style of the
          real test, not a real result.{form.passLine ? ` On the real test, ${form.passLine}.` : ""}
        </p>
        <button onClick={start} className="mt-5 rounded-full bg-almi-coral px-7 py-3 font-semibold text-almi-ink hover:bg-almi-coral-deep">
          Start the mock
        </button>
      </div>
    );
  }

  if (phase === "done") return <Review form={form} items={items} marks={marks} reveal={reveal} ai={ai} answers={answers} texts={texts} />;

  const list = step.items;
  const busy = Object.values(plays).some((s) => s === "reading" || s === "starting" || s === "playing");
  return (
    <div>
      <div className="sticky top-0 z-10 mb-5 flex items-center justify-between gap-3 rounded-xl border border-almi-bg-peach bg-almi-paper/95 px-4 py-3 backdrop-blur">
        <p className="text-xs font-bold uppercase tracking-wider text-almi-accent-deep">
          {form.name} · {step.label}
        </p>
        <span role="timer" aria-label="Time left in this part" className="font-mono text-lg font-semibold text-almi-ink">
          {clock(remaining)}
        </span>
      </div>
      <div className="space-y-5">
        {list.map((it, i) => (
          <div key={it.id} className="rounded-2xl border border-almi-bg-peach bg-almi-paper p-5">
            <p className="mb-2 text-xs text-almi-text-muted">
              {i + 1} / {list.length}
              {form.byArea ? ` · ${it.part}` : ""}
            </p>
            {it.audioUrl ? (
              <PlayOnceFragment
                src={it.audioUrl}
                readSeconds={readSeconds}
                state={plays[it.id] ?? "ready"}
                onState={(s) => setPlays((p) => ({ ...p, [it.id]: s }))}
                otherBusy={busy && !["reading", "starting", "playing"].includes(plays[it.id] ?? "ready")}
              />
            ) : null}
            {it.passage ? <p className="mb-3 whitespace-pre-line rounded-lg bg-almi-bg-peach/30 p-3 text-sm text-almi-text">{it.passage}</p> : null}
            {it.objective ? (
              it.questions?.map((q) => (
                <fieldset key={q.id} className="mb-1">
                  <legend className="text-sm font-medium text-almi-ink">{q.stem}</legend>
                  <div className="mt-2 grid gap-1.5">
                    {q.options.map((o) => (
                      <label key={o.id} className={`flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-sm ${answers[it.id]?.[q.id] === o.id ? "border-almi-coral" : "border-almi-bg-peach"}`}>
                        <input
                          type="radio"
                          name={`${it.id}:${q.id}`}
                          checked={answers[it.id]?.[q.id] === o.id}
                          disabled={phase !== "running"}
                          onChange={() => setAnswers((a) => ({ ...a, [it.id]: { ...(a[it.id] ?? {}), [q.id]: o.id } }))}
                        />
                        <span className="text-almi-text">{o.text}</span>
                      </label>
                    ))}
                  </div>
                </fieldset>
              ))
            ) : (
              <ProductiveTask it={it} text={texts[it.id] ?? ""} disabled={phase !== "running"} onText={(t) => setTexts((x) => ({ ...x, [it.id]: t }))} />
            )}
          </div>
        ))}
      </div>
      {error && <p className="mt-5 rounded-xl bg-almi-coral/10 px-4 py-3 text-sm text-almi-coral-deep">{error}</p>}
      <button
        onClick={endStep}
        disabled={phase !== "running"}
        className="mt-6 rounded-full bg-almi-coral px-7 py-3 font-semibold text-almi-ink hover:bg-almi-coral-deep disabled:opacity-40"
      >
        {phase === "marking" ? "Marking…" : last ? "Finish & see my results" : `End this part · next: ${sections[idx + 1].labelDa}`}
      </button>
    </div>
  );
}

function countOf(list: MockClientItem[]): string {
  const q = list.reduce((n, i) => n + (i.objective ? (i.questions?.length ?? 0) : 0), 0);
  const t = list.filter((i) => !i.objective).length;
  return q ? `${q} questions` : `${t} tasks`;
}

function ProductiveTask({ it, text, disabled, onText }: { it: MockClientItem; text: string; disabled: boolean; onText: (t: string) => void }) {
  const speaking = it.skill === "SPEAKING";
  return (
    <div className="space-y-2">
      <p className="text-sm font-semibold text-almi-ink">{it.title}</p>
      {it.prompt ? <p className="text-sm text-almi-text">{it.prompt}</p> : null}
      {it.stimulus ? <p className="whitespace-pre-line rounded-lg bg-almi-bg-peach/30 p-3 text-sm text-almi-ink">{it.stimulus}</p> : null}
      {speaking ? (
        <p className="text-xs text-almi-text-muted">
          {it.minSeconds ? `Aim for about ${it.minSeconds} seconds of speech. ` : ""}Type what you would say; it is graded as text, not your pronunciation.
        </p>
      ) : null}
      <textarea
        value={text}
        disabled={disabled}
        onChange={(e) => onText(e.target.value)}
        rows={speaking ? 4 : 8}
        placeholder={speaking ? "Type what you would say" : "Type your answer"}
        className="w-full rounded-lg border border-almi-bg-peach bg-almi-paper p-3 text-sm text-almi-ink"
      />
      <p className="text-xs text-almi-text-muted">
        {countWords(text)} {BAND_UNIT}{it.charBand ? ` · aim for ${it.charBand.min}–${it.charBand.max} ${BAND_UNIT}` : ""}
      </p>
    </div>
  );
}

function Review({
  form,
  items,
  marks,
  reveal,
  ai,
  answers,
  texts,
}: {
  form: MockFormMeta;
  items: MockClientItem[];
  marks: MockMark[];
  reveal: Map<string, MockReveal>;
  ai: Record<string, AiResult>;
  answers: Record<string, Record<string, string>>;
  texts: Record<string, string>;
}) {
  const markOf = (itemId: string, q: string) => marks.find((m) => m.itemId === itemId && m.questionId === q);
  const areas = form.byArea ? [...new Set(items.map((i) => i.part))] : [];
  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-almi-bg-peach bg-almi-paper p-6">
        <p className="font-semibold text-almi-ink">{form.name} · your raw results</p>
        <table className="mt-3 w-full text-sm">
          <tbody>
            {form.sections.map((s) => {
              const its = items.filter((i) => i.skill === s.skill);
              if (its.some((i) => i.objective)) {
                const ms = marks.filter((m) => its.some((i) => i.id === m.itemId));
                return (
                  <tr key={s.skill} className="border-t border-almi-bg-peach">
                    <td className="py-2 font-semibold text-almi-ink">{s.labelDa}</td>
                    <td className="py-2 text-right font-mono font-semibold text-almi-ink">
                      {ms.filter((m) => m.correct).length} of {ms.length}
                    </td>
                  </tr>
                );
              }
              const rs = its.map((i) => ai[i.id]);
              const done = rs.filter((r) => r && r.status === "graded") as { status: "graded"; feedback: AiFeedback }[];
              const band = (b: string) => done.filter((r) => r.feedback.band === b).length;
              const waiting = rs.filter((r) => !r).length;
              return (
                <tr key={s.skill} className="border-t border-almi-bg-peach">
                  <td className="py-2 font-semibold text-almi-ink">{s.labelDa}</td>
                  <td className="py-2 text-right text-almi-ink">
                    {waiting ? `AI feedback: ${its.length - waiting} of ${its.length} ready… ` : ""}
                    {done.length ? `CLEAR ${band("CLEAR")} · BORDERLINE ${band("BORDERLINE")} · BELOW ${band("BELOW")}` : waiting ? "" : "no AI feedback"}
                  </td>
                </tr>
              );
            })}
            {form.values ? (() => {
              const ids = new Set(items.filter((i) => i.part === VALUES_PART).map((i) => i.id));
              const ms = marks.filter((m) => ids.has(m.itemId));
              return (
                <tr key="values" className="border-t border-almi-bg-peach">
                  <td className="py-2 font-semibold text-almi-ink">Values ({VALUES_PART})</td>
                  <td className="py-2 text-right font-mono font-semibold text-almi-ink">{ms.filter((m) => m.correct).length} of {ms.length}</td>
                </tr>
              );
            })() : null}
            {areas.map((a) => {
              const ids = new Set(items.filter((i) => i.part === a).map((i) => i.id));
              const ms = marks.filter((m) => ids.has(m.itemId));
              return (
                <tr key={a} className="border-t border-almi-bg-peach/60">
                  <td className="py-1.5 pl-4 text-almi-text">{a}</td>
                  <td className="py-1.5 text-right font-mono text-almi-text">{ms.filter((m) => m.correct).length} of {ms.length}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <p className="mt-3 text-xs text-almi-text-muted">
          Raw practice results{items.some((i) => !i.objective) ? " and AI estimates" : ""} for study, from a practice test in the style of the real one.
          {form.passLine ? ` For comparison: on the real test, ${form.passLine}. This practice result is not a pass or a fail.` : " This is not a pass or a fail."}
        </p>
      </div>

      {items.map((it) => {
        const r = reveal.get(it.id);
        return (
          <div key={it.id} className="rounded-2xl border border-almi-bg-peach bg-almi-paper p-5 text-sm">
            <p className="text-xs font-bold uppercase tracking-wider text-almi-accent-deep">{it.part} · {it.title}</p>
            {it.audioUrl ? <audio controls preload="none" src={it.audioUrl} className="my-2 min-h-[40px] w-full" /> : null}
            {r?.transcript ? (
              <details className="my-2">
                <summary className="cursor-pointer text-almi-text-muted">Transcript</summary>
                <p className="mt-2 whitespace-pre-wrap text-almi-text">{r.transcript}</p>
              </details>
            ) : null}
            {it.objective
              ? it.questions?.map((q) => {
                  const m = markOf(it.id, q.id);
                  const ex = r?.questions?.find((x) => x.id === q.id);
                  return (
                    <div key={q.id} className="mt-3">
                      <p className="font-medium text-almi-ink">{m?.correct ? "✓" : "✗"} {q.stem}</p>
                      <ul className="mt-1 space-y-0.5">
                        {q.options.map((o) => (
                          <li key={o.id} className={o.id === ex?.answer ? "font-semibold text-almi-teal" : answers[it.id]?.[q.id] === o.id ? "text-almi-coral-deep line-through" : "text-almi-text"}>
                            {o.id}. {o.text}
                            {o.id === ex?.answer ? " (right answer)" : answers[it.id]?.[q.id] === o.id ? " (your answer)" : ""}
                          </li>
                        ))}
                      </ul>
                      {ex?.explanation ? <p className="mt-1 text-almi-text-muted">{ex.explanation}</p> : null}
                    </div>
                  );
                })
              : (
                <div className="mt-2 space-y-2">
                  {it.stimulus ? <p className="whitespace-pre-line text-almi-ink">{it.stimulus}</p> : null}
                  <p className="text-almi-text"><span className="font-semibold">Your answer:</span> {texts[it.id]?.trim() || "(no answer)"}</p>
                  <AiLine r={ai[it.id]} />
                  {it.criteria?.length ? (
                    <div className="rounded-lg bg-almi-bg-peach/30 p-3">
                      <p className="font-semibold text-almi-ink">What the answer should do</p>
                      <ul className="list-disc pl-5 text-almi-text">
                        {it.criteria.map((c) => <li key={c}>{c}</li>)}
                      </ul>
                    </div>
                  ) : null}
                </div>
              )}
          </div>
        );
      })}
    </div>
  );
}

function AiLine({ r }: { r?: AiResult }) {
  if (!r) return <p className="text-almi-text-muted">AI feedback: on its way…</p>;
  if (r.status === "empty") return <p className="text-almi-text-muted">AI feedback: no answer was written.</p>;
  if (r.status === "short") return <p className="text-almi-text-muted">AI feedback: the answer is too short to grade (under 20 characters).</p>;
  if (r.status === "unavailable") return <p className="text-almi-text-muted">AI feedback is not available right now. Compare your answer with the points below.</p>;
  if (r.status === "error") return <p className="text-almi-coral-deep">AI feedback: {r.message}</p>;
  const f = r.feedback;
  return (
    <div className="rounded-lg border border-almi-bg-peach p-3">
      <p className="font-semibold text-almi-ink">AI estimate: {f.band}</p>
      <p className="mt-1 text-almi-text">{f.summary}</p>
      {f.strengths.length ? <p className="mt-1 text-almi-text"><span className="font-semibold">Strengths:</span> {f.strengths.join(" · ")}</p> : null}
      {f.improvements.length ? <p className="mt-1 text-almi-text"><span className="font-semibold">To improve:</span> {f.improvements.join(" · ")}</p> : null}
    </div>
  );
}
