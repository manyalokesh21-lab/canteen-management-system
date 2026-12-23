package canteen.service;

import canteen.model.*;
import canteen.repository.CanteenStore;
import canteen.util.JsonUtil;

import java.time.Instant;
import java.util.*;

/**
 * Handles order checkout, stock deduction, token numbering, and kitchen status transitions.
 */
public class OrderService {
    private static final double TAX_RATE = 0.05;

    private final CanteenStore store;
    private final WalletService walletService;

    public OrderService(CanteenStore store, WalletService walletService) {
        this.store = store;
        this.walletService = walletService;
    }

    public List<Order> listOrders(String statusFilter) {
        return store.orders().values().stream()
                .filter(o -> statusFilter == null || statusFilter.isBlank() || statusFilter.equalsIgnoreCase("ALL")
                        || o.getStatus().name().equalsIgnoreCase(statusFilter.trim()))
                .sorted(Comparator.comparing(Order::getCreatedAt).reversed())
                .toList();
    }

    public Order getById(String id) {
        Order order = store.orders().get(id);
        if (order == null) {
            throw new NoSuchElementException("Order not found: " + id);
        }
        return order;
    }

    @SuppressWarnings("unchecked")
    public synchronized Order placeOrder(Map<String, Object> body) {
        String customerName = JsonUtil.asString(body.get("customerName")).trim();
        if (customerName.isEmpty()) {
            customerName = "Walk-in Guest";
        }
        String walletId = JsonUtil.asString(body.get("walletId")).trim();
        PaymentMethod paymentMethod = PaymentMethod.fromString(JsonUtil.asString(body.get("paymentMethod")));
        String orderNotes = JsonUtil.asString(body.get("notes")).trim();

        Object rawItems = body.get("items");
        if (!(rawItems instanceof List<?> list) || list.isEmpty()) {
            throw new IllegalArgumentException("Order must contain at least one item");
        }

        List<OrderItem> resolvedItems = new ArrayList<>();
        double subtotal = 0.0;
        int maxPrep = 4;

        // Validate all line items and stock before mutating state
        Map<String, Integer> requestedCounts = new LinkedHashMap<>();
        for (Object entry : list) {
            if (!(entry instanceof Map<?, ?> m)) continue;
            String menuItemId = JsonUtil.asString(m.get("menuItemId")).trim();
            int qty = JsonUtil.asInt(m.get("quantity"), 0);
            if (qty <= 0) {
                throw new IllegalArgumentException("Item quantity must be at least 1");
            }
            MenuItem dish = store.menu().get(menuItemId);
            if (dish == null) {
                throw new NoSuchElementException("Menu item not found: " + menuItemId);
            }
            int cumulativeQty = requestedCounts.getOrDefault(menuItemId, 0) + qty;
            if (!dish.isAvailable() || dish.getStockCount() < cumulativeQty) {
                throw new IllegalStateException("Insufficient stock for " + dish.getName());
            }
            requestedCounts.put(menuItemId, cumulativeQty);
            resolvedItems.add(new OrderItem(
                    dish.getId(),
                    dish.getName(),
                    dish.getPrice(),
                    qty,
                    dish.getCategory().name(),
                    JsonUtil.asString(m.get("notes")).trim()
            ));
            subtotal += dish.getPrice() * qty;
            maxPrep = Math.max(maxPrep, dish.getPrepMinutes());
        }

        subtotal = JsonUtil.round2(subtotal);
        double tax = JsonUtil.round2(subtotal * TAX_RATE);
        double total = JsonUtil.round2(subtotal + tax);

        if (paymentMethod == PaymentMethod.WALLET) {
            if (walletId.isEmpty()) {
                throw new IllegalArgumentException("A member wallet must be selected for wallet payment");
            }
            WalletAccount account = walletService.getById(walletId);
            if (account.getBalance() < total) {
                throw new IllegalStateException("Insufficient wallet balance (" + account.getBalance() + " available, " + total + " required)");
            }
            if (customerName.equals("Walk-in Guest")) {
                customerName = account.getName();
            }
        }

        // Apply mutations atomically
        String token = store.nextTokenNumber();
        String now = Instant.now().toString();
        for (Map.Entry<String, Integer> entry : requestedCounts.entrySet()) {
            MenuItem dish = store.menu().get(entry.getKey());
            int remaining = Math.max(0, dish.getStockCount() - entry.getValue());
            dish.setStockCount(remaining);
            if (remaining == 0) {
                dish.setAvailable(false);
            }
        }

        if (paymentMethod == PaymentMethod.WALLET) {
            walletService.debit(walletId, total, "Order " + token);
        }

        Order order = new Order(
                store.nextOrderId(),
                token,
                customerName,
                walletId,
                resolvedItems,
                subtotal,
                tax,
                total,
                paymentMethod,
                OrderStatus.PENDING,
                now,
                now,
                maxPrep,
                orderNotes
        );
        store.orders().put(order.getId(), order);
        store.save();
        return order;
    }

    public synchronized Order updateStatus(String orderId, String nextStatusRaw) {
        Order order = getById(orderId);
        OrderStatus next = OrderStatus.fromString(nextStatusRaw);
        if (!order.getStatus().canTransitionTo(next)) {
            throw new IllegalStateException("Cannot transition order " + order.getTokenNumber()
                    + " from " + order.getStatus() + " to " + next);
        }
        if (order.getStatus() != next && next == OrderStatus.CANCELLED) {
            // Restore menu stock and refund wallet when an active order is cancelled
            for (OrderItem item : order.getItems()) {
                MenuItem dish = store.menu().get(item.getMenuItemId());
                if (dish != null) {
                    dish.setStockCount(dish.getStockCount() + item.getQuantity());
                    dish.setAvailable(true);
                }
            }
            if (order.getPaymentMethod() == PaymentMethod.WALLET && !order.getWalletId().isEmpty()) {
                walletService.refund(order.getWalletId(), order.getTotal(), "Refund for cancelled order " + order.getTokenNumber());
            }
        }
        order.setStatus(next);
        order.setUpdatedAt(Instant.now().toString());
        store.save();
        return order;
    }
}
