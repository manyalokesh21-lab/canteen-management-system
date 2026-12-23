import { useMemo, useState } from 'react';
import { Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import type { Category, MenuItem } from '../types/canteen';
import { CATEGORY_LABELS } from '../types/canteen';
import { formatCurrency } from '../utils/format';
import { DishImage } from './DishImage';

interface MenuManagerViewProps {
  menu: MenuItem[];
  onCreate: (item: Omit<MenuItem, 'id'>) => Promise<void>;
  onUpdate: (id: string, patch: Partial<MenuItem>) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

const EMPTY_FORM: Omit<MenuItem, 'id'> = {
  name: '',
  description: '',
  category: 'MAINS',
  price: 8.5,
  calories: 450,
  prepMinutes: 8,
  vegetarian: true,
  available: true,
  stockCount: 20,
  imageUrl: '',
};

export function MenuManagerView({
  menu,
  onCreate,
  onUpdate,
  onDelete,
}: MenuManagerViewProps) {
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<Omit<MenuItem, 'id'>>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return menu.filter(
      (item) =>
        !q ||
        item.name.toLowerCase().includes(q) ||
        CATEGORY_LABELS[item.category].toLowerCase().includes(q)
    );
  }, [menu, search]);

  function openCreate() {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setError(null);
    setModalOpen(true);
  }

  function openEdit(item: MenuItem) {
    setEditingId(item.id);
    setForm({
      name: item.name,
      description: item.description,
      category: item.category,
      price: item.price,
      calories: item.calories,
      prepMinutes: item.prepMinutes,
      vegetarian: item.vegetarian,
      available: item.available,
      stockCount: item.stockCount,
      imageUrl: item.imageUrl,
    });
    setError(null);
    setModalOpen(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      if (editingId) {
        await onUpdate(editingId, form);
      } else {
        await onCreate(form);
      }
      setModalOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save dish');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E3E7E4] pb-4">
        <div className="relative w-full max-w-sm">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5B6B64]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter menu catalog"
            className="h-10 w-full rounded-lg border border-[#D8DFDA] bg-white pl-9 pr-3 text-sm text-[#14231D] placeholder:text-[#74837C] focus:border-[#1B6B4A] focus:outline-none"
          />
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#1B6B4A] px-4 text-sm font-medium text-white whitespace-nowrap shrink-0 hover:bg-[#15573C]"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add dish
        </button>
      </div>

      <div className="overflow-x-auto rounded-xl border border-[#E3E7E4] bg-white">
        <table className="w-full min-w-[780px] border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-[#E3E7E4] bg-[#F8FAF8] text-xs font-medium text-[#5B6B64]">
              <th className="px-4 py-3">Dish</th>
              <th className="px-4 py-3">Category</th>
              <th className="px-4 py-3 text-right">Price</th>
              <th className="px-4 py-3 text-right">Prep</th>
              <th className="px-4 py-3 text-right">Stock</th>
              <th className="px-4 py-3">Availability</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EEF1EF]">
            {filtered.map((item) => (
              <tr key={item.id} className="hover:bg-[#FAFBF9]">
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-12 overflow-hidden rounded-md bg-[#ECEFED] shrink-0">
                      <DishImage
                        src={item.imageUrl}
                        alt={item.name}
                        category={item.category}
                        className="h-full w-full"
                      />
                    </div>
                    <div className="min-w-0">
                      <p className="font-semibold text-[#14231D]">{item.name}</p>
                      <p className="max-w-xs truncate text-xs text-[#6B7A73]">
                        {item.vegetarian ? 'Vegetarian' : 'Non-vegetarian'} ·{' '}
                        <span className="tabular-nums">{item.calories} kcal</span>
                      </p>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3 text-[#4C5D56]">{CATEGORY_LABELS[item.category]}</td>
                <td className="px-4 py-3 text-right font-mono font-medium tabular-nums text-[#14231D]">
                  {formatCurrency(item.price)}
                </td>
                <td className="px-4 py-3 text-right font-mono tabular-nums text-[#5B6B64]">
                  {item.prepMinutes}m
                </td>
                <td
                  className={`px-4 py-3 text-right font-mono font-medium tabular-nums ${
                    item.stockCount === 0
                      ? 'text-[#B91C1C]'
                      : item.stockCount <= 6
                      ? 'text-[#B45309]'
                      : 'text-[#14231D]'
                  }`}
                >
                  {item.stockCount}
                </td>
                <td className="px-4 py-3">
                  <button
                    type="button"
                    onClick={() =>
                      onUpdate(item.id, {
                        available: !item.available,
                        stockCount: !item.available && item.stockCount === 0 ? 10 : item.stockCount,
                      })
                    }
                    className={`rounded-md px-2.5 py-1 text-xs font-medium whitespace-nowrap transition-colors ${
                      item.available
                        ? 'bg-[#EAF4EF] text-[#145238] hover:bg-[#DBECE3]'
                        : 'bg-[#F2F4F3] text-[#5B6B64] hover:bg-[#E5E9E6]'
                    }`}
                  >
                    {item.available ? 'Available' : 'Paused'}
                  </button>
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center justify-end gap-1">
                    <button
                      type="button"
                      onClick={() => openEdit(item)}
                      aria-label={`Edit ${item.name}`}
                      className="rounded-lg p-2 text-[#5B6B64] hover:bg-[#EFF2F0] hover:text-[#14231D]"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(item.id)}
                      aria-label={`Delete ${item.name}`}
                      className="rounded-lg p-2 text-[#5B6B64] hover:bg-[#FEF2F2] hover:text-[#B91C1C]"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-12 text-center text-sm text-[#5B6B64]">
                  No dishes match your filter.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>

      {/* Add / Edit Modal */}
      {modalOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#14231D]/45 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="dish-modal-title"
        >
          <form
            onSubmit={handleSubmit}
            className="w-full max-w-lg rounded-xl border border-[#DCE2DE] bg-white p-6"
          >
            <div className="flex items-center justify-between border-b border-[#EEF1EF] pb-3">
              <h2 id="dish-modal-title" className="font-display text-xl font-semibold text-[#14231D]">
                {editingId ? 'Edit menu dish' : 'Add new dish'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Close modal"
                className="rounded-lg p-1.5 text-[#5B6B64] hover:bg-[#F3F5F4]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label htmlFor="dish-name" className="block text-xs font-medium text-[#4C5D56]">
                  Dish name
                </label>
                <input
                  id="dish-name"
                  required
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  placeholder="Roasted Vegetable Pita"
                  className="mt-1 h-10 w-full rounded-lg border border-[#D8DFDA] px-3 text-sm focus:border-[#1B6B4A] focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="dish-desc" className="block text-xs font-medium text-[#4C5D56]">
                  Description
                </label>
                <textarea
                  id="dish-desc"
                  rows={2}
                  value={form.description}
                  onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                  placeholder="Short description for the order counter"
                  className="mt-1 w-full rounded-lg border border-[#D8DFDA] px-3 py-2 text-sm focus:border-[#1B6B4A] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="dish-cat" className="block text-xs font-medium text-[#4C5D56]">
                  Category
                </label>
                <select
                  id="dish-cat"
                  value={form.category}
                  onChange={(e) => setForm((f) => ({ ...f, category: e.target.value as Category }))}
                  className="mt-1 h-10 w-full rounded-lg border border-[#D8DFDA] bg-white px-3 text-sm focus:border-[#1B6B4A] focus:outline-none"
                >
                  {(Object.keys(CATEGORY_LABELS) as Category[]).map((c) => (
                    <option key={c} value={c}>
                      {CATEGORY_LABELS[c]}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="dish-price" className="block text-xs font-medium text-[#4C5D56]">
                  Price ($)
                </label>
                <input
                  id="dish-price"
                  type="number"
                  step="0.05"
                  min="0.50"
                  required
                  value={form.price}
                  onChange={(e) => setForm((f) => ({ ...f, price: parseFloat(e.target.value) || 0 }))}
                  className="mt-1 h-10 w-full rounded-lg border border-[#D8DFDA] px-3 font-mono text-sm tabular-nums focus:border-[#1B6B4A] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="dish-stock" className="block text-xs font-medium text-[#4C5D56]">
                  Daily stock portions
                </label>
                <input
                  id="dish-stock"
                  type="number"
                  min="0"
                  required
                  value={form.stockCount}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, stockCount: parseInt(e.target.value, 10) || 0 }))
                  }
                  className="mt-1 h-10 w-full rounded-lg border border-[#D8DFDA] px-3 font-mono text-sm tabular-nums focus:border-[#1B6B4A] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="dish-prep" className="block text-xs font-medium text-[#4C5D56]">
                    Prep (min)
                  </label>
                  <input
                    id="dish-prep"
                    type="number"
                    min="1"
                    value={form.prepMinutes}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, prepMinutes: parseInt(e.target.value, 10) || 1 }))
                    }
                    className="mt-1 h-10 w-full rounded-lg border border-[#D8DFDA] px-3 font-mono text-sm tabular-nums focus:border-[#1B6B4A] focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="dish-kcal" className="block text-xs font-medium text-[#4C5D56]">
                    Calories
                  </label>
                  <input
                    id="dish-kcal"
                    type="number"
                    min="0"
                    value={form.calories}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, calories: parseInt(e.target.value, 10) || 0 }))
                    }
                    className="mt-1 h-10 w-full rounded-lg border border-[#D8DFDA] px-3 font-mono text-sm tabular-nums focus:border-[#1B6B4A] focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex items-center gap-6 sm:col-span-2 pt-1">
                <label className="flex items-center gap-2 text-sm text-[#2D3E37]">
                  <input
                    type="checkbox"
                    checked={form.vegetarian}
                    onChange={(e) => setForm((f) => ({ ...f, vegetarian: e.target.checked }))}
                    className="h-4 w-4 rounded accent-[#1B6B4A]"
                  />
                  Vegetarian dish
                </label>
                <label className="flex items-center gap-2 text-sm text-[#2D3E37]">
                  <input
                    type="checkbox"
                    checked={form.available}
                    onChange={(e) => setForm((f) => ({ ...f, available: e.target.checked }))}
                    className="h-4 w-4 rounded accent-[#1B6B4A]"
                  />
                  Available for ordering
                </label>
              </div>
            </div>

            {error ? (
              <p className="mt-3 rounded-lg bg-[#FEF2F2] px-3 py-2 text-xs font-medium text-[#B91C1C]">
                {error}
              </p>
            ) : null}

            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="h-10 rounded-lg border border-[#D8DFDA] px-4 text-sm font-medium text-[#14231D] hover:bg-[#F7F8F7]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="h-10 rounded-lg bg-[#1B6B4A] px-5 text-sm font-semibold text-white hover:bg-[#15573C] disabled:opacity-60"
              >
                {saving ? 'Saving...' : editingId ? 'Save changes' : 'Create dish'}
              </button>
            </div>
          </form>
        </div>
      ) : null}
    </div>
  );
}
