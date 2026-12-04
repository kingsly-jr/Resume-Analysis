import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, FileCheck2, ShieldCheck, SlidersHorizontal } from "lucide-react";

export const metadata: Metadata = {
  title: "How It Works — Zenyne TalentLens",
  description:
    "See how Zenyne TalentLens validates PDF resumes, extracts structured candidate profiles with Gemini AI, and keeps session data strictly in browser memory.",
};

const WORKFLOW_STAGES = [
  {
    step: "01",
    title: "Select & Validate PDF Resumes",
    description:
      "Drop, paste, or browse single or multiple PDF resumes up to 10 MB. Every file is verified on both client and server for .pdf extension, MIME type, non-empty size, %PDF- header bytes, %%EOF trailer, and SHA-256 session deduplication.",
    icon: FileCheck2,
  },
  {
    step: "02",
    title: "Stateless Gemini AI Extraction",
    description:
      "When you trigger analysis, the PDF is sent over a stateless Next.js Route Handler (/api/resumes/analyze) to Google Gemini using strict untrusted-input rules and schema validation—zero database storage, zero disk writes, and Cache-Control: no-store.",
    icon: ShieldCheck,
  },
  {
    step: "03",
    title: "Review, Edit & Manage in Session Memory",
    description:
      "Inspect 9 structured profile sections, preview the original PDF via temporary object URLs, search and filter candidates on the dashboard, and apply manual recruiter edits without losing them on reanalysis.",
    icon: SlidersHorizontal,
  },
] as const;

export default function HowItWorksPage() {
  return (
    <div className="mx-auto w-full max-w-5xl space-y-10 py-4 sm:py-6">
      <section className="space-y-3 text-center">
        <h1 className="text-2xl font-semibold tracking-tight text-white sm:text-4xl">
          How Zenyne TalentLens Works
        </h1>
        <p className="mx-auto max-w-2xl text-sm leading-relaxed text-neutral-400 sm:text-base">
          Fast, stateless PDF resume parsing built for active screening
          sessions—keeping candidate files and edits strictly in browser memory.
        </p>
      </section>

      <section
        aria-label="Core workflow stages"
        className="grid gap-4 md:grid-cols-3"
      >
        {WORKFLOW_STAGES.map((stage) => {
          const Icon = stage.icon;
          return (
            <article
              key={stage.step}
              className="flex flex-col justify-between rounded-xl border border-neutral-800 bg-neutral-950 p-5 sm:p-6"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold tracking-wider text-neutral-400">
                    STEP {stage.step}
                  </span>
                  <Icon
                    className="h-4 w-4 text-neutral-300"
                    aria-hidden="true"
                  />
                </div>
                <h2 className="text-base font-semibold text-white">
                  {stage.title}
                </h2>
                <p className="text-sm leading-relaxed text-neutral-400">
                  {stage.description}
                </p>
              </div>
            </article>
          );
        })}
      </section>

      <section className="flex flex-col items-center justify-between gap-4 rounded-xl border border-neutral-800 bg-neutral-950 p-5 text-center sm:flex-row sm:p-6 sm:text-left">
        <div className="space-y-1">
          <h2 className="text-base font-semibold text-white">
            Ready to analyze a candidate PDF?
          </h2>
          <p className="text-sm text-neutral-400">
            Upload or drag and drop a resume to extract structured details in
            seconds.
          </p>
        </div>
        <Link
          href="/"
          className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-white px-4 py-2 text-sm font-medium text-black transition-colors hover:bg-neutral-200"
        >
          Open Workspace
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </section>
    </div>
  );
}
