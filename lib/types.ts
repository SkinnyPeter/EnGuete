export type DietGoalType = "maintenance" | "weight-loss" | "weight-gain" | "custom";

export type NutritionBasis = "per-serving" | "per-100g";

export type ProductCodeFormat = "EAN" | "UPC" | "QR" | "unknown";

export type Sex = "female" | "male" | "not-specified";

export type ActivityLevel = "low" | "moderate" | "high";

export interface NutritionFacts {
  calories: number;
  protein: number;
  carbohydrates: number;
  fat: number;
}

export type MacroTargets = NutritionFacts;

export interface Serving {
  id: string;
  label: string;
  grams: number;
}

export interface Product {
  id: string;
  name: string;
  brand: string;
  productCode: string;
  productCodeFormat: ProductCodeFormat;
  nutritionBasis: NutritionBasis;
  nutrition: NutritionFacts;
  serving: Serving;
  imageUrl?: string;
}

export interface DietGoal {
  type: DietGoalType;
  name: string;
  description: string;
  targets: MacroTargets;
}

export interface UserProfile {
  id: string;
  name: string;
  age: number | null;
  sex: Sex | null;
  heightCm: number | null;
  weightKg: number | null;
  activityLevel: ActivityLevel | null;
  selectedGoal: DietGoalType;
}

export interface FoodLogEntry {
  id: string;
  productId: string;
  servingQuantity: number;
  loggedAt: string;
}

export interface FoodLogEntryWithProduct extends FoodLogEntry {
  product: Product;
  totalNutrition: NutritionFacts;
}

export interface DailyNutritionSummary {
  date: string;
  totalNutrition: NutritionFacts;
  entries: FoodLogEntryWithProduct[];
}

export interface WeeklyNutritionDaySummary {
  date: string;
  totalNutrition: NutritionFacts;
}

export interface NutritionProgress {
  current: number;
  target: number;
  percentage: number;
  remaining: number;
}

export type MacroProgress = Record<keyof NutritionFacts, NutritionProgress>;
