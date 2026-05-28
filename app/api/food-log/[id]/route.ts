import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { getCurrentUserId } from "@/lib/current-user";
import { guardDevelopmentWrite } from "@/lib/dev-write-guard";
import { isValidServingQuantity } from "@/lib/nutrition";
import {
  deleteFoodLogEntry,
  updateFoodLogEntryServingQuantity,
} from "@/lib/repositories/food-log";

export const runtime = "nodejs";

type FoodLogEntryRouteContext = {
  params: Promise<{
    id: string;
  }>;
};

export async function PATCH(
  request: Request,
  context: FoodLogEntryRouteContext,
) {
  const guardResponse = guardDevelopmentWrite(request);

  if (guardResponse) {
    return guardResponse;
  }

  const { id } = await context.params;

  if (!id) {
    return NextResponse.json(
      { message: "Food log entry id is required." },
      { status: 400 },
    );
  }

  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ message: "Invalid JSON body." }, { status: 400 });
  }

  const servingQuantity = Number(readField(body, "servingQuantity"));

  if (!isValidServingQuantity(servingQuantity)) {
    return NextResponse.json(
      { message: "Serving quantity must be a positive number." },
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

    const entry = await updateFoodLogEntryServingQuantity({
      entryId: id,
      servingQuantity,
      userId,
    });

    if (!entry) {
      return NextResponse.json(
        { message: "Food log entry was not found." },
        { status: 404 },
      );
    }

    revalidatePath("/dashboard");

    return NextResponse.json({ entry });
  } catch {
    return NextResponse.json(
      { message: "Food log entry could not be updated." },
      { status: 500 },
    );
  }
}

export async function DELETE(
  request: Request,
  context: FoodLogEntryRouteContext,
) {
  const guardResponse = guardDevelopmentWrite(request);

  if (guardResponse) {
    return guardResponse;
  }

  const { id } = await context.params;

  if (!id) {
    return NextResponse.json(
      { message: "Food log entry id is required." },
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

    const wasDeleted = await deleteFoodLogEntry({
      entryId: id,
      userId,
    });

    if (!wasDeleted) {
      return NextResponse.json(
        { message: "Food log entry was not found." },
        { status: 404 },
      );
    }

    revalidatePath("/dashboard");

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json(
      { message: "Food log entry could not be deleted." },
      { status: 500 },
    );
  }
}

function readField(body: unknown, key: string) {
  if (!body || typeof body !== "object") {
    return undefined;
  }

  return (body as Record<string, unknown>)[key];
}
