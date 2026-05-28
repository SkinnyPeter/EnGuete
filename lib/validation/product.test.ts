import { describe, expect, it } from "vitest";
import { validateManualProductInput } from "@/lib/validation/product";

describe("manual product validation", () => {
  it("accepts valid manual product input", () => {
    const result = validateManualProductInput({
      barcode: "7612345678901",
      brand: "Example Brand",
      caloriesKcal: "120",
      carbsG: "10",
      fatG: "3",
      name: "Example Yogurt",
      proteinG: "15",
      servingGrams: "150",
      servingSize: "1 cup",
    });

    expect(result.errors).toEqual({});
    expect(result.data).toMatchObject({
      barcode: "7612345678901",
      caloriesKcal: 120,
      name: "Example Yogurt",
      proteinG: 15,
    });
  });

  it("rejects a missing product name", () => {
    const result = validateManualProductInput({
      barcode: "7612345678901",
      caloriesKcal: 120,
      carbsG: 10,
      fatG: 3,
      name: "",
      proteinG: 15,
    });

    expect(result.data).toBeNull();
    expect(result.errors.name).toBe("Product name is required.");
  });

  it("rejects negative calories and macros", () => {
    const result = validateManualProductInput({
      barcode: "7612345678901",
      caloriesKcal: -1,
      carbsG: -3,
      fatG: -4,
      name: "Example Yogurt",
      proteinG: -2,
    });

    expect(result.data).toBeNull();
    expect(result.errors).toMatchObject({
      caloriesKcal: "Calories must be zero or more.",
      carbsG: "Carbs must be zero or more.",
      fatG: "Fat must be zero or more.",
      proteinG: "Protein must be zero or more.",
    });
  });
});
