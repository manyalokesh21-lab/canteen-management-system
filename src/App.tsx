import { useCallback, useEffect, useState } from 'react';
import {
  BarChart3,
  BookOpen,
  ChefHat,
  Menu,
  Package,
  ShoppingBag,
  UtensilsCrossed,
  Wallet,
  X,
} from 'lucide-react';
import { canteenApi } from './api/canteenApi';
import { BackendDocsView } from './components/BackendDocsView';
import { CounterView } from './components/CounterView';
import { InventoryView } from './components/InventoryView';
import { KitchenView } from './components/KitchenView';
import { MenuManagerView } from './components/MenuManagerView';
import { ReportsView } from './components/ReportsView';
import { WalletsView } from './components/WalletsView';
import type {
  AppView,
  CreateOrderPayload,
  InventoryItem,
  MenuItem,
  Order,
  OrderStatus,
  ReportSummary,
  WalletAccount,
} from './types/canteen';

const NAV_ITEMS: Array<{
  id: AppView;
  label: string;
  title: string;
  subtitle: string;
  icon: typeof ShoppingBag;
}> = [
  {
    id: 'counter',
    label: 'Order counter',
    title: 'Order counter',
    subtitle: 'Browse today’s menu, assemble trays, and issue pickup tokens.',
    icon: ShoppingBag,
  },
  {
    id: 'kitchen',
    label: 'Kitchen queue',
    title: 'Kitchen queue',
    subtitle: 'Track live orders from pending tickets through pickup handoff.',
    icon: ChefHat,
  },
  {
    id: 'menu',
    label: 'Menu catalog',
    title: 'Menu catalog',
    subtitle: 'Manage dish pricing, daily portion counts, and availability.',
    icon: UtensilsCrossed,
  },
  {
    id: 'inventory',
    label: 'Inventory',
    title: 'Inventory',
    subtitle: 'Monitor ingredients, packaging stock, and reorder levels.',
    icon: Package,
  },
  {
    id: 'wallets',
    label: 'Wallets',
    title: 'Member wallets',
    subtitle: 'Prepaid campus accounts, credits, and transaction ledgers.',
    icon: Wallet,
  },
  {
    id: 'reports',
    label: 'Sales reports',
    title: 'Sales reports',
    subtitle: 'Daily revenue, category performance, and top-selling dishes.',
    icon: BarChart3,
  },
  {
    id: 'backend',
    label: 'Java backend',
    title: 'Java backend',
    subtitle: 'Source layout, REST API contract, and local launch commands.',
    icon: BookOpen,
  },
];

