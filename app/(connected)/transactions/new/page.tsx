"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  type Category,
  type TransactionType,
  createTransactionRequest,
  getCategoriesRequest,
} from "@/lib/api";

export default function NewTransactionPage() {
  const router = useRouter();
  const [categories, setCategories] = useState<Category[]>([]);
  const [type, setType] = useState<TransactionType>("expense");
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      try {
        const list = await getCategoriesRequest();
        setCategories(list);
      } catch {
        // Keep form usable if categories fail.
      }
    })();
  }, []);

  const filteredCategories = categories.filter((item) => item.type === type);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await createTransactionRequest({
        category: category || null,
        amount: Number.parseFloat(amount || "0").toFixed(2),
        type,
        description: description.trim(),
        date,
      });
      router.push("/transactions");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Création impossible.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#f3f4f6] px-4 py-8 flex items-center justify-center">
      <div className="m-auto w-full max-w-3xl rounded-3xl border border-neutral-200 bg-white p-6 shadow-xl md:p-8">
        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-2xl font-extrabold text-[#111827]">Nouvelle transaction</h2>
          <Link href="/transactions" className="text-sm text-neutral-400 hover:text-neutral-700">
            ×
          </Link>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 overflow-hidden rounded-xl border border-neutral-300">
            {(["expense", "income"] as const).map((current) => (
              <button
                key={current}
                type="button"
                onClick={() => setType(current)}
                className={`h-12 text-sm font-bold ${
                  current === type
                    ? current === "expense"
                      ? "bg-[#ffe9eb] text-[#b42332]"
                      : "bg-[#eafaf0] text-[#0b7d4b]"
                    : "bg-white text-neutral-400"
                }`}
              >
                {current === "expense" ? "↘ Dépense" : "↗ Revenu"}
              </button>
            ))}
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            <label className="block">
              <span className="mb-2 block text-sm font-semibold text-neutral-700">Montant (DT)</span>
              <input
                type="number"
                step="0.01"
                min="0"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                required
                className="h-12 w-full rounded-xl border border-neutral-300 px-4 text-sm font-semibold outline-none focus:ring-2 focus:ring-[#2166E8] text-neutral-600"
                placeholder="87,50"
              />
            </label>
            <label className="block">
              <span className="mb-2 block text-sm font-semibold text-neutral-700">Date</span>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
                className="h-12 w-full rounded-xl border border-neutral-300 px-4 text-sm font-semibold outline-none focus:ring-2 focus:ring-[#2166E8] text-neutral-600"
              />
            </label>
          </div>

          <label className="block">
            <span className="mb-2 block text-sm font-semibold text-neutral-700">Description</span>
            <input
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              required
              className="h-12 w-full rounded-xl border border-neutral-300 px-4 text-sm font-semibold outline-none focus:ring-2 focus:ring-[#2166E8] text-neutral-600"
              placeholder="Courses Carrefour"
            />
          </label>

          <label className="block">
            <span className="mb-2 block text-sm font-semibold text-neutral-700">Catégorie</span>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="h-12 w-full rounded-xl border border-neutral-300 px-4 text-sm font-semibold outline-none focus:ring-2 focus:ring-[#2166E8] text-neutral-600"
            >
              <option value="">Sans catégorie</option>
              {filteredCategories.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </select>
          </label>

          {error ? (
            <p className="rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-lg text-red-700">
              {error}
            </p>
          ) : null}

          <div className="flex justify-end gap-3 pt-2">
            <Link
              href="/transactions"
              className="rounded-xl border border-neutral-300 px-6 py-3 text-sm font-semibold text-neutral-600"
            >
              Annuler
            </Link>
            <button
              type="submit"
              disabled={saving || !description.trim()}
              className="rounded-xl bg-[#2166E8] px-6 py-3 text-sm font-semibold text-white disabled:opacity-60"
            >
              {saving ? "Enregistrement..." : "Enregistrer"}
            </button>
          </div>
        </form>
      </div>
    </main>
  );
}
