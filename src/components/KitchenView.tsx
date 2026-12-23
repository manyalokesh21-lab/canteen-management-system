import { useMemo, useState } from 'react';
import { Printer, X } from 'lucide-react';
import type { Order, OrderStatus } from '../types/canteen';
import { STATUS_LABELS } from '../types/canteen';
import { formatClockTime, formatCurrency, formatRelativeTime } from '../utils/format';

interface KitchenViewProps {
  orders: Order[];
  onUpdateStatus: (orderId: string, nextStatus: OrderStatus) => Promise<void>;
}

const FILTER_OPTIONS: Array<'ALL' | OrderStatus> = [
  'ALL',
  'PENDING',
  'PREPARING',
  'READY',
  'COMPLETED',
  'CANCELLED',
];

const NEXT_ACTION: Partial<Record<OrderStatus, { label: string; status: OrderStatus }>> = {
  PENDING: { label: 'Start preparing', status: 'PREPARING' },
  PREPARING: { label: 'Mark ready', status: 'READY' },
  READY: { label: 'Complete handoff', status: 'COMPLETED' },
};

const STATUS_STYLE: Record<OrderStatus, string> = {
  PENDING: 'text-[#B45309]',
  PREPARING: 'text-[#1D4ED8]',
  READY: 'text-[#1B6B4A]',
  COMPLETED: 'text-[#4C5D56]',
  CANCELLED: 'text-[#B91C1C]',
};

