-- Scope idempotency keys per operation so booking keys and emergency keys cannot collide.
CREATE TYPE "IdempotencyScope" AS ENUM ('BOOKING', 'EMERGENCY');

ALTER TABLE "IdempotencyRecord"
  ADD COLUMN "scope" "IdempotencyScope" NOT NULL DEFAULT 'BOOKING';

DROP INDEX "IdempotencyRecord_key_key";

CREATE UNIQUE INDEX "IdempotencyRecord_scope_key_key" ON "IdempotencyRecord"("scope", "key");
