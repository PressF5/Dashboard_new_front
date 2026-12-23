import { apiFetch } from "@/lib/api/client";

export type TildaSubjectRow = { id: number; name: string; pageUrl: string; active: boolean; displayOrder: number };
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

export function getTildaAdminSubjects(authorization: string, signal?: AbortSignal) {
  return apiFetch<TildaSubjectRow[]>("/api/admin/tilda/subjects", { signal, headers: { Authorization: authorization } });
}

export function saveTildaSubject(subject: Omit<TildaSubjectRow, "id">, authorization: string, id?: number) {
  return apiFetch<TildaSubjectRow>(id ? "/api/admin/tilda/subjects/" + id : "/api/admin/tilda/subjects", {
    method: id ? "PUT" : "POST",
    headers: { Authorization: authorization, "Content-Type": "application/json" },
    body: JSON.stringify(subject),
  });
}
