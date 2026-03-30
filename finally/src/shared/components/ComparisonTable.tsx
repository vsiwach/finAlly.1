"use client";

import { useState } from "react";
import { ChevronRight, AlertCircle } from "lucide-react";
import { MiniReportCard } from "./MiniReportCard";
import { AdvocacyBadge } from "./AdvocacyDisclosure";
import { formatCurrency } from "@/features/design-system/lib/formatters";
import type { ProductScore, ProductCategory } from "@/features/recommendations/lib/types";

interface ComparisonTableProps {
  products: ProductScore[];
  category: ProductCategory;
  hasFeatureData: boolean;
  disclaimer: string | null;
}

const PAGE_SIZE = 3;

function getScoreBgClass(score: number): string {
  if (score >= 70) return "bg-green-50 dark:bg-green-950/20";
  if (score >= 40) return "bg-amber-50 dark:bg-amber-950/20";
  return "bg-red-50 dark:bg-red-950/20";
}

/**
 * Side-by-side comparison table showing 3 products at a time.
 * Shows fees/rates for credit cards, complaint-only for other categories.
 */
export function ComparisonTable({
  products,
  category,
  hasFeatureData,
  disclaimer,
}: ComparisonTableProps) {
  const [page, setPage] = useState(0);
  const start = page * PAGE_SIZE;
  const visible = products.slice(start, start + PAGE_SIZE);
  const totalPages = Math.ceil(products.length / PAGE_SIZE);

  if (products.length === 0) {
    return (
      <div className="rounded-xl border border-dashed p-8 text-center">
        <p className="text-sm text-muted-foreground">
          No recommendations available for this category yet. Connect your
          accounts for personalized results.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Disclaimer for categories without feature data */}
      {disclaimer && (
        <div className="flex items-start gap-2 rounded-lg border bg-muted/30 px-3 py-2">
          <AlertCircle className="mt-0.5 h-4 w-4 flex-shrink-0 text-muted-foreground" />
          <p className="text-xs text-muted-foreground">{disclaimer}</p>
        </div>
      )}

      {/* Comparison grid */}
      <div className="overflow-x-auto">
        <table className="w-full border-collapse">
          <thead>
            <tr>
              <th className="w-40 p-3 text-left text-xs font-medium text-muted-foreground" />
              {visible.map((product, i) => (
                <th
                  key={product.companyName + i}
                  className="min-w-[200px] border-l p-3 text-left"
                >
                  <div className="space-y-1">
                    <p className="text-sm font-bold">{product.productName}</p>
                    <p className="text-xs text-muted-foreground">
                      {product.companyName}
                    </p>
                    <AdvocacyBadge />
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {/* Advocacy Score row */}
            <tr className="border-t">
              <td className="p-3 text-xs font-medium text-muted-foreground">
                Advocacy Score
              </td>
              {visible.map((product, i) => {
                const isBest =
                  product.overallScore ===
                  Math.max(...visible.map((p) => p.overallScore));
                return (
                  <td
                    key={product.companyName + "-score-" + i}
                    className={`border-l p-3 ${isBest ? getScoreBgClass(product.overallScore) : ""}`}
                  >
                    <span className="text-lg font-bold">
                      {product.overallScore}
                    </span>
                    <span className="text-xs text-muted-foreground">/100</span>
                    {isBest && (
                      <span className="ml-2 text-xs font-medium text-green-600 dark:text-green-400">
                        Best
                      </span>
                    )}
                  </td>
                );
              })}
            </tr>

            {/* Complaint Score row */}
            <tr className="border-t">
              <td className="p-3 text-xs font-medium text-muted-foreground">
                Complaint Score
              </td>
              {visible.map((product, i) => (
                <td
                  key={product.companyName + "-complaint-" + i}
                  className="border-l p-3"
                >
                  <span className="font-semibold">{product.complaintScore}</span>
                  <span className="text-xs text-muted-foreground">/100</span>
                </td>
              ))}
            </tr>

            {/* Feature Score row (when available) */}
            {hasFeatureData && (
              <tr className="border-t">
                <td className="p-3 text-xs font-medium text-muted-foreground">
                  Feature Score
                </td>
                {visible.map((product, i) => (
                  <td
                    key={product.companyName + "-feature-" + i}
                    className="border-l p-3"
                  >
                    {product.featureScore != null ? (
                      <>
                        <span className="font-semibold">
                          {product.featureScore}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          /100
                        </span>
                      </>
                    ) : (
                      <span className="text-xs text-muted-foreground">N/A</span>
                    )}
                  </td>
                ))}
              </tr>
            )}

            {/* Credit card-specific rows */}
            {category === "credit_cards" && (
              <>
                <tr className="border-t">
                  <td className="p-3 text-xs font-medium text-muted-foreground">
                    Purchase APR
                  </td>
                  {visible.map((product, i) => {
                    const apr = product.features.purchaseApr;
                    const isBest =
                      apr != null &&
                      apr ===
                        Math.min(
                          ...visible
                            .map((p) => p.features.purchaseApr)
                            .filter((v): v is number => v != null)
                        );
                    return (
                      <td
                        key={product.companyName + "-apr-" + i}
                        className={`border-l p-3 ${isBest ? "bg-green-50 dark:bg-green-950/20" : ""}`}
                      >
                        {apr != null ? (
                          <span className="font-semibold">{apr}%</span>
                        ) : (
                          <span className="text-xs text-muted-foreground">
                            N/A
                          </span>
                        )}
                        {isBest && (
                          <span className="ml-1 text-xs text-green-600 dark:text-green-400">
                            Lowest
                          </span>
                        )}
                      </td>
                    );
                  })}
                </tr>
                <tr className="border-t">
                  <td className="p-3 text-xs font-medium text-muted-foreground">
                    Annual Fee
                  </td>
                  {visible.map((product, i) => {
                    const fee = product.features.annualFee;
                    const isBest =
                      fee != null &&
                      fee ===
                        Math.min(
                          ...visible
                            .map((p) => p.features.annualFee)
                            .filter((v): v is number => v != null)
                        );
                    return (
                      <td
                        key={product.companyName + "-fee-" + i}
                        className={`border-l p-3 ${isBest ? "bg-green-50 dark:bg-green-950/20" : ""}`}
                      >
                        {fee != null ? (
                          <span className="font-semibold">
                            {formatCurrency(Number(fee))}
                          </span>
                        ) : (
                          <span className="text-xs text-muted-foreground">
                            N/A
                          </span>
                        )}
                        {isBest && fee === 0 && (
                          <span className="ml-1 text-xs text-green-600 dark:text-green-400">
                            Free
                          </span>
                        )}
                      </td>
                    );
                  })}
                </tr>
                <tr className="border-t">
                  <td className="p-3 text-xs font-medium text-muted-foreground">
                    Late Fee
                  </td>
                  {visible.map((product, i) => {
                    const fee = product.features.lateFee;
                    return (
                      <td
                        key={product.companyName + "-late-" + i}
                        className="border-l p-3"
                      >
                        {fee != null ? (
                          <span className="font-semibold">
                            {formatCurrency(Number(fee))}
                          </span>
                        ) : (
                          <span className="text-xs text-muted-foreground">
                            N/A
                          </span>
                        )}
                      </td>
                    );
                  })}
                </tr>
              </>
            )}

            {/* CFPB Report Card row */}
            <tr className="border-t">
              <td className="p-3 text-xs font-medium text-muted-foreground">
                CFPB Report Card
              </td>
              {visible.map((product, i) => (
                <td
                  key={product.companyName + "-rc-" + i}
                  className="border-l p-3"
                >
                  <MiniReportCard
                    reportCard={product.reportCard}
                    complaintScore={product.complaintScore}
                  />
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-xs text-muted-foreground">
            Showing {start + 1}-{Math.min(start + PAGE_SIZE, products.length)} of{" "}
            {products.length} products
          </p>
          <div className="flex gap-2">
            <button
              onClick={() => setPage(Math.max(0, page - 1))}
              disabled={page === 0}
              className="rounded-md border px-3 py-1.5 text-xs font-medium disabled:opacity-40"
            >
              Previous
            </button>
            <button
              onClick={() => setPage(Math.min(totalPages - 1, page + 1))}
              disabled={page >= totalPages - 1}
              className="inline-flex items-center gap-1 rounded-md border px-3 py-1.5 text-xs font-medium disabled:opacity-40"
            >
              Show next 3 <ChevronRight className="h-3 w-3" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
