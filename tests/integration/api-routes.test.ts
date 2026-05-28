import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { ProductLookupResult } from "@/lib/open-food-facts";
import { prisma } from "@/lib/db";
import { createStoredProduct, createTestUser, domainProduct, manualProductInput } from "@/tests/helpers/factories";
import {
  disconnectTestDatabase,
  resetTestDatabase,
} from "@/tests/helpers/test-db";

const currentUserIdMock = vi.hoisted(() => vi.fn<() => Promise<string | null>>());
const fetchProductByBarcodeMock = vi.hoisted(
  () => vi.fn<(barcode: string) => Promise<ProductLookupResult>>(),
);

vi.mock("next/cache", () => ({
  revalidatePath: vi.fn(),
}));

vi.mock("@/lib/current-user", () => ({
  getCurrentUserId: currentUserIdMock,
}));

vi.mock("@/lib/open-food-facts", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/open-food-facts")>();

  return {
    ...actual,
    fetchProductByBarcode: fetchProductByBarcodeMock,
  };
});

import { POST as postFoodLog } from "@/app/api/food-log/route";
import {
  DELETE as deleteFoodLogApi,
  PATCH as patchFoodLog,
} from "@/app/api/food-log/[id]/route";
import { PUT as putGoals } from "@/app/api/goals/route";
import { PUT as putProfile } from "@/app/api/profile/route";
import { POST as postProduct } from "@/app/api/products/route";
import { PATCH as patchProduct } from "@/app/api/products/[barcode]/route";

beforeEach(async () => {
  await resetTestDatabase();
  currentUserIdMock.mockReset();
  fetchProductByBarcodeMock.mockReset();
});

afterAll(async () => {
  await disconnectTestDatabase();
});

describe("food log API integration", () => {
  it("rejects unauthenticated food log writes before product lookup or upsert", async () => {
    currentUserIdMock.mockResolvedValue(null);

    const response = await postFoodLog(jsonRequest("/api/food-log", {
      barcode: "7610000000103",
      servingQuantity: 1,
    }));

    expect(response.status).toBe(401);
    expect(fetchProductByBarcodeMock).not.toHaveBeenCalled();
    await expect(
      prisma.product.findUnique({ where: { barcode: "7610000000103" } }),
    ).resolves.toBeNull();
  });

  it("returns 400 for invalid JSON and invalid serving quantities", async () => {
    currentUserIdMock.mockResolvedValue("user-id");

    const invalidJsonResponse = await postFoodLog(
      new Request("http://localhost/api/food-log", {
        body: "{",
        headers: { "content-type": "application/json" },
        method: "POST",
      }),
    );
    const invalidQuantityResponse = await postFoodLog(jsonRequest("/api/food-log", {
      barcode: "7610000000110",
      servingQuantity: 0,
    }));

    expect(invalidJsonResponse.status).toBe(400);
    expect(invalidQuantityResponse.status).toBe(400);
  });

  it("uses the authenticated user and stored product nutrition, ignoring client-submitted nutrition", async () => {
    const userA = await createTestUser();
    const userB = await createTestUser();
    const product = await createStoredProduct({
      barcode: "7610000000127",
      caloriesKcal: 110,
      carbsG: 21,
      fatG: 3,
      proteinG: 9,
    });
    currentUserIdMock.mockResolvedValue(userA.id);

    const response = await postFoodLog(jsonRequest("/api/food-log", {
      barcode: product.barcode,
      caloriesKcal: 9999,
      proteinG: 9999,
      servingQuantity: 2,
      userId: userB.id,
    }));
    const body = await response.json();
    const storedEntry = await prisma.foodLogEntry.findUniqueOrThrow({
      where: { id: body.entry.id },
    });

    expect(response.status).toBe(200);
    expect(storedEntry.userId).toBe(userA.id);
    expect(storedEntry.caloriesKcal).toBe(220);
    expect(storedEntry.proteinG).toBe(18);
  });

  it("uses mocked product lookup for unknown barcodes and handles not found responses", async () => {
    const user = await createTestUser();
    currentUserIdMock.mockResolvedValue(user.id);
    fetchProductByBarcodeMock.mockResolvedValueOnce({
      barcode: "7610000000134",
      message: "Product not found in Open Food Facts.",
      status: "not-found",
    });

    const notFoundResponse = await postFoodLog(jsonRequest("/api/food-log", {
      barcode: "7610000000134",
      servingQuantity: 1,
    }));

    fetchProductByBarcodeMock.mockResolvedValueOnce({
      barcode: "7610000000141",
      product: domainProduct({ productCode: "7610000000141" }),
      status: "found",
    });

    const foundResponse = await postFoodLog(jsonRequest("/api/food-log", {
      barcode: "7610000000141",
      servingQuantity: 1,
    }));

    expect(notFoundResponse.status).toBe(404);
    expect(foundResponse.status).toBe(200);
    await expect(
      prisma.product.findUnique({ where: { barcode: "7610000000141" } }),
    ).resolves.not.toBeNull();
  });

  it("prevents users from editing or deleting another user's log through the API", async () => {
    const userA = await createTestUser();
    const userB = await createTestUser();
    const product = await createStoredProduct({ barcode: "7610000000158" });
    const entry = await prisma.foodLogEntry.create({
      data: {
        caloriesKcal: 100,
        carbsG: 10,
        fatG: 2,
        productId: product.id,
        proteinG: 5,
        servingQuantity: 1,
        userId: userA.id,
      },
    });
    const context = routeContext(entry.id);
    currentUserIdMock.mockResolvedValue(userB.id);

    const patchResponse = await patchFoodLog(jsonRequest(`/api/food-log/${entry.id}`, {
      servingQuantity: 2,
    }, "PATCH"), context);
    const deleteResponse = await deleteFoodLogApi(
      new Request(`http://localhost/api/food-log/${entry.id}`, { method: "DELETE" }),
      context,
    );

    expect(patchResponse.status).toBe(404);
    expect(deleteResponse.status).toBe(404);
    await expect(prisma.foodLogEntry.findUnique({ where: { id: entry.id } })).resolves.not.toBeNull();
  });

  it("updates and deletes an owned log without deleting the product", async () => {
    const user = await createTestUser();
    const product = await createStoredProduct({
      caloriesKcal: 80,
      proteinG: 4,
    });
    const entry = await prisma.foodLogEntry.create({
      data: {
        caloriesKcal: 80,
        carbsG: 10,
        fatG: 2,
        productId: product.id,
        proteinG: 4,
        servingQuantity: 1,
        userId: user.id,
      },
    });
    currentUserIdMock.mockResolvedValue(user.id);

    const patchResponse = await patchFoodLog(jsonRequest(`/api/food-log/${entry.id}`, {
      servingQuantity: 3,
    }, "PATCH"), routeContext(entry.id));
    const patchedBody = await patchResponse.json();
    const deleteResponse = await deleteFoodLogApi(
      new Request(`http://localhost/api/food-log/${entry.id}`, { method: "DELETE" }),
      routeContext(entry.id),
    );

    expect(patchResponse.status).toBe(200);
    expect(patchedBody.entry.totalNutrition.calories).toBe(240);
    expect(deleteResponse.status).toBe(200);
    await expect(prisma.foodLogEntry.findUnique({ where: { id: entry.id } })).resolves.toBeNull();
    await expect(prisma.product.findUnique({ where: { id: product.id } })).resolves.not.toBeNull();
  });
});

