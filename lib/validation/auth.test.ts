import { describe, expect, it } from "vitest";
import { validateAuthCredentials } from "@/lib/validation/auth";

describe("auth validation", () => {
  it("accepts valid credentials and normalizes email", () => {
    const result = validateAuthCredentials({
      email: " USER@example.COM ",
      name: "Test User",
      password: "long-password",
    });

    expect(result.errors).toEqual({});
    expect(result.data).toMatchObject({
      email: "user@example.com",
      name: "Test User",
    });
  });

  it("rejects invalid email and short password", () => {
    const result = validateAuthCredentials({
      email: "not-an-email",
      password: "short",
    });

    expect(result.data).toBeNull();
    expect(result.errors).toMatchObject({
      email: "Enter a valid email address.",
      password: "Password must be at least 8 characters.",
    });
  });
});
