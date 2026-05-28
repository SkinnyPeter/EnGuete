"use client";

import { Search } from "lucide-react";
import { FormEvent, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { normalizeBarcode } from "@/lib/open-food-facts";

interface ManualBarcodeFormProps {
  disabled?: boolean;
  initialValue?: string;
  onSubmit: (barcode: string) => void;
}

export function ManualBarcodeForm({
  disabled = false,
  initialValue = "",
  onSubmit,
}: ManualBarcodeFormProps) {
  const [barcode, setBarcode] = useState(initialValue);
  const normalizedBarcode = normalizeBarcode(barcode);

  useEffect(() => {
    setBarcode(initialValue);
  }, [initialValue]);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!normalizedBarcode) {
      return;
    }

    onSubmit(normalizedBarcode);
  }

  return (
    <form className="space-y-2" onSubmit={handleSubmit}>
      <Label htmlFor="manual-barcode">Manual barcode</Label>
      <div className="grid gap-2 sm:grid-cols-[1fr_auto]">
        <Input
          autoComplete="off"
          disabled={disabled}
          id="manual-barcode"
          inputMode="numeric"
          onChange={(event) => setBarcode(event.target.value)}
          placeholder="Enter EAN or UPC"
          value={barcode}
        />
        <Button disabled={disabled || !normalizedBarcode} type="submit">
          <Search aria-hidden="true" className="h-4 w-4" />
          Lookup
        </Button>
      </div>
      <p className="text-xs text-muted-foreground">
        Use this when the barcode is hard to scan or camera access is unavailable.
      </p>
    </form>
  );
}
