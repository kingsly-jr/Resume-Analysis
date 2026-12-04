import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

export const metadata: Metadata = {
  title: "AI Interview Process — Zenyne TalentLens",
  description:
    "Explore the 5-step AI Interview Process: Upload Resume, AI Resume Analysis, Interview Configuration, AI Conducts Interview, and Performance Report.",
};

const INTERVIEW_PROCESS_STEPS = [
  {
    stepNumber: 1,
    title: "Upload Resume",
    description: "Candidate uploads PDF",
  },
  {
    stepNumber: 2,
    title: "AI Resume Analysis",
    description: "Extract skills, projects, education and experience",
  },
  {
    stepNumber: 3,
    title: "Interview Configuration",
    description: "Choose role, difficulty and duration",
  },
  {
    stepNumber: 4,
    title: "AI Conducts Interview",
    description: "Personalized questions and follow-ups",
  },
  {
    stepNumber: 5,
    title: "Performance Report",
    description: "Scores, feedback and improvement roadmap",
  },
] as const;

export default function AiInterviewProcessPage() {
  return (
    <div className="mx-auto w-full max-w-4xl space-y-10 py-4 sm:py-6">
      <section className="space-y-3 text-center">
        <h1 className="text-2xl font-semibold tracking-tight text-white sm:text-4xl">
          AI Interview Process
        </h1>
        <p className="mx-auto max-w-2xl text-sm leading-relaxed text-neutral-400 sm:text-base">
          Five structured steps connecting PDF resume extraction to tailored
          interview sessions and actionable performance insights.
        </p>
      </section>

      <ol
        aria-label="AI Interview Process steps"
        className="space-y-3 sm:space-y-4"
      >
        {INTERVIEW_PROCESS_STEPS.map((item) => (
          <li
            key={item.stepNumber}
            className="flex flex-col gap-3 rounded-xl border border-neutral-800 bg-neutral-950 p-5 sm:flex-row sm:items-center sm:justify-between sm:gap-6 sm:p-6"
          >
            <div className="flex items-start gap-4 sm:items-center">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-neutral-700 bg-black text-xs font-semibold text-white">
                0{item.stepNumber}
              </span>
              <div className="space-y-1">
                <h2 className="text-base font-semibold text-white">
                  Step {item.stepNumber}: {item.title}
                </h2>
                <p className="text-sm text-neutral-400">{item.description}</p>
              </div>
            </div>
          </li>
        ))}
      </ol>

      <div className="flex justify-center">
        <Link
          href="/"
          className="inline-flex items-center gap-2 rounded-lg bg-white px-4 py-2 text-sm font-medium text-black transition-colors hover:bg-neutral-200"
        >
          Start with Step 1: Upload Resume
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>
    </div>
  );
}
