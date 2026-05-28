import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { prisma } from "@/lib/db";
import { createFoodLogEntry } from "@/lib/repositories/food-log";
import {
  getProductByBarcode,
  getProductForUserByBarcode,
  updateManualProductOverride,
  upsertManualProductOverride,
  upsertProductFromLookup,
} from "@/lib/repositories/products";
import { toDomainProduct } from "@/lib/repositories/mappers";
import { validateManualProductInput } from "@/lib/validation/product";
import {
  createStoredProduct,
  createTestUser,
  domainProduct,
  manualProductInput,
} from "@/tests/helpers/factories";
import {
  disconnectTestDatabase,
  resetTestDatabase,
} from "@/tests/helpers/test-db";

beforeEach(async () => {
  await resetTestDatabase();
});

afterAll(async () => {
  await disconnectTestDatabase();
});

describe("product repository integration", () => {
  it("upserts Open Food Facts products by barcode without duplicates", async () => {
    const barcode = "7610000000011";

    await upsertProductFromLookup(
      domainProduct({
        name: "Original lookup product",
        productCode: barcode,
      }),
    );
    const updatedProduct = await upsertProductFromLookup(
      domainProduct({
        name: "Updated lookup product",
        nutrition: {
          calories: 210,
          protein: 11,
          carbohydrates: 22,
          fat: 9,
        },
        productCode: barcode,
      }),
    );

    const count = await prisma.product.count({ where: { barcode } });

    expect(count).toBe(1);
    expect(updatedProduct.name).toBe("Updated lookup product");
    expect(updatedProduct.nutrition.calories).toBe(210);
  });

  it("creates and edits user-specific manual product overrides", async () => {
    const userA = await createTestUser();
    const userB = await createTestUser();
    const barcode = "7610000000028";
    const createdProduct = await upsertManualProductOverride(
      userA.id,
      manualProductInput({
        barcode,
        caloriesKcal: 100,
        name: "Manual product",
      }),
    );

    const updatedProduct = await updateManualProductOverride(
      userA.id,
      manualProductInput({
        barcode,
        caloriesKcal: 125,
        name: "Corrected product",
        proteinG: 12,
      }),
    );

    expect(createdProduct.productCode).toBe(barcode);
    expect(updatedProduct).toMatchObject({
      name: "Corrected product",
      nutrition: {
        calories: 125,
        protein: 12,
      },
    });
    await expect(getProductForUserByBarcode(userB.id, barcode)).resolves.toBeNull();
  });

  it("rejects invalid manual product input before persistence", () => {
    const validation = validateManualProductInput({
      barcode: "7610000000035",
      caloriesKcal: -1,
      carbsG: 20,
      fatG: 5,
      name: "",
      proteinG: 6,
    });

    expect(validation.data).toBeNull();
    expect(validation.errors).toMatchObject({
      caloriesKcal: "Calories must be zero or more.",
      name: "Product name is required.",
    });
  });

  it("restricts deleting products that have historical food logs", async () => {
    const user = await createTestUser();
    const storedProduct = await createStoredProduct({
      barcode: "7610000000042",
      caloriesKcal: 200,
    });

    await createFoodLogEntry({
      product: toDomainProduct(storedProduct),
      servingQuantity: 1,
      userId: user.id,
    });

    await expect(
      prisma.product.delete({ where: { id: storedProduct.id } }),
    ).rejects.toThrow();
    await expect(getProductByBarcode(storedProduct.barcode)).resolves.not.toBeNull();
  });
});
