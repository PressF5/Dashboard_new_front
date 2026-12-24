"use client";

import { type FormEvent, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, FileSpreadsheet, UploadCloud, XCircle } from "lucide-react";
import { useAdminAuth } from "@/components/admin/admin-auth-provider";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { apiFetch } from "@/lib/api/client";
import { getTildaAdminImportHistory } from "@/lib/api/tilda";

function today() {
  const value = new Date();
  return [value.getFullYear(), String(value.getMonth() + 1).padStart(2, "0"), String(value.getDate()).padStart(2, "0")].join("-");
}

type ImportResult = {
  snapshotDate: string;
  fileName: string;
  subjectCount: number;
  totalViews: number;
  message: string;
};

export default function TildaAdminPage() {
  const { authorization, authorized, initializing, user } = useAdminAuth();
  const [snapshotDate, setSnapshotDate] = useState(today);
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<ImportResult | null>(null);
  const [error, setError] = useState("");
  const isTildaAdmin = user?.roleCode === "TILDA_ADMIN";
  const queryClient = useQueryClient();
  const uploadsQuery = useQuery({
    queryKey: ["tilda-admin-uploads", user?.id],
    queryFn: ({ signal }) => getTildaAdminImportHistory(authorization!, signal),
    enabled: Boolean(authorization && isTildaAdmin),
  });

  async function upload(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    if (!authorization || !file || !snapshotDate) return;

    setBusy(true);
    setResult(null);
    setError("");

    try {
      const body = new FormData();
      body.append("file", file);
      body.append("snapshotDate", snapshotDate);
      const response = await apiFetch<ImportResult>("/api/admin/tilda/import", {
        method: "POST",
        headers: { Authorization: authorization },
        body,
      });
      setResult(response);
      await queryClient.invalidateQueries({ queryKey: ["tilda-admin-uploads", user?.id] });
      setFile(null);
      form.reset();
    } catch (cause) {
      await queryClient.invalidateQueries({ queryKey: ["tilda-admin-uploads", user?.id] });
      setError(cause instanceof Error ? cause.message : "Не удалось загрузить файл.");
    } finally {
      setBusy(false);
    }
  }

  if (initializing) return <main className="admin-shell">Проверка сессии администратора…</main>;
  if (!authorized || user?.roleCode !== "TILDA_ADMIN") {
    return <main className="admin-shell"><Link className="back-link" href="/admin"><ArrowLeft size={17}/> В административную панель</Link><section className="login-card"><h2>Нет доступа</h2><p>Для загрузки статистики требуется роль TILDA_ADMIN.</p></section></main>;
  }

  return (
    <main className="admin-shell tilda-admin-shell">
      <div className="tilda-topline"><Link className="back-link" href="/admin"><ArrowLeft size={17}/> В административную панель</Link><ThemeToggle/></div>
      <header className="admin-heading">
        <div className="admin-heading-info">
          <div className="admin-icon"><FileSpreadsheet size={25}/></div>
          <div><p className="eyebrow">УПРАВЛЕНИЕ ДАННЫМИ</p><h1>Загрузка статистики «УспешныйЕГЭ»</h1><p className="subtitle">Администратор: {user.username}. Загруженные вами данные отделены от загрузок других администраторов.</p></div>
        </div>
      </header>
      <form className="upload-card" onSubmit={upload}>
        <div className="upload-intro"><UploadCloud size={24}/><div><h2>Импорт Excel-файла</h2><p>Данные предметов и ссылок будут автоматически добавлены или обновлены по содержимому файла.</p></div></div>
        <label>Дата статистики<input type="date" value={snapshotDate} onChange={(event) => setSnapshotDate(event.target.value)} required/></label>
        <label className="file-picker" onDragOver={(event) => event.preventDefault()} onDrop={(event) => { event.preventDefault(); const droppedFile = event.dataTransfer.files?.[0]; if (droppedFile && /\.(xlsx|xls)$/i.test(droppedFile.name)) setFile(droppedFile); }}><input type="file" accept=".xlsx,.xls" onChange={(event) => setFile(event.target.files?.[0] ?? null)}/><FileSpreadsheet size={22}/><span>{file?.name ?? "Нажмите, чтобы выбрать Excel-файл, или перетащите его сюда"}</span></label>
        <button className="primary-button" type="submit" disabled={busy || !file || !snapshotDate}>{busy ? "Обработка…" : "Загрузить статистику"}</button>
        {result && <div className="import-result success"><CheckCircle2 size={18}/><div><strong>Импорт завершён</strong><p>Файл: {result.fileName}</p><p>Дата: {result.snapshotDate} · Предметов: {result.subjectCount} · Просмотров: {result.totalViews.toLocaleString("ru-RU")}</p></div></div>}
        {error && <div className="import-result failed"><XCircle size={18}/><div><strong>Импорт не выполнен</strong><p>{error}</p></div></div>}
      </form>
      <section className="history-card">
        <div className="section-title"><div><h2>История ваших загрузок</h2><p>Отображаются успешные и неудачные попытки загрузки этой учётной записи.</p></div></div>
        {uploadsQuery.isPending ? <div className="empty-state">Загрузка истории…</div>
          : uploadsQuery.isError ? <div className="notice">Не удалось загрузить историю загрузок.</div>
          : uploadsQuery.data?.length ? <div className="table-wrap"><table><thead><tr><th>Загружено</th><th>Дата статистики</th><th>Файл</th><th>Статус</th></tr></thead><tbody>
            {uploadsQuery.data.map((item) => <tr key={item.id}>
              <td>{new Date(item.uploaded_at).toLocaleString("ru-RU")}</td>
              <td>{new Date(item.snapshot_date + "T12:00:00").toLocaleDateString("ru-RU")}</td>
              <td>{item.original_filename || "—"}</td>
              <td>
                <span className={item.status === "SUCCESS" ? "status success" : "status failed"}>
                  {item.status === "SUCCESS" ? <CheckCircle2 size={14}/> : <XCircle size={14}/>}
                  {item.status === "SUCCESS" ? "Импорт завершён" : "Импорт не выполнен"}
                </span>
                {item.status !== "SUCCESS" && item.message && <p className="status-detail">{item.message}</p>}
              </td>
            </tr>)}
          </tbody></table></div>
          : <div className="empty-state">Попыток импорта пока нет.</div>}
      </section>
    </main>
  );
}
