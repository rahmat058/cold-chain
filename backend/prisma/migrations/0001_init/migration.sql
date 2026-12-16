-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "TruckStatus" AS ENUM ('AVAILABLE', 'IN_TRANSIT', 'OUT_OF_SERVICE', 'MAINTENANCE');

-- CreateEnum
CREATE TYPE "ShipmentStatus" AS ENUM ('DRAFT', 'BOOKED', 'DISRUPTED', 'COMPLETED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "BookingStatus" AS ENUM ('CONFIRMED', 'CANCELLED', 'DISRUPTED', 'COMPLETED');

-- CreateEnum
CREATE TYPE "AllocationStatus" AS ENUM ('ACTIVE', 'RELEASED', 'TRANSFERRED');

-- CreateEnum
CREATE TYPE "EmergencyType" AS ENUM ('COOLING_FAILURE', 'TEMPERATURE_BREACH');

-- CreateEnum
CREATE TYPE "Severity" AS ENUM ('LOW', 'MEDIUM', 'HIGH', 'CRITICAL');

-- CreateEnum
CREATE TYPE "EmergencyStatus" AS ENUM ('DETECTED', 'PLANNING', 'PENDING_APPROVAL', 'APPROVED', 'DISPATCHED', 'COMPLETED', 'REJECTED', 'CANCELLED', 'FAILED');

-- CreateEnum
CREATE TYPE "RescuePlanStatus" AS ENUM ('PENDING_APPROVAL', 'APPROVED', 'REJECTED', 'DISPATCHED', 'FAILED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "RescueAllocationStatus" AS ENUM ('PROPOSED', 'RESERVED', 'DISPATCHED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "IdempotencyStatus" AS ENUM ('PROCESSING', 'COMPLETED', 'FAILED');

-- CreateTable
CREATE TABLE "Truck" (
    "id" UUID NOT NULL,
    "truckNumber" TEXT NOT NULL,
    "status" "TruckStatus" NOT NULL DEFAULT 'AVAILABLE',
    "totalCapacity" INTEGER NOT NULL,
    "origin" TEXT,
    "destination" TEXT,
    "region" TEXT,
    "latitude" DECIMAL(9,6),
    "longitude" DECIMAL(9,6),
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "Truck_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TruckTemperatureZone" (
    "id" UUID NOT NULL,
    "truckId" UUID NOT NULL,
    "minTemp" DECIMAL(5,2) NOT NULL,
    "maxTemp" DECIMAL(5,2) NOT NULL,

    CONSTRAINT "TruckTemperatureZone_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Shipment" (
    "id" UUID NOT NULL,
    "reference" TEXT NOT NULL,
    "palletCount" INTEGER NOT NULL,
    "requiredMinTemp" DECIMAL(5,2) NOT NULL,
    "requiredMaxTemp" DECIMAL(5,2) NOT NULL,
    "origin" TEXT NOT NULL,
    "destination" TEXT NOT NULL,
    "urgency" "Severity" NOT NULL DEFAULT 'MEDIUM',
    "status" "ShipmentStatus" NOT NULL DEFAULT 'DRAFT',
    "deliveryBy" TIMESTAMPTZ(6),
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "Shipment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Booking" (
    "id" UUID NOT NULL,
    "shipmentId" UUID NOT NULL,
    "status" "BookingStatus" NOT NULL DEFAULT 'CONFIRMED',
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "Booking_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BookingAllocation" (
    "id" UUID NOT NULL,
    "bookingId" UUID NOT NULL,
    "truckId" UUID NOT NULL,
    "palletCount" INTEGER NOT NULL,
    "status" "AllocationStatus" NOT NULL DEFAULT 'ACTIVE',
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "releasedAt" TIMESTAMPTZ(6),

    CONSTRAINT "BookingAllocation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Emergency" (
    "id" UUID NOT NULL,
    "truckId" UUID NOT NULL,
    "type" "EmergencyType" NOT NULL,
    "severity" "Severity" NOT NULL,
    "status" "EmergencyStatus" NOT NULL DEFAULT 'DETECTED',
    "description" TEXT NOT NULL,
    "observedTemp" DECIMAL(5,2),
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "Emergency_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RescuePlan" (
    "id" UUID NOT NULL,
    "emergencyId" UUID NOT NULL,
    "status" "RescuePlanStatus" NOT NULL DEFAULT 'PENDING_APPROVAL',
    "version" INTEGER NOT NULL DEFAULT 1,
    "plannerVersion" TEXT NOT NULL DEFAULT 'heuristic-v1',
    "score" DECIMAL(6,2),
    "explanation" JSONB NOT NULL,
    "approvedBy" TEXT,
    "decisionReason" TEXT,
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "RescuePlan_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RescueAllocation" (
    "id" UUID NOT NULL,
    "rescuePlanId" UUID NOT NULL,
    "truckId" UUID NOT NULL,
    "shipmentId" UUID NOT NULL,
    "palletCount" INTEGER NOT NULL,
    "status" "RescueAllocationStatus" NOT NULL DEFAULT 'PROPOSED',
    "sourceAllocationId" UUID,
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "RescueAllocation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "IdempotencyRecord" (
    "id" UUID NOT NULL,
    "key" TEXT NOT NULL,
    "requestHash" TEXT NOT NULL,
    "status" "IdempotencyStatus" NOT NULL DEFAULT 'PROCESSING',
    "response" JSONB,
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "IdempotencyRecord_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AuditLog" (
    "id" UUID NOT NULL,
    "actor" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "entityType" TEXT NOT NULL,
    "entityId" TEXT NOT NULL,
    "metadata" JSONB,
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AuditLog_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Truck_truckNumber_key" ON "Truck"("truckNumber");

-- CreateIndex
CREATE INDEX "Truck_status_idx" ON "Truck"("status");

-- CreateIndex
CREATE INDEX "TruckTemperatureZone_truckId_idx" ON "TruckTemperatureZone"("truckId");

-- CreateIndex
CREATE UNIQUE INDEX "Shipment_reference_key" ON "Shipment"("reference");

-- CreateIndex
CREATE INDEX "Shipment_status_idx" ON "Shipment"("status");

-- CreateIndex
CREATE INDEX "Shipment_origin_destination_idx" ON "Shipment"("origin", "destination");

-- CreateIndex
CREATE INDEX "Booking_shipmentId_status_idx" ON "Booking"("shipmentId", "status");

-- CreateIndex
CREATE INDEX "BookingAllocation_truckId_status_idx" ON "BookingAllocation"("truckId", "status");

-- CreateIndex
CREATE INDEX "BookingAllocation_bookingId_idx" ON "BookingAllocation"("bookingId");

-- CreateIndex
CREATE INDEX "Emergency_truckId_status_idx" ON "Emergency"("truckId", "status");

-- CreateIndex
CREATE INDEX "Emergency_status_severity_idx" ON "Emergency"("status", "severity");

-- CreateIndex
CREATE INDEX "RescuePlan_emergencyId_status_idx" ON "RescuePlan"("emergencyId", "status");

-- CreateIndex
CREATE INDEX "RescueAllocation_truckId_status_idx" ON "RescueAllocation"("truckId", "status");

-- CreateIndex
CREATE INDEX "RescueAllocation_rescuePlanId_idx" ON "RescueAllocation"("rescuePlanId");

-- CreateIndex
CREATE INDEX "RescueAllocation_shipmentId_status_idx" ON "RescueAllocation"("shipmentId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "IdempotencyRecord_key_key" ON "IdempotencyRecord"("key");

-- CreateIndex
CREATE INDEX "IdempotencyRecord_createdAt_idx" ON "IdempotencyRecord"("createdAt");

-- CreateIndex
CREATE INDEX "AuditLog_entityType_entityId_createdAt_idx" ON "AuditLog"("entityType", "entityId", "createdAt");

-- CreateIndex
CREATE INDEX "AuditLog_createdAt_idx" ON "AuditLog"("createdAt");

-- AddForeignKey
ALTER TABLE "TruckTemperatureZone" ADD CONSTRAINT "TruckTemperatureZone_truckId_fkey" FOREIGN KEY ("truckId") REFERENCES "Truck"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Booking" ADD CONSTRAINT "Booking_shipmentId_fkey" FOREIGN KEY ("shipmentId") REFERENCES "Shipment"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BookingAllocation" ADD CONSTRAINT "BookingAllocation_bookingId_fkey" FOREIGN KEY ("bookingId") REFERENCES "Booking"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BookingAllocation" ADD CONSTRAINT "BookingAllocation_truckId_fkey" FOREIGN KEY ("truckId") REFERENCES "Truck"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Emergency" ADD CONSTRAINT "Emergency_truckId_fkey" FOREIGN KEY ("truckId") REFERENCES "Truck"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RescuePlan" ADD CONSTRAINT "RescuePlan_emergencyId_fkey" FOREIGN KEY ("emergencyId") REFERENCES "Emergency"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RescueAllocation" ADD CONSTRAINT "RescueAllocation_rescuePlanId_fkey" FOREIGN KEY ("rescuePlanId") REFERENCES "RescuePlan"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RescueAllocation" ADD CONSTRAINT "RescueAllocation_truckId_fkey" FOREIGN KEY ("truckId") REFERENCES "Truck"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RescueAllocation" ADD CONSTRAINT "RescueAllocation_shipmentId_fkey" FOREIGN KEY ("shipmentId") REFERENCES "Shipment"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RescueAllocation" ADD CONSTRAINT "RescueAllocation_sourceAllocationId_fkey" FOREIGN KEY ("sourceAllocationId") REFERENCES "BookingAllocation"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Domain CHECK constraints (database-schema.md section 6)
ALTER TABLE "Truck" ADD CONSTRAINT "Truck_totalCapacity_positive_check" CHECK ("totalCapacity" > 0);
ALTER TABLE "Truck" ADD CONSTRAINT "Truck_latitude_range_check" CHECK ("latitude" IS NULL OR ("latitude" >= -90 AND "latitude" <= 90));
ALTER TABLE "Truck" ADD CONSTRAINT "Truck_longitude_range_check" CHECK ("longitude" IS NULL OR ("longitude" >= -180 AND "longitude" <= 180));

ALTER TABLE "TruckTemperatureZone" ADD CONSTRAINT "TruckTemperatureZone_temp_range_check" CHECK ("minTemp" <= "maxTemp");
ALTER TABLE "Shipment" ADD CONSTRAINT "Shipment_palletCount_positive_check" CHECK ("palletCount" > 0);
ALTER TABLE "Shipment" ADD CONSTRAINT "Shipment_temp_range_check" CHECK ("requiredMinTemp" <= "requiredMaxTemp");
ALTER TABLE "BookingAllocation" ADD CONSTRAINT "BookingAllocation_palletCount_positive_check" CHECK ("palletCount" > 0);
ALTER TABLE "RescuePlan" ADD CONSTRAINT "RescuePlan_version_positive_check" CHECK ("version" > 0);
ALTER TABLE "RescueAllocation" ADD CONSTRAINT "RescueAllocation_palletCount_positive_check" CHECK ("palletCount" > 0);

-- One active booking lifecycle record per shipment (PRD FR-02 prototype policy)
CREATE UNIQUE INDEX "Booking_one_active_per_shipment_idx" ON "Booking"("shipmentId")
  WHERE "status" IN ('CONFIRMED', 'DISRUPTED');

-- Only one active approved/dispatched rescue plan per emergency
CREATE UNIQUE INDEX "RescuePlan_one_active_per_emergency_idx" ON "RescuePlan"("emergencyId")
  WHERE "status" IN ('APPROVED', 'DISPATCHED');

