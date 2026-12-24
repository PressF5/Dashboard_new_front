"use client";

import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";

import Image from "next/image";

import { motion } from "motion/react";

import {
  useDashboardDates,
  useMsuOptions,
  useOrganizationOptions,
  usePublicationDates,
} from "@/lib/queries/dictionary-queries";

import { useDashboardStatistics } from "@/lib/queries/dashboard-queries";
import {
  usePublicationMsuOptions,
  usePublicationStatistics,
} from "@/lib/queries/publication-queries";

import type { Metric } from "@/types/dashboard";
import type { PublicationRow } from "@/types/publication";

import { useAdminAuth } from "@/components/admin/admin-auth-provider";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { StatisticsDatePicker } from "@/components/dashboard/statistics-date-picker";
import {
  Activity,
  BarChart3,
  BookOpenCheck,
  Building2,
  ChevronDown,
  ChevronRight,
  FileSpreadsheet,
  GraduationCap,
  Globe2,
  School,
  Users,
  Monitor,
} from "lucide-react";

import {
  useSpoOrganizations,
  useSpoStatistics,
} from "@/lib/queries/spo-queries";
import type { SpoOrganizationOption } from "@/types/spo";
import { getTildaDates, getTildaStatistics } from "@/lib/api/tilda";
import { getDistanceLearningDates, getDistanceLearningStatistics } from "@/lib/api/distance-learning";
import { ExternalLink, Eye } from "lucide-react";

import {
  SnilsOverview,
  isSnilsMetricVisualized,
} from "@/components/dashboard/snils-overview";

