import { FoodLogList } from "@/components/nutrition/food-log-list";
import { MacroProgressList } from "@/components/nutrition/macro-progress-list";
import { NutritionMetricCards } from "@/components/nutrition/nutrition-metric-cards";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { calculateProgressAgainstTargets, calculateRemainingNutrition } from "@/lib/nutrition";
import type { DailyNutritionSummary, DietGoal } from "@/lib/types";

export function DailyHistoryView({
  dateLabel,
  goal,
  summary,
}: {
  dateLabel: string;
  goal: DietGoal;
  summary: DailyNutritionSummary;
}) {
  const progress = calculateProgressAgainstTargets(
    summary.totalNutrition,
    goal.targets,
  );
  const remaining = calculateRemainingNutrition(summary.totalNutrition, goal.targets);

  return (
    <div className="space-y-5">
      <NutritionMetricCards nutrition={summary.totalNutrition} />

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(320px,0.72fr)]">
        <MacroProgressList goalName={goal.name} progress={progress} />
        <Card>
          <CardHeader>
            <CardTitle>Remaining for this day</CardTitle>
            <CardDescription>Targets minus logged foods for {dateLabel}</CardDescription>
          </CardHeader>
          <CardContent className="grid grid-cols-2 gap-3">
            <RemainingItem label="Calories" unit="kcal" value={remaining.calories} />
            <RemainingItem label="Protein" unit="g" value={remaining.protein} />
            <RemainingItem label="Carbs" unit="g" value={remaining.carbohydrates} />
            <RemainingItem label="Fat" unit="g" value={remaining.fat} />
          </CardContent>
        </Card>
      </div>

      <FoodLogList dateLabel={dateLabel} entries={summary.entries} />
    </div>
  );
}

function RemainingItem({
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
      <p className="text-xs font-medium text-muted-foreground">{label}</p>
      <p className="mt-1 text-lg font-semibold">
        {Math.round(value)}
        <span className="ml-1 text-xs font-normal text-muted-foreground">{unit}</span>
      </p>
    </div>
  );
}
