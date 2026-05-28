import { afterAll, beforeEach, describe, expect, it } from "vitest";
import {
  getCurrentDietGoal,
  getDietGoalsForUser,
  setCurrentDietGoal,
  upsertDietGoal,
} from "@/lib/repositories/goals";
import { getUserProfile, upsertUserProfile } from "@/lib/repositories/profile";
import { validateDietGoalInput } from "@/lib/validation/goals";
import { validateProfileInput } from "@/lib/validation/profile";
import { createTestUser } from "@/tests/helpers/factories";
import {
  disconnectTestDatabase,
  resetTestDatabase,
} from "@/tests/helpers/test-db";

beforeEach(async () => {
  await resetTestDatabase();
});

afterAll(async () => {
  await disconnectTestDatabase();
});

describe("profile repository integration", () => {
  it("creates and updates one profile per user", async () => {
    const user = await createTestUser();

    await upsertUserProfile(user.id, {
      activityLevel: "moderate",
      age: 32,
      heightCm: 178,
      sex: "not-specified",
      weightKg: 72,
    });

    await upsertUserProfile(user.id, {
      activityLevel: "high",
      age: 33,
      heightCm: 179,
      sex: "male",
      weightKg: 73,
    });

    const profile = await getUserProfile(user.id);

    expect(profile).toMatchObject({
      activityLevel: "high",
      age: 33,
      heightCm: 179,
      sex: "male",
      weightKg: 73,
    });
  });

  it("keeps profiles scoped to their owner", async () => {
    const userA = await createTestUser();
    const userB = await createTestUser();

    await upsertUserProfile(userA.id, {
      activityLevel: "low",
      age: 28,
      heightCm: 168,
      sex: "female",
      weightKg: 61,
    });

    await upsertUserProfile(userB.id, {
      activityLevel: "high",
      age: 41,
      heightCm: 186,
      sex: "male",
      weightKg: 88,
    });

    await expect(getUserProfile(userA.id)).resolves.toMatchObject({
      age: 28,
      weightKg: 61,
    });
    await expect(getUserProfile(userB.id)).resolves.toMatchObject({
      age: 41,
      weightKg: 88,
    });
  });

  it("rejects invalid profile values before persistence", () => {
    const validation = validateProfileInput({
      age: -1,
      heightCm: 0,
      weightKg: -70,
    });

    expect(validation.data).toBeNull();
    expect(validation.errors).toMatchObject({
      age: "Age must be positive.",
      heightCm: "Height must be positive.",
      weightKg: "Weight must be positive.",
    });
  });
});

describe("diet goal repository integration", () => {
  it("creates, updates, and loads the current goal for a user", async () => {
    const user = await createTestUser();

    await upsertDietGoal(user.id, {
      type: "custom",
      targets: {
        calories: 2100,
        protein: 150,
        carbohydrates: 230,
        fat: 70,
      },
    });

    const updatedGoal = await upsertDietGoal(user.id, {
      type: "custom",
      targets: {
        calories: 2200,
        protein: 155,
        carbohydrates: 240,
        fat: 72,
      },
    });

    const currentGoal = await getCurrentDietGoal(user.id);
    const goals = await getDietGoalsForUser(user.id);

    expect(updatedGoal.targets).toMatchObject({
      calories: 2200,
      protein: 155,
      carbohydrates: 240,
      fat: 72,
    });
    expect(currentGoal.type).toBe("custom");
    expect(currentGoal.targets.calories).toBe(2200);
    expect(goals).toHaveLength(1);
  });

  it("does not leak selected goals between users", async () => {
    const userA = await createTestUser();
    const userB = await createTestUser();

    await upsertDietGoal(userA.id, {
      type: "weight-loss",
      targets: {
        calories: 1800,
        protein: 140,
        carbohydrates: 160,
        fat: 55,
      },
    });

    await upsertDietGoal(userB.id, {
      type: "weight-gain",
      targets: {
        calories: 2800,
        protein: 165,
        carbohydrates: 350,
        fat: 90,
      },
    });

    await expect(setCurrentDietGoal(userA.id, "weight-loss")).resolves.toMatchObject({
      type: "weight-loss",
    });
    await expect(getCurrentDietGoal(userB.id)).resolves.toMatchObject({
      type: "weight-gain",
    });
  });

  it("rejects invalid macro targets before persistence", () => {
    const validation = validateDietGoalInput({
      type: "custom",
      targets: {
        calories: 0,
        protein: -1,
        carbohydrates: 120,
        fat: 40,
      },
    });

    expect(validation.data).toBeNull();
    expect(validation.errors).toMatchObject({
      calories: "Calories must be positive.",
      protein: "Protein must be zero or more.",
    });
  });
});
