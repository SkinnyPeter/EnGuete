"use client";

import { ScanLine } from "lucide-react";
import type { DailyNutritionSummary, DietGoal } from "@/lib/types";
import { MobileNutritionCard } from "@/components/mobile/MobileNutritionCard";
import { MotivationalPhrase } from "@/components/mobile/MotivationalPhrase";
import { Button } from "@/components/ui/button";

interface TodayPanelProps {
  dailySummary: DailyNutritionSummary;
  currentGoal: DietGoal;
  onScan: () => void;
}

export function TodayPanel({ dailySummary, currentGoal, onScan }: TodayPanelProps) {
  return (
    <div className="flex h-full w-screen shrink-0 flex-col">
      {/* Calm gradient background area */}
      <div className="relative flex-1 overflow-y-auto">
        {/* Subtle background gradient */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "linear-gradient(160deg, hsl(168 72% 96%) 0%, hsl(42 30% 98%) 50%, hsl(190 40% 95%) 100%)",
          }}
        />

        <div className="relative space-y-5 px-4 py-6">
          {/* App name + scan button */}
          <div className="flex items-center justify-between">
            <h1 className="text-xl font-semibold tracking-tight">Today</h1>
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

          {/* Motivational phrase */}
          <MotivationalPhrase />

          {/* Nutrition card */}
          <MobileNutritionCard
            dailySummary={dailySummary}
            currentGoal={currentGoal}
          />

          {/* Swipe hint */}
          <p className="text-center text-xs text-muted-foreground">
            ← Settings &nbsp;·&nbsp; History →
          </p>
        </div>
      </div>
    </div>
  );
}
