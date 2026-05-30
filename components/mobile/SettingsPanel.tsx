"use client";

import Link from "next/link";
import { ScanLine, UserRound, Target, LogOut } from "lucide-react";
import type { UserProfile } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { SignOutButton } from "@/components/auth/sign-out-button";

interface SettingsPanelProps {
  userProfile: UserProfile;
  onScan: () => void;
}

export function SettingsPanel({ userProfile, onScan }: SettingsPanelProps) {
  return (
    <div className="flex h-full w-screen shrink-0 flex-col">
      <div className="flex-1 overflow-y-auto">
        <div className="space-y-4 px-4 py-6">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold tracking-tight">Settings</h2>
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

          {/* Account info */}
          <div className="rounded-lg border bg-card/80 px-4 py-3">
            <p className="text-xs text-muted-foreground">Signed in as</p>
            <p className="mt-0.5 font-medium">{userProfile.name}</p>
          </div>

          {/* Profile card */}
          <Card>
            <CardHeader className="pb-2">
              <div className="flex items-center gap-2">
                <UserRound aria-hidden="true" className="h-4 w-4 text-primary" />
                <CardTitle>Profile</CardTitle>
              </div>
              <CardDescription>
                Age, height, weight, activity level
              </CardDescription>
            </CardHeader>
            <CardContent>
              <dl className="mb-4 grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
                {userProfile.age ? (
                  <ProfileItem label="Age" value={`${userProfile.age} yrs`} />
                ) : null}
                {userProfile.heightCm ? (
                  <ProfileItem label="Height" value={`${userProfile.heightCm} cm`} />
                ) : null}
                {userProfile.weightKg ? (
                  <ProfileItem label="Weight" value={`${userProfile.weightKg} kg`} />
                ) : null}
                {userProfile.activityLevel ? (
                  <ProfileItem
                    label="Activity"
                    value={userProfile.activityLevel.charAt(0).toUpperCase() + userProfile.activityLevel.slice(1)}
                  />
                ) : null}
              </dl>
              <Link href="/settings">
                <Button size="sm" variant="outline" className="w-full">
                  Edit profile
                </Button>
              </Link>
            </CardContent>
          </Card>

          {/* Goal card */}
          <Card>
            <CardHeader className="pb-2">
              <div className="flex items-center gap-2">
                <Target aria-hidden="true" className="h-4 w-4 text-primary" />
                <CardTitle>Diet goal</CardTitle>
              </div>
              <CardDescription>
                Current: {userProfile.selectedGoal.replace("-", " ")}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Link href="/goals">
                <Button size="sm" variant="outline" className="w-full">
                  Edit goal
                </Button>
              </Link>
            </CardContent>
          </Card>

          {/* Sign out */}
          <Card>
            <CardHeader className="pb-2">
              <div className="flex items-center gap-2">
                <LogOut aria-hidden="true" className="h-4 w-4 text-muted-foreground" />
                <CardTitle className="text-muted-foreground">Account</CardTitle>
              </div>
            </CardHeader>
            <CardContent>
              <SignOutButton />
            </CardContent>
          </Card>

          {/* Link to full settings */}
          <div className="pt-1 text-center">
            <Link
              href="/dashboard"
              className="text-xs text-primary underline-offset-4 hover:underline"
            >
              Full dashboard →
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

function ProfileItem({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="font-medium">{value}</dd>
    </div>
  );
}
