import type { MacroProgress } from "@/lib/types";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";

const rows: Array<{
  key: keyof MacroProgress;
  label: string;
  unit: string;
}> = [
  { key: "calories", label: "Calories", unit: "kcal" },
  { key: "protein", label: "Protein", unit: "g" },
  { key: "carbohydrates", label: "Carbs", unit: "g" },
  { key: "fat", label: "Fat", unit: "g" },
];

interface MacroProgressListProps {
  goalName: string;
  progress: MacroProgress;
}

export function MacroProgressList({ goalName, progress }: MacroProgressListProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Goal progress</CardTitle>
        <CardDescription>{goalName} targets for today</CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        {rows.map((row) => {
          const item = progress[row.key];

          return (
            <div className="space-y-2" key={row.key}>
              <div className="flex items-center justify-between gap-3 text-sm">
                <span className="font-medium">{row.label}</span>
                <span className="text-muted-foreground">
                  {Math.round(item.current)} / {Math.round(item.target)} {row.unit}
                </span>
              </div>
              <Progress
                label={`${row.label} progress`}
                value={item.percentage}
              />
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}
