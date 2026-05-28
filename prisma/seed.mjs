import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const DEVELOPMENT_USER_ID = "development-user";

const goals = [
  {
    type: "MAINTENANCE",
    caloriesKcal: 2200,
    proteinG: 140,
    carbsG: 250,
    fatG: 70,
  },
  {
    type: "WEIGHT_LOSS",
    caloriesKcal: 1800,
    proteinG: 150,
    carbsG: 180,
    fatG: 55,
  },
  {
    type: "WEIGHT_GAIN",
    caloriesKcal: 2700,
    proteinG: 160,
    carbsG: 340,
    fatG: 85,
  },
  {
    type: "CUSTOM",
    caloriesKcal: 2400,
    proteinG: 155,
    carbsG: 280,
    fatG: 75,
  },
];

const products = [
  {
    id: "product-skyr",
    barcode: "7612345678901",
    barcodeFormat: "EAN",
    name: "Vanilla Skyr",
    brand: "Nord Dairy",
    servingSize: "1 cup",
    servingGrams: 150,
    nutritionBasis: "per-serving",
    caloriesKcal: 120,
    proteinG: 17,
    carbsG: 10,
    fatG: 0.5,
    source: "MANUAL",
  },
  {
    id: "product-oats",
    barcode: "0045678901234",
    barcodeFormat: "UPC",
    name: "Whole Grain Oats",
    brand: "Field Pantry",
    servingSize: "1 bowl",
    servingGrams: 60,
    nutritionBasis: "per-serving",
    caloriesKcal: 230,
    proteinG: 8,
    carbsG: 39,
    fatG: 5,
    source: "MANUAL",
  },
  {
    id: "product-wrap",
    barcode: "7610001112223",
    barcodeFormat: "EAN",
    name: "Grilled Chicken Wrap",
    brand: "Fresh Counter",
    servingSize: "1 wrap",
    servingGrams: 210,
    nutritionBasis: "per-serving",
    caloriesKcal: 430,
    proteinG: 28,
    carbsG: 42,
    fatG: 16,
    source: "MANUAL",
  },
  {
    id: "product-almonds",
    barcode: "0798765432105",
    barcodeFormat: "UPC",
    name: "Roasted Almonds",
    brand: "Good Kernel",
    servingSize: "1 handful",
    servingGrams: 30,
    nutritionBasis: "per-serving",
    caloriesKcal: 174,
    proteinG: 6,
    carbsG: 6,
    fatG: 15,
    source: "MANUAL",
  },
];

function daysAgo(days, hour, minute) {
  const date = new Date();
  date.setHours(hour, minute, 0, 0);
  date.setDate(date.getDate() - days);
  return date;
}

async function main() {
  await prisma.user.upsert({
    where: { id: DEVELOPMENT_USER_ID },
    update: {
      name: "Alex",
    },
    create: {
      id: DEVELOPMENT_USER_ID,
      name: "Alex",
    },
  });

  await prisma.userProfile.upsert({
    where: { userId: DEVELOPMENT_USER_ID },
    update: {
      age: 32,
      sex: "not-specified",
      heightCm: 176,
      weightKg: 74,
      activityLevel: "moderate",
      selectedGoalType: "MAINTENANCE",
    },
    create: {
      userId: DEVELOPMENT_USER_ID,
      age: 32,
      sex: "not-specified",
      heightCm: 176,
      weightKg: 74,
      activityLevel: "moderate",
      selectedGoalType: "MAINTENANCE",
    },
  });

  for (const goal of goals) {
    await prisma.dietGoal.upsert({
      where: {
        userId_type: {
          userId: DEVELOPMENT_USER_ID,
          type: goal.type,
        },
      },
      update: goal,
      create: {
        ...goal,
        userId: DEVELOPMENT_USER_ID,
      },
    });
  }

  for (const product of products) {
    const productUpdate = { ...product };
    delete productUpdate.id;

    await prisma.product.upsert({
      where: { barcode: product.barcode },
      update: productUpdate,
      create: product,
    });
  }

  const logs = [
    {
      id: "seed-log-1",
      productId: "product-skyr",
      consumedAt: daysAgo(0, 7, 42),
      servingQuantity: 1,
      caloriesKcal: 120,
      proteinG: 17,
      carbsG: 10,
      fatG: 0.5,
    },
    {
      id: "seed-log-2",
      productId: "product-oats",
      consumedAt: daysAgo(0, 8, 5),
      servingQuantity: 1,
      caloriesKcal: 230,
      proteinG: 8,
      carbsG: 39,
      fatG: 5,
    },
    {
      id: "seed-log-3",
      productId: "product-wrap",
      consumedAt: daysAgo(1, 12, 36),
      servingQuantity: 1,
      caloriesKcal: 430,
      proteinG: 28,
      carbsG: 42,
      fatG: 16,
    },
    {
      id: "seed-log-4",
      productId: "product-almonds",
      consumedAt: daysAgo(2, 15, 15),
      servingQuantity: 0.5,
      caloriesKcal: 87,
      proteinG: 3,
      carbsG: 3,
      fatG: 7.5,
    },
  ];

  for (const log of logs) {
    const logUpdate = { ...log };
    delete logUpdate.id;

    await prisma.foodLogEntry.upsert({
      where: { id: log.id },
      update: logUpdate,
      create: {
        ...log,
        userId: DEVELOPMENT_USER_ID,
      },
    });
  }
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
