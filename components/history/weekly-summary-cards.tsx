import type { DietGoal, WeeklyNutritionDaySummary } from "@/lib/types";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { calculateWeeklyTrendStats } from "@/lib/nutrition";
import { formatShortWeekday } from "@/lib/date-ranges";

export function WeeklySummaryCards({
  goal,
  summaries,
  timeZone,
}: {
  goal: DietGoal;
  summaries: WeeklyNutritionDaySummary[];
  timeZone: string;
}) {
  const trendStats = calculateWeeklyTrendStats(summaries, goal.targets);
  const bestProteinDay = trendStats.bestProteinDay;

  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      <TrendCard
        description="Across the selected 7-day window"
        label="Average daily calories"
        unit="kcal"
        value={trendStats.averageDailyCalories}
      />
      <TrendCard
        description="Across the selected 7-day window"
        label="Average daily protein"
        unit="g"
        value={trendStats.averageDailyProtein}
      />
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm">Best protein day</CardTitle>
          <CardDescription>
            {bestProteinDay ? formatShortWeekday(bestProteinDay.date, timeZone) : "No days"}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-2xl font-semibold">
            {Math.round(bestProteinDay?.totalNutrition.protein ?? 0)}
            <span className="ml-1 text-sm font-normal text-muted-foreground">g</span>
          </p>
        </CardContent>
      </Card>
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm">Days near calorie target</CardTitle>
          <CardDescription>
            {Math.round(trendStats.calorieTargetRange.min)}-
            {Math.round(trendStats.calorieTargetRange.max)} kcal
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-2xl font-semibold">
            {trendStats.daysWithinCalorieTargetRange}
            <span className="ml-1 text-sm font-normal text-muted-foreground">
              / {summaries.length}
            </span>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

function TrendCard({
  description,
  label,
  unit,
  value,
}: {
  description: string;
  label: string;
  unit: string;
  value: number;
}) {
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm">{label}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>
        <p className="text-2xl font-semibold">
          {Math.round(value)}
          <span className="ml-1 text-sm font-normal text-muted-foreground">{unit}</span>
        </p>
      </CardContent>
    </Card>
  );
}
