import { useMemo, useState } from 'react';
import { Minus, Plus, Search, X } from 'lucide-react';
import type { InventoryItem, StockStatus } from '../types/canteen';
import { formatCurrency, formatShortDate } from '../utils/format';

interface InventoryViewProps {
  items: InventoryItem[];
  onCreate: (item: Omit<InventoryItem, 'id' | 'lastRestocked' | 'stockStatus'>) => Promise<void>;
  onAdjust: (id: string, delta: number, reorderLevel?: number) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

const STATUS_LABEL: Record<StockStatus, string> = {
  HEALTHY: 'In stock',
  LOW: 'Low stock',
  OUT: 'Out of stock',
};

const STATUS_COLOR: Record<StockStatus, string> = {
  HEALTHY: 'text-[#1B6B4A]',
  LOW: 'text-[#B45309]',
  OUT: 'text-[#B91C1C]',
};

export function InventoryView({
  items,
  onCreate,
  onAdjust,
  onDelete,
}: InventoryViewProps) {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'ALL' | 'LOW'>('ALL');
  const [modalOpen, setModalOpen] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({
    name: '',
    sku: '',
    category: 'Staples',
    unit: 'kg',
    quantity: 10,
    reorderLevel: 4,
    unitCost: 3.5,
    supplier: '',
  });

  const lowCount = useMemo(
    () => items.filter((i) => i.stockStatus !== 'HEALTHY').length,
    [items]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      if (filter === 'LOW' && item.stockStatus === 'HEALTHY') return false;
      if (
        q &&
        !item.name.toLowerCase().includes(q) &&
        !item.sku.toLowerCase().includes(q) &&
        !item.supplier.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [items, search, filter]);

  async function handleQuickAdjust(item: InventoryItem, delta: number) {
    setBusyId(item.id);
    setError(null);
    try {
      await onAdjust(item.id, delta);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Adjustment failed');
    } finally {
      setBusyId(null);
    }
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      await onCreate(form);
      setModalOpen(false);
      setForm({
        name: '',
        sku: '',
        category: 'Staples',
        unit: 'kg',
        quantity: 10,
        reorderLevel: 4,
        unitCost: 3.5,
        supplier: '',
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to add inventory item');
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E3E7E4] pb-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative w-72">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5B6B64]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search SKU or supplier"
              className="h-10 w-full rounded-lg border border-[#D8DFDA] bg-white pl-9 pr-3 text-sm focus:border-[#1B6B4A] focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-1 rounded-lg bg-[#ECEFED] p-1">
            <button
              type="button"
              onClick={() => setFilter('ALL')}
              className={`rounded-md px-3 py-1.5 text-sm font-medium whitespace-nowrap ${
                filter === 'ALL'
                  ? 'bg-white text-[#14231D] shadow-[0_1px_2px_rgba(20,35,29,0.06)]'
                  : 'text-[#55665F] hover:text-[#14231D]'
              }`}
            >
              All stock ({items.length})
            </button>
            <button
              type="button"
              onClick={() => setFilter('LOW')}
              className={`rounded-md px-3 py-1.5 text-sm font-medium whitespace-nowrap ${
                filter === 'LOW'
                  ? 'bg-white text-[#14231D] shadow-[0_1px_2px_rgba(20,35,29,0.06)]'
                  : 'text-[#55665F] hover:text-[#14231D]'
              }`}
            >
              Needs reorder ({lowCount})
            </button>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#1B6B4A] px-4 text-sm font-medium text-white whitespace-nowrap shrink-0 hover:bg-[#15573C]"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add item
        </button>
      </div>

      {error ? (
        <p className="rounded-lg bg-[#FEF2F2] px-4 py-2.5 text-sm font-medium text-[#B91C1C]">
          {error}
        </p>
      ) : null}

      <div className="overflow-x-auto rounded-xl border border-[#E3E7E4] bg-white">
        <table className="w-full min-w-[820px] border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-[#E3E7E4] bg-[#F8FAF8] text-xs font-medium text-[#5B6B64]">
              <th className="px-4 py-3">Item & SKU</th>
              <th className="px-4 py-3">Category</th>
              <th className="px-4 py-3 text-right">On hand</th>
              <th className="px-4 py-3 text-right">Reorder at</th>
              <th className="px-4 py-3 text-right">Unit cost</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Restocked</th>
              <th className="px-4 py-3 text-right">Adjust</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EEF1EF]">
            {filtered.map((item) => {
              const step = item.unit === 'pcs' ? 25 : 2;
              return (
                <tr key={item.id} className="hover:bg-[#FAFBF9]">
                  <td className="px-4 py-3">
                    <p className="font-semibold text-[#14231D]">{item.name}</p>
                    <p className="text-xs text-[#6B7A73]">
                      <span className="font-mono">{item.sku}</span> · {item.supplier || 'Direct'}
                    </p>
                  </td>
                  <td className="px-4 py-3 text-[#4C5D56]">{item.category}</td>
                  <td className="px-4 py-3 text-right font-mono font-semibold tabular-nums text-[#14231D]">
                    {item.quantity} {item.unit}
                  </td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums text-[#5B6B64]">
                    {item.reorderLevel} {item.unit}
                  </td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums text-[#5B6B64]">
                    {formatCurrency(item.unitCost)}
                  </td>
                  <td className={`px-4 py-3 text-xs font-semibold ${STATUS_COLOR[item.stockStatus]}`}>
                    {STATUS_LABEL[item.stockStatus]}
                  </td>
                  <td className="px-4 py-3 text-xs text-[#5B6B64] tabular-nums">
                    {formatShortDate(item.lastRestocked)}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        type="button"
                        disabled={busyId === item.id || item.quantity <= 0}
                        onClick={() => handleQuickAdjust(item, -step)}
                        aria-label={`Use ${step} ${item.unit} of ${item.name}`}
                        className="flex h-8 w-8 items-center justify-center rounded-md border border-[#D8DFDA] text-[#14231D] hover:bg-[#F3F5F4] disabled:opacity-40"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={busyId === item.id}
                        onClick={() => handleQuickAdjust(item, step)}
                        className="h-8 rounded-md border border-[#D8DFDA] px-2.5 font-mono text-xs font-medium text-[#1B6B4A] hover:bg-[#EAF4EF]"
                      >
                        +{step}
                      </button>
                      <button
                        type="button"
                        onClick={() => onDelete(item.id)}
                        className="ml-1 text-xs text-[#7B8881] hover:text-[#B91C1C]"
                      >
                        Remove
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-4 py-12 text-center text-sm text-[#5B6B64]">
                  No inventory records match this view.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>

      {modalOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#14231D]/45 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="inv-modal-title"
        >
          <form
            onSubmit={handleCreate}
            className="w-full max-w-md rounded-xl border border-[#DCE2DE] bg-white p-6"
          >
            <div className="flex items-center justify-between border-b border-[#EEF1EF] pb-3">
              <h2 id="inv-modal-title" className="font-display text-xl font-semibold text-[#14231D]">
                Add inventory item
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

            <div className="mt-4 grid grid-cols-2 gap-3.5">
              <div className="col-span-2">
                <label htmlFor="inv-name" className="block text-xs font-medium text-[#4C5D56]">
                  Ingredient or supply name
                </label>
                <input
                  id="inv-name"
                  required
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  placeholder="Basmati Rice"
                  className="mt-1 h-10 w-full rounded-lg border border-[#D8DFDA] px-3 text-sm focus:border-[#1B6B4A] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="inv-sku" className="block text-xs font-medium text-[#4C5D56]">
                  SKU
                </label>
                <input
                  id="inv-sku"
                  value={form.sku}
                  onChange={(e) => setForm((f) => ({ ...f, sku: e.target.value }))}
                  placeholder="ING-BR10"
                  className="mt-1 h-10 w-full rounded-lg border border-[#D8DFDA] px-3 font-mono text-sm focus:border-[#1B6B4A] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="inv-unit" className="block text-xs font-medium text-[#4C5D56]">
                  Unit
                </label>
                <select
                  id="inv-unit"
                  value={form.unit}
                  onChange={(e) => setForm((f) => ({ ...f, unit: e.target.value }))}
                  className="mt-1 h-10 w-full rounded-lg border border-[#D8DFDA] bg-white px-3 text-sm focus:border-[#1B6B4A] focus:outline-none"
                >
                  <option value="kg">kg</option>
                  <option value="L">L</option>
                  <option value="pcs">pcs</option>
                  <option value="box">box</option>
                </select>
              </div>

              <div>
                <label htmlFor="inv-qty" className="block text-xs font-medium text-[#4C5D56]">
                  Opening stock
                </label>
                <input
                  id="inv-qty"
                  type="number"
                  min="0"
                  step="0.1"
                  value={form.quantity}
                  onChange={(e) => setForm((f) => ({ ...f, quantity: parseFloat(e.target.value) || 0 }))}
                  className="mt-1 h-10 w-full rounded-lg border border-[#D8DFDA] px-3 font-mono text-sm tabular-nums focus:border-[#1B6B4A] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="inv-reorder" className="block text-xs font-medium text-[#4C5D56]">
                  Reorder level
                </label>
                <input
                  id="inv-reorder"
                  type="number"
                  min="0"
                  step="0.1"
                  value={form.reorderLevel}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, reorderLevel: parseFloat(e.target.value) || 0 }))
                  }
                  className="mt-1 h-10 w-full rounded-lg border border-[#D8DFDA] px-3 font-mono text-sm tabular-nums focus:border-[#1B6B4A] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="inv-cost" className="block text-xs font-medium text-[#4C5D56]">
                  Unit cost ($)
                </label>
                <input
                  id="inv-cost"
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.unitCost}
                  onChange={(e) => setForm((f) => ({ ...f, unitCost: parseFloat(e.target.value) || 0 }))}
                  className="mt-1 h-10 w-full rounded-lg border border-[#D8DFDA] px-3 font-mono text-sm tabular-nums focus:border-[#1B6B4A] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="inv-cat" className="block text-xs font-medium text-[#4C5D56]">
                  Category
                </label>
                <input
                  id="inv-cat"
                  value={form.category}
                  onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
                  className="mt-1 h-10 w-full rounded-lg border border-[#D8DFDA] px-3 text-sm focus:border-[#1B6B4A] focus:outline-none"
                />
              </div>

              <div className="col-span-2">
                <label htmlFor="inv-supplier" className="block text-xs font-medium text-[#4C5D56]">
                  Supplier
                </label>
                <input
                  id="inv-supplier"
                  value={form.supplier}
                  onChange={(e) => setForm((f) => ({ ...f, supplier: e.target.value }))}
                  placeholder="Harvest Co-op"
                  className="mt-1 h-10 w-full rounded-lg border border-[#D8DFDA] px-3 text-sm focus:border-[#1B6B4A] focus:outline-none"
                />
              </div>
            </div>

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
                className="h-10 rounded-lg bg-[#1B6B4A] px-5 text-sm font-semibold text-white hover:bg-[#15573C]"
              >
                Save item
              </button>
            </div>
          </form>
        </div>
      ) : null}
    </div>
  );
}
