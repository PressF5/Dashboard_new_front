"use client";
import { type FormEvent, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, FileSpreadsheet, Save, UploadCloud } from "lucide-react";
import { useAdminAuth } from "@/components/admin/admin-auth-provider";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { apiFetch } from "@/lib/api/client";
import { getTildaAdminSubjects, saveTildaSubject, type TildaSubjectRow } from "@/lib/api/tilda";

function today() {
  const value = new Date();
  return [value.getFullYear(), String(value.getMonth()+1).padStart(2,"0"), String(value.getDate()).padStart(2,"0")].join("-");
}
export default function TildaAdminPage() {
  const { authorization, authorized, initializing, user } = useAdminAuth();
  const [snapshotDate,setSnapshotDate] = useState(today);
  const [file,setFile] = useState<File|null>(null);
  const [busy,setBusy] = useState(false);
  const [message,setMessage] = useState("");
  const [subjects,setSubjects] = useState<TildaSubjectRow[]>([]);
  const [subjectMessage,setSubjectMessage] = useState("");
  const [editingId,setEditingId] = useState<number|null>(null);
  const [name,setName] = useState("");
  const [pageUrl,setPageUrl] = useState("");
  const [displayOrder,setDisplayOrder] = useState("0");
  const [active,setActive] = useState(true);
  const isTildaAdmin = user?.roleCode === "TILDA_ADMIN";

  const loadSubjects = useCallback(async () => {
    if (!authorization || !isTildaAdmin) return;
    try { setSubjects(await getTildaAdminSubjects(authorization)); setSubjectMessage(""); }
    catch (error) { setSubjectMessage(error instanceof Error ? error.message : "Не удалось загрузить справочник."); }
  }, [authorization,isTildaAdmin]);
  useEffect(() => { void loadSubjects(); }, [loadSubjects]);

  async function upload(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    if (!authorization || !file || !snapshotDate) return;
    setBusy(true); setMessage("");
    try {
      const body = new FormData(); body.append("file",file); body.append("snapshotDate",snapshotDate);
      const result = await apiFetch<{snapshotDate:string;subjectCount:number;totalViews:number;message:string}>("/api/admin/tilda/import", {
        method:"POST", headers:{Authorization:authorization}, body,
      });
      setFile(null);
      form.reset();
      setMessage(result.message + " Дата: " + result.snapshotDate + "; предметов: " + result.subjectCount + "; просмотров: " + result.totalViews + ".");
    } catch (error) { setMessage(error instanceof Error ? error.message : "Не удалось загрузить файл."); }
    finally { setBusy(false); }
  }
  function startEdit(subject:TildaSubjectRow) {
    setEditingId(subject.id); setName(subject.name); setPageUrl(subject.pageUrl);
    setDisplayOrder(String(subject.displayOrder)); setActive(subject.active);
  }
  function resetForm() { setEditingId(null); setName(""); setPageUrl(""); setDisplayOrder("0"); setActive(true); }
  async function saveSubject(event:FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (!authorization) return;
    try {
      await saveTildaSubject({name,pageUrl,active,displayOrder:Number(displayOrder)||0},authorization,editingId ?? undefined);
      setSubjectMessage(editingId ? "Изменения предмета сохранены." : "Предмет добавлен в справочник.");
      resetForm(); await loadSubjects();
    } catch(error) { setSubjectMessage(error instanceof Error ? error.message : "Не удалось сохранить предмет."); }
  }

  if (initializing) return <main className="admin-shell">Проверка сессии администратора…</main>;
  if (!authorized || !isTildaAdmin) return <main className="admin-shell"><Link className="back-link" href="/admin"><ArrowLeft size={17}/> В административную панель</Link><section className="login-card"><h2>Нет доступа</h2><p>Для управления статистикой Тильды требуется роль TILDA_ADMIN.</p></section></main>;

  return <main className="admin-shell tilda-admin-shell">
    <div className="tilda-topline"><Link className="back-link" href="/admin"><ArrowLeft size={17}/> В административную панель</Link><ThemeToggle/></div>
    <header className="admin-heading"><div className="admin-heading-info"><div className="admin-icon"><FileSpreadsheet size={25}/></div><div><p className="eyebrow">УПРАВЛЕНИЕ ДАННЫМИ · TILDA</p><h1>Статистика «УспешныйЕГЭ»</h1><p className="subtitle">Администратор: {user?.username}</p></div></div></header>
    <form className="upload-card" onSubmit={upload}>
      <div className="upload-intro"><UploadCloud size={24}/><div><h2>Загрузка статистики</h2><p>Excel должен содержать столбцы «название предмета», «страница/ссылка», «просмотры».</p></div></div>
      <label>Дата статистики<input type="date" value={snapshotDate} onChange={(event)=>setSnapshotDate(event.target.value)} required/></label>
      <label className="file-picker"><input type="file" accept=".xlsx,.xls" onChange={(event)=>setFile(event.target.files?.[0]??null)}/><FileSpreadsheet size={22}/><span>{file?.name??"Выберите Excel-файл Тильды"}</span></label>
      <button className="primary-button" type="submit" disabled={busy||!file||!snapshotDate}>{busy?"Обработка…":"Загрузить статистику"}</button>
      {message&&<div className="form-message">{message}</div>}
    </form>
    <section className="history-card tilda-dictionary-card">
      <div className="section-title"><div><h2>Справочник предметов</h2><p>Названия и ссылки хранятся отдельно от снимков статистики.</p></div></div>
      <form className="tilda-subject-form" onSubmit={saveSubject}>
        <label>Название предмета<input value={name} onChange={(event)=>setName(event.target.value)} required/></label>
        <label>Ссылка на страницу<input value={pageUrl} onChange={(event)=>setPageUrl(event.target.value)} placeholder="/russian или https://…" required/></label>
        <label>Порядок<input type="number" min="0" value={displayOrder} onChange={(event)=>setDisplayOrder(event.target.value)}/></label>
        <label className="tilda-active-toggle"><input type="checkbox" checked={active} onChange={(event)=>setActive(event.target.checked)}/> Активен</label>
        <div className="tilda-subject-actions"><button className="primary-button" type="submit"><Save size={16}/> {editingId?"Сохранить":"Добавить предмет"}</button>{editingId&&<button className="secondary-button" type="button" onClick={resetForm}>Отмена</button>}</div>
      </form>
      {subjectMessage&&<p className="form-message">{subjectMessage}</p>}
      <div className="table-wrap"><table className="tilda-table"><thead><tr><th>Предмет</th><th>Ссылка</th><th>Порядок</th><th>Статус</th><th></th></tr></thead><tbody>
        {subjects.map(subject=><tr key={subject.id}><td>{subject.name}</td><td>{subject.pageUrl}</td><td>{subject.displayOrder}</td><td><span className={subject.active?"status success":"status failed"}><CheckCircle2 size={14}/>{subject.active?"Активен":"Отключён"}</span></td><td><button className="secondary-button" type="button" onClick={()=>startEdit(subject)}>Изменить</button></td></tr>)}
        {!subjects.length&&<tr><td colSpan={5} className="table-empty">Справочник пуст.</td></tr>}
      </tbody></table></div>
    </section>
  </main>;
}
