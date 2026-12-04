import Link from "next/link";
import { ArrowRight, CheckCircle2, FileSearch, Layers } from "lucide-react";

const COACH_PILLARS = [
  {
    title: "Readability & Scan Diagnostics",
    description:
      "Immediately surfaces image-only or low-text scanned PDFs with explicit warnings and confidence ratings instead of guessing unreadable details.",
    icon: FileSearch,
  },
  {
    title: "Missing Field & Timeline Clarity",
    description:
      "Highlights missing contact details, incomplete education records, and ambiguous date ranges so candidates and recruiters spot gaps quickly.",
    icon: CheckCircle2,
  },
  {
    title: "Structured Skill & Project Coverage",
    description:
      "Organizes programming languages, frameworks, libraries, databases, tools, and project outcomes into clean sections ready for interview prep.",
    icon: Layers,
  },
] as const;

interface ResumeCoachSectionProps {
  showCta?: boolean;
}

export function ResumeCoachSection({
  showCta = false,
}: ResumeCoachSectionProps) {
  return (
    <section
      id="resume-coach"
      aria-labelledby="resume-coach-heading"
      className="mx-auto w-full max-w-5xl scroll-mt-24 space-y-6 pt-4"
    >
      <div className="space-y-2 text-center">
        <h2
          id="resume-coach-heading"
          className="text-xl font-semibold tracking-tight text-white sm:text-3xl"
        >
          Resume Coach
        </h2>
        <p className="mx-auto max-w-2xl text-sm leading-relaxed text-neutral-400 sm:text-base">
          Turn raw PDF resumes into factual diagnostics—spot readability gaps,
          missing metrics, and skill signals before interviews begin.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {COACH_PILLARS.map((pillar) => {
          const Icon = pillar.icon;
          return (
            <article
              key={pillar.title}
              className="rounded-xl border border-neutral-800 bg-neutral-950 p-5 sm:p-6"
            >
              <div className="space-y-3">
                <Icon
                  className="h-5 w-5 text-neutral-300"
                  aria-hidden="true"
                />
                <h3 className="text-base font-semibold text-white">
                  {pillar.title}
                </h3>
                <p className="text-sm leading-relaxed text-neutral-400">
                  {pillar.description}
                </p>
              </div>
            </article>
          );
        })}
      </div>

      {showCta ? (
        <div className="flex justify-center">
          <Link
            href="/resume-coach"
            className="inline-flex items-center gap-2 rounded-full border border-neutral-700 bg-neutral-950 px-5 py-2 text-sm font-medium text-white transition-colors hover:border-neutral-500 hover:bg-neutral-900"
          >
            Launch Resume Coach
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      ) : null}
    </section>
  );
}