describe("product, profile, and goal API integration", () => {
  it("creates user-specific manual product overrides through the authenticated product API", async () => {
    const user = await createTestUser();
    currentUserIdMock.mockResolvedValue(user.id);

    const response = await postProduct(jsonRequest("/api/products", manualProductInput({
      barcode: "7610000000165",
      name: "API manual product",
    })));
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.product.name).toBe("API manual product");
    await expect(prisma.userProductOverride.findUnique({
      where: {
        userId_barcode: {
          barcode: "7610000000165",
          userId: user.id,
        },
      },
    })).resolves.toMatchObject({
      name: "API manual product",
    });
  });

  it("returns 404 when editing a missing product", async () => {
    const user = await createTestUser();
    currentUserIdMock.mockResolvedValue(user.id);

    const response = await patchProduct(
      jsonRequest("/api/products/7610000000172", manualProductInput({
        barcode: "7610000000172",
      }), "PATCH"),
      { params: Promise.resolve({ barcode: "7610000000172" }) },
    );

    expect(response.status).toBe(404);
  });

  it("updates the authenticated user's profile", async () => {
    const user = await createTestUser();
    currentUserIdMock.mockResolvedValue(user.id);

    const response = await putProfile(jsonRequest("/api/profile", {
      activityLevel: "moderate",
      age: 34,
      heightCm: 176,
      sex: "not-specified",
      weightKg: 74,
      userId: "ignored-client-user",
    }, "PUT"));
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.profile.age).toBe(34);
    await expect(prisma.userProfile.findUnique({ where: { userId: user.id } })).resolves.toMatchObject({
      age: 34,
    });
  });

  it("updates the authenticated user's diet goal", async () => {
    const user = await createTestUser();
    currentUserIdMock.mockResolvedValue(user.id);

    const response = await putGoals(jsonRequest("/api/goals", {
      targets: {
        calories: 2300,
        carbohydrates: 260,
        fat: 75,
        protein: 150,
      },
      type: "custom",
      userId: "ignored-client-user",
    }, "PUT"));
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.goal.targets.calories).toBe(2300);
    await expect(prisma.dietGoal.findUnique({
      where: {
        userId_type: {
          type: "CUSTOM",
          userId: user.id,
        },
      },
    })).resolves.toMatchObject({
      caloriesKcal: 2300,
    });
  });
});

function jsonRequest(path: string, body: unknown, method = "POST") {
  return new Request(`http://localhost${path}`, {
    body: JSON.stringify(body),
    headers: { "content-type": "application/json" },
    method,
  });
}

function routeContext(id: string) {
  return {
    params: Promise.resolve({ id }),
  };
}
