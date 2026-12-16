export type PlannerStrategy = "BALANCED";

export interface ScoreBreakdown {
  distance: number;
  eta: number;
  capacityFit: number;
  routeCompatibility: number;
}

export interface RescueCandidate {
  truckId: string;
  truckNumber: string;
  eligible: boolean;
  proposedPallets: number;
  score: number;
  scoreBreakdown: ScoreBreakdown;
  reasons: string[];
}

export interface RescuePlanGenerationInput {
  strategy: PlannerStrategy;
}
