package canteen.http;

import canteen.model.InventoryItem;
import canteen.model.MenuItem;
import canteen.model.Order;
import canteen.model.WalletAccount;
import canteen.service.*;
import canteen.util.JsonUtil;
import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpHandler;

import java.io.IOException;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.NoSuchElementException;

/**
 * Dispatches all /api/* REST endpoints to their corresponding Java service layer.
 *
 * Supported routes:
 *   GET    /api/health
 *   GET    /api/menu?category=&q=&available=true
 *   POST   /api/menu
 *   PUT    /api/menu/{id}
 *   DELETE /api/menu/{id}
 *   GET    /api/orders?status=
 *   POST   /api/orders
 *   PATCH  /api/orders/{id}/status
 *   GET    /api/inventory?status=
 *   POST   /api/inventory
 *   PATCH  /api/inventory/{id}
 *   DELETE /api/inventory/{id}
 *   GET    /api/wallets?q=
 *   POST   /api/wallets
 *   POST   /api/wallets/{id}/topup
 *   GET    /api/wallets/{id}/transactions
 *   GET    /api/reports/summary
 */
public class ApiRouter implements HttpHandler {
    private final MenuService menuService;
    private final OrderService orderService;
    private final InventoryService inventoryService;
    private final WalletService walletService;
    private final ReportService reportService;

    public ApiRouter(
            MenuService menuService,
            OrderService orderService,
            InventoryService inventoryService,
            WalletService walletService,
            ReportService reportService
    ) {
        this.menuService = menuService;
        this.orderService = orderService;
        this.inventoryService = inventoryService;
        this.walletService = walletService;
        this.reportService = reportService;
    }

