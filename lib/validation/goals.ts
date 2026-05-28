import type { DietGoalType, MacroTargets } from "@/lib/types";

export interface DietGoalInput {
  type: DietGoalType;
  targets: MacroTargets;
}

export interface DietGoalValidationResult {
  data: DietGoalInput | null;
  errors: Record<string, string>;
}

const goalTypes: DietGoalType[] = [
  "maintenance",
  "weight-loss",
  "weight-gain",
  "custom",
];

export function validateDietGoalInput(input: unknown): DietGoalValidationResult {
  const values = asRecord(input);
  const targets = asRecord(values.targets);
  const errors: Record<string, string> = {};
  const type = values.type;
  const calories = parseRequiredNumber(targets.calories ?? values.caloriesKcal);
  const protein = parseRequiredNumber(targets.protein ?? values.proteinG);
  const carbohydrates = parseRequiredNumber(targets.carbohydrates ?? values.carbsG);
  const fat = parseRequiredNumber(targets.fat ?? values.fatG);

  if (!goalTypes.includes(type as DietGoalType)) {
    errors.type = "Choose a valid diet goal.";
  }

  if (!Number.isFinite(calories) || calories <= 0) {
    errors.calories = "Calories must be positive.";
  }

  if (!Number.isFinite(protein) || protein < 0) {
    errors.protein = "Protein must be zero or more.";
  }

  if (!Number.isFinite(carbohydrates) || carbohydrates < 0) {
    errors.carbohydrates = "Carbs must be zero or more.";
  }

  if (!Number.isFinite(fat) || fat < 0) {
    errors.fat = "Fat must be zero or more.";
  }

  if (type === "custom") {
    const requiredCustomFields: Array<[string, unknown]> = [
      ["calories", targets.calories ?? values.caloriesKcal],
      ["protein", targets.protein ?? values.proteinG],
      ["carbohydrates", targets.carbohydrates ?? values.carbsG],
      ["fat", targets.fat ?? values.fatG],
    ];

    for (const [key, value] of requiredCustomFields) {
      if (value === undefined || value === null || value === "") {
        errors[key] = "Custom goals require explicit macro values.";
      }
    }
  }

  const data: DietGoalInput = {
    type: type as DietGoalType,
    targets: {
      calories,
      protein,
      carbohydrates,
      fat,
    },
  };

  return {
    data: Object.keys(errors).length > 0 ? null : data,
    errors,
  };
}

export function getDefaultDietGoalInput(type: DietGoalType): DietGoalInput {
  switch (type) {
    case "weight-loss":
      return {
        type,
        targets: {
          calories: 1800,
          protein: 150,
          carbohydrates: 180,
          fat: 55,
        },
      };
    case "weight-gain":
      return {
        type,
        targets: {
          calories: 2700,
          protein: 160,
          carbohydrates: 340,
          fat: 85,
        },
      };
    case "custom":
      return {
        type,
        targets: {
          calories: 2400,
          protein: 155,
          carbohydrates: 280,
          fat: 75,
        },
      };
    case "maintenance":
      return {
        type,
        targets: {
          calories: 2200,
          protein: 140,
          carbohydrates: 250,
          fat: 70,
        },
      };
  }
}

function asRecord(input: unknown): Record<string, unknown> {
  return input && typeof input === "object" ? (input as Record<string, unknown>) : {};
}

function parseRequiredNumber(value: unknown) {
  if (value === undefined || value === null || value === "") {
    return Number.NaN;
  }

  return typeof value === "number" ? value : Number.parseFloat(String(value));
}
