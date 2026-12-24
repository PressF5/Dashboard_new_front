import { apiFetch } from "@/lib/api/client";

export type DistanceLearningMetric = {
  key: string;
  parentKey: string | null;
  label: string;
  note?: string | null;
  value: number | string | null;
  order: number;
};

export type DistanceLearningSection = {
  code: string;
  title: string;
  metrics: DistanceLearningMetric[];
};

export type DistanceLearningStatisticsResponse = {
  date: string;
  fileName?: string;
  uploadedAt?: string;
  sections: DistanceLearningSection[];
  message?: string;
};

export type DistanceLearningUploadHistoryRow = {
  snapshotDate: string;
  fileName: string;
  uploadedAt: string;
  metricCount: number;
};

export function getDistanceLearningDates(signal?: AbortSignal, authorization?: string) {
  return apiFetch<{ date: string }[]>("/api/distance-learning/dates", {
    signal,
    headers: authorization ? { Authorization: authorization } : undefined,
  });
}

export function getDistanceLearningStatistics(date: string, signal?: AbortSignal, authorization?: string) {
  const params = new URLSearchParams({ date });
  return apiFetch<DistanceLearningStatisticsResponse>("/api/distance-learning/statistics?" + params.toString(), {
    signal,
    headers: authorization ? { Authorization: authorization } : undefined,
  });
}

export function getDistanceLearningAdminUploads(authorization: string, signal?: AbortSignal) {
  return apiFetch<DistanceLearningUploadHistoryRow[]>("/api/admin/distance-learning/uploads", {
    signal,
    headers: { Authorization: authorization },
  });
}