export default function App() {
  const [activeView, setActiveView] = useState<AppView>('counter');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [mode, setMode] = useState<'java' | 'local'>('local');
  const [menu, setMenu] = useState<MenuItem[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [wallets, setWallets] = useState<WalletAccount[]>([]);
  const [report, setReport] = useState<ReportSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const refreshAll = useCallback(async () => {
    try {
      setLoadError(null);
      const [detectedMode, menuList, orderList, invList, walletList, summary] = await Promise.all([
        canteenApi.getMode(),
        canteenApi.listMenu(),
        canteenApi.listOrders(),
        canteenApi.listInventory(),
        canteenApi.listWallets(),
        canteenApi.getReportSummary(),
      ]);
      setMode(detectedMode);
      setMenu(menuList);
      setOrders(orderList);
      setInventory(invList);
      setWallets(walletList);
      setReport(summary);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Unable to load canteen data');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshAll();
  }, [refreshAll]);

  const activeQueueCount = orders.filter(
    (o) => o.status === 'PENDING' || o.status === 'PREPARING' || o.status === 'READY'
  ).length;
  const lowStockCount = inventory.filter((i) => i.stockStatus !== 'HEALTHY').length;

  const currentNav = NAV_ITEMS.find((n) => n.id === activeView) ?? NAV_ITEMS[0];

  async function handlePlaceOrder(payload: CreateOrderPayload): Promise<Order> {
    const created = await canteenApi.placeOrder(payload);
    await refreshAll();
    return created;
  }

  async function handleUpdateOrderStatus(orderId: string, status: OrderStatus) {
    await canteenApi.updateOrderStatus(orderId, status);
    await refreshAll();
  }

  async function handleCreateMenuItem(item: Omit<MenuItem, 'id'>) {
    await canteenApi.createMenuItem(item);
    await refreshAll();
  }

  async function handleUpdateMenuItem(id: string, patch: Partial<MenuItem>) {
    await canteenApi.updateMenuItem(id, patch);
    await refreshAll();
  }

  async function handleDeleteMenuItem(id: string) {
    await canteenApi.deleteMenuItem(id);
    await refreshAll();
  }

  async function handleCreateInventoryItem(
    item: Omit<InventoryItem, 'id' | 'lastRestocked' | 'stockStatus'>
  ) {
    await canteenApi.createInventoryItem(item);
    await refreshAll();
  }

  async function handleAdjustInventory(id: string, delta: number, reorderLevel?: number) {
    await canteenApi.adjustInventory(id, delta, reorderLevel);
    await refreshAll();
  }

  async function handleDeleteInventoryItem(id: string) {
    await canteenApi.deleteInventoryItem(id);
    await refreshAll();
  }

  async function handleCreateWallet(payload: {
    name: string;
    cardNumber: string;
    role: string;
    department: string;
    balance: number;
  }) {
    await canteenApi.createWallet(payload);
    await refreshAll();
  }

  async function handleTopUpWallet(id: string, amount: number, note: string) {
    await canteenApi.topUpWallet(id, amount, note);
    await refreshAll();
  }

  async function handleRecheckJava() {
    await canteenApi.recheckJavaConnection();
    await refreshAll();
  }

  function navigateTo(view: AppView) {
    setActiveView(view);
    setMobileMenuOpen(false);
  }

  return (
    <div className="min-h-screen bg-[#F7F8F7] text-[#14231D]">
      {/* Mobile Sidebar Backdrop */}
      {mobileMenuOpen ? (
        <div
          className="fixed inset-0 z-40 bg-[#14231D]/40 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
          aria-hidden="true"
        />
      ) : null}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-[248px] flex-col border-r border-[#E3E7E4] bg-white transition-transform duration-200 lg:translate-x-0 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-[#EEF1EF] px-6">
          <button
            type="button"
            onClick={() => navigateTo('counter')}
            className="font-display text-xl font-bold tracking-tight text-[#14231D] whitespace-nowrap shrink-0"
          >
            Trayline
          </button>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Close navigation"
            className="rounded-lg p-1.5 text-[#5B6B64] hover:bg-[#F3F5F4] lg:hidden"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav className="flex-1 space-y-1 px-3 py-4" aria-label="Primary navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeView === item.id;
            const count =
              item.id === 'kitchen'
                ? activeQueueCount
                : item.id === 'inventory'
                ? lowStockCount
                : null;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigateTo(item.id)}
                className={`flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium whitespace-nowrap transition-colors ${
                  active
                    ? 'bg-[#EAF4EF] text-[#145238]'
                    : 'text-[#4C5D56] hover:bg-[#F4F6F5] hover:text-[#14231D]'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon
                    className={`h-4 w-4 shrink-0 ${
                      active ? 'text-[#1B6B4A]' : 'text-[#6B7A73]'
                    }`}
                    aria-hidden="true"
                  />
                  {item.label}
                </span>
                {count !== null && count > 0 ? (
                  <span
                    className={`font-mono text-xs tabular-nums ${
                      active ? 'text-[#145238]' : 'text-[#6B7A73]'
                    }`}
                  >
                    {count}
                  </span>
                ) : null}
              </button>
            );
          })}
        </nav>

        <div className="border-t border-[#EEF1EF] px-5 py-4 text-xs text-[#6B7A73]">
          <p className="font-medium text-[#2D3E37]">Canteen Operations</p>
          <p className="mt-0.5">
            {mode === 'java' ? 'Java API connected' : 'Local preview mode'}
          </p>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="lg:pl-[248px]">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-6 border-b border-[#E3E7E4] bg-white/95 px-5 backdrop-blur-sm lg:px-8">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation"
              className="rounded-lg p-2 text-[#4C5D56] hover:bg-[#F3F5F4] lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <h1 className="truncate font-display text-lg font-semibold text-[#14231D] sm:text-xl">
                {currentNav.title}
              </h1>
            </div>
          </div>

          <button
            type="button"
            onClick={() => navigateTo(activeView === 'kitchen' ? 'counter' : 'kitchen')}
            className="rounded-lg bg-[#14231D] px-4 py-2 text-sm font-medium text-white whitespace-nowrap shrink-0 hover:bg-[#1F352C] transition-colors"
          >
            {activeView === 'kitchen'
              ? 'New order'
              : `Kitchen queue (${activeQueueCount})`}
          </button>
        </header>

        <main className="mx-auto max-w-[1380px] px-5 py-6 lg:px-8 lg:py-8">
          <p className="mb-6 text-sm text-[#5B6B64]">{currentNav.subtitle}</p>

          {loadError ? (
            <div className="mb-6 rounded-lg border border-[#F2CACA] bg-[#FEF2F2] px-4 py-3 text-sm text-[#B91C1C]">
              {loadError}
            </div>
          ) : null}

          {loading ? (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 6 }).map((_, idx) => (
                <div
                  key={idx}
                  className="h-72 animate-pulse rounded-xl border border-[#E3E7E4] bg-white"
                />
              ))}
            </div>
          ) : activeView === 'counter' ? (
            <CounterView
              menu={menu}
              wallets={wallets}
              onPlaceOrder={handlePlaceOrder}
              onOpenKitchen={() => navigateTo('kitchen')}
            />
          ) : activeView === 'kitchen' ? (
            <KitchenView orders={orders} onUpdateStatus={handleUpdateOrderStatus} />
          ) : activeView === 'menu' ? (
            <MenuManagerView
              menu={menu}
              onCreate={handleCreateMenuItem}
              onUpdate={handleUpdateMenuItem}
              onDelete={handleDeleteMenuItem}
            />
          ) : activeView === 'inventory' ? (
            <InventoryView
              items={inventory}
              onCreate={handleCreateInventoryItem}
              onAdjust={handleAdjustInventory}
              onDelete={handleDeleteInventoryItem}
            />
          ) : activeView === 'wallets' ? (
            <WalletsView
              wallets={wallets}
              onCreateWallet={handleCreateWallet}
              onTopUp={handleTopUpWallet}
            />
          ) : activeView === 'reports' ? (
            <ReportsView report={report} orders={orders} />
          ) : (
            <BackendDocsView mode={mode} onRecheck={handleRecheckJava} />
          )}
        </main>
      </div>
    </div>
  );
}
