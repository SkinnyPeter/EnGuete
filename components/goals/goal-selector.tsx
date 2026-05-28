"use client";

import { useState, useTransition } from "react";
import type { DietGoal, DietGoalType } from "@/lib/types";
import { MacroTargetGrid } from "@/components/nutrition/macro-target-grid";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

interface GoalSelectorProps {
  goals: DietGoal[];
  initialGoal: DietGoalType;
}

export function GoalSelector({ goals, initialGoal }: GoalSelectorProps) {
  const [selectedGoalType, setSelectedGoalType] = useState(initialGoal);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const selectedGoal =
    goals.find((goal) => goal.type === selectedGoalType) ?? goals[0];

  function handleSelectGoal(type: DietGoalType) {
    setSelectedGoalType(type);
    setSaveError(null);

    startTransition(() => {
      void saveSelectedGoal(type);
    });
  }

  async function saveSelectedGoal(type: DietGoalType) {
    try {
      const response = await fetch("/api/goals/current", {
        body: JSON.stringify({ type }),
        headers: {
          "Content-Type": "application/json",
        },
        method: "POST",
      });

      if (!response.ok) {
        setSaveError("Could not save the selected goal. Try again.");
      }
    } catch {
      setSaveError("Could not save the selected goal. Try again.");
    }
  }

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
      <Card>
        <CardHeader>
          <CardTitle>Choose a diet goal</CardTitle>
          <CardDescription>
            Stored for your account.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-2">
          {goals.map((goal) => (
            <Button
              className="h-auto justify-start px-4 py-3 text-left"
              disabled={isPending}
              key={goal.type}
              onClick={() => handleSelectGoal(goal.type)}
              type="button"
              variant={goal.type === selectedGoalType ? "primary" : "outline"}
            >
              <span>
                <span className="block">{goal.name}</span>
                <span className="block text-xs font-normal opacity-80">
                  {goal.description}
                </span>
              </span>
            </Button>
          ))}
          {saveError ? (
            <div className="rounded-md border border-dashed p-3 text-sm text-muted-foreground">
              {saveError}
            </div>
          ) : null}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{selectedGoal.name} targets</CardTitle>
          <CardDescription>{selectedGoal.description}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <MacroTargetGrid values={selectedGoal.targets} />
          <div className="rounded-md border border-dashed p-4 text-sm text-muted-foreground">
            Custom target editing is intentionally paused for the MVP skeleton.
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
