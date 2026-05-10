"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  type Category,
  type CategoryType,
  deleteCategoryRequest,
  getCategoriesRequest,
  getCategoryDetailsRequest,
  updateCategoryRequest,
} from "@/lib/api";

const ICONS = [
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

const COLORS = [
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

export default function CategoryDetailsPage() {
  const [categoryId] = useState(() => {
    if (typeof window === "undefined") return "";
    const params = new URLSearchParams(window.location.search);
    return params.get("id") ?? "";
  });
  const [category, setCategory] = useState<Category | null>(null);
  const [choices, setChoices] = useState<Category[]>([]);
  const [loading, setLoading] = useState(() => !!categoryId);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [type, setType] = useState<CategoryType>("expense");
  const [icon, setIcon] = useState("tag");
  const [color, setColor] = useState("#ECE6FF");

  useEffect(() => {
    void (async () => {
      try {
        const list = await getCategoriesRequest();
        setChoices(list.filter((item) => !item.is_default));
      } catch {
        // Keep page functional if only detail call succeeds.
      }
    })();
  }, []);

  useEffect(() => {
    if (!categoryId) {
      setCategory(null);
      return;
    }
    void (async () => {
      setLoading(true);
      setError(null);
      try {
        const data = await getCategoryDetailsRequest(categoryId);
        setCategory(data);
        setName(data.name);
        setType(data.type);
        setIcon(data.icon);
        setColor(data.color);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Impossible de charger la catégorie.");
      } finally {
        setLoading(false);
      }
    })();
  }, [categoryId]);

  const canEdit = useMemo(() => !!category && !category.is_default, [category]);

  async function saveCategory() {
    if (!categoryId || !name.trim()) return;
    setSaving(true);
    setError(null);
    try {
      const updated = await updateCategoryRequest(categoryId, {
        name: name.trim(),
        type,
        icon,
        color,
      });
      setCategory(updated);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Impossible de mettre à jour la catégorie.");
    } finally {
      setSaving(false);
    }
  }

  async function deleteCategory() {
    if (!categoryId || !canEdit) return;
    setDeleting(true);
    setError(null);
    try {
      await deleteCategoryRequest(categoryId);
      window.location.href = "/categories";
    } catch (err) {
      setError(err instanceof Error ? err.message : "Impossible de supprimer la catégorie.");
      setDeleting(false);
    }
  }

  return (
    <main className="min-h-full bg-[#f7f8fa] px-4 py-6 text-[#171717] md:px-6">
      <div className="mx-auto w-full max-w-5xl">
        <header className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-3xl font-extrabold">Détails catégorie</h1>
            <p className="text-sm text-neutral-600">
              Mise à jour ou suppression d&apos;une catégorie personnalisée
            </p>
          </div>
          <Link
            href="/categories"
            className="rounded-xl border border-neutral-300 bg-white px-4 py-2 text-sm font-semibold hover:bg-neutral-50"
          >
            Retour
          </Link>
        </header>

        {!categoryId ? (
          <div className="rounded-2xl border border-neutral-200 bg-white p-4">
            <p className="mb-3 text-neutral-700">
              Sélectionnez une catégorie depuis la liste ci-dessous.
            </p>
            <div className="flex flex-wrap gap-2">
              {choices.map((item) => (
                <a
                  key={item.id}
                  href={`/categories/details?id=${item.id}`}
                  className="rounded-lg border border-neutral-300 px-3 py-1.5 text-sm hover:bg-neutral-100"
                >
                  {item.name}
                </a>
              ))}
              {choices.length === 0 ? (
                <p className="text-sm text-neutral-500">Aucune catégorie personnalisée trouvée.</p>
              ) : null}
            </div>
          </div>
        ) : null}

        {loading ? <p className="text-sm text-neutral-600">Chargement...</p> : null}
        {error ? (
          <p className="mb-4 rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </p>
        ) : null}

        {category ? (
          <div className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm">
            <div className="mb-4">
              <p className="mb-2 text-sm font-semibold text-neutral-700">Type de catégorie</p>
              <div className="grid grid-cols-2 overflow-hidden rounded-xl border border-neutral-300">
                {(["expense", "income"] as const).map((current) => (
                  <button
                    key={current}
                    type="button"
                    disabled={!canEdit}
                    onClick={() => setType(current)}
                    className={`h-11 text-sm font-semibold ${
                      type === current ? "bg-[#ffeef0] text-[#a81128]" : "text-[#171717]"
                    } disabled:opacity-55`}
                  >
                    {current === "expense" ? "↘ Dépense" : "↗ Revenu"}
                  </button>
                ))}
              </div>
            </div>

            <label className="mb-4 block">
              <span className="mb-2 block text-sm font-semibold text-neutral-700">Nom de la catégorie</span>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                disabled={!canEdit}
                className="h-11 w-full rounded-xl border border-neutral-300 bg-white px-4 outline-none focus:ring-2 focus:ring-[#2166E8] disabled:opacity-60"
              />
            </label>

            <div className="mb-4">
              <span className="mb-2 block text-sm font-semibold text-neutral-700">Aperçu</span>
              <div className="rounded-xl border border-neutral-200 bg-neutral-50 p-4">
                <div className="flex items-center gap-3">
                  <span
                    className="inline-flex size-11 items-center justify-center rounded-xl text-lg"
                    style={{ backgroundColor: color, color: "#171717" }}
                  >
                    {iconGlyph(icon)}
                  </span>
                  <div>
                    <p className="font-bold">{name || "Nom catégorie"}</p>
                    <p className="text-sm text-neutral-600">
                      {type === "expense" ? "Dépense" : "Revenu"}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="mb-4">
              <span className="mb-2 block text-sm font-semibold text-neutral-700">Couleur</span>
              <div className="flex flex-wrap gap-2">
                {COLORS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    disabled={!canEdit}
                    onClick={() => setColor(preset)}
                    className={`size-8 rounded-full border-2 ${
                      color === preset ? "border-neutral-500" : "border-transparent"
                    } disabled:opacity-50`}
                    style={{ backgroundColor: preset }}
                  />
                ))}
              </div>
            </div>

            <div>
              <span className="mb-2 block text-sm font-semibold text-neutral-700">Icône</span>
              <div className="grid grid-cols-6 gap-2 rounded-xl border border-neutral-200 bg-neutral-50 p-3">
                {ICONS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    disabled={!canEdit}
                    onClick={() => setIcon(preset)}
                    className={`h-10 rounded-lg border ${
                      icon === preset ? "border-[#a18cff] bg-[#efeaff]" : "border-neutral-300"
                    } text-lg disabled:opacity-50`}
                  >
                    {iconGlyph(preset)}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-6 flex flex-wrap justify-end gap-3">
              {canEdit ? (
                <button
                  type="button"
                  disabled={deleting}
                  onClick={() => void deleteCategory()}
                  className="rounded-xl border border-red-400/50 px-5 py-2.5 font-semibold text-red-200 hover:bg-red-400/10 disabled:opacity-60"
                >
                  {deleting ? "Suppression..." : "Supprimer"}
                </button>
              ) : (
                <span className="rounded-xl border border-neutral-300 px-5 py-2.5 text-sm text-neutral-500">
                  Les catégories par défaut ne sont pas modifiables
                </span>
              )}
              <button
                type="button"
                disabled={saving || !canEdit || !name.trim()}
                onClick={() => void saveCategory()}
                className="rounded-xl bg-white px-5 py-2.5 font-semibold text-black disabled:opacity-60"
              >
                {saving ? "Enregistrement..." : "Mettre à jour"}
              </button>
            </div>
          </div>
        ) : null}
      </div>
    </main>
  );
}
