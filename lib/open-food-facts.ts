import type { NutritionFacts, Product, ProductCodeFormat } from "@/lib/types";

const OPEN_FOOD_FACTS_PRODUCT_URL =
  "https://world.openfoodfacts.org/api/v2/product";

const PRODUCT_FIELDS = [
  "code",
  "product_name",
  "generic_name",
  "brands",
  "image_url",
  "serving_size",
  "nutrition_data_per",
  "nutriments",
].join(",");

type Fetcher = typeof fetch;

export type ProductLookupResult =
  | {
      status: "found";
      barcode: string;
      product: Product;
    }
  | {
      status: "not-found";
      barcode: string;
      message: string;
    }
  | {
      status: "incomplete";
      barcode: string;
      message: string;
      missingFields: Array<keyof NutritionFacts>;
      partialProduct: {
        name: string;
        brand: string;
        imageUrl?: string;
        nutrition: Partial<NutritionFacts>;
        servingLabel?: string;
      };
    }
  | {
      status: "error";
      barcode: string;
      message: string;
    };

interface OpenFoodFactsResponse {
  code?: string;
  status?: number;
  status_verbose?: string;
  product?: OpenFoodFactsProduct;
}

interface OpenFoodFactsProduct {
  product_name?: string;
  generic_name?: string;
  brands?: string;
  image_url?: string;
  serving_size?: string;
  nutrition_data_per?: string;
  nutriments?: Record<string, unknown>;
}

export async function fetchProductByBarcode(
  barcodeInput: string,
  fetcher: Fetcher = fetch,
): Promise<ProductLookupResult> {
  const barcode = normalizeBarcode(barcodeInput);

  if (!barcode) {
    return {
      status: "error",
      barcode,
      message: "Enter a barcode with digits before looking up a product.",
    };
  }

  const url = `${OPEN_FOOD_FACTS_PRODUCT_URL}/${encodeURIComponent(
    barcode,
  )}.json?fields=${PRODUCT_FIELDS}`;

  try {
    const response = await fetcher(url, {
      headers: {
        Accept: "application/json",
      },
    });

    if (!response.ok) {
      return {
        status: "error",
        barcode,
        message: "Open Food Facts could not be reached. Try again in a moment.",
      };
    }

    const data = (await response.json()) as OpenFoodFactsResponse;
    return mapOpenFoodFactsProductResponse(data, barcode);
  } catch {
    return {
      status: "error",
      barcode,
      message: "Network error while looking up the product barcode.",
    };
  }
}

export function mapOpenFoodFactsProductResponse(
  response: OpenFoodFactsResponse,
  requestedBarcode: string,
): ProductLookupResult {
  const barcode = normalizeBarcode(response.code ?? requestedBarcode);

  if (response.status !== 1 || !response.product) {
    return {
      status: "not-found",
      barcode,
      message: "Product not found in Open Food Facts.",
    };
  }

  const product = response.product;
  const name = firstNonEmpty(product.product_name, product.generic_name, "Unnamed product");
  const brand = firstNonEmpty(product.brands, "Unknown brand");
  const servingGrams = parseServingGrams(product.serving_size);
  const nutritionBasis =
    product.nutrition_data_per === "serving" && servingGrams ? "per-serving" : "per-100g";
  const nutrition = readNutrition(product.nutriments, nutritionBasis);
  const missingFields = getMissingNutritionFields(nutrition);

  if (missingFields.length > 0) {
    return {
      status: "incomplete",
      barcode,
      message: "Product found, but required nutrition facts are incomplete.",
      missingFields,
      partialProduct: {
        name,
        brand,
        imageUrl: product.image_url,
        nutrition,
        servingLabel: product.serving_size,
      },
    };
  }

  return {
    status: "found",
    barcode,
    product: {
      id: `open-food-facts-${barcode}`,
      name,
      brand,
      productCode: barcode,
      productCodeFormat: inferProductCodeFormat(barcode),
      nutritionBasis,
      nutrition: nutrition as NutritionFacts,
      serving: {
        id: `serving-${barcode}`,
        label: product.serving_size || "100 g",
        grams: nutritionBasis === "per-serving" ? servingGrams ?? 100 : servingGrams ?? 100,
      },
      imageUrl: product.image_url,
    },
  };
}

export function normalizeBarcode(value: string) {
  return value.replace(/\D/g, "");
}

export function inferProductCodeFormat(barcode: string): ProductCodeFormat {
  if (barcode.length === 8) {
    return "EAN";
  }

  if (barcode.length === 12) {
    return "UPC";
  }

  if (barcode.length === 13) {
    return "EAN";
  }

  return "unknown";
}

function readNutrition(
  nutriments: Record<string, unknown> | undefined,
  basis: "per-serving" | "per-100g",
): Partial<NutritionFacts> {
  if (!nutriments) {
    return {};
  }

  const suffix = basis === "per-serving" ? "_serving" : "_100g";

  return {
    calories: readCalories(nutriments, suffix),
    protein: readNumber(nutriments[`proteins${suffix}`]),
    carbohydrates: readNumber(nutriments[`carbohydrates${suffix}`]),
    fat: readNumber(nutriments[`fat${suffix}`]),
  };
}

function readCalories(nutriments: Record<string, unknown>, suffix: string) {
  const kcal = readNumber(nutriments[`energy-kcal${suffix}`]);

  if (kcal !== undefined) {
    return kcal;
  }

  const kilojoules = readNumber(nutriments[`energy-kj${suffix}`] ?? nutriments[`energy${suffix}`]);

  return kilojoules === undefined ? undefined : Math.round((kilojoules / 4.184) * 10) / 10;
}

function readNumber(value: unknown) {
  const parsedValue =
    typeof value === "number"
      ? value
      : typeof value === "string"
        ? Number.parseFloat(value.replace(",", "."))
        : Number.NaN;

  return Number.isFinite(parsedValue) ? parsedValue : undefined;
}

function getMissingNutritionFields(
  nutrition: Partial<NutritionFacts>,
): Array<keyof NutritionFacts> {
  return (["calories", "protein", "carbohydrates", "fat"] as Array<keyof NutritionFacts>).filter(
    (field) => nutrition[field] === undefined,
  );
}

function parseServingGrams(servingSize?: string) {
  if (!servingSize) {
    return undefined;
  }

  const match = servingSize.match(/(\d+(?:[.,]\d+)?)\s*g\b/i);

  if (!match) {
    return undefined;
  }

  return Number.parseFloat(match[1].replace(",", "."));
}

function firstNonEmpty(...values: Array<string | undefined>) {
  return values.find((value) => value && value.trim().length > 0)?.trim() ?? "";
}
