"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  type Category,
  type CategoryType,
  createCategoryRequest,
  getCategoriesRequest,
} from "@/lib/api";

const COLOR_PRESETS = [
  "#FDFCCE",
  "#FFE9ED",
  "#E7FFEB",
  "#DDF0FF",
  "#ECE6FF",
  "#F7F7F7",
  "#E8FCF2",
  "#FFF8CF",
  "#E1ECFF",
  "#FFFFFF",
  "#2166E8",
];

const ICON_PRESETS = [
  "food",
  "briefcase",
  "transport",
  "bolt",
  "game",
  "heart",
  "book",
  "plane",
  "tag",
  "shirt",
  "home",
  "gift",
];

type TabFilter = "all" | CategoryType;

type CategoryDraft = {
  name: string;
  type: CategoryType;
  icon: string;
  color: string;
};

const EMPTY_DRAFT: CategoryDraft = {
  name: "",
  type: "expense",
  icon: "tag",
  color: "#ECE6FF",
};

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

export default function CategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<TabFilter>("all");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [draft, setDraft] = useState<CategoryDraft>(EMPTY_DRAFT);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    void (async () => {
      setLoading(true);
      setError(null);
      try {
        const response = await getCategoriesRequest();
        setCategories(response);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load categories");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const filteredCategories = useMemo(() => {
    return categories.filter((category) => {
      if (filter !== "all" && category.type !== filter) return false;
      if (!search.trim()) return true;
      return category.name.toLowerCase().includes(search.toLowerCase().trim());
    });
  }, [categories, filter, search]);

  const customCategories = filteredCategories.filter((item) => !item.is_default);
  const defaultCategories = filteredCategories.filter((item) => item.is_default);

  const stats = useMemo(() => {
    const revenues = categories.filter((c) => c.type === "income").length;
    const expenses = categories.filter((c) => c.type === "expense").length;
    const custom = categories.filter((c) => !c.is_default).length;
    return { total: categories.length, revenues, expenses, custom };
  }, [categories]);

  async function createCategory() {
    if (!draft.name.trim()) return;
    setSaving(true);
    setError(null);
    try {
      const created = await createCategoryRequest({
        name: draft.name.trim(),
        type: draft.type,
        icon: draft.icon,
        color: draft.color,
      });
      setCategories((prev) => [created, ...prev]);
      setDraft(EMPTY_DRAFT);
      setIsModalOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to create category");
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="min-h-full bg-[#f7f8fa] px-4 py-6 text-[#171717] md:px-6">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-5">
        <header className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-3xl font-extrabold">Catégories</h1>
            <p className="text-sm text-neutral-600">
              Gérez vos catégories de revenus et dépenses
            </p>
          </div>
          <button
            type="button"
            onClick={() => setIsModalOpen(true)}
            className="rounded-xl border border-neutral-300 bg-white px-4 py-2 text-sm font-semibold hover:bg-neutral-50"
          >
            + Nouvelle catégorie
          </button>
        </header>

        <section className="grid gap-3 md:grid-cols-3">
          <StatCard label="Total catégories" value={String(stats.total)} hint={`${stats.custom} défaut + custom`} />
          <StatCard label="Catégories revenus" value={String(stats.revenues)} hint={`${categories.filter((c) => c.type === "income" && !c.is_default).length} personnalisées`} />
          <StatCard label="Catégories dépenses" value={String(stats.expenses)} hint={`${categories.filter((c) => c.type === "expense" && !c.is_default).length} personnalisées`} />
        </section>

        <div className="flex flex-wrap gap-2">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Rechercher une catégorie..."
            className="h-11 min-w-62.5 flex-1 rounded-xl border border-neutral-300 bg-white px-4 text-sm outline-none ring-[#2166E8] focus:ring-2"
          />
          <button
            type="button"
            onClick={() => {
              setSearch("");
              setFilter("all");
            }}
            className="h-11 rounded-xl border border-neutral-300 bg-white px-4 text-sm font-semibold hover:bg-neutral-50"
          >
            Filtrer
          </button>
        </div>

        <div className="flex flex-wrap gap-2">
          {([
            ["all", `Toutes (${filteredCategories.length})`],
            ["income", `Revenus (${filteredCategories.filter((c) => c.type === "income").length})`],
            ["expense", `Dépenses (${filteredCategories.filter((c) => c.type === "expense").length})`],
          ] as const).map(([value, label]) => (
            <button
              key={value}
              type="button"
              onClick={() => setFilter(value)}
              className={`rounded-lg border px-4 py-2 text-sm font-semibold transition ${
                filter === value
                  ? "border-neutral-400 bg-neutral-100"
                  : "border-neutral-300 bg-white hover:bg-neutral-50"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {error ? (
          <p className="rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </p>
        ) : null}

        {loading ? (
          <p className="text-sm text-neutral-600">Chargement des catégories...</p>
        ) : (
          <>
            <CategorySection title="CATÉGORIES PERSONNALISÉES" items={customCategories} />
            <CategorySection title="CATÉGORIES PAR DÉFAUT" items={defaultCategories} />
          </>
        )}
      </div>

      {isModalOpen ? (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/70 px-4">
          <div className="w-full max-w-2xl rounded-2xl border border-neutral-200 bg-white p-5 text-[#171717] shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-2xl font-bold">Nouvelle catégorie</h2>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="rounded-lg border border-neutral-300 px-3 py-1 text-sm"
              >
                ✕
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <p className="mb-2 text-sm font-semibold text-neutral-700">Type de catégorie</p>
                <div className="grid grid-cols-2 overflow-hidden rounded-xl border border-neutral-300">
                  {(["expense", "income"] as const).map((type) => (
                    <button
                      key={type}
                      type="button"
                      onClick={() => setDraft((prev) => ({ ...prev, type }))}
                      className={`h-11 text-sm font-semibold ${
                        draft.type === type
                          ? "bg-[#ffeef0] text-[#a81128]"
                          : "bg-transparent text-[#171717]"
                      }`}
                    >
                      {type === "expense" ? "↘ Dépense" : "↗ Revenu"}
                    </button>
                  ))}
                </div>
              </div>

              <label className="block">
                <span className="mb-2 block text-sm font-semibold text-neutral-700">Nom de la catégorie</span>
                <input
                  value={draft.name}
                  onChange={(e) => setDraft((prev) => ({ ...prev, name: e.target.value }))}
                  className="h-11 w-full rounded-xl border border-neutral-300 bg-white px-4 outline-none focus:ring-2 focus:ring-[#2166E8]"
                  placeholder="Alimentation"
                />
              </label>

              <div>
                <span className="mb-2 block text-sm font-semibold text-neutral-700">Aperçu</span>
                <div className="rounded-xl border border-neutral-200 bg-neutral-50 p-4">
                  <div className="flex items-center gap-3">
                    <span
                      className="inline-flex size-11 items-center justify-center rounded-xl text-lg"
                      style={{ backgroundColor: draft.color, color: "#171717" }}
                    >
                      {iconGlyph(draft.icon)}
                    </span>
                    <div>
                      <p className="font-bold">{draft.name || "Nom catégorie"}</p>
                      <p className="text-sm text-neutral-600">
                        {draft.type === "expense" ? "Dépense" : "Revenu"}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              <div>
                <span className="mb-2 block text-sm font-semibold text-neutral-700">Couleur</span>
                <div className="flex flex-wrap gap-2">
                  {COLOR_PRESETS.map((color) => (
                    <button
                      key={color}
                      type="button"
                      onClick={() => setDraft((prev) => ({ ...prev, color }))}
                      className={`size-8 rounded-full border-2 ${
                        draft.color === color ? "border-neutral-500" : "border-transparent"
                      }`}
                      style={{ backgroundColor: color }}
                      aria-label={color}
                    />
                  ))}
                </div>
              </div>

              <div>
                <span className="mb-2 block text-sm font-semibold text-neutral-700">Icône</span>
                <div className="grid grid-cols-6 gap-2 rounded-xl border border-neutral-200 bg-neutral-50 p-3">
                  {ICON_PRESETS.map((icon) => (
                    <button
                      key={icon}
                      type="button"
                      onClick={() => setDraft((prev) => ({ ...prev, icon }))}
                      className={`h-10 rounded-lg border ${
                        draft.icon === icon
                          ? "border-[#a18cff] bg-[#d9d1f0]"
                          : "border-neutral-300 bg-transparent"
                      } text-lg`}
                    >
                      {iconGlyph(icon)}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="rounded-xl border border-neutral-300 px-5 py-2.5 font-semibold"
              >
                Annuler
              </button>
              <button
                type="button"
                disabled={saving || !draft.name.trim()}
                onClick={() => void createCategory()}
                className="rounded-xl bg-white px-5 py-2.5 font-semibold text-black disabled:opacity-60"
              >
                {saving ? "Création..." : "Créer la catégorie"}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </main>
  );
}

function StatCard({
  label,
  value,
  hint,
}: {
  label: string;
  value: string;
  hint: string;
}) {
  return (
    <article className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm">
      <p className="text-sm font-semibold text-neutral-700">{label}</p>
      <p className="mt-1 text-4xl font-extrabold">{value}</p>
      <p className="text-sm text-neutral-600">{hint}</p>
    </article>
  );
}

function CategorySection({ title, items }: { title: string; items: Category[] }) {
  return (
    <section>
      <h3 className="mb-3 text-sm font-extrabold tracking-wide text-neutral-700">{title}</h3>
      {items.length === 0 ? (
        <p className="rounded-xl border border-neutral-200 bg-white p-4 text-sm text-neutral-600">
          Aucun résultat.
        </p>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {items.map((item) => (
            <article
              key={item.id}
              className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm"
            >
              <div className="mb-3 flex items-start justify-between gap-3">
                <span
                  className="inline-flex size-11 items-center justify-center rounded-xl text-lg"
                  style={{ backgroundColor: item.color, color: "#171717" }}
                >
                  {iconGlyph(item.icon)}
                </span>
                <span
                  className={`rounded-full px-2 py-0.5 text-xs font-bold ${
                    item.type === "expense"
                      ? "bg-[#ffeef0] text-[#a81128]"
                      : "bg-[#e7fff0] text-[#087543]"
                  }`}
                >
                  {item.type === "expense" ? "Dépense" : "Revenu"}
                </span>
              </div>

              <h4 className="text-2xl font-black">{item.name}</h4>
              <p className="text-sm text-neutral-600">
                {item.is_default ? "Catégorie par défaut" : "Catégorie personnalisée"}
              </p>

              <div className="mt-4 flex gap-2">
                <Link
                  href={`/categories/details?id=${item.id}`}
                  className="rounded-lg border border-neutral-300 px-3 py-1.5 text-xs font-semibold hover:bg-neutral-100"
                >
                  Détails
                </Link>
                {!item.is_default ? (
                  <span className="rounded-lg border border-neutral-300 px-3 py-1.5 text-xs text-neutral-700">
                    Modifiable
                  </span>
                ) : (
                  <span className="rounded-lg border border-neutral-300 px-3 py-1.5 text-xs text-neutral-500">
                    Défaut
                  </span>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
