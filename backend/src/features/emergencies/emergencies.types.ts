export type EmergencyType = "COOLING_FAILURE" | "TEMPERATURE_BREACH";
export type Severity = "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
export type EmergencyStatus =
  | "DETECTED"
  | "PLANNING"
  | "PENDING_APPROVAL"
  | "APPROVED"
  | "DISPATCHED"
  | "COMPLETED"
  | "REJECTED"
  | "CANCELLED"
  | "FAILED";

export interface CreateEmergencyInput {
  truckId: string;
  type: EmergencyType;
  severity: Severity;
  description: string;
  observedTemp?: number;
}

export interface EmergencyListFilters {
  status?: EmergencyStatus;
  severity?: Severity;
  type?: EmergencyType;
  page: number;
  limit: number;
}
