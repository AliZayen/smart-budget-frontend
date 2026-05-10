"use client";

import Link from "next/link";
import { type ReactElement, useEffect, useMemo, useState } from "react";
import {
  type Budget,
  type Category,
  getBudgetsRequest,
  getCategoriesRequest,
} from "@/lib/api";

function formatMoney(value: string): string {
  const amount = Number.parseFloat(value || "0");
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

function titleMonthYear(budgets: Budget[]): string {
  const anchor =
    budgets.length > 0 ? new Date(budgets[0].start_date + "T12:00:00") : new Date();
  const raw = anchor.toLocaleDateString("fr-FR", { month: "long", year: "numeric" });
  return raw.charAt(0).toUpperCase() + raw.slice(1);
}

function cardSubtitle(budget: Budget): string {
  const d = new Date(budget.start_date + "T12:00:00");
  const month = d.toLocaleDateString("fr-FR", { month: "long", year: "numeric" });
  return `${periodLabel(budget.period)} · ${month}`;
}

function spentAmount(budget: Budget): number {
  const limit = Number.parseFloat(budget.amount_limit || "0");
  const remaining = Number.parseFloat(budget.remaining_amount || "0");
  return Math.max(0, limit - remaining);
}

function progressNumber(budget: Budget): number {
  const n = Number.parseFloat(budget.progress || "0");
  if (Number.isFinite(n)) return n;
  return 0;
}

function barColor(budget: Budget): string {
  if (budget.is_exceeded) return "bg-red-500";
  const p = progressNumber(budget);
  if (p >= 80) return "bg-orange-400";
  return "bg-emerald-500";
}

export default function BudgetPage() {
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      setLoading(true);
      setError(null);
      try {
        const [list, cats] = await Promise.all([getBudgetsRequest(), getCategoriesRequest()]);
        setBudgets(list);
        setCategories(cats);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Impossible de charger les budgets.");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const categoryById = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);

  const exceededCount = useMemo(() => budgets.filter((b) => b.is_exceeded).length, [budgets]);

  return (
    <main className="min-h-screen bg-[#f3f4f6] px-4 py-8 text-neutral-900">
      <div className="mx-auto max-w-6xl">
        <header className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <Link
              href="/"
              className="mb-3 inline-flex h-9 w-9 items-center justify-center rounded-xl border border-neutral-200 bg-white text-lg text-neutral-600 shadow-sm hover:bg-neutral-50"
              aria-label="Retour"
            >
              ←
            </Link>
            <h1 className="text-2xl font-extrabold tracking-tight text-[#111827] md:text-3xl">
              Budgets — {titleMonthYear(budgets)}
            </h1>
            <p className="mt-1 text-sm font-medium text-neutral-500">
              {budgets.length} budget{budgets.length === 1 ? "" : "s"} actif
              {budgets.length === 1 ? "" : "s"}
              {exceededCount > 0 ? ` · ${exceededCount} dépassé${exceededCount > 1 ? "s" : ""}` : ""}
            </p>
          </div>
          <Link
            href="/budget/new"
            className="inline-flex h-11 items-center justify-center rounded-xl bg-[#2166E8] px-5 text-sm font-semibold text-white shadow-sm hover:bg-[#1854c7]"
          >
            Nouveau budget
          </Link>
        </header>

        {error ? (
          <p className="mb-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </p>
        ) : null}

        {loading ? (
          <p className="text-sm font-medium text-neutral-500">Chargement…</p>
        ) : budgets.length === 0 ? (
          <div className="rounded-2xl border border-neutral-200 bg-white p-10 text-center shadow-sm">
            <p className="text-neutral-600">Aucun budget actif pour le moment.</p>
            <Link
              href="/budget/new"
              className="mt-4 inline-flex text-sm font-semibold text-[#2166E8] hover:underline"
            >
              Créer un budget
            </Link>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {budgets.map((budget) => {
              const cat = categoryById.get(budget.category);
              const name = cat?.name ?? "Catégorie";
              const glyph = iconGlyph(cat?.icon ?? "tag");
              const tint = cat?.color ? `${cat.color}33` : "#e5e7eb";
              const spent = spentAmount(budget);
              const progress = progressNumber(budget);
              const remaining = Number.parseFloat(budget.remaining_amount || "0");
              const exceeded = budget.is_exceeded;

              let badge: ReactElement;
              if (exceeded) {
                badge = (
                  <span className="rounded-full bg-red-100 px-2.5 py-1 text-xs font-semibold text-red-700">
                    Dépassé
                  </span>
                );
              } else if (progress >= 80) {
                badge = (
                  <span className="inline-flex items-center gap-1 rounded-full bg-orange-100 px-2.5 py-1 text-xs font-semibold text-orange-800">
                    ⚠ {Math.round(progress)}%
                  </span>
                );
              } else {
                badge = (
                  <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-emerald-800">
                    OK
                  </span>
                );
              }

              const barPct = exceeded ? 100 : Math.min(100, progress);

              return (
                <Link
                  key={budget.id}
                  href={`/budget/details?id=${budget.id}`}
                  className={`block rounded-2xl border bg-white p-5 shadow-sm transition hover:shadow-md ${
                    exceeded ? "border-red-300 ring-1 ring-red-200" : "border-neutral-200"
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <div
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-lg"
                        style={{ backgroundColor: tint }}
                      >
                        {glyph}
                      </div>
                      <div className="min-w-0">
                        <p className="truncate font-bold text-[#111827]">{name}</p>
                        <p className="truncate text-xs font-medium text-neutral-500">
                          {cardSubtitle(budget)}
                        </p>
                      </div>
                    </div>
                    {badge}
                  </div>

                  <div className="mt-4 flex flex-wrap items-baseline gap-2">
                    <span
                      className={`text-2xl font-extrabold tabular-nums ${
                        exceeded ? "text-red-600" : "text-[#111827]"
                      }`}
                    >
                      {formatMoney(String(spent))} DT
                    </span>
                    <span className="text-sm font-medium text-neutral-500">
                      sur {formatMoney(budget.amount_limit)} DT
                    </span>
                  </div>

                  <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-neutral-100">
                    <div
                      className={`h-full rounded-full transition-all ${barColor(budget)}`}
                      style={{ width: `${barPct}%` }}
                    />
                  </div>

                  <div className="mt-2 flex justify-between text-xs font-medium">
                    <span className={exceeded ? "text-red-600" : "text-neutral-600"}>
                      {Math.round(progress)}% utilisé
                    </span>
                    <span className={exceeded ? "text-red-600" : "text-neutral-600"}>
                      {exceeded || remaining < 0
                        ? `${formatMoney(String(Math.abs(remaining)))} DT dépassé`
                        : `${formatMoney(String(remaining))} DT restant`}
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </main>
  );
}
