/**
 * CFPB complaint portal submission steps.
 * Guides users through the 5-step CFPB complaint form with pre-filled data.
 */

export interface PortalStep {
  step: number;
  title: string;
  description: string;
  tips: string[];
  fields: string[];
}

export const PORTAL_STEPS: PortalStep[] = [
  {
    step: 1,
    title: "Select product",
    description:
      "Choose the financial product or service your complaint is about from the CFPB dropdown menu.",
    tips: [
      "Select the product category that best matches your issue",
      "If unsure, the pre-filled suggestion below is based on the type of issue detected",
      "You can also select a sub-product for more specific categorization",
    ],
    fields: ["product", "subProduct"],
  },
  {
    step: 2,
    title: "Describe the issue",
    description:
      "Paste your complaint narrative into the CFPB form. You can also select an issue type from their dropdown.",
    tips: [
      "Copy the narrative from the editor above and paste it into the CFPB text field",
      "Keep it factual and specific with dates and amounts",
      "The narrative should be under 3,900 characters",
      "Select the closest issue category from the CFPB dropdown",
    ],
    fields: ["narrative", "issueCategory"],
  },
  {
    step: 3,
    title: "Publication consent",
    description:
      "Choose whether to publish your complaint narrative on the CFPB Consumer Complaint Database.",
    tips: [
      "Publishing helps other consumers identify patterns",
      "Your personal information is never published regardless of choice",
      "Published narratives help the CFPB track systemic issues",
      "You can choose to publish with or without your narrative",
    ],
    fields: ["consent"],
  },
  {
    step: 4,
    title: "Company information",
    description:
      "Enter the name of the financial company your complaint is about.",
    tips: [
      "Use the official company name (the pre-filled value comes from your account data)",
      "The CFPB will forward your complaint to this company",
      "Companies have 15 days to respond to CFPB complaints",
    ],
    fields: ["companyName"],
  },
  {
    step: 5,
    title: "Personal information",
    description:
      "Enter your contact information so the company can respond to your complaint.",
    tips: [
      "Use the email address you want the response sent to",
      "Providing your phone number is optional but can speed up resolution",
      "Your information is shared with the company but not published",
    ],
    fields: ["name", "email", "phone", "address"],
  },
];

/**
 * Build pre-filled data for each portal step from a complaint record.
 */
export function buildPortalStepData(complaint: {
  companyName: string;
  product: string;
  subProduct?: string | null;
  issueCategory?: string | null;
  narrative: string;
  suggestedResolution?: string | null;
}): Array<{
  step: number;
  values: Record<string, string>;
}> {
  return [
    {
      step: 1,
      values: {
        product: complaint.product,
        ...(complaint.subProduct ? { subProduct: complaint.subProduct } : {}),
      },
    },
    {
      step: 2,
      values: {
        narrative: complaint.narrative,
        ...(complaint.issueCategory
          ? { issueCategory: complaint.issueCategory }
          : {}),
      },
    },
    {
      step: 3,
      values: {
        consent: "Consent to publish with narrative",
      },
    },
    {
      step: 4,
      values: {
        companyName: complaint.companyName,
      },
    },
    {
      step: 5,
      values: {
        // Personal info is not pre-filled from complaint data
        note: "Enter your contact information for the company response",
      },
    },
  ];
}
