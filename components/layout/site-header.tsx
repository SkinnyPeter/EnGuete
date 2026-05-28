import Link from "next/link";
import { ScanLine } from "lucide-react";
import { getServerSession } from "next-auth";
import { SignOutButton } from "@/components/auth/sign-out-button";
import { buttonClassName } from "@/components/ui/button";
import { authOptions } from "@/lib/auth";

const navItems = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/scan", label: "Scan" },
  { href: "/history", label: "History" },
  { href: "/goals", label: "Goals" },
  { href: "/settings", label: "Settings" },
];

export async function SiteHeader() {
  const session = await getServerSession(authOptions);

  return (
    <header className="sticky top-0 z-20 border-b bg-background/88 backdrop-blur">
      <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <Link className="flex items-center gap-2 font-semibold" href="/">
          <span className="flex h-9 w-9 items-center justify-center rounded-md bg-primary text-primary-foreground">
            <ScanLine aria-hidden="true" className="h-5 w-5" />
          </span>
          <span>EnGuete</span>
        </Link>
        <nav aria-label="Main navigation" className="flex flex-wrap gap-1">
          {session?.user ? (
            <>
              {navItems.map((item) => (
                <Link
                  className={buttonClassName({
                    variant: "ghost",
                    size: "sm",
                    className: "text-muted-foreground hover:text-foreground",
                  })}
                  href={item.href}
                  key={item.href}
                >
                  {item.label}
                </Link>
              ))}
              <SignOutButton />
            </>
          ) : (
            <>
              <Link
                className={buttonClassName({
                  variant: "ghost",
                  size: "sm",
                  className: "text-muted-foreground hover:text-foreground",
                })}
                href="/auth/sign-in"
              >
                Sign in
              </Link>
              <Link
                className={buttonClassName({ variant: "primary", size: "sm" })}
                href="/auth/sign-up"
              >
                Sign up
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
