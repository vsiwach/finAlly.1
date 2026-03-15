import Link from "next/link";
import { Lightbulb, ArrowRight } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import type { Insight } from "@/features/checkup/lib/insights";

interface InsightCardProps {
  insight: Insight;
}

export function InsightCard({ insight }: InsightCardProps) {
  return (
    <Card className="border-l-4 border-l-brand-500">
      <CardContent className="flex items-start gap-4 p-5">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-brand-50 dark:bg-brand-950/50">
          <Lightbulb className="h-5 w-5 text-brand-600 dark:text-brand-400" />
        </div>
        <div className="flex-1">
          <h4 className="mb-1 font-semibold">{insight.title}</h4>
          <p className="mb-3 text-sm text-muted-foreground">
            {insight.description}
          </p>
          <Link
            href={`/chat?q=${encodeURIComponent(insight.cfpbArticleQuery)}`}
            className="inline-flex items-center gap-1 text-sm font-medium text-brand-600 hover:text-brand-700 dark:text-brand-400 dark:hover:text-brand-300"
          >
            Learn more
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}
