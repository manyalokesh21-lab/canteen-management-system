package canteen.service;

import canteen.model.*;
import canteen.repository.CanteenStore;
import canteen.util.JsonUtil;

import java.util.*;

/**
 * Computes real-time operational metrics, revenue breakdowns, and top-selling dishes.
 */
public class ReportService {
    private final CanteenStore store;

    public ReportService(CanteenStore store) {
        this.store = store;
    }

    public Map<String, Object> buildSummary() {
        double totalRevenue = 0.0;
        int completedOrders = 0;
        int activeQueue = 0;
        int prepMinutesSum = 0;
        int prepCount = 0;

        Map<String, Integer> statusCounts = new LinkedHashMap<>();
        for (OrderStatus status : OrderStatus.values()) {
            statusCounts.put(status.name(), 0);
        }

        Map<String, Double> categoryRevenue = new LinkedHashMap<>();
        for (Category category : Category.values()) {
            categoryRevenue.put(category.name(), 0.0);
        }

        Map<String, Integer> itemUnits = new HashMap<>();
        Map<String, Double> itemRevenue = new HashMap<>();

        for (Order order : store.orders().values()) {
            statusCounts.merge(order.getStatus().name(), 1, Integer::sum);
            if (order.getStatus() == OrderStatus.PENDING
                    || order.getStatus() == OrderStatus.PREPARING
                    || order.getStatus() == OrderStatus.READY) {
                activeQueue++;
            }
            if (order.getStatus() == OrderStatus.COMPLETED) {
                completedOrders++;
            }
            if (order.getStatus() != OrderStatus.CANCELLED) {
                totalRevenue += order.getTotal();
                prepMinutesSum += order.getEstimatedMinutes();
                prepCount++;
                for (OrderItem line : order.getItems()) {
                    categoryRevenue.merge(line.getCategory(), line.getLineTotal(), Double::sum);
                    itemUnits.merge(line.getName(), line.getQuantity(), Integer::sum);
                    itemRevenue.merge(line.getName(), line.getLineTotal(), Double::sum);
                }
            }
        }

        long lowStockCount = store.inventory().values().stream()
                .filter(i -> !i.getStockStatus().equals("HEALTHY"))
                .count();

        double totalWalletBalance = store.wallets().values().stream()
                .mapToDouble(WalletAccount::getBalance)
                .sum();

        List<Map<String, Object>> categoryBreakdown = new ArrayList<>();
        for (Map.Entry<String, Double> entry : categoryRevenue.entrySet()) {
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("category", entry.getKey());
            row.put("revenue", JsonUtil.round2(entry.getValue()));
            categoryBreakdown.add(row);
        }

        List<Map<String, Object>> topSelling = itemUnits.entrySet().stream()
                .sorted(Map.Entry.<String, Integer>comparingByValue().reversed())
                .limit(6)
                .map(entry -> {
                    Map<String, Object> row = new LinkedHashMap<>();
                    row.put("name", entry.getKey());
                    row.put("unitsSold", entry.getValue());
                    row.put("revenue", JsonUtil.round2(itemRevenue.getOrDefault(entry.getKey(), 0.0)));
                    return row;
                })
                .toList();

        Map<String, Object> summary = new LinkedHashMap<>();
        summary.put("totalRevenue", JsonUtil.round2(totalRevenue));
        summary.put("totalOrders", store.orders().size());
        summary.put("completedOrders", completedOrders);
        summary.put("activeQueue", activeQueue);
        summary.put("averagePrepMinutes", prepCount == 0 ? 0 : JsonUtil.round2((double) prepMinutesSum / prepCount));
        summary.put("lowStockItems", lowStockCount);
        summary.put("totalWalletLiability", JsonUtil.round2(totalWalletBalance));
        summary.put("statusCounts", statusCounts);
        summary.put("categoryRevenue", categoryBreakdown);
        summary.put("topSelling", topSelling);
        return summary;
    }
}
