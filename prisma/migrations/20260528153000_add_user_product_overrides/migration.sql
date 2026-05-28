CREATE TABLE "UserProductOverride" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "productId" TEXT,
    "barcode" TEXT NOT NULL,
    "barcodeFormat" TEXT,
    "name" TEXT NOT NULL,
    "brand" TEXT,
    "imageUrl" TEXT,
    "servingSize" TEXT,
    "servingGrams" DOUBLE PRECISION,
    "nutritionBasis" TEXT,
    "caloriesKcal" DOUBLE PRECISION NOT NULL,
    "proteinG" DOUBLE PRECISION NOT NULL,
    "carbsG" DOUBLE PRECISION NOT NULL,
    "fatG" DOUBLE PRECISION NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "UserProductOverride_pkey" PRIMARY KEY ("id")
);

ALTER TABLE "FoodLogEntry" ADD COLUMN "productName" TEXT;
ALTER TABLE "FoodLogEntry" ADD COLUMN "productBrand" TEXT;
ALTER TABLE "FoodLogEntry" ADD COLUMN "productImageUrl" TEXT;
ALTER TABLE "FoodLogEntry" ADD COLUMN "servingSize" TEXT;

CREATE UNIQUE INDEX "UserProductOverride_userId_barcode_key" ON "UserProductOverride"("userId", "barcode");
CREATE INDEX "UserProductOverride_barcode_idx" ON "UserProductOverride"("barcode");
CREATE INDEX "UserProductOverride_productId_idx" ON "UserProductOverride"("productId");

ALTER TABLE "UserProductOverride" ADD CONSTRAINT "UserProductOverride_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "UserProductOverride" ADD CONSTRAINT "UserProductOverride_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE SET NULL ON UPDATE CASCADE;
