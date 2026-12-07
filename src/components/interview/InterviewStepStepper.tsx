"use client";

import Link from "next/link";
import { ArrowLeft, Check } from "lucide-react";

const INTERVIEW_STEPS = [
  { number: 1, label: "Upload Resume" },
  { number: 2, label: "AI Resume Analysis" },
  { number: 3, label: "Interview Config" },
  { number: 4, label: "AI Interview" },
  { number: 5, label: "Performance Report" },
] as const;

interface InterviewStepStepperProps {
  currentStep: 1 | 2 | 3 | 4 | 5;
  candidateName?: string | null;
}

export function InterviewStepStepper({
  currentStep,
  candidateName,
}: InterviewStepStepperProps) {
  return (
    <div className="rounded-xl border border-neutral-800 bg-neutral-950 p-4 sm:p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <Link
          href="/ai-interview-process"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-neutral-400 hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Back to AI Interview Home
        </Link>
        {candidateName ? (
          <span className="truncate text-xs font-medium text-neutral-300">
            Candidate: <strong className="text-white">{candidateName}</strong>
          </span>
        ) : null}
      </div>

      <ol
        aria-label="AI Interview Process progress"
        className="grid grid-cols-2 gap-2.5 sm:grid-cols-5"
      >
        {INTERVIEW_STEPS.map((step) => {
          const isCompleted = step.number < currentStep;
          const isCurrent = step.number === currentStep;

          return (
            <li
              key={step.number}
              aria-current={isCurrent ? "step" : undefined}
              className={`flex items-center gap-2.5 rounded-lg border px-3 py-2 text-xs ${
                isCurrent
                  ? "border-white bg-black text-white"
                  : isCompleted
                    ? "border-neutral-700 bg-neutral-900/80 text-neutral-200"
                    : "border-neutral-800/80 bg-black/50 text-neutral-500"
              }`}
            >
              <span
                className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold ${
                  isCurrent
                    ? "bg-white text-black"
                    : isCompleted
                      ? "border border-neutral-500 bg-neutral-800 text-white"
                      : "border border-neutral-800 text-neutral-500"
                }`}
              >
                {isCompleted ? (
                  <Check className="h-3 w-3" aria-hidden="true" />
                ) : (
                  step.number
                )}
              </span>
              <span className="truncate font-medium">{step.label}</span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

export function InterviewSessionMissingNotice() {
  return (
    <section className="mx-auto max-w-2xl rounded-xl border border-neutral-800 bg-neutral-950 p-6 text-center">
      <h1 className="text-base font-semibold text-white">
        Interview Session Not Found in Active Memory
      </h1>
      <p className="mx-auto mt-2 max-w-lg text-sm text-neutral-400">
        Resume analyses and interview sessions exist strictly in temporary
        browser memory. Refreshing or opening a link directly clears active
        session data.
      </p>
      <Link
        href="/ai-interview-process"
        className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs font-medium text-black hover:bg-neutral-200"
      >
        <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
        Upload Resume to Start
      </Link>
    </section>
  );
}
