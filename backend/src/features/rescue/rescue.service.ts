import { notImplemented } from "../../shared/error.js";
import type { RescuePlanGenerationInput } from "./rescue.types.js";

export const generatePlan = async (
  _emergencyId: string,
  _input: RescuePlanGenerationInput,
): Promise<unknown> => {
  throw notImplemented("Rescue plan generation");
};

export const listPlans = async (_emergencyId: string): Promise<unknown> => {
  throw notImplemented("Rescue plan history");
};

export const getPlan = async (_rescuePlanId: string): Promise<unknown> => {
  throw notImplemented("Rescue plan details");
};

export const approvePlan = async (
  _rescuePlanId: string,
  _input: { expectedVersion: number; dispatcher: string },
): Promise<unknown> => {
  throw notImplemented("Rescue plan approval");
};

export const rejectPlan = async (
  _rescuePlanId: string,
  _input: { expectedVersion: number; dispatcher: string; reason: string },
): Promise<unknown> => {
  throw notImplemented("Rescue plan rejection");
};