function showValue(m: Metric) {
  if (!m.hasData || m.value === null || m.value === undefined || m.value === "")
    return "Нет данных";
  if (typeof m.value === "number")
    return (
      m.value.toLocaleString("ru-RU", { maximumFractionDigits: 1 }) +
      (m.unit === "%" ? "%" : "")
    );
  return String(m.value);
}
function color(value: number) {
  if (value < 50) return "#dc4848";
  if (value < 80) return "#e69a36";
  if (value < 100) return "#a3a832";
  return "#2a9d69";
}
function PercentageRing({ value }: { value: number }) {
  const percent = Math.max(0, Math.min(100, value));
  const ringColor = color(value);

  return (
    <div className="percentage-ring">
      <svg
        className="percentage-ring-svg"
        viewBox="0 0 120 120"
        aria-label={`Выполнение: ${value}%`}
        role="img"
      >
        <circle className="percentage-ring-track" cx="60" cy="60" r="48" />

        <motion.circle
          className="percentage-ring-progress"
          cx="60"
          cy="60"
          r="48"
          stroke={ringColor}
          initial={{ pathLength: 0 }}
          animate={{ pathLength: percent / 100 }}
          transition={{
            duration: 1.2,
            ease: [0.22, 1, 0.36, 1],
          }}
        />
      </svg>

      <div className="percentage-ring-center">
        <strong>
          {value.toLocaleString("ru-RU", {
            maximumFractionDigits: 1,
          })}
          %
        </strong>
        <span>выполнено</span>
      </div>
    </div>
  );
}
export default function DashboardPage() {
  const [tab, setTab] = useState<"school" | "spo" | "publications" | "tilda" | "distance-learning">("school");
  const [tildaDate, setTildaDate] = useState("");
  const [distanceLearningDate, setDistanceLearningDate] = useState("");

  const [spoOrganizationId, setSpoOrganizationId] = useState("");

  const [date, setDate] = useState("");
  const [msuId, setMsuId] = useState("");
  const [orgId, setOrgId] = useState("");

  const [publicationDate, setPublicationDate] = useState("");
  const [publicationMsuId, setPublicationMsuId] = useState("");

  const [opened, setOpened] = useState<string[]>([]);

  const { authorized, authorization, user } = useAdminAuth();
  const tildaAuthorization = authorized ? authorization ?? undefined : undefined;
  const tildaDatesQuery = useQuery({ queryKey: ["tilda", "dates", user?.id ?? "public"], queryFn: ({ signal }) => getTildaDates(signal, tildaAuthorization), enabled: tab === "tilda" });
  const tildaDates = useMemo(() => (tildaDatesQuery.data ?? []).map((item) => item.date), [tildaDatesQuery.data]);
  useEffect(() => { if (tildaDates.length && !tildaDates.includes(tildaDate)) setTildaDate(tildaDates[0]); }, [tildaDates, tildaDate]);
  const tildaStatisticsQuery = useQuery({ queryKey: ["tilda", "statistics", tildaDate, user?.id ?? "public"], queryFn: ({ signal }) => getTildaStatistics(tildaDate, signal, tildaAuthorization), enabled: tab === "tilda" && Boolean(tildaDate) });
  const tildaStatistics = tildaStatisticsQuery.data;
  const tildaMetrics = tildaStatistics?.metrics ?? [];
  const tildaMaxViews = Math.max(1, ...tildaMetrics.map((item) => item.views));
  const distanceLearningDatesQuery = useQuery({ queryKey: ["distance-learning", "dates", user?.id ?? "public"], queryFn: ({ signal }) => getDistanceLearningDates(signal, tildaAuthorization), enabled: tab === "distance-learning" });
  const distanceLearningDates = useMemo(() => (distanceLearningDatesQuery.data ?? []).map((item) => item.date), [distanceLearningDatesQuery.data]);
  useEffect(() => { if (distanceLearningDates.length && !distanceLearningDates.includes(distanceLearningDate)) setDistanceLearningDate(distanceLearningDates[0]); }, [distanceLearningDates, distanceLearningDate]);
  const distanceLearningStatisticsQuery = useQuery({ queryKey: ["distance-learning", "statistics", distanceLearningDate, user?.id ?? "public"], queryFn: ({ signal }) => getDistanceLearningStatistics(distanceLearningDate, signal, tildaAuthorization), enabled: tab === "distance-learning" && Boolean(distanceLearningDate) });
  const distanceLearningSections = distanceLearningStatisticsQuery.data?.sections ?? [];
  const formatDistanceLearningValue = (value: number | string | null) => value === null || value === undefined || value === "" ? "Нет данных" : Math.round(Number(value)).toLocaleString("ru-RU");

  // Справочники основной статистики.
  const {
    data: datesData = [],
    isPending: datesLoading,
    isError: datesError,
  } = useDashboardDates();

  const {
    data: msu = [],
    isPending: msuLoading,
    isError: msuError,
  } = useMsuOptions();

  const {
    data: orgs = [],
    isPending: orgsLoading,
    isError: orgsError,
  } = useOrganizationOptions(msuId ? Number(msuId) : null);

  // Справочники публикаций.
  const {
    data: publicationDatesData = [],
    isPending: publicationDatesLoading,
    isError: publicationDatesError,
  } = usePublicationDates();

  const {
    data: publicationMsu = [],
    isPending: publicationMsuLoading,
    isError: publicationMsuError,
  } = usePublicationMsuOptions();

  const {
    data: spoOrganizations = [],
    isPending: spoOrganizationsLoading,
    isError: spoOrganizationsError,
  } = useSpoOrganizations(date);

  const {
    data: spoStats = null,
    isPending: spoStatsLoading,
    isError: spoStatsError,
    error: spoStatsErrorData,
  } = useSpoStatistics(
    tab === "spo" && date
      ? {
          date,
          organizationId: spoOrganizationId ? Number(spoOrganizationId) : null,
        }
      : null,
  );

  // Инициализация выбранных дат после получения справочников.
  const dates = useMemo(() => datesData.map((item) => item.date), [datesData]);

  const publicationDates = useMemo(
    () => publicationDatesData.map((item) => item.date),
    [publicationDatesData],
  );

  useEffect(() => {
    if (dates.length > 0 && !dates.includes(date)) {
      setDate(dates[0]);
    }
  }, [dates, date]);

  useEffect(() => {
    if (
      publicationDates.length > 0 &&
      !publicationDates.includes(publicationDate)
    ) {
      setPublicationDate(publicationDates[0]);
    }
  }, [publicationDates, publicationDate]);

  useEffect(() => {
    if (publicationMsu.length === 0) {
      setPublicationMsuId("");
      return;
    }

    const selectedExists = publicationMsu.some(
      (item) => String(item.id) === publicationMsuId,
    );

    if (publicationMsuId && !selectedExists) {
      setPublicationMsuId("");
    }
  }, [publicationMsu, publicationMsuId]);

  useEffect(() => {
    if (spoOrganizations.length === 0) {
      setSpoOrganizationId("");
      return;
    }

    const selectedExists = spoOrganizations.some(
      (item) => String(item.id) === spoOrganizationId,
    );

    if (!selectedExists) {
      const total = spoOrganizations.find((item) => item.total);
      setSpoOrganizationId(total ? String(total.id) : "");
    }
  }, [spoOrganizations, spoOrganizationId]);

  // Основная статистика.
  const {
    data: stats = null,
    isPending: statsLoading,
    isError: statsError,
    error: statsErrorData,
  } = useDashboardStatistics(
    date
      ? {
          date,
          msuId: msuId ? Number(msuId) : null,
          organizationId: orgId ? Number(orgId) : null,
        }
      : null,
  );

  // Статистика публикаций.
  const {
    data: publicationData,
    isPending: publicationsLoading,
    isError: publicationsError,
  } = usePublicationStatistics(
    tab === "publications" && publicationDate
      ? {
          date: publicationDate,
          msuId: publicationMsuId ? Number(publicationMsuId) : null,
        }
      : null,
  );

  const publicationRows: PublicationRow[] = publicationData?.metrics ?? [];

  const loading =
    ((tab === "school" || tab === "spo") && datesLoading) ||
    (tab === "school" &&
      (msuLoading || (!!msuId && orgsLoading) || (!!date && statsLoading))) ||
    (tab === "spo" && !!date && (spoOrganizationsLoading || spoStatsLoading));

  const error =
    tab === "school" && (datesError || msuError)
      ? "Не удалось загрузить справочники. Проверьте, что backend запущен."
      : tab === "school" && statsError
        ? statsErrorData instanceof Error
          ? statsErrorData.message
          : "Не удалось загрузить показатели."
        : "";

  const categories = useMemo(() => {
    const groups = new Map<string, { label: string; metrics: Metric[] }>();

    const getGroup = (metric: Metric) => {
      const source =
        `${metric.categoryKey} ${metric.categoryLabel}`.toLowerCase();

      if (source.includes("снилс")) {
        return { key: "snils", label: "СНИЛС" };
      }

      if (source.includes("журнал")) {
        return { key: "journal", label: "Заполнение журнала" };
      }

      if (source.includes("питан")) {
        return { key: "food", label: "Питание" };
      }

      return {
        key: metric.categoryKey,
        label: metric.categoryLabel,
      };
    };

    (stats?.metrics ?? []).forEach((metric) => {
      const group = getGroup(metric);

      if (!groups.has(group.key)) {
        groups.set(group.key, {
          label: group.label,
          metrics: [],
        });
      }

      groups.get(group.key)!.metrics.push(metric);
    });

    const order = ["snils", "journal", "food"];

    return Array.from(groups.entries())
      .map(([key, value]) => ({ key, ...value }))
      .sort((a, b) => {
        const aIndex = order.indexOf(a.key);
        const bIndex = order.indexOf(b.key);

        if (aIndex === -1 && bIndex === -1) {
          return a.label.localeCompare(b.label, "ru");
        }

        if (aIndex === -1) return 1;
        if (bIndex === -1) return -1;

        return aIndex - bIndex;
      });
  }, [stats]);

  const spoCategories = useMemo(() => {
    const groups = new Map<string, { label: string; metrics: Metric[] }>();

    (spoStats?.metrics ?? []).forEach((metric) => {
      if (!groups.has(metric.categoryKey)) {
        groups.set(metric.categoryKey, {
          label: metric.categoryLabel,
          metrics: [],
        });
      }

      groups.get(metric.categoryKey)!.metrics.push(metric);
    });

    return Array.from(groups.entries()).map(([key, value]) => ({
      key,
      ...value,
    }));
  }, [spoStats]);

  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark">
            <Image
              src="/logo.png"
              alt="Логотип"
              width={75}
              height={75}
              priority
              className="shrink-0 object-contain"
            />
          </div>
          <div>
            <strong>Статистика</strong>
            <span>Мониторинг показателей</span>
          </div>
        </div>
        <div className="nav-label">Дашборды</div>
        <button
          className={"nav-item " + (tab === "school" ? "active" : "")}
          onClick={() => setTab("school")}
        >
          <BarChart3 size={18} />
          <span>НавигаТОР «Моя школа»</span>
        </button>
        <button
          className={"nav-item " + (tab === "spo" ? "active" : "")}
          style={{ marginTop: 8 }}
          onClick={() => setTab("spo")}
        >
          <GraduationCap size={18} />
          <span>СПО</span>
        </button>
        <button
          className={"nav-item " + (tab === "publications" ? "active" : "")}
          style={{ marginTop: 8 }}
          onClick={() => setTab("publications")}
        >
          <Activity size={18} />
          <span>Публикации</span>
        </button>
        <button className={"nav-item " + (tab === "tilda" ? "active" : "")} style={{ marginTop: 8 }} onClick={() => setTab("tilda")}>
          <Globe2 size={18} />
          <span>УспешныйЕГЭ</span>
        </button>
        <button className={"nav-item " + (tab === "distance-learning" ? "active" : "")} style={{ marginTop: 8 }} onClick={() => setTab("distance-learning")}>
          <Monitor size={18} />
          <span>Дистанционное обучение</span>
        </button>
        <div className="sidebar-note">
          <Activity size={17} />
          <div>
            <strong>Сводная статистика</strong>
            <p>Данные обновляются после загрузки очередного отчёта.</p>
          </div>
        </div>
        {authorized && (
          <a className="admin-link" href="/admin">
            <span>Панель администратора</span>
            <ChevronRight size={16} />
          </a>
        )}
      </aside>
      <main className="main">
        <header className="page-heading">
          <div>
            <p className="eyebrow">
              АНАЛИТИКА · ЦИФРОВАЯ ОБРАЗОВАТЕЛЬНАЯ СРЕДА
            </p>
            <h1>
              {tab === "school" ? "НавигаТОР «Моя школа»" : tab === "spo" ? "СПО" : tab === "publications" ? "Публикации" : tab === "distance-learning" ? "Дистанционное обучение" : "Консультпункт «УспешныйЕГЭ»"}
            </h1>

            <p className="subtitle">
              {tab === "school" ? "Показатели образовательных организаций в разрезе МСУ" : tab === "spo" ? "Показатели профессиональных образовательных организаций" : tab === "publications" ? "Показатели публикационной активности образовательных организаций" : tab === "distance-learning" ? "Организационный и методический контуры" : "Посещаемость страниц по предметам"}
            </p>
          </div>
          <div className="heading-actions">
            <div className="date-badge">
              <span className="live-dot" />
              <div>
                <small>Последняя загрузка</small>
                <strong>
                  {(tab === "publications" ? publicationDate : tab === "tilda" ? tildaDate : tab === "distance-learning" ? distanceLearningDate : date)
                    ? new Date(
                        (tab === "publications" ? publicationDate : tab === "tilda" ? tildaDate : tab === "distance-learning" ? distanceLearningDate : date) +
                          "T12:00:00",
                      ).toLocaleDateString("ru-RU")
                    : "Нет данных"}
                </strong>
              </div>
            </div>

            <ThemeToggle />
          </div>
        </header>
        {tab !== "tilda" && tab !== "distance-learning" ? <section className="filters">
          <StatisticsDatePicker
            label="Дата статистики"
            selectedDate={tab === "publications" ? publicationDate : date}
            availableDates={tab === "publications" ? publicationDates : dates}
            onChange={tab === "publications" ? setPublicationDate : setDate}
          />
          {tab !== "spo" && (
            <label>
              <span>Муниципальное образование (МСУ)</span>
              <select
                value={tab === "school" ? msuId : publicationMsuId}
                onChange={(e) =>
                  tab === "school"
                    ? (setMsuId(e.target.value), setOrgId(""))
                    : setPublicationMsuId(e.target.value)
                }
              >
                <option value="">Все МСУ</option>
                {(tab === "school" ? msu : publicationMsu).map((x) => (
                  <option key={x.id} value={x.id}>
                    {x.name}
                  </option>
                ))}
              </select>
            </label>
          )}
          {tab === "school" && (
            <label>
              <span>Образовательная организация (ОО)</span>
              <select
                value={orgId}
                onChange={(e) => setOrgId(e.target.value)}
                disabled={!msuId || orgsLoading}
              >
                <option value="">Общая статистика МСУ</option>
                {orgs.map((x) => (
                  <option key={x.id} value={x.id}>
                    {x.name}
                  </option>
                ))}
              </select>
            </label>
          )}
          {tab === "spo" && (
            <label>
              <span>Профессиональная образовательная организация</span>
              <select
                value={spoOrganizationId}
                onChange={(e) => setSpoOrganizationId(e.target.value)}
                disabled={
                  spoOrganizationsLoading || spoOrganizations.length === 0
                }
              >
                {spoOrganizations.map((organization: SpoOrganizationOption) => (
                  <option key={organization.id} value={organization.id}>
                    {organization.name}
                  </option>
                ))}
              </select>
            </label>
          )}
        </section> : tab === "tilda" ? <section className="filters"><StatisticsDatePicker label="Дата статистики" selectedDate={tildaDate} availableDates={tildaDates} onChange={setTildaDate} /></section> : null}
        {tab === "distance-learning" && <section className="filters"><StatisticsDatePicker label="Дата статистики" selectedDate={distanceLearningDate} availableDates={distanceLearningDates} onChange={setDistanceLearningDate} /></section>}
        {tab === "school" && orgsError && (
          <div className="notice">
            Не удалось загрузить список образовательных организаций.
          </div>
        )}
        {tab === "spo" && spoOrganizationsError && (
          <div className="notice">
            Не удалось загрузить список организаций СПО.
          </div>
        )}

        {tab === "spo" && spoStatsError && (
          <div className="notice">
            {spoStatsErrorData instanceof Error
              ? spoStatsErrorData.message
              : "Не удалось загрузить статистику СПО."}
          </div>
        )}
        {tab === "distance-learning" && (
          distanceLearningDatesQuery.isPending ? <div className="empty-state">Загрузка дат статистики…</div>
          : distanceLearningDatesQuery.isError ? <div className="notice">Не удалось загрузить даты статистики.</div>
          : distanceLearningDates.length === 0 ? <div className="empty-state"><Monitor size={34}/><h2>Статистика пока не загружена</h2><p>После загрузки Excel-файла данные появятся в этом разделе.</p></div>
          : distanceLearningStatisticsQuery.isPending ? <div className="empty-state">Загрузка статистики…</div>
          : distanceLearningStatisticsQuery.isError ? <div className="notice">Не удалось загрузить статистику за выбранную дату.</div>
          : distanceLearningSections.length === 0 ? <div className="empty-state">Нет показателей за выбранную дату.</div>
          : <section className="metrics-section">
              {distanceLearningSections.map((section, sectionIndex) => {
                const roots = section.metrics.filter((metric) => !metric.parentKey);
                return <section className="category" key={section.code}>
                  <button className="category-toggle" onClick={() => setOpened((old) => old.includes("distance-" + section.code) ? old.filter((key) => key !== "distance-" + section.code) : [...old, "distance-" + section.code])}>
                    <span className="category-number">{String(sectionIndex + 1).padStart(2, "0")}</span>
                    <span className="category-name"><strong>{section.title}</strong><small>{section.metrics.filter((metric) => !(metric.value === null && section.metrics.some((child) => child.parentKey === metric.key))).length} показателей</small></span>
                    <span className="category-count">
                      {section.metrics.filter((metric) => !(metric.value === null && section.metrics.some((child) => child.parentKey === metric.key)) && metric.value !== null && metric.value !== undefined && metric.value !== "").length}/
                      {section.metrics.filter((metric) => !(metric.value === null && section.metrics.some((child) => child.parentKey === metric.key))).length}
                    </span>
                    {opened.includes("distance-" + section.code) ? <ChevronDown size={19}/> : <ChevronRight size={19}/>}
                  </button>
                  {opened.includes("distance-" + section.code) && <div className="distance-learning-metrics">
                    {roots.map((metric) => {
                      const children = section.metrics.filter((item) => item.parentKey === metric.key);
                      return children.length ? <article className="metric-card distance-learning-group" key={metric.key}>
                        <div className="metric-top"><span>{metric.label}</span></div>
                        {metric.note && <p className="distance-learning-note">{metric.note}</p>}
                        {metric.value !== null && <strong className="metric-value">{formatDistanceLearningValue(metric.value)}</strong>}
                        <div className="distance-learning-children">{children.map((child) => <div className="distance-learning-child" key={child.key}><span>{child.label}{child.note && <small className="distance-learning-note">{child.note}</small>}</span><strong>{formatDistanceLearningValue(child.value)}</strong></div>)}</div>
                      </article> : <article className="metric-card" key={metric.key}>
                        <div className="metric-top"><span>{metric.label}</span></div>
                        {metric.note && <p className="distance-learning-note">{metric.note}</p>}
                        <div className="metric-card-content"><strong className={metric.value === null ? "metric-value no-data" : "metric-value"}>{formatDistanceLearningValue(metric.value)}</strong></div>
                      </article>;
                    })}
                  </div>}
                </section>;
              })}
            </section>
        )}
        {tab === "tilda" && (
          tildaDatesQuery.isPending ? <div className="empty-state">Загрузка дат статистики…</div>
          : tildaDatesQuery.isError ? <div className="notice">Не удалось загрузить даты статистики.</div>
          : tildaDates.length === 0 ? <div className="empty-state"><Globe2 size={34}/><h2>Статистика пока не загружена</h2><p>После загрузки Excel-файла данные появятся в этом разделе.</p></div>
          : tildaStatisticsQuery.isPending ? <div className="empty-state">Загрузка статистики…</div>
          : tildaStatisticsQuery.isError ? <div className="notice">Не удалось загрузить статистику за выбранную дату.</div>
          : <>
            <section className="summary-row">
              <div className="summary-card"><div className="summary-icon blue"><Eye size={19}/></div><span>Всего просмотров</span><strong>{(tildaStatistics?.totalViews ?? 0).toLocaleString("ru-RU")}</strong><small>За выбранную дату загрузки</small></div>
              <div className="summary-card"><div className="summary-icon violet"><FileSpreadsheet size={19}/></div><span>Страниц в статистике</span><strong>{tildaStatistics?.subjectCount ?? tildaMetrics.length}</strong><small>Предметов</small></div>
            </section>
            <section className="metrics-section"><div className="section-title"><div><h2>Просмотры по предметам</h2><p>Сравнение количества просмотров страниц</p></div></div>
              <div className="tilda-bars">{tildaMetrics.slice().sort((a,b)=>b.views-a.views).map((item)=><div className="tilda-bar-row" key={item.subjectId}><span>{item.name}</span><div className="tilda-bar-track"><div className="tilda-bar-fill" style={{width: String((item.views/tildaMaxViews)*100)+"%"}}/></div><strong>{item.views.toLocaleString("ru-RU")}</strong></div>)}</div>
            </section>
            <section className="metrics-section"><div className="section-title"><div><h2>Подробная статистика</h2><p>Ссылки на страницы консультпункта</p></div></div>
              <div className="table-wrap"><table><thead><tr><th>Предмет</th><th>Страница / ссылка</th><th>Просмотры</th></tr></thead><tbody>
                {tildaMetrics.map((item)=><tr key={item.subjectId}><td>{item.name}</td><td><a className="tilda-page-link" href={item.pageUrl.startsWith("http") ? item.pageUrl : (process.env.NEXT_PUBLIC_TILDA_BASE_URL ?? "").replace(/\/+$/, "") + "/" + item.pageUrl.replace(/^\/+/, "")} target="_blank" rel="noreferrer">{item.pageUrl}<ExternalLink size={13}/></a></td><td>{item.views.toLocaleString("ru-RU")}</td></tr>)}
              </tbody></table></div>
            </section>
            {tildaStatistics?.uploadedAt && <p className="tilda-uploaded-at">Файл загружен: {new Date(tildaStatistics.uploadedAt).toLocaleString("ru-RU")}</p>}
          </>
        )}
        {tab === "publications" && (
          <>
            {publicationDatesLoading ||
            publicationMsuLoading ||
            publicationsLoading ? (
              <div className="empty-state">Загрузка статистики публикаций…</div>
            ) : publicationsError ||
              publicationDatesError ||
              publicationMsuError ? (
              <div className="notice">
                Не удалось загрузить статистику публикаций.
              </div>
            ) : publicationDates.length === 0 ? (
              <div className="empty-state">
                <BookOpenCheck size={34} />
                <h2>Нет загруженной статистики публикаций</h2>
                <p>
                  Администратор может загрузить отдельный Excel на странице
                  управления данными.
                </p>
              </div>
            ) : publicationRows.length === 0 ? (
              <div className="empty-state">
                <BookOpenCheck size={34} />
                <h2>Нет данных для выбранного фильтра</h2>
                <p>Выберите другую дату или МСУ.</p>
              </div>
            ) : (
              <>
                <section className="summary-row">
                  {(
                    [
                      {
                        label: "Публикации в соцсетях и каналах ОО",
                        key: "socialPublications",
                      },
                      {
                        label: "Публикации на сайтах ОО",
                        key: "websitePublications",
                      },
                      {
                        label: "Публикации в родительских чатах",
                        key: "parentChatPublications",
                      },
                      {
                        label: "Опубликованные тематические видео",
                        key: "thematicVideos",
                      },
                      { label: "Охват публикаций", key: "publicationReach" },
                      {
                        label: "ОО, разместившие информацию",
                        key: "organizationsPercent",
                        percent: true,
                      },
                    ] as { label: string; key: string; percent?: boolean }[]
                  ).map((k) => {
                    const values = publicationRows
                      .map((r) => r[k.key as keyof PublicationRow])
                      .filter((v): v is number => typeof v === "number");
                    const value = values.length
                      ? k.percent
                        ? values.reduce((a, b) => a + b, 0) / values.length
                        : values.reduce((a, b) => a + b, 0)
                      : null;
                    return (
                      <div className="summary-card" key={k.key}>
                        <div className="summary-icon blue">
                          <Activity size={19} />
                        </div>
                        <span>{k.label}</span>
                        <strong>
                          {value === null
                            ? "Нет данных"
                            : value.toLocaleString("ru-RU", {
                                maximumFractionDigits: 1,
                              }) + (k.percent ? "%" : "")}
                        </strong>
                        {k.percent && value !== null && (
                          <div className="progress-track">
                            <div
                              className="progress-fill"
                              style={{
                                width: Math.max(0, Math.min(100, value)) + "%",
                                backgroundColor: color(value),
                              }}
                            />
                          </div>
                        )}
                        <small>
                          {publicationMsuId
                            ? "Выбранное МСУ"
                            : "Сумма по выбранным МСУ"}
                        </small>
                      </div>
                    );
                  })}
                </section>
                {!publicationMsuId && (
                  <section className="metrics-section">
                    <div className="section-title">
                      <div>
                        <h2>Статистика по МСУ</h2>
                        <p>Показатели из загруженного файла</p>
                      </div>
                    </div>
                    <div className="table-wrap">
                      <table>
                        <thead>
                          <tr>
                            <th>МСУ</th>
                            <th>Соцсети и каналы ОО</th>
                            <th>Сайты ОО</th>
                            <th>Родительские чаты</th>
                            <th>Видео</th>
                            <th>Охват</th>
                            <th>ОО, %</th>
                          </tr>
                        </thead>
                        <tbody>
                          {publicationRows.map((r) => (
                            <tr key={r.msuId}>
                              <td>{r.name}</td>
                              <td>
                                {r.socialPublications?.toLocaleString(
                                  "ru-RU",
                                ) ?? "Нет данных"}
                              </td>
                              <td>
                                {r.websitePublications?.toLocaleString(
                                  "ru-RU",
                                ) ?? "Нет данных"}
                              </td>
                              <td>
                                {r.parentChatPublications?.toLocaleString(
                                  "ru-RU",
                                ) ?? "Нет данных"}
                              </td>
                              <td>
                                {r.thematicVideos?.toLocaleString("ru-RU") ??
                                  "Нет данных"}
                              </td>
                              <td>
                                {r.publicationReach?.toLocaleString("ru-RU") ??
                                  "Нет данных"}
                              </td>
                              <td>
                                {r.organizationsPercent === null
                                  ? "Нет данных"
                                  : r.organizationsPercent + "%"}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </section>
                )}
              </>
            )}
          </>
        )}

        {tab === "spo" && !loading && !spoOrganizationsError && (
          <>
            {spoOrganizations.length === 0 ? (
              <div className="empty-state">
                <GraduationCap size={34} />
                <h2>Нет загруженной статистики СПО</h2>
                <p>
                  Статистика СПО появится после загрузки основного Excel-файла.
                </p>
              </div>
            ) : spoStats && spoStats.metrics.length > 0 ? (
              <>
                <section className="summary-row">
                  <div className="summary-card">
                    <div className="summary-icon blue">
                      <Building2 size={19} />
                    </div>
                    <span>Выбранный уровень</span>
                    <strong>
                      {spoStats.total ? "ДНР" : "Организация СПО"}
                    </strong>
                    <small>{spoStats.title}</small>
                  </div>

                  <div className="summary-card">
                    <div className="summary-icon violet">
                      <BookOpenCheck size={19} />
                    </div>
                    <span>Показателей в отчёте</span>
                    <strong>{spoStats.metrics.length}</strong>
                    <small>По данным Excel</small>
                  </div>

                  <div className="summary-card">
                    <div className="summary-icon green">
                      <Users size={19} />
                    </div>
                    <span>Заполнено значений</span>
                    <strong>
                      {
                        spoStats.metrics.filter((metric) => metric.hasData)
                          .length
                      }
                    </strong>
                    <small>Из {spoStats.metrics.length} показателей</small>
                  </div>
                </section>

                <section className="metrics-section">
                  <div className="section-title">
                    <div>
                      <h2>Показатели СПО</h2>
                      <p>Откройте направление, чтобы посмотреть подробности</p>
                    </div>
                  </div>

                  {spoCategories.map((category, index) => (
                    <section className="category" key={category.key}>
                      <button
                        className="category-toggle"
                        onClick={() =>
                          setOpened((old) =>
                            old.includes(`spo-${category.key}`)
                              ? old.filter(
                                  (key) => key !== `spo-${category.key}`,
                                )
                              : [...old, `spo-${category.key}`],
                          )
                        }
                      >
                        <span className="category-number">
                          {String(index + 1).padStart(2, "0")}
                        </span>

                        <span className="category-name">
                          <strong>{category.label}</strong>
                          <small>{category.metrics.length} показателей</small>
                        </span>

                        <span className="category-count">
                          {
                            category.metrics.filter((metric) => metric.hasData)
                              .length
                          }
                          /{category.metrics.length}
                        </span>

                        {opened.includes(`spo-${category.key}`) ? (
                          <ChevronDown size={19} />
                        ) : (
                          <ChevronRight size={19} />
                        )}
                      </button>

                      {opened.includes(`spo-${category.key}`) && (
                        <div className="metric-grid">
                          {category.metrics.map((metric) => (
                            <article className="metric-card" key={metric.key}>
                              <div className="metric-top">
                                <span>{metric.label}</span>

                                {metric.percentage && (
                                  <span className="metric-tag">%</span>
                                )}
                              </div>

                              <div className="metric-card-content">
                                {metric.percentage &&
                                typeof metric.value === "number" &&
                                metric.hasData ? (
                                  <PercentageRing value={metric.value} />
                                ) : (
                                  <strong
                                    className={
                                      metric.hasData
                                        ? "metric-value"
                                        : "metric-value no-data"
                                    }
                                  >
                                    {showValue(metric)}
                                  </strong>
                                )}
                              </div>
                            </article>
                          ))}
                        </div>
                      )}
                    </section>
                  ))}
                </section>
              </>
            ) : spoStats?.message ? (
              <div className="notice">{spoStats.message}</div>
            ) : (
              <div className="empty-state">
                Нет показателей для выбранной организации СПО.
              </div>
            )}
          </>
        )}

        {loading && <div className="empty-state">Загрузка данных…</div>}
        {tab === "school" && !loading && error && (
          <div className="notice">{error}</div>
        )}
        {tab === "school" && !loading && dates.length === 0 && (
          <div className="empty-state">
            <School size={34} />
            <h2>Пока нет загруженных данных</h2>
            <p>
              После загрузки Excel в административной панели здесь появятся
              доступные даты и МСУ.
            </p>
          </div>
        )}
        {tab === "school" && stats && stats.metrics.length > 0 && (
          <>
            <section className="summary-row">
              <div className="summary-card">
                <div className="summary-icon blue">
                  <Building2 size={19} />
                </div>
                <span>Выбранный уровень</span>
                <strong>
                  <strong>
                    {stats.scope === "organization"
                      ? "Образовательная организация"
                      : stats.scope === "msu"
                        ? "Муниципальное образование"
                        : stats.scope === "region"
                          ? "ДНР"
                          : "Нет данных"}
                  </strong>
                </strong>
                <small>{stats.title}</small>
              </div>
              <div className="summary-card">
                <div className="summary-icon violet">
                  <BookOpenCheck size={19} />
                </div>
                <span>Показателей в отчёте</span>
                <strong>{stats.metrics.length}</strong>
                <small>По данным Excel</small>
              </div>
              <div className="summary-card">
                <div className="summary-icon green">
                  <Users size={19} />
                </div>
                <span>Заполнено значений</span>
                <strong>{stats.metrics.filter((m) => m.hasData).length}</strong>
                <small>Из {stats.metrics.length} показателей</small>
              </div>
            </section>
            <section className="metrics-section">
              <div className="section-title">
                <div>
                  <h2>Показатели по направлениям</h2>
                  <p>Откройте направление, чтобы посмотреть подробности</p>
                </div>
              </div>
              {categories.map((c, i) => (
                <section className="category" key={c.key}>
                  <button
                    className="category-toggle"
                    onClick={() =>
                      setOpened((old) =>
                        old.includes(c.key)
                          ? old.filter((k) => k !== c.key)
                          : [...old, c.key],
                      )
                    }
                  >
                    <span className="category-number">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <span className="category-name">
                      <strong>{c.label}</strong>
                      <small>{c.metrics.length} показателей</small>
                    </span>
                    <span className="category-count">
                      {c.metrics.filter((m) => m.hasData).length}/
                      {c.metrics.length}
                    </span>
                    {opened.includes(c.key) ? (
                      <ChevronDown size={19} />
                    ) : (
                      <ChevronRight size={19} />
                    )}
                  </button>
                  {opened.includes(c.key) && (
                    <>
                      {c.key === "snils" && (
                        <SnilsOverview metrics={c.metrics} />
                      )}

                      <div className="metric-grid">
                        {c.metrics
                          .filter(
                            (metric) =>
                              c.key !== "snils" ||
                              !isSnilsMetricVisualized(metric),
                          )
                          .map((m, index) => {
                            return (
                              <motion.article
                                className="metric-card"
                                key={m.key}
                                initial={{ opacity: 0, y: 12 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{
                                  duration: 0.35,
                                  delay: index * 0.035,
                                }}
                                whileHover={{ y: -3 }}
                              >
                                <div className="metric-top">
                                  <span>{m.label}</span>
                                  {m.percentage && (
                                    <span className="metric-tag">%</span>
                                  )}
                                </div>

                                <div className="metric-card-content">
                                  {m.percentage &&
                                  typeof m.value === "number" &&
                                  m.hasData ? (
                                    <PercentageRing value={m.value} />
                                  ) : (
                                    <strong
                                      className={
                                        m.hasData
                                          ? "metric-value"
                                          : "metric-value no-data"
                                      }
                                    >
                                      {showValue(m)}
                                    </strong>
                                  )}
                                </div>
                              </motion.article>
                            );
                          })}
                      </div>
                    </>
                  )}
                </section>
              ))}
            </section>
          </>
        )}
        {tab === "school" && stats?.message && (
          <div className="notice">{stats.message}</div>
        )}
        <footer>
          {tab === "distance-learning" ? "Дистанционное обучение · Данные соответствуют выбранной дате мониторинга." : "НавигаТОР «Моя школа» · Данные соответствуют выбранной загрузке отчёта."}
        </footer>
      </main>
    </div>
  );
}
