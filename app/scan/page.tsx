import { ProductCodeLookup } from "@/components/products/product-code-lookup";
import { requireCurrentUserId } from "@/lib/current-user";

export default async function ScanPage() {
  await requireCurrentUserId();

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
      <div>
        <p className="text-sm font-medium text-primary">Scan</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-normal">
          Scan a food barcode
        </h1>
        <p className="mt-2 max-w-2xl text-muted-foreground">
          Use the camera to detect EAN and UPC barcodes, then fetch nutrition facts
          from Open Food Facts. Manual entry stays available as a fallback.
        </p>
      </div>
      <ProductCodeLookup />
    </div>
  );
}
