import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();
const allowedLocalHosts = new Set(["localhost", "127.0.0.1", "::1"]);
const expectedDatabaseName = "nutrition_app";

function assertDevelopmentDatabase() {
  if (process.env.NODE_ENV === "production") {
    throw new Error("Refusing to clear data while NODE_ENV=production.");
  }

  const databaseUrl = process.env.DATABASE_URL;

  if (!databaseUrl) {
    throw new Error("DATABASE_URL is required.");
  }

  let parsedUrl;

  try {
    parsedUrl = new URL(databaseUrl);
  } catch {
    throw new Error("DATABASE_URL must be a valid PostgreSQL URL.");
  }

  const databaseName = parsedUrl.pathname.replace(/^\//, "");

  if (!allowedLocalHosts.has(parsedUrl.hostname)) {
    throw new Error(
      `Refusing to clear data for non-local database host "${parsedUrl.hostname}".`,
    );
  }

  if (databaseName !== expectedDatabaseName) {
    throw new Error(
      `Refusing to clear database "${databaseName}". Expected "${expectedDatabaseName}".`,
    );
  }
}

async function main() {
  assertDevelopmentDatabase();

  const deletedFoodLogs = await prisma.foodLogEntry.deleteMany();
  const deletedOverrides = await prisma.userProductOverride.deleteMany();
  const deletedProducts = await prisma.product.deleteMany();

  console.log(
    `Cleared ${deletedFoodLogs.count} food log entries, ${deletedOverrides.count} product overrides, and ${deletedProducts.count} products from local development data.`,
  );
}

main()
  .catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
