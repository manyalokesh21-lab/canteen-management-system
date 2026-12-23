package canteen.service;

import canteen.model.Category;
import canteen.model.MenuItem;
import canteen.repository.CanteenStore;
import canteen.util.JsonUtil;

import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.NoSuchElementException;

/**
 * Business logic for browsing, creating, updating, and toggling canteen menu items.
 */
public class MenuService {
    private final CanteenStore store;

    public MenuService(CanteenStore store) {
        this.store = store;
    }

    public List<MenuItem> list(String categoryFilter, String searchQuery, boolean onlyAvailable) {
        String q = searchQuery == null ? "" : searchQuery.trim().toLowerCase();
        return store.menu().values().stream()
                .filter(item -> categoryFilter == null || categoryFilter.isBlank() || categoryFilter.equalsIgnoreCase("ALL")
                        || item.getCategory().name().equalsIgnoreCase(categoryFilter.trim()))
                .filter(item -> !onlyAvailable || (item.isAvailable() && item.getStockCount() > 0))
                .filter(item -> q.isEmpty()
                        || item.getName().toLowerCase().contains(q)
                        || item.getDescription().toLowerCase().contains(q))
                .sorted(Comparator.comparing(MenuItem::getCategory).thenComparing(MenuItem::getName))
                .toList();
    }

    public MenuItem getById(String id) {
        MenuItem item = store.menu().get(id);
        if (item == null) {
            throw new NoSuchElementException("Menu item not found: " + id);
        }
        return item;
    }

    public synchronized MenuItem create(Map<String, Object> body) {
        String name = JsonUtil.asString(body.get("name")).trim();
        if (name.isEmpty()) {
            throw new IllegalArgumentException("Dish name is required");
        }
        double price = JsonUtil.asDouble(body.get("price"), -1);
        if (price <= 0) {
            throw new IllegalArgumentException("Price must be greater than zero");
        }
        String id = store.nextMenuId();
        MenuItem item = new MenuItem(
                id,
                name,
                JsonUtil.asString(body.get("description")).trim(),
                Category.fromString(JsonUtil.asString(body.get("category"))),
                JsonUtil.round2(price),
                Math.max(0, JsonUtil.asInt(body.get("calories"), 0)),
                Math.max(1, JsonUtil.asInt(body.get("prepMinutes"), 5)),
                JsonUtil.asBoolean(body.get("vegetarian"), true),
                JsonUtil.asBoolean(body.get("available"), true),
                Math.max(0, JsonUtil.asInt(body.get("stockCount"), 20)),
                JsonUtil.asString(body.get("imageUrl")).trim()
        );
        store.menu().put(id, item);
        store.save();
        return item;
    }

    public synchronized MenuItem update(String id, Map<String, Object> body) {
        MenuItem item = getById(id);
        if (body.containsKey("name")) {
            String name = JsonUtil.asString(body.get("name")).trim();
            if (name.isEmpty()) throw new IllegalArgumentException("Dish name cannot be empty");
            item.setName(name);
        }
        if (body.containsKey("description")) {
            item.setDescription(JsonUtil.asString(body.get("description")).trim());
        }
        if (body.containsKey("category")) {
            item.setCategory(Category.fromString(JsonUtil.asString(body.get("category"))));
        }
        if (body.containsKey("price")) {
            double price = JsonUtil.asDouble(body.get("price"), -1);
            if (price <= 0) throw new IllegalArgumentException("Price must be greater than zero");
            item.setPrice(JsonUtil.round2(price));
        }
        if (body.containsKey("calories")) {
            item.setCalories(Math.max(0, JsonUtil.asInt(body.get("calories"), item.getCalories())));
        }
        if (body.containsKey("prepMinutes")) {
            item.setPrepMinutes(Math.max(1, JsonUtil.asInt(body.get("prepMinutes"), item.getPrepMinutes())));
        }
        if (body.containsKey("vegetarian")) {
            item.setVegetarian(JsonUtil.asBoolean(body.get("vegetarian"), item.isVegetarian()));
        }
        if (body.containsKey("available")) {
            item.setAvailable(JsonUtil.asBoolean(body.get("available"), item.isAvailable()));
        }
        if (body.containsKey("stockCount")) {
            int stock = Math.max(0, JsonUtil.asInt(body.get("stockCount"), item.getStockCount()));
            item.setStockCount(stock);
            if (stock == 0) {
                item.setAvailable(false);
            }
        }
        if (body.containsKey("imageUrl")) {
            item.setImageUrl(JsonUtil.asString(body.get("imageUrl")).trim());
        }
        store.save();
        return item;
    }

    public synchronized void delete(String id) {
        if (store.menu().remove(id) == null) {
            throw new NoSuchElementException("Menu item not found: " + id);
        }
        store.save();
    }
}
