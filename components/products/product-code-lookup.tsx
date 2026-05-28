"use client";

import { AlertCircle, CheckCircle2 } from "lucide-react";
import { useState } from "react";
import { BarcodeScanner } from "@/components/products/barcode-scanner";
import { ManualBarcodeForm } from "@/components/products/manual-barcode-form";
import { ProductLookupResult } from "@/components/products/product-lookup-result";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { normalizeBarcode, type ProductLookupResult as LookupResult } from "@/lib/open-food-facts";
import type { NutritionFacts, Product } from "@/lib/types";

export function ProductCodeLookup() {
  const [activeBarcode, setActiveBarcode] = useState("");
  const [lookupResult, setLookupResult] = useState<LookupResult | null>(null);
  const [isLookingUp, setIsLookingUp] = useState(false);
  const [isAdding, setIsAdding] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function lookupBarcode(barcodeInput: string) {
    const barcode = normalizeBarcode(barcodeInput);

    if (!barcode) {
      setErrorMessage("Enter a barcode before looking up a product.");
      return;
    }

    setActiveBarcode(barcode);
    setIsLookingUp(true);
    setLookupResult(null);
    setStatusMessage(null);
    setErrorMessage(null);

    let response: Response;

    try {
      response = await fetch("/api/products", {
        body: JSON.stringify({ barcode }),
        headers: {
          "Content-Type": "application/json",
        },
        method: "POST",
      });
    } catch {
      setLookupResult({
        barcode,
        message: "Product lookup could not be started.",
        status: "error",
      });
      setIsLookingUp(false);
      return;
    }

    const body = await readJsonBody(response);
    setLookupResult(mapLookupResponse(response, body, barcode));
    setIsLookingUp(false);
  }

  async function addProductToLog(product: Product, servingQuantity: number) {
    setIsAdding(true);
    setStatusMessage(null);
    setErrorMessage(null);

    let response: Response;

    try {
      response = await fetch("/api/food-log", {
        body: JSON.stringify({
          barcode: product.productCode,
          servingQuantity,
        }),
        headers: {
          "Content-Type": "application/json",
        },
        method: "POST",
      });
    } catch {
      setErrorMessage("Food log entry could not be created.");
      setIsAdding(false);
      return;
    }

    if (!response.ok) {
      const body = await readJsonBody(response);
      setErrorMessage(readMessage(body, "Food log entry could not be created."));
      setIsAdding(false);
      return;
    }

    setStatusMessage("Added to today's log.");
    setIsAdding(false);
  }

  function handleProductSaved(product: Product) {
    const barcode = product.productCode;

    setActiveBarcode(barcode);
    setLookupResult({
      barcode,
      product,
      status: "found",
    });
    setStatusMessage("Product saved. You can now add it to your log.");
    setErrorMessage(null);
  }

  function resetLookup() {
    setActiveBarcode("");
    setLookupResult(null);
    setStatusMessage(null);
    setErrorMessage(null);
  }

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1.1fr)_minmax(320px,0.9fr)]">
      <div className="space-y-5">
        <BarcodeScanner
          detectedBarcode={activeBarcode || undefined}
          onDetected={(barcode) => void lookupBarcode(barcode)}
        />

        <Card>
          <CardHeader>
            <CardTitle>Manual product code</CardTitle>
            <CardDescription>
              Enter the barcode if scanning is unavailable or the package is hard to focus.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ManualBarcodeForm
              disabled={isLookingUp}
              initialValue={activeBarcode}
              onSubmit={(barcode) => void lookupBarcode(barcode)}
            />
          </CardContent>
        </Card>
      </div>

      <div className="space-y-4">
        {statusMessage ? (
          <StatusMessage tone="success" message={statusMessage} />
        ) : null}
        {errorMessage ? <StatusMessage tone="warning" message={errorMessage} /> : null}

        <ProductLookupResult
          barcode={activeBarcode}
          isAdding={isAdding}
          isLoading={isLookingUp}
          onAddToLog={(product, servingQuantity) =>
            void addProductToLog(product, servingQuantity)
          }
          onProductSaved={handleProductSaved}
          onRetry={resetLookup}
          result={lookupResult}
        />
      </div>
    </div>
  );
}

function StatusMessage({
  message,
  tone,
}: {
  message: string;
  tone: "success" | "warning";
}) {
  const Icon = tone === "success" ? CheckCircle2 : AlertCircle;

  return (
    <div className="flex items-start gap-2 rounded-md border bg-card p-3 text-sm">
      <Icon
        aria-hidden="true"
        className={tone === "success" ? "mt-0.5 h-4 w-4 text-success" : "mt-0.5 h-4 w-4 text-warning"}
      />
      <p>{message}</p>
    </div>
  );
}

async function readJsonBody(response: Response) {
  try {
    return (await response.json()) as Record<string, unknown>;
  } catch {
    return {};
  }
}

function mapLookupResponse(
  response: Response,
  body: Record<string, unknown>,
  barcode: string,
): LookupResult {
  if (response.ok && isProduct(body.product)) {
    return {
      barcode,
      product: body.product,
      status: "found",
    };
  }

  if (response.status === 404) {
    return {
      barcode,
      message: readMessage(body, "Product not found in Open Food Facts."),
      status: "not-found",
    };
  }

  if (response.status === 422) {
    return {
      barcode,
      message: readMessage(body, "Product found, but required nutrition facts are incomplete."),
      missingFields: readMissingFields(body.missingFields),
      partialProduct: readPartialProduct(body.partialProduct),
      status: "incomplete",
    };
  }

  return {
    barcode,
    message: readMessage(body, "Product lookup failed."),
    status: "error",
  };
}

function readMessage(body: Record<string, unknown>, fallback: string) {
  return typeof body.message === "string" ? body.message : fallback;
}

function readMissingFields(value: unknown): Array<keyof NutritionFacts> {
  const allowedFields = new Set(["calories", "protein", "carbohydrates", "fat"]);

  return Array.isArray(value)
    ? value.filter(
        (field): field is keyof NutritionFacts =>
          typeof field === "string" && allowedFields.has(field),
      )
    : [];
}

function readPartialProduct(value: unknown): LookupResult & {
  status: "incomplete";
} extends { partialProduct: infer PartialProduct }
  ? PartialProduct
  : never {
  const values = value && typeof value === "object" ? value as Record<string, unknown> : {};
  const nutrition =
    values.nutrition && typeof values.nutrition === "object"
      ? values.nutrition as Partial<NutritionFacts>
      : {};

  return {
    brand: typeof values.brand === "string" ? values.brand : "Unknown brand",
    imageUrl: typeof values.imageUrl === "string" ? values.imageUrl : undefined,
    name: typeof values.name === "string" ? values.name : "Unnamed product",
    nutrition,
    servingLabel: typeof values.servingLabel === "string" ? values.servingLabel : undefined,
  };
}

function isProduct(value: unknown): value is Product {
  return (
    Boolean(value) &&
    typeof value === "object" &&
    typeof (value as Product).id === "string" &&
    typeof (value as Product).name === "string" &&
    typeof (value as Product).productCode === "string"
  );
}
