import NextAuth from "next-auth";
import { authOptions } from "@/lib/auth";
import { rateLimitRequest } from "@/lib/rate-limit";

export const runtime = "nodejs";

const handler = NextAuth(authOptions);

export { handler as GET };

export function POST(request: Request, context: unknown) {
  const rateLimitResponse = rateLimitRequest(request, {
    keyPrefix: "auth:credentials",
    limit: 10,
    windowMs: 15 * 60 * 1000,
  });

  if (rateLimitResponse) {
    return rateLimitResponse;
  }

  return handler(request, context);
}
