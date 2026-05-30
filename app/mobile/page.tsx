import { MobileAppShell } from "@/components/mobile/MobileAppShell";
import { requireCurrentUserId } from "@/lib/current-user";
import { APP_TIME_ZONE, getTodayDateKey } from "@/lib/date-ranges";
import {
  getDailyNutritionSummary,
  getWeeklyNutritionSummary,
} from "@/lib/repositories/food-log";
import { getCurrentDietGoal } from "@/lib/repositories/goals";
import { getUserProfile } from "@/lib/repositories/profile";

export const dynamic = "force-dynamic";

export default async function MobilePage() {
  const userId = await requireCurrentUserId();
  const todayKey = getTodayDateKey(APP_TIME_ZONE);

  const [dailySummary, weeklySummary, currentGoal, userProfile] = await Promise.all([
    getDailyNutritionSummary(userId, todayKey, APP_TIME_ZONE),
    getWeeklyNutritionSummary(userId, todayKey, APP_TIME_ZONE),
    getCurrentDietGoal(userId),
    getUserProfile(userId),
  ]);

  return (
    <MobileAppShell
      currentGoal={currentGoal}
      dailySummary={dailySummary}
      timeZone={APP_TIME_ZONE}
      userProfile={userProfile}
      weeklySummary={weeklySummary}
    />
  );
}
