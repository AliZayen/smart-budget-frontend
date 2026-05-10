"use client";

import { useEffect, useMemo, useState } from "react";
import {
  type ByCategoryReport,
  type MonthlyReport,
  type TrendsReport,
  type YearlyReport,
  getMonthlyReportRequest,
  getReportsByCategoryRequest,
  getReportsTrendsRequest,
  getYearlyReportRequest,
} from "@/lib/api";

function formatMoney(value: string | number): string {
  const n = typeof value === "number" ? value : Number.parseFloat(value || "0");
  return n.toLocaleString("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function currentYear(): number {
  return new Date().getFullYear();
}

function currentMonthLabel(month: number, year: number): string {
  const d = new Date(year, Math.max(0, month - 1), 1);
  const raw = d.toLocaleDateString("fr-FR", { month: "long", year: "numeric" });
  return raw.charAt(0).toUpperCase() + raw.slice(1);
}

export default function ReportsPage() {
  const [monthly, setMonthly] = useState<MonthlyReport | null>(null);
  const [byCategory, setByCategory] = useState<ByCategoryReport | null>(null);
  const [trends, setTrends] = useState<TrendsReport | null>(null);
  const [yearly, setYearly] = useState<YearlyReport | null>(null);

  const [months, setMonths] = useState(6);
  const [year, setYear] = useState(currentYear());

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      setLoading(true);
      setError(null);
      try {
        const [m, c, t, y] = await Promise.all([
          getMonthlyReportRequest(),
          getReportsByCategoryRequest(),
          getReportsTrendsRequest(months),
          getYearlyReportRequest(year),
        ]);
        setMonthly(m);
        setByCategory(c);
        setTrends(t);
        setYearly(y);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Impossible de charger les rapports.");
        setMonthly(null);
        setByCategory(null);
        setTrends(null);
        setYearly(null);
      } finally {
        setLoading(false);
      }
    })();
  }, [months, year]);

  const categoryRows = useMemo(() => {
    const rows = byCategory?.results ?? [];
    return [...rows].sort((a, b) => Number.parseFloat(b.total) - Number.parseFloat(a.total));
  }, [byCategory]);

  const trendSeries = useMemo(() => {
    const rows = trends?.results ?? [];
    const monthSet = new Set<string>();
    for (const r of rows) monthSet.add(r.month);
    const monthKeys = Array.from(monthSet).sort();

    const incomeByMonth = new Map<string, number>();
    const expenseByMonth = new Map<string, number>();
    for (const r of rows) {
      const amount = Number.parseFloat(r.total || "0");
      if (r.type === "income") incomeByMonth.set(r.month, (incomeByMonth.get(r.month) ?? 0) + amount);
      else expenseByMonth.set(r.month, (expenseByMonth.get(r.month) ?? 0) + amount);
    }

    const series = monthKeys.map((key) => {
      const [y, m] = key.split("-").map(Number);
      const d = new Date(y ?? 2000, Math.max(0, (m ?? 1) - 1), 1);
      return {
        key,
        label: d.toLocaleDateString("fr-FR", { month: "short" }),
        income: incomeByMonth.get(key) ?? 0,
        expense: expenseByMonth.get(key) ?? 0,
      };
    });

    let max = 1;
    for (const s of series) max = Math.max(max, s.income, s.expense);
    return { series, max };
  }, [trends]);

  const monthlyLabel = monthly ? currentMonthLabel(monthly.month, monthly.year) : "Mois courant";

  return (
    <main className="min-h-screen bg-[#f7f8fa] px-4 py-6 text-[#171717] md:px-6">
      <div className="mx-auto w-full max-w-6xl">
        <header className="mb-5 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-3xl font-extrabold">Rapports</h1>
            <p className="text-sm text-neutral-600">Résumé mensuel, annuel, par catégorie et tendances.</p>
          </div>

          <div className="flex flex-wrap gap-2">
            <label className="flex items-center gap-2 rounded-xl border border-neutral-300 bg-white px-3 py-2 text-sm font-semibold">
              <span className="text-neutral-600">Tendance</span>
              <select
                value={months}
                onChange={(e) => setMonths(Number(e.target.value))}
                className="bg-transparent outline-none"
              >
                <option value={3}>3 mois</option>
                <option value={6}>6 mois</option>
                <option value={12}>12 mois</option>
              </select>
            </label>

            <label className="flex items-center gap-2 rounded-xl border border-neutral-300 bg-white px-3 py-2 text-sm font-semibold">
              <span className="text-neutral-600">Année</span>
              <input
                type="number"
                value={year}
                onChange={(e) => setYear(Number(e.target.value))}
                min={2000}
                max={2100}
                className="w-24 bg-transparent text-right outline-none"
              />
            </label>
          </div>
        </header>

        {error ? (
          <div className="mb-4 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            {error}
          </div>
        ) : null}

        {loading ? <p className="text-sm text-neutral-600">Chargement des rapports…</p> : null}

        {!loading && !error ? (
          <div className="space-y-6">
            <section className="grid gap-4 md:grid-cols-2">
              <div className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm">
                <p className="text-xs font-semibold uppercase tracking-wide text-neutral-500">
                  Mensuel · {monthlyLabel}
                </p>
                <div className="mt-3 grid gap-3 sm:grid-cols-3">
                  <Metric label="Revenus" value={`+${formatMoney(monthly?.income ?? "0")} DT`} tone="income" />
                  <Metric label="Dépenses" value={`-${formatMoney(monthly?.expense ?? "0")} DT`} tone="expense" />
                  <Metric label="Balance" value={`${formatMoney(monthly?.balance ?? "0")} DT`} tone="neutral" />
                </div>
              </div>

              <div className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm">
                <p className="text-xs font-semibold uppercase tracking-wide text-neutral-500">
                  Annuel · {yearly?.year ?? year}
                </p>
                <div className="mt-3 grid gap-3 sm:grid-cols-3">
                  <Metric label="Revenus" value={`+${formatMoney(yearly?.income ?? "0")} DT`} tone="income" />
                  <Metric label="Dépenses" value={`-${formatMoney(yearly?.expense ?? "0")} DT`} tone="expense" />
                  <Metric label="Balance" value={`${formatMoney(yearly?.balance ?? "0")} DT`} tone="neutral" />
                </div>
              </div>
            </section>

            <section className="grid gap-6 lg:grid-cols-3">
              <div className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm lg:col-span-2">
                <div className="mb-4 flex items-center justify-between">
                  <h2 className="text-sm font-extrabold text-[#111827]">Tendances</h2>
                  <span className="text-xs font-semibold text-neutral-500">{months} mois</span>
                </div>

                {trendSeries.series.length === 0 ? (
                  <p className="text-sm text-neutral-600">Aucune donnée.</p>
                ) : (
                  <>
                    <div className="flex h-52 items-end justify-between gap-2 border-b border-neutral-100 pb-2 pt-4">
                      {trendSeries.series.map((row) => (
                        <div key={row.key} className="flex flex-1 flex-col items-center gap-2">
                          <div className="flex h-40 w-full max-w-13 items-end justify-center gap-1">
                            <div
                              className="w-2/5 max-w-5.5 rounded-t-md bg-emerald-500"
                              style={{
                                height: `${Math.max(4, (row.income / trendSeries.max) * 100)}%`,
                                minHeight: row.income > 0 ? 8 : 4,
                              }}
                              title={`Revenus ${formatMoney(row.income)} DT`}
                            />
                            <div
                              className="w-2/5 max-w-5.5 rounded-t-md bg-red-400"
                              style={{
                                height: `${Math.max(4, (row.expense / trendSeries.max) * 100)}%`,
                                minHeight: row.expense > 0 ? 8 : 4,
                              }}
                              title={`Dépenses ${formatMoney(row.expense)} DT`}
                            />
                          </div>
                          <span className="text-[10px] font-semibold capitalize text-neutral-500">
                            {row.label}
                          </span>
                        </div>
                      ))}
                    </div>
                    <div className="mt-3 flex gap-4 text-xs font-semibold">
                      <span className="inline-flex items-center gap-2 text-emerald-700">
                        <span className="h-2 w-2 rounded-sm bg-emerald-500" /> Revenus
                      </span>
                      <span className="inline-flex items-center gap-2 text-red-700">
                        <span className="h-2 w-2 rounded-sm bg-red-400" /> Dépenses
                      </span>
                    </div>
                  </>
                )}
              </div>

              <div className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm">
                <div className="mb-4 flex items-center justify-between">
                  <h2 className="text-sm font-extrabold text-[#111827]">Par catégorie</h2>
                  <span className="text-xs font-semibold text-neutral-500">Total</span>
                </div>

                {categoryRows.length === 0 ? (
                  <p className="text-sm text-neutral-600">Aucune donnée.</p>
                ) : (
                  <ul className="space-y-3">
                    {categoryRows.slice(0, 12).map((row, idx) => (
                      <li
                        key={`${row.category__id ?? "none"}-${row.type}-${idx}`}
                        className="flex items-center justify-between gap-3 rounded-xl border border-neutral-200 bg-neutral-50 px-3 py-2"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold text-neutral-900">
                            {row.category__name ?? "Sans catégorie"}
                          </p>
                          <p
                            className={`text-xs font-semibold ${
                              row.type === "income" ? "text-emerald-700" : "text-red-700"
                            }`}
                          >
                            {row.type === "income" ? "Revenu" : "Dépense"}
                          </p>
                        </div>
                        <span
                          className={`shrink-0 text-sm font-extrabold tabular-nums ${
                            row.type === "income" ? "text-emerald-700" : "text-red-700"
                          }`}
                        >
                          {row.type === "income" ? "+" : "−"}
                          {formatMoney(row.total)} DT
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </section>
          </div>
        ) : null}
      </div>
    </main>
  );
}

function Metric({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone: "income" | "expense" | "neutral";
}) {
  const toneClass =
    tone === "income"
      ? "text-[#0a7a47]"
      : tone === "expense"
        ? "text-[#b21d2f]"
        : "text-[#2166E8]";

  return (
    <div className="rounded-xl border border-neutral-200 bg-neutral-50 px-4 py-3">
      <p className="text-xs font-semibold text-neutral-600">{label}</p>
      <p className={`mt-1 text-2xl font-extrabold ${toneClass}`}>{value}</p>
    </div>
  );
}

