import { describe, expect, it } from "vitest";
import {
  inferProductCodeFormat,
  mapOpenFoodFactsProductResponse,
  normalizeBarcode,
} from "@/lib/open-food-facts";

describe("open food facts mapping", () => {
  it("maps a complete product response to the internal product type", () => {
    const result = mapOpenFoodFactsProductResponse(
      {
        code: "3017620422003",
        status: 1,
        product: {
          product_name: "Hazelnut Spread",
          brands: "Example Brand",
          image_url: "https://images.openfoodfacts.org/images/products/example/front.jpg",
          serving_size: "15 g",
          nutrition_data_per: "100g",
          nutriments: {
            "energy-kcal_100g": 539,
            proteins_100g: 6.3,
            carbohydrates_100g: 57.5,
            fat_100g: 30.9,
          },
        },
      },
      "3017620422003",
    );

    expect(result.status).toBe("found");

    if (result.status !== "found") {
      return;
    }

    expect(result.product.name).toBe("Hazelnut Spread");
    expect(result.product.brand).toBe("Example Brand");
    expect(result.product.nutritionBasis).toBe("per-100g");
    expect(result.product.serving.grams).toBe(15);
    expect(result.product.nutrition.calories).toBe(539);
  });

  it("returns not-found when Open Food Facts reports a missing product", () => {
    const result = mapOpenFoodFactsProductResponse(
      {
        code: "0000000000000",
        status: 0,
        status_verbose: "product not found",
      },
      "0000000000000",
    );

    expect(result).toMatchObject({
      status: "not-found",
      barcode: "0000000000000",
    });
  });

  it("returns incomplete when required nutrition fields are missing", () => {
    const result = mapOpenFoodFactsProductResponse(
      {
        code: "1234567890123",
        status: 1,
        product: {
          product_name: "Incomplete Cereal",
          brands: "Sparse Foods",
          nutriments: {
            "energy-kcal_100g": 380,
            proteins_100g: 7,
          },
        },
      },
      "1234567890123",
    );

    expect(result.status).toBe("incomplete");

    if (result.status !== "incomplete") {
      return;
    }

    expect(result.missingFields).toEqual(["carbohydrates", "fat"]);
    expect(result.partialProduct.nutrition).toMatchObject({
      calories: 380,
      protein: 7,
    });
  });

  it("normalizes barcode input and infers food barcode formats", () => {
    expect(normalizeBarcode(" 0 12345-67890 5 ")).toBe("012345678905");
    expect(inferProductCodeFormat("012345678905")).toBe("UPC");
    expect(inferProductCodeFormat("7612345678901")).toBe("EAN");
    expect(inferProductCodeFormat("12345678")).toBe("EAN");
    expect(inferProductCodeFormat("123")).toBe("unknown");
  });
});
