import { AssessmentFlow } from "@/features/checkup/components/assessment-flow";
import { TrustBadge } from "@/features/design-system/components/trust-badge";

export const metadata = {
  title: "Financial Checkup - FinAlly",
  description:
    "Take the CFPB Financial Well-Being assessment to see where you stand.",
};

export default function CheckupPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <main className="flex flex-1 items-center justify-center">
        <AssessmentFlow />
      </main>
      <footer className="flex justify-center pb-6">
        <TrustBadge variant="cfpb-powered" />
      </footer>
    </div>
  );
}
