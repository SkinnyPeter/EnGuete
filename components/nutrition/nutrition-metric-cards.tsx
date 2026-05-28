import type { NutritionFacts } from "@/lib/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const metrics: Array<{
  key: keyof NutritionFacts;
  label: string;
  unit: string;
}> = [
  { key: "calories", label: "Calories", unit: "kcal" },
  { key: "protein", label: "Protein", unit: "g" },
  { key: "carbohydrates", label: "Carbs", unit: "g" },
  { key: "fat", label: "Fat", unit: "g" },
];

export function NutritionMetricCards({ nutrition }: { nutrition: NutritionFacts }) {
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {metrics.map((metric) => (
        <Card key={metric.key}>
          <CardHeader>
            <CardTitle className="text-sm text-muted-foreground">
              {metric.label}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-baseline gap-1">
              <span className="text-2xl font-semibold">
                {Math.round(nutrition[metric.key])}
              </span>
              <span className="text-sm text-muted-foreground">{metric.unit}</span>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
