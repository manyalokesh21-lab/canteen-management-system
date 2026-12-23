package canteen.model;

/**
 * Payment tender modes accepted at the canteen order counter.
 */
public enum PaymentMethod {
    WALLET,
    CARD,
    CASH;

    public static PaymentMethod fromString(String value) {
        if (value == null || value.isBlank()) {
            return WALLET;
        }
        return PaymentMethod.valueOf(value.trim().toUpperCase());
    }
}
