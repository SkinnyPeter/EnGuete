"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type {
  DailyNutritionSummary,
  DietGoal,
  UserProfile,
  WeeklyNutritionDaySummary,
} from "@/lib/types";
import { HistoryPanel } from "@/components/mobile/HistoryPanel";
import { ScanPanel } from "@/components/mobile/ScanPanel";
import { SettingsPanel } from "@/components/mobile/SettingsPanel";
import { TodayPanel } from "@/components/mobile/TodayPanel";

export interface MobileAppShellProps {
  dailySummary: DailyNutritionSummary;
  weeklySummary: WeeklyNutritionDaySummary[];
  currentGoal: DietGoal;
  userProfile: UserProfile;
  timeZone: string;
}

// Settings | Today | History  (left → center → right)
const H_PANELS = [
  { key: "settings", label: "Settings" },
  { key: "today", label: "Today" },
  { key: "history", label: "History" },
] as const;

export function MobileAppShell({
  dailySummary,
  weeklySummary,
  currentGoal,
  userProfile,
  timeZone,
}: MobileAppShellProps) {
  const vertRef = useRef<HTMLDivElement>(null);
  const horizRef = useRef<HTMLDivElement>(null);
  const scanRowRef = useRef<HTMLDivElement>(null);

  // Track which horizontal panel is active (0=Settings, 1=Today, 2=History)
  const [activePanelIdx, setActivePanelIdx] = useState(1);
  // Camera only starts when scan panel is actually in view
  const [scanActive, setScanActive] = useState(false);

  // Set horizontal start position to Today (center, index 1) before first paint.
  // No vertical pre-scroll needed: main panels are at scrollTop=0 (row 0).
  useLayoutEffect(() => {
    const h = horizRef.current;
    if (!h) return;
    h.scrollLeft = h.clientWidth; // jump to Today
  }, []);

  // Keep nav dots in sync with horizontal scroll position
  useEffect(() => {
    const h = horizRef.current;
    if (!h) return;
    const onScroll = () =>
      setActivePanelIdx(Math.round(h.scrollLeft / h.clientWidth));
    h.addEventListener("scroll", onScroll, { passive: true });
    return () => h.removeEventListener("scroll", onScroll);
  }, []);

  // Gate camera: only active when scan panel occupies ≥50% of viewport
  useEffect(() => {
    const el = scanRowRef.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([entry]) =>
        setScanActive(entry.isIntersecting && entry.intersectionRatio >= 0.5),
      { threshold: 0.5 },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  function goToPanel(idx: number) {
    const h = horizRef.current;
    if (!h) return;
    h.scrollTo({ left: idx * h.clientWidth, behavior: "smooth" });
  }

  // Swipe up (finger bottom → top) reveals scan panel below
  function goToScan() {
    const v = vertRef.current;
    if (!v) return;
    v.scrollTo({ top: v.clientHeight, behavior: "smooth" });
  }

  // Return to main panels (above scan)
  function goToMain() {
    vertRef.current?.scrollTo({ top: 0, behavior: "smooth" });
  }

  return (
    // Fixed fullscreen overlay — sits above the SiteHeader (z-20)
    <div className="fixed inset-0 z-30 overflow-hidden bg-background">
      {/*
       * Outer vertical scroll container.
       * Row 0 (top)    = Horizontal panels — default view, scrollTop=0
       * Row 1 (bottom) = Scan panel — revealed by swiping up (finger ↑)
       */}
      <div
        ref={vertRef}
        className="h-full snap-y snap-mandatory overflow-y-scroll overscroll-y-contain"
        style={{ WebkitOverflowScrolling: "touch" }}
      >
        {/* ── Row 0: Settings | Today | History + nav ── */}
        <div className="flex h-dvh shrink-0 snap-start flex-col">
          {/*
           * Horizontal scroll container.
           * touch-action: pan-x lets vertical swipes pass through to the outer
           * vertical container so swiping up from Today reaches the scan panel.
           */}
          <div
            ref={horizRef}
            className="flex flex-1 snap-x snap-mandatory overflow-x-scroll overscroll-x-contain"
            style={{
              touchAction: "pan-x",
              WebkitOverflowScrolling: "touch",
            }}
          >
            <div className="h-full w-screen shrink-0 snap-start overflow-y-auto overscroll-y-contain">
              <SettingsPanel userProfile={userProfile} onScan={goToScan} />
            </div>
            <div className="h-full w-screen shrink-0 snap-start overflow-y-auto overscroll-y-contain">
              <TodayPanel
                dailySummary={dailySummary}
                currentGoal={currentGoal}
                onScan={goToScan}
              />
            </div>
            <div className="h-full w-screen shrink-0 snap-start overflow-y-auto overscroll-y-contain">
              <HistoryPanel
                currentGoal={currentGoal}
                weeklySummary={weeklySummary}
                timeZone={timeZone}
                onScan={goToScan}
              />
            </div>
          </div>

          {/* ── Bottom nav dots + labels ── */}
          <nav
            aria-label="Panel navigation"
            className="flex items-center justify-center gap-6 border-t bg-background/95 py-2 backdrop-blur"
          >
            {H_PANELS.map(({ key, label }, i) => (
              <button
                key={key}
                aria-label={`Switch to ${label}`}
                aria-pressed={activePanelIdx === i}
                onClick={() => goToPanel(i)}
                className="flex flex-col items-center gap-1 px-2 py-1"
              >
                <span
                  className={`h-1.5 rounded-full transition-all duration-200 ${
                    activePanelIdx === i
                      ? "w-6 bg-primary"
                      : "w-2 bg-muted-foreground/30"
                  }`}
                />
                <span
                  className={`text-[11px] transition-colors ${
                    activePanelIdx === i
                      ? "font-semibold text-primary"
                      : "text-muted-foreground"
                  }`}
                >
                  {label}
                </span>
              </button>
            ))}
          </nav>
        </div>

        {/* ── Row 1: Scan — revealed by swiping up ── */}
        <div ref={scanRowRef} className="h-dvh w-full shrink-0 snap-start">
          <ScanPanel isActive={scanActive} onBack={goToMain} />
        </div>
      </div>
    </div>
  );
}
