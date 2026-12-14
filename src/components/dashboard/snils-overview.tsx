"use client";

import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";

import type { Metric } from "@/types/dashboard";

type Props = {
  metrics: Metric[];
};

const COLORS = {
  valid: "#269B68",
  invalid: "#E69A36",
  missing: "#DC4848",
};

const CHART_METRICS = [
  {
    label: "Валидный СНИЛС",
    color: COLORS.valid,
  },
  {
    label: "Невалидный СНИЛС",
    color: COLORS.invalid,
  },
  {
    label: "Отсутствует СНИЛС",
    color: COLORS.missing,
  },
];

const VISUALIZED_LABELS = [
  "Учащихся со СНИЛС",
  "Валидный СНИЛС",
  "Невалидный СНИЛС",
  "Отсутствует СНИЛС",
  "Дубли СНИЛС в рамках одной школы",
  "Дубли СНИЛС в рамках нескольких школ",
];

function normalizeLabel(value: string) {
  return value.trim().toLocaleLowerCase("ru-RU");
}

export function isSnilsMetricVisualized(metric: Metric) {
  return VISUALIZED_LABELS.some(
    (label) => normalizeLabel(label) === normalizeLabel(metric.label),
  );
}

function getMetric(metrics: Metric[], label: string) {
  return metrics.find(
    (metric) => normalizeLabel(metric.label) === normalizeLabel(label),
  );
}

function getNumber(metric?: Metric): number | null {
  if (!metric || !metric.hasData || metric.value === null) {
    return null;
  }

  if (typeof metric.value === "boolean") {
    return null;
  }

  const value =
    typeof metric.value === "number"
      ? metric.value
      : Number(String(metric.value).replace(/\s/g, "").replace(",", "."));

  return Number.isFinite(value) ? value : null;
}

function formatNumber(value: number | null) {
  return value === null
    ? "Нет данных"
    : value.toLocaleString("ru-RU", {
        maximumFractionDigits: 1,
      });
}

export function SnilsOverview({ metrics }: Props) {
  const total = getNumber(getMetric(metrics, "Учащихся со СНИЛС"));

  const chartData = CHART_METRICS.map((item) => ({
    name: item.label,
    value: getNumber(getMetric(metrics, item.label)) ?? 0,
    color: item.color,
  }));

  const chartTotal = chartData.reduce((sum, item) => sum + item.value, 0);

  const duplicatesInSchool = getNumber(
    getMetric(metrics, "Дубли СНИЛС в рамках одной школы"),
  );

  const duplicatesAcrossSchools = getNumber(
    getMetric(metrics, "Дубли СНИЛС в рамках нескольких школ"),
  );

  const hasChartData = chartTotal > 0;

  return (
    <section className="snils-overview">
      <div className="snils-chart-section">
        <div className="snils-overview-heading">
          <h3>Распределение СНИЛС</h3>
          <p>Соотношение валидных, невалидных и отсутствующих СНИЛС</p>
        </div>

        <div className="snils-chart-content">
          <div className="snils-chart-wrap">
            {hasChartData ? (
              <>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={chartData.filter((item) => item.value > 0)}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius="58%"
                      outerRadius="82%"
                      paddingAngle={2}
                      stroke="none"
                    >
                      {chartData
                        .filter((item) => item.value > 0)
                        .map((item) => (
                          <Cell key={item.name} fill={item.color} />
                        ))}
                    </Pie>

                    <Tooltip
                      formatter={(value) =>
                        Number(value).toLocaleString("ru-RU")
                      }
                      contentStyle={{
                        borderRadius: 10,
                        border: "1px solid var(--border)",
                        background: "var(--card)",
                        color: "var(--foreground)",
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>

                <div className="snils-chart-center">
                  <strong>{formatNumber(total ?? chartTotal)}</strong>
                  <span>Учащихся со СНИЛС</span>
                </div>
              </>
            ) : (
              <div className="snils-chart-empty">
                Нет данных для построения диаграммы
              </div>
            )}
          </div>

          <div className="snils-legend">
            {chartData.map((item) => {
              const percent =
                chartTotal > 0 ? (item.value / chartTotal) * 100 : 0;

              return (
                <div className="snils-legend-item" key={item.name}>
                  <span
                    className="snils-legend-dot"
                    style={{ backgroundColor: item.color }}
                  />

                  <div className="snils-legend-info">
                    <span>{item.name}</span>
                    <strong>{formatNumber(item.value)}</strong>
                    <small>
                      {percent.toLocaleString("ru-RU", {
                        maximumFractionDigits: 1,
                      })}
                      %
                    </small>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <div className="snils-duplicates">
        <div className="snils-overview-heading">
          <h3>Дубли СНИЛС</h3>
          <p>Дополнительные показатели совпадений</p>
        </div>

        <article className="snils-duplicate-card">
          <div className="snils-duplicate-indicator orange" />
          <div>
            <span>Дубли в рамках одной школы</span>
            <strong>{formatNumber(duplicatesInSchool)}</strong>
          </div>
        </article>

        <article className="snils-duplicate-card">
          <div className="snils-duplicate-indicator red" />
          <div>
            <span>Дубли в нескольких школах</span>
            <strong>{formatNumber(duplicatesAcrossSchools)}</strong>
          </div>
        </article>
      </div>
    </section>
  );
}
