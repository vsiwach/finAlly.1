"use client";

import { useEffect, useState } from "react";
import { Badge } from "@/components/ui/badge";
import {
  formatCurrency,
  formatDate,
  formatCompactNumber,
} from "@/features/design-system/lib/formatters";

interface ResponseBreakdown {
  closedWithExplanation: number;
  closedWithMonetaryRelief: number;
  closedWithNonMonetaryRelief: number;
  closedWithoutRelief: number;
  inProgress: number;
}

interface CompanyComparison {
  complaintVolumePercentile: number;
  timelyResponseVsAvg: number;
  disputeRateVsAvg: number;
}

interface ReportCardData {
  companyName: string;
  totalComplaints: number;
  timelyResponseRate: number;
  disputeRate: number;
  responseBreakdown: ResponseBreakdown;
  topProducts: Array<{ name: string; count: number }>;
  topIssues: Array<{ name: string; count: number }>;
  industryComparison: CompanyComparison | null;
  dataAsOf: string;
}

interface ReportCardProps {
  companyName: string;
}

export function ReportCard({ companyName }: ReportCardProps) {
  const [data, setData] = useState<ReportCardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    async function fetchCard() {
      try {
        const res = await fetch(
          `/api/company/${encodeURIComponent(companyName)}`
        );
        if (!res.ok) {
          const errData = await res.json().catch(() => ({}));
          throw new Error(errData.error ?? "Failed to load report card");
        }
        const cardData = await res.json();
        if (!cancelled) setData(cardData);
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : "Unknown error");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    fetchCard();
    return () => {
      cancelled = true;
    };
  }, [companyName]);

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-8 w-48 animate-pulse rounded bg-muted" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-24 animate-pulse rounded-xl bg-muted" />
          ))}
        </div>
        <div className="h-40 animate-pulse rounded-xl bg-muted" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-xl border border-dashed p-8 text-center">
        <p className="text-sm text-muted-foreground">{error}</p>
      </div>
    );
  }

  if (!data) return null;

  const timelyPct = Math.round(data.timelyResponseRate * 100);
  const disputePct = Math.round(data.disputeRate * 100);

  return (
    <div className="space-y-6 rounded-xl border bg-card p-6 shadow-sm">
      {/* Header */}
      <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="text-xl font-bold">{data.companyName}</h2>
        <p className="text-sm text-muted-foreground">
          {formatCompactNumber(data.totalComplaints)} total complaints
        </p>
      </div>

      {/* Metrics row */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <MetricCard
          label="Timely Response Rate"
          value={`${timelyPct}%`}
          comparison={data.industryComparison?.timelyResponseVsAvg}
          higherIsBetter={true}
        />
        <MetricCard
          label="Dispute Rate"
          value={`${disputePct}%`}
          comparison={data.industryComparison?.disputeRateVsAvg}
          higherIsBetter={false}
        />
        <MetricCard
          label="Complaint Volume"
          value={formatCompactNumber(data.totalComplaints)}
          percentile={data.industryComparison?.complaintVolumePercentile}
        />
      </div>

      {/* Response breakdown */}
      <div>
        <h3 className="mb-3 text-sm font-semibold">Response Breakdown</h3>
        <div className="space-y-2">
          <BreakdownRow
            label="Closed with explanation"
            count={data.responseBreakdown.closedWithExplanation}
            total={data.totalComplaints}
          />
          <BreakdownRow
            label="Closed with monetary relief"
            count={data.responseBreakdown.closedWithMonetaryRelief}
            total={data.totalComplaints}
          />
          <BreakdownRow
            label="Closed with non-monetary relief"
            count={data.responseBreakdown.closedWithNonMonetaryRelief}
            total={data.totalComplaints}
          />
          <BreakdownRow
            label="Closed without relief"
            count={data.responseBreakdown.closedWithoutRelief}
            total={data.totalComplaints}
          />
          <BreakdownRow
            label="In progress"
            count={data.responseBreakdown.inProgress}
            total={data.totalComplaints}
          />
        </div>
      </div>

      {/* Top products and issues */}
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
        {data.topProducts.length > 0 && (
          <div>
            <h3 className="mb-2 text-sm font-semibold">Top Products</h3>
            <div className="flex flex-wrap gap-2">
              {data.topProducts.map((p) => (
                <Badge key={p.name} variant="secondary">
                  {p.name} ({formatCompactNumber(p.count)})
                </Badge>
              ))}
            </div>
          </div>
        )}
        {data.topIssues.length > 0 && (
          <div>
            <h3 className="mb-2 text-sm font-semibold">Top Issues</h3>
            <div className="flex flex-wrap gap-2">
              {data.topIssues.map((i) => (
                <Badge key={i.name} variant="outline">
                  {i.name} ({formatCompactNumber(i.count)})
                </Badge>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Industry comparison */}
      {data.industryComparison && (
        <div>
          <h3 className="mb-3 text-sm font-semibold">Industry Comparison</h3>
          <div className="space-y-3">
            <ComparisonBar
              label="Timely Response"
              company={timelyPct}
              industry={timelyPct - Math.round(data.industryComparison.timelyResponseVsAvg * 100)}
              unit="%"
              higherIsBetter={true}
            />
            <ComparisonBar
              label="Dispute Rate"
              company={disputePct}
              industry={disputePct - Math.round(data.industryComparison.disputeRateVsAvg * 100)}
              unit="%"
              higherIsBetter={false}
            />
          </div>
        </div>
      )}

      {/* Footer */}
      <p className="text-xs text-muted-foreground">
        Data as of {formatDate(data.dataAsOf)}
      </p>
    </div>
  );
}

function MetricCard({
  label,
  value,
  comparison,
  percentile,
  higherIsBetter,
}: {
  label: string;
  value: string;
  comparison?: number;
  percentile?: number;
  higherIsBetter?: boolean;
}) {
  let indicator: { text: string; color: string } | null = null;

  if (comparison !== undefined) {
    const diff = Math.round(comparison * 100);
    const isGood = higherIsBetter ? diff >= 0 : diff <= 0;
    indicator = {
      text: `${diff >= 0 ? "+" : ""}${diff}% vs avg`,
      color: isGood
        ? "text-green-600 dark:text-green-400"
        : "text-red-600 dark:text-red-400",
    };
  } else if (percentile !== undefined) {
    indicator = {
      text: `${Math.round(percentile)}th percentile`,
      color: "text-muted-foreground",
    };
  }

  return (
    <div className="rounded-xl border bg-card p-4">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="mt-1 text-2xl font-bold">{value}</p>
      {indicator && (
        <p className={`mt-1 text-xs font-medium ${indicator.color}`}>
          {indicator.text}
        </p>
      )}
    </div>
  );
}

function BreakdownRow({
  label,
  count,
  total,
}: {
  label: string;
  count: number;
  total: number;
}) {
  const pct = total > 0 ? (count / total) * 100 : 0;

  return (
    <div className="flex items-center gap-3">
      <span className="w-56 flex-shrink-0 text-xs text-muted-foreground">
        {label}
      </span>
      <div className="flex-1">
        <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
          <div
            className="h-full rounded-full bg-primary"
            style={{ width: `${Math.min(pct, 100)}%` }}
          />
        </div>
      </div>
      <span className="w-16 text-right text-xs font-medium">
        {formatCompactNumber(count)}
      </span>
    </div>
  );
}

function ComparisonBar({
  label,
  company,
  industry,
  unit,
  higherIsBetter,
}: {
  label: string;
  company: number;
  industry: number;
  unit: string;
  higherIsBetter: boolean;
}) {
  const max = Math.max(company, industry, 1);
  const companyPct = (company / max) * 100;
  const industryPct = (industry / max) * 100;
  const isGood = higherIsBetter ? company >= industry : company <= industry;
  const companyColor = isGood
    ? "bg-green-500 dark:bg-green-600"
    : "bg-red-500 dark:bg-red-600";

  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-xs">
        <span className="text-muted-foreground">{label}</span>
        <span className="font-medium">
          Company: {company}{unit} / Avg: {industry}{unit}
        </span>
      </div>
      <div className="flex items-center gap-2">
        <div className="flex-1">
          <div className="relative h-3 w-full overflow-hidden rounded-full bg-muted">
            <div
              className={`absolute left-0 top-0 h-full rounded-full ${companyColor}`}
              style={{ width: `${companyPct}%` }}
            />
            <div
              className="absolute left-0 top-0 h-full rounded-full bg-muted-foreground/30"
              style={{ width: `${industryPct}%` }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
