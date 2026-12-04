import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, CheckCircle2, FileSearch, Layers } from "lucide-react";

export const metadata: Metadata = {
  title: "Resume Coach — Zenyne TalentLens",
  description:
    "Understand how Zenyne TalentLens flags missing resume signals, ambiguous timelines, readability issues, and skill coverage without inventing facts.",
};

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

export default function ResumeCoachPage() {
  return (
    <div className="mx-auto w-full max-w-5xl space-y-10 py-4 sm:py-6">
      <section className="space-y-3 text-center">
        <h1 className="text-2xl font-semibold tracking-tight text-white sm:text-4xl">
          Resume Coach
        </h1>
        <p className="mx-auto max-w-2xl text-sm leading-relaxed text-neutral-400 sm:text-base">
          Turn raw PDF resumes into factual diagnostics—spot readability gaps,
          missing metrics, and skill signals before interviews begin.
        </p>
      </section>

      <section
        aria-label="Resume Coach capabilities"
        className="grid gap-4 md:grid-cols-3"
      >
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
                <h2 className="text-base font-semibold text-white">
                  {pillar.title}
                </h2>
                <p className="text-sm leading-relaxed text-neutral-400">
                  {pillar.description}
                </p>
              </div>
            </article>
          );
        })}
      </section>

      <section className="flex flex-col items-center justify-between gap-4 rounded-xl border border-neutral-800 bg-neutral-950 p-5 text-center sm:flex-row sm:p-6 sm:text-left">
        <div className="space-y-1">
          <h2 className="text-base font-semibold text-white">
            Check a resume right now
          </h2>
          <p className="text-sm text-neutral-400">
            Upload a PDF to review structured skills, projects, and AI
            extraction diagnostics in your active session.
          </p>
        </div>
        <Link
          href="/"
          className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-white px-4 py-2 text-sm font-medium text-black transition-colors hover:bg-neutral-200"
        >
          Analyze a Resume
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </section>
    </div>
  );
}
