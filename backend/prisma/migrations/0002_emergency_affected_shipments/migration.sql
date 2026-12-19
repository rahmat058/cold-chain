-- Add the affected-cargo snapshot persisted when an emergency is created.
ALTER TABLE "Emergency"
  ADD COLUMN "affectedShipments" JSONB NOT NULL DEFAULT '[]';

-- Backfill existing emergencies from active bookings on the emergency truck.
UPDATE "Emergency" AS e
SET "affectedShipments" = COALESCE(
  (
    SELECT jsonb_agg(
      jsonb_build_object(
        'shipmentId', grouped."shipmentId",
        'shipmentReference', grouped."shipmentReference",
        'affectedPallets', grouped."affectedPallets",
        'requiredMinTemp', grouped."requiredMinTemp",
        'requiredMaxTemp', grouped."requiredMaxTemp"
      )
      ORDER BY grouped."shipmentReference" COLLATE "C" ASC
    )
    FROM (
      SELECT
        s."id" AS "shipmentId",
        s."reference" AS "shipmentReference",
        SUM(a."palletCount")::integer AS "affectedPallets",
        s."requiredMinTemp" AS "requiredMinTemp",
        s."requiredMaxTemp" AS "requiredMaxTemp"
      FROM "BookingAllocation" a
      JOIN "Booking" b ON b."id" = a."bookingId"
      JOIN "Shipment" s ON s."id" = b."shipmentId"
      WHERE a."truckId" = e."truckId"
        AND a."status" = 'ACTIVE'
        AND b."status" IN ('CONFIRMED', 'DISRUPTED')
      GROUP BY s."id", s."reference", s."requiredMinTemp", s."requiredMaxTemp"
    ) AS grouped
  ),
  '[]'::jsonb
);
