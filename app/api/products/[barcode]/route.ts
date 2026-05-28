import { NextResponse } from "next/server";
import { getCurrentUserId } from "@/lib/current-user";
import { guardDevelopmentWrite } from "@/lib/dev-write-guard";
import { normalizeBarcode } from "@/lib/open-food-facts";
import { updateManualProductOverride } from "@/lib/repositories/products";
import { validateManualProductInput } from "@/lib/validation/product";

export const runtime = "nodejs";

type ProductRouteContext = {
  params: Promise<{
    barcode: string;
  }>;
};

export async function PATCH(request: Request, context: ProductRouteContext) {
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

  const { barcode: barcodeParam } = await context.params;
  const barcode = normalizeBarcode(barcodeParam);

  if (!barcode) {
    return NextResponse.json(
      { message: "A valid barcode is required." },
      { status: 400 },
    );
  }

  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ message: "Invalid JSON body." }, { status: 400 });
  }

  const validation = validateManualProductInput({
    ...(body && typeof body === "object" ? body : {}),
    barcode,
  });

  if (!validation.data) {
    return NextResponse.json(
      { errors: validation.errors, message: "Product input is invalid." },
      { status: 400 },
    );
  }

  try {
    const product = await updateManualProductOverride(userId, validation.data);

    if (!product) {
      return NextResponse.json(
        { message: "Product was not found." },
        { status: 404 },
      );
    }

    return NextResponse.json({ product });
  } catch {
    return NextResponse.json(
      { message: "Product could not be updated." },
      { status: 500 },
    );
  }
}
