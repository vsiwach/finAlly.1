"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import type { Question } from "@/features/checkup/lib/questions";
import { AGREEMENT_OPTIONS, FREQUENCY_OPTIONS } from "@/features/checkup/lib/questions";

interface QuestionCardProps {
  question: Question;
  questionNumber: number;
  onAnswer: (value: number) => void;
}

export function QuestionCard({ question, questionNumber, onAnswer }: QuestionCardProps) {
  const [selected, setSelected] = useState<number | null>(null);

  const options =
    question.responseType === "agreement" ? AGREEMENT_OPTIONS : FREQUENCY_OPTIONS;

  const prompt =
    question.responseType === "agreement"
      ? "How well does this statement describe you or your situation?"
      : "How often does this statement apply to you?";

  function handleSelect(value: number) {
    setSelected(value);
    // Brief delay for visual feedback before advancing
    setTimeout(() => onAnswer(value), 200);
  }

  return (
    <div
      key={questionNumber}
      className="animate-in fade-in slide-in-from-bottom-4 mx-auto w-full max-w-lg duration-400"
    >
      <p className="mb-2 text-sm font-medium text-muted-foreground">{prompt}</p>
      <h2 className="mb-8 text-xl font-semibold leading-relaxed text-foreground sm:text-2xl">
        {question.text}
      </h2>

      <div className="flex flex-col gap-3">
        {options.map((option) => (
          <Button
            key={option.value}
            variant={selected === option.value ? "default" : "outline"}
            className="h-auto justify-start px-6 py-4 text-left text-base"
            onClick={() => handleSelect(option.value)}
          >
            {option.label}
          </Button>
        ))}
      </div>
    </div>
  );
}
