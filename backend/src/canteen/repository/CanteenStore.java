package canteen.repository;

import canteen.model.*;
import canteen.util.JsonUtil;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicInteger;

/**
 * Thread-safe repository backed by atomic JSON file persistence at data/canteen_data.json.
 * Loads initial curated canteen seed data automatically on first run.
 */
public class CanteenStore {
    private final Path dataFile;
    private final Map<String, MenuItem> menu = new ConcurrentHashMap<>();
    private final Map<String, Order> orders = new ConcurrentHashMap<>();
    private final Map<String, InventoryItem> inventory = new ConcurrentHashMap<>();
    private final Map<String, WalletAccount> wallets = new ConcurrentHashMap<>();
    private final List<WalletTransaction> transactions = Collections.synchronizedList(new ArrayList<>());

    private final AtomicInteger menuSeq = new AtomicInteger(100);
    private final AtomicInteger orderSeq = new AtomicInteger(100);
    private final AtomicInteger invSeq = new AtomicInteger(100);
    private final AtomicInteger walletSeq = new AtomicInteger(100);
    private final AtomicInteger txSeq = new AtomicInteger(1000);
    private final AtomicInteger tokenSeq = new AtomicInteger(101);

    public CanteenStore(Path dataFile) {
        this.dataFile = dataFile;
        loadOrSeed();
    }

    public Map<String, MenuItem> menu() { return menu; }
    public Map<String, Order> orders() { return orders; }
    public Map<String, InventoryItem> inventory() { return inventory; }
    public Map<String, WalletAccount> wallets() { return wallets; }
    public List<WalletTransaction> transactions() { return transactions; }

    public String nextMenuId() { return "menu-" + menuSeq.incrementAndGet(); }
    public String nextOrderId() { return "ord-" + orderSeq.incrementAndGet(); }
    public String nextInventoryId() { return "inv-" + invSeq.incrementAndGet(); }
    public String nextWalletId() { return "wal-" + walletSeq.incrementAndGet(); }
    public String nextTxId() { return "tx-" + txSeq.incrementAndGet(); }
    public String nextTokenNumber() { return "T-" + tokenSeq.getAndIncrement(); }

    public synchronized void save() {
        try {
            if (dataFile.getParent() != null) {
                Files.createDirectories(dataFile.getParent());
            }
            Map<String, Object> root = new LinkedHashMap<>();
            Map<String, Object> counters = new LinkedHashMap<>();
            counters.put("menuSeq", menuSeq.get());
            counters.put("orderSeq", orderSeq.get());
            counters.put("invSeq", invSeq.get());
            counters.put("walletSeq", walletSeq.get());
            counters.put("txSeq", txSeq.get());
            counters.put("tokenSeq", tokenSeq.get());
            root.put("counters", counters);

            root.put("menu", menu.values().stream().map(MenuItem::toMap).toList());
            root.put("orders", orders.values().stream().map(Order::toMap).toList());
            root.put("inventory", inventory.values().stream().map(InventoryItem::toMap).toList());
            root.put("wallets", wallets.values().stream().map(WalletAccount::toMap).toList());
            synchronized (transactions) {
                root.put("transactions", transactions.stream().map(WalletTransaction::toMap).toList());
            }

            Path temp = dataFile.resolveSibling(dataFile.getFileName() + ".tmp");
            Files.writeString(temp, JsonUtil.toJson(root), StandardCharsets.UTF_8);
            try {
                Files.move(temp, dataFile, StandardCopyOption.REPLACE_EXISTING, StandardCopyOption.ATOMIC_MOVE);
            } catch (java.nio.file.AtomicMoveNotSupportedException ignored) {
                Files.move(temp, dataFile, StandardCopyOption.REPLACE_EXISTING);
            }
        } catch (IOException e) {
            throw new IllegalStateException("Failed to persist canteen store to " + dataFile, e);
        }
    }

