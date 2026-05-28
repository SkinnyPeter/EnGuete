import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { mockDietGoals } from "@/lib/mock-data";
import { toPrismaDietGoalType } from "@/lib/repositories/mappers";

// Deprecated: retained only for legacy local data cleanup/reference.
export const DEVELOPMENT_USER_ID = "development-user";

export async function getCurrentUserId() {
  const session = await getServerSession(authOptions);
  const userId = session?.user?.id;

  if (!userId) {
    return null;
  }

  await ensureUserDefaults(userId);
  return userId;
}

export async function requireCurrentUserId() {
  const userId = await getCurrentUserId();

  if (!userId) {
    redirect("/auth/sign-in");
  }

  return userId;
}

export async function ensureUserDefaults(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
  });

  if (!user) {
    throw new Error("Authenticated user does not exist.");
  }

  await prisma.userProfile.upsert({
    where: { userId },
    update: {},
    create: {
      selectedGoalType: "MAINTENANCE",
      userId,
    },
  });

  const existingGoals = await prisma.dietGoal.findMany({
    where: { userId },
    select: { type: true },
  });
  const existingGoalTypes = new Set(existingGoals.map((goal) => goal.type));

  await Promise.all(
    mockDietGoals
      .filter((goal) => !existingGoalTypes.has(toPrismaDietGoalType(goal.type)))
      .map((goal) =>
        prisma.dietGoal.create({
          data: {
            caloriesKcal: goal.targets.calories,
            carbsG: goal.targets.carbohydrates,
            fatG: goal.targets.fat,
            proteinG: goal.targets.protein,
            type: toPrismaDietGoalType(goal.type),
            userId,
          },
        }),
      ),
  );
}
