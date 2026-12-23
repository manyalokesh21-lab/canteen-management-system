package canteen.model;

import canteen.util.JsonUtil;
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Immutable ledger entry recording a top-up, charge, or refund against a member wallet.
 */
public class WalletTransaction {
    private final String id;
    private final String walletId;
    private final String type; // TOP_UP, DEBIT, REFUND
    private final double amount;
    private final String description;
    private final String timestamp;

    public WalletTransaction(
            String id,
            String walletId,
            String type,
            double amount,
            String description,
            String timestamp
    ) {
        this.id = id;
        this.walletId = walletId;
        this.type = type;
        this.amount = amount;
        this.description = description;
        this.timestamp = timestamp;
    }

    public String getId() { return id; }
    public String getWalletId() { return walletId; }
    public String getType() { return type; }
    public double getAmount() { return amount; }
    public String getDescription() { return description; }
    public String getTimestamp() { return timestamp; }

    public Map<String, Object> toMap() {
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("id", id);
        map.put("walletId", walletId);
        map.put("type", type);
        map.put("amount", JsonUtil.round2(amount));
        map.put("description", description);
        map.put("timestamp", timestamp);
        return map;
    }

    public static WalletTransaction fromMap(Map<String, Object> map) {
        return new WalletTransaction(
                JsonUtil.asString(map.get("id")),
                JsonUtil.asString(map.get("walletId")),
                JsonUtil.asString(map.get("type")),
                JsonUtil.asDouble(map.get("amount"), 0.0),
                JsonUtil.asString(map.get("description")),
                JsonUtil.asString(map.get("timestamp"))
        );
    }
}
