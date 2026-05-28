"use client";

import { signOut } from "next-auth/react";
import { Button } from "@/components/ui/button";

export function SignOutButton() {
  return (
    <Button
      onClick={() => void signOut({ callbackUrl: "/" })}
      size="sm"
      type="button"
      variant="outline"
    >
      Sign out
    </Button>
  );
}
