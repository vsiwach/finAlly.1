import { Shield, Lock, Scale, Database } from "lucide-react";
import type { LucideIcon } from "lucide-react";

type TrustVariant = "cfpb-powered" | "encrypted" | "no-advice" | "data-control";

const variants: Record<TrustVariant, { icon: LucideIcon; label: string }> = {
  "cfpb-powered": {
    icon: Database,
    label: "CFPB-Powered Data",
  },
  encrypted: {
    icon: Lock,
    label: "Bank-Level Encryption",
  },
  "no-advice": {
    icon: Scale,
    label: "Advocacy, Not Advice",
  },
  "data-control": {
    icon: Shield,
    label: "You Control Your Data",
  },
};

export function TrustBadge({
  variant,
  className,
}: {
  variant: TrustVariant;
  className?: string;
}) {
  const { icon: Icon, label } = variants[variant];
  return (
    <div
      className={`flex items-center gap-2 text-sm text-muted-foreground ${className ?? ""}`}
    >
      <Icon className="h-4 w-4 shrink-0 text-brand-600 dark:text-brand-400" />
      <span>{label}</span>
    </div>
  );
}
