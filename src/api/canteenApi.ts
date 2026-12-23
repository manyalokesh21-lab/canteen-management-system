import { createSeedState, type LocalDatabaseState } from '../data/seedData';
import type {
  Category,
  CreateOrderPayload,
  InventoryItem,
  MenuItem,
  Order,
  OrderStatus,
  ReportSummary,
  StockStatus,
  WalletAccount,
  WalletTransaction,
} from '../types/canteen';

const STORAGE_KEY = 'trayline_canteen_state_v1';
const TAX_RATE = 0.05;

const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

const ALLOWED_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  PENDING: ['PENDING', 'PREPARING', 'CANCELLED'],
  PREPARING: ['PREPARING', 'READY', 'CANCELLED'],
  READY: ['READY', 'COMPLETED', 'CANCELLED'],
  COMPLETED: ['COMPLETED'],
  CANCELLED: ['CANCELLED'],
};

function computeStockStatus(quantity: number, reorderLevel: number): StockStatus {
  if (quantity <= 0) return 'OUT';
  if (quantity <= reorderLevel) return 'LOW';
  return 'HEALTHY';
}

function loadLocal(): LocalDatabaseState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      return JSON.parse(raw) as LocalDatabaseState;
    }
  } catch {
    // Ignore storage read errors and fall back to seed
  }
  const seed = createSeedState();
  saveLocal(seed);
  return seed;
}

function saveLocal(state: LocalDatabaseState) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

const JAVA_API_BASE = (import.meta.env.VITE_JAVA_API_URL as string | undefined)?.replace(/\/$/, '') || '';
const DEFAULT_JAVA_HEALTH_URL = JAVA_API_BASE
  ? `${JAVA_API_BASE}/api/health`
  : 'http://localhost:8080/api/health';

let cachedMode: 'java' | 'local' | null = null;
let activeBaseUrl = JAVA_API_BASE;

async function probeJavaServer(baseUrl: string): Promise<boolean> {
  try {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 900);
    const res = await fetch(baseUrl, { signal: controller.signal });
    window.clearTimeout(timer);
    if (res.ok) {
      const data = (await res.json()) as { service?: string };
      return data?.service === 'trayline-java-backend';
    }
  } catch {
    // Java backend not reachable
  }
  return false;
}

async function detectMode(forceProbe = false): Promise<'java' | 'local'> {
  if (cachedMode && !forceProbe) return cachedMode;

  // Only auto-probe at boot if an explicit Java API URL is configured.
  if (JAVA_API_BASE) {
    const ok = await probeJavaServer(`${JAVA_API_BASE}/api/health`);
    if (ok) {
      activeBaseUrl = JAVA_API_BASE;
      cachedMode = 'java';
      return 'java';
    }
  } else if (forceProbe) {
    // Manual check triggered from the Java backend tab: test localhost:8080 directly via CORS.
    if (await probeJavaServer(DEFAULT_JAVA_HEALTH_URL)) {
      activeBaseUrl = 'http://localhost:8080';
      cachedMode = 'java';
      return 'java';
    }
    if (await probeJavaServer('/api/health')) {
      activeBaseUrl = '';
      cachedMode = 'java';
      return 'java';
    }
  }

  cachedMode = 'local';
  return 'local';
}

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${activeBaseUrl}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
  });
  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const err = (await res.json()) as { error?: string };
      if (err?.error) message = err.error;
    } catch {
      // Keep default message
    }
    throw new Error(message);
  }
  if (res.status === 204) {
    return undefined as T;
  }
  return (await res.json()) as T;
}

