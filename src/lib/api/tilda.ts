import { apiFetch } from "@/lib/api/client";

export type TildaMetric = { subjectId: number; name: string; pageUrl: string; views: number };
export type TildaStatisticsResponse = { date: string; uploadedAt?: string; fileName?: string; totalViews: number; subjectCount: number; metrics: TildaMetric[]; message?: string };

function authHeaders(authorization?: string) {
  return authorization ? { Authorization: authorization } : undefined;
}

export function getTildaDates(signal?: AbortSignal, authorization?: string) {
  return apiFetch<{ date: string }[]>("/api/tilda/dates", { signal, headers: authHeaders(authorization) });
}

export function getTildaStatistics(date: string, signal?: AbortSignal, authorization?: string) {
  const params = new URLSearchParams({ date });
  return apiFetch<TildaStatisticsResponse>("/api/tilda/statistics?" + params.toString(), { signal, headers: authHeaders(authorization) });
}

export type TildaUploadHistoryRow = {
  snapshotDate: string;
  fileName: string;
  uploadedAt: string;
  subjectCount: number;
  totalViews: number;
};

export function getTildaAdminUploads(authorization: string, signal?: AbortSignal) {
  return apiFetch<TildaUploadHistoryRow[]>("/api/admin/tilda/uploads", {
    signal,
    headers: { Authorization: authorization },
  });
}

export type AdminImportHistoryRow = {
  id: number;
  uploaded_at: string;
  snapshot_date: string;
  original_filename: string | null;
  status: "SUCCESS" | "FAILED" | "PROCESSING";
  message: string | null;
  import_type: "TILDA";
};

export function getTildaAdminImportHistory(authorization: string, signal?: AbortSignal) {
  return apiFetch<AdminImportHistoryRow[]>("/api/admin/imports", {
    signal,
    headers: { Authorization: authorization },
  });
}
