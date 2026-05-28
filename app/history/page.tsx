import Link from "next/link";
import { DailyHistoryView } from "@/components/history/daily-history-view";
import { DateNavigator } from "@/components/history/date-navigator";
import { WeeklySummaryCards } from "@/components/history/weekly-summary-cards";
import { WeeklyTrendTable } from "@/components/history/weekly-trend-table";
import { buttonClassName } from "@/components/ui/button";
import { requireCurrentUserId } from "@/lib/current-user";
import {
  APP_TIME_ZONE,
  formatDateLabel,
  parseDateKeyInput,
} from "@/lib/date-ranges";
import {
  getDailyNutritionSummary,
  getWeeklyNutritionSummary,
} from "@/lib/repositories/food-log";
import { getCurrentDietGoal } from "@/lib/repositories/goals";

export const dynamic = "force-dynamic";

interface HistoryPageProps {
  searchParams?: Promise<{
    date?: string | string[];
  }>;
}

export default async function HistoryPage({ searchParams }: HistoryPageProps) {
  const params = await searchParams;
  const selectedDateKey = parseDateKeyInput(params?.date);
  const selectedDateLabel = formatDateLabel(selectedDateKey, APP_TIME_ZONE);
  const userId = await requireCurrentUserId();
  const goal = await getCurrentDietGoal(userId);
  const dailySummary = await getDailyNutritionSummary(
    userId,
    selectedDateKey,
    APP_TIME_ZONE,
  );
  const weeklySummary = await getWeeklyNutritionSummary(
    userId,
    selectedDateKey,
    APP_TIME_ZONE,
  );

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
        <div>
          <p className="text-sm font-medium text-primary">History</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-normal">
            Nutrition history
          </h1>
          <p className="mt-2 max-w-2xl text-muted-foreground">
            Daily logs and 7-day trends use the {APP_TIME_ZONE} app timezone for
            date boundaries and display.
          </p>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <DateNavigator dateKey={selectedDateKey} timeZone={APP_TIME_ZONE} />
          <Link
            className={buttonClassName({ variant: "outline", size: "sm" })}
            href="/dashboard"
          >
            Dashboard
          </Link>
        </div>
      </div>

      <section className="space-y-4">
        <div>
          <h2 className="text-xl font-semibold tracking-normal">Daily view</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Logged foods and totals for {selectedDateLabel}.
          </p>
        </div>
        <DailyHistoryView
          dateLabel={selectedDateLabel}
          goal={goal}
          summary={dailySummary}
        />
      </section>

      <section className="space-y-4">
        <div>
          <h2 className="text-xl font-semibold tracking-normal">Weekly view</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Seven days ending {selectedDateLabel}.
          </p>
        </div>
        <WeeklySummaryCards
          goal={goal}
          summaries={weeklySummary}
          timeZone={APP_TIME_ZONE}
        />
        <WeeklyTrendTable
          goal={goal}
          summaries={weeklySummary}
          timeZone={APP_TIME_ZONE}
        />
      </section>
    </div>
  );
}
