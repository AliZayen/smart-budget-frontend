"use client";

import Link from "next/link";
import { type ReactElement, Suspense, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  type Budget,
  type Category,
  type Transaction,
  deleteBudgetRequest,
  getBudgetRequest,
  getCategoriesRequest,
  getTransactionsRequest,
} from "@/lib/api";

function formatMoney(value: string | number): string {
  const amount = typeof value === "number" ? value : Number.parseFloat(value || "0");
  return amount.toLocaleString("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function iconGlyph(icon: string): string {
  const map: Record<string, string> = {
    food: "🛒",
    briefcase: "💼",
    transport: "🚗",
    bolt: "⚡",
    game: "🍹",
    heart: "❤",
    book: "📖",
    plane: "✈",
    tag: "🏷",
    shirt: "👕",
    home: "🏠",
    gift: "🎁",
  };
  return map[icon] ?? "📁";
}

function periodLabel(period: Budget["period"]): string {
  return period === "monthly" ? "Mensuel" : "Hebdomadaire";
}

function parseDay(dateStr: string): Date {
  return new Date(dateStr + "T12:00:00");
}

function daysInclusive(start: string, end: string): number {
  const a = parseDay(start).getTime();
  const b = parseDay(end).getTime();
  return Math.round((b - a) / 86400000) + 1;
}

function formatDateRangeFr(start: string, end: string): string {
  const a = parseDay(start);
  const b = parseDay(end);
  const opts: Intl.DateTimeFormatOptions = { day: "numeric", month: "long", year: "numeric" };
  const left = a.toLocaleDateString("fr-FR", { day: "numeric", month: "long" });
  const right = b.toLocaleDateString("fr-FR", opts);
  return `${left} – ${right}`;
}

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function weekCount(start: string, end: string): number {
  const days = daysInclusive(start, end);
  return Math.max(1, Math.ceil(days / 7));
}

function weeklyTotals(
  transactions: Transaction[],
  start: string,
  end: string,
): { label: string; total: number }[] {
  const weeks = weekCount(start, end);
  const totals = Array.from({ length: weeks }, () => 0);
  const startMs = parseDay(start).getTime();
  const endMs = parseDay(end).getTime();
  for (const t of transactions) {
    if (t.type !== "expense") continue;
    const tm = parseDay(t.date).getTime();
    if (tm < startMs || tm > endMs) continue;
    const dayIndex = Math.round((tm - startMs) / 86400000);
    const idx = Math.min(weeks - 1, Math.floor(dayIndex / 7));
    totals[idx] += Number.parseFloat(t.amount || "0");
  }
  return totals.map((total, i) => ({ label: `Sem. ${i + 1}`, total }));
}

function monthKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

function monthLabelFr(key: string): string {
  const [y, m] = key.split("-").map(Number);
  const d = new Date(y, (m ?? 1) - 1, 1);
  const raw = d.toLocaleDateString("fr-FR", { month: "long", year: "numeric" });
  return raw.charAt(0).toUpperCase() + raw.slice(1);
}

function groupSpentByMonth(transactions: Transaction[]): Map<string, number> {
  const map = new Map<string, number>();
  for (const t of transactions) {
    if (t.type !== "expense") continue;
    const key = t.date.slice(0, 7);
    map.set(key, (map.get(key) ?? 0) + Number.parseFloat(t.amount || "0"));
  }
  return map;
}

function BudgetDetailsInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const id = searchParams.get("id");

  const [budget, setBudget] = useState<Budget | null>(null);
  const [category, setCategory] = useState<Category | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [historyTxs, setHistoryTxs] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (!id) return;
    void (async () => {
      queueMicrotask(() => {
        setLoading(true);
        setError(null);
      });
      try {
        const b = await getBudgetRequest(id);
        setBudget(b);
        const cats = await getCategoriesRequest();
        const cat = cats.find((c) => c.id === b.category) ?? null;
        setCategory(cat);

        const [periodTxs, hist] = await Promise.all([
          getTransactionsRequest({
            category: b.category,
            type: "expense",
            date_from: b.start_date,
            date_to: b.end_date,
          }),
          getTransactionsRequest({
            category: b.category,
            type: "expense",
          }),
        ]);
        setTransactions(periodTxs);
        setHistoryTxs(hist);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Impossible de charger le budget.");
      } finally {
        setLoading(false);
      }
    })();
  }, [id]);

  const metrics = useMemo(() => {
    if (!budget) return null;
    const limit = Number.parseFloat(budget.amount_limit || "0");
    const remaining = Number.parseFloat(budget.remaining_amount || "0");
    const spent = Math.max(0, limit - remaining);
    const progress = Number.parseFloat(budget.progress || "0");
    const totalDays = Math.max(1, daysInclusive(budget.start_date, budget.end_date));
    const today = todayIso();

    let effectiveToday = today;
    if (today < budget.start_date) effectiveToday = budget.start_date;
    if (today > budget.end_date) effectiveToday = budget.end_date;
    const elapsed = Math.max(1, daysInclusive(budget.start_date, effectiveToday));

    let daysLeftInPeriod = 0;
    if (today < budget.start_date) {
      daysLeftInPeriod = daysInclusive(budget.start_date, budget.end_date);
    } else if (today <= budget.end_date) {
      daysLeftInPeriod = daysInclusive(today, budget.end_date);
    }

    const avgPerDay = spent / elapsed;

    let daysUntilExceeded: number | null = null;
    if (!budget.is_exceeded && remaining > 0 && avgPerDay > 0) {
      daysUntilExceeded = Math.ceil(remaining / avgPerDay);
    }
    return {
      limit,
      remaining,
      spent,
      progress,
      totalDays,
      elapsed,
      avgPerDay,
      daysLeftInPeriod,
      daysUntilExceeded,
    };
  }, [budget]);

  const weeks = useMemo(() => {
    if (!budget) return [];
    return weeklyTotals(transactions, budget.start_date, budget.end_date);
  }, [budget, transactions]);

  const maxWeekSpend = useMemo(() => Math.max(0, ...weeks.map((w) => w.total)), [weeks]);

  const monthlyHistory = useMemo(() => {
    if (!budget) return [];
    const byMonth = groupSpentByMonth(historyTxs);
    const limit = Number.parseFloat(budget.amount_limit || "0");
    const keys = Array.from(byMonth.keys()).sort().reverse();
    const currentKey = budget.start_date.slice(0, 7);
    return keys
      .filter((k) => k !== currentKey)
      .slice(0, 6)
      .map((key) => {
        const spent = byMonth.get(key) ?? 0;
        const pct = limit > 0 ? Math.round((spent / limit) * 100) : 0;
        return { key, label: monthLabelFr(`${key}-01`), spent, pct };
      });
  }, [budget, historyTxs]);

  const prevMonthInsight = useMemo(() => {
    if (!budget) return null;
    const byMonth = groupSpentByMonth(historyTxs);
    const cur = budget.start_date.slice(0, 7);
    const [y, m] = cur.split("-").map(Number);
    const prev = new Date(y, (m ?? 1) - 2, 1);
    const prevKey = monthKey(prev);
    const prevSpent = byMonth.get(prevKey);
    const curSpent = byMonth.get(cur);
    if (prevSpent === undefined || curSpent === undefined) return null;
    if (prevSpent <= 0) return null;
    const delta = Math.round(((curSpent - prevSpent) / prevSpent) * 100);
    return { delta, prevLabel: monthLabelFr(`${prevKey}-01`), prevSpent };
  }, [budget, historyTxs]);

  const sortedTx = useMemo(() => {
    return [...transactions].sort((a, b) => (a.date < b.date ? 1 : -1));
  }, [transactions]);

  async function handleDelete() {
    if (!budget || !window.confirm("Supprimer ce budget ? Cette action est définitive.")) return;
    setDeleting(true);
    setError(null);
    try {
      await deleteBudgetRequest(budget.id);
      router.push("/budget");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Suppression impossible.");
    } finally {
      setDeleting(false);
    }
  }

  if (!id) {
    return (
      <main className="min-h-screen bg-[#f3f4f6] px-4 py-10">
        <p className="text-center text-sm text-red-600">Identifiant manquant.</p>
      </main>
    );
  }

  if (loading) {
    return (
      <main className="min-h-screen bg-[#f3f4f6] px-4 py-10">
        <p className="text-center text-sm text-neutral-600">Chargement…</p>
      </main>
    );
  }

  if (error || !budget || !metrics) {
    return (
      <main className="min-h-screen bg-[#f3f4f6] px-4 py-10">
        <div className="mx-auto max-w-lg rounded-2xl border border-red-200 bg-white p-6 text-center shadow-sm">
          <p className="text-sm text-red-700">{error ?? "Budget introuvable."}</p>
          <Link href="/budget" className="mt-4 inline-block text-sm font-semibold text-[#2166E8]">
            Retour aux budgets
          </Link>
        </div>
      </main>
    );
  }

  const name = category?.name ?? "Catégorie";
  const tint = category?.color ? `${category.color}33` : "#fef3c7";
  const progress = metrics.progress;
  const barPct = budget.is_exceeded ? 100 : Math.min(100, progress);
  let barClass = "bg-emerald-500";
  if (budget.is_exceeded) barClass = "bg-red-500";
  else if (progress >= 80) barClass = "bg-orange-400";

  let statusBadge: ReactElement;
  if (budget.is_exceeded) {
    statusBadge = (
      <span className="rounded-full bg-red-100 px-3 py-1 text-xs font-semibold text-red-800">
        Dépassé
      </span>
    );
  } else if (progress >= 80) {
    statusBadge = (
      <span className="rounded-full bg-orange-100 px-3 py-1 text-xs font-semibold text-orange-900">
        Attention · {Math.round(progress)}%
      </span>
    );
  } else {
    statusBadge = (
      <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-900">
        Dans les limites
      </span>
    );
  }

  const adviceDaily =
    metrics.remaining > 0 && metrics.daysLeftInPeriod > 0
      ? metrics.remaining / metrics.daysLeftInPeriod
      : null;

  const projectionText =
    metrics.daysUntilExceeded !== null && metrics.daysUntilExceeded > 0
      ? `À ce rythme, le budget sera dépassé dans ~${metrics.daysUntilExceeded} jour${metrics.daysUntilExceeded > 1 ? "s" : ""}.`
      : budget.is_exceeded
        ? "Le plafond est déjà dépassé pour cette période."
        : metrics.remaining <= 0
          ? "Budget consommé intégralement."
          : "Pas assez de données pour projeter la fin du budget.";

  return (
    <main className="min-h-screen bg-[#f3f4f6] px-4 py-8 text-neutral-900">
      <div className="mx-auto max-w-6xl">
        <header className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="flex flex-wrap items-start gap-3">
            <Link
              href="/budget"
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-neutral-200 bg-white text-lg text-neutral-600 shadow-sm hover:bg-neutral-50"
              aria-label="Retour"
            >
              ←
            </Link>
            <div>
              <h1 className="text-2xl font-extrabold text-[#111827] md:text-3xl">
                Détails du budget
              </h1>
              <p className="mt-1 text-sm font-medium text-neutral-500">
                {name} ·{" "}
                {parseDay(budget.start_date).toLocaleDateString("fr-FR", {
                  month: "long",
                  year: "numeric",
                })}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href={`/budget/new?id=${budget.id}`}
              className="inline-flex h-10 items-center gap-2 rounded-xl border border-neutral-300 bg-white px-4 text-sm font-semibold text-neutral-800 hover:bg-neutral-50"
            >
              ✎ Modifier
            </Link>
            <button
              type="button"
              disabled={deleting}
              onClick={() => void handleDelete()}
              className="inline-flex h-10 items-center gap-2 rounded-xl border border-red-200 bg-white px-4 text-sm font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50"
            >
              🗑 Supprimer
            </button>
          </div>
        </header>

        <section className="mb-6 rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm md:p-6">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
            <div className="flex items-start gap-3">
              <div
                className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl text-2xl"
                style={{ backgroundColor: tint }}
              >
                {iconGlyph(category?.icon ?? "food")}
              </div>
              <div>
                <p className="text-lg font-extrabold text-[#111827]">{name}</p>
                <p className="text-sm text-neutral-500">
                  {periodLabel(budget.period)} · {formatDateRangeFr(budget.start_date, budget.end_date)}
                </p>
                <div className="mt-2">{statusBadge}</div>
              </div>
            </div>
            <div className="grid flex-1 grid-cols-2 gap-4 md:max-w-md">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-neutral-500">
                  Montant dépensé
                </p>
                <p
                  className={`mt-1 text-3xl font-extrabold tabular-nums ${
                    budget.is_exceeded ? "text-red-600" : "text-[#111827]"
                  }`}
                >
                  {formatMoney(metrics.spent)} DT
                </p>
              </div>
              <div className="text-right">
                <p className="text-xs font-semibold uppercase tracking-wide text-neutral-500">
                  {budget.period === "monthly" ? "Limite mensuelle" : "Limite hebdomadaire"}
                </p>
                <p className="mt-1 text-3xl font-extrabold tabular-nums text-neutral-700">
                  {formatMoney(budget.amount_limit)} DT
                </p>
              </div>
            </div>
          </div>

          <div className="mt-6">
            <div className="h-3 w-full overflow-hidden rounded-full bg-neutral-100">
              <div
                className={`h-full rounded-full ${barClass}`}
                style={{ width: `${barPct}%` }}
              />
            </div>
            <div className="mt-2 flex flex-wrap justify-between gap-2 text-xs font-semibold">
              <span className={budget.is_exceeded ? "text-red-600" : "text-neutral-600"}>
                {formatMoney(metrics.spent)} DT dépensés
              </span>
              {!budget.is_exceeded && progress >= 80 ? (
                <span className="text-orange-700">
                  {Math.round(progress)}% — seuil d&apos;alerte à 80%
                </span>
              ) : (
                <span className="text-neutral-400"> </span>
              )}
              <span className={budget.is_exceeded ? "text-red-600" : "text-neutral-600"}>
                {budget.is_exceeded || metrics.remaining < 0
                  ? `${formatMoney(Math.abs(metrics.remaining))} DT dépassé`
                  : `${formatMoney(metrics.remaining)} DT restants`}
              </span>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-xl bg-neutral-50 px-3 py-4 text-center">
              <p className="text-xl font-extrabold tabular-nums text-[#111827]">
                {formatMoney(metrics.remaining)} DT
              </p>
              <p className="text-[11px] font-semibold text-neutral-500">Restant</p>
            </div>
            <div className="rounded-xl bg-neutral-50 px-3 py-4 text-center">
              <p className="text-xl font-extrabold tabular-nums text-[#111827]">
                {Math.round(progress)}%
              </p>
              <p className="text-[11px] font-semibold text-neutral-500">Consommé</p>
            </div>
            <div className="rounded-xl bg-neutral-50 px-3 py-4 text-center">
              <p className="text-xl font-extrabold tabular-nums text-[#111827]">
                {formatMoney(metrics.avgPerDay)} DT
              </p>
              <p className="text-[11px] font-semibold text-neutral-500">Moy. / jour</p>
            </div>
            <div className="rounded-xl bg-neutral-50 px-3 py-4 text-center">
              <p className="text-xl font-extrabold tabular-nums text-[#111827]">
                {metrics.daysUntilExceeded !== null ? `${metrics.daysUntilExceeded} j` : "—"}
              </p>
              <p className="text-[11px] font-semibold text-neutral-500">Avant dépassement</p>
            </div>
          </div>
        </section>

        <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
          <div className="space-y-6">
            <section className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm md:p-6">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-sm font-extrabold text-[#111827]">Transactions du mois</h2>
                <Link
                  href="/transactions"
                  className="text-xs font-semibold text-[#2166E8] hover:underline"
                >
                  Voir tout →
                </Link>
              </div>
              {sortedTx.length === 0 ? (
                <p className="text-sm text-neutral-500">Aucune dépense sur cette période.</p>
              ) : (
                <ul className="divide-y divide-neutral-100">
                  {sortedTx.slice(0, 8).map((t) => (
                    <li key={t.id} className="flex items-center gap-3 py-3 first:pt-0">
                      <div
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-lg"
                        style={{ backgroundColor: tint }}
                      >
                        {iconGlyph(category?.icon ?? "food")}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-semibold text-[#111827]">{t.description}</p>
                        <p className="text-xs text-neutral-500">
                          {parseDay(t.date).toLocaleDateString("fr-FR", {
                            day: "numeric",
                            month: "long",
                            year: "numeric",
                          })}
                        </p>
                      </div>
                      <span className="shrink-0 text-sm font-bold text-red-600">
                        -{formatMoney(t.amount)} DT
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm md:p-6">
              <h2 className="mb-4 text-sm font-extrabold text-[#111827]">Dépenses par semaine</h2>
              <div className="space-y-3">
                {weeks.map((w) => {
                  const pct = maxWeekSpend > 0 ? Math.round((w.total / maxWeekSpend) * 100) : 0;
                  const hot = w.total === maxWeekSpend && w.total > 0;
                  return (
                    <div key={w.label} className="flex items-center gap-3">
                      <span className="w-14 text-xs font-semibold text-neutral-600">
                        {hot ? "✓ " : ""}
                        {w.label}
                      </span>
                      <div className="relative h-8 flex-1 overflow-hidden rounded-lg bg-neutral-100">
                        <div
                          className={`absolute inset-y-0 left-0 rounded-lg ${
                            hot ? "bg-orange-400" : "bg-amber-300"
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                        <span className="relative z-10 flex h-full items-center px-2 text-xs font-bold text-neutral-800">
                          {formatMoney(w.total)} DT
                        </span>
                      </div>
                      <span className="w-16 text-right text-xs font-semibold text-neutral-600">
                        {formatMoney(w.total)} DT
                      </span>
                    </div>
                  );
                })}
              </div>
              {weeks.some((w) => w.total === maxWeekSpend && w.total > 0) ? (
                <p className="mt-4 flex items-center gap-2 text-xs text-neutral-500">
                  <span aria-hidden>ⓘ</span>
                  Semaine marquée : dépense la plus élevée sur la période.
                </p>
              ) : null}
            </section>
          </div>

          <div className="space-y-6">
            <section className="space-y-3">
              {progress >= 80 && !budget.is_exceeded ? (
                <div className="rounded-2xl border border-orange-100 bg-orange-50 p-4">
                  <p className="text-xs font-extrabold text-orange-900">Risque</p>
                  <p className="mt-1 text-sm text-orange-900">
                    Vous approchez du plafond. Il reste environ{" "}
                    <span className="font-bold">{formatMoney(metrics.remaining)} DT</span> avec une
                    moyenne de {formatMoney(metrics.avgPerDay)} DT/jour depuis le début de la période.
                  </p>
                </div>
              ) : null}

              {prevMonthInsight ? (
                <div className="rounded-2xl border border-red-100 bg-red-50 p-4">
                  <p className="text-xs font-extrabold text-red-900">Tendance</p>
                  <p className="mt-1 text-sm text-red-900">
                    {prevMonthInsight.delta >= 0 ? "+" : ""}
                    {prevMonthInsight.delta}% vs {prevMonthInsight.prevLabel}. Vos dépenses pour cette
                    catégorie évoluent par rapport au mois précédent (
                    {formatMoney(prevMonthInsight.prevSpent)} DT).
                  </p>
                </div>
              ) : null}

              <div className="rounded-2xl border border-blue-100 bg-blue-50 p-4">
                <p className="text-xs font-extrabold text-blue-900">Projection</p>
                <p className="mt-1 text-sm text-blue-950">{projectionText}</p>
              </div>

              {adviceDaily !== null && !budget.is_exceeded ? (
                <div className="rounded-2xl border border-emerald-100 bg-emerald-50 p-4">
                  <p className="text-xs font-extrabold text-emerald-900">Conseil</p>
                  <p className="mt-1 text-sm text-emerald-950">
                    Visez environ{" "}
                    <span className="font-bold">{formatMoney(adviceDaily)} DT/jour</span> pour tenir le
                    budget jusqu&apos;au{" "}
                    {parseDay(budget.end_date).toLocaleDateString("fr-FR", {
                      day: "numeric",
                      month: "long",
                    })}
                    .
                  </p>
                </div>
              ) : null}
            </section>

            <section className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm">
              <h2 className="mb-3 text-sm font-extrabold text-[#111827]">Historique des mois</h2>
              {monthlyHistory.length === 0 ? (
                <p className="text-xs text-neutral-500">Pas encore assez d&apos;historique.</p>
              ) : (
                <ul className="space-y-3">
                  {monthlyHistory.map((row) => {
                    const badgeGreen = row.pct < 80;
                    return (
                      <li key={row.key} className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-neutral-800">{row.label}</span>
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-bold tabular-nums text-neutral-700">
                            {formatMoney(row.spent)} DT
                          </span>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                              badgeGreen
                                ? "bg-emerald-100 text-emerald-900"
                                : row.pct >= 100
                                  ? "bg-red-100 text-red-800"
                                  : "bg-orange-100 text-orange-900"
                            }`}
                          >
                            {row.pct}%
                          </span>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>

            <section className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm">
              <h2 className="mb-3 text-sm font-extrabold text-[#111827]">Paramètres du budget</h2>
              <dl className="divide-y divide-neutral-100 text-sm">
                <div className="flex justify-between py-2">
                  <dt className="text-neutral-500">Catégorie</dt>
                  <dd className="font-semibold text-neutral-900">{name}</dd>
                </div>
                <div className="flex justify-between py-2">
                  <dt className="text-neutral-500">Limite</dt>
                  <dd className="font-semibold text-neutral-900">
                    {formatMoney(budget.amount_limit)} DT
                  </dd>
                </div>
                <div className="flex justify-between py-2">
                  <dt className="text-neutral-500">Période</dt>
                  <dd className="font-semibold text-neutral-900">{periodLabel(budget.period)}</dd>
                </div>
                <div className="flex justify-between py-2">
                  <dt className="text-neutral-500">Alerte 80%</dt>
                  <dd className="font-semibold text-emerald-700">Activée</dd>
                </div>
                <div className="flex justify-between py-2">
                  <dt className="text-neutral-500">Alerte dépassement</dt>
                  <dd className="font-semibold text-emerald-700">Activée</dd>
                </div>
              </dl>
            </section>
          </div>
        </div>
      </div>
    </main>
  );
}

function DetailsFallback() {
  return (
    <main className="min-h-screen bg-[#f3f4f6] px-4 py-10">
      <p className="text-center text-sm text-neutral-600">Chargement…</p>
    </main>
  );
}

export default function BudgetDetailsPage() {
  return (
    <Suspense fallback={<DetailsFallback />}>
      <BudgetDetailsInner />
    </Suspense>
  );
}
