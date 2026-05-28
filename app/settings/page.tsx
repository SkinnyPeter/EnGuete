import { ProfileForm } from "@/components/settings/profile-form";
import { requireCurrentUserId } from "@/lib/current-user";
import { getUserProfile } from "@/lib/repositories/profile";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const userId = await requireCurrentUserId();
  const userProfile = await getUserProfile(userId);

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6">
      <div>
        <p className="text-sm font-medium text-primary">Settings</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-normal">
          Profile settings
        </h1>
        <p className="mt-2 max-w-2xl text-muted-foreground">
          Profile fields are loaded from the database for your account.
        </p>
      </div>

      <ProfileForm profile={userProfile} />
    </div>
  );
}
