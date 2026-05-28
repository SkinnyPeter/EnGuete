"use client";

import { Loader2, Save } from "lucide-react";
import { useMemo, useState } from "react";
import type { FormEvent } from "react";
import type { NutritionFacts, Product } from "@/lib/types";
import { validateManualProductInput } from "@/lib/validation/product";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type ProductFormMode = "create" | "edit";

interface ProductFormProps {
  barcode: string;
  imageUrl?: string;
  mode: ProductFormMode;
  onCancel?: () => void;
  onSaved: (product: Product) => void;
  product?: Product;
  partialProduct?: {
    brand?: string;
    name?: string;
    nutrition?: Partial<NutritionFacts>;
    servingLabel?: string;
  };
}

type ProductFormValues = {
  name: string;
  brand: string;
  servingSize: string;
  servingGrams: string;
  caloriesKcal: string;
  proteinG: string;
  carbsG: string;
  fatG: string;
};

export function ProductForm({
  barcode,
  imageUrl,
  mode,
  onCancel,
  onSaved,
  partialProduct,
  product,
}: ProductFormProps) {
  const initialValues = useMemo(
    () => getInitialValues(product, partialProduct),
    [partialProduct, product],
  );
  const [values, setValues] = useState<ProductFormValues>(initialValues);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [status, setStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const payload = {
      barcode,
      brand: values.brand,
      caloriesKcal: values.caloriesKcal,
      carbsG: values.carbsG,
      fatG: values.fatG,
      imageUrl: product?.imageUrl ?? imageUrl,
      name: values.name,
      nutritionBasis: "per-serving",
      proteinG: values.proteinG,
      servingGrams: values.servingGrams,
      servingSize: values.servingSize,
    };
    const validation = validateManualProductInput(payload);

    if (!validation.data) {
      setErrors(validation.errors);
      setStatus("error");
      return;
    }

    setErrors({});
    setStatus("saving");

    let response: Response;

    try {
      response = await fetch(
        mode === "edit" ? `/api/products/${encodeURIComponent(barcode)}` : "/api/products",
        {
          body: JSON.stringify(payload),
          headers: {
            "Content-Type": "application/json",
          },
          method: mode === "edit" ? "PATCH" : "POST",
        },
      );
    } catch {
      setErrors({ form: "Product could not be saved." });
      setStatus("error");
      return;
    }

    if (!response.ok) {
      const data = await readProductError(response);
      setErrors(data.errors ?? { form: data.message ?? "Product could not be saved." });
      setStatus("error");
      return;
    }

    const data = (await response.json()) as { product: Product };

    setStatus("saved");
    onSaved(data.product);
  }

  function updateValue(key: keyof ProductFormValues, value: string) {
    setValues((currentValues) => ({
      ...currentValues,
      [key]: value,
    }));
  }

  return (
    <form className="space-y-4" onSubmit={(event) => void handleSubmit(event)}>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-2 sm:col-span-2">
          <Label htmlFor="product-barcode">Barcode</Label>
          <Input id="product-barcode" readOnly value={barcode} />
        </div>
        <TextField
          error={errors.name}
          id="product-name"
          label="Product name"
          onChange={(value) => updateValue("name", value)}
          value={values.name}
        />
        <TextField
          error={errors.brand}
          id="product-brand"
          label="Brand"
          onChange={(value) => updateValue("brand", value)}
          value={values.brand}
        />
        <TextField
          error={errors.servingSize}
          id="product-serving-size"
          label="Serving size"
          onChange={(value) => updateValue("servingSize", value)}
          placeholder="100 g"
          value={values.servingSize}
        />
        <NumberField
          error={errors.servingGrams}
          id="product-serving-grams"
          label="Serving grams"
          min="0"
          onChange={(value) => updateValue("servingGrams", value)}
          value={values.servingGrams}
        />
      </div>

      <div className="grid gap-3 sm:grid-cols-4">
        <NumberField
          error={errors.caloriesKcal}
          id="product-calories"
          label="Calories"
          min="0"
          onChange={(value) => updateValue("caloriesKcal", value)}
          value={values.caloriesKcal}
        />
        <NumberField
          error={errors.proteinG}
          id="product-protein"
          label="Protein"
          min="0"
          onChange={(value) => updateValue("proteinG", value)}
          value={values.proteinG}
        />
        <NumberField
          error={errors.carbsG}
          id="product-carbs"
          label="Carbs"
          min="0"
          onChange={(value) => updateValue("carbsG", value)}
          value={values.carbsG}
        />
        <NumberField
          error={errors.fatG}
          id="product-fat"
          label="Fat"
          min="0"
          onChange={(value) => updateValue("fatG", value)}
          value={values.fatG}
        />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button disabled={status === "saving"} type="submit">
          {status === "saving" ? (
            <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />
          ) : (
            <Save aria-hidden="true" className="h-4 w-4" />
          )}
          {status === "saving" ? "Saving" : "Save product"}
        </Button>
        {onCancel ? (
          <Button onClick={onCancel} type="button" variant="ghost">
            Cancel
          </Button>
        ) : null}
        {status === "saved" ? (
          <p className="text-sm font-medium text-success">Product saved.</p>
        ) : null}
        {errors.form ? (
          <p className="text-sm font-medium text-warning">{errors.form}</p>
        ) : null}
      </div>
    </form>
  );
}

function TextField({
  error,
  id,
  label,
  onChange,
  placeholder,
  value,
}: {
  error?: string;
  id: string;
  label: string;
  onChange: (value: string) => void;
  placeholder?: string;
  value: string;
}) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        value={value}
      />
      {error ? <p className="text-xs text-warning">{error}</p> : null}
    </div>
  );
}

function NumberField({
  error,
  id,
  label,
  min,
  onChange,
  value,
}: {
  error?: string;
  id: string;
  label: string;
  min: string;
  onChange: (value: string) => void;
  value: string;
}) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        min={min}
        onChange={(event) => onChange(event.target.value)}
        step="0.1"
        type="number"
        value={value}
      />
      {error ? <p className="text-xs text-warning">{error}</p> : null}
    </div>
  );
}

async function readProductError(response: Response) {
  try {
    return (await response.json()) as {
      errors?: Record<string, string>;
      message?: string;
    };
  } catch {
    return { message: "Product could not be saved." };
  }
}

function getInitialValues(
  product: Product | undefined,
  partialProduct: ProductFormProps["partialProduct"],
): ProductFormValues {
  return {
    brand: product?.brand ?? partialProduct?.brand ?? "",
    caloriesKcal: numberToInput(product?.nutrition.calories ?? partialProduct?.nutrition?.calories),
    carbsG: numberToInput(product?.nutrition.carbohydrates ?? partialProduct?.nutrition?.carbohydrates),
    fatG: numberToInput(product?.nutrition.fat ?? partialProduct?.nutrition?.fat),
    name: product?.name ?? partialProduct?.name ?? "",
    proteinG: numberToInput(product?.nutrition.protein ?? partialProduct?.nutrition?.protein),
    servingGrams: numberToInput(product?.serving.grams),
    servingSize: product?.serving.label ?? partialProduct?.servingLabel ?? "100 g",
  };
}

function numberToInput(value: number | undefined) {
  return value === undefined ? "" : String(value);
}
