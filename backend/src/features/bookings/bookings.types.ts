export type Urgency = "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";

export interface ShipmentInput {
  reference: string;
  palletCount: number;
  requiredMinTemp: number;
  requiredMaxTemp: number;
  origin: string;
  destination: string;
  urgency?: Urgency;
  deliveryBy?: string;
}

export interface CreateBookingInput {
  shipment: ShipmentInput;
}

export interface BookingListFilters {
  status?: string;
  shipmentReference?: string;
  page: number;
  limit: number;
}
