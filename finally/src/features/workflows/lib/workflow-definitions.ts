import type { WorkflowType, WorkflowDefinition } from "./types";

export const WORKFLOW_DEFINITIONS: Record<WorkflowType, WorkflowDefinition> = {
  dispute: {
    type: "dispute",
    title: "Dispute a Charge",
    description:
      "Walk through identifying, documenting, and resolving a problematic charge or fee on your account.",
    icon: "Shield",
    steps: [
      {
        id: "select-charge",
        name: "Select Charge",
        description: "Identify the charge or fee you want to dispute",
        required: true,
        tipText:
          "Start by selecting the specific transaction. If you have connected accounts, we can show your recent charges automatically.",
        cfpbArticleUrl:
          "https://www.consumerfinance.gov/ask-cfpb/what-is-a-billing-error-en-54/",
        component: "SelectCharge",
      },
      {
        id: "gather-evidence",
        name: "Gather Evidence",
        description: "Collect supporting documentation for your dispute",
        required: true,
        tipText:
          "Strong evidence improves your chances. Include transaction records, correspondence, and any terms that were violated.",
        cfpbArticleUrl:
          "https://www.consumerfinance.gov/ask-cfpb/how-do-i-dispute-a-charge-on-my-credit-card-bill-en-1343/",
        component: "GatherEvidence",
      },
      {
        id: "review-case",
        name: "Review Case",
        description: "Review your dispute case before taking action",
        required: true,
        tipText:
          "Double-check all the details. A clear, well-organized case is more likely to be resolved in your favor.",
        cfpbArticleUrl:
          "https://www.consumerfinance.gov/ask-cfpb/what-should-i-include-in-my-complaint-letter-to-a-business-en-1567/",
        component: "ReviewCase",
      },
      {
        id: "take-action",
        name: "Take Action",
        description:
          "File your dispute with the company and/or a CFPB complaint",
        required: true,
        tipText:
          "You can dispute directly with your bank and file a CFPB complaint simultaneously. Companies often respond faster when a CFPB complaint is on file.",
        cfpbArticleUrl:
          "https://www.consumerfinance.gov/complaint/",
        component: "TakeAction",
      },
    ],
  },

  credit_card: {
    type: "credit_card",
    title: "Find a Better Credit Card",
    description:
      "Compare credit cards based on your spending habits and find options with lower fees and better terms.",
    icon: "CreditCard",
    steps: [
      {
        id: "assess-needs",
        name: "Assess Needs",
        description: "Understand your current credit card situation",
        required: true,
        tipText:
          "We look at your current cards and spending patterns to understand what matters most to you.",
        cfpbArticleUrl:
          "https://www.consumerfinance.gov/ask-cfpb/what-is-a-credit-card-en-1565/",
        component: "AssessNeeds",
      },
      {
        id: "set-preferences",
        name: "Set Preferences",
        description: "Tell us what features matter most to you",
        required: true,
        tipText:
          "Prioritize what matters: low APR, no annual fee, rewards, or balance transfer options. There is no single best card -- it depends on how you use it.",
        cfpbArticleUrl:
          "https://www.consumerfinance.gov/ask-cfpb/how-do-i-shop-for-a-credit-card-en-1299/",
        component: "SetPreferences",
      },
      {
        id: "compare-cards",
        name: "Compare Cards",
        description: "Side-by-side comparison of recommended cards",
        required: true,
        tipText:
          "These recommendations are ranked by consumer outcomes from CFPB data, not by affiliate commissions or paid placements.",
        cfpbArticleUrl:
          "https://www.consumerfinance.gov/ask-cfpb/what-should-i-look-for-when-shopping-for-a-credit-card-en-7/",
        component: "CompareCards",
      },
      {
        id: "review-selection",
        name: "Review Selection",
        description: "Review your top picks and next steps",
        required: true,
        tipText:
          "Before applying, review the full terms. Pay attention to the Schumer Box which summarizes key costs.",
        cfpbArticleUrl:
          "https://www.consumerfinance.gov/ask-cfpb/what-is-a-schumer-box-en-44/",
        component: "ReviewSelection",
      },
    ],
  },

  mortgage: {
    type: "mortgage",
    title: "Mortgage Readiness Check",
    description:
      "Assess your readiness for a mortgage, explore market conditions, and create a personalized action plan.",
    icon: "Home",
    steps: [
      {
        id: "assess-readiness",
        name: "Assess Readiness",
        description: "Evaluate your financial readiness for a mortgage",
        required: true,
        tipText:
          "We calculate your debt-to-income ratio and estimate what you can afford. Lenders typically look for a DTI below 43%.",
        cfpbArticleUrl:
          "https://www.consumerfinance.gov/ask-cfpb/how-do-i-know-when-im-ready-to-buy-a-home-en-2007/",
        component: "AssessReadiness",
      },
      {
        id: "explore-market",
        name: "Explore Market",
        description: "See current mortgage rates and market benchmarks",
        required: true,
        tipText:
          "HMDA data helps you understand what rates others in your area are getting. This empowers you to negotiate better terms.",
        cfpbArticleUrl:
          "https://www.consumerfinance.gov/ask-cfpb/what-is-a-mortgage-interest-rate-en-100/",
        component: "ExploreMarket",
      },
      {
        id: "review-profile",
        name: "Review Profile",
        description: "See your complete mortgage readiness profile",
        required: true,
        tipText:
          "Compare your financial profile against typical mortgage requirements. Identify areas to strengthen before applying.",
        cfpbArticleUrl:
          "https://www.consumerfinance.gov/owning-a-home/process/prepare/",
        component: "ReviewProfile",
      },
      {
        id: "next-steps",
        name: "Next Steps",
        description: "Your personalized mortgage action plan",
        required: true,
        tipText:
          "A clear plan helps you stay on track. Focus on the items that will have the biggest impact on your mortgage readiness.",
        cfpbArticleUrl:
          "https://www.consumerfinance.gov/owning-a-home/",
        component: "NextSteps",
      },
    ],
  },
};

export function getWorkflowDefinition(
  type: WorkflowType
): WorkflowDefinition {
  return WORKFLOW_DEFINITIONS[type];
}

export const WORKFLOW_LIST: WorkflowDefinition[] = Object.values(
  WORKFLOW_DEFINITIONS
);
