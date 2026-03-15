"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { QUESTIONS } from "@/features/checkup/lib/questions";
import { submitAssessment } from "@/features/checkup/actions/submit-assessment";
import { ProgressBar } from "./progress-bar";
import { QuestionCard } from "./question-card";

type AgeGroup = "18-61" | "62+";
type Phase = "age-select" | "questions" | "submitting";

export function AssessmentFlow() {
  const router = useRouter();
  const [phase, setPhase] = useState<Phase>("age-select");
  const [ageGroup, setAgeGroup] = useState<AgeGroup | null>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [responses, setResponses] = useState<number[]>([]);
  const [isPending, startTransition] = useTransition();

  function handleAgeSelect(group: AgeGroup) {
    setAgeGroup(group);
    setPhase("questions");
  }

  function handleAnswer(value: number) {
    const newResponses = [...responses, value];
    setResponses(newResponses);

    if (currentIndex < QUESTIONS.length - 1) {
      setCurrentIndex(currentIndex + 1);
    } else {
      // Last question answered -- submit
      setPhase("submitting");
      startTransition(async () => {
        try {
          const result = await submitAssessment(newResponses, ageGroup!);
          // Store result in sessionStorage for results page
          sessionStorage.setItem("checkup-result", JSON.stringify(result));
          router.push("/checkup/results");
        } catch {
          // On error, still navigate with the data we have
          sessionStorage.setItem(
            "checkup-result",
            JSON.stringify({
              id: null,
              score: 0,
              rawScore: 0,
              insights: [],
              saved: false,
              error: true,
            })
          );
          router.push("/checkup/results");
        }
      });
    }
  }

  // Age selection screen
  if (phase === "age-select") {
    return (
      <div className="mx-auto flex w-full max-w-lg flex-col items-center px-4 py-12">
        <h1 className="mb-2 text-center text-2xl font-bold sm:text-3xl">
          Financial Well-Being Checkup
        </h1>
        <p className="mb-8 text-center text-muted-foreground">
          Answer 10 quick questions based on the CFPB Financial Well-Being Scale
          to see where you stand.
        </p>
        <p className="mb-6 text-center text-sm font-medium text-muted-foreground">
          First, which age group applies to you?
        </p>
        <div className="flex w-full flex-col gap-3 sm:flex-row sm:gap-4">
          <Button
            variant="outline"
            className="h-auto flex-1 px-6 py-4 text-base"
            onClick={() => handleAgeSelect("18-61")}
          >
            18 to 61
          </Button>
          <Button
            variant="outline"
            className="h-auto flex-1 px-6 py-4 text-base"
            onClick={() => handleAgeSelect("62+")}
          >
            62 or older
          </Button>
        </div>
      </div>
    );
  }

  // Submitting state
  if (phase === "submitting" || isPending) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="text-center">
          <div className="mx-auto mb-4 h-8 w-8 animate-spin rounded-full border-4 border-muted border-t-brand-600" />
          <p className="text-muted-foreground">Calculating your score...</p>
        </div>
      </div>
    );
  }

  // Questions phase
  return (
    <div className="mx-auto flex w-full max-w-lg flex-col px-4 py-8">
      <ProgressBar current={currentIndex + 1} total={QUESTIONS.length} />
      <div className="mt-12">
        <QuestionCard
          key={currentIndex}
          question={QUESTIONS[currentIndex]}
          questionNumber={currentIndex + 1}
          onAnswer={handleAnswer}
        />
      </div>
    </div>
  );
}
