import { prisma } from "../bootstrap/database.js";

const fleet = [
  {
    truckNumber: "TRUCK-001",
    totalCapacity: 10,
    status: "AVAILABLE" as const,
    origin: "Dhaka",
    destination: "Chattogram",
    temperatureZones: [{ minTemp: -25, maxTemp: -15 }],
  },
  {
    truckNumber: "TRUCK-002",
    totalCapacity: 8,
    status: "AVAILABLE" as const,
    origin: "Dhaka",
    destination: "Chattogram",
    temperatureZones: [{ minTemp: 2, maxTemp: 8 }],
  },
  {
    truckNumber: "TRUCK-003",
    totalCapacity: 12,
    status: "AVAILABLE" as const,
    origin: "Dhaka",
    destination: "Chattogram",
    temperatureZones: [{ minTemp: -25, maxTemp: -15 }],
  },
  {
    truckNumber: "TRUCK-004",
    totalCapacity: 10,
    status: "AVAILABLE" as const,
    origin: "Dhaka",
    destination: "Sylhet",
    temperatureZones: [{ minTemp: 2, maxTemp: 8 }],
  },
  {
    truckNumber: "TRUCK-005",
    totalCapacity: 8,
    status: "MAINTENANCE" as const,
    origin: "Dhaka",
    destination: "Khulna",
    temperatureZones: [{ minTemp: -22, maxTemp: -18 }],
  },
];

const shipments = [
  {
    reference: "SHIP-SEED-1001",
    palletCount: 8,
    requiredMinTemp: -22,
    requiredMaxTemp: -18,
    origin: "Dhaka",
    destination: "Chattogram",
    urgency: "HIGH" as const,
    status: "BOOKED" as const,
    deliveryBy: new Date("2026-12-26T12:00:00.000Z"),
  },
  {
    reference: "SHIP-SEED-1002",
    palletCount: 4,
    requiredMinTemp: 2,
    requiredMaxTemp: 8,
    origin: "Dhaka",
    destination: "Chattogram",
    urgency: "MEDIUM" as const,
    status: "BOOKED" as const,
  },
  {
    reference: "SHIP-SEED-1003",
    palletCount: 6,
    requiredMinTemp: -22,
    requiredMaxTemp: -18,
    origin: "Dhaka",
    destination: "Khulna",
    urgency: "HIGH" as const,
    status: "DRAFT" as const,
  },
];

const ensureConfirmedBooking = async (shipmentId: string, truckId: string, palletCount: number) => {
  const existing = await prisma.booking.findFirst({
    where: { shipmentId, status: "CONFIRMED" },
  });
  if (existing) return;
  await prisma.booking.create({
    data: {
      shipmentId,
      status: "CONFIRMED",
      allocations: { create: [{ truckId, palletCount }] },
    },
  });
};

const main = async () => {
  for (const truck of fleet) {
    await prisma.truck.upsert({
      where: { truckNumber: truck.truckNumber },
      update: {},
      create: {
        truckNumber: truck.truckNumber,
        totalCapacity: truck.totalCapacity,
        status: truck.status,
        origin: truck.origin,
        destination: truck.destination,
        temperatureZones: { create: truck.temperatureZones },
      },
    });
  }

  const seededShipments = new Map<string, { id: string }>();
  for (const shipment of shipments) {
    const record = await prisma.shipment.upsert({
      where: { reference: shipment.reference },
      update: {
        palletCount: shipment.palletCount,
        requiredMinTemp: shipment.requiredMinTemp,
        requiredMaxTemp: shipment.requiredMaxTemp,
        origin: shipment.origin,
        destination: shipment.destination,
        urgency: shipment.urgency,
        status: shipment.status,
        ...(shipment.deliveryBy ? { deliveryBy: shipment.deliveryBy } : {}),
      },
      create: shipment,
    });
    seededShipments.set(shipment.reference, record);
  }

  const truck1 = await prisma.truck.findUniqueOrThrow({ where: { truckNumber: "TRUCK-001" } });
  const truck2 = await prisma.truck.findUniqueOrThrow({ where: { truckNumber: "TRUCK-002" } });
  const ship1 = seededShipments.get("SHIP-SEED-1001");
  const ship2 = seededShipments.get("SHIP-SEED-1002");

  if (ship1) await ensureConfirmedBooking(ship1.id, truck1.id, 8);
  if (ship2) await ensureConfirmedBooking(ship2.id, truck2.id, 4);

  console.log("Seed complete: 5 trucks, 3 shipments, 2 active allocations.");
};

try {
  await main();
} finally {
  await prisma.$disconnect();
}
