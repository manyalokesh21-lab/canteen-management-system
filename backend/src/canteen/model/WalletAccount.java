package canteen.model;

import canteen.util.JsonUtil;
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Student, faculty, or staff prepaid canteen wallet account.
 */
public class WalletAccount {
    private final String id;
    private String name;
    private String cardNumber;
    private String role; // Student, Faculty, Staff
    private String department;
    private double balance;
    private String updatedAt;

    public WalletAccount(
            String id,
            String name,
            String cardNumber,
            String role,
            String department,
            double balance,
            String updatedAt
    ) {
        this.id = id;
        this.name = name;
        this.cardNumber = cardNumber;
        this.role = role;
        this.department = department;
        this.balance = balance;
        this.updatedAt = updatedAt;
    }

    public String getId() { return id; }
    public String getName() { return name; }
    public String getCardNumber() { return cardNumber; }
    public String getRole() { return role; }
    public String getDepartment() { return department; }
    public double getBalance() { return balance; }
    public String getUpdatedAt() { return updatedAt; }

    public void setName(String name) { this.name = name; }
    public void setRole(String role) { this.role = role; }
    public void setDepartment(String department) { this.department = department; }
    public void setBalance(double balance) { this.balance = balance; }
    public void setUpdatedAt(String updatedAt) { this.updatedAt = updatedAt; }

    public Map<String, Object> toMap() {
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("id", id);
        map.put("name", name);
        map.put("cardNumber", cardNumber);
        map.put("role", role);
        map.put("department", department);
        map.put("balance", JsonUtil.round2(balance));
        map.put("updatedAt", updatedAt);
        return map;
    }

    public static WalletAccount fromMap(Map<String, Object> map) {
        return new WalletAccount(
                JsonUtil.asString(map.get("id")),
                JsonUtil.asString(map.get("name")),
                JsonUtil.asString(map.get("cardNumber")),
                JsonUtil.asString(map.get("role")),
                JsonUtil.asString(map.get("department")),
                JsonUtil.asDouble(map.get("balance"), 0.0),
                JsonUtil.asString(map.get("updatedAt"))
        );
    }
}
