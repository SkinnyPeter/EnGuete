"use client";

import { ScanLine } from "lucide-react";
import type { DietGoal, WeeklyNutritionDaySummary } from "@/lib/types";
import { WeeklySummaryCards } from "@/components/history/weekly-summary-cards";
import { WeeklyTrendTable } from "@/components/history/weekly-trend-table";
import { Button } from "@/components/ui/button";
import Link from "next/link";

interface HistoryPanelProps {
  weeklySummary: WeeklyNutritionDaySummary[];
  currentGoal: DietGoal;
  timeZone: string;
  onScan: () => void;
}

export function HistoryPanel({
  weeklySummary,
  currentGoal,
  timeZone,
  onScan,
}: HistoryPanelProps) {
  return (
    <div className="flex h-full w-screen shrink-0 flex-col">
      <div className="flex-1 overflow-y-auto">
        <div className="space-y-4 px-4 py-6">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold tracking-tight">History</h2>
            <div className="flex items-center gap-2">
              <Button
                aria-label="Go to scanner"
                onClick={onScan}
                size="sm"
                variant="outline"
                className="gap-1.5"
              >
                <ScanLine aria-hidden="true" className="h-4 w-4" />
                Scan
              </Button>
            </div>
          </div>

          {weeklySummary.length === 0 ? (
            <div className="rounded-lg border bg-card p-6 text-center">
              <p className="text-sm text-muted-foreground">
                No data for the past 7 days yet. Start logging meals to see your history.
              </p>
            </div>
          ) : (
            <>
              <WeeklySummaryCards
                goal={currentGoal}
                summaries={weeklySummary}
                timeZone={timeZone}
              />
              <WeeklyTrendTable
                goal={currentGoal}
                summaries={weeklySummary}
                timeZone={timeZone}
              />
            </>
          )}

          <div className="pt-2 text-center">
            <Link
              href="/history"
              className="text-xs text-primary underline-offset-4 hover:underline"
            >
              Full history →
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
