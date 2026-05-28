import { ProductSource } from "@prisma/client";
import type { Product } from "@/lib/types";
import { prisma } from "@/lib/db";
import {
  fetchProductByBarcode,
  normalizeBarcode,
  type ProductLookupResult,
} from "@/lib/open-food-facts";
import { toDomainProduct } from "@/lib/repositories/mappers";
import {
  toProductCodeFormat,
  type ManualProductInput,
} from "@/lib/validation/product";

export async function upsertProductFromLookup(product: Product) {
  const savedProduct = await prisma.product.upsert({
    where: { barcode: product.productCode },
    update: {
      barcodeFormat: product.productCodeFormat,
      name: product.name,
      brand: product.brand,
      imageUrl: product.imageUrl,
      servingSize: product.serving.label,
      servingGrams: product.serving.grams,
      nutritionBasis: product.nutritionBasis,
      caloriesKcal: product.nutrition.calories,
      proteinG: product.nutrition.protein,
      carbsG: product.nutrition.carbohydrates,
      fatG: product.nutrition.fat,
      source: ProductSource.OPEN_FOOD_FACTS,
    },
    create: {
      barcode: product.productCode,
      barcodeFormat: product.productCodeFormat,
      name: product.name,
      brand: product.brand,
      imageUrl: product.imageUrl,
      servingSize: product.serving.label,
      servingGrams: product.serving.grams,
      nutritionBasis: product.nutritionBasis,
      caloriesKcal: product.nutrition.calories,
      proteinG: product.nutrition.protein,
      carbsG: product.nutrition.carbohydrates,
      fatG: product.nutrition.fat,
      source: ProductSource.OPEN_FOOD_FACTS,
    },
  });

  return toDomainProduct(savedProduct);
}

export async function getProductByBarcode(barcodeInput: string) {
  const barcode = normalizeBarcode(barcodeInput);

  if (!barcode) {
    return null;
  }

  const product = await prisma.product.findUnique({
    where: { barcode },
  });

  return product ? toDomainProduct(product) : null;
}

async function getOpenFoodFactsProductByBarcode(barcodeInput: string) {
  const barcode = normalizeBarcode(barcodeInput);

  if (!barcode) {
    return null;
  }

  const product = await prisma.product.findFirst({
    where: {
      barcode,
      source: ProductSource.OPEN_FOOD_FACTS,
    },
  });

  return product ? toDomainProduct(product) : null;
}

export async function getProductForUserByBarcode(userId: string, barcodeInput: string) {
  const barcode = normalizeBarcode(barcodeInput);

  if (!barcode) {
    return null;
  }

  const override = await prisma.userProductOverride.findUnique({
    where: {
      userId_barcode: {
        barcode,
        userId,
      },
    },
  });

  if (override?.productId) {
    return toDomainProductOverride(override);
  }

  const product = await prisma.product.findFirst({
    where: {
      barcode,
      source: ProductSource.OPEN_FOOD_FACTS,
    },
  });

  return product ? toDomainProduct(product) : null;
}

export async function getOrFetchProductByBarcode(
  barcodeInput: string,
): Promise<ProductLookupResult> {
  const barcode = normalizeBarcode(barcodeInput);

  if (!barcode) {
    return {
      status: "error",
      barcode,
      message: "A valid barcode is required.",
    };
  }

  const existingProduct = await getOpenFoodFactsProductByBarcode(barcode);

  if (existingProduct) {
    return {
      status: "found",
      barcode,
      product: existingProduct,
    };
  }

  const lookupResult = await fetchProductByBarcode(barcode);

  if (lookupResult.status !== "found") {
    return lookupResult;
  }

  const product = await upsertProductFromLookup(lookupResult.product);

  return {
    status: "found",
    barcode,
    product,
  };
}

export async function getOrFetchProductForUserByBarcode(
  userId: string,
  barcodeInput: string,
): Promise<ProductLookupResult> {
  const barcode = normalizeBarcode(barcodeInput);

  if (!barcode) {
    return {
      status: "error",
      barcode,
      message: "A valid barcode is required.",
    };
  }

  const userProduct = await getProductForUserByBarcode(userId, barcode);

  if (userProduct) {
    return {
      status: "found",
      barcode,
      product: userProduct,
    };
  }

  return getOrFetchProductByBarcode(barcode);
}

export async function upsertManualProductOverride(
  userId: string,
  input: ManualProductInput,
) {
  const baseProduct = await ensureBaseProductForOverride(input);
  const productData = toPrismaProductOverrideData(input, baseProduct.id);
  const override = await prisma.userProductOverride.upsert({
    where: {
      userId_barcode: {
        barcode: input.barcode,
        userId,
      },
    },
    update: productData,
    create: {
      barcode: input.barcode,
      userId,
      ...productData,
    },
  });

  return toDomainProductOverride(override);
}

export async function updateManualProductOverride(
  userId: string,
  input: ManualProductInput,
) {
  const existingOverride = await prisma.userProductOverride.findUnique({
    where: {
      userId_barcode: {
        barcode: input.barcode,
        userId,
      },
    },
  });
  const existingGlobalProduct = await prisma.product.findUnique({
    where: {
      barcode: input.barcode,
    },
  });

  if (!existingOverride && !existingGlobalProduct) {
    return null;
  }

  return upsertManualProductOverride(userId, input);
}

async function ensureBaseProductForOverride(input: ManualProductInput) {
  const existingProduct = await prisma.product.findUnique({
    where: {
      barcode: input.barcode,
    },
  });

  if (existingProduct) {
    return existingProduct;
  }

  return prisma.product.create({
    data: {
      barcode: input.barcode,
      barcodeFormat: toProductCodeFormat(input.barcode),
      brand: null,
      imageUrl: null,
      name: "User-entered product",
      nutritionBasis: input.nutritionBasis,
      servingGrams: input.servingGrams,
      servingSize: input.servingSize,
      source: ProductSource.MANUAL,
    },
  });
}

function toPrismaProductOverrideData(input: ManualProductInput, productId: string) {
  return {
    barcodeFormat: toProductCodeFormat(input.barcode),
    brand: input.brand,
    carbsG: input.carbsG,
    caloriesKcal: input.caloriesKcal,
    fatG: input.fatG,
    imageUrl: input.imageUrl,
    name: input.name,
    nutritionBasis: input.nutritionBasis,
    productId,
    proteinG: input.proteinG,
    servingGrams: input.servingGrams,
    servingSize: input.servingSize,
  };
}

function toDomainProductOverride(override: {
  productId: string | null;
  id: string;
  barcode: string;
  barcodeFormat: string | null;
  name: string;
  brand: string | null;
  imageUrl: string | null;
  servingSize: string | null;
  servingGrams: number | null;
  nutritionBasis: string | null;
  caloriesKcal: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
}) {
  return toDomainProduct({
    id: override.productId ?? override.id,
    barcode: override.barcode,
    barcodeFormat: override.barcodeFormat,
    name: override.name,
    brand: override.brand,
    imageUrl: override.imageUrl,
    servingSize: override.servingSize,
    servingGrams: override.servingGrams,
    nutritionBasis: override.nutritionBasis,
    caloriesKcal: override.caloriesKcal,
    proteinG: override.proteinG,
    carbsG: override.carbsG,
    fatG: override.fatG,
  });
}
