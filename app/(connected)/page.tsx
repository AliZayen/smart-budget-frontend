"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  type Budget,
  type Category,
  type Transaction,
  getBudgetsRequest,
  getCategoriesRequest,
  getTransactionsBalanceRequest,
  getTransactionsRequest,
} from "@/lib/api";

function formatMoney(value: string | number): string {
  const n = typeof value === "number" ? value : Number.parseFloat(value || "0");
  return n.toLocaleString("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function currentMonthRange(): { from: string; to: string } {
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth(), 1);
  const end = new Date(now.getFullYear(), now.getMonth() + 1, 0);
  return {
    from: start.toISOString().slice(0, 10),
    to: end.toISOString().slice(0, 10),
  };
}

function monthsBackRange(months: number): { from: string; to: string } {
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth() - (months - 1), 1);
  const end = new Date(now.getFullYear(), now.getMonth() + 1, 0);
  return {
    from: start.toISOString().slice(0, 10),
    to: end.toISOString().slice(0, 10),
  };
}

function monthKey(isoDate: string): string {
  return isoDate.slice(0, 7);
}

function monthLabelShort(isoMonth: string): string {
  const [y, m] = isoMonth.split("-").map(Number);
  const d = new Date(y, (m ?? 1) - 1, 1);
  return d.toLocaleDateString("fr-FR", { month: "short" });
}

