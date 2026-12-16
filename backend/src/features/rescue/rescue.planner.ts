import { notImplemented } from "../../shared/error.js";
import type { RescueCandidate, RescuePlanGenerationInput } from "./rescue.types.js";

export const PLANNER_VERSION = "heuristic-v1";

export const PLANNER_WEIGHTS = {
  distance: 40,
  eta: 30,
  capacityFit: 20,
  routeCompatibility: 10,
} as const;

export const buildRescueCandidates = async (
  _emergencyId: string,
  _input: RescuePlanGenerationInput,
): Promise<RescueCandidate[]> => {
  throw notImplemented("Deterministic rescue planner");
};
