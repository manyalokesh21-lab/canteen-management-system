package canteen.model;

import canteen.util.JsonUtil;
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Represents a sellable dish or beverage in the canteen catalog.
 */
public class MenuItem {
    private String id;
    private String name;
    private String description;
    private Category category;
    private double price;
    private int calories;
    private int prepMinutes;
    private boolean vegetarian;
    private boolean available;
    private int stockCount;
    private String imageUrl;

    public MenuItem(
            String id,
            String name,
            String description,
            Category category,
            double price,
            int calories,
            int prepMinutes,
            boolean vegetarian,
            boolean available,
            int stockCount,
            String imageUrl
    ) {
        this.id = id;
        this.name = name;
        this.description = description;
        this.category = category;
        this.price = price;
        this.calories = calories;
        this.prepMinutes = prepMinutes;
        this.vegetarian = vegetarian;
        this.available = available;
        this.stockCount = stockCount;
        this.imageUrl = imageUrl;
    }

    public String getId() { return id; }
    public String getName() { return name; }
    public String getDescription() { return description; }
    public Category getCategory() { return category; }
    public double getPrice() { return price; }
    public int getCalories() { return calories; }
    public int getPrepMinutes() { return prepMinutes; }
    public boolean isVegetarian() { return vegetarian; }
    public boolean isAvailable() { return available; }
    public int getStockCount() { return stockCount; }
    public String getImageUrl() { return imageUrl; }

    public void setName(String name) { this.name = name; }
    public void setDescription(String description) { this.description = description; }
    public void setCategory(Category category) { this.category = category; }
    public void setPrice(double price) { this.price = price; }
    public void setCalories(int calories) { this.calories = calories; }
    public void setPrepMinutes(int prepMinutes) { this.prepMinutes = prepMinutes; }
    public void setVegetarian(boolean vegetarian) { this.vegetarian = vegetarian; }
    public void setAvailable(boolean available) { this.available = available; }
    public void setStockCount(int stockCount) { this.stockCount = stockCount; }
    public void setImageUrl(String imageUrl) { this.imageUrl = imageUrl; }

    public Map<String, Object> toMap() {
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("id", id);
        map.put("name", name);
        map.put("description", description);
        map.put("category", category.name());
        map.put("price", JsonUtil.round2(price));
        map.put("calories", calories);
        map.put("prepMinutes", prepMinutes);
        map.put("vegetarian", vegetarian);
        map.put("available", available);
        map.put("stockCount", stockCount);
        map.put("imageUrl", imageUrl == null ? "" : imageUrl);
        return map;
    }

    public static MenuItem fromMap(Map<String, Object> map) {
        return new MenuItem(
                JsonUtil.asString(map.get("id")),
                JsonUtil.asString(map.get("name")),
                JsonUtil.asString(map.get("description")),
                Category.fromString(JsonUtil.asString(map.get("category"))),
                JsonUtil.asDouble(map.get("price"), 0.0),
                JsonUtil.asInt(map.get("calories"), 0),
                JsonUtil.asInt(map.get("prepMinutes"), 5),
                JsonUtil.asBoolean(map.get("vegetarian"), true),
                JsonUtil.asBoolean(map.get("available"), true),
                JsonUtil.asInt(map.get("stockCount"), 20),
                JsonUtil.asString(map.get("imageUrl"))
        );
    }
}
