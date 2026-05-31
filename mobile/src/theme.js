export const colors = {
  // Base
  background: "#000000", // True black per mockup
  surface: "#111111", // Deep grey for cards
  surfaceAlt: "#1C1C1E", // Apple-style secondary surface
  border: "#2C2C2E", // Subtle borders
  
  // Text
  ink: "#FFFFFF",
  muted: "#8E8E93", // Standard iOS muted text
  
  // Accents (Derived from mockups)
  primary: "#AF52DE", // Purple accent for weight/charts
  secondary: "#FF9F0A", // Orange accent for food/nutrition
  success: "#32D74B",
  danger: "#FF453A",
  accent: "#64D2FF", // Light blue for highlights
  
  // Chart Colors
  weightTrend: "#AF52DE",
  expenditureArea: "rgba(255, 159, 10, 0.2)",
  expenditureLine: "#FF9F0A"
};

export const spacing = {
  screen: 24,
  card: 16,
  radius: 16,
  radiusLg: 24
};

export const commonStyles = {
  shadow: {
    shadowColor: "#000",
    shadowOpacity: 0.3,
    shadowRadius: 15,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8
  },
  glass: {
    backgroundColor: "rgba(24, 24, 27, 0.7)",
    borderColor: "rgba(255, 255, 255, 0.1)",
    borderWidth: 1,
    borderRadius: 24
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 24,
    padding: 24,
    borderWidth: 1,
    borderColor: colors.border
  }
};
