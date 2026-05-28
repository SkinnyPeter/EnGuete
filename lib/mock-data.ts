import type { DietGoal, FoodLogEntry, Product, UserProfile } from "@/lib/types";

export const mockDietGoals: DietGoal[] = [
  {
    type: "maintenance",
    name: "Maintenance",
    description: "Hold steady with balanced energy and macros.",
    targets: {
      calories: 2200,
      protein: 140,
      carbohydrates: 250,
      fat: 70,
    },
  },
  {
    type: "weight-loss",
    name: "Weight loss",
    description: "A modest calorie deficit with higher protein.",
    targets: {
      calories: 1800,
      protein: 150,
      carbohydrates: 180,
      fat: 55,
    },
  },
  {
    type: "weight-gain",
    name: "Weight gain",
    description: "A controlled surplus for gradual weight gain.",
    targets: {
      calories: 2700,
      protein: 160,
      carbohydrates: 340,
      fat: 85,
    },
  },
  {
    type: "custom",
    name: "Custom",
    description: "Example custom targets for manual macro planning.",
    targets: {
      calories: 2400,
      protein: 155,
      carbohydrates: 280,
      fat: 75,
    },
  },
];

export const mockUserProfile: UserProfile = {
  id: "user-1",
  name: "Alex",
  age: 32,
  sex: "not-specified",
  heightCm: 176,
  weightKg: 74,
  activityLevel: "moderate",
  selectedGoal: "maintenance",
};

export const mockProducts: Product[] = [
  {
    id: "product-skyr",
    name: "Vanilla Skyr",
    brand: "Nord Dairy",
    productCode: "7612345678901",
    productCodeFormat: "EAN",
    nutritionBasis: "per-serving",
    serving: {
      id: "serving-cup",
      label: "1 cup",
      grams: 150,
    },
    nutrition: {
      calories: 120,
      protein: 17,
      carbohydrates: 10,
      fat: 0.5,
    },
  },
  {
    id: "product-oats",
    name: "Whole Grain Oats",
    brand: "Field Pantry",
    productCode: "0045678901234",
    productCodeFormat: "UPC",
    nutritionBasis: "per-serving",
    serving: {
      id: "serving-bowl",
      label: "1 bowl",
      grams: 60,
    },
    nutrition: {
      calories: 230,
      protein: 8,
      carbohydrates: 39,
      fat: 5,
    },
  },
  {
    id: "product-wrap",
    name: "Grilled Chicken Wrap",
    brand: "Fresh Counter",
    productCode: "7610001112223",
    productCodeFormat: "EAN",
    nutritionBasis: "per-serving",
    serving: {
      id: "serving-wrap",
      label: "1 wrap",
      grams: 210,
    },
    nutrition: {
      calories: 430,
      protein: 28,
      carbohydrates: 42,
      fat: 16,
    },
  },
  {
    id: "product-almonds",
    name: "Roasted Almonds",
    brand: "Good Kernel",
    productCode: "0798765432105",
    productCodeFormat: "UPC",
    nutritionBasis: "per-serving",
    serving: {
      id: "serving-handful",
      label: "1 handful",
      grams: 30,
    },
    nutrition: {
      calories: 174,
      protein: 6,
      carbohydrates: 6,
      fat: 15,
    },
  },
];

export const mockFoodLogEntries: FoodLogEntry[] = [
  {
    id: "log-1",
    productId: "product-skyr",
    servingQuantity: 1,
    loggedAt: "2026-05-26T07:42:00.000Z",
  },
  {
    id: "log-2",
    productId: "product-oats",
    servingQuantity: 1,
    loggedAt: "2026-05-26T08:05:00.000Z",
  },
  {
    id: "log-3",
    productId: "product-wrap",
    servingQuantity: 1,
    loggedAt: "2026-05-26T12:36:00.000Z",
  },
  {
    id: "log-4",
    productId: "product-almonds",
    servingQuantity: 0.5,
    loggedAt: "2026-05-26T15:15:00.000Z",
  },
];

export function getSelectedDietGoal() {
  return (
    mockDietGoals.find((goal) => goal.type === mockUserProfile.selectedGoal) ??
    mockDietGoals[0]
  );
}
