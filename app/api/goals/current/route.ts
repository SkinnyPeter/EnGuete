import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import type { DietGoalType } from "@/lib/types";
import { getCurrentUserId } from "@/lib/current-user";
import { guardDevelopmentWrite } from "@/lib/dev-write-guard";
import { setCurrentDietGoal } from "@/lib/repositories/goals";

const validGoalTypes: DietGoalType[] = [
  "maintenance",
  "weight-loss",
  "weight-gain",
  "custom",
];

export const runtime = "nodejs";

export async function POST(request: Request) {
  const guardResponse = guardDevelopmentWrite(request);

  if (guardResponse) {
    return guardResponse;
  }

  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ message: "Invalid JSON body." }, { status: 400 });
  }

  const type = readDietGoalType(body);

  if (!type) {
    return NextResponse.json(
      { message: "A valid diet goal type is required." },
      { status: 400 },
    );
  }

  try {
    const userId = await getCurrentUserId();

    if (!userId) {
      return NextResponse.json(
        { message: "Authentication is required." },
        { status: 401 },
      );
    }

    const goal = await setCurrentDietGoal(userId, type);

    revalidatePath("/dashboard");
    revalidatePath("/goals");
    revalidatePath("/settings");

    return NextResponse.json({ goal });
  } catch {
    return NextResponse.json(
      { message: "Current diet goal could not be saved." },
      { status: 500 },
    );
  }
}

function readDietGoalType(body: unknown) {
  if (!body || typeof body !== "object") {
    return null;
  }

  const type = (body as Record<string, unknown>).type;

  if (typeof type !== "string" || !validGoalTypes.includes(type as DietGoalType)) {
    return null;
  }

  return type as DietGoalType;
}
