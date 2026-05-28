import { Suspense } from "react";
import { AuthForm } from "@/components/auth/auth-form";

export default function SignInPage() {
  return (
    <div className="mx-auto flex min-h-[calc(100vh-6rem)] max-w-md items-center px-4 py-10 sm:px-6">
      <div className="w-full">
        <Suspense>
          <AuthForm mode="sign-in" />
        </Suspense>
      </div>
    </div>
  );
}
