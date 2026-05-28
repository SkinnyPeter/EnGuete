import type { DietGoal, DietGoalType } from "@/lib/types";
import { prisma } from "@/lib/db";
import { mockDietGoals } from "@/lib/mock-data";
import {
  fromPrismaDietGoalType,
  toPrismaDietGoalType,
} from "@/lib/repositories/mappers";
import type { DietGoalInput } from "@/lib/validation/goals";
import { getDefaultDietGoalInput } from "@/lib/validation/goals";

const goalCopy = new Map(
  mockDietGoals.map((goal) => [
    goal.type,
    {
      description: goal.description,
      name: goal.name,
    },
  ]),
);

export async function getDietGoalsForUser(userId: string) {
  const goals = await prisma.dietGoal.findMany({
    where: { userId },
  });

  if (goals.length === 0) {
    return [toDomainDietGoalFromInput(getDefaultDietGoalInput("maintenance"))];
  }

  return goals.map(toDomainDietGoal).sort(sortGoals);
}

export async function getCurrentDietGoal(userId: string) {
  const profile = await prisma.userProfile.findUnique({
    where: { userId },
  });
  const selectedType = profile?.selectedGoalType ?? "MAINTENANCE";
  const goal = await prisma.dietGoal.findUnique({
    where: {
      userId_type: {
        userId,
        type: selectedType,
      },
    },
  });

  if (goal) {
    return toDomainDietGoal(goal);
  }

  const defaultGoal = getDefaultDietGoalInput("maintenance");
  return upsertDietGoal(userId, defaultGoal);
}

export async function setCurrentDietGoal(userId: string, type: DietGoalType) {
  await prisma.userProfile.upsert({
    where: { userId },
    update: {
      selectedGoalType: toPrismaDietGoalType(type),
    },
    create: {
      userId,
      selectedGoalType: toPrismaDietGoalType(type),
    },
  });

  return getCurrentDietGoal(userId);
}

export async function upsertDietGoal(userId: string, input: DietGoalInput) {
  const goal = await prisma.dietGoal.upsert({
    where: {
      userId_type: {
        userId,
        type: toPrismaDietGoalType(input.type),
      },
    },
    update: {
      caloriesKcal: input.targets.calories,
      proteinG: input.targets.protein,
      carbsG: input.targets.carbohydrates,
      fatG: input.targets.fat,
    },
    create: {
      userId,
      type: toPrismaDietGoalType(input.type),
      caloriesKcal: input.targets.calories,
      proteinG: input.targets.protein,
      carbsG: input.targets.carbohydrates,
      fatG: input.targets.fat,
    },
  });

  await setCurrentDietGoal(userId, input.type);

  return toDomainDietGoal(goal);
}

function toDomainDietGoal(goal: {
  type: Parameters<typeof fromPrismaDietGoalType>[0];
  caloriesKcal: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
}): DietGoal {
  const type = fromPrismaDietGoalType(goal.type);
  const copy = goalCopy.get(type);

  return {
    type,
    name: copy?.name ?? type,
    description: copy?.description ?? "Stored macro targets.",
    targets: {
      calories: goal.caloriesKcal,
      protein: goal.proteinG,
      carbohydrates: goal.carbsG,
      fat: goal.fatG,
    },
  };
}

function toDomainDietGoalFromInput(input: DietGoalInput): DietGoal {
  const copy = goalCopy.get(input.type);

  return {
    type: input.type,
    name: copy?.name ?? input.type,
    description: copy?.description ?? "Stored macro targets.",
    targets: input.targets,
  };
}

function sortGoals(left: DietGoal, right: DietGoal) {
  const order: DietGoalType[] = [
    "maintenance",
    "weight-loss",
    "weight-gain",
    "custom",
  ];

  return order.indexOf(left.type) - order.indexOf(right.type);
}
