package canteen.model;

import canteen.util.JsonUtil;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Customer order placed at the digital canteen counter.
 */
public class Order {
    private final String id;
    private final String tokenNumber;
    private final String customerName;
    private final String walletId;
    private final List<OrderItem> items;
    private final double subtotal;
    private final double tax;
    private final double total;
    private final PaymentMethod paymentMethod;
    private OrderStatus status;
    private final String createdAt;
    private String updatedAt;
    private final int estimatedMinutes;
    private final String notes;

    public Order(
            String id,
            String tokenNumber,
            String customerName,
            String walletId,
            List<OrderItem> items,
            double subtotal,
            double tax,
            double total,
            PaymentMethod paymentMethod,
            OrderStatus status,
            String createdAt,
            String updatedAt,
            int estimatedMinutes,
            String notes
    ) {
        this.id = id;
        this.tokenNumber = tokenNumber;
        this.customerName = customerName;
        this.walletId = walletId == null ? "" : walletId;
        this.items = new ArrayList<>(items);
        this.subtotal = subtotal;
        this.tax = tax;
        this.total = total;
        this.paymentMethod = paymentMethod;
        this.status = status;
        this.createdAt = createdAt;
        this.updatedAt = updatedAt;
        this.estimatedMinutes = estimatedMinutes;
        this.notes = notes == null ? "" : notes;
    }

    public String getId() { return id; }
    public String getTokenNumber() { return tokenNumber; }
    public String getCustomerName() { return customerName; }
    public String getWalletId() { return walletId; }
    public List<OrderItem> getItems() { return items; }
    public double getSubtotal() { return subtotal; }
    public double getTax() { return tax; }
    public double getTotal() { return total; }
    public PaymentMethod getPaymentMethod() { return paymentMethod; }
    public OrderStatus getStatus() { return status; }
    public String getCreatedAt() { return createdAt; }
    public String getUpdatedAt() { return updatedAt; }
    public int getEstimatedMinutes() { return estimatedMinutes; }
    public String getNotes() { return notes; }

    public void setStatus(OrderStatus status) { this.status = status; }
    public void setUpdatedAt(String updatedAt) { this.updatedAt = updatedAt; }

    public Map<String, Object> toMap() {
        List<Map<String, Object>> itemMaps = new ArrayList<>();
        for (OrderItem item : items) {
            itemMaps.add(item.toMap());
        }
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("id", id);
        map.put("tokenNumber", tokenNumber);
        map.put("customerName", customerName);
        map.put("walletId", walletId);
        map.put("items", itemMaps);
        map.put("subtotal", JsonUtil.round2(subtotal));
        map.put("tax", JsonUtil.round2(tax));
        map.put("total", JsonUtil.round2(total));
        map.put("paymentMethod", paymentMethod.name());
        map.put("status", status.name());
        map.put("createdAt", createdAt);
        map.put("updatedAt", updatedAt);
        map.put("estimatedMinutes", estimatedMinutes);
        map.put("notes", notes);
        return map;
    }

    @SuppressWarnings("unchecked")
    public static Order fromMap(Map<String, Object> map) {
        List<OrderItem> items = new ArrayList<>();
        Object rawItems = map.get("items");
        if (rawItems instanceof List<?> list) {
            for (Object entry : list) {
                if (entry instanceof Map<?, ?> m) {
                    items.add(OrderItem.fromMap((Map<String, Object>) m));
                }
            }
        }
        return new Order(
                JsonUtil.asString(map.get("id")),
                JsonUtil.asString(map.get("tokenNumber")),
                JsonUtil.asString(map.get("customerName")),
                JsonUtil.asString(map.get("walletId")),
                items,
                JsonUtil.asDouble(map.get("subtotal"), 0.0),
                JsonUtil.asDouble(map.get("tax"), 0.0),
                JsonUtil.asDouble(map.get("total"), 0.0),
                PaymentMethod.fromString(JsonUtil.asString(map.get("paymentMethod"))),
                OrderStatus.fromString(JsonUtil.asString(map.get("status"))),
                JsonUtil.asString(map.get("createdAt")),
                JsonUtil.asString(map.get("updatedAt")),
                JsonUtil.asInt(map.get("estimatedMinutes"), 8),
                JsonUtil.asString(map.get("notes"))
        );
    }
}
