"use client";

import { useState } from "react";
import { CompanySearch } from "@/features/company-intel/components/CompanySearch";
import { ReportCard } from "@/features/company-intel/components/ReportCard";
import { InstitutionScores } from "@/features/company-intel/components/InstitutionScores";
import { Building2 } from "lucide-react";

export default function CompanyPage() {
  const [selectedCompany, setSelectedCompany] = useState<string | null>(null);

  function handleSelectCompany(name: string) {
    setSelectedCompany(name);
  }

  return (
    <div className="col-span-full space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight">
          Company Report Cards
        </h1>
        <p className="text-sm text-muted-foreground">
          Look up any company's CFPB complaint track record or see scores for
          your connected institutions
        </p>
      </div>

      {/* Info banner */}
      <div className="flex items-start gap-3 rounded-lg border bg-muted/30 px-4 py-3">
        <Building2 className="mt-0.5 h-5 w-5 flex-shrink-0 text-primary" />
        <p className="text-sm text-muted-foreground">
          Data sourced from the CFPB Consumer Complaint Database. Complaint
          volume alone does not indicate wrongdoing -- larger companies
          naturally receive more complaints.
        </p>
      </div>

      {/* Company search */}
      <div>
        <h2 className="mb-3 text-lg font-semibold">Search Companies</h2>
        <CompanySearch onSelect={handleSelectCompany} />
      </div>

      {/* Selected company report card */}
      {selectedCompany && (
        <div>
          <ReportCard companyName={selectedCompany} />
        </div>
      )}

      {/* Connected institutions scores */}
      <div>
        <h2 className="mb-3 text-lg font-semibold">Your Institutions</h2>
        <InstitutionScores onViewReport={handleSelectCompany} />
      </div>
    </div>
  );
}
