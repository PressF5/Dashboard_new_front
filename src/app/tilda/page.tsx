"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, ExternalLink, Eye, FileSpreadsheet, Globe2 } from "lucide-react";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { StatisticsDatePicker } from "@/components/dashboard/statistics-date-picker";
import { getTildaDates, getTildaStatistics } from "@/lib/api/tilda";

const TILDA_BASE_URL = (process.env.NEXT_PUBLIC_TILDA_BASE_URL ?? "").replace(/\/+$/, "");
function subjectHref(path: string) {
  if (/^https?:\/\//i.test(path)) return path;
  return TILDA_BASE_URL ? TILDA_BASE_URL + "/" + path.replace(/^\/+/, "") : null;
}

export default function TildaDashboardPage() {
  const [date, setDate] = useState("");
  const datesQuery = useQuery({ queryKey: ["tilda", "dates"], queryFn: ({ signal }) => getTildaDates(signal) });
  const dates = useMemo(() => (datesQuery.data ?? []).map((item) => item.date), [datesQuery.data]);
  useEffect(() => { if (dates.length && !dates.includes(date)) setDate(dates[0]); }, [dates, date]);
  const statisticsQuery = useQuery({
    queryKey: ["tilda", "statistics", date],
    queryFn: ({ signal }) => getTildaStatistics(date, signal),
    enabled: Boolean(date),
  });
  const statistics = statisticsQuery.data;
  const metrics = statistics?.metrics ?? [];
  const maxViews = Math.max(1, ...metrics.map((item) => item.views));

  return <div className="admin-shell tilda-dashboard-shell">
    <div className="tilda-topline"><Link className="back-link" href="/"><ArrowLeft size={17} /> К остальным дашбордам</Link><ThemeToggle /></div>
    <header className="admin-heading"><div className="admin-heading-info"><div className="admin-icon"><Globe2 size={25} /></div><div>
      <p className="eyebrow">АНАЛИТИКА · TILDA</p><h1>Консультпункт «УспешныйЕГЭ»</h1><p className="subtitle">Посещаемость страниц по предметам</p>
    </div></div></header>
    <section className="tilda-filter-panel">
      <StatisticsDatePicker label="Дата статистики" selectedDate={date} availableDates={dates} onChange={setDate} />
      {statistics?.fileName && <span className="tilda-file-name"><FileSpreadsheet size={15} /> {statistics.fileName}</span>}
    </section>
    {datesQuery.isPending ? <div className="empty-state">Загрузка дат статистики…</div>
    : datesQuery.isError ? <div className="notice">Не удалось загрузить даты статистики Тильды.</div>
    : dates.length === 0 ? <div className="empty-state"><FileSpreadsheet size={34} /><h2>Статистика пока не загружена</h2><p>Администратор Tilda может загрузить Excel-файл в административной панели.</p></div>
    : statisticsQuery.isPending ? <div className="empty-state">Загрузка статистики…</div>
    : statisticsQuery.isError ? <div className="notice">Не удалось загрузить статистику за выбранную дату.</div>
    : <>
      <section className="tilda-summary-grid">
        <article className="tilda-summary-card"><span>Всего просмотров</span><strong>{(statistics?.totalViews ?? 0).toLocaleString("ru-RU")}</strong><small><Eye size={14} /> За выбранную дату загрузки</small></article>
        <article className="tilda-summary-card"><span>Страниц в статистике</span><strong>{statistics?.subjectCount ?? metrics.length}</strong><small><FileSpreadsheet size={14} /> Предметов</small></article>
      </section>
      <section className="tilda-panel"><div className="tilda-section-heading"><div><h2>Просмотры по предметам</h2><p>Сравнение количества просмотров страниц</p></div></div>
        <div className="tilda-bars">{metrics.slice().sort((a,b) => b.views-a.views).map((item) => <div className="tilda-bar-row" key={item.subjectId}>
          <span>{item.name}</span><div className="tilda-bar-track"><div className="tilda-bar-fill" style={{ width: String((item.views / maxViews) * 100) + "%" }} /></div><strong>{item.views.toLocaleString("ru-RU")}</strong>
        </div>)}</div>
      </section>
      <section className="tilda-panel"><div className="tilda-section-heading"><div><h2>Подробная статистика</h2><p>Ссылки ведут на соответствующие страницы консультпункта</p></div></div>
        <div className="table-wrap tilda-table-wrap"><table className="tilda-table"><thead><tr><th>Предмет</th><th>Страница / ссылка</th><th className="numeric-cell">Просмотры</th></tr></thead><tbody>
          {metrics.map((item) => { const href = subjectHref(item.pageUrl); return <tr key={item.subjectId}><td>{item.name}</td><td>{href ? <a className="tilda-page-link" href={href} target="_blank" rel="noreferrer">{item.pageUrl}<ExternalLink size={13} /></a> : <span className="tilda-page-path" title="Задайте NEXT_PUBLIC_TILDA_BASE_URL для формирования полной ссылки">{item.pageUrl}</span>}</td><td className="numeric-cell">{item.views.toLocaleString("ru-RU")}</td></tr>; })}
        </tbody></table></div>
        {!TILDA_BASE_URL && metrics.some((item) => item.pageUrl.startsWith("/")) && <p className="tilda-config-note">Для открытия относительных ссылок задайте NEXT_PUBLIC_TILDA_BASE_URL — адрес сайта Тильды.</p>}
      </section>
      {statistics?.uploadedAt && <p className="tilda-uploaded-at">Файл загружен: {new Date(statistics.uploadedAt).toLocaleString("ru-RU")}</p>}
    </>}
  </div>;
}
