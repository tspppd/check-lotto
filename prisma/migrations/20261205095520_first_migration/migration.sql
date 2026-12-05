-- CreateEnum
CREATE TYPE "PrizeType" AS ENUM ('FIRST', 'NEAR1', 'SECOND', 'THIRD', 'FOURTH', 'FIFTH', 'FRONT3', 'LAST3', 'LAST2');

-- CreateTable
CREATE TABLE "Draw" (
    "id" TEXT NOT NULL,
    "drawDate" DATE NOT NULL,
    "pdfUrl" TEXT,
    "youtubeUrl" TEXT,
    "raw" JSONB NOT NULL,
    "fetchedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Draw_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PrizeNumber" (
    "id" TEXT NOT NULL,
    "drawId" TEXT NOT NULL,
    "type" "PrizeType" NOT NULL,
    "number" TEXT NOT NULL,
    "amount" INTEGER NOT NULL,

    CONSTRAINT "PrizeNumber_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PushSubscription" (
    "id" TEXT NOT NULL,
    "endpoint" TEXT NOT NULL,
    "keys" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PushSubscription_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Draw_drawDate_key" ON "Draw"("drawDate");

-- CreateIndex
CREATE INDEX "PrizeNumber_number_idx" ON "PrizeNumber"("number");

-- CreateIndex
CREATE UNIQUE INDEX "PrizeNumber_drawId_type_number_key" ON "PrizeNumber"("drawId", "type", "number");

-- CreateIndex
CREATE UNIQUE INDEX "PushSubscription_endpoint_key" ON "PushSubscription"("endpoint");

-- AddForeignKey
ALTER TABLE "PrizeNumber" ADD CONSTRAINT "PrizeNumber_drawId_fkey" FOREIGN KEY ("drawId") REFERENCES "Draw"("id") ON DELETE CASCADE ON UPDATE CASCADE;
