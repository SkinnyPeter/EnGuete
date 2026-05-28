import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { prisma } from "@/lib/db";
import { APP_TIME_ZONE } from "@/lib/date-ranges";
import {
  createFoodLogEntry,
  deleteFoodLogEntry,
  getDailyNutritionSummary,
  getFoodLogEntriesForDate,
  getWeeklyNutritionSummary,
  updateFoodLogEntryServingQuantity,
} from "@/lib/repositories/food-log";
import { toDomainProduct } from "@/lib/repositories/mappers";
import {
  createStoredProduct,
  createTestUser,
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

describe("food log repository integration", () => {
  it("creates food logs with nutrition snapshots from the stored product", async () => {
    const user = await createTestUser();
    const product = toDomainProduct(
      await createStoredProduct({
        caloriesKcal: 100,
        carbsG: 20,
        fatG: 4,
        proteinG: 8,
      }),
    );

    const entry = await createFoodLogEntry({
      product,
      servingQuantity: 2,
      userId: user.id,
    });

    expect(entry.totalNutrition).toEqual({
      calories: 200,
      carbohydrates: 40,
      fat: 8,
      protein: 16,
    });
  });

  it("recalculates snapshots from the stored product when serving quantity changes", async () => {
    const user = await createTestUser();
    const product = toDomainProduct(
      await createStoredProduct({
        caloriesKcal: 90,
        carbsG: 12,
        fatG: 3,
        proteinG: 7,
      }),
    );
    const entry = await createFoodLogEntry({
      product,
      servingQuantity: 1,
      userId: user.id,
    });

    const updatedEntry = await updateFoodLogEntryServingQuantity({
      entryId: entry.id,
      servingQuantity: 2.5,
      userId: user.id,
    });

    expect(updatedEntry?.totalNutrition).toEqual({
      calories: 225,
      carbohydrates: 30,
      fat: 7.5,
      protein: 17.5,
    });
  });

  it("prevents one user from editing or deleting another user's food log", async () => {
    const userA = await createTestUser();
    const userB = await createTestUser();
    const product = toDomainProduct(await createStoredProduct());
    const entry = await createFoodLogEntry({
      product,
      servingQuantity: 1,
      userId: userA.id,
    });

    await expect(
      updateFoodLogEntryServingQuantity({
        entryId: entry.id,
        servingQuantity: 3,
        userId: userB.id,
      }),
    ).resolves.toBeNull();
    await expect(
      deleteFoodLogEntry({
        entryId: entry.id,
        userId: userB.id,
      }),
    ).resolves.toBe(false);

    await expect(prisma.foodLogEntry.findUnique({ where: { id: entry.id } })).resolves.not.toBeNull();
  });

  it("deletes only the food log entry and leaves the product intact", async () => {
    const user = await createTestUser();
    const storedProduct = await createStoredProduct();
    const entry = await createFoodLogEntry({
      product: toDomainProduct(storedProduct),
      servingQuantity: 1,
      userId: user.id,
    });

    await expect(deleteFoodLogEntry({ entryId: entry.id, userId: user.id })).resolves.toBe(true);

    await expect(prisma.foodLogEntry.findUnique({ where: { id: entry.id } })).resolves.toBeNull();
    await expect(prisma.product.findUnique({ where: { id: storedProduct.id } })).resolves.not.toBeNull();
  });

  it("computes daily and weekly totals from stored food log snapshots", async () => {
    const user = await createTestUser();
    const product = toDomainProduct(
      await createStoredProduct({
        caloriesKcal: 100,
        carbsG: 10,
        fatG: 2,
        proteinG: 5,
      }),
    );

    await createFoodLogEntry({
      consumedAt: new Date("2026-05-25T10:00:00.000Z"),
      product,
      servingQuantity: 1,
      userId: user.id,
    });
    await createFoodLogEntry({
      consumedAt: new Date("2026-05-25T18:00:00.000Z"),
      product,
      servingQuantity: 2,
      userId: user.id,
    });
    await createFoodLogEntry({
      consumedAt: new Date("2026-05-26T10:00:00.000Z"),
      product,
      servingQuantity: 1,
      userId: user.id,
    });

    const dailySummary = await getDailyNutritionSummary(user.id, "2026-05-25");
    const weeklySummary = await getWeeklyNutritionSummary(user.id, "2026-05-26");

    expect(dailySummary.totalNutrition).toEqual({
      calories: 300,
      carbohydrates: 30,
      fat: 6,
      protein: 15,
    });
    expect(weeklySummary.find((day) => day.date === "2026-05-25")?.totalNutrition.calories).toBe(300);
    expect(weeklySummary.find((day) => day.date === "2026-05-26")?.totalNutrition.calories).toBe(100);
  });

  it("groups logs near midnight by the app timezone", async () => {
    const user = await createTestUser();
    const product = toDomainProduct(await createStoredProduct({ caloriesKcal: 100 }));

    await createFoodLogEntry({
      consumedAt: new Date("2026-05-24T22:30:00.000Z"),
      product,
      servingQuantity: 1,
      userId: user.id,
    });

    await expect(
      getFoodLogEntriesForDate(user.id, "2026-05-24", APP_TIME_ZONE),
    ).resolves.toHaveLength(0);
    await expect(
      getFoodLogEntriesForDate(user.id, "2026-05-25", APP_TIME_ZONE),
    ).resolves.toHaveLength(1);
  });
});