    @SuppressWarnings("unchecked")
    private synchronized void loadOrSeed() {
        if (Files.exists(dataFile)) {
            try {
                String json = Files.readString(dataFile, StandardCharsets.UTF_8);
                Map<String, Object> root = JsonUtil.parseObject(json);
                if (root.get("counters") instanceof Map<?, ?> c) {
                    menuSeq.set(JsonUtil.asInt(c.get("menuSeq"), 100));
                    orderSeq.set(JsonUtil.asInt(c.get("orderSeq"), 100));
                    invSeq.set(JsonUtil.asInt(c.get("invSeq"), 100));
                    walletSeq.set(JsonUtil.asInt(c.get("walletSeq"), 100));
                    txSeq.set(JsonUtil.asInt(c.get("txSeq"), 1000));
                    tokenSeq.set(JsonUtil.asInt(c.get("tokenSeq"), 101));
                }
                loadList(root.get("menu"), m -> {
                    MenuItem item = MenuItem.fromMap((Map<String, Object>) m);
                    menu.put(item.getId(), item);
                });
                loadList(root.get("orders"), m -> {
                    Order order = Order.fromMap((Map<String, Object>) m);
                    orders.put(order.getId(), order);
                });
                loadList(root.get("inventory"), m -> {
                    InventoryItem item = InventoryItem.fromMap((Map<String, Object>) m);
                    inventory.put(item.getId(), item);
                });
                loadList(root.get("wallets"), m -> {
                    WalletAccount account = WalletAccount.fromMap((Map<String, Object>) m);
                    wallets.put(account.getId(), account);
                });
                loadList(root.get("transactions"), m ->
                        transactions.add(WalletTransaction.fromMap((Map<String, Object>) m)));
                return;
            } catch (Exception e) {
                System.err.println("Could not read existing data file, seeding defaults: " + e.getMessage());
            }
        }
        seedDefaults();
        save();
    }

    private void loadList(Object raw, java.util.function.Consumer<Map<?, ?>> consumer) {
        if (raw instanceof List<?> list) {
            for (Object item : list) {
                if (item instanceof Map<?, ?> map) {
                    consumer.accept(map);
                }
            }
        }
    }

