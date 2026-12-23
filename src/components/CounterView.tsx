import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Minus,
  Plus,
  Search,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react';
import type {
  CartEntry,
  Category,
  CreateOrderPayload,
  MenuItem,
  Order,
  PaymentMethod,
  WalletAccount,
} from '../types/canteen';
import { CATEGORY_LABELS } from '../types/canteen';
import { formatCurrency } from '../utils/format';
import { DishImage } from './DishImage';

interface CounterViewProps {
  menu: MenuItem[];
  wallets: WalletAccount[];
  onPlaceOrder: (payload: CreateOrderPayload) => Promise<Order>;
  onOpenKitchen: () => void;
}

const CATEGORIES: Array<'ALL' | Category> = [
  'ALL',
  'BREAKFAST',
  'MAINS',
  'SNACKS',
  'BEVERAGES',
  'DESSERTS',
];

const TAX_RATE = 0.05;

export function CounterView({
  menu,
  wallets,
  onPlaceOrder,
  onOpenKitchen,
}: CounterViewProps) {
  const [selectedCategory, setSelectedCategory] = useState<'ALL' | Category>('ALL');
  const [search, setSearch] = useState('');
  const [vegOnly, setVegOnly] = useState(false);
  const [cart, setCart] = useState<CartEntry[]>([]);
  const [customerName, setCustomerName] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('WALLET');
  const [selectedWalletId, setSelectedWalletId] = useState<string>(wallets[0]?.id ?? '');
  const [orderNotes, setOrderNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<Order | null>(null);

  const activeWalletId = selectedWalletId || wallets[0]?.id || '';
  const activeWallet = wallets.find((w) => w.id === activeWalletId);

  const filteredMenu = useMemo(() => {
    const q = search.trim().toLowerCase();
    return menu.filter((item) => {
      if (selectedCategory !== 'ALL' && item.category !== selectedCategory) return false;
      if (vegOnly && !item.vegetarian) return false;
      if (
        q &&
        !item.name.toLowerCase().includes(q) &&
        !item.description.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [menu, selectedCategory, vegOnly, search]);

  const cartSubtotal = useMemo(
    () => cart.reduce((sum, entry) => sum + entry.item.price * entry.quantity, 0),
    [cart]
  );
  const cartTax = Math.round(cartSubtotal * TAX_RATE * 100) / 100;
  const cartTotal = Math.round((cartSubtotal + cartTax) * 100) / 100;
  const cartItemCount = cart.reduce((sum, e) => sum + e.quantity, 0);

  function addToCart(item: MenuItem) {
    setError(null);
    if (!item.available || item.stockCount <= 0) return;
    setCart((prev) => {
      const existing = prev.find((e) => e.item.id === item.id);
      if (existing) {
        if (existing.quantity >= item.stockCount) {
          setError(`Only ${item.stockCount} portions of ${item.name} left.`);
          return prev;
        }
        return prev.map((e) =>
          e.item.id === item.id ? { ...e, quantity: e.quantity + 1 } : e
        );
      }
      return [...prev, { item, quantity: 1, notes: '' }];
    });
  }

  function updateQty(itemId: string, delta: number) {
    setError(null);
    setCart((prev) =>
      prev
        .map((e) => {
          if (e.item.id !== itemId) return e;
          const next = e.quantity + delta;
          if (next > e.item.stockCount) {
            setError(`Only ${e.item.stockCount} portions of ${e.item.name} left.`);
            return e;
          }
          return { ...e, quantity: next };
        })
        .filter((e) => e.quantity > 0)
    );
  }

  function updateEntryNotes(itemId: string, notes: string) {
    setCart((prev) =>
      prev.map((e) => (e.item.id === itemId ? { ...e, notes } : e))
    );
  }

  async function handleCheckout(e: React.FormEvent) {
    e.preventDefault();
    if (!cart.length) return;
    setError(null);
    setSubmitting(true);
    try {
      const created = await onPlaceOrder({
        customerName:
          customerName.trim() ||
          (paymentMethod === 'WALLET' && activeWallet ? activeWallet.name : 'Walk-in Guest'),
        walletId: paymentMethod === 'WALLET' ? activeWalletId : '',
        paymentMethod,
        notes: orderNotes,
        items: cart.map((entry) => ({
          menuItemId: entry.item.id,
          quantity: entry.quantity,
          notes: entry.notes,
        })),
      });
      setCart([]);
      setCustomerName('');
      setOrderNotes('');
      setReceipt(created);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to place order');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="grid grid-cols-1 gap-8 xl:grid-cols-[minmax(0,1fr)_360px]">
      {/* Left: Catalog */}
      <section className="min-w-0">
        {/* Toolbar */}
        <div className="flex flex-col gap-4 border-b border-[#E3E7E4] pb-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="relative w-full max-w-sm">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5B6B64]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search dishes or ingredients"
                className="h-10 w-full rounded-lg border border-[#D8DFDA] bg-white pl-9 pr-3 text-sm text-[#14231D] placeholder:text-[#74837C] focus:border-[#1B6B4A] focus:outline-none"
              />
            </div>

            <button
              type="button"
              onClick={() => setVegOnly((v) => !v)}
              aria-pressed={vegOnly}
              className={`h-10 rounded-lg border px-4 text-sm font-medium whitespace-nowrap shrink-0 transition-colors ${
                vegOnly
                  ? 'border-[#1B6B4A] bg-[#EAF4EF] text-[#145238]'
                  : 'border-[#D8DFDA] bg-white text-[#41524B] hover:border-[#B6C2BA]'
              }`}
            >
              {vegOnly ? 'Vegetarian only: On' : 'Vegetarian only'}
            </button>
          </div>

          <div
            className="flex flex-wrap items-center gap-1 rounded-lg bg-[#ECEFED] p-1 w-fit max-w-full"
            role="tablist"
            aria-label="Filter menu by category"
          >
            {CATEGORIES.map((cat) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSelectedCategory(cat)}
                  className={`rounded-md px-3.5 py-1.5 text-sm font-medium whitespace-nowrap shrink-0 transition-colors ${
                    active
                      ? 'bg-white text-[#14231D] shadow-[0_1px_2px_rgba(20,35,29,0.06)]'
                      : 'text-[#55665F] hover:text-[#14231D]'
                  }`}
                >
                  {cat === 'ALL' ? 'All dishes' : CATEGORY_LABELS[cat]}
                </button>
              );
            })}
          </div>
        </div>

        {/* Dish Grid */}
        {filteredMenu.length === 0 ? (
          <div className="mt-8 rounded-xl border border-dashed border-[#CBD4CE] bg-white px-6 py-16 text-center">
            <p className="font-display text-lg font-semibold text-[#14231D]">
              No matching dishes found
            </p>
            <p className="mt-1 text-sm text-[#5B6B64]">
              Try clearing the search query or switching to another category.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setSelectedCategory('ALL');
                setVegOnly(false);
              }}
              className="mt-5 rounded-lg bg-[#14231D] px-4 py-2 text-sm font-medium text-white hover:bg-[#1F352C]"
            >
              Reset filters
            </button>
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {filteredMenu.map((item) => {
              const inCart = cart.find((e) => e.item.id === item.id);
              const soldOut = !item.available || item.stockCount <= 0;
              return (
                <article
                  key={item.id}
                  className={`group flex flex-col overflow-hidden rounded-xl border border-[#E3E7E4] bg-white transition-colors ${
                    soldOut ? 'opacity-70' : 'hover:border-[#C5CFC8]'
                  }`}
                >
                  <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#ECEFED]">
                    <DishImage
                      src={item.imageUrl}
                      alt={item.name}
                      category={item.category}
                      className="h-full w-full transition-transform duration-300 group-hover:scale-[1.02]"
                    />
                  </div>

                  <div className="flex flex-1 flex-col p-4">
                    <div className="flex items-start justify-between gap-3">
                      <h3 className="font-display text-[17px] font-semibold leading-snug text-[#14231D]">
                        {item.name}
                      </h3>
                      <span className="font-mono text-[15px] font-semibold tabular-nums text-[#14231D] shrink-0">
                        {formatCurrency(item.price)}
                      </span>
                    </div>

                    <p className="mt-1 text-xs text-[#5B6B64]">
                      <span>{CATEGORY_LABELS[item.category]}</span>
                      <span className="mx-1.5" aria-hidden="true">·</span>
                      <span className="tabular-nums">{item.prepMinutes} min</span>
                      <span className="mx-1.5" aria-hidden="true">·</span>
                      <span className="tabular-nums">{item.calories} kcal</span>
                      {item.vegetarian ? (
                        <>
                          <span className="mx-1.5" aria-hidden="true">·</span>
                          <span className="text-[#1B6B4A]">Veg</span>
                        </>
                      ) : null}
                    </p>

                    <p className="mt-2.5 line-clamp-2 flex-1 text-sm leading-relaxed text-[#4C5D56]">
                      {item.description}
                    </p>

                    <div className="mt-4 flex items-center justify-between gap-3 border-t border-[#EEF1EF] pt-3">
                      <span
                        className={`text-xs font-medium tabular-nums ${
                          soldOut
                            ? 'text-[#B91C1C]'
                            : item.stockCount <= 6
                            ? 'text-[#B45309]'
                            : 'text-[#5B6B64]'
                        }`}
                      >
                        {soldOut ? 'Sold out' : `${item.stockCount} left`}
                      </span>

                      {inCart ? (
                        <div className="flex items-center gap-1 rounded-lg border border-[#D4DDD7] bg-[#F7F8F7] p-0.5">
                          <button
                            type="button"
                            onClick={() => updateQty(item.id, -1)}
                            aria-label={`Remove one ${item.name}`}
                            className="flex h-8 w-8 items-center justify-center rounded-md text-[#14231D] hover:bg-white"
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <span className="min-w-[24px] text-center font-mono text-sm font-semibold tabular-nums text-[#14231D]">
                            {inCart.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateQty(item.id, 1)}
                            aria-label={`Add one more ${item.name}`}
                            className="flex h-8 w-8 items-center justify-center rounded-md text-[#14231D] hover:bg-white"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          disabled={soldOut}
                          onClick={() => addToCart(item)}
                          className={`rounded-lg px-4 py-2 text-sm font-medium whitespace-nowrap shrink-0 transition-colors ${
                            soldOut
                              ? 'cursor-not-allowed bg-[#ECEFED] text-[#84928B]'
                              : 'bg-[#1B6B4A] text-white hover:bg-[#15573C]'
                          }`}
                        >
                          {soldOut ? 'Unavailable' : 'Add to tray'}
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Right: Sticky Tray / Checkout Panel */}
      <aside className="xl:sticky xl:top-20 xl:self-start">
        <form
          onSubmit={handleCheckout}
          className="rounded-xl border border-[#E3E7E4] bg-white p-5"
        >
          <div className="flex items-center justify-between border-b border-[#EEF1EF] pb-4">
            <div className="flex items-center gap-2.5">
              <ShoppingBag className="h-4.5 w-4.5 text-[#1B6B4A]" aria-hidden="true" />
              <h2 className="font-display text-lg font-semibold text-[#14231D]">
                Current tray
              </h2>
            </div>
            <span className="font-mono text-xs font-medium tabular-nums text-[#5B6B64]">
              {cartItemCount} {cartItemCount === 1 ? 'item' : 'items'}
            </span>
          </div>

          {cart.length === 0 ? (
            <div className="py-10 text-center">
              <p className="text-sm font-medium text-[#41524B]">Your tray is empty</p>
              <p className="mt-1 text-xs text-[#6B7A73]">
                Select dishes from the menu to generate a kitchen pickup token.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-[#EEF1EF] py-2">
              {cart.map((entry) => (
                <li key={entry.item.id} className="py-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-[#14231D]">
                        {entry.item.name}
                      </p>
                      <p className="font-mono text-xs tabular-nums text-[#5B6B64]">
                        {formatCurrency(entry.item.price)} each
                      </p>
                    </div>
                    <span className="font-mono text-sm font-semibold tabular-nums text-[#14231D] shrink-0">
                      {formatCurrency(entry.item.price * entry.quantity)}
                    </span>
                  </div>

                  <div className="mt-2.5 flex items-center gap-2">
                    <div className="flex items-center gap-1 rounded-md border border-[#DCE2DE] bg-[#F7F8F7] p-0.5">
                      <button
                        type="button"
                        onClick={() => updateQty(entry.item.id, -1)}
                        aria-label={`Decrease quantity of ${entry.item.name}`}
                        className="flex h-7 w-7 items-center justify-center rounded text-[#14231D] hover:bg-white"
                      >
                        <Minus className="h-3 w-3" />
                      </button>
                      <span className="min-w-[20px] text-center font-mono text-xs font-semibold tabular-nums">
                        {entry.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateQty(entry.item.id, 1)}
                        aria-label={`Increase quantity of ${entry.item.name}`}
                        className="flex h-7 w-7 items-center justify-center rounded text-[#14231D] hover:bg-white"
                      >
                        <Plus className="h-3 w-3" />
                      </button>
                    </div>

                    <input
                      type="text"
                      value={entry.notes}
                      onChange={(e) => updateEntryNotes(entry.item.id, e.target.value)}
                      placeholder="Kitchen note"
                      className="h-8 min-w-0 flex-1 rounded-md border border-[#E3E7E4] bg-white px-2.5 text-xs text-[#14231D] placeholder:text-[#7E8D86] focus:border-[#1B6B4A] focus:outline-none"
                    />

                    <button
                      type="button"
                      onClick={() => updateQty(entry.item.id, -entry.quantity)}
                      aria-label={`Remove ${entry.item.name}`}
                      className="flex h-8 w-8 items-center justify-center rounded-md text-[#6C7B74] hover:bg-[#F5F7F6] hover:text-[#B91C1C]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}

          {/* Checkout inputs */}
          <div className="mt-3 space-y-3 border-t border-[#EEF1EF] pt-4">
            <div>
              <label
                htmlFor="payment-method-group"
                className="block text-xs font-medium text-[#4C5D56]"
              >
                Payment method
              </label>
              <div
                id="payment-method-group"
                className="mt-1.5 grid grid-cols-3 gap-1 rounded-lg bg-[#ECEFED] p-1"
              >
                {(['WALLET', 'CARD', 'CASH'] as PaymentMethod[]).map((method) => (
                  <button
                    key={method}
                    type="button"
                    onClick={() => setPaymentMethod(method)}
                    className={`rounded-md py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                      paymentMethod === method
                        ? 'bg-white text-[#14231D] shadow-[0_1px_2px_rgba(20,35,29,0.06)]'
                        : 'text-[#55665F] hover:text-[#14231D]'
                    }`}
                  >
                    {method === 'WALLET' ? 'Wallet' : method === 'CARD' ? 'Card' : 'Cash'}
                  </button>
                ))}
              </div>
            </div>

            {paymentMethod === 'WALLET' ? (
              <div>
                <label
                  htmlFor="wallet-select"
                  className="block text-xs font-medium text-[#4C5D56]"
                >
                  Member wallet
                </label>
                <select
                  id="wallet-select"
                  value={activeWalletId}
                  onChange={(e) => setSelectedWalletId(e.target.value)}
                  className="mt-1.5 h-10 w-full rounded-lg border border-[#D8DFDA] bg-white px-3 text-sm text-[#14231D] focus:border-[#1B6B4A] focus:outline-none"
                >
                  {wallets.map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.name} · {w.cardNumber} ({formatCurrency(w.balance)})
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <div>
                <label
                  htmlFor="customer-name"
                  className="block text-xs font-medium text-[#4C5D56]"
                >
                  Guest name
                </label>
                <input
                  id="customer-name"
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Walk-in Guest"
                  className="mt-1.5 h-10 w-full rounded-lg border border-[#D8DFDA] bg-white px-3 text-sm text-[#14231D] placeholder:text-[#7E8D86] focus:border-[#1B6B4A] focus:outline-none"
                />
              </div>
            )}

            <div>
              <label
                htmlFor="order-notes"
                className="block text-xs font-medium text-[#4C5D56]"
              >
                Order note (optional)
              </label>
              <input
                id="order-notes"
                type="text"
                value={orderNotes}
                onChange={(e) => setOrderNotes(e.target.value)}
                placeholder="No cutlery, counter pickup..."
                className="mt-1.5 h-9 w-full rounded-lg border border-[#D8DFDA] bg-white px-3 text-sm text-[#14231D] placeholder:text-[#7E8D86] focus:border-[#1B6B4A] focus:outline-none"
              />
            </div>
          </div>

          {/* Totals */}
          <dl className="mt-4 space-y-1.5 border-t border-[#EEF1EF] pt-4 text-sm">
            <div className="flex justify-between text-[#5B6B64]">
              <dt>Subtotal</dt>
              <dd className="font-mono tabular-nums">{formatCurrency(cartSubtotal)}</dd>
            </div>
            <div className="flex justify-between text-[#5B6B64]">
              <dt>Dining tax (5%)</dt>
              <dd className="font-mono tabular-nums">{formatCurrency(cartTax)}</dd>
            </div>
            <div className="flex justify-between pt-2 text-base font-semibold text-[#14231D]">
              <dt>Total</dt>
              <dd className="font-mono tabular-nums">{formatCurrency(cartTotal)}</dd>
            </div>
          </dl>

          {error ? (
            <p className="mt-3 rounded-lg bg-[#FEF2F2] px-3 py-2 text-xs font-medium text-[#B91C1C]">
              {error}
            </p>
          ) : null}

          <button
            type="submit"
            disabled={cart.length === 0 || submitting}
            className={`mt-4 h-11 w-full rounded-lg text-sm font-semibold whitespace-nowrap transition-colors ${
              cart.length === 0 || submitting
                ? 'cursor-not-allowed bg-[#E3E7E4] text-[#7D8B84]'
                : 'bg-[#1B6B4A] text-white hover:bg-[#15573C]'
            }`}
          >
            {submitting ? 'Placing order...' : `Place order · ${formatCurrency(cartTotal)}`}
          </button>
        </form>
      </aside>

      {/* Receipt modal */}
      {receipt ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#14231D]/45 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="receipt-heading"
        >
          <div className="w-full max-w-md rounded-xl border border-[#DCE2DE] bg-white p-6">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-2.5 text-[#1B6B4A]">
                <CheckCircle2 className="h-5 w-5" />
                <h2 id="receipt-heading" className="font-display text-xl font-semibold text-[#14231D]">
                  Order confirmed
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setReceipt(null)}
                aria-label="Close receipt"
                className="rounded-lg p-1.5 text-[#5B6B64] hover:bg-[#F1F4F2]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-5 border-y border-[#E3E7E4] py-5 text-center">
              <p className="text-xs font-medium text-[#5B6B64]">Pickup token</p>
              <p className="mt-1 font-mono text-4xl font-semibold tracking-tight tabular-nums text-[#14231D]">
                {receipt.tokenNumber}
              </p>
              <p className="mt-1.5 text-sm text-[#4C5D56]">
                {receipt.customerName} · Estimated {receipt.estimatedMinutes} min
              </p>
            </div>

            <ul className="mt-4 space-y-2 text-sm">
              {receipt.items.map((line, i) => (
                <li key={`${line.menuItemId}-${i}`} className="flex justify-between gap-2">
                  <span className="text-[#2D3E37]">
                    <span className="font-mono tabular-nums">{line.quantity}×</span> {line.name}
                  </span>
                  <span className="font-mono tabular-nums text-[#14231D]">
                    {formatCurrency(line.lineTotal)}
                  </span>
                </li>
              ))}
            </ul>

            <div className="mt-4 flex justify-between border-t border-[#EEF1EF] pt-3 text-sm font-semibold text-[#14231D]">
              <span>Paid via {receipt.paymentMethod.toLowerCase()}</span>
              <span className="font-mono tabular-nums">{formatCurrency(receipt.total)}</span>
            </div>

            <div className="mt-6 flex gap-3">
              <button
                type="button"
                onClick={() => setReceipt(null)}
                className="h-10 flex-1 rounded-lg border border-[#D8DFDA] bg-white text-sm font-medium text-[#14231D] hover:bg-[#F7F8F7]"
              >
                New order
              </button>
              <button
                type="button"
                onClick={() => {
                  setReceipt(null);
                  onOpenKitchen();
                }}
                className="h-10 flex-1 rounded-lg bg-[#14231D] text-sm font-medium text-white hover:bg-[#1F352C]"
              >
                View kitchen queue
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
