import { prisma } from "@/lib/db";

export function assertTestDatabaseUrl() {
  const databaseUrl = process.env.DATABASE_URL;

  if (!databaseUrl) {
    throw new Error("DATABASE_URL must be set for integration tests.");
  }

  const url = new URL(databaseUrl);
  const host = url.hostname.toLowerCase();
  const databaseName = url.pathname.replace(/^\//, "");

  if (!["localhost", "127.0.0.1", "::1"].includes(host)) {
    throw new Error("Integration tests only run against a local PostgreSQL host.");
  }

  if (!databaseName.endsWith("_test")) {
    throw new Error("Integration test database name must end with _test.");
  }
}

export async function resetTestDatabase() {
  assertTestDatabaseUrl();

  await prisma.foodLogEntry.deleteMany();
  await prisma.userProductOverride.deleteMany();
  await prisma.dietGoal.deleteMany();
  await prisma.userProfile.deleteMany();
  await prisma.user.deleteMany();
  await prisma.product.deleteMany();
}

export async function disconnectTestDatabase() {
  await prisma.$disconnect();
}
