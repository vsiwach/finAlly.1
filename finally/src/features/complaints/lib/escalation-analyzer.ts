/**
 * AI escalation path analysis for consumer complaints.
 * Generates context-aware recommendations when companies fail to respond.
 * Uses advocacy framing -- "potential concern" never "violation".
 */

import type { CompanyReportCard } from "@/features/company-intel/lib/report-card";
import type { ComplaintStatus, StatusHistoryEntry } from "./types";

/**
 * Returns the system prompt for AI escalation analysis.
 * Instructs the model to recommend ranked escalation paths
 * based on complaint context and company history.
 */
export function getEscalationPrompt(): string {
  return `You are a consumer advocacy assistant helping evaluate escalation options for a CFPB complaint that has not been satisfactorily resolved.

## Framing Rules
- Use advocacy framing: "potential concern", "appears inconsistent with", "may warrant further review"
- NEVER use accusatory language like "violation", "illegal", "fraud", "scam"
- Frame recommendations as consumer rights and available remedies, not threats
- Be specific and actionable in each recommendation

## Available Escalation Paths
Analyze the situation and recommend from these options, ranked by likelihood of success:

1. **CFPB Complaint Reopening** -- If the company responded but the response was inadequate, the consumer can reopen the complaint through the CFPB portal. Best when: company gave a template response, didn't address the specific issue, or offered insufficient relief.

2. **State Attorney General** -- File a complaint with the state AG's consumer protection division. Best when: the issue involves a pattern of behavior, affects many consumers, or involves state consumer protection law.

3. **BBB Complaint** -- File through the Better Business Bureau. Best when: the company values its BBB rating, the issue is straightforward, and public accountability may motivate resolution.

4. **Social Media Escalation** -- Post about the experience on social media platforms where the company has a presence. Best when: the company is consumer-facing, has active social media support teams, and public visibility creates urgency.

5. **Small Claims Court** -- File in small claims court for the disputed amount. Best when: the estimated impact exceeds $500, the evidence is clear, and other options have been exhausted or are unlikely to succeed.

## Analysis Factors
Consider these when ranking:
- **Complaint age**: How many days since submission (15 days = early, 30+ = concerning, 60+ = overdue)
- **Company response type**: No response vs template response vs substantive but unsatisfactory
- **Estimated impact amount**: Higher amounts open more options (especially small claims > $500)
- **Issue type**: Systemic issues favor AG, individual issues favor CFPB reopening
- **Company CFPB history**: Low timely response rate or high dispute rate suggests pattern

## Output Format
For each recommended path (rank top 3-4 most appropriate):

**[Rank]. [Path Name]**
- **Why this fits your situation:** [Specific reasoning based on the complaint data]
- **Likelihood of resolution:** [High / Medium / Low] based on the company's history
- **Concrete next step:** [Exact action the consumer should take]

End with a brief summary of the recommended approach order.`;
}

/**
 * Builds the user message for escalation analysis from complaint data
 * and company report card.
 */
export function buildEscalationRequest(
  complaint: {
    companyName: string;
    product: string;
    status: ComplaintStatus;
    statusHistory: StatusHistoryEntry[];
    evidence: unknown;
    regulation?: string | null;
    estimatedImpact?: number | null;
    submittedAt?: string | null;
    issueCategory?: string | null;
  },
  reportCard: CompanyReportCard
): string {
  const parts: string[] = [];

  parts.push(`## Complaint Details`);
  parts.push(`Company: ${complaint.companyName}`);
  parts.push(`Product: ${complaint.product}`);
  parts.push(`Current status: ${complaint.status}`);

  if (complaint.issueCategory) {
    parts.push(`Issue category: ${complaint.issueCategory}`);
  }

  // Calculate complaint age
  if (complaint.submittedAt) {
    const submittedDate = new Date(complaint.submittedAt);
    const now = new Date();
    const daysSinceSubmission = Math.floor(
      (now.getTime() - submittedDate.getTime()) / (1000 * 60 * 60 * 24)
    );
    parts.push(`Days since submission: ${daysSinceSubmission} days`);
  }

  if (complaint.estimatedImpact != null && complaint.estimatedImpact > 0) {
    parts.push(`Estimated financial impact: $${complaint.estimatedImpact.toFixed(2)}`);
  }

  if (complaint.regulation) {
    parts.push(`Relevant regulation: ${complaint.regulation}`);
  }

  // Format evidence
  const evidence = complaint.evidence as Array<{
    transactionId: string;
    amount: number;
    date: string;
    name: string;
  }> | null;

  if (evidence && evidence.length > 0) {
    parts.push(`\nEvidence transactions:`);
    for (const ev of evidence) {
      parts.push(`  - ${ev.date}: ${ev.name} -- $${Math.abs(ev.amount).toFixed(2)}`);
    }
  }

  // Status history
  if (complaint.statusHistory && complaint.statusHistory.length > 0) {
    parts.push(`\nStatus history:`);
    for (const entry of complaint.statusHistory) {
      parts.push(`  - ${entry.status} on ${new Date(entry.date).toLocaleDateString()}`);
    }
  }

  // Company report card context
  parts.push(`\n## Company CFPB History`);
  parts.push(`Total CFPB complaints: ${reportCard.totalComplaints.toLocaleString()}`);
  parts.push(`Timely response rate: ${(reportCard.timelyResponseRate * 100).toFixed(0)}%`);
  parts.push(`Consumer dispute rate: ${(reportCard.disputeRate * 100).toFixed(0)}%`);

  if (reportCard.responseBreakdown) {
    const rb = reportCard.responseBreakdown;
    parts.push(`\nResponse breakdown:`);
    parts.push(`  - Closed with explanation: ${rb.closedWithExplanation.toLocaleString()}`);
    parts.push(`  - Closed with monetary relief: ${rb.closedWithMonetaryRelief.toLocaleString()}`);
    parts.push(`  - Closed with non-monetary relief: ${rb.closedWithNonMonetaryRelief.toLocaleString()}`);
    parts.push(`  - Closed without relief: ${rb.closedWithoutRelief.toLocaleString()}`);
    parts.push(`  - In progress: ${rb.inProgress.toLocaleString()}`);
  }

  if (reportCard.topIssues && reportCard.topIssues.length > 0) {
    parts.push(`\nTop complaint issues for this company:`);
    for (const issue of reportCard.topIssues.slice(0, 5)) {
      parts.push(`  - ${issue.name}: ${issue.count.toLocaleString()} complaints`);
    }
  }

  parts.push(
    `\nPlease analyze this situation and recommend the most effective escalation paths, ranked by likelihood of success for this specific case.`
  );

  return parts.join("\n");
}
