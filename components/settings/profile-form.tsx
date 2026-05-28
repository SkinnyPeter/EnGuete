"use client";

import { useState, type FormEvent } from "react";
import type { UserProfile } from "@/lib/types";
import {
  validateProfileInput,
  type ProfileInput,
} from "@/lib/validation/profile";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type SaveStatus = "loaded" | "saving" | "saved" | "error";

export function ProfileForm({ profile }: { profile: UserProfile }) {
  const [values, setValues] = useState<ProfileInput>({
    age: profile.age,
    sex: profile.sex,
    heightCm: profile.heightCm,
    weightKg: profile.weightKg,
    activityLevel: profile.activityLevel,
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [status, setStatus] = useState<SaveStatus>("loaded");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const validation = validateProfileInput(values);

    if (!validation.data) {
      setErrors(validation.errors);
      setStatus("error");
      return;
    }

    setErrors({});
    setStatus("saving");

    try {
      const response = await fetch("/api/profile", {
        body: JSON.stringify(validation.data),
        headers: {
          "Content-Type": "application/json",
        },
        method: "PUT",
      });

      if (!response.ok) {
        const data = (await response.json()) as {
          errors?: Record<string, string>;
          message?: string;
        };
        setErrors(data.errors ?? { form: data.message ?? "Profile could not be saved." });
        setStatus("error");
        return;
      }

      setStatus("saved");
    } catch {
      setErrors({ form: "Profile could not be saved." });
      setStatus("error");
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>User profile</CardTitle>
        <CardDescription>
          Saved for your account.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form className="space-y-5" onSubmit={handleSubmit}>
          <div className="grid gap-4 sm:grid-cols-2">
            <NumberField
              error={errors.age}
              label="Age"
              min={1}
              name="age"
              onChange={(age) => setValues((current) => ({ ...current, age }))}
              value={values.age}
            />
            <SelectField
              error={errors.sex}
              label="Sex"
              name="sex"
              onChange={(sex) =>
                setValues((current) => ({
                  ...current,
                  sex: sex === "" ? null : (sex as ProfileInput["sex"]),
                }))
              }
              options={[
                ["", "Prefer not to say"],
                ["not-specified", "Not specified"],
                ["female", "Female"],
                ["male", "Male"],
              ]}
              value={values.sex ?? ""}
            />
            <NumberField
              error={errors.heightCm}
              label="Height"
              min={1}
              name="heightCm"
              onChange={(heightCm) => setValues((current) => ({ ...current, heightCm }))}
              suffix="cm"
              value={values.heightCm}
            />
            <NumberField
              error={errors.weightKg}
              label="Weight"
              min={1}
              name="weightKg"
              onChange={(weightKg) => setValues((current) => ({ ...current, weightKg }))}
              suffix="kg"
              value={values.weightKg}
            />
            <SelectField
              error={errors.activityLevel}
              label="Activity level"
              name="activityLevel"
              onChange={(activityLevel) =>
                setValues((current) => ({
                  ...current,
                  activityLevel:
                    activityLevel === ""
                      ? null
                      : (activityLevel as ProfileInput["activityLevel"]),
                }))
              }
              options={[
                ["", "Not set"],
                ["low", "Low"],
                ["moderate", "Moderate"],
                ["high", "High"],
              ]}
              value={values.activityLevel ?? ""}
            />
          </div>

          <FormStatus errors={errors} status={status} />

          <Button disabled={status === "saving"} type="submit">
            {status === "saving" ? "Saving profile" : "Save profile"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

function NumberField({
  error,
  label,
  min,
  name,
  onChange,
  suffix,
  value,
}: {
  error?: string;
  label: string;
  min: number;
  name: string;
  onChange: (value: number | null) => void;
  suffix?: string;
  value: number | null;
}) {
  return (
    <div className="space-y-2">
      <Label htmlFor={name}>{label}</Label>
      <div className="flex items-center gap-2">
        <Input
          id={name}
          min={min}
          name={name}
          onChange={(event) => onChange(parseOptionalNumber(event.target.value))}
          type="number"
          value={value ?? ""}
        />
        {suffix ? <span className="text-sm text-muted-foreground">{suffix}</span> : null}
      </div>
      {error ? <p className="text-xs text-warning">{error}</p> : null}
    </div>
  );
}

function SelectField({
  error,
  label,
  name,
  onChange,
  options,
  value,
}: {
  error?: string;
  label: string;
  name: string;
  onChange: (value: string) => void;
  options: Array<[string, string]>;
  value: string;
}) {
  return (
    <div className="space-y-2">
      <Label htmlFor={name}>{label}</Label>
      <select
        className="h-10 w-full rounded-md border bg-card px-3 text-sm outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/15"
        id={name}
        name={name}
        onChange={(event) => onChange(event.target.value)}
        value={value}
      >
        {options.map(([optionValue, labelText]) => (
          <option key={optionValue} value={optionValue}>
            {labelText}
          </option>
        ))}
      </select>
      {error ? <p className="text-xs text-warning">{error}</p> : null}
    </div>
  );
}

function FormStatus({
  errors,
  status,
}: {
  errors: Record<string, string>;
  status: SaveStatus;
}) {
  if (status === "loaded") {
    return <p className="text-sm text-muted-foreground">Saved values loaded.</p>;
  }

  if (status === "saving") {
    return <p className="text-sm text-muted-foreground">Saving profile...</p>;
  }

  if (status === "saved") {
    return <p className="text-sm text-success">Profile saved.</p>;
  }

  return (
    <div className="rounded-md border border-dashed p-3 text-sm text-muted-foreground">
      {errors.form ?? "Fix the highlighted fields before saving."}
    </div>
  );
}

function parseOptionalNumber(value: string) {
  if (!value) {
    return null;
  }

  const parsedValue = Number.parseFloat(value);
  return Number.isFinite(parsedValue) ? parsedValue : Number.NaN;
}
