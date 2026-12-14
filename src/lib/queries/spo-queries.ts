import { useQuery } from "@tanstack/react-query";

import {
  getSpoOrganizations,
  getSpoStatistics,
  type SpoStatisticsParams,
} from "@/lib/api/spo";

export const spoKeys = {
  all: ["spo"] as const,

  organizations: (date: string) =>
    [...spoKeys.all, "organizations", date] as const,

  statistics: (params: SpoStatisticsParams) =>
    [
      ...spoKeys.all,
      "statistics",
      params.date,
      params.organizationId ?? null,
    ] as const,
};

export function useSpoOrganizations(date: string) {
  return useQuery({
    queryKey: spoKeys.organizations(date),
    queryFn: ({ signal }) => getSpoOrganizations(date, signal),
    enabled: date.length > 0,
  });
}

export function useSpoStatistics(params: SpoStatisticsParams | null) {
  return useQuery({
    queryKey: params
      ? spoKeys.statistics(params)
      : [...spoKeys.all, "statistics", "disabled"],

    queryFn: ({ signal }) => {
      if (!params) {
        throw new Error("Не заданы параметры статистики СПО");
      }

      return getSpoStatistics(params, signal);
    },

    enabled: params !== null && params.date.length > 0,
  });
}
