package canteen.model;

import canteen.util.JsonUtil;
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Kitchen pantry or packaging inventory record with reorder threshold monitoring.
 */
public class InventoryItem {
    private final String id;
    private String name;
    private String sku;
    private String category;
    private String unit;
    private double quantity;
    private double reorderLevel;
    private double unitCost;
    private String supplier;
    private String lastRestocked;

    public InventoryItem(
            String id,
            String name,
            String sku,
            String category,
            String unit,
            double quantity,
            double reorderLevel,
            double unitCost,
            String supplier,
            String lastRestocked
    ) {
        this.id = id;
        this.name = name;
        this.sku = sku;
        this.category = category;
        this.unit = unit;
        this.quantity = quantity;
        this.reorderLevel = reorderLevel;
        this.unitCost = unitCost;
        this.supplier = supplier;
        this.lastRestocked = lastRestocked;
    }

    public String getId() { return id; }
    public String getName() { return name; }
    public String getSku() { return sku; }
    public String getCategory() { return category; }
    public String getUnit() { return unit; }
    public double getQuantity() { return quantity; }
    public double getReorderLevel() { return reorderLevel; }
    public double getUnitCost() { return unitCost; }
    public String getSupplier() { return supplier; }
    public String getLastRestocked() { return lastRestocked; }

    public void setName(String name) { this.name = name; }
    public void setSku(String sku) { this.sku = sku; }
    public void setCategory(String category) { this.category = category; }
    public void setUnit(String unit) { this.unit = unit; }
    public void setQuantity(double quantity) { this.quantity = quantity; }
    public void setReorderLevel(double reorderLevel) { this.reorderLevel = reorderLevel; }
    public void setUnitCost(double unitCost) { this.unitCost = unitCost; }
    public void setSupplier(String supplier) { this.supplier = supplier; }
    public void setLastRestocked(String lastRestocked) { this.lastRestocked = lastRestocked; }

    public String getStockStatus() {
        if (quantity <= 0) {
            return "OUT";
        }
        if (quantity <= reorderLevel) {
            return "LOW";
        }
        return "HEALTHY";
    }

    public Map<String, Object> toMap() {
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("id", id);
        map.put("name", name);
        map.put("sku", sku);
        map.put("category", category);
        map.put("unit", unit);
        map.put("quantity", JsonUtil.round2(quantity));
        map.put("reorderLevel", JsonUtil.round2(reorderLevel));
        map.put("unitCost", JsonUtil.round2(unitCost));
        map.put("supplier", supplier);
        map.put("lastRestocked", lastRestocked);
        map.put("stockStatus", getStockStatus());
        return map;
    }

    public static InventoryItem fromMap(Map<String, Object> map) {
        return new InventoryItem(
                JsonUtil.asString(map.get("id")),
                JsonUtil.asString(map.get("name")),
                JsonUtil.asString(map.get("sku")),
                JsonUtil.asString(map.get("category")),
                JsonUtil.asString(map.get("unit")),
                JsonUtil.asDouble(map.get("quantity"), 0.0),
                JsonUtil.asDouble(map.get("reorderLevel"), 5.0),
                JsonUtil.asDouble(map.get("unitCost"), 0.0),
                JsonUtil.asString(map.get("supplier")),
                JsonUtil.asString(map.get("lastRestocked"))
        );
    }
}
