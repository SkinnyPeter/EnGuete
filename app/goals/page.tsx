import { DietGoalForm } from "@/components/goals/diet-goal-form";
import { requireCurrentUserId } from "@/lib/current-user";
import { getCurrentDietGoal, getDietGoalsForUser } from "@/lib/repositories/goals";

export const dynamic = "force-dynamic";

export default async function GoalsPage() {
  const userId = await requireCurrentUserId();
  const goals = await getDietGoalsForUser(userId);
  const currentGoal = await getCurrentDietGoal(userId);

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
      <div>
        <p className="text-sm font-medium text-primary">Goals</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-normal">
          Diet goals and macro targets
        </h1>
        <p className="mt-2 max-w-2xl text-muted-foreground">
          Compare the planned target sets for maintenance, weight loss, weight gain,
          and custom macros. The selected goal is stored for your account.
        </p>
      </div>
      <DietGoalForm currentGoal={currentGoal} goals={goals} />
    </div>
  );
}
