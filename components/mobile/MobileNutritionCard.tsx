import type { DailyNutritionSummary, DietGoal } from "@/lib/types";
import { Progress } from "@/components/ui/progress";
import { calculateProgressAgainstTargets } from "@/lib/nutrition";

interface MobileNutritionCardProps {
  dailySummary: DailyNutritionSummary;
  currentGoal: DietGoal;
}

const MACROS = [
  { label: "Protein", key: "protein" as const, unit: "g" },
  { label: "Carbs", key: "carbohydrates" as const, unit: "g" },
  { label: "Fat", key: "fat" as const, unit: "g" },
];

export function MobileNutritionCard({
  dailySummary,
  currentGoal,
}: MobileNutritionCardProps) {
  const { totalNutrition } = dailySummary;
  const progress = calculateProgressAgainstTargets(totalNutrition, currentGoal.targets);

  return (
    <div className="rounded-xl border bg-card/95 p-4 shadow-soft backdrop-blur">
      <div className="mb-3 flex items-baseline justify-between gap-2">
        <div>
          <p className="text-xs font-medium text-muted-foreground">Calories today</p>
          <p className="text-3xl font-semibold tabular-nums">
            {Math.round(totalNutrition.calories)}
            <span className="ml-1 text-sm font-normal text-muted-foreground">kcal</span>
          </p>
        </div>
        <p className="shrink-0 text-xs text-muted-foreground">
          Goal: {Math.round(currentGoal.targets.calories)} kcal
        </p>
      </div>

      <Progress
        label="Calorie progress"
        value={progress.calories.percentage}
        className="mb-4"
      />

      <div className="grid grid-cols-3 gap-3">
        {MACROS.map(({ label, key, unit }) => (
          <div key={key} className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium">{label}</span>
              <span className="tabular-nums text-muted-foreground">
                {Math.round(totalNutrition[key])}{unit}
              </span>
            </div>
            <Progress
              label={`${label} progress`}
              value={progress[key].percentage}
            />
            <p className="text-xs text-muted-foreground">
              of {Math.round(currentGoal.targets[key])}{unit}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
