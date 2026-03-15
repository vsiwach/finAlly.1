/**
 * CFPB Financial Well-Being Scale - 10-Item Questionnaire
 * Source: https://www.consumerfinance.gov/consumer-tools/financial-well-being/
 */

export interface Question {
  id: number;
  text: string;
  responseType: "agreement" | "frequency";
  isReverseCoded: boolean;
}

export const AGREEMENT_OPTIONS = [
  { label: "Completely", value: 4 },
  { label: "Very well", value: 3 },
  { label: "Somewhat", value: 2 },
  { label: "Very little", value: 1 },
  { label: "Not at all", value: 0 },
] as const;

export const FREQUENCY_OPTIONS = [
  { label: "Always", value: 4 },
  { label: "Often", value: 3 },
  { label: "Sometimes", value: 2 },
  { label: "Rarely", value: 1 },
  { label: "Never", value: 0 },
] as const;

/**
 * The 10 CFPB Financial Well-Being Scale questions.
 *
 * Part 1 (Q1-Q6): "How well does this statement describe you or your situation?"
 * Part 2 (Q7-Q10): "How often does this statement apply to you?"
 *
 * Reverse-coded items (3, 5, 6, 7, 9, 10): Negatively framed questions
 * where higher agreement/frequency indicates LOWER well-being.
 */
export const QUESTIONS: Question[] = [
  // Part 1: Agreement scale
  {
    id: 1,
    text: "I could handle a major unexpected expense",
    responseType: "agreement",
    isReverseCoded: false,
  },
  {
    id: 2,
    text: "I am securing my financial future",
    responseType: "agreement",
    isReverseCoded: false,
  },
  {
    id: 3,
    text: "Because of my money situation, I feel like I will never have the things I want in life",
    responseType: "agreement",
    isReverseCoded: true,
  },
  {
    id: 4,
    text: "I can enjoy life because of the way I'm managing my money",
    responseType: "agreement",
    isReverseCoded: false,
  },
  {
    id: 5,
    text: "I am just getting by financially",
    responseType: "agreement",
    isReverseCoded: true,
  },
  {
    id: 6,
    text: "I am concerned that the money I have or will save won't last",
    responseType: "agreement",
    isReverseCoded: true,
  },

  // Part 2: Frequency scale
  {
    id: 7,
    text: "Giving a gift for a wedding, birthday or other occasion would put a strain on my finances for the month",
    responseType: "frequency",
    isReverseCoded: true,
  },
  {
    id: 8,
    text: "I have money left over at the end of the month",
    responseType: "frequency",
    isReverseCoded: false,
  },
  {
    id: 9,
    text: "I am behind with my finances",
    responseType: "frequency",
    isReverseCoded: true,
  },
  {
    id: 10,
    text: "My finances control my life",
    responseType: "frequency",
    isReverseCoded: true,
  },
];
