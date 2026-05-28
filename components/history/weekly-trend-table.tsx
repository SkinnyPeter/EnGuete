import type { DietGoal, WeeklyNutritionDaySummary } from "@/lib/types";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { calculateProgressAgainstTargets } from "@/lib/nutrition";
import { formatShortWeekday } from "@/lib/date-ranges";

export function WeeklyTrendTable({
  goal,
  summaries,
  timeZone,
}: {
  goal: DietGoal;
  summaries: WeeklyNutritionDaySummary[];
  timeZone: string;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Weekly nutrition</CardTitle>
        <CardDescription>
          Daily totals and progress against {goal.name.toLowerCase()} targets
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-3 md:hidden">
          {summaries.map((summary) => (
            <WeeklyDayCard
              goal={goal}
              key={summary.date}
              summary={summary}
              timeZone={timeZone}
            />
          ))}
        </div>

        <div className="hidden overflow-x-auto md:block">
          <table className="w-full min-w-[760px] text-sm">
            <thead className="text-left text-muted-foreground">
              <tr className="border-b">
                <th className="py-2 font-medium">Date</th>
                <th className="py-2 font-medium">Calories</th>
                <th className="py-2 font-medium">Protein</th>
                <th className="py-2 font-medium">Carbs</th>
                <th className="py-2 font-medium">Fat</th>
                <th className="py-2 font-medium">Calorie progress</th>
              </tr>
            </thead>
            <tbody>
              {summaries.map((summary) => {
                const progress = calculateProgressAgainstTargets(
                  summary.totalNutrition,
                  goal.targets,
                );

                return (
                  <tr className="border-b last:border-0" key={summary.date}>
                    <td className="py-3 font-medium">
                      {formatShortWeekday(summary.date, timeZone)}
                    </td>
                    <td className="py-3">{Math.round(summary.totalNutrition.calories)} kcal</td>
                    <td className="py-3">{Math.round(summary.totalNutrition.protein)} g</td>
                    <td className="py-3">{Math.round(summary.totalNutrition.carbohydrates)} g</td>
                    <td className="py-3">{Math.round(summary.totalNutrition.fat)} g</td>
                    <td className="py-3">{progress.calories.percentage}%</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
}

function WeeklyDayCard({
  goal,
  summary,
  timeZone,
}: {
  goal: DietGoal;
  summary: WeeklyNutritionDaySummary;
  timeZone: string;
}) {
  const progress = calculateProgressAgainstTargets(summary.totalNutrition, goal.targets);

  return (
    <div className="rounded-md border bg-background p-3">
      <div className="flex items-start justify-between gap-3">
        <p className="font-medium">{formatShortWeekday(summary.date, timeZone)}</p>
        <p className="text-sm text-muted-foreground">
          {progress.calories.percentage}% calories
        </p>
      </div>
      <dl className="mt-3 grid grid-cols-2 gap-2 text-sm">
        <NutritionValue label="Calories" unit="kcal" value={summary.totalNutrition.calories} />
        <NutritionValue label="Protein" unit="g" value={summary.totalNutrition.protein} />
        <NutritionValue label="Carbs" unit="g" value={summary.totalNutrition.carbohydrates} />
        <NutritionValue label="Fat" unit="g" value={summary.totalNutrition.fat} />
      </dl>
    </div>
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
    <div>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="font-semibold">
        {Math.round(value)}
        <span className="ml-1 text-xs font-normal text-muted-foreground">{unit}</span>
      </dd>
    </div>
  );
}
