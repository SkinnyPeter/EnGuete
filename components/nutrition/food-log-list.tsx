"use client";

import { Loader2, Save, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { FoodLogEntryWithProduct } from "@/lib/types";
import { isValidServingQuantity } from "@/lib/nutrition";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function FoodLogList({
  dateLabel,
  entries,
}: {
  dateLabel: string;
  entries: FoodLogEntryWithProduct[];
}) {
  const router = useRouter();
  const [items, setItems] = useState(entries);
  const [draftQuantities, setDraftQuantities] = useState<Record<string, string>>({});
  const [savingId, setSavingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    setItems(entries);
    setDraftQuantities({});
    setErrors({});
  }, [entries]);

  async function updateEntry(entry: FoodLogEntryWithProduct) {
    const servingQuantity = Number(
      draftQuantities[entry.id] ?? entry.servingQuantity,
    );

    if (!isValidServingQuantity(servingQuantity)) {
      setErrors((currentErrors) => ({
        ...currentErrors,
        [entry.id]: "Serving quantity must be a positive number.",
      }));
      return;
    }

    setSavingId(entry.id);
    setErrors((currentErrors) => omitKey(currentErrors, entry.id));

    let response: Response;

    try {
      response = await fetch(`/api/food-log/${entry.id}`, {
        body: JSON.stringify({ servingQuantity }),
        headers: {
          "Content-Type": "application/json",
        },
        method: "PATCH",
      });
    } catch {
      setSavingId(null);
      setErrors((currentErrors) => ({
        ...currentErrors,
        [entry.id]: "Could not update this food log entry.",
      }));
      return;
    }

    setSavingId(null);

    if (!response.ok) {
      const message = await readResponseMessage(
        response,
        "Could not update this food log entry.",
      );
      setErrors((currentErrors) => ({
        ...currentErrors,
        [entry.id]: message,
      }));
      return;
    }

    const data = (await response.json()) as { entry: FoodLogEntryWithProduct };

    setItems((currentItems) =>
      currentItems.map((item) => (item.id === data.entry.id ? data.entry : item)),
    );
    setDraftQuantities((currentQuantities) => omitKey(currentQuantities, entry.id));
    router.refresh();
  }

  async function deleteEntry(entry: FoodLogEntryWithProduct) {
    setDeletingId(entry.id);
    setErrors((currentErrors) => omitKey(currentErrors, entry.id));

    let response: Response;

    try {
      response = await fetch(`/api/food-log/${entry.id}`, {
        method: "DELETE",
      });
    } catch {
      setDeletingId(null);
      setErrors((currentErrors) => ({
        ...currentErrors,
        [entry.id]: "Could not delete this food log entry.",
      }));
      return;
    }

    setDeletingId(null);

    if (!response.ok) {
      const message = await readResponseMessage(
        response,
        "Could not delete this food log entry.",
      );
      setErrors((currentErrors) => ({
        ...currentErrors,
        [entry.id]: message,
      }));
      return;
    }

    setItems((currentItems) => currentItems.filter((item) => item.id !== entry.id));
    router.refresh();
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Logged foods</CardTitle>
        <CardDescription>Stored entries for {dateLabel}</CardDescription>
      </CardHeader>
      <CardContent>
        {items.length === 0 ? (
          <div className="rounded-md border border-dashed p-6 text-sm text-muted-foreground">
            No foods logged for this day. Look up a product code to add an entry.
          </div>
        ) : (
          <ul className="divide-y">
            {items.map((entry) => {
              const draftQuantity =
                draftQuantities[entry.id] ?? String(entry.servingQuantity);
              const isSaving = savingId === entry.id;
              const isDeleting = deletingId === entry.id;

              return (
                <li className="space-y-3 py-4" key={entry.id}>
                  <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(280px,auto)]">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                        <p className="font-medium">{entry.product.name}</p>
                        <p className="text-sm text-muted-foreground">
                          {formatLoggedTime(entry.loggedAt)}
                        </p>
                      </div>
                      <p className="mt-1 text-sm text-muted-foreground">
                        {entry.product.brand} · {entry.product.serving.label}
                      </p>
                      <p className="mt-2 text-sm">
                        {Math.round(entry.totalNutrition.calories)} kcal ·{" "}
                        {roundMacro(entry.totalNutrition.protein)}g protein ·{" "}
                        {roundMacro(entry.totalNutrition.carbohydrates)}g carbs ·{" "}
                        {roundMacro(entry.totalNutrition.fat)}g fat
                      </p>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-[minmax(120px,1fr)_auto_auto] sm:items-end">
                      <div className="space-y-2">
                        <Label htmlFor={`serving-quantity-${entry.id}`}>
                          Servings
                        </Label>
                        <Input
                          disabled={isSaving || isDeleting}
                          id={`serving-quantity-${entry.id}`}
                          min="0.25"
                          onChange={(event) =>
                            setDraftQuantities((currentQuantities) => ({
                              ...currentQuantities,
                              [entry.id]: event.target.value,
                            }))
                          }
                          step="0.25"
                          type="number"
                          value={draftQuantity}
                        />
                      </div>
                      <Button
                        disabled={isSaving || isDeleting}
                        onClick={() => void updateEntry(entry)}
                        type="button"
                        variant="outline"
                      >
                        {isSaving ? (
                          <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />
                        ) : (
                          <Save aria-hidden="true" className="h-4 w-4" />
                        )}
                        Save
                      </Button>
                      <Button
                        disabled={isSaving || isDeleting}
                        onClick={() => void deleteEntry(entry)}
                        type="button"
                        variant="ghost"
                      >
                        {isDeleting ? (
                          <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />
                        ) : (
                          <Trash2 aria-hidden="true" className="h-4 w-4" />
                        )}
                        Delete
                      </Button>
                    </div>
                  </div>
                  {errors[entry.id] ? (
                    <p className="rounded-md border border-dashed p-3 text-sm text-warning">
                      {errors[entry.id]}
                    </p>
                  ) : null}
                </li>
              );
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}

async function readResponseMessage(response: Response, fallback: string) {
  try {
    const data = (await response.json()) as { message?: string };
    return data.message ?? fallback;
  } catch {
    return fallback;
  }
}

function omitKey<T>(record: Record<string, T>, key: string) {
  const nextRecord = { ...record };
  delete nextRecord[key];
  return nextRecord;
}

function formatLoggedTime(value: string) {
  return new Intl.DateTimeFormat(undefined, {
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}

function roundMacro(value: number) {
  return Math.round(value * 10) / 10;
}
