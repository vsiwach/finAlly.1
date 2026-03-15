import { QUESTIONS } from "./questions";

export interface Insight {
  title: string;
  description: string;
  cfpbArticleQuery: string;
  priority: number;
}

/**
 * Insight templates keyed by question ID.
 *
 * Only questions that map to actionable CFPB guidance are included.
 * Reverse-coded items: a HIGH raw response (3-4) means the user struggles.
 * Positive items: a LOW raw response (0-1) means the user struggles.
 *
 * Descriptions are intentionally non-preachy: no "you should", "you must",
 * or "you need to". Instead, they acknowledge the situation and point to
 * resources other consumers have found helpful.
 */
const INSIGHT_TEMPLATES: Record<
  number,
  { title: string; description: string; cfpbArticleQuery: string }
> = {
  1: {
    title: "Emergency Preparedness",
    description:
      "Your responses suggest unexpected expenses may be a challenge. CFPB has resources on building an emergency fund.",
    cfpbArticleQuery: "emergency fund savings",
  },
  3: {
    title: "Financial Goals",
    description:
      "Feeling limited by finances is common. Here are strategies consumers use to work toward their goals.",
    cfpbArticleQuery: "financial goals planning",
  },
  5: {
    title: "Financial Stability",
    description:
      "Many consumers find ways to move beyond just getting by. CFPB offers guidance on strengthening your financial foundation.",
    cfpbArticleQuery: "financial stability budgeting",
  },
  6: {
    title: "Long-term Security",
    description:
      "Concerns about savings lasting are widespread. Explore what CFPB suggests about financial planning.",
    cfpbArticleQuery: "long term savings planning",
  },
  7: {
    title: "Monthly Cash Flow",
    description:
      "When gifts strain your budget, it may signal tight monthly cash flow. Here are approaches other consumers have found helpful.",
    cfpbArticleQuery: "monthly budget cash flow",
  },
  9: {
    title: "Getting Current",
    description:
      "Falling behind financially is stressful but recoverable. CFPB has step-by-step resources.",
    cfpbArticleQuery: "debt recovery getting current",
  },
  10: {
    title: "Financial Control",
    description:
      "When finances feel controlling, small steps can shift the balance. Explore CFPB guidance on taking charge.",
    cfpbArticleQuery: "financial control manage money",
  },
};

/**
 * Generate personalized insight cards based on assessment responses.
 *
 * Analyzes each question's coded response to identify weak areas,
 * then returns the top 2-3 insights sorted by priority (weakest first).
 *
 * @param responses - Array of 10 raw response values (0-4)
 * @param score - The IRT-scaled score (14-95), used to avoid insights for high scorers
 * @returns Array of 0-3 Insight objects
 */
export function generateInsights(responses: number[], score: number): Insight[] {
  // High scorers don't need improvement insights
  if (score >= 80) {
    return [];
  }

  const weakAreas: { questionId: number; codedValue: number }[] = [];

  for (let i = 0; i < responses.length; i++) {
    const question = QUESTIONS[i];
    const raw = responses[i];

    // Compute coded value (after reverse coding)
    const coded = question.isReverseCoded ? 4 - raw : raw;

    // A coded value of 0 or 1 indicates a weak area
    if (coded <= 1 && INSIGHT_TEMPLATES[question.id]) {
      weakAreas.push({ questionId: question.id, codedValue: coded });
    }
  }

  // Sort by coded value ascending (weakest first), then by question ID for stability
  weakAreas.sort((a, b) => {
    if (a.codedValue !== b.codedValue) return a.codedValue - b.codedValue;
    return a.questionId - b.questionId;
  });

  // Return top 2-3 insights
  const maxInsights = Math.min(3, weakAreas.length);
  return weakAreas.slice(0, maxInsights).map((area, index) => {
    const template = INSIGHT_TEMPLATES[area.questionId];
    return {
      title: template.title,
      description: template.description,
      cfpbArticleQuery: template.cfpbArticleQuery,
      priority: index + 1,
    };
  });
}
