import { apiFetch } from "@/lib/api/client";

import type {
  SpoOrganizationsResponse,
  SpoStatisticsResponse,
} from "@/types/spo";

export type SpoStatisticsParams = {
  date: string;
  organizationId?: number | null;
};

export function getSpoOrganizations(
  date: string,
  signal?: AbortSignal,
) {
  const params = new URLSearchParams({ date });

  return apiFetch<SpoOrganizationsResponse>(
    `/api/spo/organizations?${params.toString()}`,
    { signal },
  );
}

export function getSpoStatistics(
  params: SpoStatisticsParams,
  signal?: AbortSignal,
) {
  const searchParams = new URLSearchParams({
    date: params.date,
  });

  if (params.organizationId != null) {
    searchParams.set("organizationId", String(params.organizationId));
  }

  return apiFetch<SpoStatisticsResponse>(
    `/api/spo/statistics?${searchParams.toString()}`,
    { signal },
  );
}