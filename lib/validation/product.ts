import type { NutritionBasis } from "@/lib/types";
import { inferProductCodeFormat, normalizeBarcode } from "@/lib/open-food-facts";

export interface ManualProductInput {
  barcode: string;
  name: string;
  brand: string | null;
  imageUrl: string | null;
  servingSize: string | null;
  servingGrams: number | null;
  nutritionBasis: NutritionBasis;
  caloriesKcal: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
}

export interface ProductValidationResult {
  data: ManualProductInput | null;
  errors: Record<string, string>;
}

export function validateManualProductInput(input: unknown): ProductValidationResult {
  const values = input && typeof input === "object" ? input as Record<string, unknown> : {};
  const barcode = normalizeBarcode(readString(values.barcode));
  const name = readString(values.name).trim();
  const brand = nullableTrimmedString(values.brand);
  const imageUrl = nullableTrimmedString(values.imageUrl);
  const servingSize = nullableTrimmedString(values.servingSize);
  const servingGrams = parseOptionalNumber(values.servingGrams);
  const nutritionBasis = values.nutritionBasis === "per-100g" ? "per-100g" : "per-serving";
  const caloriesKcal = parseRequiredNumber(values.caloriesKcal);
  const proteinG = parseRequiredNumber(values.proteinG);
  const carbsG = parseRequiredNumber(values.carbsG);
  const fatG = parseRequiredNumber(values.fatG);
  const errors: Record<string, string> = {};

  if (!barcode) {
    errors.barcode = "Barcode is required.";
  }

  if (!name) {
    errors.name = "Product name is required.";
  }

  if (!Number.isFinite(caloriesKcal) || caloriesKcal < 0) {
    errors.caloriesKcal = "Calories must be zero or more.";
  }

  if (!Number.isFinite(proteinG) || proteinG < 0) {
    errors.proteinG = "Protein must be zero or more.";
  }

  if (!Number.isFinite(carbsG) || carbsG < 0) {
    errors.carbsG = "Carbs must be zero or more.";
  }

  if (!Number.isFinite(fatG) || fatG < 0) {
    errors.fatG = "Fat must be zero or more.";
  }

  if (servingGrams !== null && (!Number.isFinite(servingGrams) || servingGrams <= 0)) {
    errors.servingGrams = "Serving grams must be positive when provided.";
  }

  return {
    data: Object.keys(errors).length > 0
      ? null
      : {
          barcode,
          name,
          brand,
          imageUrl,
          servingSize,
          servingGrams,
          nutritionBasis,
          caloriesKcal,
          proteinG,
          carbsG,
          fatG,
        },
    errors,
  };
}

export function toProductCodeFormat(barcode: string) {
  return inferProductCodeFormat(barcode);
}

function readString(value: unknown) {
  return typeof value === "string" ? value : "";
}

function nullableTrimmedString(value: unknown) {
  const text = readString(value).trim();
  return text.length > 0 ? text : null;
}

function parseRequiredNumber(value: unknown) {
  if (typeof value === "number") {
    return value;
  }

  if (typeof value === "string" && value.trim().length > 0) {
    return Number(value);
  }

  return Number.NaN;
}

function parseOptionalNumber(value: unknown) {
  if (value === null || value === undefined || value === "") {
    return null;
  }

  return parseRequiredNumber(value);
}
