"use client";

import Link from "next/link";
import { signIn } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { validateAuthCredentials } from "@/lib/validation/auth";

type AuthMode = "sign-in" | "sign-up";

export function AuthForm({ mode }: { mode: AuthMode }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const callbackUrl = sanitizeCallbackUrl(searchParams.get("callbackUrl"));
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const isSignUp = mode === "sign-up";

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const validation = validateAuthCredentials({
      email,
      name,
      password,
    });

    if (!validation.data) {
      setErrors(validation.errors);
      return;
    }

    setErrors({});
    setIsSubmitting(true);

    if (isSignUp) {
      const response = await fetch("/api/auth/register", {
        body: JSON.stringify(validation.data),
        headers: {
          "Content-Type": "application/json",
        },
        method: "POST",
      });

      if (!response.ok) {
        const data = await readAuthError(response);
        setErrors(data.errors ?? { form: data.message ?? "Account could not be created." });
        setIsSubmitting(false);
        return;
      }
    }

    const result = await signIn("credentials", {
      email: validation.data.email,
      password: validation.data.password,
      redirect: false,
    });

    setIsSubmitting(false);

    if (result?.error) {
      setErrors({ form: "Email or password is incorrect." });
      return;
    }

    router.push(callbackUrl);
    router.refresh();
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{isSignUp ? "Create account" : "Sign in"}</CardTitle>
        <CardDescription>
          {isSignUp
            ? "Create a private account for your profile, goals, and food logs."
            : "Sign in to access your nutrition dashboard."}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form className="space-y-4" onSubmit={(event) => void handleSubmit(event)}>
          {isSignUp ? (
            <Field
              error={errors.name}
              label="Name"
              name="name"
              onChange={setName}
              value={name}
            />
          ) : null}
          <Field
            error={errors.email}
            label="Email"
            name="email"
            onChange={setEmail}
            type="email"
            value={email}
          />
          <Field
            error={errors.password}
            label="Password"
            name="password"
            onChange={setPassword}
            type="password"
            value={password}
          />

          {errors.form ? (
            <div className="rounded-md border border-dashed p-3 text-sm text-warning">
              {errors.form}
            </div>
          ) : null}

          <Button disabled={isSubmitting} type="submit">
            {isSubmitting
              ? isSignUp ? "Creating account" : "Signing in"
              : isSignUp ? "Create account" : "Sign in"}
          </Button>
        </form>

        <p className="mt-4 text-sm text-muted-foreground">
          {isSignUp ? "Already have an account?" : "Need an account?"}{" "}
          <Link
            className="font-medium text-primary"
            href={isSignUp ? "/auth/sign-in" : "/auth/sign-up"}
          >
            {isSignUp ? "Sign in" : "Create one"}
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}

function Field({
  error,
  label,
  name,
  onChange,
  type = "text",
  value,
}: {
  error?: string;
  label: string;
  name: string;
  onChange: (value: string) => void;
  type?: string;
  value: string;
}) {
  return (
    <div className="space-y-2">
      <Label htmlFor={name}>{label}</Label>
      <Input
        autoComplete={name}
        id={name}
        name={name}
        onChange={(event) => onChange(event.target.value)}
        type={type}
        value={value}
      />
      {error ? <p className="text-xs text-warning">{error}</p> : null}
    </div>
  );
}

async function readAuthError(response: Response) {
  try {
    return (await response.json()) as {
      errors?: Record<string, string>;
      message?: string;
    };
  } catch {
    return { message: "Authentication request failed." };
  }
}

function sanitizeCallbackUrl(value: string | null) {
  return value?.startsWith("/") && !value.startsWith("//") ? value : "/dashboard";
}