    @Override
    public void handle(HttpExchange exchange) throws IOException {
        String method = exchange.getRequestMethod().toUpperCase();
        if (method.equals("OPTIONS")) {
            HttpUtils.sendNoContent(exchange);
            return;
        }

        String path = exchange.getRequestURI().getPath();
        Map<String, String> query = HttpUtils.parseQuery(exchange.getRequestURI().getRawQuery());

        try {
            if (path.equals("/api/health") && method.equals("GET")) {
                Map<String, Object> ok = new LinkedHashMap<>();
                ok.put("status", "ok");
                ok.put("service", "trayline-java-backend");
                ok.put("runtime", System.getProperty("java.version"));
                HttpUtils.sendJson(exchange, 200, ok);
                return;
            }

            if (path.equals("/api/reports/summary") && method.equals("GET")) {
                HttpUtils.sendJson(exchange, 200, reportService.buildSummary());
                return;
            }

            // Menu routes
            if (path.equals("/api/menu")) {
                if (method.equals("GET")) {
                    boolean onlyAvailable = "true".equalsIgnoreCase(query.get("available"));
                    var items = menuService.list(query.get("category"), query.get("q"), onlyAvailable)
                            .stream().map(MenuItem::toMap).toList();
                    HttpUtils.sendJson(exchange, 200, items);
                    return;
                }
                if (method.equals("POST")) {
                    Map<String, Object> body = JsonUtil.parseObject(HttpUtils.readBody(exchange));
                    HttpUtils.sendJson(exchange, 201, menuService.create(body).toMap());
                    return;
                }
            }
            if (path.startsWith("/api/menu/")) {
                String id = path.substring("/api/menu/".length());
                if (method.equals("GET")) {
                    HttpUtils.sendJson(exchange, 200, menuService.getById(id).toMap());
                    return;
                }
                if (method.equals("PUT") || method.equals("PATCH")) {
                    Map<String, Object> body = JsonUtil.parseObject(HttpUtils.readBody(exchange));
                    HttpUtils.sendJson(exchange, 200, menuService.update(id, body).toMap());
                    return;
                }
                if (method.equals("DELETE")) {
                    menuService.delete(id);
                    HttpUtils.sendNoContent(exchange);
                    return;
                }
            }

            // Order routes
            if (path.equals("/api/orders")) {
                if (method.equals("GET")) {
                    var list = orderService.listOrders(query.get("status"))
                            .stream().map(Order::toMap).toList();
                    HttpUtils.sendJson(exchange, 200, list);
                    return;
                }
                if (method.equals("POST")) {
                    Map<String, Object> body = JsonUtil.parseObject(HttpUtils.readBody(exchange));
                    HttpUtils.sendJson(exchange, 201, orderService.placeOrder(body).toMap());
                    return;
                }
            }
            if (path.startsWith("/api/orders/") && path.endsWith("/status") && method.equals("PATCH")) {
                String id = path.substring("/api/orders/".length(), path.length() - "/status".length());
                Map<String, Object> body = JsonUtil.parseObject(HttpUtils.readBody(exchange));
                Order updated = orderService.updateStatus(id, JsonUtil.asString(body.get("status")));
                HttpUtils.sendJson(exchange, 200, updated.toMap());
                return;
            }
            if (path.startsWith("/api/orders/") && method.equals("GET")) {
                String id = path.substring("/api/orders/".length());
                HttpUtils.sendJson(exchange, 200, orderService.getById(id).toMap());
                return;
            }

            // Inventory routes
            if (path.equals("/api/inventory")) {
                if (method.equals("GET")) {
                    var list = inventoryService.list(query.get("status"))
                            .stream().map(InventoryItem::toMap).toList();
                    HttpUtils.sendJson(exchange, 200, list);
                    return;
                }
                if (method.equals("POST")) {
                    Map<String, Object> body = JsonUtil.parseObject(HttpUtils.readBody(exchange));
                    HttpUtils.sendJson(exchange, 201, inventoryService.create(body).toMap());
                    return;
                }
            }
            if (path.startsWith("/api/inventory/")) {
                String id = path.substring("/api/inventory/".length());
                if (method.equals("PATCH") || method.equals("PUT")) {
                    Map<String, Object> body = JsonUtil.parseObject(HttpUtils.readBody(exchange));
                    double delta = JsonUtil.asDouble(body.get("delta"), 0.0);
                    Double reorder = body.containsKey("reorderLevel")
                            ? JsonUtil.asDouble(body.get("reorderLevel"), 0.0) : null;
                    HttpUtils.sendJson(exchange, 200, inventoryService.adjustStock(id, delta, reorder).toMap());
                    return;
                }
                if (method.equals("DELETE")) {
                    inventoryService.delete(id);
                    HttpUtils.sendNoContent(exchange);
                    return;
                }
            }

            // Wallet routes
            if (path.equals("/api/wallets")) {
                if (method.equals("GET")) {
                    var list = walletService.listWallets(query.get("q"))
                            .stream().map(WalletAccount::toMap).toList();
                    HttpUtils.sendJson(exchange, 200, list);
                    return;
                }
                if (method.equals("POST")) {
                    Map<String, Object> body = JsonUtil.parseObject(HttpUtils.readBody(exchange));
                    HttpUtils.sendJson(exchange, 201, walletService.createAccount(body).toMap());
                    return;
                }
            }
            if (path.startsWith("/api/wallets/") && path.endsWith("/topup") && method.equals("POST")) {
                String id = path.substring("/api/wallets/".length(), path.length() - "/topup".length());
                Map<String, Object> body = JsonUtil.parseObject(HttpUtils.readBody(exchange));
                double amount = JsonUtil.asDouble(body.get("amount"), 0.0);
                String note = JsonUtil.asString(body.get("note"));
                HttpUtils.sendJson(exchange, 200, walletService.topUp(id, amount, note).toMap());
                return;
            }
            if (path.startsWith("/api/wallets/") && path.endsWith("/transactions") && method.equals("GET")) {
                String id = path.substring("/api/wallets/".length(), path.length() - "/transactions".length());
                var txList = walletService.listTransactions(id).stream().map(t -> t.toMap()).toList();
                HttpUtils.sendJson(exchange, 200, txList);
                return;
            }

            HttpUtils.sendError(exchange, 404, "Endpoint not found: " + method + " " + path);
        } catch (NoSuchElementException e) {
            HttpUtils.sendError(exchange, 404, e.getMessage());
        } catch (IllegalArgumentException e) {
            HttpUtils.sendError(exchange, 400, e.getMessage());
        } catch (IllegalStateException e) {
            HttpUtils.sendError(exchange, 409, e.getMessage());
        } catch (Exception e) {
            e.printStackTrace();
            HttpUtils.sendError(exchange, 500, "Internal server error: " + e.getMessage());
        }
    }
}
