import { notImplemented } from "../../shared/error.js";
import type {
  CreateTruckInput,
  TruckListFilters,
  UpdateTruckInput,
} from "./trucks.types.js";

export const listTrucks = async (_filters: TruckListFilters): Promise<unknown> => {
  throw notImplemented("Truck listing");
};

export const getTruck = async (_truckId: string): Promise<unknown> => {
  throw notImplemented("Truck details");
};

export const createTruck = async (_input: CreateTruckInput): Promise<unknown> => {
  throw notImplemented("Truck creation");
};

export const updateTruck = async (
  _truckId: string,
  _input: UpdateTruckInput,
): Promise<unknown> => {
  throw notImplemented("Truck update");
};
