import { apiClient } from "./client";

/** Mirrors com.stackrivet.app.dashboard.DashboardOverviewResponse.RecentGeneration. */
export interface RecentGeneration {
  id: string;
  module: string | null;
  className: string | null;
  status: string;
  author: string | null;
  updatedAt: string | null;
}

/** Mirrors com.stackrivet.app.dashboard.DashboardOverviewResponse. */
export interface DashboardOverview {
  users: number;
  generatedModules: number;
  assets: number;
  tasks: number;
  recentGenerations: RecentGeneration[];
}

/** Real, tenant-scoped counts + recent code-generation activity for the first screen. */
export function getDashboardOverview(): Promise<DashboardOverview> {
  return apiClient.get<unknown, DashboardOverview>("/dashboard/overview");
}
