"use client";

import Link from "next/link";
import { useState } from "react";
import { Menu, Shield } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger, SheetTitle } from "@/components/ui/sheet";
import { Separator } from "@/components/ui/separator";
import { ThemeToggle } from "./theme-toggle";

interface AppShellProps {
  children: React.ReactNode;
  user?: {
    name?: string | null;
    image?: string | null;
  } | null;
  showSignIn?: boolean;
}

const navLinks = [
  { href: "/checkup", label: "Checkup" },
  { href: "/lookup", label: "Lookup" },
  { href: "/dashboard", label: "Dashboard" },
  { href: "/dashboard/complaints", label: "Complaints" },
  { href: "/dashboard/recommendations", label: "Recommendations" },
  { href: "/dashboard/workflows", label: "Workflows" },
];

export function AppShell({ children, user, showSignIn = false }: AppShellProps) {
  const [open, setOpen] = useState(false);

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-50 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2">
            <Shield className="h-6 w-6 text-brand-600 dark:text-brand-400" />
            <span className="text-xl font-bold tracking-tight">
              Fin<span className="text-brand-600 dark:text-brand-400">Ally</span>
            </span>
          </Link>

          {/* Desktop nav */}
          <nav className="hidden items-center gap-1 md:flex">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="rounded-md px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
              >
                {link.label}
              </Link>
            ))}
          </nav>

          {/* Right side */}
          <div className="flex items-center gap-2">
            <ThemeToggle />
            {showSignIn && !user && (
              <Button size="sm" render={<Link href="/login" />}>
                Sign in
              </Button>
            )}
            {user && (
              <span className="text-sm font-medium">
                {user.name}
              </span>
            )}

            {/* Mobile hamburger */}
            <Sheet open={open} onOpenChange={setOpen}>
              <SheetTrigger
                render={<Button variant="ghost" size="icon" className="h-9 w-9 md:hidden" />}
              >
                <Menu className="h-5 w-5" />
                <span className="sr-only">Open menu</span>
              </SheetTrigger>
              <SheetContent side="right" className="w-72">
                <SheetTitle className="sr-only">Navigation menu</SheetTitle>
                <div className="flex flex-col gap-4 pt-8">
                  {navLinks.map((link) => (
                    <Link
                      key={link.href}
                      href={link.href}
                      onClick={() => setOpen(false)}
                      className="text-lg font-medium text-foreground"
                    >
                      {link.label}
                    </Link>
                  ))}
                  <Separator />
                  {showSignIn && !user && (
                    <Button render={<Link href="/login" onClick={() => setOpen(false)} />}>
                      Sign in
                    </Button>
                  )}
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </div>

        {/* CFPB attribution */}
        <div className="border-t bg-brand-50/50 dark:bg-brand-950/30">
          <div className="mx-auto max-w-7xl px-4 py-1 sm:px-6 lg:px-8">
            <p className="text-center text-xs text-muted-foreground">
              Powered by CFPB public data
            </p>
          </div>
        </div>
      </header>

      <main className="flex-1">{children}</main>
    </div>
  );
}
