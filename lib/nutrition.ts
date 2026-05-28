import type {
  FoodLogEntry,
  FoodLogEntryWithProduct,
  MacroProgress,
  MacroTargets,
  NutritionFacts,
  NutritionProgress,
  Product,
  WeeklyNutritionDaySummary,
} from "@/lib/types";
import {
  APP_TIME_ZONE,
  formatDateKeyInTimeZone,
  getDateWindow,
} from "@/lib/date-ranges";

const nutritionKeys: Array<keyof NutritionFacts> = [
  "calories",
  "protein",
  "carbohydrates",
  "fat",
];

export const emptyNutrition: NutritionFacts = {
  calories: 0,
  protein: 0,
  carbohydrates: 0,
  fat: 0,
};

export function calculateNutritionForServing(
  nutrition: NutritionFacts,
  servingQuantity: number,
): NutritionFacts {
  return {
    calories: roundNutritionValue(nutrition.calories * servingQuantity),
    protein: roundNutritionValue(nutrition.protein * servingQuantity),
    carbohydrates: roundNutritionValue(nutrition.carbohydrates * servingQuantity),
    fat: roundNutritionValue(nutrition.fat * servingQuantity),
  };
}

export function calculateProductNutrition(
  product: Product,
  servingQuantity: number,
): NutritionFacts {
  const servingNutrition =
    product.nutritionBasis === "per-100g"
      ? calculateNutritionForServing(product.nutrition, product.serving.grams / 100)
      : product.nutrition;

  return calculateNutritionForServing(servingNutrition, servingQuantity);
}

export function calculateFoodLogSnapshot(
  product: Product,
  servingQuantity: number,
): NutritionFacts {
  return calculateProductNutrition(product, servingQuantity);
}

export function isValidServingQuantity(servingQuantity: number) {
  return Number.isFinite(servingQuantity) && servingQuantity > 0;
}

export function calculateDailyTotals(
  entries: FoodLogEntry[],
  products: Product[],
): NutritionFacts {
  return entries.reduce<NutritionFacts>((totals, entry) => {
    const product = products.find((item) => item.id === entry.productId);

    if (!product) {
      return totals;
    }

    const entryNutrition = calculateProductNutrition(product, entry.servingQuantity);

    return addNutrition(totals, entryNutrition);
  }, emptyNutrition);
}

export function calculateTotalsFromSnapshots(
  entries: Array<{ totalNutrition: NutritionFacts }>,
): NutritionFacts {
  return entries.reduce<NutritionFacts>(
    (totals, entry) => addNutrition(totals, entry.totalNutrition),
    emptyNutrition,
  );
}

export function enrichFoodLogEntries(
  entries: FoodLogEntry[],
  products: Product[],
): FoodLogEntryWithProduct[] {
  return entries.flatMap((entry) => {
    const product = products.find((item) => item.id === entry.productId);

    if (!product) {
      return [];
    }

    return {
      ...entry,
      product,
      totalNutrition: calculateProductNutrition(product, entry.servingQuantity),
    };
  });
}

export function calculateProgressPercentage(current: number, target: number) {
  if (target <= 0) {
    return 0;
  }

  return Math.min(Math.round((current / target) * 100), 100);
}

export function calculateProgressAgainstTargets(
  current: NutritionFacts,
  targets: MacroTargets,
): MacroProgress {
  return nutritionKeys.reduce<MacroProgress>((progress, key) => {
    progress[key] = calculateProgress(current[key], targets[key]);
    return progress;
  }, {} as MacroProgress);
}

export function calculateRemainingNutrition(
  current: NutritionFacts,
  targets: MacroTargets,
): NutritionFacts {
  return nutritionKeys.reduce<NutritionFacts>((remaining, key) => {
    remaining[key] = roundNutritionValue(targets[key] - current[key]);
    return remaining;
  }, { ...emptyNutrition });
}

export function calculateWeeklyNutritionSummary(
  entries: FoodLogEntryWithProduct[],
  endDate: Date | string = new Date(),
  dayCount = 7,
  timeZone = APP_TIME_ZONE,
): WeeklyNutritionDaySummary[] {
  const endDateKey =
    typeof endDate === "string" ? endDate : formatDateKeyInTimeZone(endDate, timeZone);
  const dates = getDateWindow(endDateKey, dayCount);
  return calculateNutritionSummariesForDates(entries, dates, timeZone);
}

export function calculateNutritionSummariesForDates(
  entries: FoodLogEntryWithProduct[],
  dates: string[],
  timeZone = APP_TIME_ZONE,
): WeeklyNutritionDaySummary[] {
  const totalsByDate = new Map<string, NutritionFacts>(
    dates.map((date) => [date, { ...emptyNutrition }]),
  );

  for (const entry of entries) {
    const dateKey = formatDateKeyInTimeZone(new Date(entry.loggedAt), timeZone);
    const currentTotal = totalsByDate.get(dateKey);

    if (!currentTotal) {
      continue;
    }

    totalsByDate.set(dateKey, addNutrition(currentTotal, entry.totalNutrition));
  }

  return dates.map((date) => ({
    date,
    totalNutrition: totalsByDate.get(date) ?? { ...emptyNutrition },
  }));
}

export function calculateWeeklyTrendStats(
  summaries: WeeklyNutritionDaySummary[],
  targets: MacroTargets,
) {
  const dayCount = Math.max(summaries.length, 1);
  const totalCalories = summaries.reduce(
    (total, summary) => total + summary.totalNutrition.calories,
    0,
  );
  const totalProtein = summaries.reduce(
    (total, summary) => total + summary.totalNutrition.protein,
    0,
  );
  const bestProteinDay = summaries.reduce<WeeklyNutritionDaySummary | null>(
    (bestDay, summary) =>
      !bestDay || summary.totalNutrition.protein > bestDay.totalNutrition.protein
        ? summary
        : bestDay,
    null,
  );
  const calorieRange = getCalorieTargetRange(targets.calories);
  const daysWithinCalorieTargetRange = summaries.filter(
    (summary) =>
      summary.totalNutrition.calories >= calorieRange.min &&
      summary.totalNutrition.calories <= calorieRange.max,
  ).length;

  return {
    averageDailyCalories: roundNutritionValue(totalCalories / dayCount),
    averageDailyProtein: roundNutritionValue(totalProtein / dayCount),
    bestProteinDay,
    calorieTargetRange: calorieRange,
    daysWithinCalorieTargetRange,
  };
}

function calculateProgress(current: number, target: number): NutritionProgress {
  return {
    current: roundNutritionValue(current),
    target,
    percentage: calculateProgressPercentage(current, target),
    remaining: roundNutritionValue(target - current),
  };
}

function addNutrition(left: NutritionFacts, right: NutritionFacts): NutritionFacts {
  return {
    calories: roundNutritionValue(left.calories + right.calories),
    protein: roundNutritionValue(left.protein + right.protein),
    carbohydrates: roundNutritionValue(left.carbohydrates + right.carbohydrates),
    fat: roundNutritionValue(left.fat + right.fat),
  };
}

function roundNutritionValue(value: number) {
  return Math.round(value * 10) / 10;
}

function getCalorieTargetRange(targetCalories: number) {
  return {
    max: roundNutritionValue(targetCalories * 1.1),
    min: roundNutritionValue(targetCalories * 0.9),
  };
}
