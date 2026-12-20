// RR-489 · a list of 2026 mocks (used on /mock, on an exam's practice page).
import Link from "next/link";
import { sectionMinutes, type PackMockClient } from "@/lib/dk/pack-shared";

export function PackMockList({ mocks }: { mocks: PackMockClient[] }) {
  return (
    <div className="mt-4 grid gap-3 sm:grid-cols-2">
      {mocks.map((m) => (
        <Link key={m.slug} href={`/mock/full/${m.slug}`} className="block rounded-2xl border border-almi-bg-peach bg-almi-paper p-4 transition hover:border-almi-coral">
          <p className="font-semibold text-almi-ink">{m.title}</p>
          <p className="mt-1 text-sm text-almi-text">
            {m.sections.length > 1 ? `${m.sections.length} timed parts` : "One timed part"} · {sectionMinutes(m)} minutes
          </p>
        </Link>
      ))}
    </div>
  );
}
