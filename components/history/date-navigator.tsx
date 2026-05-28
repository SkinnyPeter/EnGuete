import Link from "next/link";
import { buttonClassName } from "@/components/ui/button";
import { addDaysToDateKey, formatDateLabel } from "@/lib/date-ranges";

export function DateNavigator({
  dateKey,
  timeZone,
}: {
  dateKey: string;
  timeZone: string;
}) {
  return (
    <div className="flex flex-wrap items-end gap-2">
      <Link
        className={buttonClassName({ variant: "outline", size: "sm" })}
        href={`/history?date=${addDaysToDateKey(dateKey, -1)}`}
      >
        Previous
      </Link>
      <form action="/history" className="flex items-end gap-2" method="get">
        <label className="grid gap-1 text-sm font-medium text-foreground">
          Date
          <input
            className="h-9 rounded-md border bg-card px-3 text-sm outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/15"
            defaultValue={dateKey}
            name="date"
            type="date"
          />
        </label>
        <button
          className={buttonClassName({ variant: "secondary", size: "sm" })}
          type="submit"
        >
          Go
        </button>
      </form>
      <Link
        className={buttonClassName({ variant: "outline", size: "sm" })}
        href={`/history?date=${addDaysToDateKey(dateKey, 1)}`}
      >
        Next
      </Link>
      <p className="text-sm text-muted-foreground">
        {formatDateLabel(dateKey, timeZone)}
      </p>
    </div>
  );
}
