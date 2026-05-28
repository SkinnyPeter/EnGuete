import type { Product as PrismaProduct } from "@prisma/client";
import { prisma } from "@/lib/db";
import {
  getDateWindow,
  getZonedDateRange,
  getZonedDayRange,
} from "@/lib/date-ranges";
import {
  calculateFoodLogSnapshot,
  calculateNutritionSummariesForDates,
  calculateTotalsFromSnapshots,
  isValidServingQuantity,
} from "@/lib/nutrition";
import { toDomainProduct } from "@/lib/repositories/mappers";
import { getProductForUserByBarcode } from "@/lib/repositories/products";
import type {
  DailyNutritionSummary,
  FoodLogEntryWithProduct,
  NutritionFacts,
  Product,
  WeeklyNutritionDaySummary,
} from "@/lib/types";

interface CreateFoodLogEntryInput {
  consumedAt?: Date;
  product: Product;
  servingQuantity: number;
  userId: string;
}

interface UpdateFoodLogEntryInput {
  entryId: string;
  servingQuantity: number;
  userId: string;
}

interface DeleteFoodLogEntryInput {
  entryId: string;
  userId: string;
}

type FoodLogEntryRecord = {
  id: string;
  productId: string;
  consumedAt: Date;
  servingQuantity: number;
  productName: string | null;
  productBrand: string | null;
  productImageUrl: string | null;
  servingSize: string | null;
  caloriesKcal: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  product: PrismaProduct;
};

export async function createFoodLogEntry({
  consumedAt,
  product,
  servingQuantity,
  userId,
}: CreateFoodLogEntryInput): Promise<FoodLogEntryWithProduct> {
  if (!isValidServingQuantity(servingQuantity)) {
    throw new Error("Serving quantity must be positive.");
  }

  const storedProduct = await prisma.product.findUnique({
    where: { id: product.id },
  });

  if (!storedProduct) {
    throw new Error("Product must be stored before logging.");
  }

  const effectiveProduct = await getEffectiveProductForEntry(userId, storedProduct);
  const snapshot = calculateFoodLogSnapshot(effectiveProduct, servingQuantity);
  const entry = await prisma.foodLogEntry.create({
    data: {
      caloriesKcal: snapshot.calories,
      carbsG: snapshot.carbohydrates,
      consumedAt,
      fatG: snapshot.fat,
      productBrand: effectiveProduct.brand,
      productId: storedProduct.id,
      productImageUrl: effectiveProduct.imageUrl,
      productName: effectiveProduct.name,
      proteinG: snapshot.protein,
      servingQuantity,
      servingSize: effectiveProduct.serving.label,
      userId,
    },
    include: {
      product: true,
    },
  });

  return toFoodLogEntryWithProduct(entry);
}

export async function updateFoodLogEntryServingQuantity({
  entryId,
  servingQuantity,
  userId,
}: UpdateFoodLogEntryInput): Promise<FoodLogEntryWithProduct | null> {
  if (!isValidServingQuantity(servingQuantity)) {
    throw new Error("Serving quantity must be positive.");
  }

  const existingEntry = await prisma.foodLogEntry.findFirst({
    where: {
      id: entryId,
      userId,
    },
    include: {
      product: true,
    },
  });

  if (!existingEntry) {
    return null;
  }

  const product = await getEffectiveProductForEntry(userId, existingEntry.product);
  const snapshot = calculateFoodLogSnapshot(product, servingQuantity);
  const entry = await prisma.foodLogEntry.update({
    where: {
      id: existingEntry.id,
    },
    data: {
      caloriesKcal: snapshot.calories,
      carbsG: snapshot.carbohydrates,
      fatG: snapshot.fat,
      productBrand: product.brand,
      productImageUrl: product.imageUrl,
      productName: product.name,
      proteinG: snapshot.protein,
      servingQuantity,
      servingSize: product.serving.label,
    },
    include: {
      product: true,
    },
  });

  return toFoodLogEntryWithProduct(entry);
}

