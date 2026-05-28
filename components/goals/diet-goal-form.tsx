"use client";

import { useMemo, useState, type FormEvent } from "react";
import type { DietGoal, DietGoalType, MacroTargets } from "@/lib/types";
import {
  getDefaultDietGoalInput,
  validateDietGoalInput,
} from "@/lib/validation/goals";
import { MacroTargetGrid } from "@/components/nutrition/macro-target-grid";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type SaveStatus = "loaded" | "saving" | "saved" | "error";

const goalOptions: Array<{ type: DietGoalType; label: string }> = [
  { type: "maintenance", label: "Maintenance" },
  { type: "weight-loss", label: "Weight loss" },
  { type: "weight-gain", label: "Weight gain" },
  { type: "custom", label: "Custom" },
];

export function DietGoalForm({
  currentGoal,
  goals,
}: {
  currentGoal: DietGoal;
  goals: DietGoal[];
}) {
  const [storedGoals, setStoredGoals] = useState(goals);
  const [selectedType, setSelectedType] = useState(currentGoal.type);
  const selectedStoredGoal = useMemo(
    () => storedGoals.find((goal) => goal.type === selectedType),
    [selectedType, storedGoals],
  );
  const [targets, setTargets] = useState<MacroTargets>(currentGoal.targets);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [status, setStatus] = useState<SaveStatus>("loaded");
  const selectedCopy = selectedStoredGoal ?? {
    ...getDefaultDietGoalInput(selectedType),
    description: "Stored macro targets.",
    name: goalOptions.find((goal) => goal.type === selectedType)?.label ?? selectedType,
  };

  function handleTypeChange(type: DietGoalType) {
    const nextGoal =
      storedGoals.find((goal) => goal.type === type) ?? getDefaultDietGoalInput(type);

    setSelectedType(type);
    setTargets(nextGoal.targets);
    setErrors({});
    setStatus("loaded");
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const validation = validateDietGoalInput({
      type: selectedType,
      targets,
    });

    if (!validation.data) {
      setErrors(validation.errors);
      setStatus("error");
      return;
    }

    setErrors({});
    setStatus("saving");

    try {
      const response = await fetch("/api/goals", {
        body: JSON.stringify(validation.data),
        headers: {
          "Content-Type": "application/json",
        },
        method: "PUT",
      });

      if (!response.ok) {
        const data = (await response.json()) as {
          errors?: Record<string, string>;
          message?: string;
        };
        setErrors(data.errors ?? { form: data.message ?? "Diet goal could not be saved." });
        setStatus("error");
        return;
      }

      const data = (await response.json()) as { goal: DietGoal };
      setStoredGoals((currentGoals) => upsertLocalGoal(currentGoals, data.goal));
      setTargets(data.goal.targets);
      setStatus("saved");
    } catch {
      setErrors({ form: "Diet goal could not be saved." });
      setStatus("error");
    }
  }

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
      <Card>
        <CardHeader>
          <CardTitle>Choose a diet goal</CardTitle>
          <CardDescription>
            Select the active goal and edit the macro targets saved for it.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-2">
          {goalOptions.map((goal) => {
            const storedGoal = storedGoals.find((item) => item.type === goal.type);

            return (
              <Button
                className="h-auto justify-start px-4 py-3 text-left"
                disabled={status === "saving"}
                key={goal.type}
                onClick={() => handleTypeChange(goal.type)}
                type="button"
                variant={goal.type === selectedType ? "primary" : "outline"}
              >
                <span>
                  <span className="block">{storedGoal?.name ?? goal.label}</span>
                  <span className="block text-xs font-normal opacity-80">
                    {storedGoal?.description ?? "Default target set."}
                  </span>
                </span>
              </Button>
            );
          })}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{selectedCopy.name} targets</CardTitle>
          <CardDescription>{selectedCopy.description}</CardDescription>
        </CardHeader>
        <CardContent>
          <form className="space-y-5" onSubmit={handleSubmit}>
            <MacroTargetGrid values={targets} />

            <div className="grid gap-4 sm:grid-cols-2">
              <MacroField
                error={errors.calories}
                label="Calories"
                min={1}
                onChange={(calories) => setTargets((current) => ({ ...current, calories }))}
                unit="kcal"
                value={targets.calories}
              />
              <MacroField
                error={errors.protein}
                label="Protein"
                min={0}
                onChange={(protein) => setTargets((current) => ({ ...current, protein }))}
                unit="g"
                value={targets.protein}
              />
              <MacroField
                error={errors.carbohydrates}
                label="Carbs"
                min={0}
                onChange={(carbohydrates) =>
                  setTargets((current) => ({ ...current, carbohydrates }))
                }
                unit="g"
                value={targets.carbohydrates}
              />
              <MacroField
                error={errors.fat}
                label="Fat"
                min={0}
                onChange={(fat) => setTargets((current) => ({ ...current, fat }))}
                unit="g"
                value={targets.fat}
              />
            </div>

            <FormStatus errors={errors} status={status} />

            <Button disabled={status === "saving"} type="submit">
              {status === "saving" ? "Saving goal" : "Save goal targets"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

function MacroField({
  error,
  label,
  min,
  onChange,
  unit,
  value,
}: {
  error?: string;
  label: string;
  min: number;
  onChange: (value: number) => void;
  unit: string;
  value: number;
}) {
  return (
    <div className="space-y-2">
      <Label htmlFor={`macro-${label}`}>{label}</Label>
      <div className="flex items-center gap-2">
        <Input
          id={`macro-${label}`}
          min={min}
          onChange={(event) => onChange(parseRequiredNumber(event.target.value))}
          type="number"
          value={Number.isNaN(value) ? "" : value}
        />
        <span className="text-sm text-muted-foreground">{unit}</span>
      </div>
      {error ? <p className="text-xs text-warning">{error}</p> : null}
    </div>
  );
}

function FormStatus({
  errors,
  status,
}: {
  errors: Record<string, string>;
  status: SaveStatus;
}) {
  if (status === "loaded") {
    return <p className="text-sm text-muted-foreground">Saved values loaded.</p>;
  }

  if (status === "saving") {
    return <p className="text-sm text-muted-foreground">Saving goal targets...</p>;
  }

  if (status === "saved") {
    return <p className="text-sm text-success">Goal targets saved.</p>;
  }

  return (
    <div className="rounded-md border border-dashed p-3 text-sm text-muted-foreground">
      {errors.form ?? "Fix the highlighted fields before saving."}
    </div>
  );
}

function parseRequiredNumber(value: string) {
  if (!value) {
    return Number.NaN;
  }

  const parsedValue = Number.parseFloat(value);
  return Number.isFinite(parsedValue) ? parsedValue : Number.NaN;
}

function upsertLocalGoal(goals: DietGoal[], savedGoal: DietGoal) {
  const existingIndex = goals.findIndex((goal) => goal.type === savedGoal.type);

  if (existingIndex === -1) {
    return [...goals, savedGoal];
  }

  return goals.map((goal) => (goal.type === savedGoal.type ? savedGoal : goal));
}
