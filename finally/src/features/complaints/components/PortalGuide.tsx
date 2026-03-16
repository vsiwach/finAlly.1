"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Check, Copy, ExternalLink } from "lucide-react";
import { PORTAL_STEPS, buildPortalStepData } from "../lib/portal-steps";

interface PortalGuideProps {
  complaint: {
    companyName: string;
    product: string;
    subProduct: string | null;
    issueCategory: string | null;
    narrative: string;
    suggestedResolution: string | null;
  };
}

export function PortalGuide({ complaint }: PortalGuideProps) {
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const stepData = buildPortalStepData(complaint);

  async function copyToClipboard(value: string, fieldKey: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(fieldKey);
      setTimeout(() => setCopiedField(null), 2000);
    } catch (err) {
      console.error("Failed to copy:", err);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">CFPB Submission Guide</h2>
        <Button
          variant="outline"
          size="sm"
          onClick={() =>
            window.open(
              "https://www.consumerfinance.gov/complaint/",
              "_blank"
            )
          }
        >
          <ExternalLink className="mr-1.5 h-3.5 w-3.5" />
          Open CFPB Portal
        </Button>
      </div>

      <p className="text-sm text-muted-foreground">
        Follow these steps to submit your complaint on the CFPB portal. We have
        pre-filled values you can copy and paste.
      </p>

      <div className="space-y-4">
        {PORTAL_STEPS.map((step) => {
          const data = stepData.find((d) => d.step === step.step);
          const values = data?.values ?? {};

          return (
            <div
              key={step.step}
              className="rounded-xl border bg-card p-4"
            >
              <div className="flex items-start gap-3">
                <div className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
                  {step.step}
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="font-semibold">{step.title}</h3>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {step.description}
                  </p>

                  {/* Pre-filled values */}
                  {Object.entries(values).filter(([k]) => k !== "note").length > 0 && (
                    <div className="mt-3 space-y-2">
                      {Object.entries(values)
                        .filter(([k]) => k !== "note")
                        .map(([key, value]) => (
                          <div
                            key={key}
                            className="flex items-center justify-between rounded-lg bg-muted/50 px-3 py-2 text-sm"
                          >
                            <div className="min-w-0 flex-1">
                              <span className="text-xs text-muted-foreground">
                                {key.replace(/([A-Z])/g, " $1").replace(/^./, (s) => s.toUpperCase())}
                              </span>
                              <p className="truncate font-medium">
                                {value.length > 100 ? value.slice(0, 100) + "..." : value}
                              </p>
                            </div>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="ml-2 flex-shrink-0"
                              onClick={() => copyToClipboard(value, `${step.step}-${key}`)}
                            >
                              {copiedField === `${step.step}-${key}` ? (
                                <Check className="h-3.5 w-3.5 text-green-600" />
                              ) : (
                                <Copy className="h-3.5 w-3.5" />
                              )}
                            </Button>
                          </div>
                        ))}
                    </div>
                  )}

                  {/* Tips */}
                  {step.tips.length > 0 && (
                    <ul className="mt-3 space-y-1">
                      {step.tips.map((tip, i) => (
                        <li
                          key={i}
                          className="text-xs text-muted-foreground"
                        >
                          -- {tip}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
