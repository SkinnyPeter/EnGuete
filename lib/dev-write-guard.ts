import { NextResponse } from "next/server";

const localHostnames = new Set(["localhost", "127.0.0.1", "::1"]);

export function guardDevelopmentWrite(request: Request) {
  if (process.env.ENABLE_DEVELOPMENT_USER_FALLBACK !== "true") {
    return null;
  }

  if (process.env.ENABLE_PUBLIC_DEV_WRITES === "true") {
    return null;
  }

  const origin = request.headers.get("origin");

  if (!origin) {
    return null;
  }

  let originUrl: URL;

  try {
    originUrl = new URL(origin);
  } catch {
    return NextResponse.json(
      { message: "Write blocked because the request origin is invalid." },
      { status: 403 },
    );
  }

  if (localHostnames.has(originUrl.hostname)) {
    return null;
  }

  return NextResponse.json(
    {
      message:
        "Public development writes are disabled while the development-user fallback is enabled. Set ENABLE_PUBLIC_DEV_WRITES=true locally only when you trust the tunnel URL.",
    },
    { status: 403 },
  );
}
