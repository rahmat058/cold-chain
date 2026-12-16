import { z } from "zod";

export type TruckStatus = "AVAILABLE" | "IN_TRANSIT" | "OUT_OF_SERVICE" | "MAINTENANCE";

export interface TemperatureZoneInput {
  minTemp: number;
  maxTemp: number;
}

export interface CreateTruckInput {
  truckNumber: string;
  totalCapacity: number;
  status?: TruckStatus;
  origin?: string;
  destination?: string;
  latitude?: number;
  longitude?: number;
  temperatureZones: TemperatureZoneInput[];
}

export interface UpdateTruckInput {
  truckNumber?: string;
  totalCapacity?: number;
  status?: TruckStatus;
  origin?: string;
  destination?: string;
  latitude?: number;
  longitude?: number;
  temperatureZones?: TemperatureZoneInput[];
}

export interface TruckListFilters {
  status?: TruckStatus;
  search?: string;
  page: number;
  limit: number;
}
