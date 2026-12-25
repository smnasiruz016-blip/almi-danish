"use client";

// RR-489 · "What do I still need?" for permanent residence or citizenship. Every rule comes from lib/dk/exam-facts.ts.
import Link from "next/link";
import { useState, type ReactNode } from "react";
import { CHECKED_ON, DECIDES, IR_PASS, RESIDENCE_FAST, RESIDENCE_READ_ON, SRC } from "@/lib/dk/exam-facts";

const FIELD = "mt-1 w-full rounded-xl border border-almi-bg-peach bg-almi-bg px-3 py-2.5 text-base text-almi-ink";
const LINK = "font-semibold text-almi-coral-deep underline";
const LABEL = "text-sm font-medium text-almi-ink";
type Test = "" | "none" | "pd2" | "pd3";

export function RequirementChecker() {
  const [goal, setGoal] = useState("");
  const [years, setYears] = useState("");
  const [test, setTest] = useState<Test>("");
  const [yes, setYes] = useState<Record<string, string>>({});
  const lived = years.trim() === "" ? NaN : Number(years), known = Number.isFinite(lived) && lived >= 0;
  const yn = (id: string, label: string) => (
    <label key={id} className={LABEL}>{label}
      <select value={yes[id] ?? ""} onChange={(e) => setYes((y) => ({ ...y, [id]: e.target.value }))} className={FIELD}>
        <option value="">Choose…</option><option value="yes">Yes</option><option value="no">No</option><option value="unsure">I am not sure</option>
      </select>
    </label>
  );
  const asked = goal === "residence"
    ? [["citizen", "Medborgerskabsprøven passed, or one year of active citizenship?"], ["work", "Full-time work for at least 4 years in the last 4 years and 6 months?"], ["income", "High enough average taxable income over the last 2 years?"]]
    : [["ir", "Indfødsretsprøven passed?"], ["work", "Full-time work for at least 3 years and 6 months in the last 4 years?"], ["support", "Do you support yourself?"], ["debt", "Free of overdue debt to the public?"]];
  const ready = Boolean(goal && known && test && asked.every(([id]) => yes[id]));
  const unsure = asked.some(([id]) => yes[id] === "unsure");

  let missing: ReactNode[] = [], extra: ReactNode = null;
  if (ready && goal === "residence") {
    const met = (test === "pd3" ? 1 : 0) + asked.filter(([id]) => yes[id] === "yes").length, need = met === 4 ? 4 : 8;
    missing = [
      test === "none" ? <><b className="text-almi-ink">Prøve i Dansk 2</b>, or a test at the same or a higher level. <Link href="/mock#pd2" className={LINK}>Practise Prøve i Dansk 2</Link></> : null,
      met < 2 ? <><b className="text-almi-ink">{2 - met} more of the 4 extra conditions</b>: Prøve i Dansk 3; Medborgerskabsprøven or one year of active citizenship; 4 years of full-time work; income. <Link href="/mock#medborger" className={LINK}>Practise Medborgerskabsprøven</Link></> : null,
      lived < need ? <>Time in Denmark: <b className="text-almi-ink">{need} years</b>; you have {lived}.</> : null,
    ].filter(Boolean);
    extra = <p>You meet {met} of the 4 extra conditions; you need at least 2. {RESIDENCE_FAST}</p>;
  } else if (ready) {
    missing = [
      test !== "pd3" ? <><b className="text-almi-ink">Prøve i Dansk 3</b>. {test === "pd2" ? "Prøve i Dansk 2 is enough only if you have received no help under the Active Social Policy Act or the Integration Act in the last 2 years, and benefits under these laws for no more than 3 months in the last 9 years. " : ""}<Link href="/mock#pd3" className={LINK}>Practise Prøve i Dansk 3</Link></> : null,
      yes.ir === "no" ? <><b className="text-almi-ink">Indfødsretsprøven</b>: {IR_PASS}. <Link href="/mock#indfodsret" className={LINK}>Practise Indfødsretsprøven</Link></> : null,
      lived < 9 ? <>Normally <b className="text-almi-ink">9 years</b> of unbroken residence; you have {lived}. Some groups need fewer, for example refugees (8) and Nordic citizens (2).</> : null,
      yes.work === "no" ? <><b className="text-almi-ink">Full-time work</b> for at least 3 years and 6 months in the last 4 years.</> : null,
      yes.support === "no" ? <>To <b className="text-almi-ink">support yourself</b>.</> : null,
      yes.debt === "no" ? <>No <b className="text-almi-ink">overdue debt</b> to the public.</> : null,
    ].filter(Boolean);
  }

  return (
    <section className="rounded-2xl border border-almi-coral/40 bg-almi-paper p-5 sm:p-6" aria-label="Requirement checker">
      <div className="grid gap-4 sm:grid-cols-2">
        <label className={LABEL}>What do you want?
          <select value={goal} onChange={(e) => { setGoal(e.target.value); setYes({}); }} className={FIELD}>
            <option value="">Choose…</option><option value="residence">Permanent residence</option><option value="citizenship">Danish citizenship</option>
          </select>
        </label>
        <label className={LABEL}>Full years you have lived legally in Denmark
          <input type="number" min={0} max={80} inputMode="numeric" value={years} onChange={(e) => setYears(e.target.value)} className={FIELD} />
        </label>
        <label className={LABEL}>Your highest Danish test
          <select value={test} onChange={(e) => setTest(e.target.value as Test)} className={FIELD}>
            <option value="">Choose…</option><option value="none">None yet, or Prøve i Dansk 1</option><option value="pd2">Prøve i Dansk 2</option><option value="pd3">Prøve i Dansk 3 or Studieprøven</option>
          </select>
        </label>
        {goal ? asked.map(([id, label]) => yn(id, label)) : null}
      </div>
      <div aria-live="polite">
        {ready ? (
          <div className="mt-5 space-y-3 rounded-xl bg-almi-bg p-4 text-base text-almi-text">
            <p className="text-xl font-semibold text-almi-ink">{missing.length ? "You still need:" : unsure ? "Nothing is missing in what you know. Check the points you were not sure about." : "You seem to meet the points asked here."}</p>
            {missing.length ? <ul className="list-disc space-y-2 pl-5">{missing.map((x, i) => <li key={i}>{x}</li>)}</ul> : null}
            {extra}
            {missing.length && unsure ? <p>You were not sure about some points; check those first.</p> : null}
            <p className="text-sm">
              There are more conditions and some exceptions. {DECIDES} This is information, not legal advice. Source:{" "}
              {goal === "residence" ? <><a href={SRC.residence} target="_blank" rel="noopener noreferrer" className={LINK}>nyidanmark.dk</a>, read {RESIDENCE_READ_ON}</> : <><a href={SRC.citizenship} target="_blank" rel="noopener noreferrer" className={LINK}>the ministry&apos;s application form</a> and <a href={SRC.years} target="_blank" rel="noopener noreferrer" className={LINK}>its page on residence</a>, read {CHECKED_ON}</>}.
            </p>
          </div>
        ) : null}
      </div>
    </section>
  );
}