export const canteenApi = {
  async getMode(): Promise<'java' | 'local'> {
    return detectMode(false);
  },

  async recheckJavaConnection(): Promise<'java' | 'local'> {
    cachedMode = null;
    return detectMode(true);
  },

  // --- MENU ---
  async listMenu(): Promise<MenuItem[]> {
    if ((await detectMode()) === 'java') {
      return requestJson<MenuItem[]>('/api/menu');
    }
    const db = loadLocal();
    return [...db.menu].sort((a, b) => a.category.localeCompare(b.category) || a.name.localeCompare(b.name));
  },

  async createMenuItem(payload: Omit<MenuItem, 'id'>): Promise<MenuItem> {
    if ((await detectMode()) === 'java') {
      return requestJson<MenuItem>('/api/menu', { method: 'POST', body: JSON.stringify(payload) });
    }
    const db = loadLocal();
    if (!payload.name.trim()) throw new Error('Dish name is required');
    if (payload.price <= 0) throw new Error('Price must be greater than zero');
    db.counters.menuSeq += 1;
    const created: MenuItem = {
      ...payload,
      id: `menu-${db.counters.menuSeq}`,
      name: payload.name.trim(),
      description: payload.description.trim(),
      price: round2(payload.price),
      available: payload.stockCount > 0 ? payload.available : false,
    };
    db.menu.push(created);
    saveLocal(db);
    return created;
  },

  async updateMenuItem(id: string, patch: Partial<MenuItem>): Promise<MenuItem> {
    if ((await detectMode()) === 'java') {
      return requestJson<MenuItem>(`/api/menu/${id}`, { method: 'PUT', body: JSON.stringify(patch) });
    }
    const db = loadLocal();
    const target = db.menu.find((m) => m.id === id);
    if (!target) throw new Error('Menu item not found');
    Object.assign(target, patch);
    if (typeof patch.price === 'number') {
      if (patch.price <= 0) throw new Error('Price must be greater than zero');
      target.price = round2(patch.price);
    }
    if (typeof patch.stockCount === 'number' && patch.stockCount <= 0) {
      target.stockCount = 0;
      target.available = false;
    }
    saveLocal(db);
    return target;
  },

  async deleteMenuItem(id: string): Promise<void> {
    if ((await detectMode()) === 'java') {
      await requestJson<void>(`/api/menu/${id}`, { method: 'DELETE' });
      return;
    }
    const db = loadLocal();
    db.menu = db.menu.filter((m) => m.id !== id);
    saveLocal(db);
  },

  // --- ORDERS ---
  async listOrders(): Promise<Order[]> {
    if ((await detectMode()) === 'java') {
      return requestJson<Order[]>('/api/orders');
    }
    const db = loadLocal();
    return [...db.orders].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },

  async placeOrder(payload: CreateOrderPayload): Promise<Order> {
    if ((await detectMode()) === 'java') {
      return requestJson<Order>('/api/orders', { method: 'POST', body: JSON.stringify(payload) });
    }
    const db = loadLocal();
    if (!payload.items.length) {
      throw new Error('Add at least one dish before placing an order');
    }
    const resolvedItems = [];
    let subtotal = 0;
    let maxPrep = 4;
    const requestedCounts = new Map<string, number>();

    for (const req of payload.items) {
      const dish = db.menu.find((m) => m.id === req.menuItemId);
      if (!dish) throw new Error('One of the dishes is no longer on the menu');
      const nextCount = (requestedCounts.get(dish.id) ?? 0) + req.quantity;
      if (!dish.available || dish.stockCount < nextCount) {
        throw new Error(`Insufficient stock for ${dish.name}`);
      }
      requestedCounts.set(dish.id, nextCount);
      const lineTotal = round2(dish.price * req.quantity);
      subtotal += lineTotal;
      maxPrep = Math.max(maxPrep, dish.prepMinutes);
      resolvedItems.push({
        menuItemId: dish.id,
        name: dish.name,
        unitPrice: dish.price,
        quantity: req.quantity,
        category: dish.category,
        notes: req.notes.trim(),
        lineTotal,
      });
    }

    subtotal = round2(subtotal);
    const tax = round2(subtotal * TAX_RATE);
    const total = round2(subtotal + tax);
    let customerName = payload.customerName.trim() || 'Walk-in Guest';

    if (payload.paymentMethod === 'WALLET') {
      const wallet = db.wallets.find((w) => w.id === payload.walletId);
      if (!wallet) throw new Error('Select a member wallet to pay by wallet');
      if (wallet.balance < total) {
        throw new Error(`Insufficient balance for ${wallet.name} ($${wallet.balance.toFixed(2)} available)`);
      }
      if (customerName === 'Walk-in Guest') customerName = wallet.name;
      wallet.balance = round2(wallet.balance - total);
      wallet.updatedAt = new Date().toISOString();
      db.counters.txSeq += 1;
      db.transactions.unshift({
        id: `tx-${db.counters.txSeq}`,
        walletId: wallet.id,
        type: 'DEBIT',
        amount: total,
        description: `Order T-${db.counters.tokenSeq}`,
        timestamp: wallet.updatedAt,
      });
    }

    for (const [menuId, qty] of requestedCounts.entries()) {
      const dish = db.menu.find((m) => m.id === menuId);
      if (dish) {
        dish.stockCount = Math.max(0, dish.stockCount - qty);
        if (dish.stockCount === 0) dish.available = false;
      }
    }

    const tokenNumber = `T-${db.counters.tokenSeq}`;
    db.counters.tokenSeq += 1;
    db.counters.orderSeq += 1;
    const now = new Date().toISOString();
    const order: Order = {
      id: `ord-${db.counters.orderSeq}`,
      tokenNumber,
      customerName,
      walletId: payload.walletId,
      items: resolvedItems,
      subtotal,
      tax,
      total,
      paymentMethod: payload.paymentMethod,
      status: 'PENDING',
      createdAt: now,
      updatedAt: now,
      estimatedMinutes: maxPrep,
      notes: payload.notes.trim(),
    };
    db.orders.unshift(order);
    saveLocal(db);
    return order;
  },

  async updateOrderStatus(orderId: string, nextStatus: OrderStatus): Promise<Order> {
    if ((await detectMode()) === 'java') {
      return requestJson<Order>(`/api/orders/${orderId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: nextStatus }),
      });
    }
    const db = loadLocal();
    const order = db.orders.find((o) => o.id === orderId);
    if (!order) throw new Error('Order not found');
    if (!ALLOWED_TRANSITIONS[order.status].includes(nextStatus)) {
      throw new Error(`Cannot change order from ${order.status} to ${nextStatus}`);
    }
    if (order.status !== nextStatus && nextStatus === 'CANCELLED') {
      for (const line of order.items) {
        const dish = db.menu.find((m) => m.id === line.menuItemId);
        if (dish) {
          dish.stockCount += line.quantity;
          dish.available = true;
        }
      }
      if (order.paymentMethod === 'WALLET' && order.walletId) {
        const wallet = db.wallets.find((w) => w.id === order.walletId);
        if (wallet) {
          wallet.balance = round2(wallet.balance + order.total);
          wallet.updatedAt = new Date().toISOString();
          db.counters.txSeq += 1;
          db.transactions.unshift({
            id: `tx-${db.counters.txSeq}`,
            walletId: wallet.id,
            type: 'REFUND',
            amount: order.total,
            description: `Refund for cancelled order ${order.tokenNumber}`,
            timestamp: wallet.updatedAt,
          });
        }
      }
    }
    order.status = nextStatus;
    order.updatedAt = new Date().toISOString();
    saveLocal(db);
    return order;
  },

  // --- INVENTORY ---
  async listInventory(): Promise<InventoryItem[]> {
    if ((await detectMode()) === 'java') {
      return requestJson<InventoryItem[]>('/api/inventory');
    }
    const db = loadLocal();
    return [...db.inventory].sort((a, b) => a.name.localeCompare(b.name));
  },

  async createInventoryItem(payload: Omit<InventoryItem, 'id' | 'lastRestocked' | 'stockStatus'>): Promise<InventoryItem> {
    if ((await detectMode()) === 'java') {
      return requestJson<InventoryItem>('/api/inventory', { method: 'POST', body: JSON.stringify(payload) });
    }
    const db = loadLocal();
    if (!payload.name.trim()) throw new Error('Item name is required');
    db.counters.invSeq += 1;
    const item: InventoryItem = {
      ...payload,
      id: `inv-${db.counters.invSeq}`,
      name: payload.name.trim(),
      sku: payload.sku.trim() || `ING-${db.counters.invSeq}`,
      quantity: Math.max(0, round2(payload.quantity)),
      reorderLevel: Math.max(0, round2(payload.reorderLevel)),
      unitCost: Math.max(0, round2(payload.unitCost)),
      lastRestocked: new Date().toISOString(),
      stockStatus: computeStockStatus(payload.quantity, payload.reorderLevel),
    };
    db.inventory.push(item);
    saveLocal(db);
    return item;
  },

  async adjustInventory(id: string, delta: number, reorderLevel?: number): Promise<InventoryItem> {
    if ((await detectMode()) === 'java') {
      return requestJson<InventoryItem>(`/api/inventory/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ delta, ...(reorderLevel !== undefined ? { reorderLevel } : {}) }),
      });
    }
    const db = loadLocal();
    const item = db.inventory.find((i) => i.id === id);
    if (!item) throw new Error('Inventory item not found');
    item.quantity = Math.max(0, round2(item.quantity + delta));
    if (delta > 0) item.lastRestocked = new Date().toISOString();
    if (reorderLevel !== undefined && reorderLevel >= 0) {
      item.reorderLevel = round2(reorderLevel);
    }
    item.stockStatus = computeStockStatus(item.quantity, item.reorderLevel);
    saveLocal(db);
    return item;
  },

  async deleteInventoryItem(id: string): Promise<void> {
    if ((await detectMode()) === 'java') {
      await requestJson<void>(`/api/inventory/${id}`, { method: 'DELETE' });
      return;
    }
    const db = loadLocal();
    db.inventory = db.inventory.filter((i) => i.id !== id);
    saveLocal(db);
  },

  // --- WALLETS ---
  async listWallets(): Promise<WalletAccount[]> {
    if ((await detectMode()) === 'java') {
      return requestJson<WalletAccount[]>('/api/wallets');
    }
    const db = loadLocal();
    return [...db.wallets].sort((a, b) => a.name.localeCompare(b.name));
  },

  async createWallet(payload: {
    name: string;
    cardNumber: string;
    role: string;
    department: string;
    balance: number;
  }): Promise<WalletAccount> {
    if ((await detectMode()) === 'java') {
      return requestJson<WalletAccount>('/api/wallets', { method: 'POST', body: JSON.stringify(payload) });
    }
    const db = loadLocal();
    if (!payload.name.trim()) throw new Error('Member name is required');
    db.counters.walletSeq += 1;
    const now = new Date().toISOString();
    const account: WalletAccount = {
      id: `wal-${db.counters.walletSeq}`,
      name: payload.name.trim(),
      cardNumber: payload.cardNumber.trim() || `CM-${2100 + db.wallets.length}`,
      role: payload.role || 'Student',
      department: payload.department.trim(),
      balance: Math.max(0, round2(payload.balance)),
      updatedAt: now,
    };
    db.wallets.push(account);
    if (account.balance > 0) {
      db.counters.txSeq += 1;
      db.transactions.unshift({
        id: `tx-${db.counters.txSeq}`,
        walletId: account.id,
        type: 'TOP_UP',
        amount: account.balance,
        description: 'Opening balance',
        timestamp: now,
      });
    }
    saveLocal(db);
    return account;
  },

  async topUpWallet(id: string, amount: number, note: string): Promise<WalletAccount> {
    if ((await detectMode()) === 'java') {
      return requestJson<WalletAccount>(`/api/wallets/${id}/topup`, {
        method: 'POST',
        body: JSON.stringify({ amount, note }),
      });
    }
    const db = loadLocal();
    if (amount <= 0) throw new Error('Top-up amount must be greater than zero');
    const wallet = db.wallets.find((w) => w.id === id);
    if (!wallet) throw new Error('Wallet account not found');
    const clean = round2(amount);
    wallet.balance = round2(wallet.balance + clean);
    wallet.updatedAt = new Date().toISOString();
    db.counters.txSeq += 1;
    db.transactions.unshift({
      id: `tx-${db.counters.txSeq}`,
      walletId: wallet.id,
      type: 'TOP_UP',
      amount: clean,
      description: note.trim() || 'Counter wallet recharge',
      timestamp: wallet.updatedAt,
    });
    saveLocal(db);
    return wallet;
  },

  async listWalletTransactions(walletId: string): Promise<WalletTransaction[]> {
    if ((await detectMode()) === 'java') {
      return requestJson<WalletTransaction[]>(`/api/wallets/${walletId}/transactions`);
    }
    const db = loadLocal();
    return db.transactions
      .filter((tx) => tx.walletId === walletId)
      .sort((a, b) => b.timestamp.localeCompare(a.timestamp));
  },

  // --- REPORTS ---
  async getReportSummary(): Promise<ReportSummary> {
    if ((await detectMode()) === 'java') {
      return requestJson<ReportSummary>('/api/reports/summary');
    }
    const db = loadLocal();
    let totalRevenue = 0;
    let completedOrders = 0;
    let activeQueue = 0;
    let prepSum = 0;
    let prepCount = 0;

    const statusCounts: Record<OrderStatus, number> = {
      PENDING: 0,
      PREPARING: 0,
      READY: 0,
      COMPLETED: 0,
      CANCELLED: 0,
    };

    const categoryMap: Record<Category, number> = {
      BREAKFAST: 0,
      MAINS: 0,
      SNACKS: 0,
      BEVERAGES: 0,
      DESSERTS: 0,
    };

    const itemStats = new Map<string, { units: number; revenue: number }>();

    for (const order of db.orders) {
      statusCounts[order.status] += 1;
      if (order.status === 'PENDING' || order.status === 'PREPARING' || order.status === 'READY') {
        activeQueue += 1;
      }
      if (order.status === 'COMPLETED') completedOrders += 1;
      if (order.status !== 'CANCELLED') {
        totalRevenue += order.total;
        prepSum += order.estimatedMinutes;
        prepCount += 1;
        for (const line of order.items) {
          categoryMap[line.category] = round2((categoryMap[line.category] ?? 0) + line.lineTotal);
          const prev = itemStats.get(line.name) ?? { units: 0, revenue: 0 };
          itemStats.set(line.name, {
            units: prev.units + line.quantity,
            revenue: round2(prev.revenue + line.lineTotal),
          });
        }
      }
    }

    const lowStockItems = db.inventory.filter((i) => i.stockStatus !== 'HEALTHY').length;
    const totalWalletLiability = round2(db.wallets.reduce((sum, w) => sum + w.balance, 0));

    const categoryRevenue = (Object.keys(categoryMap) as Category[]).map((category) => ({
      category,
      revenue: round2(categoryMap[category]),
    }));

    const topSelling = [...itemStats.entries()]
      .sort((a, b) => b[1].units - a[1].units)
      .slice(0, 6)
      .map(([name, val]) => ({ name, unitsSold: val.units, revenue: val.revenue }));

    return {
      totalRevenue: round2(totalRevenue),
      totalOrders: db.orders.length,
      completedOrders,
      activeQueue,
      averagePrepMinutes: prepCount ? round2(prepSum / prepCount) : 0,
      lowStockItems,
      totalWalletLiability,
      statusCounts,
      categoryRevenue,
      topSelling,
    };
  },
};
