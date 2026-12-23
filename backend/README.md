# Trayline Java Backend

Zero-dependency REST API for the **Trayline Digital Canteen Management System**, written exclusively in standard Java (JDK 17+).

## Architecture

```text
backend/
  src/canteen/
    Main.java                       # HttpServer entrypoint (port 8080)
    http/
      ApiRouter.java                # REST routing for /api/* endpoints
      HttpUtils.java                # JSON responses, CORS, query parsing
    model/
      Category.java                 # BREAKFAST, MAINS, SNACKS, BEVERAGES, DESSERTS
      OrderStatus.java              # State machine (PENDING -> PREPARING -> READY -> COMPLETED)
      PaymentMethod.java            # WALLET, CARD, CASH
      MenuItem.java                 # Dish/beverage catalog item
      OrderItem.java                # Immutable order line snapshot
      Order.java                    # Customer order & pickup token
      InventoryItem.java            # Ingredient & packaging stock record
      WalletAccount.java            # Student/faculty/staff prepaid wallet
      WalletTransaction.java        # Debit / top-up / refund ledger record
    repository/
      CanteenStore.java             # Thread-safe store with atomic JSON persistence
    service/
      MenuService.java              # Catalog search, filtering, CRUD
      OrderService.java             # Checkout, stock deduction, status updates, refunds
      InventoryService.java         # Pantry stock levels & restocking
      WalletService.java            # Account top-ups, debits, refunds, ledger history
      ReportService.java            # Daily revenue, status counts, top dishes
    util/
      JsonUtil.java                 # Zero-dependency JSON parser & serializer
```

## Quick Start

Requires **JDK 17 or newer** (no Maven, Gradle, or external JARs needed).

### macOS / Linux
```bash
chmod +x backend/compile-and-run.sh
./backend/compile-and-run.sh
```

### Windows
```bat
backend\compile-and-run.bat
```

### Manual compile & run
```bash
cd backend
mkdir -p out
javac -d out $(find src -name '*.java')
java -cp out canteen.Main
```

Data is persisted automatically to `backend/data/canteen_data.json` using atomic file replacement.

## REST Endpoints

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/api/health` | Check backend health & JDK version |
| `GET` | `/api/menu` | List/filter menu items (`?category=&q=&available=true`) |
| `POST` | `/api/menu` | Add a new dish |
| `PUT` | `/api/menu/{id}` | Edit dish or toggle availability |
| `DELETE` | `/api/menu/{id}` | Remove dish from catalog |
| `GET` | `/api/orders` | List kitchen orders (`?status=`) |
| `POST` | `/api/orders` | Place order (validates stock & debits wallet atomically) |
| `PATCH` | `/api/orders/{id}/status` | Advance status or cancel (auto-restocks & refunds wallet) |
| `GET` | `/api/inventory` | List pantry stock items (`?status=LOW`) |
| `POST` | `/api/inventory` | Add inventory item |
| `PATCH` | `/api/inventory/{id}` | Adjust stock quantity or reorder level |
| `DELETE` | `/api/inventory/{id}` | Delete inventory item |
| `GET` | `/api/wallets` | List member wallets (`?q=`) |
| `POST` | `/api/wallets` | Create new member wallet |
| `POST` | `/api/wallets/{id}/topup` | Add prepaid funds |
| `GET` | `/api/wallets/{id}/transactions` | Fetch ledger history |
| `GET` | `/api/reports/summary` | Revenue, queue metrics, category breakdown, top dishes |
