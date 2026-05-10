"use client";

import Link from "next/link";
import { Suspense, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  type BudgetPayload,
  type BudgetPeriod,
  type Category,
  createBudgetRequest,
  getBudgetRequest,
  getCategoriesRequest,
  updateBudgetRequest,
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

function periodLabel(period: BudgetPeriod): string {
  return period === "monthly" ? "Mensuel" : "Hebdomadaire";
}

function monthRangeFromStart(start: string): string {
  const d = new Date(start + "T12:00:00");
  const raw = d.toLocaleDateString("fr-FR", { month: "long", year: "numeric" });
  return raw.charAt(0).toUpperCase() + raw.slice(1);
}

function defaultMonthRange(): { start: string; end: string } {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();
  const start = new Date(year, month, 1);
  const end = new Date(year, month + 1, 0);
  return {
    start: start.toISOString().slice(0, 10),
    end: end.toISOString().slice(0, 10),
  };
}

function NewBudgetInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const editId = searchParams.get("id");

  const [categories, setCategories] = useState<Category[]>([]);
  const [categoryId, setCategoryId] = useState<string>("");
  const [amountLimit, setAmountLimit] = useState("");
  const [period, setPeriod] = useState<BudgetPeriod>("monthly");
  const [startDate, setStartDate] = useState(() => defaultMonthRange().start);
  const [endDate, setEndDate] = useState(() => defaultMonthRange().end);
  const [alert80, setAlert80] = useState(true);
  const [alertOver, setAlertOver] = useState(true);
  const [emailRecap, setEmailRecap] = useState(false);

  const [loadingInit, setLoadingInit] = useState(!!editId);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      try {
        const list = await getCategoriesRequest();
        const expenses = list.filter((c) => c.type === "expense");
        setCategories(expenses);
        if (!editId && !categoryId && expenses.length > 0) {
          setCategoryId(expenses[0].id);
        }
      } catch {
        /* keep form */
      }
    })();
  }, [editId, categoryId]);

  useEffect(() => {
    if (!editId) return;
    void (async () => {
      queueMicrotask(() => {
        setLoadingInit(true);
        setError(null);
      });
      try {
        const b = await getBudgetRequest(editId);
        setCategoryId(b.category);
        setAmountLimit(Number.parseFloat(b.amount_limit || "0").toString());
        setPeriod(b.period);
        setStartDate(b.start_date);
        setEndDate(b.end_date);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Budget introuvable.");
      } finally {
        setLoadingInit(false);
      }
    })();
  }, [editId]);

  const selectedCategory = useMemo(
    () => categories.find((c) => c.id === categoryId),
    [categories, categoryId],
  );

  const previewLimit = Number.parseFloat(amountLimit || "0") || 0;
  const previewProgress = 0;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!categoryId) {
      setError("Choisissez une catégorie.");
      return;
    }
    setSaving(true);
    setError(null);
    const payload: BudgetPayload = {
      category: categoryId,
      amount_limit: Number.parseFloat(amountLimit || "0").toFixed(2),
      period,
      start_date: startDate,
      end_date: endDate,
    };
    try {
      if (editId) {
        await updateBudgetRequest(editId, payload);
      } else {
        await createBudgetRequest(payload);
      }
      router.push("/budget");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Enregistrement impossible.");
    } finally {
      setSaving(false);
    }
  }

  if (loadingInit) {
    return (
      <main className="min-h-screen bg-[#f3f4f6] px-4 py-10">
        <p className="text-center text-sm text-neutral-600">Chargement…</p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#f3f4f6] px-4 py-8 text-neutral-900">
      <div className="mx-auto max-w-6xl">
        <div className="mb-6 flex flex-wrap items-start gap-4">
          <Link
            href="/budget"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-neutral-200 bg-white text-lg text-neutral-600 shadow-sm hover:bg-neutral-50"
            aria-label="Retour"
          >
            ←
          </Link>
          <div>
            <h1 className="text-2xl font-extrabold text-[#111827]">
              {editId ? "Modifier le budget" : "Nouveau budget"}
            </h1>
            <p className="mt-1 text-sm font-medium text-neutral-500">
              Définissez un plafond de dépenses par catégorie
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
            <div className="space-y-6">
              <section className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm md:p-6">
                <div className="mb-4 flex items-center gap-2 text-sm font-bold text-[#111827]">
                  <span className="text-lg">🏷</span>
                  Catégorie
                </div>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {categories.map((cat) => {
                    const selected = cat.id === categoryId;
                    const tint = cat.color ? `${cat.color}22` : "#f3f4f6";
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setCategoryId(cat.id)}
                        className={`flex flex-col items-start gap-2 rounded-xl border px-3 py-3 text-left transition ${
                          selected
                            ? "border-[#2166E8] bg-[#eff6ff] ring-2 ring-[#2166E8]/30"
                            : "border-neutral-200 bg-white hover:bg-neutral-50"
                        }`}
                      >
                        <span
                          className="flex h-10 w-10 items-center justify-center rounded-lg text-lg"
                          style={{ backgroundColor: tint }}
                        >
                          {iconGlyph(cat.icon)}
                        </span>
                        <span className="text-sm font-semibold text-[#111827]">{cat.name}</span>
                      </button>
                    );
                  })}
                </div>
                {categories.length === 0 ? (
                  <p className="mt-2 text-sm text-neutral-500">
                    Aucune catégorie de dépense.{" "}
                    <Link href="/categories" className="font-semibold text-[#2166E8] hover:underline">
                      Créez-en une
                    </Link>
                  </p>
                ) : null}
              </section>

              <section className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm md:p-6">
                <div className="mb-4 flex items-center gap-2 text-sm font-bold text-[#111827]">
                  <span className="text-lg">$</span>
                  Plafond &amp; période
                </div>
                <label className="block">
                  <span className="mb-2 block text-xs font-semibold uppercase tracking-wide text-neutral-500">
                    Montant limite
                  </span>
                  <div className="relative">
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      required
                      value={amountLimit}
                      onChange={(e) => setAmountLimit(e.target.value)}
                      className="h-12 w-full rounded-xl border border-neutral-300 pr-14 pl-4 text-sm font-semibold text-neutral-800 outline-none focus:ring-2 focus:ring-[#2166E8]"
                      placeholder="0,00"
                    />
                    <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-sm font-semibold text-neutral-400">
                      DT
                    </span>
                  </div>
                  <p className="mt-2 flex items-center gap-1 text-xs text-neutral-500">
                    <span aria-hidden>ⓘ</span>
                    Montant en dinars tunisiens
                  </p>
                </label>

                <div className="mt-5">
                  <span className="mb-2 block text-xs font-semibold uppercase tracking-wide text-neutral-500">
                    Période de renouvellement
                  </span>
                  <div className="grid grid-cols-2 overflow-hidden rounded-xl border border-neutral-200">
                    {(["weekly", "monthly"] as const).map((p) => (
                      <button
                        key={p}
                        type="button"
                        onClick={() => setPeriod(p)}
                        className={`h-11 text-sm font-bold ${
                          period === p
                            ? "bg-[#2166E8] text-white"
                            : "bg-white text-neutral-500 hover:bg-neutral-50"
                        }`}
                      >
                        {p === "weekly" ? "Hebdomadaire" : "Mensuel"}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="mt-5 grid gap-3 sm:grid-cols-2">
                  <label className="block">
                    <span className="mb-2 block text-xs font-semibold text-neutral-700">
                      Date de début
                    </span>
                    <input
                      type="date"
                      required
                      value={startDate}
                      onChange={(e) => setStartDate(e.target.value)}
                      className="h-12 w-full rounded-xl border border-neutral-300 px-3 text-sm font-semibold text-neutral-700 outline-none focus:ring-2 focus:ring-[#2166E8]"
                    />
                  </label>
                  <label className="block">
                    <span className="mb-2 block text-xs font-semibold text-neutral-700">
                      Date de fin
                    </span>
                    <input
                      type="date"
                      required
                      value={endDate}
                      onChange={(e) => setEndDate(e.target.value)}
                      className="h-12 w-full rounded-xl border border-neutral-300 px-3 text-sm font-semibold text-neutral-700 outline-none focus:ring-2 focus:ring-[#2166E8]"
                    />
                  </label>
                </div>
              </section>

              <section className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm md:p-6">
                <div className="mb-4 flex items-center gap-2 text-sm font-bold text-[#111827]">
                  <span className="text-lg">🔔</span>
                  Alertes
                </div>
                <ul className="divide-y divide-neutral-100">
                  <li className="flex items-center justify-between gap-3 py-3 first:pt-0">
                    <div className="flex items-center gap-3">
                      <span className="text-lg text-[#2166E8]">⚠</span>
                      <span className="text-sm font-medium text-neutral-800">
                        Alerte à 80% du budget
                      </span>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={alert80}
                      onClick={() => setAlert80((v) => !v)}
                      className={`relative h-7 w-12 rounded-full transition ${
                        alert80 ? "bg-[#2166E8]" : "bg-neutral-200"
                      }`}
                    >
                      <span
                        className={`absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition ${
                          alert80 ? "left-6" : "left-1"
                        }`}
                      />
                    </button>
                  </li>
                  <li className="flex items-center justify-between gap-3 py-3">
                    <div className="flex items-center gap-3">
                      <span className="text-lg text-neutral-600">🔔</span>
                      <span className="text-sm font-medium text-neutral-800">
                        Alerte si budget dépassé
                      </span>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={alertOver}
                      onClick={() => setAlertOver((v) => !v)}
                      className={`relative h-7 w-12 rounded-full transition ${
                        alertOver ? "bg-[#2166E8]" : "bg-neutral-200"
                      }`}
                    >
                      <span
                        className={`absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition ${
                          alertOver ? "left-6" : "left-1"
                        }`}
                      />
                    </button>
                  </li>
                  <li className="flex items-center justify-between gap-3 py-3 last:pb-0">
                    <div className="flex items-center gap-3">
                      <span className="text-lg text-neutral-600">✉</span>
                      <span className="text-sm font-medium text-neutral-800">
                        Récapitulatif email en fin de période
                      </span>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={emailRecap}
                      onClick={() => setEmailRecap((v) => !v)}
                      className={`relative h-7 w-12 rounded-full transition ${
                        emailRecap ? "bg-[#2166E8]" : "bg-neutral-200"
                      }`}
                    >
                      <span
                        className={`absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition ${
                          emailRecap ? "left-6" : "left-1"
                        }`}
                      />
                    </button>
                  </li>
                </ul>
              </section>
            </div>

            <div className="space-y-6">
              <section className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm md:p-6">
                <div className="mb-4 flex items-center gap-2 text-sm font-bold text-[#111827]">
                  <span className="text-lg">👁</span>
                  Aperçu du budget
                </div>
                {selectedCategory ? (
                  <>
                    <div className="flex items-center gap-3">
                      <div
                        className="flex h-12 w-12 items-center justify-center rounded-xl text-xl"
                        style={{
                          backgroundColor: selectedCategory.color
                            ? `${selectedCategory.color}33`
                            : "#f3f4f6",
                        }}
                      >
                        {iconGlyph(selectedCategory.icon)}
                      </div>
                      <div>
                        <p className="font-bold text-[#111827]">{selectedCategory.name}</p>
                        <p className="text-xs font-medium text-neutral-500">
                          {periodLabel(period)} · {monthRangeFromStart(startDate)}
                        </p>
                      </div>
                    </div>
                    <div className="mt-6 text-center">
                      <p className="text-3xl font-extrabold tabular-nums text-[#111827]">
                        {formatMoney("0")} DT
                      </p>
                      <p className="text-sm font-medium text-neutral-500">
                        sur {formatMoney(String(previewLimit || 0))} DT
                      </p>
                    </div>
                    <div className="mt-4">
                      <div className="mb-1 flex justify-between text-xs font-semibold text-neutral-500">
                        <span>{previewProgress}% utilisé</span>
                        <span>{formatMoney(String(previewLimit || 0))} DT restant</span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-neutral-100">
                        <div
                          className="h-full rounded-full bg-[#2166E8]"
                          style={{ width: `${previewProgress}%` }}
                        />
                      </div>
                    </div>
                    <div className="mt-5 grid grid-cols-3 gap-2 text-center">
                      <div className="rounded-xl bg-neutral-50 px-2 py-3">
                        <p className="text-lg font-extrabold tabular-nums text-[#111827]">
                          {formatMoney(String(previewLimit || 0))}
                        </p>
                        <p className="text-[10px] font-semibold uppercase tracking-wide text-neutral-500">
                          Limite (DT)
                        </p>
                      </div>
                      <div className="rounded-xl bg-neutral-50 px-2 py-3">
                        <p className="text-lg font-extrabold tabular-nums text-[#111827]">
                          {formatMoney("0")}
                        </p>
                        <p className="text-[10px] font-semibold uppercase tracking-wide text-neutral-500">
                          Dépensé
                        </p>
                      </div>
                      <div className="rounded-xl bg-neutral-50 px-2 py-3">
                        <p className="text-lg font-extrabold tabular-nums text-[#111827]">
                          {Math.max(
                            1,
                            Math.round(
                              (new Date(endDate).getTime() - new Date(startDate).getTime()) /
                                86400000,
                            ) + 1,
                          )}
                        </p>
                        <p className="text-[10px] font-semibold uppercase tracking-wide text-neutral-500">
                          Jours
                        </p>
                      </div>
                    </div>
                  </>
                ) : (
                  <p className="text-sm text-neutral-500">Sélectionnez une catégorie.</p>
                )}
              </section>

              <section className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm md:p-6">
                <div className="mb-3 flex items-center gap-2 text-sm font-bold text-[#111827]">
                  <span className="text-lg">ⓘ</span>
                  Informations
                </div>
                <ul className="list-disc space-y-2 pl-4 text-sm text-neutral-600">
                  <li>Le budget se renouvelle automatiquement selon la période choisie.</li>
                  <li>Les transactions sont suivies automatiquement pour la catégorie.</li>
                  <li>Vous pourrez modifier ou supprimer ce budget plus tard.</li>
                </ul>
              </section>
            </div>
          </div>

          {error ? (
            <p className="mt-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </p>
          ) : null}

          <div className="mt-8 flex flex-wrap justify-end gap-3">
            <Link
              href="/budget"
              className="inline-flex h-11 items-center rounded-xl border border-neutral-300 px-5 text-sm font-semibold text-neutral-700 hover:bg-neutral-50"
            >
              Annuler
            </Link>
            <button
              type="submit"
              disabled={saving || !categoryId || categories.length === 0}
              className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#2166E8] px-5 text-sm font-semibold text-white hover:bg-[#1854c7] disabled:opacity-50"
            >
              ✓ {editId ? "Mettre à jour" : "Créer le budget"}
            </button>
          </div>
        </form>
      </div>
    </main>
  );
}

function NewBudgetFallback() {
  return (
    <main className="min-h-screen bg-[#f3f4f6] px-4 py-10">
      <p className="text-center text-sm text-neutral-600">Chargement…</p>
    </main>
  );
}

export default function NewBudgetPage() {
  return (
    <Suspense fallback={<NewBudgetFallback />}>
      <NewBudgetInner />
    </Suspense>
  );
}
