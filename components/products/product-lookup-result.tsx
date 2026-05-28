"use client";

import { AlertTriangle, CheckCircle2, Loader2, RotateCcw, WifiOff } from "lucide-react";
import Image from "next/image";
import type { ReactNode } from "react";
import type { Product } from "@/lib/types";
import type { ProductLookupResult as LookupResult } from "@/lib/open-food-facts";
import { ProductDetailCard } from "@/components/products/product-detail-card";
import { ProductForm } from "@/components/products/product-form";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

interface ProductLookupResultProps {
  barcode?: string;
  isAdding?: boolean;
  isLoading: boolean;
  result: LookupResult | null;
  onAddToLog: (product: Product, servingQuantity: number) => void;
  onProductSaved: (product: Product) => void;
  onRetry: () => void;
}

export function ProductLookupResult({
  barcode,
  isAdding = false,
  isLoading,
  result,
  onAddToLog,
  onProductSaved,
  onRetry,
}: ProductLookupResultProps) {
  if (isLoading) {
    return (
      <StatusCard
        description={barcode ? `Looking up ${barcode} in Open Food Facts.` : "Looking up product."}
        icon={<Loader2 aria-hidden="true" className="h-5 w-5 animate-spin text-primary" />}
        title="Fetching product"
      />
    );
  }

  if (!result) {
    return (
      <StatusCard
        description="Scan a food barcode or enter one manually to fetch nutrition facts."
        icon={<AlertTriangle aria-hidden="true" className="h-5 w-5 text-warning" />}
        title="No product selected"
      />
    );
  }

  if (result.status === "found") {
    return (
      <div className="space-y-3">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Badge>
            <CheckCircle2 aria-hidden="true" className="mr-1 h-3 w-3" />
            Product found
          </Badge>
          Open Food Facts result for {result.barcode}
        </div>
        <ProductDetailCard
          isAdding={isAdding}
          onAddToLog={onAddToLog}
          onProductSaved={onProductSaved}
          product={result.product}
        />
      </div>
    );
  }

  if (result.status === "incomplete") {
    return (
      <Card>
        <CardHeader>
          <div className="flex items-start gap-3">
            <AlertTriangle aria-hidden="true" className="mt-1 h-5 w-5 text-warning" />
            <div>
              <CardTitle>Nutrition facts incomplete</CardTitle>
              <CardDescription>{result.message}</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <ProductSnapshot
            brand={result.partialProduct.brand}
            imageUrl={result.partialProduct.imageUrl}
            name={result.partialProduct.name}
            servingLabel={result.partialProduct.servingLabel}
          />
          <div className="rounded-md border border-dashed p-3 text-sm text-muted-foreground">
            Missing: {result.missingFields.join(", ")}.
          </div>
          <ProductForm
            barcode={result.barcode}
            imageUrl={result.partialProduct.imageUrl}
            mode="create"
            onSaved={onProductSaved}
            partialProduct={{
              brand: result.partialProduct.brand,
              name: result.partialProduct.name,
              nutrition: result.partialProduct.nutrition,
              servingLabel: result.partialProduct.servingLabel,
            }}
          />
          <Button onClick={onRetry} type="button" variant="outline">
            <RotateCcw aria-hidden="true" className="h-4 w-4" />
            Try another barcode
          </Button>
        </CardContent>
      </Card>
    );
  }

  if (result.status === "not-found") {
    return (
      <Card>
        <CardHeader>
          <div className="flex items-start gap-3">
            <AlertTriangle aria-hidden="true" className="mt-1 h-5 w-5 text-warning" />
            <div>
              <CardTitle>Product not found</CardTitle>
              <CardDescription>
                Add product details manually before logging this barcode.
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <ProductForm
            barcode={result.barcode}
            mode="create"
            onSaved={onProductSaved}
          />
          <Button onClick={onRetry} type="button" variant="outline">
            <RotateCcw aria-hidden="true" className="h-4 w-4" />
            Try another barcode
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <StatusCard
      action={
        <Button onClick={onRetry} type="button" variant="outline">
          <RotateCcw aria-hidden="true" className="h-4 w-4" />
          Try again
        </Button>
      }
      description={result.message}
      icon={
        result.status === "error" ? (
          <WifiOff aria-hidden="true" className="h-5 w-5 text-warning" />
        ) : (
          <AlertTriangle aria-hidden="true" className="h-5 w-5 text-warning" />
        )
      }
      title={result.status === "error" ? "Lookup failed" : "Product not found"}
    />
  );
}

function StatusCard({
  action,
  description,
  icon,
  title,
}: {
  action?: ReactNode;
  description: string;
  icon: ReactNode;
  title: string;
}) {
  return (
    <Card>
      <CardHeader>
        <div className="flex items-start gap-3">
          {icon}
          <div>
            <CardTitle>{title}</CardTitle>
            <CardDescription>{description}</CardDescription>
          </div>
        </div>
      </CardHeader>
      {action ? <CardContent>{action}</CardContent> : null}
    </Card>
  );
}

function ProductSnapshot({
  brand,
  imageUrl,
  name,
  servingLabel,
}: {
  brand: string;
  imageUrl?: string;
  name: string;
  servingLabel?: string;
}) {
  return (
    <div className="flex gap-4 rounded-md border bg-background p-3">
      {imageUrl ? (
        <Image
          alt={`${name} package`}
          className="h-20 w-20 rounded-md border bg-card object-contain"
          height={80}
          src={imageUrl}
          unoptimized
          width={80}
        />
      ) : null}
      <div>
        <p className="font-medium">{name}</p>
        <p className="text-sm text-muted-foreground">{brand}</p>
        {servingLabel ? (
          <p className="mt-2 text-sm text-muted-foreground">
            Serving size: {servingLabel}
          </p>
        ) : null}
      </div>
    </div>
  );
}
