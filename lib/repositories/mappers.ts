import type { DietGoalType as PrismaDietGoalType } from "@prisma/client";
import type {
  DietGoalType,
  NutritionBasis,
  Product,
  ProductCodeFormat,
} from "@/lib/types";

export function toPrismaDietGoalType(type: DietGoalType): PrismaDietGoalType {
  switch (type) {
    case "maintenance":
      return "MAINTENANCE";
    case "weight-loss":
      return "WEIGHT_LOSS";
    case "weight-gain":
      return "WEIGHT_GAIN";
    case "custom":
      return "CUSTOM";
  }
}

export function fromPrismaDietGoalType(type: PrismaDietGoalType): DietGoalType {
  switch (type) {
    case "MAINTENANCE":
      return "maintenance";
    case "WEIGHT_LOSS":
      return "weight-loss";
    case "WEIGHT_GAIN":
      return "weight-gain";
    case "CUSTOM":
      return "custom";
  }
}

export function toDomainProduct(product: {
  id: string;
  barcode: string;
  barcodeFormat: string | null;
  name: string;
  brand: string | null;
  imageUrl: string | null;
  servingSize: string | null;
  servingGrams: number | null;
  nutritionBasis: string | null;
  caloriesKcal: number | null;
  proteinG: number | null;
  carbsG: number | null;
  fatG: number | null;
}): Product {
  return {
    id: product.id,
    name: product.name,
    brand: product.brand ?? "Unknown brand",
    productCode: product.barcode,
    productCodeFormat: toProductCodeFormat(product.barcodeFormat),
    nutritionBasis: toNutritionBasis(product.nutritionBasis),
    nutrition: {
      calories: product.caloriesKcal ?? 0,
      protein: product.proteinG ?? 0,
      carbohydrates: product.carbsG ?? 0,
      fat: product.fatG ?? 0,
    },
    serving: {
      id: `serving-${product.id}`,
      label: product.servingSize ?? "100 g",
      grams: product.servingGrams ?? 100,
    },
    imageUrl: product.imageUrl ?? undefined,
  };
}

function toProductCodeFormat(value: string | null): ProductCodeFormat {
  return value === "EAN" || value === "UPC" || value === "QR" ? value : "unknown";
}

function toNutritionBasis(value: string | null): NutritionBasis {
  return value === "per-serving" ? "per-serving" : "per-100g";
}
