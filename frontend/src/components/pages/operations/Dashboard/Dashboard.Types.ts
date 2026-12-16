import type { DashboardOverview } from "@/services/dashboard";

export interface DashboardMetric {
  key: keyof DashboardOverview;
  label: string;
  unit: string;
}
