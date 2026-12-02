-- CreateEnum
CREATE TYPE "public"."Stage" AS ENUM ('BACKLOG', 'READY', 'BUILDING', 'IN_REVIEW', 'DONE');

-- CreateTable
CREATE TABLE "public"."User" (
    "id" TEXT NOT NULL,
    "githubId" TEXT NOT NULL,
    "login" TEXT NOT NULL,
    "name" TEXT,
    "image" TEXT,
    "mcpTokenHash" TEXT NOT NULL,
    "mcpTokenEnc" TEXT NOT NULL,
    "usageTokenHash" TEXT NOT NULL,
    "usageTokenEnc" TEXT NOT NULL,
    "webhookSecretEnc" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."Project" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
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
    "userId" TEXT NOT NULL,
    "fiveHourPct" DOUBLE PRECISION,
    "fiveHourResetsAt" TIMESTAMP(3),
    "sevenDayPct" DOUBLE PRECISION,
    "sevenDayResetsAt" TIMESTAMP(3),
    "reportedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "UsageReport_pkey" PRIMARY KEY ("userId")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_githubId_key" ON "public"."User"("githubId");

-- CreateIndex
CREATE UNIQUE INDEX "User_mcpTokenHash_key" ON "public"."User"("mcpTokenHash");

-- CreateIndex
CREATE UNIQUE INDEX "User_usageTokenHash_key" ON "public"."User"("usageTokenHash");

-- CreateIndex
CREATE UNIQUE INDEX "Project_userId_slug_key" ON "public"."Project"("userId", "slug");

-- CreateIndex
CREATE UNIQUE INDEX "Card_number_key" ON "public"."Card"("number");

-- CreateIndex
CREATE INDEX "Card_projectId_stage_position_idx" ON "public"."Card"("projectId", "stage", "position");

-- CreateIndex
CREATE INDEX "Activity_cardId_createdAt_idx" ON "public"."Activity"("cardId", "createdAt");

-- AddForeignKey
ALTER TABLE "public"."Project" ADD CONSTRAINT "Project_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."Card" ADD CONSTRAINT "Card_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "public"."Project"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."Activity" ADD CONSTRAINT "Activity_cardId_fkey" FOREIGN KEY ("cardId") REFERENCES "public"."Card"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."UsageReport" ADD CONSTRAINT "UsageReport_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
