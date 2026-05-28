import type { UserProfile } from "@/lib/types";
import { prisma } from "@/lib/db";
import { fromPrismaDietGoalType } from "@/lib/repositories/mappers";
import type { ProfileInput } from "@/lib/validation/profile";

export async function getUserProfile(userId: string): Promise<UserProfile> {
  const user = await prisma.user.findUniqueOrThrow({
    where: { id: userId },
    include: {
      profile: true,
    },
  });

  return {
    id: user.id,
    name: user.name ?? user.email ?? "Account user",
    age: user.profile?.age ?? null,
    sex: toProfileSex(user.profile?.sex),
    heightCm: user.profile?.heightCm ?? null,
    weightKg: user.profile?.weightKg ?? null,
    activityLevel: toActivityLevel(user.profile?.activityLevel),
    selectedGoal: fromPrismaDietGoalType(
      user.profile?.selectedGoalType ?? "MAINTENANCE",
    ),
  };
}

export async function upsertUserProfile(userId: string, input: ProfileInput) {
  const profile = await prisma.userProfile.upsert({
    where: { userId },
    update: {
      age: input.age,
      sex: input.sex,
      heightCm: input.heightCm,
      weightKg: input.weightKg,
      activityLevel: input.activityLevel,
    },
    create: {
      userId,
      age: input.age,
      sex: input.sex,
      heightCm: input.heightCm,
      weightKg: input.weightKg,
      activityLevel: input.activityLevel,
    },
  });

  return {
    age: profile.age,
    sex: toProfileSex(profile.sex),
    heightCm: profile.heightCm,
    weightKg: profile.weightKg,
    activityLevel: toActivityLevel(profile.activityLevel),
  };
}

function toProfileSex(value: string | null | undefined): UserProfile["sex"] {
  if (value === null || value === undefined || value === "") {
    return null;
  }

  return value === "female" || value === "male" || value === "not-specified"
    ? value
    : null;
}

function toActivityLevel(
  value: string | null | undefined,
): UserProfile["activityLevel"] {
  if (value === null || value === undefined || value === "") {
    return null;
  }

  return value === "low" || value === "moderate" || value === "high"
    ? value
    : null;
}
