package canteen.model;

import canteen.util.JsonUtil;
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Line item snapshot stored inside an Order so price changes never alter past receipts.
 */
public class OrderItem {
    private final String menuItemId;
    private final String name;
    private final double unitPrice;
    private final int quantity;
    private final String category;
    private final String notes;

    public OrderItem(
            String menuItemId,
            String name,
            double unitPrice,
            int quantity,
            String category,
            String notes
    ) {
        this.menuItemId = menuItemId;
        this.name = name;
        this.unitPrice = unitPrice;
        this.quantity = quantity;
        this.category = category;
        this.notes = notes == null ? "" : notes;
    }

    public String getMenuItemId() { return menuItemId; }
    public String getName() { return name; }
    public double getUnitPrice() { return unitPrice; }
    public int getQuantity() { return quantity; }
    public String getCategory() { return category; }
    public String getNotes() { return notes; }
    public double getLineTotal() { return JsonUtil.round2(unitPrice * quantity); }

    public Map<String, Object> toMap() {
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("menuItemId", menuItemId);
        map.put("name", name);
        map.put("unitPrice", JsonUtil.round2(unitPrice));
        map.put("quantity", quantity);
        map.put("category", category);
        map.put("notes", notes);
        map.put("lineTotal", getLineTotal());
        return map;
    }

    public static OrderItem fromMap(Map<String, Object> map) {
        return new OrderItem(
                JsonUtil.asString(map.get("menuItemId")),
                JsonUtil.asString(map.get("name")),
                JsonUtil.asDouble(map.get("unitPrice"), 0.0),
                JsonUtil.asInt(map.get("quantity"), 1),
                JsonUtil.asString(map.get("category")),
                JsonUtil.asString(map.get("notes"))
        );
    }
}
