import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { getCurrentUserId } from "@/lib/current-user";
import { guardDevelopmentWrite } from "@/lib/dev-write-guard";
import { upsertDietGoal } from "@/lib/repositories/goals";
import { validateDietGoalInput } from "@/lib/validation/goals";

export const runtime = "nodejs";

export async function PUT(request: Request) {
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

  const validation = validateDietGoalInput(body);

  if (!validation.data) {
    return NextResponse.json(
      { errors: validation.errors, message: "Diet goal input is invalid." },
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

    const goal = await upsertDietGoal(userId, validation.data);

    revalidatePath("/dashboard");
    revalidatePath("/goals");
    revalidatePath("/settings");

    return NextResponse.json({ goal });
  } catch {
    return NextResponse.json(
      { message: "Diet goal could not be saved." },
      { status: 500 },
    );
  }
}
