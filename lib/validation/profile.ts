import type { ActivityLevel, Sex } from "@/lib/types";

export interface ProfileInput {
  age: number | null;
  sex: Sex | null;
  heightCm: number | null;
  weightKg: number | null;
  activityLevel: ActivityLevel | null;
}

export interface ProfileValidationResult {
  data: ProfileInput | null;
  errors: Record<keyof ProfileInput, string>;
}

const sexValues: Array<NonNullable<ProfileInput["sex"]>> = [
  "female",
  "male",
  "not-specified",
];
const activityValues: Array<NonNullable<ProfileInput["activityLevel"]>> = [
  "low",
  "moderate",
  "high",
];

export function validateProfileInput(input: unknown): ProfileValidationResult {
  const values = asRecord(input);
  const errors = {} as Record<keyof ProfileInput, string>;
  const age = parseOptionalNumber(values.age);
  const heightCm = parseOptionalNumber(values.heightCm);
  const weightKg = parseOptionalNumber(values.weightKg);
  const sex = parseOptionalEnum(values.sex, sexValues);
  const activityLevel = parseOptionalEnum(values.activityLevel, activityValues);

  if (age !== null && age <= 0) {
    errors.age = "Age must be positive.";
  }

  if (Number.isNaN(age)) {
    errors.age = "Age must be a valid number.";
  }

  if (heightCm !== null && heightCm <= 0) {
    errors.heightCm = "Height must be positive.";
  }

  if (Number.isNaN(heightCm)) {
    errors.heightCm = "Height must be a valid number.";
  }

  if (weightKg !== null && weightKg <= 0) {
    errors.weightKg = "Weight must be positive.";
  }

  if (Number.isNaN(weightKg)) {
    errors.weightKg = "Weight must be a valid number.";
  }

  if (values.sex !== undefined && sex === null && values.sex !== "") {
    errors.sex = "Choose a valid sex option.";
  }

  if (
    values.activityLevel !== undefined &&
    activityLevel === null &&
    values.activityLevel !== ""
  ) {
    errors.activityLevel = "Choose a valid activity level.";
  }

  const data: ProfileInput = {
    age,
    sex,
    heightCm,
    weightKg,
    activityLevel,
  };

  return {
    data: Object.keys(errors).length > 0 ? null : data,
    errors,
  };
}

function asRecord(input: unknown): Record<string, unknown> {
  return input && typeof input === "object" ? (input as Record<string, unknown>) : {};
}

function parseOptionalNumber(value: unknown) {
  if (value === undefined || value === null || value === "") {
    return null;
  }

  const parsedValue =
    typeof value === "number" ? value : Number.parseFloat(String(value));

  return Number.isFinite(parsedValue) ? parsedValue : Number.NaN;
}

function parseOptionalEnum<T extends string>(value: unknown, validValues: T[]) {
  if (value === undefined || value === null || value === "") {
    return null;
  }

  return validValues.includes(value as T) ? (value as T) : null;
}
