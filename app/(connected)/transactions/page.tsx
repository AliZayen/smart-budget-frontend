"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  type Category,
  type Transaction,
  type TransactionType,
  deleteTransactionRequest,
  exportTransactionsCsvRequest,
  getCategoriesRequest,
  getTransactionsBalanceRequest,
  getTransactionsRequest,
  getTransactionsSummaryRequest,
  updateTransactionRequest,
} from "@/lib/api";

type Filters = {
  type: "" | TransactionType;
  category: string;
  search: string;
  thisMonth: boolean;
};

type EditDraft = {
  id: string;
  amount: string;
  type: TransactionType;
  description: string;
  date: string;
  category: string | null;
};

function formatMoney(value: string): string {
  const amount = Number.parseFloat(value || "0");
  return amount.toLocaleString("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function iconGlyph(icon: string): string {
  const map: Record<string, string> = {
    food: "🍽",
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
  return map[icon] ?? "•";
}

function monthRange(): { from: string; to: string } {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();
  const start = new Date(year, month, 1);
  const end = new Date(year, month + 1, 0);
  return {
    from: start.toISOString().slice(0, 10),
    to: end.toISOString().slice(0, 10),
  };
}

export default function TransactionsPage() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [filters, setFilters] = useState<Filters>({
    type: "",
    category: "",
    search: "",
    thisMonth: false,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [summary, setSummary] = useState<{ income: string; expense: string; balance: string }>({
    income: "0.00",
    expense: "0.00",
    balance: "0.00",
  });
  const [editDraft, setEditDraft] = useState<EditDraft | null>(null);
  const [savingEdit, setSavingEdit] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const refreshTransactions = useCallback(async () => {
    queueMicrotask(() => {
      setLoading(true);
      setError(null);
    });
    try {
      const extra = filters.thisMonth ? monthRange() : null;
      const data = await getTransactionsRequest({
        ...(filters.type ? { type: filters.type } : {}),
        ...(filters.category ? { category: filters.category } : {}),
        ...(extra ? { date_from: extra.from, date_to: extra.to } : {}),
      });
      setTransactions(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Impossible de charger les transactions.");
    } finally {
      setLoading(false);
    }
  }, [filters.category, filters.thisMonth, filters.type]);

  useEffect(() => {
    void (async () => {
      try {
        const loadedCategories = await getCategoriesRequest();
        setCategories(loadedCategories);
      } catch {
        // Keep table usable even if category labels fail to load.
      }
    })();
  }, []);

  useEffect(() => {
    queueMicrotask(() => {
      void refreshTransactions();
    });
  }, [refreshTransactions]);

  useEffect(() => {
    void (async () => {
      try {
        const [sum, balance] = await Promise.all([
          getTransactionsSummaryRequest("monthly"),
          getTransactionsBalanceRequest(),
        ]);
        const income = sum.summary.find((item) => item.type === "income")?.total ?? "0";
        const expense = sum.summary.find((item) => item.type === "expense")?.total ?? "0";
        setSummary({ income, expense, balance: balance.balance });
      } catch {
        // Optional widgets; ignore failures.
      }
    })();
  }, []);

  const categoryById = useMemo(() => {
    return new Map(categories.map((item) => [item.id, item]));
  }, [categories]);

  const displayed = useMemo(() => {
    if (!filters.search.trim()) return transactions;
    const query = filters.search.toLowerCase().trim();
    return transactions.filter((item) => {
      const categoryName = item.category ? categoryById.get(item.category)?.name ?? "" : "";
      return (
        item.description.toLowerCase().includes(query) ||
        categoryName.toLowerCase().includes(query)
      );
    });
  }, [transactions, filters.search, categoryById]);

  async function handleDelete(id: string) {
    setDeletingId(id);
    setError(null);
    try {
      await deleteTransactionRequest(id);
      setTransactions((prev) => prev.filter((item) => item.id !== id));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Suppression impossible.");
    } finally {
      setDeletingId(null);
    }
  }

  async function handleExport() {
    try {
      const blob = await exportTransactionsCsvRequest();
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = "transactions.csv";
      anchor.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Export impossible.");
    }
  }

  async function handleEditSave() {
    if (!editDraft) return;
    setSavingEdit(true);
    setError(null);
    try {
      const updated = await updateTransactionRequest(editDraft.id, {
        amount: Number.parseFloat(editDraft.amount || "0").toFixed(2),
        type: editDraft.type,
        description: editDraft.description.trim(),
        date: editDraft.date,
        category: editDraft.category,
      });
      setTransactions((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
      setEditDraft(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Mise à jour impossible.");
    } finally {
      setSavingEdit(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#f7f8fa] px-4 py-6 text-[#171717] md:px-6">
      <div className="mx-auto w-full max-w-6xl">
        <h1 className="mb-5 text-3xl font-extrabold">Transactions</h1>
        <div className="mb-4 grid gap-3 rounded-2xl border border-neutral-200 bg-white p-4 md:grid-cols-3">
          <SummaryTile label="Revenus (mois)" value={`+${formatMoney(summary.income)} DT`} tone="income" />
          <SummaryTile label="Dépenses (mois)" value={`-${formatMoney(summary.expense)} DT`} tone="expense" />
          <SummaryTile label="Balance" value={`${formatMoney(summary.balance)} DT`} tone="neutral" />
        </div>

        <div className="mb-4 flex flex-wrap gap-2">
          <input
            value={filters.search}
            onChange={(e) => setFilters((prev) => ({ ...prev, search: e.target.value }))}
            placeholder="Rechercher une transaction..."
            className="h-11 min-w-62.5 flex-1 rounded-xl border border-neutral-300 bg-white px-4 text-sm outline-none ring-[#2166E8] focus:ring-2"
          />

          <select
            value={filters.type}
            onChange={(e) =>
              setFilters((prev) => ({ ...prev, type: e.target.value as "" | TransactionType }))
            }
            className="h-11 rounded-xl border border-neutral-300 bg-white px-3 text-sm font-semibold"
          >
            <option value="">Type : Tous</option>
            <option value="income">Revenu</option>
            <option value="expense">Dépense</option>
          </select>

          <select
            value={filters.category}
            onChange={(e) => setFilters((prev) => ({ ...prev, category: e.target.value }))}
            className="h-11 rounded-xl border border-neutral-300 bg-white px-3 text-sm font-semibold"
          >
            <option value="">Catégorie</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setFilters((prev) => ({ ...prev, thisMonth: !prev.thisMonth }))}
            className={`h-11 rounded-xl border px-4 text-sm font-semibold ${
              filters.thisMonth
                ? "border-[#2166E8] bg-[#eaf1ff] text-[#1d4fd8]"
                : "border-neutral-300 bg-white"
            }`}
          >
            Ce mois
          </button>

          <button
            type="button"
            onClick={() => void handleExport()}
            className="h-11 rounded-xl border border-neutral-300 bg-white px-4 text-sm font-semibold"
          >
            Export
          </button>
          <Link
            href="/transactions/new"
            className="h-11 rounded-xl bg-[#2166E8] px-4 text-sm font-semibold text-white inline-flex items-center"
          >
            + Nouvelle transaction
          </Link>
        </div>

        {error ? (
          <p className="mb-3 rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </p>
        ) : null}

        <div className="overflow-hidden rounded-2xl border border-neutral-200 bg-white">
          <table className="w-full min-w-190 border-collapse">
            <thead className="bg-neutral-50 text-left text-sm text-neutral-600">
              <tr>
                <th className="px-4 py-3 font-semibold">Description</th>
                <th className="px-4 py-3 font-semibold">Catégorie</th>
                <th className="px-4 py-3 font-semibold">Date</th>
                <th className="px-4 py-3 font-semibold">Type</th>
                <th className="px-4 py-3 font-semibold">Montant</th>
                <th className="px-4 py-3 font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-4 py-6 text-sm text-neutral-600">
                    Chargement...
                  </td>
                </tr>
              ) : displayed.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-6 text-sm text-neutral-600">
                    Aucune transaction trouvée.
                  </td>
                </tr>
              ) : (
                displayed.map((tx) => {
                  const category = tx.category ? categoryById.get(tx.category) : undefined;
                  return (
                    <tr key={tx.id} className="border-t border-neutral-200">
                      <td className="px-4 py-4 text-lg font-bold leading-tight">{tx.description}</td>
                      <td className="px-4 py-4">
                        {category ? (
                          <span
                            className="inline-flex items-center gap-2 rounded-full px-3 py-1 text-sm font-semibold"
                            style={{ backgroundColor: category.color, color: "#1a1a1a" }}
                          >
                            <span>{iconGlyph(category.icon)}</span>
                            {category.name}
                          </span>
                        ) : (
                          <span className="text-sm text-neutral-500">Sans catégorie</span>
                        )}
                      </td>
                      <td className="px-4 py-4 text-sm font-semibold text-neutral-600">
                        {new Date(tx.date).toLocaleDateString("fr-FR")}
                      </td>
                      <td className="px-4 py-4">
                        <span
                          className={`inline-flex rounded-full px-3 py-1 text-sm font-semibold ${
                            tx.type === "income"
                              ? "bg-[#daf5e6] text-[#0a7a47]"
                              : "bg-[#ffe7ea] text-[#b21d2f]"
                          }`}
                        >
                          {tx.type === "income" ? "Revenu" : "Dépense"}
                        </span>
                      </td>
                      <td
                        className={`px-4 py-4 text-lg font-black ${
                          tx.type === "income" ? "text-[#079267]" : "text-[#e13a4a]"
                        }`}
                      >
                        {tx.type === "income" ? "+" : "-"}
                        {formatMoney(tx.amount)} DT
                      </td>
                      <td className="px-4 py-4">
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              setEditDraft({
                                id: tx.id,
                                amount: tx.amount,
                                type: tx.type,
                                description: tx.description,
                                date: tx.date,
                                category: tx.category,
                              })
                            }
                            className="rounded-lg border border-neutral-300 px-3 py-2 text-sm font-semibold hover:bg-neutral-50"
                          >
                            ✎
                          </button>
                          <button
                            type="button"
                            disabled={deletingId === tx.id}
                            onClick={() => void handleDelete(tx.id)}
                            className="rounded-lg border border-red-300 px-3 py-2 text-sm font-semibold text-red-600 hover:bg-red-50 disabled:opacity-60"
                          >
                            🗑
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {editDraft ? (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/25 px-4">
          <div className="w-full max-w-2xl rounded-3xl border border-neutral-200 bg-white p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-2xl font-extrabold">Modifier transaction</h2>
              <button
                type="button"
                onClick={() => setEditDraft(null)}
                className="rounded-lg border border-neutral-300 px-3 py-1 text-sm text-neutral-500"
              >
                ×
              </button>
            </div>
            <label htmlFor="type" className="mt-3 w-fit text-sm font-medium">Type</label>
            <select
              id="type"
              value={editDraft.type}
              onChange={(e) =>
                setEditDraft((prev) => (prev ? { ...prev, type: e.target.value as TransactionType } : prev))
              }
              className={`mb-3 w-full h-12 rounded-xl border border-neutral-300 px-4 text-lg font-semibold ${editDraft.type === "expense" ? "bg-[#ffe7ea] text-[#b21d2f]" : "bg-[#daf5e6] text-[#0a7a47]"} focus:ring-2 focus:ring-[#2166E8]`}
            >
              <option value="expense">Dépense</option>
              <option value="income">Revenu</option>
            </select>
            <div className="mb-3 grid gap-3 md:grid-cols-2">
              <div>
                <label htmlFor="amount" className="text-sm font-medium">Montant</label>
                <input
                  id="amount"
                  value={editDraft.amount}
                  onChange={(e) => setEditDraft((prev) => (prev ? { ...prev, amount: e.target.value } : prev))}
                  placeholder="Montant"
                  className="h-12 rounded-xl border border-neutral-300 px-4 text-lg font-semibold"
                />
              </div>
              <div>
                <label htmlFor="date" className="mt-3 text-sm font-medium">Date</label>
                <input
                  id="date"
                  type="date"
                  value={editDraft.date}
                  onChange={(e) => setEditDraft((prev) => (prev ? { ...prev, date: e.target.value } : prev))}
                  className="w-full h-12 rounded-xl border border-neutral-300 px-4 text-lg font-medium"
                />
              </div>
            </div>
            <label htmlFor="description" className="mt-3 text-sm font-medium">Description</label>
            <input
              id="description"
              value={editDraft.description}
              onChange={(e) =>
                setEditDraft((prev) => (prev ? { ...prev, description: e.target.value } : prev))
              }
              className="mb-3 h-12 w-full rounded-xl border border-neutral-300 px-4 text-lg font-semibold"
              placeholder="Description"
            />

            
            <label htmlFor="category" className="mt-3 text-sm font-medium">Catégorie</label>
            <select
              id="category"
              value={editDraft.category ?? ""}
              onChange={(e) =>
                setEditDraft((prev) => (prev ? { ...prev, category: e.target.value || null } : prev))
              }
              className="mb-3 w-full h-12 rounded-xl border border-neutral-300 px-4 text-lg font-semibold"
            >
              <option value="">Sans catégorie</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
            <div className="mt-5 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setEditDraft(null)}
                className="rounded-xl border border-neutral-300 px-5 py-2.5 font-semibold"
              >
                Annuler
              </button>
              <button
                type="button"
                disabled={savingEdit || !editDraft.description.trim()}
                onClick={() => void handleEditSave()}
                className="rounded-xl bg-[#2166E8] px-5 py-2.5 font-semibold text-white disabled:opacity-60"
              >
                {savingEdit ? "Enregistrement..." : "Enregistrer"}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </main>
  );
}

function SummaryTile({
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
      <p className="text-sm text-neutral-600">{label}</p>
      <p className={`text-2xl font-extrabold ${toneClass}`}>{value}</p>
    </div>
  );
}
