import { describe, expect, it } from "vitest";
import { validateProfileInput } from "@/lib/validation/profile";

describe("profile validation", () => {
  it("accepts valid optional profile values", () => {
    const result = validateProfileInput({
      age: "32",
      sex: "not-specified",
      heightCm: "176",
      weightKg: "74",
      activityLevel: "moderate",
    });

    expect(result.errors).toEqual({});
    expect(result.data).toEqual({
      age: 32,
      sex: "not-specified",
      heightCm: 176,
      weightKg: 74,
      activityLevel: "moderate",
    });
  });

  it("rejects negative age, height, and weight", () => {
    const result = validateProfileInput({
      age: -1,
      heightCm: -176,
      weightKg: 0,
    });

    expect(result.data).toBeNull();
    expect(result.errors).toMatchObject({
      age: "Age must be positive.",
      heightCm: "Height must be positive.",
      weightKg: "Weight must be positive.",
    });
  });
});
