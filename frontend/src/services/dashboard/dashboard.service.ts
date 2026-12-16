import { http } from "@/services/http";
import type { DashboardOverview } from "./dashboard.types";

export function getOverview(): Promise<DashboardOverview> {
  return http.get<DashboardOverview>("/dashboard/overview");
}