export function KitchenView({ orders, onUpdateStatus }: KitchenViewProps) {
  const [filter, setFilter] = useState<'ALL' | OrderStatus>('ALL');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [receiptOrder, setReceiptOrder] = useState<Order | null>(null);

  const counts = useMemo(() => {
    const map: Record<'ALL' | OrderStatus, number> = {
      ALL: orders.length,
      PENDING: 0,
      PREPARING: 0,
      READY: 0,
      COMPLETED: 0,
      CANCELLED: 0,
    };
    for (const o of orders) {
      map[o.status] += 1;
    }
    return map;
  }, [orders]);

  const filtered = useMemo(() => {
    if (filter === 'ALL') return orders;
    return orders.filter((o) => o.status === filter);
  }, [orders, filter]);

  async function handleAction(orderId: string, nextStatus: OrderStatus) {
    setError(null);
    setBusyId(orderId);
    try {
      await onUpdateStatus(orderId, nextStatus);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update order status');
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      {/* Queue Summary */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {[
          { label: 'Pending tickets', value: counts.PENDING, accent: 'text-[#B45309]' },
          { label: 'In preparation', value: counts.PREPARING, accent: 'text-[#1D4ED8]' },
          { label: 'Ready for pickup', value: counts.READY, accent: 'text-[#1B6B4A]' },
          { label: 'Completed today', value: counts.COMPLETED, accent: 'text-[#14231D]' },
        ].map((stat) => (
          <div
            key={stat.label}
            className="rounded-xl border border-[#E3E7E4] bg-white px-5 py-4"
          >
            <p className="text-xs font-medium text-[#5B6B64]">{stat.label}</p>
            <p className={`mt-1.5 font-mono text-2xl font-semibold tabular-nums ${stat.accent}`}>
              {stat.value}
            </p>
          </div>
        ))}
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E3E7E4] pb-4">
        <div
          className="flex flex-wrap items-center gap-1 rounded-lg bg-[#ECEFED] p-1"
          role="tablist"
          aria-label="Filter kitchen orders"
        >
          {FILTER_OPTIONS.map((opt) => (
            <button
              key={opt}
              type="button"
              role="tab"
              aria-selected={filter === opt}
              onClick={() => setFilter(opt)}
              className={`rounded-md px-3.5 py-1.5 text-sm font-medium whitespace-nowrap shrink-0 transition-colors ${
                filter === opt
                  ? 'bg-white text-[#14231D] shadow-[0_1px_2px_rgba(20,35,29,0.06)]'
                  : 'text-[#55665F] hover:text-[#14231D]'
              }`}
            >
              {opt === 'ALL' ? 'All' : STATUS_LABELS[opt]}{' '}
              <span className="ml-1 font-mono text-xs tabular-nums text-[#6B7A73]">
                {counts[opt]}
              </span>
            </button>
          ))}
        </div>
      </div>

      {error ? (
        <p className="rounded-lg bg-[#FEF2F2] px-4 py-2.5 text-sm font-medium text-[#B91C1C]">
          {error}
        </p>
      ) : null}

      {/* Kitchen Ticket Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[#CBD4CE] bg-white px-6 py-16 text-center">
          <p className="font-display text-lg font-semibold text-[#14231D]">
            No orders in this queue
          </p>
          <p className="mt-1 text-sm text-[#5B6B64]">
            New orders placed at the counter appear here immediately with pickup tokens.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((order) => {
            const nextAction = NEXT_ACTION[order.status];
            const canCancel =
              order.status === 'PENDING' ||
              order.status === 'PREPARING' ||
              order.status === 'READY';
            const isBusy = busyId === order.id;

            return (
              <article
                key={order.id}
                className="flex flex-col rounded-xl border border-[#E3E7E4] bg-white p-5"
              >
                <div className="flex items-start justify-between gap-3 border-b border-[#EEF1EF] pb-3">
                  <div>
                    <div className="flex items-baseline gap-2.5">
                      <span className="font-mono text-xl font-semibold tabular-nums text-[#14231D]">
                        {order.tokenNumber}
                      </span>
                      <span className={`text-xs font-semibold ${STATUS_STYLE[order.status]}`}>
                        {STATUS_LABELS[order.status]}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-[#5B6B64]">
                      <span>{order.customerName}</span>
                      <span className="mx-1.5" aria-hidden="true">·</span>
                      <span className="tabular-nums">{formatRelativeTime(order.createdAt)}</span>
                      <span className="mx-1.5" aria-hidden="true">·</span>
                      <span>{order.paymentMethod.toLowerCase()}</span>
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setReceiptOrder(order)}
                    aria-label={`View receipt for ${order.tokenNumber}`}
                    className="rounded-lg p-2 text-[#5B6B64] hover:bg-[#F3F5F4] hover:text-[#14231D]"
                  >
                    <Printer className="h-4 w-4" />
                  </button>
                </div>

                <ul className="mt-3 flex-1 space-y-2 text-sm">
                  {order.items.map((line, idx) => (
                    <li key={`${line.menuItemId}-${idx}`} className="flex justify-between gap-3">
                      <div className="min-w-0">
                        <span className="font-medium text-[#14231D]">
                          <span className="mr-1.5 font-mono tabular-nums">{line.quantity}×</span>
                          {line.name}
                        </span>
                        {line.notes ? (
                          <p className="text-xs text-[#6B7A73]">Note: {line.notes}</p>
                        ) : null}
                      </div>
                      <span className="font-mono text-xs tabular-nums text-[#5B6B64] shrink-0">
                        {formatCurrency(line.lineTotal)}
                      </span>
                    </li>
                  ))}
                </ul>

                {order.notes ? (
                  <p className="mt-3 rounded-lg bg-[#F7F8F7] px-3 py-2 text-xs text-[#4C5D56]">
                    Order note: {order.notes}
                  </p>
                ) : null}

                <div className="mt-4 flex items-center justify-between border-t border-[#EEF1EF] pt-3">
                  <div>
                    <p className="text-xs text-[#5B6B64]">Total</p>
                    <p className="font-mono text-sm font-semibold tabular-nums text-[#14231D]">
                      {formatCurrency(order.total)}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    {canCancel ? (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleAction(order.id, 'CANCELLED')}
                        className="rounded-lg border border-[#E3D4D4] px-3 py-2 text-xs font-medium text-[#B91C1C] whitespace-nowrap hover:bg-[#FEF2F2] disabled:opacity-50"
                      >
                        Cancel
                      </button>
                    ) : null}

                    {nextAction ? (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleAction(order.id, nextAction.status)}
                        className="rounded-lg bg-[#1B6B4A] px-3.5 py-2 text-xs font-semibold text-white whitespace-nowrap hover:bg-[#15573C] disabled:opacity-50"
                      >
                        {isBusy ? 'Saving...' : nextAction.label}
                      </button>
                    ) : null}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Printable ticket modal */}
      {receiptOrder ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#14231D]/45 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="ticket-heading"
        >
          <div className="w-full max-w-sm rounded-xl border border-[#DCE2DE] bg-white p-6">
            <div className="flex items-center justify-between no-print">
              <h2 id="ticket-heading" className="font-display text-lg font-semibold text-[#14231D]">
                Kitchen ticket
              </h2>
              <button
                type="button"
                onClick={() => setReceiptOrder(null)}
                aria-label="Close ticket"
                className="rounded-lg p-1.5 text-[#5B6B64] hover:bg-[#F3F5F4]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 border-y border-dashed border-[#CBD4CE] py-4 text-center">
              <p className="font-display text-base font-semibold text-[#14231D]">Trayline Canteen</p>
              <p className="mt-1 font-mono text-3xl font-semibold tabular-nums text-[#14231D]">
                {receiptOrder.tokenNumber}
              </p>
              <p className="mt-1 text-xs text-[#5B6B64]">
                {receiptOrder.customerName} · {formatClockTime(receiptOrder.createdAt)} ·{' '}
                {STATUS_LABELS[receiptOrder.status]}
              </p>
            </div>

            <ul className="mt-4 space-y-1.5 text-sm">
              {receiptOrder.items.map((line, i) => (
                <li key={`${line.menuItemId}-${i}`} className="flex justify-between gap-2">
                  <span>
                    <span className="font-mono tabular-nums">{line.quantity}×</span> {line.name}
                  </span>
                  <span className="font-mono tabular-nums">{formatCurrency(line.lineTotal)}</span>
                </li>
              ))}
            </ul>

            <dl className="mt-4 space-y-1 border-t border-[#EEF1EF] pt-3 text-xs text-[#4C5D56]">
              <div className="flex justify-between">
                <dt>Subtotal</dt>
                <dd className="font-mono tabular-nums">{formatCurrency(receiptOrder.subtotal)}</dd>
              </div>
              <div className="flex justify-between">
                <dt>Tax (5%)</dt>
                <dd className="font-mono tabular-nums">{formatCurrency(receiptOrder.tax)}</dd>
              </div>
              <div className="flex justify-between pt-1 text-sm font-semibold text-[#14231D]">
                <dt>Total ({receiptOrder.paymentMethod.toLowerCase()})</dt>
                <dd className="font-mono tabular-nums">{formatCurrency(receiptOrder.total)}</dd>
              </div>
            </dl>

            <div className="mt-5 flex gap-2 no-print">
              <button
                type="button"
                onClick={() => window.print()}
                className="h-10 flex-1 rounded-lg bg-[#14231D] text-sm font-medium text-white hover:bg-[#1F352C]"
              >
                Print ticket
              </button>
              <button
                type="button"
                onClick={() => setReceiptOrder(null)}
                className="h-10 flex-1 rounded-lg border border-[#D8DFDA] text-sm font-medium text-[#14231D] hover:bg-[#F7F8F7]"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
