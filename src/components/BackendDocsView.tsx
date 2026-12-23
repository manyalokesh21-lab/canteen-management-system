import { useState } from 'react';
import { Check, Copy, RefreshCw } from 'lucide-react';

interface BackendDocsViewProps {
  mode: 'java' | 'local';
  onRecheck: () => Promise<void>;
}

const JAVA_FILES = [
  { path: 'backend/src/canteen/Main.java', role: 'Built-in JDK HttpServer entrypoint (port 8080)' },
  { path: 'backend/src/canteen/http/ApiRouter.java', role: 'Dispatches all /api/* REST endpoints' },
  { path: 'backend/src/canteen/http/HttpUtils.java', role: 'CORS headers, JSON serialization, query parsing' },
  { path: 'backend/src/canteen/repository/CanteenStore.java', role: 'Thread-safe store with atomic JSON persistence' },
  { path: 'backend/src/canteen/service/MenuService.java', role: 'Menu filtering, validation, and CRUD' },
  { path: 'backend/src/canteen/service/OrderService.java', role: 'Order checkout, stock deduction, tokens, refunds' },
  { path: 'backend/src/canteen/service/InventoryService.java', role: 'Pantry stock levels and restocking' },
  { path: 'backend/src/canteen/service/WalletService.java', role: 'Prepaid wallet accounts, top-ups, and ledger' },
  { path: 'backend/src/canteen/service/ReportService.java', role: 'Live revenue, status counts, top dishes' },
  { path: 'backend/src/canteen/model/*.java', role: 'Category, OrderStatus, PaymentMethod, MenuItem, Order, OrderItem, InventoryItem, WalletAccount, WalletTransaction' },
  { path: 'backend/src/canteen/util/JsonUtil.java', role: 'Zero-dependency JSON parser and serializer' },
];

const ENDPOINTS = [
  ['GET', '/api/health', 'Health check and JDK runtime version'],
  ['GET / POST', '/api/menu', 'List/filter dishes or create a new dish'],
  ['PUT / DELETE', '/api/menu/{id}', 'Update dish details, toggle stock, or delete'],
  ['GET / POST', '/api/orders', 'List kitchen tickets or place a new order'],
  ['PATCH', '/api/orders/{id}/status', 'Advance status or cancel with refund'],
  ['GET / POST', '/api/inventory', 'List stock records or add a pantry item'],
  ['PATCH / DELETE', '/api/inventory/{id}', 'Restock quantity or remove item'],
  ['GET / POST', '/api/wallets', 'List member wallets or create account'],
  ['POST', '/api/wallets/{id}/topup', 'Credit prepaid wallet balance'],
  ['GET', '/api/wallets/{id}/transactions', 'Fetch ledger transaction history'],
  ['GET', '/api/reports/summary', 'Aggregate revenue, queue, and top sellers'],
];

const RUN_CMD = `./backend/compile-and-run.sh`;

export function BackendDocsView({ mode, onRecheck }: BackendDocsViewProps) {
  const [copied, setCopied] = useState(false);
  const [checking, setChecking] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(RUN_CMD);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard unavailable
    }
  }

  async function handleRecheck() {
    setChecking(true);
    try {
      await onRecheck();
    } finally {
      setChecking(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-[#E3E7E4] bg-white p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="font-display text-xl font-semibold text-[#14231D]">
              Java REST backend
            </h2>
            <p className="mt-1 max-w-2xl text-sm leading-relaxed text-[#4C5D56]">
              Every backend service, data model, JSON serializer, repository, and HTTP route is
              written in zero-dependency Java (JDK 17+) inside the{' '}
              <span className="font-mono text-xs text-[#14231D]">backend/</span> directory.
            </p>
          </div>

          <button
            type="button"
            onClick={handleRecheck}
            disabled={checking}
            className="inline-flex h-10 items-center gap-2 rounded-lg border border-[#D8DFDA] bg-white px-4 text-sm font-medium text-[#14231D] whitespace-nowrap shrink-0 hover:bg-[#F7F8F7] disabled:opacity-60"
          >
            <RefreshCw className={`h-4 w-4 ${checking ? 'animate-spin' : ''}`} aria-hidden="true" />
            Check Java server
          </button>
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#E3E7E4] bg-[#F7F8F7] px-4 py-3">
          <div className="text-sm text-[#2D3E37]">
            <span className="font-medium">Active data source: </span>
            {mode === 'java'
              ? 'Connected to live Java backend at http://localhost:8080'
              : 'Browser preview storage (start the Java server locally to switch automatically)'}
          </div>
        </div>

        <div className="mt-5">
          <p className="text-xs font-medium text-[#5B6B64]">Compile and run locally (JDK 17+)</p>
          <div className="mt-2 flex items-center justify-between gap-3 rounded-lg bg-[#14231D] px-4 py-3 text-white">
            <code className="font-mono text-sm">{RUN_CMD}</code>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 rounded-md bg-white/10 px-3 py-1.5 text-xs font-medium text-white hover:bg-white/20"
            >
              {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? 'Copied' : 'Copy'}
            </button>
          </div>
          <p className="mt-2 text-xs text-[#6B7A73]">
            Windows users can run <span className="font-mono">backend\compile-and-run.bat</span>.
            Once running on port <span className="font-mono">8080</span>, click{' '}
            <span className="font-medium text-[#2D3E37]">Check Java server</span> above (or start
            the frontend with <span className="font-mono">VITE_JAVA_API_URL=http://localhost:8080</span>).
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <section className="overflow-hidden rounded-xl border border-[#E3E7E4] bg-white">
          <div className="border-b border-[#E3E7E4] px-5 py-4">
            <h3 className="font-display text-lg font-semibold text-[#14231D]">
              Java source files
            </h3>
          </div>
          <ul className="divide-y divide-[#EEF1EF]">
            {JAVA_FILES.map((file) => (
              <li key={file.path} className="px-5 py-3">
                <p className="font-mono text-xs font-medium text-[#1B6B4A]">{file.path}</p>
                <p className="mt-0.5 text-xs text-[#4C5D56]">{file.role}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className="overflow-hidden rounded-xl border border-[#E3E7E4] bg-white">
          <div className="border-b border-[#E3E7E4] px-5 py-4">
            <h3 className="font-display text-lg font-semibold text-[#14231D]">
              REST API endpoints
            </h3>
          </div>
          <table className="w-full border-collapse text-left text-xs">
            <tbody className="divide-y divide-[#EEF1EF]">
              {ENDPOINTS.map(([method, path, desc]) => (
                <tr key={path}>
                  <td className="px-4 py-3 font-mono font-semibold text-[#14231D] whitespace-nowrap">
                    {method}
                  </td>
                  <td className="px-3 py-3 font-mono text-[#1B6B4A] whitespace-nowrap">{path}</td>
                  <td className="px-4 py-3 text-[#4C5D56]">{desc}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </div>
    </div>
  );
}
