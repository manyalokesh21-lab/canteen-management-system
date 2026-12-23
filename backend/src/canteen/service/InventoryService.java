package canteen.service;

import canteen.model.InventoryItem;
import canteen.repository.CanteenStore;
import canteen.util.JsonUtil;

import java.time.Instant;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.NoSuchElementException;

/**
 * Manages pantry stock levels, restocking adjustments, and reorder alerts.
 */
public class InventoryService {
    private final CanteenStore store;

    public InventoryService(CanteenStore store) {
        this.store = store;
    }

    public List<InventoryItem> list(String filter) {
        return store.inventory().values().stream()
                .filter(i -> {
                    if (filter == null || filter.isBlank() || filter.equalsIgnoreCase("ALL")) return true;
                    return i.getStockStatus().equalsIgnoreCase(filter.trim());
                })
                .sorted(Comparator.comparing(InventoryItem::getName))
                .toList();
    }

    public InventoryItem getById(String id) {
        InventoryItem item = store.inventory().get(id);
        if (item == null) {
            throw new NoSuchElementException("Inventory item not found: " + id);
        }
        return item;
    }

    public synchronized InventoryItem create(Map<String, Object> body) {
        String name = JsonUtil.asString(body.get("name")).trim();
        if (name.isEmpty()) {
            throw new IllegalArgumentException("Inventory item name is required");
        }
        String sku = JsonUtil.asString(body.get("sku")).trim();
        if (sku.isEmpty()) {
            sku = "ING-" + (100 + store.inventory().size());
        }
        InventoryItem item = new InventoryItem(
                store.nextInventoryId(),
                name,
                sku,
                JsonUtil.asString(body.get("category")).trim().isEmpty() ? "Staples" : JsonUtil.asString(body.get("category")).trim(),
                JsonUtil.asString(body.get("unit")).trim().isEmpty() ? "kg" : JsonUtil.asString(body.get("unit")).trim(),
                Math.max(0.0, JsonUtil.asDouble(body.get("quantity"), 0.0)),
                Math.max(0.0, JsonUtil.asDouble(body.get("reorderLevel"), 5.0)),
                Math.max(0.0, JsonUtil.asDouble(body.get("unitCost"), 0.0)),
                JsonUtil.asString(body.get("supplier")).trim(),
                Instant.now().toString()
        );
        store.inventory().put(item.getId(), item);
        store.save();
        return item;
    }

    public synchronized InventoryItem adjustStock(String id, double delta, Double newReorderLevel) {
        InventoryItem item = getById(id);
        double updated = JsonUtil.round2(Math.max(0.0, item.getQuantity() + delta));
        item.setQuantity(updated);
        if (delta > 0) {
            item.setLastRestocked(Instant.now().toString());
        }
        if (newReorderLevel != null && newReorderLevel >= 0) {
            item.setReorderLevel(JsonUtil.round2(newReorderLevel));
        }
        store.save();
        return item;
    }

    public synchronized void delete(String id) {
        if (store.inventory().remove(id) == null) {
            throw new NoSuchElementException("Inventory item not found: " + id);
        }
        store.save();
    }
}
