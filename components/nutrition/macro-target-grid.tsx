import type { MacroTargets } from "@/lib/types";

const targets: Array<{
  key: keyof MacroTargets;
  label: string;
  unit: string;
}> = [
  { key: "calories", label: "Calories", unit: "kcal" },
  { key: "protein", label: "Protein", unit: "g" },
  { key: "carbohydrates", label: "Carbs", unit: "g" },
  { key: "fat", label: "Fat", unit: "g" },
];

export function MacroTargetGrid({ values }: { values: MacroTargets }) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      {targets.map((target) => (
        <div className="rounded-md border bg-background p-3" key={target.key}>
          <p className="text-xs font-medium text-muted-foreground">{target.label}</p>
          <p className="mt-1 text-lg font-semibold">
            {Math.round(values[target.key])}
            <span className="ml-1 text-xs font-normal text-muted-foreground">
              {target.unit}
            </span>
          </p>
        </div>
      ))}
    </div>
  );
}