function iconGlyph(icon: string): string {
  const map: Record<string, string> = {
    food: "🛒",
    briefcase: "💼",
    transport: "🚗",
    bolt: "⚡",
    game: "🎮",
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

export default function HomeDashboardPage() {
  const [balance, setBalance] = useState<string | null>(null);
  const [monthTxs, setMonthTxs] = useState<Transaction[]>([]);
  const [historyTxs, setHistoryTxs] = useState<Transaction[]>([]);
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      setLoading(true);
      setError(null);
      const month = currentMonthRange();
      const hist = monthsBackRange(6);
      try {
        const [bal, mTxs, hTxs, bud, cats] = await Promise.all([
          getTransactionsBalanceRequest(),
          getTransactionsRequest({ date_from: month.from, date_to: month.to }),
          getTransactionsRequest({ date_from: hist.from, date_to: hist.to }),
          getBudgetsRequest().catch(() => [] as Budget[]),
          getCategoriesRequest().catch(() => [] as Category[]),
        ]);
        setBalance(bal.balance);
        setMonthTxs(mTxs);
        setHistoryTxs(hTxs);
        setBudgets(bud);
        setCategories(cats);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Impossible de charger le tableau de bord.",
        );
        setBalance(null);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const categoryById = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);

  const monthTotals = useMemo(() => {
    let income = 0;
    let expense = 0;
    for (const t of monthTxs) {
      const amount = Number.parseFloat(t.amount || "0");
      if (t.type === "income") income += amount;
      else expense += amount;
    }
    return { income, expense, net: income - expense };
  }, [monthTxs]);

  const lastTransactions = useMemo(() => {
    return [...historyTxs]
      .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0))
      .slice(0, 8);
  }, [historyTxs]);

  const monthlyEvolution = useMemo(() => {
    const keys: string[] = [];
    const now = new Date();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      keys.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`);
    }
    const incomeByMonth = new Map<string, number>();
    const expenseByMonth = new Map<string, number>();
    for (const t of historyTxs) {
      const key = monthKey(t.date);
      const amount = Number.parseFloat(t.amount || "0");
      if (t.type === "income") {
        incomeByMonth.set(key, (incomeByMonth.get(key) ?? 0) + amount);
      } else {
        expenseByMonth.set(key, (expenseByMonth.get(key) ?? 0) + amount);
      }
    }
    return keys.map((k) => ({
      key: k,
      label: monthLabelShort(k),
      income: incomeByMonth.get(k) ?? 0,
      expense: expenseByMonth.get(k) ?? 0,
    }));
  }, [historyTxs]);

  const maxEvolution = useMemo(() => {
    let m = 1;
    for (const row of monthlyEvolution) {
      m = Math.max(m, row.income, row.expense);
    }
    return m;
  }, [monthlyEvolution]);

  const expenseByCategory = useMemo(() => {
    const map = new Map<string, number>();
    for (const t of monthTxs) {
      if (t.type !== "expense") continue;
      const key = t.category ?? "_none";
      map.set(key, (map.get(key) ?? 0) + Number.parseFloat(t.amount || "0"));
    }
    const rows = Array.from(map.entries())
      .map(([id, total]) => ({
        id,
        total,
        name: id === "_none" ? "Sans catégorie" : categoryById.get(id)?.name ?? "Catégorie",
        color: id === "_none" ? "#9ca3af" : categoryById.get(id)?.color ?? "#2166E8",
      }))
      .sort((a, b) => b.total - a.total);
    return rows;
  }, [monthTxs, categoryById]);

  const maxCategorySpend = useMemo(() => {
    if (expenseByCategory.length === 0) return 1;
    return Math.max(...expenseByCategory.map((r) => r.total));
  }, [expenseByCategory]);

  const monthTitle = useMemo(() => {
    const raw = new Date().toLocaleDateString("fr-FR", { month: "long", year: "numeric" });
    return raw.charAt(0).toUpperCase() + raw.slice(1);
  }, []);

  const balanceNum = Number.parseFloat(balance ?? "0");
  const isAuthError =
    error?.toLowerCase().includes("authentication") ||
    error?.toLowerCase().includes("sign in");

  return (
    <main className="min-h-screen bg-[#f3f4f6] px-4 py-8 text-neutral-900">
      <div className="mx-auto max-w-7xl">
        <header className="mb-8 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-[#111827] md:text-3xl">
              Tableau de bord
            </h1>
            <p className="mt-1 text-sm font-medium text-neutral-500">{monthTitle}</p>
          </div>
        </header>

        {error ? (
          <div className="mb-6 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            {error}
            {isAuthError ? (
              <Link
                href="/auth/sign-in"
                className="ml-2 font-semibold text-red-900 underline"
              >
                Se connecter
              </Link>
            ) : null}
          </div>
        ) : null}

        {loading ? (
          <p className="text-sm font-medium text-neutral-500">Chargement du tableau de bord…</p>
        ) : null}

        {!loading && !error ? (
          <>
            <section className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <div className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm">
                <p className="text-xs font-semibold uppercase tracking-wide text-neutral-500">
                  Solde actuel
                </p>
                <p
                  className={`mt-2 text-3xl font-extrabold tabular-nums ${
                    balanceNum < 0 ? "text-red-600" : "text-[#111827]"
                  }`}
                >
                  {formatMoney(balanceNum)} DT
                </p>
                <p className="mt-1 text-xs text-neutral-500">Selon vos transactions</p>
              </div>
              <div className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm">
                <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">
                  Revenus du mois
                </p>
                <p className="mt-2 text-3xl font-extrabold tabular-nums text-emerald-700">
                  {formatMoney(monthTotals.income)} DT
                </p>
              </div>
              <div className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm">
                <p className="text-xs font-semibold uppercase tracking-wide text-red-700">
                  Dépenses du mois
                </p>
                <p className="mt-2 text-3xl font-extrabold tabular-nums text-red-700">
                  {formatMoney(monthTotals.expense)} DT
                </p>
              </div>
              <div className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm">
                <p className="text-xs font-semibold uppercase tracking-wide text-neutral-500">
                  Bénéfice net (mois)
                </p>
                <p
                  className={`mt-2 text-3xl font-extrabold tabular-nums ${
                    monthTotals.net >= 0 ? "text-[#2166E8]" : "text-red-600"
                  }`}
                >
                  {monthTotals.net >= 0 ? "+" : ""}
                  {formatMoney(monthTotals.net)} DT
                </p>
                <p className="mt-1 text-xs text-neutral-500">Revenus − dépenses</p>
              </div>
            </section>

            <div className="grid gap-6 lg:grid-cols-3">
              <section className="lg:col-span-2 space-y-6">
                <div className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm md:p-6">
                  <div className="mb-4 flex items-center justify-between">
                    <h2 className="text-sm font-extrabold text-[#111827]">
                      Revenus vs dépenses (6 mois)
                    </h2>
                    <span className="flex gap-3 text-xs">
                      <span className="inline-flex items-center gap-1">
                        <span className="h-2 w-2 rounded-sm bg-emerald-500" /> Revenus
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <span className="h-2 w-2 rounded-sm bg-red-400" /> Dépenses
                      </span>
                    </span>
                  </div>
                  <div className="flex h-52 items-end justify-between gap-2 border-b border-neutral-100 pb-2 pt-4">
                    {monthlyEvolution.map((row) => (
                      <div key={row.key} className="flex flex-1 flex-col items-center gap-2">
                        <div className="flex h-40 w-full max-w-[52px] items-end justify-center gap-1">
                          <div
                            className="w-2/5 max-w-[22px] rounded-t-md bg-emerald-500"
                            style={{
                              height: `${Math.max(4, (row.income / maxEvolution) * 100)}%`,
                              minHeight: row.income > 0 ? 8 : 4,
                            }}
                            title={`Revenus ${formatMoney(row.income)}`}
                          />
                          <div
                            className="w-2/5 max-w-[22px] rounded-t-md bg-red-400"
                            style={{
                              height: `${Math.max(4, (row.expense / maxEvolution) * 100)}%`,
                              minHeight: row.expense > 0 ? 8 : 4,
                            }}
                            title={`Dépenses ${formatMoney(row.expense)}`}
                          />
                        </div>
                        <span className="text-[10px] font-semibold capitalize text-neutral-500">
                          {row.label}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm md:p-6">
                  <h2 className="mb-4 text-sm font-extrabold text-[#111827]">
                    Dépenses par catégorie (mois en cours)
                  </h2>
                  {expenseByCategory.length === 0 ? (
                    <p className="text-sm text-neutral-500">Aucune dépense ce mois-ci.</p>
                  ) : (
                    <ul className="space-y-4">
                      {expenseByCategory.slice(0, 8).map((row) => (
                        <li key={row.id}>
                          <div className="mb-1 flex justify-between text-xs font-semibold">
                            <span className="text-neutral-700">{row.name}</span>
                            <span className="tabular-nums text-neutral-900">
                              {formatMoney(row.total)} DT
                            </span>
                          </div>
                          <div className="h-2.5 overflow-hidden rounded-full bg-neutral-100">
                            <div
                              className="h-full rounded-full transition-all"
                              style={{
                                width: `${(row.total / maxCategorySpend) * 100}%`,
                                backgroundColor: row.color,
                              }}
                            />
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </section>

              <aside className="space-y-6">
                <div className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm">
                  <div className="mb-4 flex items-center justify-between">
                    <h2 className="text-sm font-extrabold text-[#111827]">Budgets actifs</h2>
                    <Link
                      href="/budget"
                      className="text-xs font-semibold text-[#2166E8] hover:underline"
                    >
                      Tout voir
                    </Link>
                  </div>
                  {budgets.length === 0 ? (
                    <p className="text-sm text-neutral-500">Aucun budget pour cette période.</p>
                  ) : (
                    <ul className="space-y-4">
                      {budgets.slice(0, 5).map((b) => {
                        const cat = categoryById.get(b.category);
                        const progress = Number.parseFloat(b.progress || "0");
                        const limit = Number.parseFloat(b.amount_limit || "0");
                        const spent = Math.max(0, limit - Number.parseFloat(b.remaining_amount || "0"));
                        const barColor = b.is_exceeded
                          ? "bg-red-500"
                          : progress >= 80
                            ? "bg-orange-400"
                            : "bg-emerald-500";
                        const pct = b.is_exceeded ? 100 : Math.min(100, progress);
                        return (
                          <li key={b.id}>
                            <Link
                              href={`/budget/details?id=${b.id}`}
                              className="block rounded-xl hover:bg-neutral-50"
                            >
                              <div className="flex items-center gap-2">
                                <span
                                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-sm"
                                  style={{
                                    backgroundColor: cat?.color ? `${cat.color}33` : "#f3f4f6",
                                  }}
                                >
                                  {iconGlyph(cat?.icon ?? "tag")}
                                </span>
                                <div className="min-w-0 flex-1">
                                  <p className="truncate text-xs font-bold text-[#111827]">
                                    {cat?.name ?? "Budget"}
                                  </p>
                                  <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-neutral-100">
                                    <div
                                      className={`h-full rounded-full ${barColor}`}
                                      style={{ width: `${pct}%` }}
                                    />
                                  </div>
                                </div>
                                <span className="text-[10px] font-bold text-neutral-500">
                                  {Math.round(progress)}%
                                </span>
                              </div>
                              <p className="mt-1 pl-10 text-[10px] text-neutral-500">
                                {formatMoney(spent)} / {formatMoney(b.amount_limit)} DT
                              </p>
                            </Link>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>

                <div className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm">
                  <div className="mb-4">
                    <h2 className="text-sm font-extrabold text-[#111827]">Répartition du mois</h2>
                    <p className="mt-1 text-xs text-neutral-500">
                      Volume des mouvements (revenus + dépenses)
                    </p>
                  </div>
                  {monthTotals.income + monthTotals.expense <= 0 ? (
                    <p className="text-sm text-neutral-500">Pas encore de mouvements.</p>
                  ) : (
                    <>
                      <div className="flex h-4 overflow-hidden rounded-full bg-neutral-100">
                        {monthTotals.income > 0 ? (
                          <div
                            className="bg-emerald-500 transition-all"
                            style={{
                              width: `${
                                (monthTotals.income /
                                  (monthTotals.income + monthTotals.expense)) *
                                100
                              }%`,
                            }}
                            title={`Revenus ${formatMoney(monthTotals.income)} DT`}
                          />
                        ) : null}
                        {monthTotals.expense > 0 ? (
                          <div
                            className="bg-red-400 transition-all"
                            style={{
                              width: `${
                                (monthTotals.expense /
                                  (monthTotals.income + monthTotals.expense)) *
                                100
                              }%`,
                            }}
                            title={`Dépenses ${formatMoney(monthTotals.expense)} DT`}
                          />
                        ) : null}
                      </div>
                      <div className="mt-3 space-y-2 text-xs">
                        <div className="flex justify-between font-semibold text-emerald-700">
                          <span>Revenus</span>
                          <span className="tabular-nums">{formatMoney(monthTotals.income)} DT</span>
                        </div>
                        <div className="flex justify-between font-semibold text-red-600">
                          <span>Dépenses</span>
                          <span className="tabular-nums">{formatMoney(monthTotals.expense)} DT</span>
                        </div>
                      </div>
                    </>
                  )}
                </div>
              </aside>
            </div>

            <section className="mt-6 rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm md:p-6">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-sm font-extrabold text-[#111827]">Dernières transactions</h2>
                <Link
                  href="/transactions"
                  className="text-xs font-semibold text-[#2166E8] hover:underline"
                >
                  Voir tout
                </Link>
              </div>
              {lastTransactions.length === 0 ? (
                <p className="text-sm text-neutral-500">Aucune transaction récente.</p>
              ) : (
                <ul className="divide-y divide-neutral-100">
                  {lastTransactions.map((t) => {
                    const cat = t.category ? categoryById.get(t.category) : null;
                    const isInc = t.type === "income";
                    return (
                      <li key={t.id} className="flex items-center gap-3 py-3 first:pt-0">
                        <div
                          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm"
                          style={{
                            backgroundColor: cat?.color ? `${cat.color}33` : "#f3f4f6",
                          }}
                        >
                          {iconGlyph(cat?.icon ?? "tag")}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-semibold text-[#111827]">{t.description}</p>
                          <p className="text-xs text-neutral-500">
                            {new Date(t.date + "T12:00:00").toLocaleDateString("fr-FR", {
                              day: "numeric",
                              month: "long",
                              year: "numeric",
                            })}
                            {cat ? ` · ${cat.name}` : ""}
                          </p>
                        </div>
                        <span
                          className={`shrink-0 text-sm font-bold tabular-nums ${
                            isInc ? "text-emerald-600" : "text-red-600"
                          }`}
                        >
                          {isInc ? "+" : "−"}
                          {formatMoney(t.amount)} DT
                        </span>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          </>
        ) : null}
      </div>
    </main>
  );
}
