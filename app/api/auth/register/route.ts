import { hash } from "bcryptjs";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { ensureUserDefaults } from "@/lib/current-user";
import { rateLimitRequest } from "@/lib/rate-limit";
import { validateAuthCredentials } from "@/lib/validation/auth";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const rateLimitResponse = rateLimitRequest(request, {
    keyPrefix: "auth:register",
    limit: 5,
    windowMs: 15 * 60 * 1000,
  });

  if (rateLimitResponse) {
    return rateLimitResponse;
  }

  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ message: "Invalid JSON body." }, { status: 400 });
  }

  const validation = validateAuthCredentials(body);

  if (!validation.data) {
    return NextResponse.json(
      { errors: validation.errors, message: "Sign up input is invalid." },
      { status: 400 },
    );
  }

  try {
    const existingUser = await prisma.user.findUnique({
      where: {
        email: validation.data.email,
      },
    });

    if (existingUser) {
      return NextResponse.json(
        { message: "If this request can be completed, you will be able to continue." },
        { status: 202 },
      );
    }

    const passwordHash = await hash(validation.data.password, 12);
    const user = await prisma.user.create({
      data: {
        email: validation.data.email,
        name: validation.data.name,
        passwordHash,
      },
    });

    await ensureUserDefaults(user.id);

    return NextResponse.json(
      {
        user: {
          email: user.email,
          id: user.id,
          name: user.name,
        },
      },
      { status: 201 },
    );
  } catch {
    return NextResponse.json(
      { message: "Account could not be created." },
      { status: 500 },
    );
  }
}