    private void seedDefaults() {
        Instant now = Instant.now();

        List<MenuItem> items = List.of(
                new MenuItem(
                        "menu-101", "Masala Dosa",
                        "Crisp fermented rice crepe filled with spiced potato masala, coconut chutney, and warm sambar.",
                        Category.BREAKFAST, 6.50, 420, 8, true, true, 24,
                        "/src/assets/images/dish_masala_dosa_1798004714292.jpg"
                ),
                new MenuItem(
                        "menu-102", "Herb Chicken Grain Bowl",
                        "Char-grilled herb chicken, warm quinoa, roasted sweet potato, broccoli, avocado, and sesame tahini.",
                        Category.MAINS, 11.25, 580, 10, false, true, 18,
                        "/src/assets/images/dish_grain_bowl_1798004715314.jpg"
                ),
                new MenuItem(
                        "menu-103", "Spiced Paneer Kathi Wrap",
                        "Toasted whole-wheat flatbread stuffed with smoky paneer, peppers, red onion, and mint yogurt chutney.",
                        Category.SNACKS, 8.75, 490, 7, true, true, 20,
                        "/src/assets/images/dish_paneer_wrap_1798004714735.jpg"
                ),
                new MenuItem(
                        "menu-104", "Margherita Flatbread",
                        "Stone-baked sourdough crust topped with crushed San Marzano tomato, fresh mozzarella, and sweet basil.",
                        Category.MAINS, 9.95, 640, 11, true, true, 14,
                        "/src/assets/images/dish_margherita_flatbread_1798004714741.jpg"
                ),
                new MenuItem(
                        "menu-105", "Cold Brew Cream Latte",
                        "Slow-steeped espresso cold brew poured over clear ice with velvety sweet cream swirl.",
                        Category.BEVERAGES, 4.50, 130, 3, true, true, 40,
                        "/src/assets/images/dish_cold_coffee_1798004713722.jpg"
                ),
                new MenuItem(
                        "menu-106", "Berry Granola Parfait",
                        "Strained Greek yogurt layered with toasted oat granola, strawberries, blueberries, and wild honey.",
                        Category.DESSERTS, 5.75, 310, 2, true, true, 16,
                        "/src/assets/images/dish_berry_parfait_1798004720786.jpg"
                ),
                new MenuItem(
                        "menu-107", "Cardamom Masala Chai",
                        "Freshly brewed Assam black tea simmered with crushed green cardamom, ginger, and steamed milk.",
                        Category.BEVERAGES, 3.25, 110, 4, true, true, 35, ""
                ),
                new MenuItem(
                        "menu-108", "Avocado Sourdough Toast",
                        "Smashed avocado with flaky sea salt, chili oil, and lemon zest on grilled country sourdough.",
                        Category.BREAKFAST, 7.25, 360, 6, true, true, 15, ""
                ),
                new MenuItem(
                        "menu-109", "Crispy Vegetable Samosa Pair",
                        "Two flaky hand-folded pastries stuffed with curried potatoes and green peas, served with tamarind glaze.",
                        Category.SNACKS, 4.75, 380, 5, true, true, 30, ""
                ),
                new MenuItem(
                        "menu-110", "Dark Chocolate Fudge Square",
                        "Warm dense 70% dark cocoa square finished with roasted sea salt and espresso crumb.",
                        Category.DESSERTS, 4.25, 340, 2, true, true, 4, ""
                )
        );
        for (MenuItem item : items) {
            menu.put(item.getId(), item);
        }
        menuSeq.set(110);

        List<InventoryItem> stock = List.of(
                new InventoryItem("inv-101", "Dosa Batter", "ING-DB01", "Staples", "L", 18.0, 6.0, 2.40, "FreshMill Provisions", now.minus(1, ChronoUnit.DAYS).toString()),
                new InventoryItem("inv-102", "Organic Quinoa", "ING-QN02", "Grains", "kg", 14.5, 5.0, 4.80, "Harvest Co-op", now.minus(3, ChronoUnit.DAYS).toString()),
                new InventoryItem("inv-103", "Chicken Breast Fillet", "ING-CB03", "Proteins", "kg", 4.2, 6.0, 8.90, "Valley Farms", now.minus(1, ChronoUnit.DAYS).toString()),
                new InventoryItem("inv-104", "Fresh Paneer Block", "ING-PN04", "Dairy", "kg", 7.8, 4.0, 6.20, "Meadow Dairy", now.minus(1, ChronoUnit.DAYS).toString()),
                new InventoryItem("inv-105", "Cold Brew Concentrate", "BEV-CB05", "Beverages", "L", 3.5, 5.0, 9.50, "RoastCraft Supply", now.minus(4, ChronoUnit.DAYS).toString()),
                new InventoryItem("inv-106", "Greek Yogurt", "DAI-GY06", "Dairy", "kg", 9.0, 3.0, 4.10, "Meadow Dairy", now.minus(2, ChronoUnit.DAYS).toString()),
                new InventoryItem("inv-107", "Mozzarella Fior di Latte", "DAI-MZ07", "Dairy", "kg", 2.4, 3.5, 7.60, "Artisan Cheese Co.", now.minus(3, ChronoUnit.DAYS).toString()),
                new InventoryItem("inv-108", "Compostable Meal Bowls", "PKG-MB08", "Packaging", "pcs", 240, 100, 0.22, "GreenPack Goods", now.minus(5, ChronoUnit.DAYS).toString()),
                new InventoryItem("inv-109", "Iced Drink Cups (16oz)", "PKG-IC09", "Packaging", "pcs", 65, 120, 0.14, "GreenPack Goods", now.minus(6, ChronoUnit.DAYS).toString())
        );
        for (InventoryItem s : stock) {
            inventory.put(s.getId(), s);
        }
        invSeq.set(109);

        List<WalletAccount> accounts = List.of(
                new WalletAccount("wal-101", "Aarav Mehta", "CM-2041", "Student", "Computer Science", 48.50, now.minus(2, ChronoUnit.HOURS).toString()),
                new WalletAccount("wal-102", "Maya Lin", "CM-2088", "Student", "Architecture", 72.25, now.minus(4, ChronoUnit.HOURS).toString()),
                new WalletAccount("wal-103", "Dr. Priya Nair", "CM-1014", "Faculty", "Mechanical Engineering", 115.00, now.minus(1, ChronoUnit.DAYS).toString()),
                new WalletAccount("wal-104", "Daniel Brooks", "CM-3029", "Staff", "Library Operations", 34.75, now.minus(6, ChronoUnit.HOURS).toString()),
                new WalletAccount("wal-105", "Sofia Alvarez", "CM-2156", "Student", "Biomedical Design", 12.40, now.minus(1, ChronoUnit.DAYS).toString())
        );
        for (WalletAccount a : accounts) {
            wallets.put(a.getId(), a);
        }
        walletSeq.set(105);

        transactions.add(new WalletTransaction("tx-1001", "wal-101", "TOP_UP", 50.00, "Semester wallet top-up", now.minus(2, ChronoUnit.DAYS).toString()));
        transactions.add(new WalletTransaction("tx-1002", "wal-102", "TOP_UP", 80.00, "Online card recharge", now.minus(3, ChronoUnit.DAYS).toString()));
        transactions.add(new WalletTransaction("tx-1003", "wal-103", "TOP_UP", 125.00, "Monthly faculty dining credit", now.minus(5, ChronoUnit.DAYS).toString()));
        transactions.add(new WalletTransaction("tx-1004", "wal-101", "DEBIT", 11.81, "Order T-101", now.minus(42, ChronoUnit.MINUTES).toString()));
        transactions.add(new WalletTransaction("tx-1005", "wal-102", "DEBIT", 13.91, "Order T-102", now.minus(28, ChronoUnit.MINUTES).toString()));
        txSeq.set(1005);

        Order o1 = new Order(
                "ord-101", "T-101", "Aarav Mehta", "wal-101",
                List.of(
                        new OrderItem("menu-101", "Masala Dosa", 6.50, 1, "BREAKFAST", "Extra sambar"),
                        new OrderItem("menu-105", "Cold Brew Cream Latte", 4.50, 1, "BEVERAGES", "Light ice")
                ),
                11.00, 0.55, 11.55, PaymentMethod.WALLET, OrderStatus.COMPLETED,
                now.minus(42, ChronoUnit.MINUTES).toString(), now.minus(31, ChronoUnit.MINUTES).toString(),
                8, "Pickup counter A"
        );
        Order o2 = new Order(
                "ord-102", "T-102", "Maya Lin", "wal-102",
                List.of(
                        new OrderItem("menu-102", "Herb Chicken Grain Bowl", 11.25, 1, "MAINS", ""),
                        new OrderItem("menu-107", "Cardamom Masala Chai", 3.25, 1, "BEVERAGES", "")
                ),
                14.50, 0.73, 15.23, PaymentMethod.WALLET, OrderStatus.READY,
                now.minus(14, ChronoUnit.MINUTES).toString(), now.minus(3, ChronoUnit.MINUTES).toString(),
                10, ""
        );
        Order o3 = new Order(
                "ord-103", "T-103", "Dr. Priya Nair", "wal-103",
                List.of(
                        new OrderItem("menu-103", "Spiced Paneer Kathi Wrap", 8.75, 2, "SNACKS", "Mild spice"),
                        new OrderItem("menu-106", "Berry Granola Parfait", 5.75, 1, "DESSERTS", "")
                ),
                23.25, 1.16, 24.41, PaymentMethod.WALLET, OrderStatus.PREPARING,
                now.minus(7, ChronoUnit.MINUTES).toString(), now.minus(4, ChronoUnit.MINUTES).toString(),
                8, "Cut wraps in halves"
        );
        Order o4 = new Order(
                "ord-104", "T-104", "Daniel Brooks", "wal-104",
                List.of(
                        new OrderItem("menu-104", "Margherita Flatbread", 9.95, 1, "MAINS", ""),
                        new OrderItem("menu-105", "Cold Brew Cream Latte", 4.50, 1, "BEVERAGES", "")
                ),
                14.45, 0.72, 15.17, PaymentMethod.CARD, OrderStatus.PENDING,
                now.minus(2, ChronoUnit.MINUTES).toString(), now.minus(2, ChronoUnit.MINUTES).toString(),
                11, ""
        );
        Order o5 = new Order(
                "ord-105", "T-105", "Sofia Alvarez", "wal-105",
                List.of(
                        new OrderItem("menu-108", "Avocado Sourdough Toast", 7.25, 1, "BREAKFAST", ""),
                        new OrderItem("menu-109", "Crispy Vegetable Samosa Pair", 4.75, 1, "SNACKS", "")
                ),
                12.00, 0.60, 12.60, PaymentMethod.CASH, OrderStatus.COMPLETED,
                now.minus(95, ChronoUnit.MINUTES).toString(), now.minus(82, ChronoUnit.MINUTES).toString(),
                7, ""
        );
        for (Order o : List.of(o1, o2, o3, o4, o5)) {
            orders.put(o.getId(), o);
        }
        orderSeq.set(105);
        tokenSeq.set(106);
    }
}
