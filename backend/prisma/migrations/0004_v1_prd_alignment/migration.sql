-- Extend disruption types and idempotency scopes for PRD v1 alignment.
ALTER TYPE "EmergencyType" ADD VALUE 'BREAKDOWN';
ALTER TYPE "EmergencyType" ADD VALUE 'DELAY';
ALTER TYPE "IdempotencyScope" ADD VALUE 'TELEMETRY';

-- CreateTable
CREATE TABLE "Hub" (
    "id" UUID NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "region" TEXT,
    "latitude" DECIMAL(9,6) NOT NULL,
    "longitude" DECIMAL(9,6) NOT NULL,
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "Hub_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Hub_code_key" ON "Hub"("code");

-- Domain CHECK constraints for Hub coordinates.
ALTER TABLE "Hub" ADD CONSTRAINT "Hub_latitude_range_check" CHECK ("latitude" >= -90 AND "latitude" <= 90);
ALTER TABLE "Hub" ADD CONSTRAINT "Hub_longitude_range_check" CHECK ("longitude" >= -180 AND "longitude" <= 180);

-- Add optimistic version and optional hub links to Truck.
ALTER TABLE "Truck"
  ADD COLUMN "version" INTEGER NOT NULL DEFAULT 1,
  ADD COLUMN "originHubId" UUID,
  ADD COLUMN "destinationHubId" UUID;

ALTER TABLE "Truck" ADD CONSTRAINT "Truck_version_positive_check" CHECK ("version" > 0);

CREATE INDEX "Truck_originHubId_idx" ON "Truck"("originHubId");
CREATE INDEX "Truck_destinationHubId_idx" ON "Truck"("destinationHubId");

ALTER TABLE "Truck"
  ADD CONSTRAINT "Truck_originHubId_fkey" FOREIGN KEY ("originHubId") REFERENCES "Hub"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "Truck"
  ADD CONSTRAINT "Truck_destinationHubId_fkey" FOREIGN KEY ("destinationHubId") REFERENCES "Hub"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Add optional hub links to Shipment.
ALTER TABLE "Shipment"
  ADD COLUMN "originHubId" UUID,
  ADD COLUMN "destinationHubId" UUID;

CREATE INDEX "Shipment_originHubId_idx" ON "Shipment"("originHubId");
CREATE INDEX "Shipment_destinationHubId_idx" ON "Shipment"("destinationHubId");

ALTER TABLE "Shipment"
  ADD CONSTRAINT "Shipment_originHubId_fkey" FOREIGN KEY ("originHubId") REFERENCES "Hub"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "Shipment"
  ADD CONSTRAINT "Shipment_destinationHubId_fkey" FOREIGN KEY ("destinationHubId") REFERENCES "Hub"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Rename RescuePlan optimistic counter in place to preserve existing data.
ALTER TABLE "RescuePlan" RENAME COLUMN "version" TO "revision";
ALTER TABLE "RescuePlan" DROP CONSTRAINT "RescuePlan_version_positive_check";
ALTER TABLE "RescuePlan" ADD CONSTRAINT "RescuePlan_revision_positive_check" CHECK ("revision" > 0);

-- CreateTable
CREATE TABLE "TelemetryReading" (
    "id" UUID NOT NULL,
    "truckId" UUID NOT NULL,
    "observedTemp" DECIMAL(5,2) NOT NULL,
    "recordedAt" TIMESTAMPTZ(6) NOT NULL,
    "source" TEXT NOT NULL DEFAULT 'manual',
    "breach" BOOLEAN NOT NULL DEFAULT false,
    "emergencyId" UUID,
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TelemetryReading_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "TelemetryReading_truckId_recordedAt_idx" ON "TelemetryReading"("truckId", "recordedAt");
CREATE INDEX "TelemetryReading_emergencyId_idx" ON "TelemetryReading"("emergencyId");

-- AddForeignKey
ALTER TABLE "TelemetryReading" ADD CONSTRAINT "TelemetryReading_truckId_fkey" FOREIGN KEY ("truckId") REFERENCES "Truck"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "TelemetryReading" ADD CONSTRAINT "TelemetryReading_emergencyId_fkey" FOREIGN KEY ("emergencyId") REFERENCES "Emergency"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Extend durable idempotency records with stored status code and expiry.
ALTER TABLE "IdempotencyRecord"
  ADD COLUMN "statusCode" INTEGER,
  ADD COLUMN "expiresAt" TIMESTAMPTZ(6);

-- Backfill existing rows: completed create requests returned 201 and records expire 24h after creation.
UPDATE "IdempotencyRecord"
SET "statusCode" = 201
WHERE "status" = 'COMPLETED' AND "statusCode" IS NULL;

UPDATE "IdempotencyRecord"
SET "expiresAt" = "createdAt" + INTERVAL '24 hours'
WHERE "expiresAt" IS NULL;
