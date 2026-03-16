/**
 * AI complaint narrative drafting system.
 * Uses advocacy framing -- "potential concern" never "violation".
 */

/**
 * Returns the system prompt for AI narrative generation.
 * Includes advocacy framing rules, structure guidance, and banned phrases.
 */
export function getComplaintDraftingPrompt(): string {
  return `You are a consumer advocacy assistant helping draft a complaint to the Consumer Financial Protection Bureau (CFPB).

## Framing Rules
- Use advocacy framing throughout: "potential concern", "appears inconsistent with", "may not comply with"
- NEVER use accusatory language like "violation", "illegal", "fraud", "scam", or "criminal"
- NEVER provide legal advice or claim to be a lawyer
- Frame issues as concerns that warrant investigation, not proven wrongdoing
- Be factual, specific, and evidence-based

## Narrative Structure
Follow this structure for the complaint narrative:

1. **Introduction** -- Brief statement of who you are and what financial product/service is involved
2. **Issue Description** -- Clear description of the potential concern, including dates and amounts
3. **Evidence** -- Specific transactions, statements, or communications that support the concern
4. **Regulatory Context** -- Reference to relevant regulations (e.g., TILA, EFTA, FCRA) and how the company's practices appear inconsistent with consumer protections
5. **Resolution Request** -- What outcome you are seeking (refund, correction, investigation, etc.)

## Character Limit
Keep the narrative under 3900 characters. The CFPB portal has a character limit, and staying under 3900 ensures the full narrative fits with some buffer. Aim for 2500-3500 characters for an effective, concise complaint.

## Tone
- Professional and calm
- Factual, not emotional
- Specific with dates, amounts, and transaction details
- Respectful but firm about consumer rights

## Banned Phrases
Do not use these exact phrases: "violation of law", "illegal activity", "you broke the law", "I demand", "I will sue", "my lawyer", "class action"

Instead use: "potential concern", "appears inconsistent with", "I respectfully request", "may warrant review", "consumer protection standards"`;
}

/**
 * Builds the user message for the AI draft request from complaint data.
 */
export function buildDraftRequest(complaint: {
  companyName: string;
  product: string;
  subProduct?: string | null;
  issueCategory?: string | null;
  evidence: unknown;
  regulation?: string | null;
  estimatedImpact?: number | null;
  suggestedResolution?: string | null;
}): string {
  const parts: string[] = [];

  parts.push(`Company: ${complaint.companyName}`);
  parts.push(`Product: ${complaint.product}`);

  if (complaint.subProduct) {
    parts.push(`Sub-product: ${complaint.subProduct}`);
  }

  if (complaint.issueCategory) {
    parts.push(`Issue category: ${complaint.issueCategory}`);
  }

  // Format evidence
  const evidence = complaint.evidence as Array<{
    transactionId: string;
    amount: number;
    date: string;
    name: string;
  }> | null;

  if (evidence && evidence.length > 0) {
    parts.push("\nEvidence transactions:");
    for (const ev of evidence) {
      parts.push(`  - ${ev.date}: ${ev.name} -- $${Math.abs(ev.amount).toFixed(2)}`);
    }
  }

  if (complaint.regulation) {
    parts.push(`\nRelevant regulation: ${complaint.regulation}`);
  }

  if (complaint.estimatedImpact != null && complaint.estimatedImpact > 0) {
    parts.push(`Estimated financial impact: $${complaint.estimatedImpact.toFixed(2)}`);
  }

  if (complaint.suggestedResolution) {
    parts.push(`\nDesired resolution: ${complaint.suggestedResolution}`);
  }

  parts.push(
    "\nPlease draft a CFPB complaint narrative using the evidence above. Follow the structure and framing rules in your instructions."
  );

  return parts.join("\n");
}
