import Link from "next/link";
import {
  HeartPulse,
  Home,
  GraduationCap,
  PiggyBank,
  Receipt,
  CreditCard,
  ArrowRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { TrustBadge } from "@/features/design-system/components/trust-badge";

const features = [
  {
    icon: HeartPulse,
    title: "Financial Checkup",
    description:
      "Assess your financial well-being with the CFPB-validated scale. Get personalized insights and a clear path forward.",
  },
  {
    icon: Home,
    title: "Buying a Home",
    description:
      "Navigate mortgages, compare lenders, and understand closing costs — so you can buy with confidence.",
  },
  {
    icon: GraduationCap,
    title: "Paying for College",
    description:
      "Compare student loan options, understand repayment plans, and find the smartest way to fund education.",
  },
  {
    icon: PiggyBank,
    title: "Planning for Retirement",
    description:
      "See where you stand, understand your options, and build a plan to retire on your terms.",
  },
  {
    icon: Receipt,
    title: "Filing Your Taxes",
    description:
      "Get clarity on tax-related financial decisions and avoid common pitfalls that cost you money.",
  },
  {
    icon: CreditCard,
    title: "Managing Debt",
    description:
      "Understand your credit, compare balance transfer options, and build a step-by-step plan to get debt-free.",
  },
];

export default function LandingPage() {
  return (
    <div className="flex flex-col">
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-brand-50 via-background to-brand-100/50 dark:from-brand-950 dark:via-background dark:to-brand-900/20" />
        <div className="relative mx-auto max-w-7xl px-4 py-24 sm:px-6 sm:py-32 lg:px-8 lg:py-40">
          <div className="mx-auto max-w-2xl text-center">
            <h1 className="text-4xl font-bold tracking-tight sm:text-5xl lg:text-6xl">
              Take Control of{" "}
              <span className="text-brand-600 dark:text-brand-400">
                Your Financial Future
              </span>
            </h1>
            <p className="mt-6 text-lg leading-8 text-muted-foreground sm:text-xl">
              Buying a home, paying for college, planning for retirement —
              whatever life throws at you, make every financial move with
              confidence using real CFPB data.
            </p>
            <div className="mt-10 flex flex-col items-center gap-4 sm:flex-row sm:justify-center">
              <Button
                size="lg"
                className="w-full sm:w-auto"
                render={<Link href="/checkup" />}
              >
                Check your financial well-being
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
              <Button
                variant="outline"
                size="lg"
                className="w-full sm:w-auto"
                render={<Link href="/lookup" />}
              >
                Look up your bank
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Trust signals */}
      <section className="border-y bg-muted/30">
        <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 sm:gap-8">
            <TrustBadge variant="cfpb-powered" className="justify-center" />
            <TrustBadge variant="encrypted" className="justify-center" />
            <TrustBadge variant="no-advice" className="justify-center" />
            <TrustBadge variant="data-control" className="justify-center" />
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="mx-auto max-w-7xl px-4 py-24 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
            Your Money, Your Moves
          </h2>
          <p className="mt-4 text-lg text-muted-foreground">
            Real tools for real life moments — powered by CFPB public data.
          </p>
        </div>
        <div className="mt-16 grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((feature) => (
            <Card
              key={feature.title}
              className="border-0 bg-card shadow-md transition-shadow hover:shadow-lg"
            >
              <CardContent className="p-8">
                <div className="mb-4 inline-flex rounded-lg bg-brand-100 p-3 dark:bg-brand-900/40">
                  <feature.icon className="h-6 w-6 text-brand-700 dark:text-brand-300" />
                </div>
                <h3 className="text-xl font-semibold">{feature.title}</h3>
                <p className="mt-2 text-muted-foreground">
                  {feature.description}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          <div className="flex flex-col items-center gap-4 sm:flex-row sm:justify-between">
            <p className="text-sm text-muted-foreground">
              Powered by CFPB public data. FinAlly is not affiliated with the
              CFPB.
            </p>
            <div className="flex gap-6">
              <Link
                href="/login"
                className="text-sm text-muted-foreground hover:text-foreground"
              >
                Sign in
              </Link>
              <Link
                href="/checkup"
                className="text-sm text-muted-foreground hover:text-foreground"
              >
                Financial Checkup
              </Link>
              <Link
                href="/lookup"
                className="text-sm text-muted-foreground hover:text-foreground"
              >
                Bank Lookup
              </Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
