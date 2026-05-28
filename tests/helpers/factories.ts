import { ProductSource } from "@prisma/client";
import { prisma } from "@/lib/db";
import type { Product } from "@/lib/types";
import type { ManualProductInput } from "@/lib/validation/product";

let sequence = 0;

export async function createTestUser(overrides: { email?: string; name?: string } = {}) {
  sequence += 1;

  return prisma.user.create({
    data: {
      email: overrides.email ?? `user-${sequence}@example.test`,
      name: overrides.name ?? `Test User ${sequence}`,
    },
  });
}

export function manualProductInput(
  overrides: Partial<ManualProductInput> = {},
): ManualProductInput {
  sequence += 1;

  return {
    barcode: overrides.barcode ?? `761000000${String(sequence).padStart(4, "0")}`,
    name: overrides.name ?? `Test Product ${sequence}`,
    brand: overrides.brand ?? "Test Brand",
    imageUrl: overrides.imageUrl ?? null,
    servingSize: overrides.servingSize ?? "50 g",
    servingGrams: overrides.servingGrams ?? 50,
    nutritionBasis: overrides.nutritionBasis ?? "per-serving",
    caloriesKcal: overrides.caloriesKcal ?? 120,
    proteinG: overrides.proteinG ?? 8,
    carbsG: overrides.carbsG ?? 18,
    fatG: overrides.fatG ?? 4,
  };
}

export async function createStoredProduct(
  overrides: Partial<ManualProductInput> = {},
) {
  const input = manualProductInput(overrides);

  return prisma.product.create({
    data: {
      barcode: input.barcode,
      barcodeFormat: "EAN",
      name: input.name,
      brand: input.brand,
      imageUrl: input.imageUrl,
      servingSize: input.servingSize,
      servingGrams: input.servingGrams,
      nutritionBasis: input.nutritionBasis,
      caloriesKcal: input.caloriesKcal,
      proteinG: input.proteinG,
      carbsG: input.carbsG,
      fatG: input.fatG,
      source: ProductSource.OPEN_FOOD_FACTS,
    },
  });
}

export function domainProduct(overrides: Partial<Product> = {}): Product {
  sequence += 1;
  const productCode = overrides.productCode ?? `761100000${String(sequence).padStart(4, "0")}`;

  return {
    id: overrides.id ?? `lookup-${productCode}`,
    name: overrides.name ?? `Lookup Product ${sequence}`,
    brand: overrides.brand ?? "Lookup Brand",
    productCode,
    productCodeFormat: overrides.productCodeFormat ?? "EAN",
    nutritionBasis: overrides.nutritionBasis ?? "per-serving",
    nutrition: overrides.nutrition ?? {
      calories: 150,
      protein: 10,
      carbohydrates: 20,
      fat: 5,
    },
    serving: overrides.serving ?? {
      id: `serving-${productCode}`,
      label: "1 serving",
      grams: 60,
    },
    imageUrl: overrides.imageUrl,
  };
}
