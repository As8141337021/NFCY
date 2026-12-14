BEGIN;

ALTER TABLE "Profile"
  ADD COLUMN "introVideoId" TEXT,
  ADD COLUMN "referralOffer" TEXT,
  ADD COLUMN "referralAudience" TEXT;

CREATE UNIQUE INDEX "Profile_introVideoId_key" ON "Profile"("introVideoId");

ALTER TABLE "Profile" ADD CONSTRAINT "Profile_introVideoId_fkey"
  FOREIGN KEY ("introVideoId") REFERENCES "MediaAsset"("id") ON DELETE SET NULL ON UPDATE CASCADE;

COMMIT;
