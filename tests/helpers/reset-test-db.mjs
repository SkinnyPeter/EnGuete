import { PrismaClient } from "@prisma/client";
import { getSafeTestDatabaseUrl } from "./db-url-guard.mjs";

process.env.DATABASE_URL = getSafeTestDatabaseUrl();

const prisma = new PrismaClient();

try {
  await prisma.foodLogEntry.deleteMany();
  await prisma.userProductOverride.deleteMany();
  await prisma.dietGoal.deleteMany();
  await prisma.userProfile.deleteMany();
  await prisma.user.deleteMany();
  await prisma.product.deleteMany();
} finally {
  await prisma.$disconnect();
}
