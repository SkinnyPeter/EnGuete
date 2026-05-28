import Link from "next/link";
import { FoodLogList } from "@/components/nutrition/food-log-list";
import { MacroProgressList } from "@/components/nutrition/macro-progress-list";
import { NutritionMetricCards } from "@/components/nutrition/nutrition-metric-cards";
import { WeeklySummary } from "@/components/nutrition/weekly-summary";
import { buttonClassName } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { requireCurrentUserId } from "@/lib/current-user";
import { APP_TIME_ZONE, getTodayDateKey, formatDateLabel } from "@/lib/date-ranges";
import {
  calculateProgressAgainstTargets,
  calculateRemainingNutrition,
} from "@/lib/nutrition";
import {
  getDailyNutritionSummary,
  getWeeklyNutritionSummary,
} from "@/lib/repositories/food-log";
import { getCurrentDietGoal } from "@/lib/repositories/goals";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const selectedDateKey = getTodayDateKey(APP_TIME_ZONE);
  const selectedDateLabel = formatDateLabel(selectedDateKey, APP_TIME_ZONE);
  const userId = await requireCurrentUserId();
  const selectedGoal = await getCurrentDietGoal(userId);
  const dailySummary = await getDailyNutritionSummary(userId, selectedDateKey, APP_TIME_ZONE);
  const weeklySummary = await getWeeklyNutritionSummary(userId, selectedDateKey, APP_TIME_ZONE);
  const totalNutrition = dailySummary.totalNutrition;
  const progress = calculateProgressAgainstTargets(
    totalNutrition,
    selectedGoal.targets,
  );
  const remaining = calculateRemainingNutrition(totalNutrition, selectedGoal.targets);

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-sm font-medium text-primary">Dashboard</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-normal">
            Today&apos;s nutrition
          </h1>
          <p className="mt-2 max-w-2xl text-muted-foreground">
            Stored intake for {selectedDateLabel} compared with your selected {selectedGoal.name.toLowerCase()} goal.
          </p>
        </div>
        <Link
          className={buttonClassName({ variant: "outline", size: "sm" })}
          href={`/history?date=${selectedDateKey}`}
        >
          View history
        </Link>
      </div>

      <NutritionMetricCards nutrition={totalNutrition} />

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(320px,0.72fr)]">
        <MacroProgressList goalName={selectedGoal.name} progress={progress} />
        <Card>
          <CardHeader>
            <CardTitle>Remaining today</CardTitle>
            <CardDescription>Targets minus stored logged foods</CardDescription>
          </CardHeader>
          <CardContent className="grid grid-cols-2 gap-3">
            <RemainingItem label="Calories" unit="kcal" value={remaining.calories} />
            <RemainingItem label="Protein" unit="g" value={remaining.protein} />
            <RemainingItem label="Carbs" unit="g" value={remaining.carbohydrates} />
            <RemainingItem label="Fat" unit="g" value={remaining.fat} />
          </CardContent>
        </Card>
      </div>

      <WeeklySummary summaries={weeklySummary} />

      <Card>
        <CardHeader>
          <CardTitle>Nutrition history</CardTitle>
          <CardDescription>Review daily logs, weekly totals, and trends over time.</CardDescription>
        </CardHeader>
        <CardContent>
          <Link
            className={buttonClassName({ variant: "secondary", size: "sm" })}
            href={`/history?date=${selectedDateKey}`}
          >
            Open history
          </Link>
        </CardContent>
      </Card>

      <FoodLogList dateLabel={selectedDateLabel} entries={dailySummary.entries} />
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
