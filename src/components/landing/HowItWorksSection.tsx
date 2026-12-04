import { FileCheck2, ShieldCheck, SlidersHorizontal } from "lucide-react";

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

export function HowItWorksSection() {
  return (
    <section
      id="how-it-works"
      aria-labelledby="how-it-works-heading"
      className="mx-auto w-full max-w-5xl scroll-mt-28 space-y-6 pt-4 sm:scroll-mt-24"
    >
      <div className="space-y-2 text-center">
        <h2
          id="how-it-works-heading"
          className="text-xl font-semibold tracking-tight text-white sm:text-3xl"
        >
          How It Works
        </h2>
        <p className="mx-auto max-w-2xl text-sm leading-relaxed text-neutral-400 sm:text-base">
          Fast, stateless PDF resume parsing built for active screening
          sessions—keeping candidate files and edits strictly in browser memory.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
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
                <h3 className="text-base font-semibold text-white">
                  {stage.title}
                </h3>
                <p className="text-sm leading-relaxed text-neutral-400">
                  {stage.description}
                </p>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