export async function deleteFoodLogEntry({
  entryId,
  userId,
}: DeleteFoodLogEntryInput): Promise<boolean> {
  const result = await prisma.foodLogEntry.deleteMany({
    where: {
      id: entryId,
      userId,
    },
  });

  return result.count > 0;
}

export async function getFoodLogEntriesForDate(
  userId: string,
  dateKey: string,
  timeZone?: string,
): Promise<FoodLogEntryWithProduct[]> {
  const { end, start } = getZonedDayRange(dateKey, timeZone);

  return getFoodLogEntriesForRange(userId, start, end);
}

export async function getDailyNutritionSummary(
  userId: string,
  dateKey: string,
  timeZone?: string,
): Promise<DailyNutritionSummary> {
  const entries = await getFoodLogEntriesForDate(userId, dateKey, timeZone);

  return {
    date: dateKey,
    entries,
    totalNutrition: calculateTotalsFromSnapshots(entries),
  };
}

export async function getWeeklyNutritionSummary(
  userId: string,
  endDateKey: string,
  timeZone?: string,
): Promise<WeeklyNutritionDaySummary[]> {
  const dates = getDateWindow(endDateKey, 7);
  const { end, start } = getZonedDateRange(dates[0], endDateKey, timeZone);
  const entries = await getFoodLogEntriesForRange(userId, start, end);

  return calculateNutritionSummariesForDates(entries, dates, timeZone);
}

async function getFoodLogEntriesForRange(
  userId: string,
  start: Date,
  end: Date,
) {
  const entries = await prisma.foodLogEntry.findMany({
    where: {
      consumedAt: {
        gte: start,
        lt: end,
      },
      userId,
    },
    include: {
      product: true,
    },
    orderBy: {
      consumedAt: "desc",
    },
  });

  return entries.map(toFoodLogEntryWithProduct);
}

async function getEffectiveProductForEntry(
  userId: string,
  storedProduct: PrismaProduct,
) {
  const overrideProduct = await getProductForUserByBarcode(userId, storedProduct.barcode);

  return overrideProduct ?? toDomainProduct(storedProduct);
}

function toFoodLogEntryWithProduct(
  entry: FoodLogEntryRecord,
): FoodLogEntryWithProduct {
  const totalNutrition = toNutritionSnapshot(entry);
  const product = toDomainProduct(entry.product);

  return {
    id: entry.id,
    loggedAt: entry.consumedAt.toISOString(),
    product: {
      ...product,
      brand: entry.productBrand ?? product.brand,
      imageUrl: entry.productImageUrl ?? product.imageUrl,
      name: entry.productName ?? product.name,
      nutrition: deriveServingNutrition(totalNutrition, entry.servingQuantity),
      nutritionBasis: "per-serving",
      serving: {
        ...product.serving,
        label: entry.servingSize ?? product.serving.label,
      },
    },
    productId: entry.productId,
    servingQuantity: entry.servingQuantity,
    totalNutrition,
  };
}

function toNutritionSnapshot(entry: FoodLogEntryRecord): NutritionFacts {
  return {
    calories: entry.caloriesKcal,
    carbohydrates: entry.carbsG,
    fat: entry.fatG,
    protein: entry.proteinG,
  };
}

function deriveServingNutrition(
  totalNutrition: NutritionFacts,
  servingQuantity: number,
): NutritionFacts {
  if (!isValidServingQuantity(servingQuantity)) {
    return totalNutrition;
  }

  return {
    calories: roundNutritionValue(totalNutrition.calories / servingQuantity),
    carbohydrates: roundNutritionValue(totalNutrition.carbohydrates / servingQuantity),
    fat: roundNutritionValue(totalNutrition.fat / servingQuantity),
    protein: roundNutritionValue(totalNutrition.protein / servingQuantity),
  };
}

function roundNutritionValue(value: number) {
  return Math.round(value * 10) / 10;
}
