package canteen.service;

import canteen.model.WalletAccount;
import canteen.model.WalletTransaction;
import canteen.repository.CanteenStore;
import canteen.util.JsonUtil;

import java.time.Instant;
import java.util.*;

/**
 * Manages prepaid canteen member wallets and immutable debit/credit/refund ledgers.
 */
public class WalletService {
    private final CanteenStore store;

    public WalletService(CanteenStore store) {
        this.store = store;
    }

    public List<WalletAccount> listWallets(String search) {
        String q = search == null ? "" : search.trim().toLowerCase();
        return store.wallets().values().stream()
                .filter(w -> q.isEmpty()
                        || w.getName().toLowerCase().contains(q)
                        || w.getCardNumber().toLowerCase().contains(q)
                        || w.getDepartment().toLowerCase().contains(q))
                .sorted(Comparator.comparing(WalletAccount::getName))
                .toList();
    }

    public WalletAccount getById(String id) {
        WalletAccount account = store.wallets().get(id);
        if (account == null) {
            throw new NoSuchElementException("Wallet account not found: " + id);
        }
        return account;
    }

    public List<WalletTransaction> listTransactions(String walletId) {
        List<WalletTransaction> snapshot;
        synchronized (store.transactions()) {
            snapshot = new ArrayList<>(store.transactions());
        }
        return snapshot.stream()
                .filter(tx -> walletId == null || walletId.isBlank() || tx.getWalletId().equals(walletId))
                .sorted(Comparator.comparing(WalletTransaction::getTimestamp).reversed())
                .toList();
    }

    public synchronized WalletAccount createAccount(Map<String, Object> body) {
        String name = JsonUtil.asString(body.get("name")).trim();
        if (name.isEmpty()) {
            throw new IllegalArgumentException("Member name is required");
        }
        String cardNumber = JsonUtil.asString(body.get("cardNumber")).trim();
        if (cardNumber.isEmpty()) {
            cardNumber = "CM-" + (2200 + store.wallets().size());
        }
        double initial = Math.max(0.0, JsonUtil.round2(JsonUtil.asDouble(body.get("balance"), 0.0)));
        String role = JsonUtil.asString(body.get("role")).trim();
        if (role.isEmpty()) role = "Student";
        String dept = JsonUtil.asString(body.get("department")).trim();
        String now = Instant.now().toString();

        WalletAccount account = new WalletAccount(
                store.nextWalletId(), name, cardNumber, role, dept, initial, now
        );
        store.wallets().put(account.getId(), account);
        if (initial > 0) {
            store.transactions().add(new WalletTransaction(
                    store.nextTxId(), account.getId(), "TOP_UP", initial, "Opening balance", now
            ));
        }
        store.save();
        return account;
    }

    public synchronized WalletAccount topUp(String walletId, double amount, String note) {
        if (amount <= 0) {
            throw new IllegalArgumentException("Top-up amount must be positive");
        }
        WalletAccount account = getById(walletId);
        double clean = JsonUtil.round2(amount);
        account.setBalance(JsonUtil.round2(account.getBalance() + clean));
        account.setUpdatedAt(Instant.now().toString());
        store.transactions().add(new WalletTransaction(
                store.nextTxId(), walletId, "TOP_UP", clean,
                (note == null || note.isBlank()) ? "Counter wallet recharge" : note.trim(),
                account.getUpdatedAt()
        ));
        store.save();
        return account;
    }

    public synchronized void debit(String walletId, double amount, String description) {
        WalletAccount account = getById(walletId);
        double clean = JsonUtil.round2(amount);
        if (account.getBalance() < clean) {
            throw new IllegalStateException("Insufficient wallet balance for " + account.getName());
        }
        account.setBalance(JsonUtil.round2(account.getBalance() - clean));
        account.setUpdatedAt(Instant.now().toString());
        store.transactions().add(new WalletTransaction(
                store.nextTxId(), walletId, "DEBIT", clean, description, account.getUpdatedAt()
        ));
    }

    public synchronized void refund(String walletId, double amount, String description) {
        WalletAccount account = store.wallets().get(walletId);
        if (account == null) return;
        double clean = JsonUtil.round2(amount);
        account.setBalance(JsonUtil.round2(account.getBalance() + clean));
        account.setUpdatedAt(Instant.now().toString());
        store.transactions().add(new WalletTransaction(
                store.nextTxId(), walletId, "REFUND", clean, description, account.getUpdatedAt()
        ));
    }
}
