import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, Barcode, ChartNoAxesColumnIncreasing, Utensils } from "lucide-react";
import { buttonClassName } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getCurrentUserId } from "@/lib/current-user";

const benefits = [
  {
    title: "Scan food products",
    description: "Start with barcode and product-code lookup, with room for QR support later.",
    icon: Barcode,
  },
  {
    title: "Log real servings",
    description: "Adjust servings and see calories, protein, carbs, and fat update instantly.",
    icon: Utensils,
  },
  {
    title: "Track goals",
    description: "Compare daily intake against maintenance, loss, gain, or custom macro targets.",
    icon: ChartNoAxesColumnIncreasing,
  },
];

export default async function LandingPage() {
  // Redirect authenticated users directly to the mobile-first experience
  const userId = await getCurrentUserId();
  if (userId) {
    redirect("/mobile");
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:py-16">
      <section className="grid min-h-[calc(100vh-9rem)] items-center gap-10 lg:grid-cols-[1fr_0.85fr]">
        <div className="space-y-7">
          <div className="inline-flex rounded-sm border bg-card px-3 py-1 text-sm text-muted-foreground">
            Product-code nutrition tracking
          </div>
          <div className="space-y-4">
            <h1 className="max-w-3xl text-4xl font-semibold tracking-normal sm:text-5xl lg:text-6xl">
              EnGuete
            </h1>
            <p className="max-w-2xl text-lg leading-8 text-muted-foreground">
              Log packaged foods from barcode or product-code lookup, adjust servings,
              and keep today&apos;s calories and macros aligned with your goal.
            </p>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Link
              className={buttonClassName({ size: "lg" })}
              href="/auth/sign-up"
            >
              Create account
              <ArrowRight aria-hidden="true" className="h-4 w-4" />
            </Link>
            <Link
              className={buttonClassName({ variant: "outline", size: "lg" })}
              href="/auth/sign-in"
            >
              Sign in
            </Link>
          </div>
        </div>

        <div className="rounded-lg border bg-card p-4 shadow-soft">
          <div className="rounded-md border bg-background p-4">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <p className="text-sm font-medium">Today</p>
                <p className="text-xs text-muted-foreground">Maintenance goal</p>
              </div>
              <Barcode aria-hidden="true" className="h-6 w-6 text-primary" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              {[
                ["Calories", "1,067 kcal"],
                ["Protein", "56 g"],
                ["Carbs", "91 g"],
                ["Fat", "29 g"],
              ].map(([label, value]) => (
                <div className="rounded-md border bg-card p-3" key={label}>
                  <p className="text-xs text-muted-foreground">{label}</p>
                  <p className="mt-2 text-xl font-semibold">{value}</p>
                </div>
              ))}
            </div>
            <div className="mt-4 space-y-3">
              <div className="h-2 rounded-full bg-muted">
                <div className="h-2 w-1/2 rounded-full bg-primary" />
              </div>
              <div className="rounded-md border bg-card p-3 text-sm">
                <p className="font-medium">Vanilla Skyr</p>
                <p className="text-muted-foreground">1 cup · 120 kcal · EAN product code</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="grid gap-4 py-8 md:grid-cols-3">
        {benefits.map((benefit) => (
          <Card key={benefit.title}>
            <CardHeader>
              <benefit.icon aria-hidden="true" className="h-5 w-5 text-primary" />
              <CardTitle>{benefit.title}</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm leading-6 text-muted-foreground">
                {benefit.description}
              </p>
            </CardContent>
          </Card>
        ))}
      </section>
    </div>
  );
}
