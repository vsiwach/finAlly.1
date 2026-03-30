"use client";

import { useEffect, useState } from "react";
import { FileText, Receipt, MessageSquare } from "lucide-react";
import type { StepComponentProps } from "../../lib/types";

interface RelatedTransaction {
  id: string;
  name: string;
  amount: number;
  date: string;
  merchantName: string | null;
}

const EVIDENCE_TYPES = [
  { id: "transaction_records", label: "Transaction records", icon: Receipt },
  { id: "fee_patterns", label: "Fee patterns", icon: FileText },
  { id: "communication", label: "Communication with company", icon: MessageSquare },
];

export function GatherEvidence({
  stepData,
  onStepDataChange,
  workflowMetadata,
  isReadOnly,
}: StepComponentProps) {
  const [relatedTxns, setRelatedTxns] = useState<RelatedTransaction[]>([]);
  const [loading, setLoading] = useState(true);

  const evidence = (stepData.evidence as Record<string, unknown>[]) ?? [];
  const notes = (stepData.notes as string) ?? "";
  const evidenceTypes = (stepData.evidenceTypes as string[]) ?? [];
  const merchant = (stepData.merchant as string) ?? (workflowMetadata.merchant as string) ?? "";

  useEffect(() => {
    async function fetchRelated() {
      try {
        if (!merchant) return;
        const res = await fetch(
          `/api/plaid/transactions?search=${encodeURIComponent(merchant)}&limit=10`
        );
        if (res.ok) {
          const data = await res.json();
          setRelatedTxns(data.transactions ?? []);
        }
      } catch {
        // No related transactions available
      } finally {
        setLoading(false);
      }
    }
    fetchRelated();
  }, [merchant]);

  function handleNotesChange(value: string) {
    onStepDataChange({
      ...stepData,
      notes: value,
    });
  }

  function handleToggleEvidenceType(typeId: string) {
    const current = [...evidenceTypes];
    const idx = current.indexOf(typeId);
    if (idx >= 0) {
      current.splice(idx, 1);
    } else {
      current.push(typeId);
    }
    onStepDataChange({
      ...stepData,
      evidenceTypes: current,
    });
  }

  function handleToggleTransaction(txn: RelatedTransaction) {
    const current = [...evidence];
    const idx = current.findIndex((e) => (e as Record<string, unknown>).id === txn.id);
    if (idx >= 0) {
      current.splice(idx, 1);
    } else {
      current.push({
        id: txn.id,
        name: txn.name,
        amount: txn.amount,
        date: txn.date,
        merchantName: txn.merchantName,
      });
    }
    onStepDataChange({
      ...stepData,
      evidence: current,
    });
  }

  const selectedTxnIds = new Set(evidence.map((e) => (e as Record<string, unknown>).id as string));

  return (
    <div className="space-y-5">
      {/* Pre-populated evidence from previous step */}
      {(!!stepData.issueTitle || stepData.amount != null) && (
        <div className="rounded-lg border bg-muted/30 p-4">
          <p className="text-sm font-medium">Dispute Summary</p>
          <div className="mt-2 grid grid-cols-2 gap-2 text-sm">
            {!!stepData.issueTitle && (
              <>
                <span className="text-muted-foreground">Issue:</span>
                <span>{String(stepData.issueTitle)}</span>
              </>
            )}
            {stepData.amount != null && (
              <>
                <span className="text-muted-foreground">Amount:</span>
                <span className="font-medium text-red-600 dark:text-red-400">
                  ${Number(stepData.amount).toFixed(2)}
                </span>
              </>
            )}
            {merchant && (
              <>
                <span className="text-muted-foreground">Company:</span>
                <span>{merchant}</span>
              </>
            )}
          </div>
        </div>
      )}

      {/* Related transactions from Plaid */}
      {!loading && relatedTxns.length > 0 && (
        <div>
          <p className="text-sm font-medium">
            Related Transactions from {merchant}
          </p>
          <p className="mb-2 text-xs text-muted-foreground">
            Select any additional transactions to include as evidence
          </p>
          <div className="max-h-48 space-y-2 overflow-y-auto">
            {relatedTxns.map((txn) => (
              <button
                key={txn.id}
                onClick={() => !isReadOnly && handleToggleTransaction(txn)}
                disabled={isReadOnly}
                className={`flex w-full items-center justify-between rounded-md border p-3 text-left text-sm transition-colors ${
                  selectedTxnIds.has(txn.id)
                    ? "border-primary bg-primary/5"
                    : "hover:bg-muted/50"
                } disabled:cursor-not-allowed disabled:opacity-60`}
              >
                <div>
                  <p className="font-medium">{txn.name}</p>
                  <p className="text-xs text-muted-foreground">{txn.date}</p>
                </div>
                <span className="font-medium">
                  ${Math.abs(txn.amount).toFixed(2)}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {loading && merchant && (
        <div className="space-y-2">
          {[1, 2].map((i) => (
            <div key={i} className="h-14 animate-pulse rounded-md bg-muted" />
          ))}
        </div>
      )}

      {/* Evidence types checklist */}
      <div>
        <p className="text-sm font-medium">Evidence Types</p>
        <p className="mb-2 text-xs text-muted-foreground">
          Check the types of evidence you have
        </p>
        <div className="space-y-2">
          {EVIDENCE_TYPES.map((type) => {
            const Icon = type.icon;
            return (
              <label
                key={type.id}
                className={`flex cursor-pointer items-center gap-3 rounded-md border p-3 transition-colors ${
                  evidenceTypes.includes(type.id)
                    ? "border-primary bg-primary/5"
                    : "hover:bg-muted/50"
                } ${isReadOnly ? "cursor-not-allowed opacity-60" : ""}`}
              >
                <input
                  type="checkbox"
                  checked={evidenceTypes.includes(type.id)}
                  onChange={() => handleToggleEvidenceType(type.id)}
                  disabled={isReadOnly}
                  className="h-4 w-4 rounded border-gray-300"
                />
                <Icon className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm">{type.label}</span>
              </label>
            );
          })}
        </div>
      </div>

      {/* Notes textarea */}
      <div>
        <label className="text-sm font-medium">What happened?</label>
        <p className="mb-1 text-xs text-muted-foreground">
          Describe the issue in your own words. Include dates, amounts, and any
          communication with the company.
        </p>
        <textarea
          value={notes}
          onChange={(e) => handleNotesChange(e.target.value)}
          disabled={isReadOnly}
          rows={4}
          placeholder="I noticed an unauthorized charge on my account on..."
          className="w-full rounded-md border bg-background px-3 py-2 text-sm disabled:opacity-60"
        />
      </div>
    </div>
  );
}
