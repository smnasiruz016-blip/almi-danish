// RR-489 · write the tasks of the 2026 mocks and practice sets to DanishItem. CREATE ONLY, keyed by id.
//
//   npx tsx scripts/seed/rr489-apply.ts                                DRY RUN (default): reads only, prints counts
//   RR489_WRITE=yes npx tsx scripts/seed/rr489-apply.ts --confirm      WRITE: needs BOTH, after "merged"
//
// Nothing is ever updated or deleted. If an id already exists with other content, the run refuses.
// The app serves the mocks from the packs; these rows are what an attempt points at.
import { PrismaClient, type Prisma } from "@prisma/client";
import { packRows } from "../../src/lib/dk/pack-2026";

const canon = (v: unknown): string =>
  Array.isArray(v) ? `[${v.map(canon).join(",")}]`
  : v && typeof v === "object" ? `{${Object.keys(v).sort().filter((k) => (v as Record<string, unknown>)[k] !== undefined).map((k) => `${JSON.stringify(k)}:${canon((v as Record<string, unknown>)[k])}`).join(",")}}`
  : JSON.stringify(v ?? null);

const rows = packRows();
type Row = (typeof rows)[number];
const COLS = ["track", "exam", "skill", "taskType", "difficulty", "title", "prompt", "payload", "answer", "maxPoints", "active"] as const;
const grid = (xs: { exam: unknown; skill: unknown }[]) => JSON.stringify(xs.reduce<Record<string, number>>((a, x) => { const k = `${x.exam}/${x.skill}`; a[k] = (a[k] ?? 0) + 1; return a; }, {}));

async function main() {
  const confirm = process.argv.includes("--confirm"), flag = process.env.RR489_WRITE === "yes";
  if (confirm !== flag) { console.error("✗ a write needs BOTH --confirm and RR489_WRITE=yes; got only one. Nothing done."); process.exit(2); }
  const prisma = new PrismaClient();
  try {
    const select = { id: true, track: true, exam: true, skill: true, taskType: true, difficulty: true, title: true, prompt: true, payload: true, answer: true, maxPoints: true, active: true } as const;
    const load = async () => new Map(((await prisma.danishItem.findMany({ select })) as Record<string, unknown>[]).map((r) => [String(r.id), r]));
    let db = await load();
    const same = (m: Row) => COLS.every((c) => canon(m[c]) === canon(db.get(m.id)![c]));
    const create = rows.filter((m) => !db.has(m.id)), there = rows.filter((m) => db.has(m.id)), differs = there.filter((m) => !same(m));
    const prompts = new Set([...db.values()].filter((r) => !rows.some((m) => m.id === r.id)).map((r) => String(r.prompt).trim()));
    const near = create.filter((m) => m.prompt.split(" ").length > 8 && prompts.has(m.prompt.trim()));
    console.log(`=== RR-489 2026 mocks apply — ${confirm ? "WRITE" : "DRY RUN (nothing is written)"} ===`);
    console.log(`bundle: ${rows.length} rows  ${grid(rows)}`);
    console.log(`database before: ${db.size} DanishItem rows  ${grid([...db.values()] as { exam: unknown; skill: unknown }[])}`);
    console.log(`would create: ${create.length}`);
    console.log(`already present and identical: ${there.length - differs.length}`);
    console.log(`ids present with OTHER content (never written): ${differs.length} ${differs.map((d) => d.id).join(" ")}`);
    console.log(`same prompt as another live item: ${near.length} ${near.map((d) => d.id).join(" ")}`);
    if (differs.length) { console.error("✗ refusing: an id already exists with different content"); process.exitCode = 1; return; }
    if (!confirm) return;
    const res = await prisma.$transaction((tx) => tx.danishItem.createMany({ data: create.map((c) => ({ ...c, payload: c.payload as Prisma.InputJsonValue, answer: (c.answer ?? undefined) as Prisma.InputJsonValue | undefined })) as Prisma.DanishItemCreateManyInput[] }), { timeout: 300_000, maxWait: 60_000 });
    db = await load();
    const bad = rows.filter((m) => !db.has(m.id) || !same(m)).length;
    console.log(`\n✓ written: created ${res.count}. database after: ${db.size} rows. Read back: ${rows.length - bad} of ${rows.length} identical.`);
    if (bad) process.exitCode = 1;
  } finally {
    await prisma.$disconnect();
  }
}
main().catch((e) => { console.error(String(e?.message ?? e).replace(/postgres(ql)?:\/\/\S+/g, "<address hidden>")); process.exit(1); });
