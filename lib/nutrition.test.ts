import { describe, expect, it } from "vitest";
import type { FoodLogEntryWithProduct, Product } from "@/lib/types";
import {
  calculateFoodLogSnapshot,
  calculateProgressAgainstTargets,
  calculateTotalsFromSnapshots,
  calculateWeeklyTrendStats,
  calculateWeeklyNutritionSummary,
  isValidServingQuantity,
} from "@/lib/nutrition";

const product: Product = {
  id: "product-test",
  name: "Test Yogurt",
  brand: "Test Dairy",
  productCode: "7612345678901",
  productCodeFormat: "EAN",
  nutritionBasis: "per-serving",
  nutrition: {
    calories: 120,
    protein: 15,
    carbohydrates: 12,
    fat: 3,
  },
  serving: {
    id: "serving-test",
    label: "1 cup",
    grams: 150,
  },
};

function entry(
  id: string,
  loggedAt: string,
  totalNutrition: FoodLogEntryWithProduct["totalNutrition"],
): FoodLogEntryWithProduct {
  return {
    id,
    productId: product.id,
    product,
    loggedAt,
    servingQuantity: 1,
    totalNutrition,
  };
}

describe("nutrition calculations", () => {
  it("calculates snapshotted nutrition for a logged serving quantity", () => {
    expect(calculateFoodLogSnapshot(product, 1.5)).toEqual({
      calories: 180,
      protein: 22.5,
      carbohydrates: 18,
      fat: 4.5,
    });
  });

  it("recalculates snapshotted nutrition when serving quantity changes", () => {
    expect(calculateFoodLogSnapshot(product, 1)).toEqual({
      calories: 120,
      protein: 15,
      carbohydrates: 12,
      fat: 3,
    });
    expect(calculateFoodLogSnapshot(product, 2)).toEqual({
      calories: 240,
      protein: 30,
      carbohydrates: 24,
      fat: 6,
    });
  });

  it("rejects invalid serving quantities", () => {
    expect(isValidServingQuantity(1)).toBe(true);
    expect(isValidServingQuantity(0.25)).toBe(true);
    expect(isValidServingQuantity(0)).toBe(false);
    expect(isValidServingQuantity(-1)).toBe(false);
    expect(isValidServingQuantity(Number.NaN)).toBe(false);
  });

  it("totals food log entries from nutrition snapshots", () => {
    const totals = calculateTotalsFromSnapshots([
      entry("one", "2026-05-25T08:00:00.000Z", {
        calories: 120,
        protein: 15,
        carbohydrates: 12,
        fat: 3,
      }),
      entry("two", "2026-05-25T12:00:00.000Z", {
        calories: 230,
        protein: 8,
        carbohydrates: 39,
        fat: 5,
      }),
    ]);

    expect(totals).toEqual({
      calories: 350,
      protein: 23,
      carbohydrates: 51,
      fat: 8,
    });
  });

  it("groups weekly totals by date", () => {
    const weeklySummary = calculateWeeklyNutritionSummary(
      [
        entry("one", "2026-05-25T08:00:00.000Z", {
          calories: 120,
          protein: 15,
          carbohydrates: 12,
          fat: 3,
        }),
        entry("two", "2026-05-25T18:00:00.000Z", {
          calories: 230,
          protein: 8,
          carbohydrates: 39,
          fat: 5,
        }),
        entry("three", "2026-05-27T08:00:00.000Z", {
          calories: 90,
          protein: 4,
          carbohydrates: 10,
          fat: 2,
        }),
      ],
      new Date("2026-05-27T12:00:00.000Z"),
      3,
    );

    expect(weeklySummary).toEqual([
      {
        date: "2026-05-25",
        totalNutrition: {
          calories: 350,
          protein: 23,
          carbohydrates: 51,
          fat: 8,
        },
      },
      {
        date: "2026-05-26",
        totalNutrition: {
          calories: 0,
          protein: 0,
          carbohydrates: 0,
          fat: 0,
        },
      },
      {
        date: "2026-05-27",
        totalNutrition: {
          calories: 90,
          protein: 4,
          carbohydrates: 10,
          fat: 2,
        },
      },
    ]);
  });

  it("groups weekly totals by local app date instead of UTC date", () => {
    const weeklySummary = calculateWeeklyNutritionSummary(
      [
        entry("late", "2026-05-24T22:30:00.000Z", {
          calories: 120,
          protein: 15,
          carbohydrates: 12,
          fat: 3,
        }),
      ],
      "2026-05-25",
      1,
      "Europe/Berlin",
    );

    expect(weeklySummary).toEqual([
      {
        date: "2026-05-25",
        totalNutrition: {
          calories: 120,
          protein: 15,
          carbohydrates: 12,
          fat: 3,
        },
      },
    ]);
  });

  it("computes weekly trend stats", () => {
    const trendStats = calculateWeeklyTrendStats(
      [
        {
          date: "2026-05-25",
          totalNutrition: {
            calories: 2000,
            protein: 120,
            carbohydrates: 200,
            fat: 60,
          },
        },
        {
          date: "2026-05-26",
          totalNutrition: {
            calories: 2400,
            protein: 160,
            carbohydrates: 260,
            fat: 70,
          },
        },
      ],
      {
        calories: 2200,
        protein: 140,
        carbohydrates: 250,
        fat: 70,
      },
    );

    expect(trendStats.averageDailyCalories).toBe(2200);
    expect(trendStats.averageDailyProtein).toBe(140);
    expect(trendStats.bestProteinDay?.date).toBe("2026-05-26");
    expect(trendStats.daysWithinCalorieTargetRange).toBe(2);
  });

  it("calculates progress against macro targets with clamped percentages", () => {
    const progress = calculateProgressAgainstTargets(
      {
        calories: 2300,
        protein: 70,
        carbohydrates: 125,
        fat: 35,
      },
      {
        calories: 2200,
        protein: 140,
        carbohydrates: 250,
        fat: 70,
      },
    );

    expect(progress.calories.percentage).toBe(100);
    expect(progress.protein.percentage).toBe(50);
    expect(progress.calories.remaining).toBe(-100);
  });
});
