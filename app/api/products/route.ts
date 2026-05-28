import { NextResponse } from "next/server";
import { getCurrentUserId } from "@/lib/current-user";
import { guardDevelopmentWrite } from "@/lib/dev-write-guard";
import { normalizeBarcode } from "@/lib/open-food-facts";
import {
  getOrFetchProductForUserByBarcode,
  upsertManualProductOverride,
} from "@/lib/repositories/products";
import { validateManualProductInput } from "@/lib/validation/product";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const guardResponse = guardDevelopmentWrite(request);

  if (guardResponse) {
    return guardResponse;
  }

  const userId = await getCurrentUserId();

  if (!userId) {
    return NextResponse.json(
      { message: "Authentication is required." },
      { status: 401 },
    );
  }

  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ message: "Invalid JSON body." }, { status: 400 });
  }

  if (isManualProductPayload(body)) {
    const validation = validateManualProductInput(body);

    if (!validation.data) {
      return NextResponse.json(
        { errors: validation.errors, message: "Product input is invalid." },
        { status: 400 },
      );
    }

    try {
      const product = await upsertManualProductOverride(userId, validation.data);
      return NextResponse.json({ product });
    } catch {
      return NextResponse.json(
        { message: "Product could not be saved." },
        { status: 500 },
      );
    }
  }

  const barcode = normalizeBarcode(readStringField(body, "barcode"));

  if (!barcode) {
    return NextResponse.json(
      { message: "A valid barcode is required." },
      { status: 400 },
    );
  }

  try {
    const productResult = await getOrFetchProductForUserByBarcode(userId, barcode);

    if (productResult.status === "not-found") {
      return NextResponse.json({ message: productResult.message }, { status: 404 });
    }

    if (productResult.status === "incomplete") {
      return NextResponse.json(
        {
          message: productResult.message,
          missingFields: productResult.missingFields,
          partialProduct: productResult.partialProduct,
        },
        { status: 422 },
      );
    }

    if (productResult.status === "error") {
      return NextResponse.json({ message: productResult.message }, { status: 502 });
    }

    return NextResponse.json({ product: productResult.product });
  } catch {
    return NextResponse.json(
      { message: "Product could not be saved." },
      { status: 500 },
    );
  }
}

function readStringField(body: unknown, key: string) {
  if (!body || typeof body !== "object") {
    return "";
  }

  const value = (body as Record<string, unknown>)[key];
  return typeof value === "string" ? value : "";
}

function isManualProductPayload(body: unknown) {
  if (!body || typeof body !== "object") {
    return false;
  }

  const values = body as Record<string, unknown>;

  return (
    "name" in values ||
    "caloriesKcal" in values ||
    "proteinG" in values ||
    "carbsG" in values ||
    "fatG" in values
  );
}
