"use client";

import { MessageSquare } from "lucide-react";

interface SuggestedQuestionsProps {
  questions?: string[];
  onSelect: (question: string) => void;
}

const DEFAULT_QUESTIONS = [
  "What are my rights if a debt collector contacts me?",
  "How do I dispute an error on my credit report?",
  "What should I know before getting a mortgage?",
];

export function SuggestedQuestions({
  questions = DEFAULT_QUESTIONS,
  onSelect,
}: SuggestedQuestionsProps) {
  return (
    <div className="flex flex-col items-center gap-6 px-4 py-12">
      <div className="text-center">
        <MessageSquare className="mx-auto h-10 w-10 text-brand-600 dark:text-brand-400" />
        <h2 className="mt-3 text-lg font-semibold text-foreground">
          Ask your financial advocate
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Get answers grounded in CFPB data. No financial advice, just the
          facts.
        </p>
      </div>
      <div className="flex max-w-lg flex-wrap justify-center gap-2">
        {questions.map((q) => (
          <button
            key={q}
            onClick={() => onSelect(q)}
            className="rounded-full border border-border bg-card px-4 py-2 text-sm text-foreground transition-colors hover:border-brand-400 hover:bg-accent/50"
          >
            {q}
          </button>
        ))}
      </div>
    </div>
  );
}
