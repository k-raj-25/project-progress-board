-- CreateEnum
CREATE TYPE "public"."Stage" AS ENUM ('BACKLOG', 'READY', 'BUILDING', 'IN_REVIEW', 'DONE');

-- CreateTable
CREATE TABLE "public"."Project" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "repoFullName" TEXT,
    "routineId" TEXT,
    "routineToken" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Project_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."Card" (
    "number" SERIAL NOT NULL,
    "id" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "acceptance" TEXT NOT NULL DEFAULT '',
    "stage" "public"."Stage" NOT NULL DEFAULT 'BACKLOG',
    "position" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "sessionUrl" TEXT,
    "prUrl" TEXT,
    "buildStartedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Card_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."Activity" (
    "id" TEXT NOT NULL,
    "cardId" TEXT NOT NULL,
    "actor" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Activity_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."UsageReport" (
    "id" TEXT NOT NULL DEFAULT 'latest',
    "fiveHourPct" DOUBLE PRECISION,
    "fiveHourResetsAt" TIMESTAMP(3),
    "sevenDayPct" DOUBLE PRECISION,
    "sevenDayResetsAt" TIMESTAMP(3),
    "reportedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "UsageReport_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Project_slug_key" ON "public"."Project"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "Card_number_key" ON "public"."Card"("number");

-- CreateIndex
CREATE INDEX "Card_projectId_stage_position_idx" ON "public"."Card"("projectId", "stage", "position");

-- CreateIndex
CREATE INDEX "Activity_cardId_createdAt_idx" ON "public"."Activity"("cardId", "createdAt");

-- AddForeignKey
ALTER TABLE "public"."Card" ADD CONSTRAINT "Card_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "public"."Project"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."Activity" ADD CONSTRAINT "Activity_cardId_fkey" FOREIGN KEY ("cardId") REFERENCES "public"."Card"("id") ON DELETE CASCADE ON UPDATE CASCADE;
