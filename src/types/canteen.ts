export type Category = 'BREAKFAST' | 'MAINS' | 'SNACKS' | 'BEVERAGES' | 'DESSERTS';

export type OrderStatus = 'PENDING' | 'PREPARING' | 'READY' | 'COMPLETED' | 'CANCELLED';

export type PaymentMethod = 'WALLET' | 'CARD' | 'CASH';

export type StockStatus = 'HEALTHY' | 'LOW' | 'OUT';

export interface MenuItem {
  id: string;
  name: string;
  description: string;
  category: Category;
  price: number;
  calories: number;
  prepMinutes: number;
  vegetarian: boolean;
  available: boolean;
  stockCount: number;
  imageUrl: string;
}

export interface OrderItem {
  menuItemId: string;
  name: string;
  unitPrice: number;
  quantity: number;
  category: Category;
  notes: string;
  lineTotal: number;
}

export interface Order {
  id: string;
  tokenNumber: string;
  customerName: string;
  walletId: string;
  items: OrderItem[];
  subtotal: number;
  tax: number;
  total: number;
  paymentMethod: PaymentMethod;
  status: OrderStatus;
  createdAt: string;
  updatedAt: string;
  estimatedMinutes: number;
  notes: string;
}

export interface InventoryItem {
  id: string;
  name: string;
  sku: string;
  category: string;
  unit: string;
  quantity: number;
  reorderLevel: number;
  unitCost: number;
  supplier: string;
  lastRestocked: string;
  stockStatus: StockStatus;
}

export interface WalletAccount {
  id: string;
  name: string;
  cardNumber: string;
  role: string;
  department: string;
  balance: number;
  updatedAt: string;
}

export interface WalletTransaction {
  id: string;
  walletId: string;
  type: 'TOP_UP' | 'DEBIT' | 'REFUND';
  amount: number;
  description: string;
  timestamp: string;
}

export interface ReportSummary {
  totalRevenue: number;
  totalOrders: number;
  completedOrders: number;
  activeQueue: number;
  averagePrepMinutes: number;
  lowStockItems: number;
  totalWalletLiability: number;
  statusCounts: Record<OrderStatus, number>;
  categoryRevenue: Array<{ category: Category; revenue: number }>;
  topSelling: Array<{ name: string; unitsSold: number; revenue: number }>;
}

export interface CartEntry {
  item: MenuItem;
  quantity: number;
  notes: string;
}

export interface CreateOrderPayload {
  customerName: string;
  walletId: string;
  paymentMethod: PaymentMethod;
  notes: string;
  items: Array<{
    menuItemId: string;
    quantity: number;
    notes: string;
  }>;
}

export type AppView = 'counter' | 'kitchen' | 'menu' | 'inventory' | 'wallets' | 'reports' | 'backend';

export const CATEGORY_LABELS: Record<Category, string> = {
  BREAKFAST: 'Breakfast',
  MAINS: 'Mains',
  SNACKS: 'Snacks',
  BEVERAGES: 'Beverages',
  DESSERTS: 'Desserts',
};

export const STATUS_LABELS: Record<OrderStatus, string> = {
  PENDING: 'Pending',
  PREPARING: 'Preparing',
  READY: 'Ready',
  COMPLETED: 'Completed',
  CANCELLED: 'Cancelled',
};
