import Link from "next/link";
import { ArrowRight } from "lucide-react";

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

interface AiInterviewProcessSectionProps {
  showCta?: boolean;
}

export function AiInterviewProcessSection({
  showCta = false,
}: AiInterviewProcessSectionProps) {
  return (
    <section
      id="ai-interview-process"
      aria-labelledby="ai-interview-process-heading"
      className="mx-auto w-full max-w-4xl scroll-mt-24 space-y-6 pt-4"
    >
      <div className="space-y-2 text-center">
        <h2
          id="ai-interview-process-heading"
          className="text-xl font-semibold tracking-tight text-white sm:text-3xl"
        >
          AI Interview Process
        </h2>
        <p className="mx-auto max-w-2xl text-sm leading-relaxed text-neutral-400 sm:text-base">
          Five structured steps connecting PDF resume extraction to tailored
          interview sessions and actionable performance insights.
        </p>
      </div>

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
                <h3 className="text-base font-semibold text-white">
                  Step {item.stepNumber}: {item.title}
                </h3>
                <p className="text-sm text-neutral-400">{item.description}</p>
              </div>
            </div>
          </li>
        ))}
      </ol>

      {showCta ? (
        <div className="flex justify-center">
          <Link
            href="/ai-interview-process"
            className="inline-flex items-center gap-2 rounded-full border border-neutral-700 bg-neutral-950 px-5 py-2 text-sm font-medium text-white transition-colors hover:border-neutral-500 hover:bg-neutral-900"
          >
            Open AI Interview Process
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      ) : null}
    </section>
  );
}
