"use client";

import { useState } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { AlertTriangle, Loader2, Sparkles } from "lucide-react";

interface EscalationCardProps {
  complaintId: string;
}

export function EscalationCard({ complaintId }: EscalationCardProps) {
  const [loading, setLoading] = useState(false);
  const [advice, setAdvice] = useState("");
  const [error, setError] = useState<string | null>(null);

  async function fetchEscalation() {
    setLoading(true);
    setAdvice("");
    setError(null);

    try {
      const res = await fetch("/api/escalation", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ complaintId }),
      });

      if (!res.ok || !res.body) {
        setError("Failed to get escalation advice. Please try again.");
        setLoading(false);
        return;
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let fullText = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value, { stream: true });
        const lines = chunk.split("\n");
        for (const line of lines) {
          if (line.startsWith("d:")) {
            try {
              const data = JSON.parse(line.slice(2));
              if (data.type === "text" && data.value) {
                fullText += data.value;
                setAdvice(fullText);
              }
            } catch {
              // Skip non-JSON lines
            }
          }
        }
      }
    } catch (err) {
      console.error("Escalation fetch error:", err);
      setError("Failed to get escalation advice. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card className="border-amber-200 bg-amber-50/50 dark:border-amber-900/50 dark:bg-amber-950/20">
      <CardHeader>
        <div className="flex items-center gap-2">
          <AlertTriangle className="h-5 w-5 text-amber-600 dark:text-amber-400" />
          <CardTitle className="text-lg">Escalation Options</CardTitle>
        </div>
        <CardDescription>
          Get AI-powered recommendations for next steps if your complaint
          has not been resolved satisfactorily.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {!advice && !loading && (
          <Button
            onClick={fetchEscalation}
            variant="outline"
            className="border-amber-300 hover:bg-amber-100 dark:border-amber-800 dark:hover:bg-amber-950/50"
          >
            <Sparkles className="mr-2 h-4 w-4" />
            Get Escalation Advice
          </Button>
        )}

        {loading && (
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" />
              Analyzing your situation...
            </div>
            {advice && (
              <div className="prose prose-sm max-w-none dark:prose-invert whitespace-pre-wrap rounded-lg bg-background p-4">
                {advice}
              </div>
            )}
          </div>
        )}

        {!loading && advice && (
          <div className="space-y-3">
            <div className="prose prose-sm max-w-none dark:prose-invert whitespace-pre-wrap rounded-lg bg-background p-4">
              {advice}
            </div>
            <Button
              onClick={fetchEscalation}
              variant="ghost"
              size="sm"
              className="text-muted-foreground"
            >
              <Sparkles className="mr-1.5 h-3.5 w-3.5" />
              Refresh advice
            </Button>
          </div>
        )}

        {error && (
          <div className="mt-2 text-sm text-red-600 dark:text-red-400">
            {error}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
