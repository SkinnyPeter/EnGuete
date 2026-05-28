import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { getCurrentUserId } from "@/lib/current-user";
import { guardDevelopmentWrite } from "@/lib/dev-write-guard";
import { isValidServingQuantity } from "@/lib/nutrition";
import { normalizeBarcode } from "@/lib/open-food-facts";
import { createFoodLogEntry } from "@/lib/repositories/food-log";
import { getOrFetchProductForUserByBarcode } from "@/lib/repositories/products";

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

  const barcode = normalizeBarcode(readStringField(body, "barcode"));
  const servingQuantity = Number(readField(body, "servingQuantity"));
  const consumedAtInput = readStringField(body, "consumedAt");
  const consumedAt = consumedAtInput ? new Date(consumedAtInput) : undefined;

  if (!barcode || !isValidServingQuantity(servingQuantity)) {
    return NextResponse.json(
      { message: "A barcode and positive serving quantity are required." },
      { status: 400 },
    );
  }

  if (consumedAt && Number.isNaN(consumedAt.getTime())) {
    return NextResponse.json(
      { message: "consumedAt must be a valid ISO date when provided." },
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

    const productResult = await getOrFetchProductForUserByBarcode(userId, barcode);

    if (productResult.status === "not-found") {
      return NextResponse.json({ message: productResult.message }, { status: 404 });
    }

    if (productResult.status === "incomplete") {
      return NextResponse.json({ message: productResult.message }, { status: 422 });
    }

    if (productResult.status === "error") {
      return NextResponse.json({ message: productResult.message }, { status: 502 });
    }

    const entry = await createFoodLogEntry({
      product: productResult.product,
      servingQuantity,
      userId,
      consumedAt,
    });

    revalidatePath("/dashboard");
    revalidatePath("/scan");

    return NextResponse.json({
      entry,
      product: productResult.product,
      snapshot: entry.totalNutrition,
    });
  } catch {
    return NextResponse.json(
      { message: "Food log entry could not be created." },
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

function readStringField(body: unknown, key: string) {
  const value = readField(body, key);
  return typeof value === "string" ? value : "";
}
