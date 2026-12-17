-- RR-445 STOP 4 (owner GREEN, 17 Dec 2026): "User"."targetExam" was created as "IcelandicExam" by 0_init (copied from
-- almi-icelandic), while the schema and the account page (account/page.tsx) store a DanishExam. Production rejects
-- every Danish value written to it.
--
-- The owner's condition: every "User"."targetExam" in production is NULL. Proved read-only on 17 Dec 2026 inside a
-- READ ONLY transaction: 0 values that are not NULL. The guard below proves it again at apply time and stops the
-- migration, before any change, if one value is not NULL.
--
-- "DanishExam" did not exist in production (it was only in the parked tables migration), so it is created here, with
-- the same labels as prisma/schema.prisma. Nothing else changes: no other column, table or type, no DROP or RENAME.

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM "User" WHERE "targetExam" IS NOT NULL) THEN
    RAISE EXCEPTION 'RR-445: "User"."targetExam" has a value that is not NULL; the owner GREEN covers only an all-NULL column. Nothing was changed.';
  END IF;
END $$;

CREATE TYPE "DanishExam" AS ENUM ('PD1', 'PD2', 'PD3', 'STUDIEPROVEN', 'INDFODSRETSPROVEN', 'MEDBORGERSKABSPROVEN');

ALTER TABLE "User" ALTER COLUMN "targetExam" TYPE "DanishExam" USING ("targetExam"::text::"DanishExam");
