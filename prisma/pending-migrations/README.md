# Pending migrations (RR-445)

`20261217060000_rr445_danish_tables` creates the Danish tables production is missing (7 enum types, `DanishItem`,
`DanishSession`, `DanishAttempt`, their indexes). It is **additive only**: no ALTER, DROP or RENAME, and the Icelandic
tables and `User` are untouched. A throwaway local Postgres proved it with the repo's real migrations (every
pre-existing table, column, constraint, index and enum type identical after it; an attempt written through
`gradeAttempt()` read back).

It needs `DanishExam`, which `prisma/migrations/20261217050000_rr445_user_target_exam_danish` creates (owner
GREEN for STOP 4, 17 Dec: `User.targetExam` moved from `IcelandicExam` to `DanishExam`). That one sorts first.

It waits here, NOT in `prisma/migrations`, on purpose: the build script runs `prisma migrate deploy`, preview builds
included, and the preview environment uses the same Neon store as production. A migration in `prisma/migrations` on a
branch is therefore applied to production by that branch's preview build.

To apply (owner): either run it once through the Vercel pipe

    prisma migrate status   # expect exactly this one migration pending
    # move the folder into prisma/migrations, then:
    prisma migrate deploy

or move the folder into `prisma/migrations` in a commit; the next build applies it.
