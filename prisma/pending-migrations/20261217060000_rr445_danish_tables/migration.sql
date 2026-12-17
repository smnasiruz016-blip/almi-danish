-- RR-445 goal 1 · the Danish tables. This repo's 0_init was copied from almi-icelandic and created Icelandic* tables,
-- while the code writes DanishAttempt (and the mocks write DanishItem). Production had NO Danish table and NO Danish
-- enum type (read-only check, 17 Dec 2026), so every attempt write failed and was only logged.
--
-- ADDITIVE ONLY: 8 new enum types, 3 new tables, their indexes. Foreign keys are declared INSIDE each CREATE TABLE, so
-- this file has no ALTER, DROP or RENAME of anything, and never touches the Icelandic tables, their data, or "User"
-- (the new tables only reference "User"."id").

-- New enum types (none existed). "DanishExam" is NOT created here: the separate migration
-- 20261217050000_rr445_user_target_exam_danish (owner GREEN for STOP 4) creates it and moves "User"."targetExam" onto
-- it. That migration sorts first, so it is applied before this one.
CREATE TYPE "DanishTrack" AS ENUM ('CITIZENSHIP', 'PERMANENT_RESIDENCE', 'GETTING_STARTED', 'UNIVERSITY');
CREATE TYPE "DanishSkill" AS ENUM ('READING', 'LISTENING', 'WRITING', 'SPEAKING', 'KNOWLEDGE');
CREATE TYPE "DanishTaskType" AS ENUM ('MCQ_SINGLE', 'MATCHING', 'CLOZE', 'ORDERING', 'TRUE_FALSE', 'WRITING_PROMPT', 'SPEAKING_PROMPT');
CREATE TYPE "DanishDifficulty" AS ENUM ('FOUNDATION', 'CORE', 'STRETCH');
CREATE TYPE "DanishAttemptStatus" AS ENUM ('PENDING', 'SCORED', 'EVALUATED', 'FAILED');
CREATE TYPE "DanishSessionMode" AS ENUM ('PRACTICE', 'MOCK');
CREATE TYPE "DanishSessionStatus" AS ENUM ('IN_PROGRESS', 'COMPLETED', 'ABANDONED');

-- New tables.
CREATE TABLE "DanishItem" (
    "id" TEXT NOT NULL,
    "track" "DanishTrack" NOT NULL,
    "exam" "DanishExam" NOT NULL,
    "skill" "DanishSkill" NOT NULL,
    "taskType" "DanishTaskType" NOT NULL,
    "difficulty" "DanishDifficulty" NOT NULL DEFAULT 'CORE',
    "title" TEXT NOT NULL,
    "prompt" TEXT NOT NULL,
    "payload" JSONB NOT NULL,
    "answer" JSONB,
    "maxPoints" INTEGER NOT NULL DEFAULT 0,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DanishItem_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "DanishSession" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "track" "DanishTrack" NOT NULL,
    "exam" "DanishExam" NOT NULL,
    "mode" "DanishSessionMode" NOT NULL DEFAULT 'PRACTICE',
    "status" "DanishSessionStatus" NOT NULL DEFAULT 'IN_PROGRESS',
    "aggregate" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completedAt" TIMESTAMP(3),

    CONSTRAINT "DanishSession_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "DanishSession_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- itemId is a plain id with no foreign key (RR-399 A1: items are served from JSON bundles).
CREATE TABLE "DanishAttempt" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "itemId" TEXT NOT NULL,
    "sessionId" TEXT,
    "status" "DanishAttemptStatus" NOT NULL DEFAULT 'PENDING',
    "response" JSONB,
    "points" INTEGER,
    "maxPoints" INTEGER,
    "aiFeedback" JSONB,
    "readiness" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "submittedAt" TIMESTAMP(3),

    CONSTRAINT "DanishAttempt_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "DanishAttempt_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "DanishAttempt_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "DanishSession"("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- New indexes (on the new tables only).
CREATE INDEX "DanishItem_track_exam_skill_active_idx" ON "DanishItem"("track", "exam", "skill", "active");
CREATE INDEX "DanishItem_exam_skill_idx" ON "DanishItem"("exam", "skill");
CREATE INDEX "DanishAttempt_userId_createdAt_idx" ON "DanishAttempt"("userId", "createdAt");
CREATE INDEX "DanishAttempt_itemId_idx" ON "DanishAttempt"("itemId");
CREATE INDEX "DanishAttempt_sessionId_idx" ON "DanishAttempt"("sessionId");
CREATE INDEX "DanishSession_userId_createdAt_idx" ON "DanishSession"("userId", "createdAt");
