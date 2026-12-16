import { notImplemented } from "../../shared/error.js";
import type { CreateEmergencyInput, EmergencyListFilters } from "./emergencies.types.js";

export const createEmergency = async (_input: CreateEmergencyInput): Promise<unknown> => {
  throw notImplemented("Emergency creation");
};

export const listEmergencies = async (_filters: EmergencyListFilters): Promise<unknown> => {
  throw notImplemented("Emergency listing");
};

export const getEmergency = async (_emergencyId: string): Promise<unknown> => {
  throw notImplemented("Emergency details");
};
