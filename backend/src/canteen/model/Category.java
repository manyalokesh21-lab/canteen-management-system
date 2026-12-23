package canteen.model;

/**
 * Menu categories supported by the digital canteen backend.
 */
public enum Category {
    BREAKFAST("Breakfast"),
    MAINS("Mains"),
    SNACKS("Snacks"),
    BEVERAGES("Beverages"),
    DESSERTS("Desserts");

    private final String label;

    Category(String label) {
        this.label = label;
    }

    public String getLabel() {
        return label;
    }

    public static Category fromString(String value) {
        if (value == null || value.isBlank()) {
            return MAINS;
        }
        String normalized = value.trim().toUpperCase();
        for (Category c : values()) {
            if (c.name().equals(normalized) || c.label.equalsIgnoreCase(value.trim())) {
                return c;
            }
        }
        throw new IllegalArgumentException("Unknown category: " + value);
    }
}
