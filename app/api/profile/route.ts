import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { getCurrentUserId } from "@/lib/current-user";
import { guardDevelopmentWrite } from "@/lib/dev-write-guard";
import { upsertUserProfile } from "@/lib/repositories/profile";
import { validateProfileInput } from "@/lib/validation/profile";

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

  const validation = validateProfileInput(body);

  if (!validation.data) {
    return NextResponse.json(
      { errors: validation.errors, message: "Profile input is invalid." },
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

    const profile = await upsertUserProfile(userId, validation.data);

    revalidatePath("/settings");

    return NextResponse.json({ profile });
  } catch {
    return NextResponse.json(
      { message: "Profile could not be saved." },
      { status: 500 },
    );
  }
}
