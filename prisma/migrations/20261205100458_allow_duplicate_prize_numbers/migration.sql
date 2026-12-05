-- DropIndex
DROP INDEX "PrizeNumber_drawId_type_number_key";

-- CreateIndex
CREATE INDEX "PrizeNumber_drawId_type_idx" ON "PrizeNumber"("drawId", "type");
