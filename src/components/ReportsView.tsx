import { Download } from 'lucide-react';
import type { Order, ReportSummary } from '../types/canteen';
import { CATEGORY_LABELS, STATUS_LABELS } from '../types/canteen';
import { formatCurrency } from '../utils/format';

interface ReportsViewProps {
  report: ReportSummary | null;
  orders: Order[];
}

export function ReportsView({ report, orders }: ReportsViewProps) {
  if (!report) {
    return (
      <div className="rounded-xl border border-[#E3E7E4] bg-white p-12 text-center text-sm text-[#5B6B64]">
        Loading sales summary...
      </div>
    );
  }

  const maxCategoryRevenue = Math.max(
    1,
    ...report.categoryRevenue.map((entry) => entry.revenue)
  );

  function exportCsv() {
    const header = 'Token,Customer,Payment,Status,Subtotal,Tax,Total,CreatedAt\n';
    const rows = orders
      .map((o) =>
        [
          o.tokenNumber,
          `"${o.customerName.replace(/"/g, '""')}"`,
          o.paymentMethod,
          o.status,
          o.subtotal.toFixed(2),
          o.tax.toFixed(2),
          o.total.toFixed(2),
          o.createdAt,
        ].join(',')
      )
      .join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `trayline-orders-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E3E7E4] pb-4">
        <p className="text-sm text-[#5B6B64]">
          Calculated live from order tickets, kitchen transitions, and member wallets.
        </p>
        <button
          type="button"
          onClick={exportCsv}
          className="inline-flex h-10 items-center gap-2 rounded-lg border border-[#D8DFDA] bg-white px-4 text-sm font-medium text-[#14231D] whitespace-nowrap shrink-0 hover:bg-[#F7F8F7]"
        >
          <Download className="h-4 w-4" aria-hidden="true" />
          Download CSV
        </button>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        {[
          { label: 'Net revenue', value: formatCurrency(report.totalRevenue) },
          { label: 'Orders completed', value: `${report.completedOrders} / ${report.totalOrders}` },
          { label: 'Avg prep time', value: `${report.averagePrepMinutes} min` },
          { label: 'Wallet balances', value: formatCurrency(report.totalWalletLiability) },
        ].map((kpi) => (
          <div key={kpi.label} className="rounded-xl border border-[#E3E7E4] bg-white p-5">
            <p className="text-xs font-medium text-[#5B6B64]">{kpi.label}</p>
            <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-[#14231D]">
              {kpi.value}
            </p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Category Revenue Chart */}
        <section className="rounded-xl border border-[#E3E7E4] bg-white p-6">
          <h2 className="font-display text-lg font-semibold text-[#14231D]">
            Revenue by category
          </h2>
          <p className="mt-0.5 text-xs text-[#6B7A73]">
            Excludes cancelled orders
          </p>

          <div className="mt-6 space-y-4">
            {report.categoryRevenue.map((row) => {
              const widthPct = Math.round((row.revenue / maxCategoryRevenue) * 100);
              return (
                <div key={row.category}>
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium text-[#2D3E37]">
                      {CATEGORY_LABELS[row.category]}
                    </span>
                    <span className="font-mono font-medium tabular-nums text-[#14231D]">
                      {formatCurrency(row.revenue)}
                    </span>
                  </div>
                  <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-[#EEF1EF]">
                    <div
                      className="h-full rounded-full bg-[#1B6B4A] transition-all duration-300"
                      style={{ width: `${row.revenue > 0 ? Math.max(4, widthPct) : 0}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Order Status Breakdown */}
        <section className="rounded-xl border border-[#E3E7E4] bg-white p-6">
          <h2 className="font-display text-lg font-semibold text-[#14231D]">
            Order lifecycle breakdown
          </h2>
          <p className="mt-0.5 text-xs text-[#6B7A73]">
            Active queue: {report.activeQueue} · Low stock alerts: {report.lowStockItems}
          </p>

          <dl className="mt-6 divide-y divide-[#EEF1EF]">
            {(['PENDING', 'PREPARING', 'READY', 'COMPLETED', 'CANCELLED'] as const).map((status) => (
              <div key={status} className="flex items-center justify-between py-3 text-sm">
                <dt className="font-medium text-[#2D3E37]">{STATUS_LABELS[status]}</dt>
                <dd className="font-mono font-semibold tabular-nums text-[#14231D]">
                  {report.statusCounts[status]}
                </dd>
              </div>
            ))}
          </dl>
        </section>
      </div>

      {/* Top Selling Dishes */}
      <section className="overflow-hidden rounded-xl border border-[#E3E7E4] bg-white">
        <div className="border-b border-[#E3E7E4] px-6 py-4">
          <h2 className="font-display text-lg font-semibold text-[#14231D]">
            Top-selling dishes
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[480px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[#E3E7E4] bg-[#F8FAF8] text-xs font-medium text-[#5B6B64]">
                <th className="px-6 py-3">Dish</th>
                <th className="px-6 py-3 text-right">Units sold</th>
                <th className="px-6 py-3 text-right">Sales revenue</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEF1EF]">
              {report.topSelling.map((item) => (
                <tr key={item.name}>
                  <td className="px-6 py-3 font-medium text-[#14231D]">{item.name}</td>
                  <td className="px-6 py-3 text-right font-mono tabular-nums text-[#4C5D56]">
                    {item.unitsSold}
                  </td>
                  <td className="px-6 py-3 text-right font-mono font-semibold tabular-nums text-[#14231D]">
                    {formatCurrency(item.revenue)}
                  </td>
                </tr>
              ))}
              {report.topSelling.length === 0 ? (
                <tr>
                  <td colSpan={3} className="px-6 py-10 text-center text-[#5B6B64]">
                    No completed orders recorded yet.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
