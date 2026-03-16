"use client";

import { Shield, Info } from "lucide-react";
import { useState } from "react";

/**
 * Prominent advocacy disclosure banner for the recommendations page.
 * Makes clear that rankings are by consumer outcomes, not commissions.
 */
export function AdvocacyDisclosure() {
  const [showDetails, setShowDetails] = useState(false);

  return (
    <div className="rounded-lg border border-green-200 bg-green-50 px-4 py-3 dark:border-green-900 dark:bg-green-950/30">
      <div className="flex items-start gap-3">
        <Shield className="mt-0.5 h-5 w-5 flex-shrink-0 text-green-600 dark:text-green-400" />
        <div className="flex-1">
          <p className="text-sm font-medium text-green-800 dark:text-green-200">
            These recommendations are ranked by consumer outcomes -- complaint
            resolution rates, response times, and fee fairness -- not by
            affiliate commissions or paid placements.
          </p>
          <button
            onClick={() => setShowDetails(!showDetails)}
            className="mt-1 inline-flex items-center gap-1 text-xs text-green-700 underline decoration-dotted hover:text-green-900 dark:text-green-300 dark:hover:text-green-100"
          >
            <Info className="h-3 w-3" />
            {showDetails ? "Hide methodology" : "How are these ranked?"}
          </button>
          {showDetails && (
            <div className="mt-2 rounded border border-green-200 bg-white/60 p-3 text-xs text-green-800 dark:border-green-800 dark:bg-green-950/50 dark:text-green-200">
              <p className="font-medium">Ranking Methodology</p>
              <ul className="mt-1 list-inside list-disc space-y-1">
                <li>
                  <strong>Complaint Score (40-100%):</strong> Based on CFPB data
                  -- timely response rate, dispute rate, and complaint volume
                  normalized by company size
                </li>
                <li>
                  <strong>Feature Score (0-60%):</strong> For credit cards with
                  agreement data -- APR, annual fees, and late fees compared
                  across products
                </li>
                <li>
                  <strong>Personalization:</strong> Results adjusted based on
                  your connected accounts and detected issues
                </li>
              </ul>
              <p className="mt-2 text-xs text-green-600 dark:text-green-400">
                FinAlly has no financial relationships with any recommended companies.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/**
 * Per-product advocacy badge showing the product is advocacy-ranked.
 */
export function AdvocacyBadge() {
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-green-200 bg-green-50 px-2 py-0.5 text-xs font-medium text-green-700 dark:border-green-800 dark:bg-green-950/40 dark:text-green-300">
      <Shield className="h-3 w-3" />
      Advocacy-ranked
    </span>
  );
}
