import { describe, expect, it } from "vitest";
import {
  getDefaultDietGoalInput,
  validateDietGoalInput,
} from "@/lib/validation/goals";

describe("diet goal validation", () => {
  it("accepts valid macro targets", () => {
    const result = validateDietGoalInput({
      type: "maintenance",
      targets: {
        calories: 2200,
        protein: 140,
        carbohydrates: 250,
        fat: 70,
      },
    });

    expect(result.errors).toEqual({});
    expect(result.data?.targets.calories).toBe(2200);
  });

  it("rejects invalid macro targets", () => {
    const result = validateDietGoalInput({
      type: "custom",
      targets: {
        calories: 0,
        protein: -1,
        carbohydrates: -2,
        fat: -3,
      },
    });

    expect(result.data).toBeNull();
    expect(result.errors).toMatchObject({
      calories: "Calories must be positive.",
      protein: "Protein must be zero or more.",
      carbohydrates: "Carbs must be zero or more.",
      fat: "Fat must be zero or more.",
    });
  });

  it("requires explicit macro values for custom goals", () => {
    const result = validateDietGoalInput({
      type: "custom",
      targets: {
        calories: "",
        protein: "",
        carbohydrates: "",
        fat: "",
      },
    });

    expect(result.data).toBeNull();
    expect(result.errors.calories).toBe("Custom goals require explicit macro values.");
    expect(result.errors.protein).toBe("Custom goals require explicit macro values.");
  });

  it("returns default targets for known goal types", () => {
    expect(getDefaultDietGoalInput("maintenance")).toEqual({
      type: "maintenance",
      targets: {
        calories: 2200,
        protein: 140,
        carbohydrates: 250,
        fat: 70,
      },
    });
  });
});
