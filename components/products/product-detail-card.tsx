"use client";

import { Pencil, Plus } from "lucide-react";
import Image from "next/image";
import { useMemo, useState } from "react";
import type { Product } from "@/lib/types";
import { calculateProductNutrition } from "@/lib/nutrition";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ProductForm } from "@/components/products/product-form";

interface ProductDetailCardProps {
  isAdding?: boolean;
  product: Product;
  onAddToLog?: (product: Product, servingQuantity: number) => void;
  onProductSaved?: (product: Product) => void;
}

export function ProductDetailCard({
  isAdding = false,
  product,
  onAddToLog,
  onProductSaved,
}: ProductDetailCardProps) {
  const [servingQuantity, setServingQuantity] = useState(1);
  const [isEditing, setIsEditing] = useState(false);

  const totalNutrition = useMemo(
    () => calculateProductNutrition(product, servingQuantity),
    [product, servingQuantity],
  );

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex min-w-0 gap-4">
            {product.imageUrl ? (
              <Image
                alt={`${product.name} package`}
                className="h-20 w-20 rounded-md border bg-background object-contain"
                height={80}
                src={product.imageUrl}
                unoptimized
                width={80}
              />
            ) : null}
            <div>
              <CardTitle>{product.name}</CardTitle>
              <CardDescription>{product.brand}</CardDescription>
            </div>
          </div>
          <div>
            <Badge>{product.productCodeFormat}</Badge>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-5">
        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <NutritionValue label="Calories" unit="kcal" value={totalNutrition.calories} />
          <NutritionValue label="Protein" unit="g" value={totalNutrition.protein} />
          <NutritionValue label="Carbs" unit="g" value={totalNutrition.carbohydrates} />
          <NutritionValue label="Fat" unit="g" value={totalNutrition.fat} />
        </dl>

        <div className="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
          <div className="space-y-2">
            <Label htmlFor={`servings-${product.id}`}>Serving quantity</Label>
            <Input
              id={`servings-${product.id}`}
              min="0.25"
              onChange={(event) => {
                const nextValue = Number(event.target.value);
                setServingQuantity(Number.isFinite(nextValue) ? nextValue : 1);
              }}
              step="0.25"
              type="number"
              value={servingQuantity}
            />
            <p className="text-sm text-muted-foreground">
              Based on {product.serving.label} ({product.serving.grams}g). Nutrition source: {product.nutritionBasis}.
            </p>
          </div>
          <Button
            disabled={isAdding}
            onClick={() => onAddToLog?.(product, servingQuantity)}
            type="button"
          >
            <Plus aria-hidden="true" className="h-4 w-4" />
            {isAdding ? "Adding" : "Add to log"}
          </Button>
        </div>
      </CardContent>
      {isEditing ? (
        <CardContent className="border-t pt-5">
          <ProductForm
            barcode={product.productCode}
            mode="edit"
            onCancel={() => setIsEditing(false)}
            onSaved={(savedProduct) => {
              onProductSaved?.(savedProduct);
              setIsEditing(false);
            }}
            product={product}
          />
        </CardContent>
      ) : (
        <CardContent className="border-t pt-4">
          <Button
            onClick={() => setIsEditing(true)}
            type="button"
            variant="outline"
          >
            <Pencil aria-hidden="true" className="h-4 w-4" />
            Edit product
          </Button>
        </CardContent>
      )}
    </Card>
  );
}

function NutritionValue({
  label,
  unit,
  value,
}: {
  label: string;
  unit: string;
  value: number;
}) {
  return (
    <div className="rounded-md border bg-background p-3">
      <dt className="text-xs font-medium text-muted-foreground">{label}</dt>
      <dd className="mt-1 text-lg font-semibold">
        {Math.round(value)}
        <span className="ml-1 text-xs font-normal text-muted-foreground">{unit}</span>
      </dd>
    </div>
  );
}
