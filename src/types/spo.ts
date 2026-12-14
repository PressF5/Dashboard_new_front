import type { Metric } from "@/types/dashboard";

export type SpoOrganizationOption = {
  id: number;
  name: string;
  total: boolean;
};

export type SpoOrganizationsResponse = SpoOrganizationOption[];

export type SpoStatisticsResponse = {
  date: string;
  scope: "spo" | "empty" | string;
  title?: string;
  organizationId?: number;
  total?: boolean;
  metrics: Metric[];
  message?: string;
};