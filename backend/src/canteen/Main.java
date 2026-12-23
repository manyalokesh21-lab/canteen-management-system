package canteen;

import canteen.http.ApiRouter;
import canteen.repository.CanteenStore;
import canteen.service.*;
import com.sun.net.httpserver.HttpServer;

import java.io.IOException;
import java.net.InetSocketAddress;
import java.nio.file.Path;
import java.util.concurrent.Executors;

/**
 * Entry point for the Trayline Digital Canteen Management System Java backend.
 *
 * Uses JDK built-in HttpServer and zero external dependencies.
 * Default port: 8080 (override with PORT environment variable).
 */
public class Main {
    public static void main(String[] args) throws IOException {
        int port = Integer.parseInt(System.getenv().getOrDefault("PORT", "8080"));
        Path dataPath = Path.of(System.getenv().getOrDefault("DATA_FILE", "data/canteen_data.json"));

        CanteenStore store = new CanteenStore(dataPath);
        MenuService menuService = new MenuService(store);
        WalletService walletService = new WalletService(store);
        OrderService orderService = new OrderService(store, walletService);
        InventoryService inventoryService = new InventoryService(store);
        ReportService reportService = new ReportService(store);

        HttpServer server = HttpServer.create(new InetSocketAddress(port), 0);
        server.createContext("/api", new ApiRouter(
                menuService, orderService, inventoryService, walletService, reportService
        ));
        server.setExecutor(Executors.newFixedThreadPool(8));
        server.start();

        System.out.println("Trayline Java Backend listening on http://localhost:" + port);
        System.out.println("Data persistence file: " + dataPath.toAbsolutePath());

        Runtime.getRuntime().addShutdownHook(new Thread(() -> {
            store.save();
            server.stop(1);
            System.out.println("Trayline Java Backend stopped cleanly.");
        }));
    }
}
