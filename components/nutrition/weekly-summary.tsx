import type { WeeklyNutritionDaySummary } from "@/lib/types";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export function WeeklySummary({
  summaries,
}: {
  summaries: WeeklyNutritionDaySummary[];
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Last 7 days</CardTitle>
        <CardDescription>Daily totals computed from stored food logs</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[620px] text-sm">
            <thead className="text-left text-muted-foreground">
              <tr className="border-b">
                <th className="py-2 font-medium">Date</th>
                <th className="py-2 font-medium">Calories</th>
                <th className="py-2 font-medium">Protein</th>
                <th className="py-2 font-medium">Carbs</th>
                <th className="py-2 font-medium">Fat</th>
              </tr>
            </thead>
            <tbody>
              {summaries.map((summary) => (
                <tr className="border-b last:border-0" key={summary.date}>
                  <td className="py-3 font-medium">{summary.date}</td>
                  <td className="py-3">{Math.round(summary.totalNutrition.calories)} kcal</td>
                  <td className="py-3">{Math.round(summary.totalNutrition.protein)} g</td>
                  <td className="py-3">{Math.round(summary.totalNutrition.carbohydrates)} g</td>
                  <td className="py-3">{Math.round(summary.totalNutrition.fat)} g</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
}
