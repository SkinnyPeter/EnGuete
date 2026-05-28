-- Preserve historical food logs when a product row is referenced.
ALTER TABLE "FoodLogEntry" DROP CONSTRAINT "FoodLogEntry_productId_fkey";

ALTER TABLE "FoodLogEntry"
ADD CONSTRAINT "FoodLogEntry_productId_fkey"
FOREIGN KEY ("productId") REFERENCES "Product"("id")
ON DELETE RESTRICT ON UPDATE CASCADE;
